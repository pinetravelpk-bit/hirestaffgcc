// Writes server/site-defaults.json: the site's original content, which the admin shows and edits.
// Run before scripts/apply-content.mjs (it must see the content as it is in Git).
import fs from 'node:fs';
import path from 'node:path';
import { pages, menu, label, description, metadataFor, baseMenu } from '../lib/catalog.mjs';
import { baseLists } from '../lib/content.mjs';
import { textDefaults } from '../lib/site-text.mjs';
import { pageEdits } from '../lib/overrides.mjs';
import { home, header, footer, dialog, subpage } from '../lib/render.mjs';
import { routes } from '../lib/content.mjs';
import { catalogPage, enhanceHome } from '../lib/expanded.mjs';
import { copyFor } from '../lib/page-copy.mjs';
import { parsePage } from '../server/markdown.mjs';

const arabic = fs.readdirSync('content/ar').filter(f => f.endsWith('.md')).sort().map(f => { const { meta, body } = parsePage(fs.readFileSync(path.join('content/ar', f), 'utf8'), f); return { url: meta.url, name: meta.h1, kind: 'arabic', priority: 'P1', title: meta.title, description: meta.description, h1: meta.h1, body }; });

if (Object.keys(pageEdits).length) throw new Error('Run build-defaults.mjs before apply-content.mjs');
const bodies = {};
for (const f of fs.readdirSync('content/pages').filter(f => f.endsWith('.md'))) { const { meta, body } = parsePage(fs.readFileSync(path.join('content/pages', f), 'utf8'), f); bodies[meta.url] = body; }
const seen = new Set();
const scan = h => { for (const m of h.matchAll(/\/assets\/([\w-]+\.\w+)/g)) if (!m[1].startsWith('icon-')) seen.add(m[1]); };
scan(enhanceHome(home())); for (const r of routes) scan(subpage(r)); for (const p of pages) if (p.url !== '/') scan(catalogPage(p, header, footer, dialog));
const group = f => /^logo/.test(f) ? 'Logo' : /^hero/.test(f) ? 'Top banner' : /^service/.test(f) ? 'Services' : /^country/.test(f) ? 'Countries' : /^industry/.test(f) ? 'Industries' : /^benefit/.test(f) ? 'Why choose us' : /^(candidate|review)/.test(f) ? 'Sample candidates and reviews' : 'Other sections';
const named = { service: baseLists.services, industry: baseLists.industries, benefit: baseLists.benefits, candidate: baseLists.candidates, review: baseLists.reviews, country: ['UAE', 'Saudi Arabia', 'Qatar', 'Oman', 'Kuwait', 'Bahrain'].map(name => ({ name })) };
const fixedNames = { 'logo.svg': 'Logo', 'hero-art.webp': 'Banner people', 'hero-art-mapless.webp': 'Banner background', 'hero-skyline.webp': 'Skyline', 'employer.webp': 'Employer photo', 'jobseeker.webp': 'Job seeker photo', 'ai-art.svg': 'AI section art', 'faq-art.svg': 'Questions art', 'contact-art.webp': 'Closing banner' };
const imgLabel = f => { const m = f.match(/^(\w+)-(\d+)\./); return fixedNames[f] || (m && named[m[1]]?.[m[2]]?.name) || f.replace(/^hero-3d-/, 'Map: ').replace(/\.\w+$/, '').replace(/-/g, ' '); };
const out = {
  pages: pages.map(p => ({ url: p.url, name: p.name, kind: p.kind, priority: p.priority, title: metadataFor(p).title.absolute || metadataFor(p).title, description: description(p), h1: copyFor(p.url)?.h1 || label(p), body: bodies[p.url] || '' })).concat(arabic),
  reserved: [...new Set(routes.map(r => '/' + r.join('/')))],
  texts: textDefaults(), lists: { ...baseLists },
  menu: baseMenu.map(({ id, main, group, name, level, placement, url }) => ({ id, main, group, name, level, placement, url })),
  images: [...seen].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(file => ({ file, group: group(file), label: imgLabel(file) })),
};
fs.writeFileSync('server/site-defaults.json', JSON.stringify(out));
console.log(`site-defaults.json: ${out.pages.length} pages, ${out.texts.length} texts, ${out.images.length} images, ${menu.length} menu links`);
