// HireStaff GCC backend: candidate profiles, enquiries and the website admin.
// POST /api/profile  public, multipart form from /register/
// POST /api/lead     public, JSON from the enquiry forms
// /admin/...         admin, behind the login in auth.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import Busboy from 'busboy';
import { SECTIONS, FIELDS, FILES, sniff, MIME } from './fields.mjs';
import { adminRoutes } from './admin.mjs';
import { createAuth } from './auth.mjs';
import { createLeads } from './leads.mjs';
import { createCms } from './cms.mjs';
import { createStats } from './stats.mjs';

const PORT = Number(process.env.PORT || 3130);
const DATA = path.resolve(process.env.DATA_DIR || new URL('./data', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ALLOW_ORIGINS = (process.env.ALLOW_ORIGINS || 'https://hirestaffgcc.com').split(',').map(s => s.trim()).filter(Boolean);
const UPLOADS = path.join(DATA, 'uploads');
const TMP = path.join(DATA, 'tmp');
for (const d of [DATA, UPLOADS, TMP]) fs.mkdirSync(d, { recursive: true });

const db = new DatabaseSync(path.join(DATA, 'profiles.db'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS profiles(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  full_name TEXT, phone TEXT, email TEXT, country TEXT, city TEXT, nationality TEXT,
  job_category TEXT, job_title TEXT, gender TEXT, dob TEXT,
  data TEXT NOT NULL,
  files TEXT NOT NULL,
  ip TEXT
);
CREATE INDEX IF NOT EXISTS profiles_created ON profiles(created_at);`);

const json = (res, code, body, extra = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra }); res.end(JSON.stringify(body)); };
const clientIp = req => String(req.headers['x-real-ip'] || req.socket.remoteAddress || '');

// Simple in-memory limit: 5 submissions per IP per hour.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (list.length >= 5) return true;
  list.push(now); hits.set(ip, list);
  return false;
}

function originAllowed(req) {
  const o = req.headers.origin;
  if (!o) return false;
  if (ALLOW_ORIGINS.includes(o)) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

const clip = (v, n) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, n);

function cleanJsonList(raw, keys, max) {
  let arr; try { arr = JSON.parse(raw || '[]'); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, max).map(o => Object.fromEntries(keys.map(k => [k, clip(o?.[k], 600)]))).filter(o => Object.values(o).some(Boolean));
}

function validate(fields) {
  const data = {}; const errors = [];
  for (const [key, f] of FIELDS) {
    let v;
    if (f.type === 'multi') v = (fields[key] || []).map(x => clip(x, 80)).filter(Boolean).slice(0, 12);
    else if (key === 'work_history') v = cleanJsonList(fields[key]?.[0], ['employer', 'position', 'country', 'from', 'to', 'duties'], 8);
    else if (key === 'languages') v = cleanJsonList(fields[key]?.[0], ['language', 'speak', 'read', 'write'], 8);
    else v = clip(fields[key]?.[0], f.type === 'long' ? 3000 : 200);
    if (f.type === 'url' && v && !/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
    if (f.type === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) { errors.push(`${f.label} is not a valid date`); v = ''; }
    if (f.req && (Array.isArray(v) ? !v.length : !v)) errors.push(`${f.label} is required`);
    data[key] = v;
  }
  if (data.dob) {
    const age = (Date.now() - Date.parse(data.dob)) / 31557600000;
    if (!(age >= 18 && age <= 70)) errors.push('Date of birth must give an age between 18 and 70');
  }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Email address is not valid');
  if (!/^[+\d][\d\s()-]{6,20}$/.test(data.phone || '')) errors.push('Phone number is not valid');
  if (fields.consent?.[0] !== 'yes') errors.push('Consent is required');
  if (fields.declaration?.[0] !== 'yes') errors.push('Declaration is required');
  return { data, errors };
}

function handleSubmit(req, res) {
  if (!originAllowed(req)) return json(res, 403, { ok: false, error: 'Submissions are accepted from hirestaffgcc.com only.' });
  const ip = clientIp(req);
  if (limited(ip)) return json(res, 429, { ok: false, error: 'Too many submissions from this connection. Please try again in an hour.' });
  let bb;
  try { bb = Busboy({ headers: req.headers, limits: { fields: 200, fieldSize: 20000, files: 7, fileSize: FILES.video.maxBytes + 1 } }); }
  catch { return json(res, 400, { ok: false, error: 'Invalid form submission.' }); }

  const fields = {}; const saved = []; const errors = []; const pending = [];
  bb.on('field', (name, val) => { (fields[name] ||= []).push(val); });
  bb.on('file', (name, stream, info) => {
    const rule = FILES[name];
    const count = saved.filter(f => f.field === name).length + pending.filter(p => p.field === name).length;
    if (!rule || count >= rule.max) { stream.resume(); if (rule) errors.push(`Too many files for ${name}`); return; }
    const tmp = path.join(TMP, crypto.randomUUID());
    const out = fs.createWriteStream(tmp);
    let size = 0; let head = Buffer.alloc(0); let tooBig = false;
    const job = { field: name };
    pending.push(job);
    job.done = new Promise(resolve => {
      stream.on('data', chunk => {
        size += chunk.length;
        if (head.length < 16) head = Buffer.concat([head, chunk.subarray(0, 16)]);
        if (size > rule.maxBytes && !tooBig) { tooBig = true; errors.push(`${info.filename || name} is larger than ${Math.round(rule.maxBytes / 1048576)} MB`); }
      });
      stream.pipe(out);
      out.on('finish', () => {
        const kind = sniff(head);
        if (tooBig || stream.truncated) fs.rmSync(tmp, { force: true });
        else if (!kind || !rule.kinds.includes(kind)) { errors.push(`${info.filename || name} is not an allowed file type (${rule.kinds.join(', ')})`); fs.rmSync(tmp, { force: true }); }
        else if (size > 0) saved.push({ field: name, tmp, kind, size, original: clip(info.filename, 120) });
        resolve();
      });
      out.on('error', () => { errors.push('Could not save a file'); resolve(); });
    });
  });
  bb.on('error', () => { errors.push('Upload was interrupted'); });
  bb.on('close', async () => {
    await Promise.all(pending.map(p => p.done));
    const cleanup = () => saved.forEach(f => fs.rmSync(f.tmp, { force: true }));
    if (fields.website?.[0]) { cleanup(); return json(res, 200, { ok: true, ref: 'HSG-000000' }); } // honeypot
    const { data, errors: vErrors } = validate(fields);
    errors.push(...vErrors);
    for (const [name, rule] of Object.entries(FILES)) {
      const n = saved.filter(f => f.field === name).length;
      if (n < rule.min) errors.push(name === 'photos' ? `Please upload at least ${rule.min} photos` : `${name} is required`);
    }
    if (errors.length) { cleanup(); return json(res, 400, { ok: false, errors: [...new Set(errors)] }); }

    const ref = 'HSG-' + crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 7);
    const now = new Date().toISOString();
    const info = db.prepare(`INSERT INTO profiles(ref,created_at,full_name,phone,email,country,city,nationality,job_category,job_title,gender,dob,data,files,ip)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(ref, now, data.full_name, data.phone, data.email, data.country, data.city, data.nationality, data.job_category, data.job_title, data.gender, data.dob, JSON.stringify(data), '[]', ip);
    const id = Number(info.lastInsertRowid);
    const dir = path.join(UPLOADS, String(id));
    fs.mkdirSync(dir, { recursive: true });
    const files = saved.map((f, i) => {
      const name = `${f.field}-${i + 1}-${crypto.randomBytes(6).toString('hex')}.${f.kind}`;
      fs.renameSync(f.tmp, path.join(dir, name));
      return { field: f.field, name, kind: f.kind, size: f.size, original: f.original };
    });
    db.prepare('UPDATE profiles SET files=? WHERE id=?').run(JSON.stringify(files), id);
    console.log(new Date().toISOString(), 'profile', ref, files.length, 'files');
    json(res, 200, { ok: true, ref });
  });
  req.pipe(bb);
}

const leads = createLeads({ db, clientIp });
const cms = createCms({ db, DATA });
const stats = createStats({ DATA, SITE: process.env.SITE_DIR || path.join(DATA, '../current/out') });
const admin = adminRoutes({ auth: createAuth({ db }), leads, cms, stats, clientIp, db, UPLOADS, SECTIONS, FIELDS, MIME });

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin;
  if (url.pathname === '/api/profile') {
    if (origin && ALLOW_ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end(); }
    if (req.method === 'POST') return handleSubmit(req, res);
    return json(res, 405, { ok: false });
  }
  if (url.pathname === '/api/lead') {
    if (req.method !== 'POST') return json(res, 405, { ok: false });
    if (!originAllowed(req)) return json(res, 403, { ok: false, error: 'Requests are accepted from hirestaffgcc.com only.' });
    return leads.submit(req, res, json).catch(e => { console.error(e); if (!res.headersSent) json(res, 500, { ok: false, error: 'Sorry, something went wrong. Please try again.' }); });
  }
  if (url.pathname === '/api/health') return json(res, 200, { ok: true });
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return admin(req, res, url);
  json(res, 404, { ok: false });
});
server.requestTimeout = 15 * 60 * 1000;
server.listen(PORT, '127.0.0.1', () => console.log(`profiles service on 127.0.0.1:${PORT}, data in ${DATA}`));
