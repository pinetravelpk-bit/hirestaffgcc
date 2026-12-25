// Admin page "Backups": a copy of the website content is kept at every publish, and any copy can be put back.
import fs from 'node:fs';
import path from 'node:path';
import { esc, fmtDate, send, redirect, readForm } from './ui.mjs';

const KEEP = 40;
const NAME = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-(publish|before)\.json$/;
const PARTS = ['settings', 'texts', 'images', 'menu'];
const n = o => Object.keys(o || {}).length;

export function createVersions({ db, PUB, MEDIA, snapshot, put, touch }) {
  const DIR = path.join(PUB, 'history'); fs.mkdirSync(DIR, { recursive: true });
  const names = () => fs.readdirSync(DIR).filter(f => NAME.test(f)).sort().reverse();
  const time = f => f.slice(0, 24).replace(/T(\d\d)-(\d\d)-(\d\d)-(\d+)Z/, 'T$1:$2:$3.$4Z');
  function keep(kind, content) {
    fs.writeFileSync(path.join(DIR, `${new Date().toISOString().replace(/[:.]/g, '-')}-${kind}.json`), JSON.stringify(content));
    for (const f of names().slice(KEEP)) fs.rmSync(path.join(DIR, f), { force: true });
  }
  // The content that was live before backups existed is the first copy.
  if (!names().length) try { const c = JSON.parse(fs.readFileSync(path.join(PUB, 'live.json'), 'utf8')); if (c.settings) keep('publish', c); } catch { /* never published */ }

  function restore(file) {
    // A picture deleted since then is left out, so the page shows its standard picture.
    const c = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'), (k, v) => typeof v === 'string' && /^\/uploads\/[\w.-]+$/.test(v) && !fs.existsSync(path.join(MEDIA, path.basename(v))) ? undefined : v);
    keep('before', snapshot());
    db.exec('BEGIN');
    try {
      db.exec("DELETE FROM site_content WHERE key IN ('settings','texts','images','menu') OR key LIKE 'list:%'; DELETE FROM site_pages;");
      for (const k of PARTS) if (n(c[k])) put(k, c[k]);
      for (const [k, v] of Object.entries(c.lists || {})) put('list:' + k, v);
      const add = db.prepare('INSERT INTO site_pages VALUES(?,?,?)'); const now = new Date().toISOString();
      for (const [u, e] of Object.entries(c.pages || {})) add.run(u, JSON.stringify(e), now);
      touch(); db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  const about = c => [`${n(c.pages)} edited or added pages`, `${n(c.texts)} changed texts`, `${(c.lists?.jobs || []).length} jobs`, `${n(c.images)} changed images`].join(' · ');

  async function admin(req, res, url, parts, page) {
    const file = NAME.test(parts[2] || '') && names().includes(parts[2]) ? parts[2] : '';
    if (parts[2] && parts[2] !== 'now' && !file) return send(res, 404, page('Not found', '<div class="empty">This copy no longer exists. <a href="/admin/versions">All copies</a></div>', '/admin/versions'));
    if (req.method === 'POST') { const b = await readForm(req); if (file && b.get('action') === 'restore') { restore(file); return redirect(res, '/admin/versions?restored'); } return redirect(res, '/admin/versions'); }
    if (parts[2]) return send(res, 200, file ? fs.readFileSync(path.join(DIR, file)) : JSON.stringify(snapshot()), 'application/json; charset=utf-8', { 'Content-Disposition': `attachment; filename="hirestaffgcc-content-${file ? file.slice(0, 19) : new Date().toISOString().slice(0, 10)}.json"` });
    const rows = names().map(f => { let c = {}; try { c = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch { /* shown as empty */ } return `<tr><td><b>${fmtDate(time(f))}</b><br><span class="muted">${f.endsWith('before.json') ? 'Saved before going back to an older copy' : 'Published'}</span></td><td>${esc(about(c))}</td><td><a class="btn ghost" href="/admin/versions/${f}">Download</a> <form method="post" action="/admin/versions/${f}" style="display:inline"><button class="btn ghost" name="action" value="restore" data-confirm="Go back to this copy? What you have now is saved as a copy first.">Go back to this</button></form></td></tr>`; }).join('');
    send(res, 200, page('Backups', `<h1 class="t">Backups</h1><p class="lead">A copy of your website content is kept every time you publish (the last ${KEEP}). It holds pages, texts, jobs, menu, image choices and settings. Candidates, enquiries and the picture files are not part of it.</p>${url.searchParams.has('restored') ? '<p class="flash" role="status">The older copy is back in the admin. Check it, then press "Publish changes" to put it on the website.</p>' : ''}<p><a class="btn ghost" href="/admin/versions/now">Download the content as it is now</a></p>${rows ? `<div class="rows"><table><tr><th>Copy</th><th>Contains</th><th></th></tr>${rows}</table></div>` : '<div class="empty">No copies yet. The first one is made when you publish.</div>'}`, '/admin/versions'));
  }
  return { keep, admin };
}
