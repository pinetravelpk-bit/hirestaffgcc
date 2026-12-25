// Turns this site's nginx log into daily counts in DATA/stats.json, which the admin shows.
// Run by hirestaffgcc-stats.timer. No IP addresses or visitor details are written to the file.
// Usage: node collect-stats.mjs /var/log/nginx/hirestaffgcc.access.log /var/www/hirestaffgcc/data
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

const LINE = /^(\S+) \S+ \S+ \[(\d+)\/(\w+)\/(\d+):([\d:]+) [^\]]*\] "(\S+) (\S+)[^"]*" (\d+) \S+ "([^"]*)" "([^"]*)"/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BOTS = [['Bing', /bingbot/i], ['ChatGPT', /GPTBot|OAI-SearchBot|ChatGPT-User/i], ['Claude', /ClaudeBot|Claude-User|Claude-SearchBot/i], ['Perplexity', /Perplexity/i], ['Apple', /Applebot/i], ['Yandex', /YandexBot/i], ['Facebook', /facebookexternalhit|meta-external/i]];
const NOT_PEOPLE = /bot|crawl|spider|slurp|scan|curl|wget|python|http|headless|preview|externalhit|monitor|java\/|go-|axios|node/i;
// Anyone can call themselves Googlebot, so only Google's own crawler addresses count.
const fromGoogle = ip => /^66\.249\.(6[4-9]|[78]\d|9[0-5])\./.test(ip) || /^192\.178\.[4-7]\./.test(ip) || /^2001:4860:4801:/.test(ip);
const KEEP_DAYS = 400;
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const top = (o, n) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));

export function countLines(lines) {
  const rows = []; const people = new Set(); const perDay = new Map();
  for (const l of lines) {
    const m = LINE.exec(l); if (!m) continue;
    const [, ip, d, mon, y, time, method, target, status, ref, ua] = m;
    const day = `${y}-${String(MONTHS.indexOf(mon) + 1).padStart(2, '0')}-${d}`; const who = ip + '|' + ua;
    let p = target.split(/[?#]/)[0].slice(0, 200); if (p.length > 1) p = p.replace(/\/+$/, '') || '/';
    // Browsers load the site's script; most scanners only fetch pages.
    if (/^\/(interactions|expanded)\.js$/.test(p) && !NOT_PEOPLE.test(ua)) people.add(who);
    rows.push({ ip, day, at: `${day}T${time}Z`, method, p, status: Number(status), ref, ua, who });
    const k = day + who; perDay.set(k, (perDay.get(k) || 0) + (/\.\w+$/.test(p) ? 0 : 1));
  }
  const days = {}; const seen = new Map();
  for (const r of rows) {
    const D = days[r.day] ||= { views: 0, visitors: 0, phone: 0, pages: {}, refs: {}, missing: {}, bots: {}, google: 0, gpages: {} };
    if (r.method !== 'GET' || /^\/(admin|api)(\/|$)/.test(r.p)) continue;
    const page = !/\.\w+$/.test(r.p) && /^\/[\p{L}\p{N}\-/%]*$/u.test(r.p);
    if (/google/i.test(r.ua) && fromGoogle(r.ip)) {
      if (r.status >= 300 && r.status < 400 && r.status !== 304) continue;
      D.google++;
      if (page || r.p === '/sitemap.xml') { const g = D.gpages[r.p]; D.gpages[r.p] = [(g?.[0] || 0) + 1, r.status, g && g[2] > r.at ? g[2] : r.at]; }
      continue;
    }
    const bot = BOTS.find(b => b[1].test(r.ua)); if (bot) { add(D.bots, bot[0]); continue; }
    if (!page || !people.has(r.who) || perDay.get(r.day + r.who) > 300) continue;
    if (r.status === 404) { add(D.missing, r.p); continue; }
    if (r.status !== 200 && r.status !== 304) continue;
    D.views++; add(D.pages, r.p);
    const s = seen.get(r.day) || seen.set(r.day, new Set()).get(r.day);
    if (!s.has(r.who)) {
      s.add(r.who); D.visitors++; if (/Mobi|Android|iPhone/i.test(r.ua)) D.phone++;
      let host = ''; try { host = new URL(r.ref).hostname.replace(/^www\./, ''); } catch { /* opened directly */ }
      add(D.refs, host && host !== 'hirestaffgcc.com' ? host.slice(0, 80) : 'direct');
    }
  }
  for (const D of Object.values(days)) { D.pages = top(D.pages, 100); D.refs = top(D.refs, 30); D.missing = top(D.missing, 50); D.gpages = Object.fromEntries(Object.entries(D.gpages).slice(0, 2000)); }
  return days;
}

export function collect(log, dataDir) {
  const dir = path.dirname(log); const base = path.basename(log); const lines = [];
  for (const f of fs.readdirSync(dir).filter(f => f === base || f.startsWith(base + '.'))) {
    const buf = fs.readFileSync(path.join(dir, f));
    for (const l of (f.endsWith('.gz') ? zlib.gunzipSync(buf) : buf).toString('utf8').split('\n')) lines.push(l);
  }
  const out = path.join(dataDir, 'stats.json'); let old = {};
  try { old = JSON.parse(fs.readFileSync(out, 'utf8')).days || {}; } catch { /* first run */ }
  const days = { ...old };
  // Old logs are deleted, so the first day in them can be incomplete: keep whichever count is larger.
  for (const [d, n] of Object.entries(countLines(lines))) if (!old[d] || n.views + n.google >= old[d].views + old[d].google) days[d] = n;
  const keep = Object.fromEntries(Object.entries(days).sort().slice(-KEEP_DAYS));
  fs.writeFileSync(out + '.tmp', JSON.stringify({ updated: new Date().toISOString(), days: keep })); fs.renameSync(out + '.tmp', out);
  return keep;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const days = collect(process.argv[2], process.argv[3]);
  console.log(`stats.json: ${Object.keys(days).length} days`);
}
