// Website content in the admin: pages, texts, lists, menu, images, settings, and publishing.
// Edits are kept in the database. "Publish" writes them to DATA/publish/content.json and asks the
// server (systemd path unit, see deploy/) to rebuild the site with them.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import Busboy from 'busboy';
import { sniff, MIME } from './fields.mjs';
import { convertBody } from './markdown.mjs';
import { JOB_FIELDS, jobExample, checkJob, finishJobs, isOpen } from './job-rules.mjs';
import { createVersions } from './versions.mjs';
import { esc, fmtDate, send, sendJson, redirect, readForm } from './ui.mjs';

const COUNTRIES = ['UAE', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain'];
const SAMPLE = ['sample', 'This is a sample, not a real person (shows a "Sample" label)', 'check'];
// [key, label, type, options]. "fixed" lists keep their number of items because the design has a place for each.
const LISTS = {
  jobs: { title: 'Jobs', text: 'Each job gets its own page, a place on the job board and the details Google needs for job search. Add only real vacancies you are allowed to advertise. Applications arrive under Enquiries.', add: 'Add a job', max: 1000, fields: JOB_FIELDS },
  services: { title: 'Services', fixed: true, fields: [['name', 'Name', 'text', { req: 1 }], ['description', 'Short text']] },
  stats: { title: 'Number strip', fixed: true, fields: [['number', 'Number', 'text', { req: 1 }], ['label', 'Label']] },
  benefits: { title: 'Why choose us', fixed: true, fields: [['name', 'Heading', 'text', { req: 1 }], ['description', 'Text']] },
  steps: { title: 'How it works', fixed: true, fields: [['name', 'Step', 'text', { req: 1 }], ['description', 'Text']] },
  candidates: { title: 'Featured candidates', add: 'Add a candidate', text: 'The first six show on the home page. Only add a real person with their permission. If you remove everyone, the section disappears.', fields: [['name', 'Name', 'text', { req: 1 }], ['service', 'Service', 'service'], ['years', 'Years of experience', 'number'], ['language', 'Languages'], ['availability', 'Available'], ['country', 'Country', 'select', COUNTRIES], ['mode', 'Type', 'select', ['Live-in', 'Full-time']], ['image', 'Photo', 'image'], SAMPLE] },
  industries: { title: 'Industries', fixed: true, fields: [['name', 'Name', 'text', { req: 1 }], ['description', 'Short text']] },
  reviews: { title: 'Client reviews', add: 'Add a review', text: 'Publish only real reviews, with the client\'s permission. If you remove all of them, the section disappears.', fields: [['name', 'Client name', 'text', { req: 1 }], ['role', 'Role or company'], ['country', 'Country'], ['flag', 'Flag emoji'], ['quote', 'Review', 'long'], ['image', 'Photo', 'image'], SAMPLE] },
  faqs: { title: 'Questions and answers', add: 'Add a question', fields: [['question', 'Question', 'text', { req: 1 }], ['answer', 'Answer', 'long']] },
};
const SETTINGS = [
  ['Contact details', [['whatsapp', 'WhatsApp number', 'With country code, for example 971501234567. Turns on every WhatsApp button.'], ['phone', 'Phone number', 'Shown in the footer and on the contact page.'], ['email', 'Contact email', 'Shown publicly.'], ['address', 'Office address'], ['hours', 'Opening hours']]],
  ['Social media', [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube'], ['x', 'X (Twitter)'], ['tiktok', 'TikTok']]],
];
const SOCIAL = SETTINGS[1][1].map(x => x[0]);
const MENU_GROUPS = ['Services', 'Industries', 'Locations', 'Employers', 'Job Seekers', 'HR Resources', 'About', 'Footer'];
const KINDS = { directory: 'Directory', page: 'Category', service: 'Service', industry: 'Industry', country: 'Country', city: 'City', portal: 'Information', account: 'Account', tool: 'Calculator', policy: 'Policy', 'local-service': 'Service in a city', arabic: 'Arabic page', custom: 'Added by you' };
const IMAGE = /^\/uploads\/[a-z0-9-]+\.(webp|jpg|png)$/;
const clip = (v, n) => String(v ?? '').replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim().slice(0, n);

export function createCms({ db, DATA }) {
  db.exec(`CREATE TABLE IF NOT EXISTS site_content(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS site_pages(url TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS site_media(name TEXT PRIMARY KEY, original TEXT, size INTEGER, created_at TEXT NOT NULL);`);
  const MEDIA = path.join(DATA, 'media'); const PUB = path.join(DATA, 'publish');
  for (const d of [MEDIA, PUB]) fs.mkdirSync(d, { recursive: true });
  let defaults = { pages: [], reserved: [], texts: [], lists: {}, menu: [], images: [] };
  try { defaults = JSON.parse(fs.readFileSync(new URL('./site-defaults.json', import.meta.url), 'utf8')); } catch { console.error('site-defaults.json is missing: run scripts/build-defaults.mjs'); }
  const basePage = new Map(defaults.pages.map(p => [p.url, p]));

  const getVal = (key, or) => { const r = db.prepare('SELECT value FROM site_content WHERE key=?').get(key); return r ? JSON.parse(r.value) : or; };
  const put = (key, v) => v === null ? db.prepare('DELETE FROM site_content WHERE key=?').run(key) : db.prepare('INSERT INTO site_content VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, JSON.stringify(v));
  const touch = () => put('_changed', new Date().toISOString());
  const setVal = (key, v) => { put(key, v); touch(); };
  const pageEdit = url => { const r = db.prepare('SELECT * FROM site_pages WHERE url=?').get(url); return r ? JSON.parse(r.data) : null; };
  const allEdits = () => new Map(db.prepare('SELECT * FROM site_pages').all().map(r => [r.url, JSON.parse(r.data)]));
  const readJson = f => { try { return JSON.parse(fs.readFileSync(path.join(PUB, f), 'utf8')); } catch { return null; } };

  // ---- publishing ----
  let live = { mtime: -1, at: '' };
  function publishState() {
    try { const m = fs.statSync(path.join(PUB, 'live.json')).mtimeMs; if (m !== live.mtime) live = { mtime: m, at: readJson('live.json')?.exportedAt || '' }; } catch { live = { mtime: -1, at: '' }; }
    const pending = getVal('_changed', '') > live.at;
    if (fs.existsSync(path.join(PUB, 'request'))) return { state: 'running', pending };
    const s = readJson('status.json');
    if (s?.state === 'running' && Date.now() - Date.parse(s.at) < 30 * 60e3) return { state: 'running', pending };
    if (s && s.state !== 'ok') return { state: 'failed', at: s.at, pending };
    return { state: 'ok', at: s?.at, pending };
  }
  function bar() {
    const s = publishState(); const btn = t => `<form method="post" action="/admin/publish"><button>${t}</button></form>`;
    if (s.state === 'running') return '<div class="pub run" data-running role="status"><span>Publishing your changes. This takes a few minutes; you can keep working.</span></div>';
    if (s.state === 'failed') return `<div class="pub bad" role="alert"><span>The last publish did not finish (${fmtDate(s.at)}). The live site was not changed and your edits are saved.</span>${btn('Try again')}</div>`;
    if (s.pending) return `<div class="pub" role="status"><span>You have saved changes that are not on the website yet.</span>${btn('Publish changes')}</div>`;
    return '';
  }
  function snapshot() {
    const lists = {};
    for (const k of Object.keys(LISTS)) { const v = getVal('list:' + k); if (v) lists[k] = v; }
    return { exportedAt: getVal('_changed', new Date().toISOString()), settings: getVal('settings', {}), texts: getVal('texts', {}), images: getVal('images', {}), menu: getVal('menu', {}), lists, pages: Object.fromEntries(allEdits()) };
  }
  const versions = createVersions({ db, PUB, MEDIA, snapshot, put, touch });
  function publish() {
    const content = snapshot(); versions.keep('publish', content);
    const tmp = path.join(PUB, 'content.tmp'); fs.writeFileSync(tmp, JSON.stringify(content)); fs.renameSync(tmp, path.join(PUB, 'content.json'));
    fs.writeFileSync(path.join(PUB, 'request'), new Date().toISOString());
  }

  // ---- form pieces ----
  const flash = url => url.searchParams.has('saved') ? '<p class="flash" role="status">Saved. Press "Publish changes" when you are ready to put it on the website.</p>' : '';
  const problem = m => m ? `<p class="flash bad" role="alert">${esc(m)}</p>` : '';
  const src = v => !v ? '' : v.startsWith('/uploads/') ? '/admin/media/' + v.slice(9) : v.startsWith('/') ? v : `/assets/${v}.${/^(review|icon)-/.test(v) ? 'svg' : 'webp'}`;
  const imageField = (name, value) => `<div class="imgf" data-img><input type="hidden" name="${name}" value="${esc(value || '')}"><img src="${esc(src(value))}" alt=""${value ? '' : ' hidden'}><button type="button" class="btn ghost" data-choose>Choose image</button><button type="button" class="btn ghost" data-clear${value ? '' : ' hidden'}>Remove</button></div>`;
  const validImage = v => IMAGE.test(v) && fs.existsSync(path.join(MEDIA, v.slice(9)));
  const save = restore => `<div class="savebar"><button name="action" value="save">Save</button>${restore ? '<button class="btn ghost" name="action" value="restore" formnovalidate data-confirm="Go back to the original content here? Your edits in this section will be removed.">Restore original</button>' : ''}</div>`;

  // ---- settings ----
  async function settings(req, res, url, page) {
    let v = getVal('settings', {}); let err = '';
    if (req.method === 'POST') {
      const b = await readForm(req); v = {};
      for (const [, group] of SETTINGS) for (const [k] of group) { const x = clip(b.get(k), 300); if (x) v[k] = x; }
      if (b.get('indexing') === 'yes') v.indexing = 'yes';
      if (v.whatsapp) v.whatsapp = v.whatsapp.replace(/\D/g, '').replace(/^00/, '');
      const badLink = SOCIAL.find(k => v[k] && !/^https:\/\/[^\s"<>]+\.[^\s"<>]+$/.test(v[k]));
      if (v.whatsapp !== undefined && !/^[1-9]\d{7,14}$/.test(v.whatsapp)) err = 'The WhatsApp number must include the country code and no leading zero, for example 971501234567.';
      else if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) err = 'The contact email is not valid.';
      else if (badLink) err = `The ${badLink} link must be a full address starting with https://`;
      else { setVal('settings', v); return redirect(res, '/admin/settings?saved'); }
    }
    send(res, err ? 400 : 200, page('Contact and settings', `<h1 class="t">Contact and settings</h1><p class="lead">Empty fields are not shown on the website.</p>${flash(url)}${problem(err)}<form method="post" class="edit" data-dirty>${SETTINGS.map(([h, group]) => `<section class="panel"><h2>${h}</h2>${group.map(([k, l, hint]) => `<label>${l}<input name="${k}" value="${esc(v[k])}" maxlength="300"${SOCIAL.includes(k) ? ' placeholder="https://"' : ''}>${hint ? `<small>${hint}</small>` : ''}</label>`).join('')}</section>`).join('')}<section class="panel"><h2>Google</h2><label class="ck"><input type="checkbox" name="indexing" value="yes"${v.indexing === 'yes' ? ' checked' : ''}><span>Let Google and other search engines show this site<br><small>While this is off, the whole site is blocked in robots.txt. Turn it on only when the site is ready for the public. Pages without written content stay hidden from search.</small></span></label></section>${save()}</form>`, '/admin/settings'));
  }

  // ---- home page texts ----
  async function texts(req, res, url, page) {
    const v = getVal('texts', {});
    if (req.method === 'POST') {
      const b = await readForm(req); const next = {};
      if (b.get('action') !== 'restore') for (const t of defaults.texts) { const x = clip(b.get(t.key), 1000); if (x && x !== t.value) next[t.key] = x; }
      setVal('texts', next); return redirect(res, '/admin/texts?saved');
    }
    const groups = [...new Set(defaults.texts.map(t => t.section))];
    send(res, 200, page('Home page texts', `<h1 class="t">Home page texts</h1><p class="lead">Headings and paragraphs of the home page, the top strip and the footer. A new line starts a new line on the page. Put *stars* around a word to highlight it. Clear a box to get the original text back.</p>${flash(url)}<form method="post" class="edit" data-dirty>${groups.map(g => `<section class="panel"><h2>${esc(g)}</h2>${defaults.texts.filter(t => t.section === g).map(t => { const x = v[t.key] ?? t.value; return `<label>${esc(t.label)}<textarea name="${t.key}" rows="${Math.max(x.split('\n').length, Math.ceil(x.length / 95))}" maxlength="1000">${esc(x)}</textarea></label>`; }).join('')}</section>`).join('')}${save(Object.keys(v).length)}</form>`, '/admin/texts'));
  }

  // ---- lists ----
  const listValue = k => getVal('list:' + k) || defaults.lists[k] || [];
  function cleanList(key, raw) {
    const L = LISTS[key]; let arr; try { arr = JSON.parse(raw); } catch { arr = null; }
    if (!Array.isArray(arr)) throw new Error('bad list');
    if (L.fixed) arr = (defaults.lists[key] || []).map((d, i) => ({ ...d, ...arr[i] }));
    const kept = new Set((defaults.lists[key] || []).map(d => d.image).filter(Boolean));
    return arr.slice(0, L.max || 200).map(o => Object.fromEntries(L.fields.filter(f => f[0]).map(([k, , type = 'text', opt]) => {
      const x = clip(o?.[k], type === 'long' ? 5000 : 300);
      if (type === 'image') return [k, validImage(x) || kept.has(x) ? x : ''];
      if (type === 'check') return [k, x === 'yes' ? 'yes' : ''];
      if (type === 'select') return [k, opt.includes(x) ? x : opt[0]];
      if (type === 'number' && key === 'jobs') return [k, x.replace(/[,\s]/g, '')];
      if (type === 'number') return [k, String(Math.min(60, Math.max(0, Math.floor(Number(x)) || 0)))];
      return [k, x];
    })));
  }
  async function list(req, res, url, key, page) {
    const L = LISTS[key]; const active = key === 'jobs' ? '/admin/list/jobs' : '/admin/lists'; let items = listValue(key); let err = ''; let show = -1;
    if (req.method === 'POST') {
      const b = await readForm(req);
      if (b.get('action') === 'restore') { setVal('list:' + key, null); return redirect(res, `/admin/list/${key}?saved`); }
      items = cleanList(key, b.get('items'));
      const need = L.fields.filter(f => f[3]?.req); const bad = items.findIndex(o => key === 'jobs' ? checkJob(o) : need.some(f => !o[f[0]]));
      if (bad >= 0 && key === 'jobs') { err = `Nothing was saved yet. Job ${bad + 1}${items[bad].title ? ` (${items[bad].title})` : ''}: ${checkJob(items[bad])}`; show = bad; }
      else if (bad >= 0) err = `Item ${bad + 1}: "${need[0][1]}" is empty. Fill it in${L.fixed ? '' : ' or remove the item'}.`;
      else { if (key === 'jobs') items = finishJobs(items, listValue('jobs'), () => { const n = getVal('_jobseq', 1000) + 1; put('_jobseq', n); return n; }); setVal('list:' + key, items); return redirect(res, `/admin/list/${key}?saved`); }
    }
    const schema = { fixed: !!L.fixed, add: L.add, ...(key === 'jobs' && { jobs: true, show, example: jobExample() }), fields: L.fields.map(([k, label, type = 'text', opt, hint]) => ({ k, label, hint, type: type === 'service' ? 'select' : type, options: type === 'service' ? listValue('services').map(s => s.name) : Array.isArray(opt) ? opt : undefined })) };
    const data = o => JSON.stringify(o).replace(/</g, '\\u003c');
    send(res, err ? 400 : 200, page(L.title, `${key === 'jobs' ? '' : '<p><a href="/admin/lists">← Home page sections</a></p>'}<h1 class="t">${L.title}</h1><p class="lead">${L.text || (L.fixed ? 'Change the wording here. The pictures are under Images.' : '')}</p>${flash(url)}${problem(err)}<form method="post" data-list data-dirty><input type="hidden" name="items"><script type="application/json" data-schema>${data(schema)}</script><script type="application/json" data-items>${data(items)}</script><div data-out></div>${save(key !== 'jobs' && getVal('list:' + key))}</form>`, active));
  }
  const lists = (res, page) => send(res, 200, page('Home page sections', `<h1 class="t">Home page sections</h1><p class="lead">The cards and lists on the home page. Their headings are under Home page texts.</p><div class="tiles">${Object.entries(LISTS).filter(([k]) => k !== 'jobs').map(([k, L]) => `<a href="/admin/list/${k}"><strong>${L.title}</strong><span>${listValue(k).length} items${getVal('list:' + k) ? ' · edited' : ''}</span></a>`).join('')}</div>`, '/admin/lists'));

  // ---- menu ----
  const knownUrl = u => basePage.has(u) || defaults.reserved.includes(u) || !!pageEdit(u)?.custom || ['/register', '/ar'].includes(u);
  const menuUrl = raw => { let u = clip(raw, 300); if (/^https:\/\/[^\s"<>]+$/.test(u) && !/^https:\/\/(www\.)?hirestaffgcc\.com/i.test(u)) return u; u = u.replace(/^https?:\/\/(www\.)?hirestaffgcc\.com/i, '').replace(/\/+$/, '') || '/'; return u.startsWith('/') ? u : '/' + u; };
  async function menu(req, res, url, page) {
    const g = MENU_GROUPS.includes(url.searchParams.get('g')) ? url.searchParams.get('g') : MENU_GROUPS[0];
    const v = getVal('menu', {}); const edits = v.items || {}; let added = v.added || []; let err = '';
    const items = defaults.menu.filter(m => m.main === g && (g === 'Footer' || m.level === 1 || (m.placement.startsWith('Mega menu') && m.url.startsWith('/'))));
    const original = m => g !== 'Footer' && m.level === 1 ? g : m.name;
    const usable = u => knownUrl(u) || (g === 'Footer' && u.startsWith('https://'));
    if (req.method === 'POST') {
      const b = await readForm(req);
      if (b.get('action') === 'restore') { for (const m of items) delete edits[m.id]; added = added.filter(a => a.main !== g); }
      else {
        for (const m of items) {
          const e = {}; const name = clip(b.get('n_' + m.id), 80); const raw = clip(b.get('u_' + m.id), 300); const u = raw && raw !== m.url ? menuUrl(raw) : m.url;
          if (name && name !== original(m)) e.name = name;
          if (u !== m.url) { if (!usable(u)) err ||= `"${u}" is not a page on this site.`; e.url = u; }
          if (b.get('h_' + m.id)) e.hidden = true;
          if (Object.keys(e).length) edits[m.id] = e; else delete edits[m.id];
        }
        const mine = []; const n = Math.min(60, Number(b.get('added')) || 0);
        for (let i = 0; i <= n; i++) {
          const name = clip(b.get('an_' + i), 80); if (!name || b.get('ad_' + i)) continue;
          const raw = clip(b.get('au_' + i), 300); const u = menuUrl(raw);
          if (!raw) err ||= `"${name}" needs a page address.`; else if (!usable(u)) err ||= `"${name}": "${u}" is not a page on this site.`;
          mine.push({ main: g, group: clip(b.get('ag_' + i), 80) || 'More', name, url: raw ? u : '' });
        }
        added = [...added.filter(a => a.main !== g), ...mine];
      }
      if (!err) { setVal('menu', { items: edits, added }); return redirect(res, `/admin/menu?g=${encodeURIComponent(g)}&saved`); }
    }
    const mine = added.filter(a => a.main === g); const groups = [...new Set(items.filter(m => m.level > 1).map(m => m.group))];
    const addRow = (a, i) => `<tr><td><input type="text" name="an_${i}" value="${esc(a.name)}" placeholder="New link text" maxlength="80" aria-label="Link text"></td><td><input type="text" name="au_${i}" value="${esc(a.url)}" placeholder="/page-address" aria-label="Page address"></td><td>${g === 'Footer' ? '' : `<input type="text" name="ag_${i}" value="${esc(a.group)}" list="groups" placeholder="Column" aria-label="Column">`}</td><td>${a.name ? `<label><input type="checkbox" name="ad_${i}"> Remove</label>` : ''}</td></tr>`;
    send(res, err ? 400 : 200, page('Menu', `<h1 class="t">Menu</h1><p class="lead">Rename, hide or add links. Hidden links only leave the menu; the page itself stays online.</p><div class="tabs">${MENU_GROUPS.map(x => `<a href="/admin/menu?g=${encodeURIComponent(x)}"${x === g ? ' class="on"' : ''}>${x}</a>`).join('')}</div>${flash(url)}${problem(err)}<form method="post" data-dirty><input type="hidden" name="added" value="${mine.length}"><datalist id="groups">${groups.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="rows"><table><tr><th>Text</th><th>Page address</th><th>Column</th><th></th></tr>${items.map(m => { const e = edits[m.id] || {}; const head = g !== 'Footer' && m.level === 1; return `<tr><td><input type="text" name="n_${m.id}" value="${esc(e.name || original(m))}" maxlength="80" aria-label="Link text"></td><td><input type="text" name="u_${m.id}" value="${esc(e.url || m.url)}" aria-label="Page address"></td><td class="muted">${head ? 'Menu heading' : esc(g === 'Footer' ? '' : m.group)}</td><td><label><input type="checkbox" name="h_${m.id}"${e.hidden ? ' checked' : ''}> Hide${head ? ' whole menu' : ''}</label></td></tr>`; }).join('')}${mine.map(addRow).join('')}${addRow({ name: '', url: '', group: '' }, mine.length)}</table></div>${save(mine.length || items.some(m => edits[m.id]))}</form>`, '/admin/menu'));
  }

  // ---- images ----
  const media = () => db.prepare('SELECT * FROM site_media ORDER BY created_at DESC').all();
  const usedIn = name => { const needle = `%/uploads/${name}%`; return db.prepare('SELECT COUNT(*) n FROM site_content WHERE value LIKE ?').get(needle).n + db.prepare('SELECT COUNT(*) n FROM site_pages WHERE data LIKE ?').get(needle).n; };
  async function images(req, res, url, page) {
    const v = getVal('images', {}); let err = '';
    if (req.method === 'POST') {
      const b = await readForm(req); const file = b.get('file'); const a = b.get('action');
      if (a === 'delete') {
        const name = path.basename(b.get('name') || '');
        if (usedIn(name)) err = 'This image is used on the website. Replace it there first, then delete it.';
        else { if (db.prepare('DELETE FROM site_media WHERE name=?').run(name).changes) fs.rmSync(path.join(MEDIA, name), { force: true }); return redirect(res, '/admin/images?tab=library'); }
      } else if (defaults.images.some(i => i.file === file)) {
        const x = b.get('image') || '';
        if (a === 'restore') delete v[file]; else if (validImage(x)) v[file] = x; else err = 'Please choose an image first.';
        if (!err) { setVal('images', v); return redirect(res, '/admin/images?saved#' + file.replace(/\W/g, '-')); }
      }
    }
    const lib = url.searchParams.get('tab') === 'library';
    const tabs = `<div class="tabs"><a href="/admin/images"${lib ? '' : ' class="on"'}>Website images</a><a href="/admin/images?tab=library"${lib ? ' class="on"' : ''}>Your uploads</a></div>`;
    const body = lib ? `<p><button type="button" data-upload>Upload an image</button></p>${media().length ? `<div class="imgs">${media().map(m => `<div class="card"><img src="/admin/media/${m.name}" alt="" loading="lazy"><small>${esc(m.original)}</small><form method="post" onsubmit="return confirm('Delete this image permanently?')"><input type="hidden" name="name" value="${m.name}"><button class="danger" name="action" value="delete">Delete</button></form></div>`).join('')}</div>` : '<div class="empty">Nothing uploaded yet.</div>'}`
      : [...new Set(defaults.images.map(i => i.group))].map(g => `<h2>${g}</h2><div class="imgs">${defaults.images.filter(i => i.group === g).map(i => `<div class="card" id="${i.file.replace(/\W/g, '-')}"><img src="${esc(v[i.file] ? src(v[i.file]) : '/assets/' + i.file)}" alt="" loading="lazy"><b>${esc(i.label)}</b><form method="post"><input type="hidden" name="file" value="${i.file}"><input type="hidden" name="image"><input type="hidden" name="action" value="replace"><button type="button" data-replace>Replace</button>${v[i.file] ? '<button class="btn ghost" data-restore-img>Restore</button>' : ''}</form></div>`).join('')}</div>`).join('');
    send(res, err ? 400 : 200, page('Images', `<h1 class="t">Images</h1><p class="lead">Replace any picture on the website. Use photos you own or have the right to use. A picture of a similar shape fits best.</p>${flash(url)}${problem(err)}${tabs}${body}`, '/admin/images'));
  }
  function upload(req, res) {
    let bb; try { bb = Busboy({ headers: req.headers, limits: { files: 1, fields: 0, fileSize: 10 * 1048576 } }); } catch { return sendJson(res, 400, { ok: false, error: 'No image was received.' }); }
    let file = null;
    bb.on('file', (_, stream, info) => { const parts = []; stream.on('data', c => parts.push(c)); stream.on('end', () => { file = { buf: Buffer.concat(parts), big: stream.truncated, name: info.filename || 'image' }; }); });
    bb.on('error', () => { if (!res.writableEnded) sendJson(res, 400, { ok: false, error: 'The upload was interrupted.' }); });
    bb.on('close', () => {
      if (res.writableEnded) return;
      const kind = file && sniff(file.buf);
      if (!file || file.big || !['jpg', 'png', 'webp'].includes(kind)) return sendJson(res, 400, { ok: false, error: file?.big ? 'The image is larger than 10 MB.' : 'Please choose a JPG, PNG or WebP image.' });
      const slug = file.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
      const name = `${slug}-${crypto.randomBytes(5).toString('hex')}.${kind}`;
      fs.writeFileSync(path.join(MEDIA, name), file.buf, { mode: 0o644 });
      db.prepare('INSERT INTO site_media VALUES(?,?,?,?)').run(name, clip(file.name, 120), file.buf.length, new Date().toISOString());
      sendJson(res, 200, { ok: true, value: '/uploads/' + name, src: '/admin/media/' + name });
    });
    req.pipe(bb);
  }

  // ---- pages ----
  const fullPage = u => { const b = basePage.get(u); const e = pageEdit(u) || {}; return b || e.custom ? { base: b, edit: e, kind: e.custom ? 'custom' : b.kind, name: e.custom ? e.name : b.name } : null; };
  function pageList(res, url, page) {
    const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 100); const f = url.searchParams.get('f') || 'written'; const pg = Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1);
    const edits = allEdits();
    let rows = [...[...edits].filter(([, e]) => e.custom).map(([u, e]) => ({ url: u, name: e.name, kind: 'custom', title: e.title || e.name, body: 'x' })), ...defaults.pages];
    const tests = { written: p => p.body, edited: p => edits.has(p.url), hidden: p => edits.get(p.url)?.hidden, all: () => true };
    rows = rows.filter(q ? p => (p.url + ' ' + p.name + ' ' + p.title).toLowerCase().includes(q) : Object.hasOwn(tests, f) ? tests[f] : p => p.kind === f);
    const total = rows.length; const link = o => '/admin/pages?' + new URLSearchParams({ ...(q ? { q } : { f }), ...o });
    const kinds = [['written', 'With full content'], ['all', 'All pages'], ['edited', 'Edited'], ['hidden', 'Hidden'], ['arabic', 'Arabic'], ['policy', 'Policies'], ['service', 'Services'], ['city', 'Cities'], ['industry', 'Industries'], ['local-service', 'Services in cities']];
    send(res, 200, page('Pages', `<h1 class="t">Pages</h1><p class="lead">Change the Google title, heading, text and picture of any page, or add a new one.</p>${flash(url)}<form class="search"><input type="search" name="q" value="${esc(q)}" placeholder="Search page name or address"><button>Search</button><a class="btn ghost" href="/admin/pages/new">Add a page</a></form><div class="tabs">${kinds.map(([k, t]) => `<a href="/admin/pages?f=${k}"${!q && k === f ? ' class="on"' : ''}>${t}</a>`).join('')}</div><p class="muted">${total.toLocaleString('en')} pages</p><div class="rows"><table><tr><th>Page</th><th>Type</th><th></th></tr>${rows.slice((pg - 1) * 50, pg * 50).map(p => `<tr><td><a href="/admin/pages/edit?url=${encodeURIComponent(p.url)}"><b>${esc(p.kind === 'local-service' ? p.title.replace(/ \|.*/, '') : p.name)}</b></a><br><span class="muted">${esc(p.url)}</span></td><td>${KINDS[p.kind] || p.kind}</td><td>${edits.get(p.url)?.hidden ? '<span class="badge rejected">Hidden</span> ' : ''}${edits.has(p.url) && !edits.get(p.url).custom ? '<span class="badge new">Edited</span>' : ''}</td></tr>`).join('')}</table></div><div class="pager">${pg > 1 ? `<a class="btn ghost" href="${esc(link({ page: pg - 1 }))}">← Previous</a>` : ''}${pg * 50 < total ? `<a class="btn ghost" href="${esc(link({ page: pg + 1 }))}">Next →</a>` : ''}</div>`, '/admin/pages'));
  }
  async function pageForm(req, res, url, page, isNew) {
    let u = isNew ? '' : url.searchParams.get('url') || ''; const cur = isNew ? { edit: { custom: true }, kind: 'custom' } : fullPage(u); let err = '';
    if (!cur) return send(res, 404, page('Not found', '<div class="empty">Page not found. <a href="/admin/pages">All pages</a></div>', '/admin/pages'));
    const d = cur.base || { title: '', description: '', h1: '', body: '' }; const custom = !!cur.edit.custom; const ar = cur.kind === 'arabic'; const rtl = ar ? ' dir="rtl" lang="ar"' : '';
    let v = { title: d.title, description: d.description, h1: d.h1, body: d.body, ...cur.edit };
    if (req.method === 'POST') {
      const b = await readForm(req); const a = b.get('action');
      if (a === 'restore' || (a === 'delete' && custom)) { db.prepare('DELETE FROM site_pages WHERE url=?').run(u); touch(); return redirect(res, a === 'delete' ? '/admin/pages?saved' : `/admin/pages/edit?url=${encodeURIComponent(u)}&saved`); }
      v = { title: clip(b.get('title'), 200), description: clip(b.get('description'), 400), h1: clip(b.get('h1'), 200), body: clip(b.get('body'), 200000), image: clip(b.get('image'), 200), index: ['yes', 'no'].includes(b.get('index')) ? b.get('index') : '', layout: b.get('layout') === 'plain' ? 'plain' : '', hidden: !!b.get('hidden') && !custom && !ar && u !== '/' };
      if (v.image && !validImage(v.image)) v.image = '';
      if (custom) {
        v.custom = true; v.name = clip(b.get('name'), 100);
        if (isNew) u = '/' + clip(b.get('slug'), 200).toLowerCase().split('/').map(s => s.trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).filter(Boolean).join('/');
        if (!v.name) err = 'Give the page a name.';
        else if (isNew && u === '/') err = 'Give the page an address, for example about/our-team.';
        else if (isNew && (knownUrl(u) || /^\/(admin|api|uploads|assets|next|ar|register|404|index|robots-txt|sitemap-xml)(\/|$)/.test(u) || u.split('/').length > 6)) err = `The address ${u} is already used or reserved. Choose another one.`;
        else if (!v.body) err = 'Write some text for the page.';
      }
      if (!err) {
        const e = {}; for (const [k, x] of Object.entries(v)) if (x && (custom || x !== d[k])) e[k] = x;
        if (custom) for (const k of ['title', 'h1', 'description']) e[k] ||= v.name;
        if (Object.keys(e).length) db.prepare('INSERT INTO site_pages VALUES(?,?,?) ON CONFLICT(url) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').run(u, JSON.stringify(e), new Date().toISOString());
        else db.prepare('DELETE FROM site_pages WHERE url=?').run(u);
        touch(); return redirect(res, `/admin/pages/edit?url=${encodeURIComponent(u)}&saved`);
      }
    }
    const tools = [['h2', 'Section heading'], ['h3', 'Small heading'], ['b', 'Bold'], ['i', 'Italic'], ['ul', 'List'], ['a', 'Link'], ['img', 'Image'], ['faq', 'Question section']];
    send(res, err ? 400 : 200, page(isNew ? 'Add a page' : cur.name, `<p><a href="/admin/pages">← All pages</a></p><h1 class="t">${isNew ? 'Add a page' : esc(cur.name)}</h1><p class="lead">${isNew ? 'After publishing, add it to the menu under Menu.' : `${KINDS[cur.kind] || ''} · <a href="${esc(u)}" target="_blank">${esc(u)}</a>`}</p>${flash(url)}${problem(err)}<form method="post" class="edit" data-dirty>
${custom ? `<section class="panel"><label>Page name<input name="name" value="${esc(v.name)}" maxlength="100" required></label>${isNew ? `<label>Address<input name="slug" value="${esc(u.replace(/^\//, ''))}" placeholder="about/our-team" maxlength="200" required><small>hirestaffgcc.com/… (small letters and dashes). It cannot be changed later.</small></label>` : ''}</section>` : ''}
<section class="panel"><h2>Google result</h2><label>Title<input name="title" value="${esc(v.title)}" maxlength="200" data-count="60"${rtl}></label><label>Description<textarea name="description" rows="2" maxlength="400" data-count="160"${rtl}>${esc(v.description)}</textarea><small>Also shown under the heading on the page.</small></label>${ar ? '' : `<label>Show in Google<select name="index"><option value="">Automatic</option><option value="yes"${v.index === 'yes' ? ' selected' : ''}>Yes</option><option value="no"${v.index === 'no' ? ' selected' : ''}>No</option></select><small>Works once search engines are allowed under Contact and settings.</small></label>`}</section>
<section class="panel"><h2>Page</h2>${u === '/' ? '<p class="muted">The top part of the home page is edited under Home page texts. The text below is the article at the end of the page.</p>' : `<label>Main heading<input name="h1" value="${esc(v.h1)}" maxlength="200"${rtl}></label>${ar ? '' : `<div><b>Top picture</b> <span class="muted">Leave empty for the standard picture.</span>${imageField('image', v.image)}</div>`}`}
<div><label for="body">Text</label>${!isNew && !d.body && !v.body ? '<p class="muted">This page now shows standard text made automatically. If you write text here, it replaces the standard text.</p>' : ''}<div class="tools">${tools.map(([k, t]) => `<button type="button" data-md="${k}">${t}</button>`).join('')}<button type="button" data-preview>Preview</button></div><textarea id="body"${rtl} name="body" rows="26" maxlength="200000" style="width:100%;margin-top:8px">${esc(v.body)}</textarea><small>Start each section with a section heading.${d.body ? ' Clear the box to get the original text back.' : ''}</small></div><div id="preview"${rtl} hidden></div>
${u === '/' || ar || cur.kind === 'policy' ? '' : `<label>Layout<select name="layout"><option value="">With enquiry form and buttons</option><option value="plain"${v.layout === 'plain' ? ' selected' : ''}>Text only</option></select><small>Used when the page has written text.</small></label>`}
${custom || ar || u === '/' ? '' : `<label class="ck"><input type="checkbox" name="hidden" value="1"${v.hidden ? ' checked' : ''}><span>Hide this page<br><small>It disappears from menus and lists, and its address shows "Page not found". Links to it inside other texts will stop working.</small></span></label>`}</section>
<div class="savebar"><button name="action" value="save">Save</button>${custom && !isNew ? '<button class="danger" name="action" value="delete" formnovalidate data-confirm="Delete this page permanently? This cannot be undone.">Delete page</button>' : !custom && Object.keys(cur.edit).length ? '<button class="btn ghost" name="action" value="restore" formnovalidate data-confirm="Go back to the original page? Your edits to this page will be removed.">Restore original</button>' : ''}</div></form>`, '/admin/pages'));
  }

  // Returns false when the address is not one of these pages.
  async function admin(req, res, url, parts, page) {
    const [, a, b, c] = parts; const post = req.method === 'POST';
    if (a === 'settings') return settings(req, res, url, page);
    if (a === 'texts') return texts(req, res, url, page);
    if (a === 'lists') return lists(res, page);
    if (a === 'list' && Object.hasOwn(LISTS, b || '')) return list(req, res, url, b, page);
    if (a === 'versions') return versions.admin(req, res, url, parts, page);
    if (a === 'menu') return menu(req, res, url, page);
    if (a === 'images') return images(req, res, url, page);
    if (a === 'media' && !b && post) return upload(req, res);
    if (a === 'media' && !b) return sendJson(res, 200, media().map(m => ({ value: '/uploads/' + m.name, src: '/admin/media/' + m.name, name: m.original })));
    if (a === 'media' && !c && /^[a-z0-9-]+\.(webp|jpg|png)$/.test(b)) { let buf; try { buf = fs.readFileSync(path.join(MEDIA, b)); } catch { return send(res, 404, 'Not found', 'text/plain'); } return send(res, 200, buf, MIME[b.split('.').pop()], { 'Cache-Control': 'private, max-age=86400' }); }
    if (a === 'pages' && !b) return pageList(res, url, page);
    if (a === 'pages' && (b === 'edit' || b === 'new')) return pageForm(req, res, url, page, b === 'new');
    if (a === 'preview' && post) return send(res, 200, convertBody((await readForm(req)).get('body') || '').html.replaceAll('src="/uploads/', 'src="/admin/media/'));
    if (a === 'publish' && post) { if (publishState().state !== 'running') publish(); return redirect(res, '/admin'); }
    if (a === 'publish') return sendJson(res, 200, { state: publishState().state, bar: bar() });
    return false;
  }
  // What a visitor would miss on the website today.
  function todo() {
    const s = getVal('settings', {}); const out = [];
    for (const [k, t] of [['whatsapp', 'WhatsApp number'], ['phone', 'Phone number'], ['email', 'Contact email'], ['address', 'Office address']]) if (!s[k]) out.push([t, '/admin/settings']);
    if (!SOCIAL.some(k => s[k])) out.push(['Social media links', '/admin/settings']);
    if (s.indexing !== 'yes') out.push(['Let Google show this site', '/admin/settings']);
    if (!listValue('jobs').some(isOpen)) out.push(['A real open job', '/admin/list/jobs']);
    if (!listValue('reviews').some(r => r.sample !== 'yes')) out.push(['A real client review', '/admin/list/reviews']);
    return out;
  }
  return { admin, bar, todo, jobsOpen: () => listValue('jobs').filter(isOpen).length, pageCount: defaults.pages.length, editedPages: () => db.prepare('SELECT COUNT(*) n FROM site_pages').get().n };
}
