// Enquiries sent from the website forms: POST /api/lead, and their admin pages.
import { esc, fmtDate, send, redirect, readForm, readRaw, csvCell } from './ui.mjs';

const FIELDS = [['name', 'Name', 120], ['company', 'Organisation', 160], ['phone', 'Phone / WhatsApp', 40], ['email', 'Email', 160], ['country', 'Country', 80], ['city', 'City', 120], ['service', 'Staff needed', 160], ['headcount', 'Number of staff', 20], ['mode', 'Employment type', 60], ['budget', 'Budget', 80], ['vacancy', 'Vacancy', 300], ['role', 'Job wanted', 120], ['nationality', 'Nationality', 80], ['experience', 'Experience (years)', 20], ['message', 'Message', 4000]];
const TYPES = ['staff request', 'consultation', 'partnership', 'job seeker', 'job application'];
const STATUSES = ['new', 'contacted', 'won', 'closed'];

export function createLeads({ db, clientIp }) {
  db.exec(`CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', notes TEXT NOT NULL DEFAULT '', type TEXT NOT NULL, page TEXT NOT NULL DEFAULT '', data TEXT NOT NULL, ip TEXT)`);
  const hits = new Map();
  const limited = ip => {
    const now = Date.now(); const list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
    if (hits.size > 5000) hits.clear();
    if (list.length >= 10) return true;
    list.push(now); hits.set(ip, list); return false;
  };

  async function submit(req, res, json) {
    let b; try { b = JSON.parse(await readRaw(req, 30000)); } catch { b = null; }
    if (!b || typeof b !== 'object') return json(res, 400, { ok: false, error: 'Please check the form and try again.' });
    if (b.website) return json(res, 200, { ok: true }); // honeypot
    const d = {}; for (const [k, , max] of FIELDS) { const v = typeof b[k] === 'string' ? b[k].replace(/\u0000/g, '').trim().slice(0, max) : ''; if (v) d[k] = v; }
    if (!d.name) return json(res, 400, { ok: false, error: 'Please enter your name.' });
    if (d.phone && !/^[+\d][\d\s()-]{6,20}$/.test(d.phone)) return json(res, 400, { ok: false, error: 'Please enter a valid phone number, with the country code.' });
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    if (!d.phone && !d.email) return json(res, 400, { ok: false, error: 'Please enter a phone number or email address.' });
    if (limited(clientIp(req))) return json(res, 429, { ok: false, error: 'Too many requests from this connection. Please try again in an hour.' });
    db.prepare('INSERT INTO leads(created_at,type,page,data,ip) VALUES(?,?,?,?,?)').run(new Date().toISOString(), TYPES.includes(b.type) ? b.type : 'staff request', /^\/[\w\-/]*$/.test(b.page || '') ? b.page.slice(0, 300) : '', JSON.stringify(d), clientIp(req));
    json(res, 200, { ok: true });
  }

  const row = r => ({ ...r, d: JSON.parse(r.data) });
  const recent = n => db.prepare('SELECT * FROM leads ORDER BY id DESC LIMIT ?').all(n).map(row);
  const table = rows => `<div class="rows"><table><tr><th>Received</th><th>Name</th><th>Request</th><th>Contact</th><th>Status</th></tr>${rows.map(r => `<tr><td>${fmtDate(r.created_at)}</td><td><a href="/admin/leads/${r.id}"><b>${esc(r.d.name)}</b></a></td><td>${esc(r.d.service || r.d.role || r.d.company || '')}${r.d.headcount ? ' × ' + esc(r.d.headcount) : ''}<br><span class="muted">${esc(r.type)}${r.d.country ? ' · ' + esc(r.d.country) : ''}</span></td><td>${esc(r.d.phone || '')}<br><span class="muted">${esc(r.d.email || '')}</span></td><td><span class="badge ${r.status === 'won' ? 'placed' : r.status}">${r.status}</span></td></tr>`).join('')}</table></div>`;

  // Add an enquiry that came by phone or WhatsApp, or correct one.
  async function form(req, res, page, found) {
    let d = found ? JSON.parse(found.data) : {}; let type = found?.type || TYPES[0]; let err = '';
    if (req.method === 'POST') {
      const b = await readForm(req); d = {}; type = TYPES.includes(b.get('type')) ? b.get('type') : type;
      for (const [k, , max] of FIELDS) { const v = (b.get(k) || '').replace(/\u0000/g, '').trim().slice(0, max); if (v) d[k] = v; }
      if (!d.name) err = 'Enter a name.'; else if (!d.phone && !d.email) err = 'Enter a phone number or an email address.';
      else if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) err = 'The email address is not valid.';
      if (!err) {
        if (found) db.prepare('UPDATE leads SET type=?, data=? WHERE id=?').run(type, JSON.stringify(d), found.id);
        const id = found ? found.id : db.prepare('INSERT INTO leads(created_at,type,page,data,ip) VALUES(?,?,?,?,?)').run(new Date().toISOString(), type, '', JSON.stringify(d), '').lastInsertRowid;
        return redirect(res, '/admin/leads/' + id);
      }
    }
    const title = found ? 'Edit enquiry' : 'Add an enquiry';
    return send(res, err ? 400 : 200, page(title, `<p><a href="/admin/leads${found ? '/' + found.id : ''}">← Back</a></p><h1 class="t">${title}</h1><p class="lead">${found ? 'Correct or complete the details.' : 'For requests that reach you by phone, WhatsApp or in person.'}</p>${err ? `<p class="flash bad" role="alert">${err}</p>` : ''}<form method="post" class="edit" data-dirty><section class="panel item"><div class="flds"><label>Type<select name="type">${TYPES.map(t => `<option${t === type ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${FIELDS.map(([k, l, max]) => k === 'message' ? `<label class="wide">${l}<textarea name="${k}" rows="5" maxlength="${max}">${esc(d[k])}</textarea></label>` : `<label>${l}<input name="${k}" value="${esc(d[k])}" maxlength="${max}"${k === 'name' ? ' required' : k === 'email' ? ' type="email"' : ''}></label>`).join('')}</div></section><div class="savebar"><button>Save</button></div></form>`, '/admin/leads'));
  }

  async function admin(req, res, url, parts, page) {
    const post = req.method === 'POST';
    if (parts[2] === 'new') return form(req, res, page);
    if (parts[2] === 'export.csv' && !post) {
      const out = [['received', 'status', 'type', 'page', ...FIELDS.map(f => f[1]), 'notes'].map(csvCell).join(',')];
      for (const r of db.prepare('SELECT * FROM leads ORDER BY id DESC').all().map(row)) out.push([r.created_at, r.status, r.type, r.page, ...FIELDS.map(f => r.d[f[0]]), r.notes].map(csvCell).join(','));
      return send(res, 200, '\ufeff' + out.join('\r\n'), 'text/csv; charset=utf-8', { 'Content-Disposition': `attachment; filename="hirestaffgcc-enquiries-${new Date().toISOString().slice(0, 10)}.csv"` });
    }
    if (parts[2]) {
      const found = db.prepare('SELECT * FROM leads WHERE id=?').get(Number(parts[2]) || 0);
      if (!found) return send(res, 404, page('Not found', '<div class="empty">Enquiry not found. <a href="/admin/leads">All enquiries</a></div>', '/admin/leads'));
      if (parts[3] === 'edit') return form(req, res, page, found);
      if (post) {
        const b = await readForm(req); const a = b.get('action');
        if (a === 'save') db.prepare('UPDATE leads SET status=?, notes=? WHERE id=?').run(STATUSES.includes(b.get('status')) ? b.get('status') : found.status, (b.get('notes') || '').slice(0, 5000), found.id);
        if (a === 'delete') { db.prepare('DELETE FROM leads WHERE id=?').run(found.id); return redirect(res, '/admin/leads'); }
        return redirect(res, '/admin/leads/' + found.id);
      }
      const r = row(found); const wa = (r.d.phone || '').replace(/\D/g, '');
      return send(res, 200, page(r.d.name, `<p><a href="/admin/leads">← All enquiries</a> · <a href="/admin/leads/${found.id}/edit">Edit details</a></p><div class="cv"><div class="paper"><section class="sec"><h1 class="t">${esc(r.d.name)}</h1><p class="lead">${esc(r.type)} · ${fmtDate(r.created_at)}${r.page ? ` · sent from <a href="${esc(r.page)}" target="_blank">${esc(r.page)}</a>` : ''}</p><dl>${FIELDS.filter(f => r.d[f[0]]).map(f => `<dt>${f[1]}</dt><dd>${esc(r.d[f[0]])}</dd>`).join('')}</dl></section></div><aside class="side"><div class="box"><h3>Follow-up</h3><form method="post"><input type="hidden" name="action" value="save"><label>Status <select name="status">${STATUSES.map(s => `<option${s === r.status ? ' selected' : ''}>${s}</option>`).join('')}</select></label><label>Notes<textarea name="notes" rows="6" style="width:100%">${esc(r.notes)}</textarea></label><button>Save</button></form></div><div class="box"><h3>Contact</h3>${wa ? `<p><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${wa}">Open WhatsApp chat</a></p>` : ''}${r.d.email ? `<p><a class="btn ghost" href="mailto:${esc(r.d.email)}">Send email</a></p>` : ''}</div><div class="box"><h3>Delete enquiry</h3><form method="post" onsubmit="return confirm('Delete this enquiry permanently? This cannot be undone.')"><input type="hidden" name="action" value="delete"><button class="danger">Delete permanently</button></form></div></aside></div>`, '/admin/leads'));
    }
    const status = STATUSES.includes(url.searchParams.get('status')) ? url.searchParams.get('status') : ''; const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const pg = Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1);
    const type = TYPES.includes(url.searchParams.get('type')) ? url.searchParams.get('type') : ''; const where = []; const args = []; if (type) { where.push('type=?'); args.push(type); } if (status) { where.push('status=?'); args.push(status); } if (q) { where.push('(data LIKE ? OR notes LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) n FROM leads ${w}`).get(...args).n;
    const rows = db.prepare(`SELECT * FROM leads ${w} ORDER BY id DESC LIMIT 50 OFFSET ?`).all(...args, (pg - 1) * 50).map(row);
    const link = o => '/admin/leads?' + new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...(type && { type }), ...o });
    return send(res, 200, page('Enquiries', `<h1 class="t">Enquiries</h1><p class="lead">Requests sent from the forms on the website.</p><div class="tabs"><a href="/admin/leads"${status || type ? '' : ' class="on"'}>All</a><a href="/admin/leads?type=job+application"${type === 'job application' ? ' class="on"' : ''}>Job applications</a>${STATUSES.map(s => `<a href="/admin/leads?status=${s}"${s === status ? ' class="on"' : ''}>${s[0].toUpperCase() + s.slice(1)}</a>`).join('')}</div><form class="search"><input type="search" name="q" value="${esc(q)}" placeholder="Search name, phone, email, job">${type ? `<input type="hidden" name="type" value="${type}">` : ''}${status ? `<input type="hidden" name="status" value="${status}">` : ''}<button>Search</button><a class="btn ghost" href="/admin/leads/new">Add an enquiry</a><a class="btn ghost" href="/admin/leads/export.csv">Export CSV</a></form>${rows.length ? table(rows) : '<div class="empty">No enquiries here yet.</div>'}<div class="pager">${pg > 1 ? `<a class="btn ghost" href="${esc(link({ page: pg - 1 }))}">← Newer</a>` : ''}${pg * 50 < total ? `<a class="btn ghost" href="${esc(link({ page: pg + 1 }))}">Older →</a>` : ''}</div>`, '/admin/leads'));
  }
  return { submit, admin, recent, table, newCount: () => db.prepare("SELECT COUNT(*) n FROM leads WHERE status='new'").get().n };
}
