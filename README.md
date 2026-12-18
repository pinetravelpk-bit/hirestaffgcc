# V7 — Continuously moving hero light waves

See [V7-ANIMATED-LIGHT-WAVES.md](V7-ANIMATED-LIGHT-WAVES.md) for the latest focused change.

# V6 — Native 3D country slideshow

Read [V6-NATIVE-3D-HERO.md](V6-NATIVE-3D-HERO.md) first for the current homepage hero. Earlier release documents are preserved for history.

# V3 update: read [V3-START-HERE.md](V3-START-HERE.md) first. The rest of this README describes the earlier architecture and its publication controls.

# HireStaff GCC — expanded Next.js HD theme v2

The original premium HD homepage is retained. The uploaded workbook `HireStaffGCC_Complete_Services_and_Mega_Menu(1).xlsx` is the route inventory. The implementation includes 2,305 distinct workbook URLs (including the homepage), 308 menu records (one language action, repeated placements retained), 64 additional legacy URLs, and seven Arabic starter routes: 2,376 distinct routes in total. The 2,305 routes include 222 services, 52 industries, six countries, 91 cities/localities, 1,824 localized services, eight tools and other directory/portal/legal pages. The 68 portal/resource rows overlap menu URLs and are not added twice.

## Run

Node 20.9+ required. For a full multipage HTML preview with no external dependencies, run:

```
node scripts/serve-preview.mjs
```

Open http://127.0.0.1:4173. This preview is deliberately noindex. For the Next.js project:

```
npm install
npm run dev
npm run test:catalog
npm run build
```

The static Next.js output is `out/`, deployable to a static web host. Production environment variables `NEXT_PUBLIC_WHATSAPP_NUMBER` (international digits, without +) and `NEXT_PUBLIC_CONTACT_EMAIL` are optional and must contain verified company contacts. If using a different production origin, update `lib/approval.mjs` and `app/layout.jsx`. The full HTML preview is not a Next.js production build; the dependency registry was unavailable in the authoring environment. The code has not been deployed.

## Publishing controls — important

All content is staged for review, as the workbook explicitly requires. Every route currently has noindex, follow, and the XML sitemap has no approved URLs yet. This is intentional and not a production SEO launch. `lib/approval.mjs` holds per-URL approvals. Approve only a page with actual service delivery, local licensing, useful unique content, reliable contacts and factual review. Example structure (replace all values with reviewed facts):

```js
export const approvals = {
  '/services/domestic-household-staffing/housemaids': {
    approved: true,
    reviewedOn: 'YYYY-MM-DD',
    reviewer: 'Actual responsible reviewer',
    summary: 'Accurate, evidence-based description of this service',
    paragraphs: ['Reviewed and useful details specific to the service'],
    sources: [{label: 'Official reference', url: 'https://example.org/'}]
  }
};
```

The `approved()` predicate requires a review date, reviewer, summary and paragraphs. Approved pages receive indexable metadata and enter the generated sitemap. Account and policy routes are kept noindex by design; review the actual policy and decide whether to index a public policy separately. No live job postings, real office locations, client review evidence or verified staffing statistics were provided, so none are asserted in structured data. Replace illustrative portraits and testimonials before publication. Add production-approved page content to the relevant review entry, not keyword variations. The homepage still contains illustrative design elements; remove or replace all sample claims before approving it. Private routes are only prototypes and not authenticated or connected; do not collect sensitive data until auth, storage, authorization and consent have been implemented.

## SEO and discovery foundations

- Server-rendered HTML routes through Next.js static generation, semantic headings, crawlable links, descriptive page titles/meta descriptions, canonical URLs, Open Graph and Twitter cards, breadcrumb JSON-LD, Organization/WebSite/WebPage JSON-LD. Service schema is emitted only for approved service pages. No fake LocalBusiness, JobPosting or Review markup.
- Answer-first service sections, hiring requirements/checklists, visible FAQs, related roles and contextual country/city links. Useful structure supports answer engines and generative search, not a guarantee of citations or ranking.
- GCC geographic hubs, country-to-city-to-service navigation and local service inquiry CTAs. No fabricated addresses, phone numbers or Google Business Profiles. Link to verified offices only after qualifying location data is supplied.
- XML sitemap and robots route, deliberate noindex gate, legacy canonical mapping, mobile navigation, local visual assets, lazy loading, reduced-motion support, and accessibility-oriented controls. Measure real Core Web Vitals after deployment.
- Arabic starter: `/ar` plus six country hubs with RTL Arabic content and links back to English. This is not full translation or hreflang implementation. Publish language equivalents only once professionally reviewed; then implement reciprocal hreflang, self-canonicals and language-specific page metadata. Do not declare Arabic alternates for untranslated English text.
- The abbreviations SEO, AEO, GEO, AXO, AIO, GSO and local GEO describe overlapping discoverability, answer quality, AI-oriented user experience and local entity clarity goals; they do not constitute separate official markup specifications. There is no special required AI-search schema. Avoid auto-generated doorway pages.

## Features and limitations

All eight calculator interfaces perform arithmetic with user-supplied inputs. No live currency feed, current country-specific legal entitlement or official statutory rate is embedded. Actual country-specific labor-law guides, legal calculators, salary surveys, reviewed articles, job listings, employer/candidate dashboards, CV builder and secure uploads require further implementation and evidence. The employer/candidate enquiry forms demonstrate browser validation only, and do not submit or store data. Actual candidate search is sample-only; the old homepage search remains oriented to eight broad categories. Directory pages contain all 222 service roles. No claim of real availability, replacement terms, verified candidates or client endorsements should be published without confirmation.

## Implementation files

- `lib/catalog-data.mjs` and `lib/catalog.json`: complete workbook inventory and menu records.
- `lib/catalog.mjs`: URL hierarchy, page descriptions, canonical metadata and structured data.
- `lib/expanded.mjs`: mega menu, directory layouts, service/local/industry pages, tools and Arabic starter.
- `lib/approval.mjs`: publishing approvals and site identity configuration.
- `app/[...slug]/page.jsx`: dynamic route template with static parameters.
- `app/sitemap.js`, `app/robots.js`: controlled discoverability.
- `public/expanded.js`: menu and directory interactions and calculators.
- `scripts/test-catalog.mjs`: route, metadata, structured-data JSON and local asset/link checks.
- `scripts/preview.mjs`: standalone homepage and directory dialog preview; full multipage preview uses `scripts/serve-preview.mjs`.

## Reference guidance

https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
https://developers.google.com/search/docs/essentials/spam-policies
https://developers.google.com/search/docs/appearance/structured-data/job-posting

See `TESTING.md` for verification results and remaining deployment tasks.
