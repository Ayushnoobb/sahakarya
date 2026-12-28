package payslips

import (
	"fmt"
	"io"
	"time"

	"app/models"
	"github.com/go-pdf/fpdf"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/gofont/goregular"
)

func Render(w io.Writer, pay models.HRPayrollEntry) error {
	pdf := fpdf.New("P", "mm", "A4", "")
	pdf.AddUTF8FontFromBytes("Go", "", goregular.TTF)
	pdf.AddUTF8FontFromBytes("Go", "B", gobold.TTF)
	pdf.SetTitle("Payslip "+pay.Period, true)
	pdf.SetMargins(18, 18, 18)
	pdf.AddPage()

	pdf.SetFillColor(18, 35, 51)
	pdf.Rect(0, 0, 210, 58, "F")
	pdf.SetTextColor(255, 255, 255)
	pdf.SetFont("Go", "B", 28)
	pdf.CellFormat(0, 13, "Payslip", "", 1, "", false, 0, "")
	pdf.SetFont("Go", "", 12)
	month, err := time.Parse("2006-01", pay.Period)
	if err != nil {
		return err
	}
	status := "Draft"
	if pay.PublishedAt != nil {
		status = "Issued " + pay.PublishedAt.Format("02 Jan 2006")
	}
	pdf.CellFormat(0, 9, month.Format("January 2006")+"  /  "+status, "", 1, "", false, 0, "")
	pdf.SetY(67)
	pdf.SetTextColor(18, 35, 51)

	pdf.SetFont("Go", "B", 13)
	pdf.MultiCell(0, 7, pay.OrganizationName, "", "L", false)
	pdf.SetFont("Go", "", 11)
	pdf.MultiCell(0, 6, pay.EmployeeName, "", "L", false)
	if pay.JobTitle != "" {
		pdf.MultiCell(0, 6, pay.JobTitle, "", "L", false)
	}
	pdf.SetFont("Go", "", 9)
	pdf.CellFormat(0, 7, fmt.Sprintf("Payslip %d  /  %s", pay.ID, pay.Currency), "", 1, "", false, 0, "")
	pdf.Ln(5)

	earnings := []lineItem{
		{"Base pay", pay.BasePay}, {"Overtime pay", pay.OvertimePay},
	}
	otherAllowances := pay.Allowances
	for _, item := range pay.AllowanceItems.V {
		earnings = append(earnings, lineItem{item.Name, item.Amount})
		otherAllowances -= item.Amount
	}
	if otherAllowances > 0 {
		earnings = append(earnings, lineItem{"Other allowances", otherAllowances})
	}
	unitemized := pay.Bonuses
	for _, bonus := range pay.BonusItems.V {
		earnings = append(earnings, lineItem{bonus.Name, bonus.Amount})
		unitemized -= bonus.Amount
	}
	if unitemized > 0 {
		earnings = append(earnings, lineItem{"Other bonuses", unitemized})
	}
	payTable(pdf, "Earnings", earnings, "Gross pay", pay.GrossPay())
	pdf.Ln(4)
	payTable(pdf, "Deductions", []lineItem{
		{"Unpaid leave", pay.UnpaidLeave}, {"Tax withheld", pay.TaxWithheld},
		{"Prior-month bonus tax", pay.TaxCatchup},
		{"Excess leave installments", pay.ExcessLeaveDeduction}, {"Loan installments", pay.LoanDeduction},
		{"Employee SSF", pay.EmployeeSSF}, {"Employee PF", pay.EmployeePF}, {"CIT", pay.EmployeeCIT},
		{"Other deductions", pay.OtherDeductions},
	}, "Total deductions", pay.Deductions())
	pdf.Ln(6)
	pdf.SetFont("Go", "B", 13)
	pdf.SetFillColor(219, 241, 234)
	pdf.CellFormat(104, 12, "Net pay", "", 0, "L", true, 0, "")
	pdf.CellFormat(70, 12, pay.Currency+" "+amount(pay.NetPay()), "", 1, "R", true, 0, "")
	if pay.EmployerSSF != 0 || pay.EmployerPF != 0 {
		pdf.Ln(5)
		payTable(pdf, "Employer contributions", []lineItem{
			{"Employer SSF", pay.EmployerSSF}, {"Employer PF", pay.EmployerPF},
		}, "Total employer contributions", pay.EmployerSSF+pay.EmployerPF)
	}
	return pdf.Output(w)
}

type lineItem struct {
	name  string
	value int64
}

func payTable(pdf *fpdf.Fpdf, title string, items []lineItem, totalLabel string, total int64) {
	pdf.SetFillColor(232, 238, 243)
	pdf.SetFont("Go", "B", 11)
	pdf.CellFormat(0, 8, title, "", 1, "L", true, 0, "")
	pdf.SetFont("Go", "", 10)
	for _, item := range items {
		label := item.name
		for pdf.GetStringWidth(label) > 100 {
			runes := []rune(label)
			label = string(runes[:len(runes)-2]) + "…"
		}
		pdf.CellFormat(104, 6, label, "", 0, "L", false, 0, "")
		pdf.CellFormat(70, 6, amount(item.value), "", 1, "R", false, 0, "")
	}
	pdf.SetFont("Go", "B", 10)
	pdf.CellFormat(104, 7, totalLabel, "T", 0, "L", false, 0, "")
	pdf.CellFormat(70, 7, amount(total), "T", 1, "R", false, 0, "")
}

func amount(cents int64) string {
	return fmt.Sprintf("%d.%02d", cents/100, cents%100)
}
