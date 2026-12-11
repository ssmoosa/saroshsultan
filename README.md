# Advocate Muhammad Sarosh Sultan — personal site

The Executive Command Center hub that brings together **SS Moosa Associates** (ssmoosa.com), **Law Vista LLP** (law-vista.com) and **DeTax Pvt. Ltd.** (detac.pk).

It's a static site with no dependencies. `node build.mjs` writes the finished site to `public/`. Every push to `main` builds and deploys it through GitHub Actions (`.github/workflows/deploy.yml`).

## Pages

| Path | Purpose |
|---|---|
| `/` | Command center: hero, the 4-route "router" console, the firms, the verticals, the principal, latest insights |
| `/litigation/` | Litigation & ADR. **Educational only** (Pakistan Bar Council), with a disclaimer block |
| `/tax-corporate/` | FBR/SRB tax, audits, appeals, SECP, IP, licensing |
| `/accounting/` | Global accounting & vCFO overview, which feeds `/global-finance/` |
| `/ai-automation/` | IT consulting, CRM and AI agents |
| `/global-finance/` | **Standalone B2B landing page** for US/UK/Canada outbound traffic (no site nav, light theme, ROI calculator, booking form) |
| `/insights/` | Knowledge base, built from `content/insights/*.json` |
| `/about/`, `/contact/`, `/legal/` | Profile, contact, disclaimer & privacy |
| `/partner/`, `/knowledge-base/` | Redirect aliases to `/global-finance/` and `/insights/` |

The build also generates `sitemap.xml`, `robots.txt`, `feed.xml` (RSS) and JSON-LD on every page: Person, FAQPage, Article, BreadcrumbList and Service.

## Fill in your details

Edit **`site.config.mjs`**. Any empty value shows up on the site as a dashed gold placeholder tag.

- `email`, `phone`, `whatsapp`, `officeAddress`, `linkedin`
- `bookingUrl`: Calendly or Cal.com link. Every "Book a call" button uses it once it's set.
- `formEndpoint`: a URL that accepts POSTed form data (Formspree, Basin, a Cloudflare Worker and so on). Until it's set, forms show a friendly fallback message.
- `siteUrl`: change this when the custom domain goes live. You can also set the `SITE_URL` repository variable in GitHub.

## AI-driven insights engine

Each article is a single JSON file in `content/insights/`. To publish one, an AI workflow (or a person) commits a new file to `main`, and the site rebuilds and deploys automatically. The sitemap, RSS feed, insights index, related-article links and FAQ schema all update on their own.

```json
{
  "slug": "url-slug",
  "title": "H1 title",
  "metaTitle": "SEO title (≤ 60 chars ideal)",
  "metaDescription": "SEO description (≤ 160 chars)",
  "category": "Display label, e.g. Banking Court",
  "cat": "litigation | tax | finance | ai",
  "date": "YYYY-MM-DD",
  "updated": "YYYY-MM-DD (optional)",
  "readMins": 6,
  "excerpt": "Card summary",
  "takeaways": ["…"],
  "sections": [{ "h2": "Section heading", "html": "<p>…</p><h3>…</h3>…" }],
  "faqs": [{ "q": "Question?", "a": "Answer." }],
  "draft": false
}
```

`cat` sets the call to action and internal links at the end of the article:
- `litigation` → Law Vista LLP (educational CTA, plus the Bar Council disclaimer)
- `tax` → contact / tax & corporate page (plus the disclaimer)
- `finance` → `/global-finance/#book`
- `ai` → contact

**Compliance rule for writers:** articles about Pakistani law must stay educational. That means no promises of results, no comparisons with other advocates, and no "hire us" language. Direct-response copy belongs only on the US/UK/Canada accounting and IT pages.

## Local preview

```bash
node build.mjs && npx serve public   # or: cd public && python3 -m http.server
```

## Testimonials

`site.config.mjs → showTestimonials` stays `false` until real, client-approved testimonials exist. No testimonials or client names have been invented.
