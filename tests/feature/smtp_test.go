package feature_test

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net"
	"net/textproto"
	"strconv"
	"strings"
	"testing"
	"time"

	"app/mails"
	"app/tests"
	"go.laravel.com/mail"
)

func TestSMTPDeliversMIMEAndAllEnvelopeRecipients(t *testing.T) {
	client := tests.New(t)
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	received := make(chan string, 1)
	serverErrors := make(chan error, 1)
	go func() {
		conn, err := listener.Accept()
		if err != nil {
			serverErrors <- err
			return
		}
		defer conn.Close()
		_ = conn.SetDeadline(time.Now().Add(5 * time.Second))
		reader := textproto.NewReader(bufio.NewReader(conn))
		_, _ = fmt.Fprint(conn, "220 localhost ESMTP\r\n")
		var transcript strings.Builder
		for {
			line, err := reader.ReadLine()
			if err != nil {
				serverErrors <- err
				return
			}
			transcript.WriteString(line + "\n")
			switch {
			case strings.HasPrefix(line, "EHLO"):
				_, _ = fmt.Fprint(conn, "250 localhost\r\n")
			case strings.HasPrefix(line, "MAIL FROM:"), strings.HasPrefix(line, "RCPT TO:"):
				_, _ = fmt.Fprint(conn, "250 OK\r\n")
			case line == "DATA":
				_, _ = fmt.Fprint(conn, "354 Send message\r\n")
				body, err := io.ReadAll(reader.DotReader())
				if err != nil {
					serverErrors <- err
					return
				}
				transcript.Write(body)
				_, _ = fmt.Fprint(conn, "250 Accepted\r\n")
				received <- transcript.String()
			case line == "QUIT":
				// The server already accepted DATA; losing QUIT must not retry delivery...
				return
			default:
				serverErrors <- fmt.Errorf("unexpected SMTP command: %s", line)
				return
			}
		}
	}()
	host, portText, _ := net.SplitHostPort(listener.Addr().String())
	port, _ := strconv.Atoi(portText)
	transport := mails.SMTP{Host: host, Port: port, Encryption: "none", Timeout: 5 * time.Second}
	email := &mail.Email{From: mail.Addr("sender@example.com"), To: []mail.Address{mail.Addr("to@example.com")}, CC: []mail.Address{mail.Addr("cc@example.com")}, BCC: []mail.Address{mail.Addr("hidden@example.com")}, Subject: "Team invitation", Text: "Join the team."}
	if err := transport.Send(client.Context(), email); err != nil {
		t.Fatal(err)
	}
	select {
	case transcript := <-received:
		for _, expected := range []string{"MAIL FROM:<sender@example.com>", "RCPT TO:<to@example.com>", "RCPT TO:<cc@example.com>", "RCPT TO:<hidden@example.com>", "Subject: Team invitation", "Join the team."} {
			if !strings.Contains(transcript, expected) {
				t.Errorf("SMTP delivery missing %q", expected)
			}
		}
		if strings.Contains(transcript, "Bcc:") {
			t.Fatal("BCC disclosed in message headers")
		}
	case err := <-serverErrors:
		t.Fatal(err)
	case <-time.After(5 * time.Second):
		t.Fatal("SMTP server did not receive message")
	}
}

func TestSMTPRequiresSTARTTLSWithoutSendingCredentials(t *testing.T) {
	client := tests.New(t)
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	commands := make(chan string, 1)
	go func() {
		conn, err := listener.Accept()
		if err != nil {
			return
		}
		defer conn.Close()
		_ = conn.SetDeadline(time.Now().Add(5 * time.Second))
		_, _ = fmt.Fprint(conn, "220 localhost ESMTP\r\n")
		reader := bufio.NewReader(conn)
		_, _ = reader.ReadString('\n')
		_, _ = fmt.Fprint(conn, "250-localhost\r\n250 AUTH PLAIN\r\n")
		remaining, _ := io.ReadAll(reader)
		commands <- string(remaining)
	}()
	host, portText, _ := net.SplitHostPort(listener.Addr().String())
	port, _ := strconv.Atoi(portText)
	transport := mails.SMTP{Host: host, Port: port, Encryption: "starttls", Username: "user", Password: "secret", Timeout: 5 * time.Second}
	err = transport.Send(client.Context(), &mail.Email{From: mail.Addr("sender@example.com"), To: []mail.Address{mail.Addr("to@example.com")}, Text: "Test"})
	if err == nil || !strings.Contains(err.Error(), "STARTTLS") {
		t.Fatalf("expected STARTTLS rejection, got %v", err)
	}
	select {
	case remaining := <-commands:
		if remaining != "" {
			t.Fatal("SMTP sent commands after TLS was unavailable")
		}
	case <-time.After(5 * time.Second):
		t.Fatal("SMTP connection was not closed")
	}
}

func TestSMTPRejectsUnsafeOrIncompleteConfiguration(t *testing.T) {
	for _, transport := range []mails.SMTP{
		{Host: "localhost", Port: 587, Encryption: "none", Username: "user", Password: "secret"},
		{Host: "localhost", Port: 587, Encryption: "starttls", Username: "user"},
		{Host: "localhost", Port: 587, Encryption: "unknown"},
		{Port: 587, Encryption: "starttls"},
	} {
		if err := transport.Send(context.Background(), nil); err == nil {
			t.Fatal("expected SMTP configuration error")
		}
	}
}
