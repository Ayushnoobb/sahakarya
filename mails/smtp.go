package mails

import (
	"context"
	"crypto/tls"
	"fmt"
	"net"
	"net/smtp"
	"strconv"
	"time"

	"go.laravel.com/mail"
)

type SMTP struct {
	Host       string
	Port       int
	Username   string
	Password   string
	Encryption string
	Timeout    time.Duration
}

var _ mail.Transport = SMTP{}

func (s SMTP) Send(ctx context.Context, email *mail.Email) error {
	if s.Host == "" || s.Port < 1 || s.Port > 65535 {
		return fmt.Errorf("smtp: set SMTP_HOST and a valid SMTP_PORT")
	}
	if s.Encryption != "starttls" && s.Encryption != "tls" && s.Encryption != "none" {
		return fmt.Errorf("smtp: SMTP_ENCRYPTION must be starttls, tls, or none")
	}
	if (s.Username == "") != (s.Password == "") {
		return fmt.Errorf("smtp: set both SMTP_USER and SMTP_PASSWORD")
	}
	if s.Encryption == "none" && s.Username != "" {
		return fmt.Errorf("smtp: authentication requires TLS")
	}

	message, err := email.MIME(ctx)
	if err != nil {
		return fmt.Errorf("smtp: build message: %w", err)
	}
	timeout := s.Timeout
	if timeout <= 0 {
		timeout = 30 * time.Second
	}
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	connection, err := (&net.Dialer{}).DialContext(ctx, "tcp", net.JoinHostPort(s.Host, strconv.Itoa(s.Port)))
	if err != nil {
		return fmt.Errorf("smtp: connect: %w", err)
	}
	defer connection.Close()
	stop := context.AfterFunc(ctx, func() { _ = connection.Close() })
	defer stop()
	deadline, _ := ctx.Deadline()
	if err := connection.SetDeadline(deadline); err != nil {
		return fmt.Errorf("smtp: set deadline: %w", err)
	}
	tlsConfig := &tls.Config{ServerName: s.Host, MinVersion: tls.VersionTLS12}
	var transport net.Conn = connection
	if s.Encryption == "tls" {
		secure := tls.Client(connection, tlsConfig)
		if err := secure.HandshakeContext(ctx); err != nil {
			return fmt.Errorf("smtp: TLS handshake: %w", err)
		}
		transport = secure
	}
	client, err := smtp.NewClient(transport, s.Host)
	if err != nil {
		return fmt.Errorf("smtp: greeting: %w", err)
	}
	defer client.Close()
	if s.Encryption == "starttls" {
		if ok, _ := client.Extension("STARTTLS"); !ok {
			return fmt.Errorf("smtp: server does not support required STARTTLS")
		}
		if err := client.StartTLS(tlsConfig); err != nil {
			return fmt.Errorf("smtp: STARTTLS: %w", err)
		}
	}
	if s.Username != "" {
		if err := client.Auth(smtp.PlainAuth("", s.Username, s.Password, s.Host)); err != nil {
			return fmt.Errorf("smtp: authenticate: %w", err)
		}
	}
	if err := client.Mail(email.From.Email); err != nil {
		return fmt.Errorf("smtp: sender: %w", err)
	}
	for _, recipients := range [][]mail.Address{email.To, email.CC, email.BCC} {
		for _, recipient := range recipients {
			if err := client.Rcpt(recipient.Email); err != nil {
				return fmt.Errorf("smtp: recipient: %w", err)
			}
		}
	}
	writer, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp: begin message: %w", err)
	}
	if _, err := writer.Write(message); err != nil {
		return fmt.Errorf("smtp: write message: %w", err)
	}
	if err := writer.Close(); err != nil {
		return fmt.Errorf("smtp: finish message: %w", err)
	}
	// DATA acceptance is final; a failed QUIT must not cause a duplicate delivery...
	_ = client.Quit()
	return nil
}
