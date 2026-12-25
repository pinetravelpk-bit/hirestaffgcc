// Admin pages "Visitors" and "Google visits". The counts come from collect-stats.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { esc, fmtDate, send } from './ui.mjs';

const RANGES = [7, 30, 90];
const num = n => Number(n || 0).toLocaleString('en');
const show = p => { try { return decodeURIComponent(p); } catch { return p; } };
const link = p => `<a href="${esc(p)}" target="_blank">${esc(show(p))}</a>`;
const dayName = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const tile = (n, t, sub = '') => `<div class="tile"><b${String(n).length > 12 ? ' class="long"' : ''}>${n}</b><strong>${t}</strong><span>${sub}</span></div>`;

export function columns(title, rows, unit) {
  const max = Math.max(...rows.map(r => r[1]), 1); const pow = 10 ** Math.floor(Math.log10(max));
  const ceil = Math.max(2, [1, 2, 4, 6, 8, 10].map(k => k * pow).find(k => k >= max));
  const marks = [0, Math.floor((rows.length - 1) / 2), rows.length - 1];
  return `<section class="panel chart"><h2>${title}</h2><div class="plot"><div class="ys" aria-hidden="true"><span>${num(ceil)}</span><span>${num(ceil / 2)}</span><span>0</span></div><div class="cols">${rows.map(([d, n]) => `<div class="col" tabindex="0" data-tip="${num(n)} ${unit}" data-day="${dayName(d)}" aria-label="${dayName(d)}: ${num(n)} ${unit}"><i style="height:${(n / ceil * 100).toFixed(1)}%"></i></div>`).join('')}</div><div class="xs" aria-hidden="true">${marks.map(i => `<span>${dayName(rows[i][0])}</span>`).join('')}</div></div><details><summary>Show as a table</summary><div class="rows"><table><tr><th>Day</th><th>${unit[0].toUpperCase() + unit.slice(1)}</th></tr>${rows.slice().reverse().map(([d, n]) => `<tr><td>${dayName(d)}</td><td>${num(n)}</td></tr>`).join('')}</table></div></details></section>`;
}

export function createStats({ DATA, SITE }) {
  let cache = { mtime: -1, data: { updated: '', days: {} } };
  function read() {
    try { const f = path.join(DATA, 'stats.json'); const m = fs.statSync(f).mtimeMs; if (m !== cache.mtime) cache = { mtime: m, data: JSON.parse(fs.readFileSync(f, 'utf8')) }; } catch { /* nothing counted yet */ }
    return cache.data;
  }
  const lastDays = n => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
  const series = (n, key) => { const { days } = read(); return lastDays(n).map(d => [d, days[d]?.[key] || 0]); };
  const sum = rows => rows.reduce((a, r) => a + r[1], 0);
  function merged(n, key) { const { days } = read(); const o = {}; for (const d of lastDays(n)) for (const [k, v] of Object.entries(days[d]?.[key] || {})) o[k] = (o[k] || 0) + v; return Object.entries(o).sort((a, b) => b[1] - a[1]); }
  const sitemap = () => { try { return [...fs.readFileSync(path.join(SITE, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname.replace(/\/+$/, '') || '/'); } catch { return []; } };
  function google() {
    const read1 = new Map(); let last = '';
    for (const D of Object.values(read().days)) for (const [p, [n, status, at]] of Object.entries(D.gpages || {})) {
      const o = read1.get(p) || { n: 0, at: '', status: 0 }; o.n += n; if (at > o.at) { o.at = at; o.status = status; } read1.set(p, o); if (at > last && p !== '/sitemap.xml') last = at;
    }
    const pages = sitemap().map(p => ({ p, ...read1.get(p) }));
    return { pages, done: pages.filter(x => x.at).length, last, problems: [...read1].filter(([, o]) => o.status >= 400).map(([p, o]) => ({ p, ...o })), sitemap: read1.get('/sitemap.xml') };
  }
  const note = () => { const u = read().updated; return u ? `Counted ${fmtDate(u)}. Updates every 10 minutes.` : 'Nothing counted yet. Numbers appear within 10 minutes.'; };
  const table = (head, rows, none) => rows.length ? `<div class="rows"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>` : `<div class="empty">${none}</div>`;

  function visitors(res, url, page) {
    const n = RANGES.includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
    const v = series(n, 'visitors'); const total = sum(v); const phone = sum(series(n, 'phone')); const views = sum(series(n, 'views'));
    send(res, 200, page('Visitors', `<h1 class="t">Visitors</h1><p class="lead">People who opened the website, without search engines and most robots. It is a close estimate. ${note()}</p><div class="tabs">${RANGES.map(r => `<a href="/admin/visitors?days=${r}"${r === n ? ' class="on" aria-current="page"' : ''}>Last ${r} days</a>`).join('')}</div>
<div class="tiles">${tile(num(total), 'Visitors', 'Each person counts once a day')}${tile(num(views), 'Pages opened', total ? (views / total).toFixed(1) + ' per visitor' : '')}${tile(total ? Math.round(phone / total * 100) + '%' : '–', 'On a phone', num(phone) + ' visitors')}</div>
${columns('Visitors per day', v, 'visitors')}
<h2>Most opened pages</h2>${table(['Page', 'Opened'], merged(n, 'pages').slice(0, 25).map(([p, c]) => [link(p), num(c)]), 'No visits in this period.')}
<h2>Where they came from</h2>${table(['Website', 'Visitors'], merged(n, 'refs').slice(0, 15).map(([h, c]) => [h === 'direct' ? 'Opened directly, or not known' : esc(h), num(c)]), 'No visits in this period.')}
<h2>Addresses that were not found</h2><p class="muted">Visitors asked for these addresses, but no page exists there. If one appears often, add a page at that address or correct the link.</p>${table(['Address', 'Times'], merged(n, 'missing').slice(0, 15).map(([p, c]) => [esc(show(p)), num(c)]), 'None in this period.')}`, '/admin/visitors'));
  }

  function googlePage(res, url, page) {
    const g = google(); const f = url.searchParams.get('f') === 'waiting' ? 'waiting' : 'read'; const rows = g.pages.filter(x => f === 'read' ? x.at : !x.at).sort((a, b) => (b.at || '').localeCompare(a.at || '')); const week = sum(series(7, 'google'));
    const bots = merged(30, 'bots');
    send(res, 200, page('Google visits', `<h1 class="t">Google visits</h1><p class="lead">When Google reads your pages. Reading comes first; Google then decides which pages to show in search. To see which ones are shown, open <a href="https://search.google.com/search-console" target="_blank" rel="noopener">Google Search Console</a>. ${note()}</p>
<div class="tiles">${tile(`${num(g.done)} of ${num(g.pages.length)}`, 'Pages read', 'From your sitemap')}${tile(g.last ? fmtDate(g.last) : 'Not yet', 'Last page read')}${tile(num(week), 'Requests in 7 days', 'Pages and files')}${tile(g.sitemap ? fmtDate(g.sitemap.at) : 'Not yet', 'Sitemap read', 'The list of your pages')}</div>
${columns('Google requests per day, last 30 days', series(30, 'google'), 'requests')}
${g.problems.length ? `<h2>Problems Google met</h2>${table(['Address', 'Answer', 'Last time'], g.problems.slice(0, 30).map(x => [esc(show(x.p)), x.status === 404 ? 'Not found (404)' : 'Error ' + x.status, fmtDate(x.at)]), '')}` : ''}
<h2>Your pages</h2><div class="tabs"><a href="/admin/google"${f === 'read' ? ' class="on"' : ''}>Read by Google (${num(g.done)})</a><a href="/admin/google?f=waiting"${f === 'waiting' ? ' class="on"' : ''}>Not read yet (${num(g.pages.length - g.done)})</a></div>
${table(f === 'read' ? ['Page', 'Last read', 'Times'] : ['Page'], rows.map(x => f === 'read' ? [link(x.p), fmtDate(x.at), num(x.n)] : [link(x.p)]), f === 'read' ? 'Google has not read any of these pages yet.' : 'Google has read every page.')}
<h2>Other search engines and AI assistants, last 30 days</h2><p class="muted">Counted by the name each robot gives.</p>${table(['Name', 'Requests'], bots.map(([b, c]) => [b, num(c)]), 'None yet.')}`, '/admin/google'));
  }

  return {
    admin(req, res, url, parts, page) { if (parts[1] === 'visitors') visitors(res, url, page); else if (parts[1] === 'google') googlePage(res, url, page); else return false; return true; },
    summary() { const g = google(); return { chart: columns('Visitors, last 14 days', series(14, 'visitors'), 'visitors'), week: num(sum(series(7, 'visitors'))), google: `${num(g.done)} of ${num(g.pages.length)}`, last: g.last }; },
  };
}
