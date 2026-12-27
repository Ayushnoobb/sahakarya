package hr

import (
	"context"
	"net/netip"
	"regexp"
	"strings"

	"app/models"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type AttendanceNetwork struct {
	Restricted string `json:"restricted"`
	Networks   string `json:"networks"`
}

func (f *AttendanceNetwork) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Restricted, rule.Required, rule.In("on", "off")),
		rule.Field(&f.Networks, rule.Max(4000)),
	)
}

func UpdateAttendanceNetwork(r *web.Request) *web.Response {
	return authorized(r, func(r *web.Request, a access) *web.Response {
		if !a.admin {
			return web.Abort(403)
		}
		input, err := r.Validate[AttendanceNetwork]()
		if err != nil {
			return web.Fail(err)
		}
		networks, err := parseAttendanceNetworks(input.Networks)
		if err != nil {
			return web.Fail(err)
		}
		on := input.Restricted == "on"
		if on && len(networks) == 0 {
			return web.Fail(invalid("networks", "Enter at least one office public IP or CIDR."))
		}
		return write(r, a, func(ctx context.Context) error {
			org, err := model.Find[models.Organization](ctx, a.organization.ID)
			if err != nil {
				return err
			}
			org.RestrictAttendanceIP = on
			org.AttendanceNetworks = &db.JSON[[]string]{V: networks}
			return model.Save(ctx, &org)
		})
	})
}

func parseAttendanceNetworks(input string) ([]string, error) {
	lines := strings.FieldsFunc(input, func(r rune) bool { return r == ',' || r == '\n' || r == '\r' })
	if len(lines) > 50 {
		return nil, invalid("networks", "Enter no more than 50 office networks.")
	}
	result := make([]string, 0, len(lines))
	seen := make(map[netip.Prefix]bool)
	for _, line := range lines {
		value := strings.TrimSpace(line)
		if value == "" {
			continue
		}
		prefix, err := netip.ParsePrefix(value)
		if err != nil {
			address, err := netip.ParseAddr(value)
			if err != nil || address.Zone() != "" {
				return nil, invalid("networks", "Enter valid IP addresses or CIDR ranges.")
			}
			address = address.Unmap()
			prefix = netip.PrefixFrom(address, address.BitLen())
		}
		prefix = prefix.Masked()
		if prefix.Bits() == 0 || prefix.Addr().Is4In6() || !attendancePublicIP(prefix.Addr()) {
			return nil, invalid("networks", "Use public office egress IPs or CIDRs. Private and proxy addresses are not accepted.")
		}
		if !seen[prefix] {
			seen[prefix] = true
			result = append(result, prefix.String())
		}
	}
	return result, nil
}

var sharedAddressSpace = netip.MustParsePrefix("100.64.0.0/10")

func attendancePublicIP(address netip.Addr) bool {
	return address.IsGlobalUnicast() && !address.IsPrivate() && !sharedAddressSpace.Contains(address)
}

func writePunch(r *web.Request, a access, change func(context.Context) error) *web.Response {
	if a.member.ID == 0 {
		return web.Abort(403)
	}
	return writeThen(r, a, func(ctx context.Context) error {
		org, err := model.Find[models.Organization](ctx, a.organization.ID)
		if err != nil {
			return err
		}
		if org.RestrictAttendanceIP && !allowedAttendanceIP(r.IP(), org.AttendanceIPRanges()) {
			return invalid("attendance", "Connect to an approved office network to punch or record a break. You can still request an adjustment.")
		}
		return change(ctx)
	}, punchRedirect(r, a.organization.ID))
}

var overviewPath = regexp.MustCompile(`^/teams/\d+/overview$`)

// punchRedirect sends people who punched from a workspace overview back there.
func punchRedirect(r *web.Request, organizationID int64) *web.Response {
	if to := r.URL.Query().Get("return_to"); overviewPath.MatchString(to) {
		return web.Redirect(to)
	}
	return redirect(organizationID)
}

func allowedAttendanceIP(client string, networks []string) bool {
	ip, err := netip.ParseAddr(client)
	if err != nil || ip.Zone() != "" {
		return false
	}
	ip = ip.Unmap()
	if !attendancePublicIP(ip) {
		return false
	}
	for _, network := range networks {
		prefix, err := netip.ParsePrefix(network)
		if err == nil && prefix.Contains(ip) {
			return true
		}
	}
	return false
}
