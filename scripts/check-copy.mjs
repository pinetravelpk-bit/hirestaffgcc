// Checks written pages in content/pages: length, search fields, links and how much text is shared with other pages.
// Run: node scripts/check-copy.mjs            (every page)
//      node scripts/check-copy.mjs 1001 1002  (only files starting with these numbers, still compared with every page)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { convertBody, parsePage } from '../server/markdown.mjs';
import { pages } from '../lib/catalog.mjs';

const MIN_WORDS = 2000, MIN_UNIQUE = 90, N = 6;
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'content', 'pages');
const valid = new Set([...pages.map(p => p.url), '/register', '/ar']);
const only = process.argv.slice(2);
const docs = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
  try {
    const { meta, body } = parsePage(fs.readFileSync(path.join(dir, f), 'utf8'), f);
    const c = convertBody(body);
    const text = c.html.replace(/<nav class="copy-toc"[\s\S]*?<\/nav>/, ' ').replace(/<\/(p|li|h2|h3|td|th|summary|div)>/g, ' ¶ ').replace(/<[^>]+>/g, '').replace(/&\w+;/g, ' ');
    const set = new Set();
    for (const block of text.toLowerCase().split('¶')) {
      const w = block.match(/[\p{L}\p{N}]+/gu) || [];
      for (let i = 0; i + N <= w.length; i++) set.add(w.slice(i, i + N).join(' '));
    }
    docs.push({ f, meta, body, c, set });
  } catch (e) { docs.push({ f, error: e.message, set: new Set() }); }
}
const seen = new Map();
docs.forEach((d, i) => { for (const s of d.set) { const l = seen.get(s); if (l) l.push(i); else seen.set(s, [i]); } });
const titles = new Map(), urls = new Map();
for (const d of docs) if (d.meta) { for (const [m, k] of [[titles, d.meta.title], [urls, d.meta.url]]) m.set(k, (m.get(k) || 0) + 1); }

let bad = 0, count = 0, low = 100;
docs.forEach((d, i) => {
  if (only.length && !only.some(o => d.f.startsWith(o))) return;
  count++;
  const p = [];
  if (d.error) p.push(d.error);
  else {
    const { meta: m, body, c } = d;
    if (!valid.has(m.url)) p.push('unknown url ' + m.url);
    if (urls.get(m.url) > 1) p.push('url used twice');
    if (titles.get(m.title) > 1) p.push('title used twice');
    for (const k of ['url', 'keyword', 'title', 'description', 'h1', 'updated']) if (!m[k]) p.push('no ' + k);
    if ((m.title || '').length > 60) p.push('title ' + m.title.length + ' chars');
    if ((m.description || '').length > 160) p.push('description ' + m.description.length + ' chars');
    if (c.words < MIN_WORDS) p.push(c.words + ' words');
    if (c.faqs.length < 5) p.push('only ' + c.faqs.length + ' questions');
    if (!/^> \*\*Quick answer:\*\*/m.test(body)) p.push('no quick answer');
    const links = [...body.matchAll(/\]\((\/[^)#?]*)[^)]*\)/g)].map(x => x[1].replace(/(.)\/$/, '$1'));
    for (const l of new Set(links)) if (!valid.has(l)) p.push('broken link ' + l);
    if (new Set(links).size < 4) p.push('fewer than 4 internal links');
    let shared = 0; const who = new Map();
    for (const s of d.set) { const l = seen.get(s); if (l.length > 1) { shared++; for (const j of l) if (j !== i) who.set(j, (who.get(j) || 0) + 1); } }
    const unique = 100 - 100 * shared / Math.max(1, d.set.size);
    low = Math.min(low, unique);
    if (unique < MIN_UNIQUE) {
      const top = [...who].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([j]) => docs[j].f);
      const eg = [...d.set].filter(s => seen.get(s).length > 1).filter((_, k) => k % N === 0).slice(0, 8);
      p.push(`unique ${unique.toFixed(1)}% (shares with ${top.join(', ')}; e.g. "${eg.join('" | "')}")`);
    }
  }
  if (p.length) { bad++; console.log(d.f + ': ' + p.join('; ')); }
});
console.log(`${count} pages checked, ${bad} with problems, lowest uniqueness ${low.toFixed(1)}%`);
process.exitCode = bad ? 1 : 0;
