// Converts content/pages/*.md (long-form page copy) into lib/page-copy-data.mjs.
// Run: node scripts/build-copy.mjs   (the generated module is committed, so the
// server build does not need this step).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const dir = path.join(root, 'content', 'pages');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u}"${/^https?:/.test(u) ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`);
const plain = s => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const slug = s => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function convert(src, file) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Missing front matter: ' + file);
  const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  const lines = m[2].replace(/\r/g, '').split('\n');
  const out = [], faqs = [], toc = [];
  let inFaq = false, q = null, qa = [], para = [], list = null, table = null, open = false;
  const flushPara = () => { if (para.length) { const t = para.join(' '); if (q) qa.push(t); else out.push(`<p>${inline(t)}</p>`); para = []; } };
  const flushList = () => { if (list) { const html = `<${list.tag}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`; if (q) qa.push({ html }); else out.push(html); list = null; } };
  const flushTable = () => { if (table) { const [h, ...rows] = table; out.push(`<div class="copy-table"><table><thead><tr>${h.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${inline(c)}</td>` : `<th scope="row">${inline(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`); table = null; } };
  const flushQ = () => { if (q) { faqs.push([plain(q), qa.map(x => typeof x === 'string' ? plain(x) : x.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).join(' ')]); out.push(`<details><summary>${inline(q)}</summary>${qa.map(x => typeof x === 'string' ? `<p>${inline(x)}</p>` : x.html).join('')}</details>`); q = null; qa = []; } };
  const flushAll = () => { flushPara(); flushList(); flushTable(); };
  const closeSection = () => { flushAll(); flushQ(); if (inFaq) { out.push('</div>'); inFaq = false; } if (open) { out.push('</section>'); open = false; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^## /.test(line)) {
      closeSection();
      const t = line.slice(3).trim();
      const id = slug(t);
      toc.push([id, plain(t)]);
      inFaq = /frequently asked questions|faqs?$/i.test(t);
      out.push(`<section class="deep-panel copy-section${inFaq ? ' copy-faq' : ''}" id="${id}"><h2>${inline(t)}</h2>${inFaq ? '<div class="deep-faq">' : ''}`);
      open = true; continue;
    }
    if (/^### /.test(line)) { flushAll(); flushQ(); if (inFaq) { q = line.slice(4).trim(); } else out.push(`<h3>${inline(line.slice(4).trim())}</h3>`); continue; }
    if (/^> /.test(line)) { flushAll(); out.push(`<div class="answer-box"><p>${inline(line.slice(2))}</p></div>`); continue; }
    if (/^\|/.test(line)) { flushPara(); flushList(); if (/^\|[\s:|-]+\|$/.test(line)) continue; (table = table || []).push(line.slice(1, -1).split('|').map(c => c.trim())); continue; }
    const li = line.match(/^(- |\d+\. )(.*)$/);
    if (li) { flushPara(); flushTable(); const tag = li[1] === '- ' ? 'ul' : 'ol'; if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; } list.items.push(li[2]); continue; }
    if (!line.trim()) { flushAll(); continue; }
    flushList(); flushTable(); para.push(line.trim());
  }
  closeSection();
  const text = out.join(' ').replace(/<[^>]+>/g, ' ');
  const words = text.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
  const nav = toc.length > 3 ? `<nav class="copy-toc" aria-label="On this page"><strong>On this page</strong><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>` : '';
  return { url: meta.url, title: meta.title, description: meta.description, h1: meta.h1 || '', keyword: meta.keyword || '', updated: meta.updated || '', html: `<div class="page-copy">${nav}${out.join('')}</div>`, faqs, words };
}

const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort() : [];
const data = {};
for (const f of files) {
  const c = convert(fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n'), f);
  if (!c.url) throw new Error('Missing url in ' + f);
  if (data[c.url]) throw new Error('Duplicate url ' + c.url);
  data[c.url] = c;
}
fs.writeFileSync(path.join(root, 'lib', 'page-copy-data.mjs'), '// Generated by scripts/build-copy.mjs from content/pages. Do not edit by hand.\nexport default ' + JSON.stringify(data) + ';\n');
const short = Object.values(data).filter(d => d.words < 2000);
console.log(`${files.length} pages written to lib/page-copy-data.mjs` + (short.length ? `\nUnder 2,000 words: ${short.map(d => d.url + ' (' + d.words + ')').join(', ')}` : ''));
for (const d of Object.values(data)) { if (d.title.length > 60) console.log('Title over 60 chars:', d.url, d.title.length); if (d.description.length > 160) console.log('Description over 160 chars:', d.url, d.description.length); }
