// Admin login, dashboard and candidate profiles. Enquiries are in leads.mjs, website content in cms.mjs. Every page except login/forgot/reset needs a session (auth.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { MIN_PASSWORD } from './auth.mjs';
import { esc, fmtDate, send, redirect, readForm, sameOrigin, createShell } from './ui.mjs';

const STATUSES = ['new', 'reviewed', 'shortlisted', 'placed', 'rejected'];
const age = dob => { const t = Date.parse(dob); return Number.isFinite(t) ? Math.floor((Date.now() - t) / 31557600000) : ''; };
const mb = n => (n / 1048576).toFixed(1) + ' MB';

const CSS = `*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,Segoe UI,Arial,sans-serif;background:#eef4f8;color:#0b2239}
a{color:#075f93}header.top{background:linear-gradient(90deg,#03182d,#06425f);color:#fff;padding:14px 24px;display:flex;align-items:center;gap:18px;flex-wrap:wrap}
header.top a{color:#fff;text-decoration:none;font-weight:700}header.top .sp{flex:1}main{max-width:1240px;margin:0 auto;padding:22px}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}.stats a{background:#fff;border:1px solid #cfe0ea;border-radius:12px;padding:10px 16px;text-decoration:none;color:#0b2239}
.stats a.on{border-color:#00808e;box-shadow:0 0 0 2px #00808e33}.stats b{display:block;font-size:22px}
form.search{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}input,select,textarea{font:inherit;padding:9px 11px;border:1px solid #b9cfdc;border-radius:9px;background:#fff}
input[type=search]{flex:1;min-width:220px}button,.btn{font:inherit;font-weight:700;border:0;border-radius:9px;padding:9px 16px;background:#f5c75d;color:#03182d;cursor:pointer;text-decoration:none;display:inline-block}
.btn.ghost{background:#fff;border:1px solid #b9cfdc}.btn.danger,button.danger{background:#c0392b;color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
.card{background:#fff;border:1px solid #d5e4ee;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;display:flex;flex-direction:column}
.card img{width:100%;height:220px;object-fit:cover;background:#dde8ef}.card .b{padding:12px 14px}.card h3{margin:0 0 2px;font-size:17px}.card small{color:#4a6478;display:block}
.badge{display:inline-block;font-size:12px;font-weight:700;padding:2px 9px;border-radius:20px;background:#e2edf3;color:#0b4f78;text-transform:capitalize}
.badge.new{background:#fff1c7;color:#7a5700}.badge.shortlisted{background:#d6f5e3;color:#11683a}.badge.placed{background:#cfe9ff;color:#0b4f78}.badge.rejected{background:#fbe0dd;color:#8c2318}
.pager{display:flex;gap:8px;justify-content:center;margin:20px 0}.empty{background:#fff;border-radius:14px;padding:40px;text-align:center}
.cv{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}.paper{background:#fff;border-radius:16px;border:1px solid #d5e4ee;overflow:hidden}
.cv-head{display:flex;gap:22px;padding:24px;background:linear-gradient(120deg,#03182d,#06425f);color:#fff;align-items:center}
.cv-head img{width:150px;height:180px;object-fit:cover;border-radius:12px;border:3px solid #ffffff55}.cv-head h1{margin:0;font-size:28px}.cv-head p{margin:4px 0;color:#d6ebf5}
.sec{padding:18px 24px;border-top:1px solid #e3edf3}.sec h2{margin:0 0 10px;font-size:16px;color:#00677b;text-transform:uppercase;letter-spacing:.04em}
dl{display:grid;grid-template-columns:200px minmax(0,1fr);gap:6px 14px;margin:0}dt{color:#4a6478;font-weight:600}dd{margin:0;white-space:pre-wrap;word-break:break-word}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e3edf3;vertical-align:top}th{color:#4a6478}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.gallery img{width:100%;height:190px;object-fit:cover;border-radius:10px}
video{width:100%;max-height:480px;border-radius:12px;background:#000}.side{position:sticky;top:16px;display:grid;gap:14px}.box{background:#fff;border:1px solid #d5e4ee;border-radius:14px;padding:16px}
.box h3{margin:0 0 10px;font-size:15px}.box form{display:grid;gap:8px}.muted{color:#4a6478;font-size:13px}
@media(max-width:900px){.cv{grid-template-columns:1fr}.side{position:static}dl{grid-template-columns:1fr}.cv-head{flex-direction:column;text-align:center}}
@media print{header.top,.side,.noprint{display:none!important}body{background:#fff}main{padding:0}.cv{display:block}.paper{border:0}.cv-head{-webkit-print-color-adjust:exact;print-color-adjust:exact}video{display:none}}`;

const authPage = (title, body, msg = '', ok = false) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · HireStaff GCC admin</title><style>${CSS}.auth{max-width:410px;margin:9vh auto;padding:0 16px}.auth .box{padding:26px}.auth form{display:grid;gap:12px}.auth h1{font-size:22px;margin:0 0 14px}.auth label{display:grid;gap:4px;font-weight:600}.msg{padding:10px 12px;border-radius:9px;background:#fbe0dd;color:#8c2318;margin:0 0 12px}.msg.ok{background:#d6f5e3;color:#11683a}</style></head><body><main class="auth"><div class="box"><h1>${esc(title)}</h1>${msg ? `<p class="msg${ok ? ' ok' : ''}" role="alert">${esc(msg)}</p>` : ''}${body}</div></main></body></html>`;
const pwField = (name, label, ac) => `<label>${label}<input type="password" name="${name}" autocomplete="${ac}" required maxlength="200"${ac === 'new-password' ? ` minlength="${MIN_PASSWORD}"` : ''}></label>`;
const newPwFields = pwField('password', `New password (at least ${MIN_PASSWORD} characters)`, 'new-password') + pwField('confirm', 'Repeat new password', 'new-password');
const pwProblem = b => (b.get('password') || '').length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : b.get('password').length > 200 ? 'That password is too long.' : b.get('password') !== b.get('confirm') ? 'The two passwords do not match.' : '';

const CLIENT_JS = fs.readFileSync(new URL('./admin-client.js', import.meta.url));
const readBody = req => readForm(req, 200000);

export function adminRoutes({ auth, clientIp, db, UPLOADS, SECTIONS, FIELDS, MIME, leads, cms, stats }) {
  const newProfiles = () => db.prepare("SELECT COUNT(*) n FROM profiles WHERE status='new'").get().n;
  const page = createShell(CSS, () => ({ counts: { profiles: newProfiles(), leads: leads.newCount() }, bar: cms.bar() }));
  const get = id => db.prepare('SELECT * FROM profiles WHERE id=?').get(id);
  const filesOf = p => { try { return JSON.parse(p.files); } catch { return []; } };
  const fileUrl = (p, f) => `/admin/file/${p.id}/${encodeURIComponent(f.name)}`;

  const loginForm = `<form method="post" action="/admin/login">${pwField('password', 'Password', 'current-password')}<button>Log in</button></form><p><a href="/admin/forgot">Forgot password?</a></p>`;

  // Handles login, logout and password pages. Returns true when the request is finished.
  async function authRoutes(req, res, url) {
    const p = url.pathname.replace(/\/$/, ''); const post = req.method === 'POST'; const ip = clientIp(req);
    if (post && !sameOrigin(req)) { send(res, 403, 'Forbidden', 'text/plain'); return true; }
    if (p === '/admin/login') {
      if (!post) { send(res, 200, authPage('Admin login', loginForm, url.searchParams.has('changed') ? 'Password saved. Please log in.' : '', true)); return true; }
      const b = await readBody(req);
      if (auth.limited('login:' + ip, 8)) { send(res, 429, authPage('Admin login', loginForm, 'Too many attempts. Please wait 15 minutes.')); return true; }
      if (!await auth.verify((b.get('password') || '').slice(0, 200))) { send(res, 401, authPage('Admin login', loginForm, 'Wrong password.')); return true; }
      auth.clearLimit('login:' + ip); redirect(res, '/admin', auth.startSession()); return true;
    }
    if (p === '/admin/forgot') {
      const form = '<form method="post"><label>Admin email<input type="email" name="email" autocomplete="email" required maxlength="200"></label><button>Send reset link</button></form><p><a href="/admin/login">Back to login</a></p>';
      if (!auth.mailReady) { send(res, 200, authPage('Reset password', '<p>Reset by email is not set up yet. Create a reset link on the server with the command <b>hirestaffgcc-admin-link</b>.</p><p><a href="/admin/login">Back to login</a></p>')); return true; }
      if (!post) { send(res, 200, authPage('Reset password', form)); return true; }
      const b = await readBody(req);
      if (auth.limited('forgot:' + ip, 3) || auth.limited('forgot:all', 10)) { send(res, 429, authPage('Reset password', form, 'Too many requests. Please wait 15 minutes.')); return true; }
      auth.sendReset(b.get('email')).catch(e => console.error('reset email failed:', e.message));
      send(res, 200, authPage('Reset password', '<p><a href="/admin/login">Back to login</a></p>', 'If that is the admin email, a reset link is on its way.', true)); return true;
    }
    if (p === '/admin/reset') {
      const b = post ? await readBody(req) : null; const token = (post ? b.get('token') : url.searchParams.get('token')) || '';
      if (!auth.linkValid(token)) { send(res, 400, authPage('Link expired', '<p>This link was already used or has expired. Please create a new one.</p><p><a href="/admin/forgot">Reset password</a></p>')); return true; }
      const form = `<form method="post" action="/admin/reset"><input type="hidden" name="token" value="${esc(token)}">${newPwFields}<button>Save password</button></form>`;
      if (!post) { send(res, 200, authPage('Set admin password', form)); return true; }
      const bad = pwProblem(b); if (bad) { send(res, 400, authPage('Set admin password', form, bad)); return true; }
      if (!auth.useLink(token)) { redirect(res, '/admin/login'); return true; }
      await auth.setPassword(b.get('password')); redirect(res, '/admin/login?changed=1'); return true;
    }
    if (!auth.loggedIn(req)) { redirect(res, '/admin/login'); return true; }
    if (p === '/admin/logout' && post) { redirect(res, '/admin/login', auth.endSession(req)); return true; }
    if (p === '/admin/password') {
      const form = `<form method="post">${pwField('current', 'Current password', 'current-password')}${newPwFields}<button>Change password</button></form><p><a href="/admin">Back to the admin</a></p>`;
      if (!post) { send(res, 200, authPage('Change password', form)); return true; }
      const b = await readBody(req);
      if (auth.limited('change:' + ip, 8)) { send(res, 429, authPage('Change password', form, 'Too many attempts. Please wait 15 minutes.')); return true; }
      const bad = await auth.verify((b.get('current') || '').slice(0, 200)) ? pwProblem(b) : 'Current password is wrong.';
      if (bad) { send(res, 400, authPage('Change password', form, bad)); return true; }
      await auth.setPassword(b.get('password')); redirect(res, '/admin/login?changed=1'); return true;
    }
    return false;
  }

  function list(res, url) {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const status = STATUSES.includes(url.searchParams.get('status')) ? url.searchParams.get('status') : '';
    const pg = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const where = []; const args = [];
    if (status) { where.push('status=?'); args.push(status); }
    if (q) { where.push("(full_name LIKE ? OR ref LIKE ? OR phone LIKE ? OR email LIKE ? OR job_title LIKE ? OR job_category LIKE ? OR country LIKE ? OR city LIKE ? OR nationality LIKE ? OR data LIKE ?)"); for (let i = 0; i < 10; i++) args.push(`%${q}%`); }
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const total = db.prepare(`SELECT COUNT(*) n FROM profiles ${w}`).get(...args).n;
    const rows = db.prepare(`SELECT * FROM profiles ${w} ORDER BY id DESC LIMIT 24 OFFSET ?`).all(...args, (pg - 1) * 24);
    const counts = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM profiles GROUP BY status').all().map(r => [r.status, r.n]));
    const all = Object.values(counts).reduce((a, b) => a + b, 0);
    const qs = (o) => '?' + new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...o }).toString();
    const stats = `<div class="stats"><a href="/admin/profiles${q ? '?q=' + encodeURIComponent(q) : ''}" class="${status ? '' : 'on'}"><b>${all}</b>All profiles</a>${STATUSES.map(s => `<a class="${status === s ? 'on' : ''}" href="/admin/profiles?${new URLSearchParams({ ...(q && { q }), status: s })}"><b>${counts[s] || 0}</b>${s[0].toUpperCase() + s.slice(1)}</a>`).join('')}</div>`;
    const search = `<form class="search" method="get"><input type="search" name="q" value="${esc(q)}" placeholder="Search name, reference, phone, job, country, skills…">${status ? `<input type="hidden" name="status" value="${status}">` : ''}<button>Search</button>${q ? `<a class="btn ghost" href="/admin/profiles${status ? '?status=' + status : ''}">Clear</a>` : ''}</form>`;
    const cards = rows.map(p => {
      const d = JSON.parse(p.data); const photo = filesOf(p).find(f => f.field === 'photos');
      return `<a class="card" href="/admin/p/${p.id}">${photo ? `<img src="${fileUrl(p, photo)}" alt="" loading="lazy">` : '<img alt="">'}<div class="b"><span class="badge ${p.status}">${esc(p.status)}</span> <small style="display:inline">${esc(p.ref)}</small><h3>${esc(p.full_name)}</h3><small>${esc(p.job_title)} · ${esc(p.job_category)}</small><small>${esc(p.gender)}${p.dob ? ', ' + age(p.dob) + ' yrs' : ''} · ${esc(p.nationality)}</small><small>Lives in ${esc(p.city)}, ${esc(p.country)}</small><small>Wants: ${esc((d.preferred_countries || []).join(', '))}</small><small>${esc(d.total_experience)} yrs experience${d.visited_gcc === 'Yes' ? ' · has visited GCC' : ''}${filesOf(p).some(f => f.field === 'video') ? ' · 🎥 video' : ''}</small><small>${fmtDate(p.created_at)}</small></div></a>`;
    }).join('');
    const pages = Math.ceil(total / 24);
    const pager = pages > 1 ? `<div class="pager">${pg > 1 ? `<a class="btn ghost" href="/admin/profiles${qs({ page: pg - 1 })}">← Newer</a>` : ''}<span>Page ${pg} of ${pages}</span>${pg < pages ? `<a class="btn ghost" href="/admin/profiles${qs({ page: pg + 1 })}">Older →</a>` : ''}</div>` : '';
    send(res, 200, page('Candidates', `<h1 class="t">Candidates</h1><p class="lead">People who registered on the website. <a href="/admin/export.csv">Export CSV</a> · <a href="/register/" target="_blank">Add a candidate</a> (opens the registration form)</p>${stats}${search}${rows.length ? `<div class="grid">${cards}</div>` : '<div class="empty">No profiles found.</div>'}${pager}`, '/admin/profiles'));
  }

  function dashboard(res) {
    const tile = (href, n, t, sub) => `<a href="${href}"><b>${n}</b><strong>${t}</strong><span>${sub}</span></a>`;
    const s = stats.summary(); const todo = cms.todo(); const total = db.prepare('SELECT COUNT(*) n FROM profiles').get().n; const recent = leads.recent(6);
    const people = db.prepare('SELECT * FROM profiles ORDER BY id DESC LIMIT 6').all();
    send(res, 200, page('Dashboard', `<h1 class="t">Dashboard</h1><p class="lead">Save your changes in any section, then press "Publish changes" at the top to put them on the website.</p><div class="tiles">${tile('/admin/leads?status=new', leads.newCount(), 'New enquiries', 'Staff requests and messages')}${tile('/admin/profiles?status=new', newProfiles(), 'New candidates', total + ' registered in total')}${tile('/admin/visitors?days=7', s.week, 'Visitors', 'Last 7 days')}${tile('/admin/google', s.google, 'Pages read by Google', s.last ? 'Last on ' + fmtDate(s.last) : 'Not visited yet')}${tile('/admin/list/jobs', cms.jobsOpen(), 'Open jobs', 'Shown on the Job Seekers page')}${tile('/admin/pages', cms.pageCount.toLocaleString('en'), 'Pages', cms.editedPages() + ' edited or added by you')}</div><div class="quick"><a class="btn" href="/admin/list/jobs">Add a job</a><a class="btn ghost" href="/admin/leads/new">Add an enquiry</a><a class="btn ghost" href="/admin/pages/new">Add a page</a><a class="btn ghost" href="/admin/images">Change images</a></div><div class="dash">${s.chart}<section class="panel"><h2>Still to fill in</h2>${todo.length ? `<ul class="todo">${todo.map(([t, href]) => `<li><a href="${href}">${t}<span>Fill in</span></a></li>`).join('')}</ul>` : '<p class="muted">Everything important is filled in.</p>'}</section></div><h2>Latest enquiries</h2>${recent.length ? leads.table(recent) : '<div class="empty">No enquiries yet. Requests from the website forms will appear here.</div>'}<h2>Latest candidates</h2>${people.length ? `<div class="rows"><table><tr><th>Registered</th><th>Name</th><th>Job wanted</th><th>Lives in</th><th>Status</th></tr>${people.map(p => `<tr><td>${fmtDate(p.created_at)}</td><td><a href="/admin/p/${p.id}"><b>${esc(p.full_name)}</b></a></td><td>${esc(p.job_title)}</td><td>${esc([p.city, p.country].filter(Boolean).join(', '))}</td><td><span class="badge ${p.status}">${esc(p.status)}</span></td></tr>`).join('')}</table></div>` : '<div class="empty">No candidates yet.</div>'}`, '/admin'));
  }

  // Corrects a candidate's details. Work history and languages keep what the candidate entered.
  async function editProfile(req, res, p) {
    const d = JSON.parse(p.data); let err = '';
    if (req.method === 'POST') {
      const b = await readBody(req);
      for (const [k, f] of FIELDS) {
        if (f.type === 'json' || !b.has(k)) continue;
        const v = b.get(k).replace(/\r\n?/g, '\n').trim().slice(0, f.type === 'long' ? 3000 : 200);
        if (f.req && !v) err ||= f.label + ' is required.';
        if (f.type === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) err ||= f.label + ' is not a valid date.';
        if (f.type === 'url' && v && !/^https?:\/\//i.test(v)) err ||= f.label + ' must start with https://';
        d[k] = f.type === 'multi' ? v.split(',').map(x => x.trim()).filter(Boolean).slice(0, 12) : v;
      }
      if (!err) {
        db.prepare('UPDATE profiles SET full_name=?,phone=?,email=?,country=?,city=?,nationality=?,job_category=?,job_title=?,gender=?,dob=?,data=? WHERE id=?').run(...['full_name', 'phone', 'email', 'country', 'city', 'nationality', 'job_category', 'job_title', 'gender', 'dob'].map(k => d[k] ?? ''), JSON.stringify(d), p.id);
        return redirect(res, '/admin/p/' + p.id);
      }
    }
    const input = ([k, label]) => { const f = FIELDS.get(k); const v = Array.isArray(d[k]) ? d[k].join(', ') : d[k] ?? ''; return f.type === 'long' ? `<label class="wide">${esc(label)}<textarea name="${k}" rows="4">${esc(v)}</textarea></label>` : `<label>${esc(label)}${f.type === 'multi' ? ' <small>separate with commas</small>' : ''}<input name="${k}" value="${esc(v)}"${f.type === 'date' ? ' type="date"' : ''}></label>`; };
    send(res, err ? 400 : 200, page('Edit ' + p.full_name, `<p><a href="/admin/p/${p.id}">← Back to the profile</a></p><h1 class="t">Edit ${esc(p.full_name)}</h1>${err ? `<p class="flash bad" role="alert">${esc(err)}</p>` : ''}<form method="post" class="edit" data-dirty>${SECTIONS.map(([t, fs]) => { const list = fs.filter(([k]) => FIELDS.get(k).type !== 'json'); return list.length ? `<section class="panel item"><h2>${esc(t)}</h2><div class="flds">${list.map(input).join('')}</div></section>` : ''; }).join('')}<div class="savebar"><button>Save details</button></div></form>`, '/admin/profiles'));
  }

  function valueHtml(key, v) {
    if (Array.isArray(v)) {
      if (key === 'work_history') return v.length ? `<table><tr><th>Employer</th><th>Position</th><th>Country</th><th>From</th><th>To</th><th>Duties</th></tr>${v.map(w => `<tr><td>${esc(w.employer)}</td><td>${esc(w.position)}</td><td>${esc(w.country)}</td><td>${esc(w.from)}</td><td>${esc(w.to)}</td><td>${esc(w.duties)}</td></tr>`).join('')}</table>` : '';
      if (key === 'languages') return v.length ? `<table><tr><th>Language</th><th>Speak</th><th>Read</th><th>Write</th></tr>${v.map(l => `<tr><td>${esc(l.language)}</td><td>${esc(l.speak)}</td><td>${esc(l.read)}</td><td>${esc(l.write)}</td></tr>`).join('')}</table>` : '';
      return esc(v.join(', '));
    }
    if (FIELDS.get(key)?.type === 'url' && /^https?:\/\//i.test(v)) return `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer nofollow">${esc(v)}</a>`;
    return esc(v);
  }

  function detail(res, p) {
    const d = JSON.parse(p.data); const files = filesOf(p);
    const photos = files.filter(f => f.field === 'photos'); const video = files.find(f => f.field === 'video'); const cv = files.find(f => f.field === 'cv');
    const secs = SECTIONS.map(([title, fs]) => {
      const rows = fs.filter(([k]) => { const v = d[k]; return Array.isArray(v) ? v.length : v; });
      if (!rows.length) return '';
      const wide = rows.filter(([k]) => k === 'work_history' || k === 'languages');
      const narrow = rows.filter(([k]) => !(k === 'work_history' || k === 'languages'));
      return `<section class="sec"><h2>${esc(title)}</h2>${narrow.length ? `<dl>${narrow.map(([k, label]) => `<dt>${esc(label)}</dt><dd>${valueHtml(k, d[k])}</dd>`).join('')}</dl>` : ''}${wide.map(([k, label]) => `<h3 style="margin:14px 0 6px;font-size:14px">${esc(label)}</h3>${valueHtml(k, d[k])}`).join('')}</section>`;
    }).join('');
    const head = `<div class="cv-head">${photos[0] ? `<img src="${fileUrl(p, photos[0])}" alt="">` : ''}<div><h1>${esc(p.full_name)}</h1><p><b>${esc(d.job_title)}</b> · ${esc(d.job_category)}</p><p>${esc(d.gender)}${d.dob ? ` · ${age(d.dob)} years (born ${esc(d.dob)})` : ''} · ${esc(d.nationality)}</p><p>📍 ${esc(d.city)}, ${esc(d.country)}</p><p>📞 ${esc(d.phone)}${d.whatsapp ? ' · WhatsApp ' + esc(d.whatsapp) : ''}${d.email ? ' · ✉ ' + esc(d.email) : ''}</p><p class="muted" style="color:#b9d3e0">Ref ${esc(p.ref)} · submitted ${fmtDate(p.created_at)}</p></div></div>`;
    const media = `<section class="sec"><h2>Photos</h2><div class="gallery">${photos.map(f => `<a href="${fileUrl(p, f)}" target="_blank"><img src="${fileUrl(p, f)}" alt="" loading="lazy"></a>`).join('')}</div></section>${video ? `<section class="sec"><h2>Intro video</h2><video controls preload="metadata" src="${fileUrl(p, video)}"></video><p class="muted noprint"><a href="${fileUrl(p, video)}?download=1">Download video</a> (${mb(video.size)})</p></section>` : ''}`;
    const side = `<aside class="side"><div class="box"><h3>Status</h3><form method="post"><input type="hidden" name="action" value="status"><select name="status">${STATUSES.map(s => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select><button>Update status</button></form></div><div class="box"><h3>Internal notes</h3><form method="post"><input type="hidden" name="action" value="notes"><textarea name="notes" rows="6">${esc(p.notes)}</textarea><button>Save notes</button></form></div><div class="box"><h3>Files</h3><p class="muted">${photos.length} photos${video ? ', 1 video' : ''}${cv ? ', 1 CV' : ''}</p>${cv ? `<p><a class="btn ghost" href="${fileUrl(p, cv)}?download=1">Download uploaded CV</a></p>` : ''}<p><button type="button" class="btn ghost" onclick="print()">Print / save as PDF</button></p>${d.whatsapp || d.phone ? `<p><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(String(d.whatsapp || d.phone).replace(/\D/g, ''))}">Open WhatsApp chat</a></p>` : ''}</div><div class="box"><h3>Delete profile</h3><p class="muted">Removes the profile and all its photos, video and CV permanently.</p><form method="post" onsubmit="return confirm('Delete this profile and all its files permanently? This cannot be undone.')"><input type="hidden" name="action" value="delete"><button class="danger">Delete permanently</button></form></div></aside>`;
    send(res, 200, page(p.full_name, `<p class="noprint"><a href="/admin/profiles">← All candidates</a> · <a href="/admin/p/${p.id}/edit">Edit details</a></p><div class="cv"><div class="paper">${head}${media}${secs}</div>${side}</div>`, '/admin/profiles'));
  }

  function serveFile(req, res, p, name, url) {
    const f = filesOf(p).find(x => x.name === name);
    if (!f) return send(res, 404, 'Not found', 'text/plain');
    const file = path.join(UPLOADS, String(p.id), f.name);
    let stat; try { stat = fs.statSync(file); } catch { return send(res, 404, 'Not found', 'text/plain'); }
    const headers = { 'Content-Type': MIME[f.kind] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'" };
    if (url.searchParams.has('download') || ['doc', 'docx'].includes(f.kind)) headers['Content-Disposition'] = `attachment; filename="${p.ref}-${f.field}.${f.kind}"`;
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m) {
      let start = m[1] === '' ? stat.size - Number(m[2]) : Number(m[1]);
      let end = m[1] !== '' && m[2] !== '' ? Number(m[2]) : stat.size - 1;
      if (!(start >= 0 && start <= end && end < stat.size)) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': stat.size });
    fs.createReadStream(file).pipe(res);
  }

  function csv(res) {
    const keys = [...FIELDS.keys()];
    const cell = v => { const s = Array.isArray(v) ? v.map(x => typeof x === 'object' ? Object.values(x).filter(Boolean).join(' / ') : x).join('; ') : String(v ?? ''); const t = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return '"' + t.replace(/"/g, '""') + '"'; };
    const rows = db.prepare('SELECT * FROM profiles ORDER BY id DESC').all();
    const out = [['ref', 'submitted', 'status', 'notes', ...keys.map(k => FIELDS.get(k).label)].map(cell).join(',')];
    for (const p of rows) { const d = JSON.parse(p.data); out.push([p.ref, p.created_at, p.status, p.notes, ...keys.map(k => d[k])].map(cell).join(',')); }
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="hirestaffgcc-profiles-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' });
    res.end('\ufeff' + out.join('\r\n'));
  }

  return async function handle(req, res, url) {
    const parts = url.pathname.split('/').filter(Boolean); // ['admin', ...]
    try {
      if (await authRoutes(req, res, url)) return;
      if (parts.length === 1 && req.method === 'GET') return dashboard(res);
      if (parts[1] === 'app.js') return send(res, 200, CLIENT_JS, 'text/javascript; charset=utf-8');
      if (parts[1] === 'profiles' && req.method === 'GET') return list(res, url);
      if (parts[1] === 'leads') return await leads.admin(req, res, url, parts, page);
      if (parts[1] === 'export.csv' && req.method === 'GET') return csv(res);
      if (parts[1] === 'file' && parts.length === 4 && req.method === 'GET') { const p = get(Number(parts[2])); return p ? serveFile(req, res, p, decodeURIComponent(parts[3]), url) : send(res, 404, 'Not found', 'text/plain'); }
      if (parts[1] === 'p' && (parts.length === 3 || (parts.length === 4 && parts[3] === 'edit'))) {
        const p = get(Number(parts[2]));
        if (!p) return send(res, 404, page('Not found', '<div class="empty">Profile not found. <a href="/admin/profiles">All candidates</a></div>', '/admin/profiles'));
        if (parts[3] === 'edit') return await editProfile(req, res, p);
        if (req.method === 'GET') return detail(res, p);
        if (req.method === 'POST') {
          if (!sameOrigin(req)) return send(res, 403, 'Forbidden', 'text/plain');
          const body = await readBody(req); const action = body.get('action');
          if (action === 'status' && STATUSES.includes(body.get('status'))) db.prepare('UPDATE profiles SET status=? WHERE id=?').run(body.get('status'), p.id);
          if (action === 'notes') db.prepare('UPDATE profiles SET notes=? WHERE id=?').run(String(body.get('notes') || '').slice(0, 5000), p.id);
          if (action === 'delete') { db.prepare('DELETE FROM profiles WHERE id=?').run(p.id); fs.rmSync(path.join(UPLOADS, String(p.id)), { recursive: true, force: true }); return redirect(res, '/admin/profiles'); }
          return redirect(res, `/admin/p/${p.id}`);
        }
      }
      if (req.method === 'GET' && stats.admin(req, res, url, parts, page)) return;
      if (await cms.admin(req, res, url, parts, page) !== false) return;
      send(res, 404, page('Not found', '<div class="empty">Not found. <a href="/admin">Back</a></div>'));
    } catch (e) { console.error(e); if (!res.headersSent) send(res, e.code === 413 ? 413 : 500, e.code === 413 ? 'This text is too long to save.' : 'Something went wrong. Please go back and try again.', 'text/plain; charset=utf-8'); }
  };
}
