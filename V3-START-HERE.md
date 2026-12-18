# HireStaff GCC v3 — full pages edition

The approved HD homepage is retained. All 2,305 workbook routes now have rendered pages; 2,376 routes including 64 legacy URLs and seven Arabic starter routes. 222 distinct role briefs, 52 industry role mappings, 97 geographic hubs, 1,824 localized service pages, eight calculators, portal pages and policy drafts. These are structured editorial drafts, not 2,305 independently researched articles. Actual service availability, locally specific operations, statutory rates, genuine job data and policy terms remain unverified.

## Preview
- Separate offline website ZIP: extract the entire ZIP and open `index.html` (do not open a single page from inside the archive).
- Next.js: `npm install`, then `npm run dev`. Node 20.9+ required. `npm run build` exports production files to `out/`.
- Full server preview without packages: `node scripts/serve-preview.mjs` then open http://127.0.0.1:4173.
- `npm run export:pages` creates offline HTML files from the same templates.

## V3 additions
- `lib/role-copy.mjs`: individual task descriptions for each of the 222 service names.
- `lib/full-pages.mjs`: detailed service pages, country guidance with official links, industry-specific related roles, resource and legal draft sections, employer/candidate layouts, downloadable local hiring brief and CV text draft.
- `scripts/export-pages.mjs`: exports every route as actual HTML with relative links and shared assets.
- Improved page-specific meta descriptions; existing canonical, structured data and publication controls retained.

## Verification and limitations
- All 2,305 workbook pages and total 2,376 route renders validated by `node scripts/test-catalog.mjs`.
- Offline output: 2,376 `index.html` files; 310,035 distinct per-page relative references checked with no missing targets.
- Embedded Chromium checks: homepage, housemaids service, Dubai local service, hotels industry, salary calculator and CV builder at desktop width; Dubai service at 390px mobile. No broken completed image elements or horizontal overflow in these checks. Salary calculation 4000+500-200=4300; CV download action intercepted and verified, actual browser download not tested.
- Direct browser navigation to local files was blocked by environment policy, so embedded previews were tested instead. Next.js production build is not verified; no live deployment.
- All pages deliberately remain `noindex, follow` until real content, operational coverage and responsible contacts are approved. See README and `lib/approval.mjs`. No fake local office or live vacancies; no published legal guarantees. Private dashboards and uploads remain UI prototypes; no authentication, database, CRM, email delivery or real job search connected. CV and hiring brief are local text drafts, not PDF or submitted records. Full Arabic translation and unique city-level evidence remain required. SEO/AI discovery structures are provided, not rankings or citations guaranteed.
