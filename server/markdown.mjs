// Page text (a small Markdown subset) to site HTML. Used by scripts/build-copy.mjs,
// scripts/apply-content.mjs and the admin preview.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/!\[([^\]]*)\]\(((?:https:\/\/|\/)[^)\s]+)\)/g, (_, t, u) => `<img class="copy-img" src="${u}" alt="${t}" loading="lazy" decoding="async">`)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, t, u) => !/^(\/|#|https?:|mailto:|tel:)/i.test(u) ? t : `<a href="${u}"${/^https?:/.test(u) ? ' rel="noopener" target="_blank"' : ''}>${t}</a>`);
const plain = s => s.replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const slug = s => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function convertBody(src) {
  const lines = String(src).replace(/\r/g, '').split('\n');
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
      inFaq = /frequently asked questions|faqs?$|^الأسئلة الشائعة$/i.test(t);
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
  const words = text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  const label = toc.some(([, t]) => /[\u0600-\u06ff]/.test(t)) ? 'في هذه الصفحة' : 'On this page';
  const nav = toc.length > 3 ? `<nav class="copy-toc" aria-label="${label}"><strong>${label}</strong><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>` : '';
  return { html: `<div class="page-copy">${nav}${out.join('')}</div>`, faqs, words };
}


export function parsePage(src, file = '') {
  const m = String(src).replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error('Missing front matter: ' + file);
  const meta = Object.fromEntries(m[1].split('\n').filter(Boolean).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  return { meta, body: m[2].trim() };
}
