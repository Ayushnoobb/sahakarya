package sitemap

import (
	"encoding/xml"

	"go.laravel.com/urls"
	"go.laravel.com/web"
)

type urlSet struct {
	XMLName xml.Name `xml:"urlset"`
	XMLNS   string   `xml:"xmlns,attr"`
	URLs    []entry  `xml:"url"`
}

type entry struct {
	Location string `xml:"loc"`
}

// Show lists the public pages, the only ones search engines may index.
func Show(r *web.Request) *web.Response {
	set := urlSet{XMLNS: "http://www.sitemaps.org/schemas/sitemap/0.9"}
	for _, path := range []string{"/", "/features", "/contact", "/legal/privacy", "/legal/terms", "/legal/cookies"} {
		set.URLs = append(set.URLs, entry{Location: urls.To(r, path)})
	}
	body, err := xml.MarshalIndent(set, "", "  ")
	if err != nil {
		return web.Fail(err)
	}
	return web.Text(xml.Header+string(body)).WithHeader("Content-Type", "application/xml; charset=utf-8")
}
