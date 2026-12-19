// Shared admin page shell and small HTTP helpers.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtDate = iso => { try { return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' }); } catch { return iso; } };

const SHELL_CSS = `.shell{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:calc(100vh - 62px)}
.nav{background:#fff;border-right:1px solid #d5e4ee;padding:16px 12px}.nav a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 12px;border-radius:9px;text-decoration:none;color:#0b2239;font-weight:600}
.nav a:hover{background:#eef4f8}.nav a.on{background:#06425f;color:#fff}.nav small{display:block;margin:16px 12px 4px;color:#4a6478;font-weight:700}.nav i{font-style:normal;background:#f5c75d;color:#03182d;border-radius:20px;padding:0 8px;font-size:12px}
.shell main{width:100%;margin:0}h1.t{font-size:24px;margin:0 0 4px}.lead{color:#4a6478;margin:0 0 18px;max-width:75ch}
.pub{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:11px 24px;background:#fff1c7;border-bottom:1px solid #ecd591;color:#5d4300}.pub form{margin:0}.pub.ok{background:#e3f6ea;border-color:#b9e2c8;color:#11683a}.pub.bad{background:#fbe0dd;border-color:#eeb9b3;color:#8c2318}.pub.run{background:#dff0fb;border-color:#b5d8ee;color:#0b4f78}.pub span{flex:1}
.flash{background:#d6f5e3;color:#11683a;padding:10px 14px;border-radius:9px;margin:0 0 16px}.flash.bad{background:#fbe0dd;color:#8c2318}
.edit{display:grid;gap:14px;max-width:900px}.edit label,.item label{display:grid;gap:4px;font-weight:600}.edit small,.item small{font-weight:400;color:#4a6478}.edit textarea,.item textarea{width:100%;resize:vertical}.edit label.ck,.item label.ck{display:flex;gap:9px;align-items:flex-start;font-weight:600}.ck input{margin-top:4px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:14px}.panel{background:#fff;border:1px solid #d5e4ee;border-radius:14px;padding:18px;margin-bottom:16px;display:grid;gap:14px}.panel h2{margin:0;font-size:17px}
.item{background:#fff;border:1px solid #d5e4ee;border-radius:14px;padding:16px;margin-bottom:12px}.item .head{display:flex;gap:6px;align-items:center;margin-bottom:10px}.item .head b{flex:1}.item .head button{padding:5px 10px;background:#e2edf3}.item .flds{display:grid;grid-template-columns:1fr 1fr;gap:12px}.item .wide{grid-column:1/-1}.item .flds[hidden]{display:none}.item .head:has(+[hidden]){margin:0}.item .fh{margin:14px 0 0;font-size:16px;border-top:1px solid #e1ebf2;padding-top:14px}.item .head{flex-wrap:wrap}.item .flds{align-items:start}
.savebar{position:sticky;bottom:0;background:#eef4f8;padding:12px 0;display:flex;gap:10px;flex-wrap:wrap;z-index:2}
.rows{background:#fff;border:1px solid #d5e4ee;border-radius:14px;overflow:auto}.rows td{vertical-align:middle}.rows input[type=text]{width:100%;min-width:150px}.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}.tabs a{padding:7px 14px;border-radius:20px;background:#fff;border:1px solid #cfe0ea;text-decoration:none;color:#0b2239;font-weight:600}.tabs a.on{background:#06425f;color:#fff}
.imgf{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.imgf img{width:110px;height:80px;object-fit:contain;background:#dde8ef;border-radius:9px}.imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}.imgs .card{padding:10px;gap:8px}.imgs .card>img{height:130px;object-fit:contain;border-radius:8px}.imgs form{display:flex;gap:6px;flex-wrap:wrap}.imgs button{padding:6px 10px;font-size:13px}
dialog{border:0;border-radius:16px;padding:20px;width:min(860px,94vw);max-height:86vh}dialog::backdrop{background:#03182d99}.pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-top:14px}.pick button{padding:4px;background:#eef4f8}.pick img{width:100%;height:100px;object-fit:contain;display:block}
.tools{display:flex;gap:6px;flex-wrap:wrap}.tools button{padding:5px 11px;background:#e2edf3;font-size:14px}#preview{background:#fff;border:1px solid #d5e4ee;border-radius:12px;padding:18px;max-height:640px;overflow:auto}#preview img{max-width:100%}#preview .copy-toc{display:none}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-bottom:22px}.tiles a{background:#fff;border:1px solid #d5e4ee;border-radius:14px;padding:16px;text-decoration:none;color:#0b2239}.tiles b{display:block;font-size:26px}.tiles strong{display:block}.tiles span{color:#4a6478;font-size:14px}
@media(max-width:900px){.shell{grid-template-columns:1fr}.nav{display:flex;overflow:auto;border-right:0;border-bottom:1px solid #d5e4ee;padding:8px}.nav small{display:none}.nav a{white-space:nowrap}.two,.item .flds{grid-template-columns:1fr}}
@media print{.nav,.pub{display:none!important}.shell{display:block}}`;

const NAV = [['', [['/admin', 'Dashboard']]],
  ['People', [['/admin/profiles', 'Candidates', 'profiles'], ['/admin/leads', 'Enquiries', 'leads'], ['/admin/list/jobs', 'Jobs']]],
  ['Website', [['/admin/pages', 'Pages'], ['/admin/texts', 'Home page texts'], ['/admin/lists', 'Home page sections'], ['/admin/menu', 'Menu'], ['/admin/images', 'Images'], ['/admin/settings', 'Contact and settings']]]];

export function createShell(css, state) {
  return (title, body, active = '') => {
    const s = state();
    const nav = NAV.map(([h, links]) => `${h ? `<small>${h}</small>` : ''}${links.map(([u, t, k]) => `<a href="${u}"${u === active ? ' class="on" aria-current="page"' : ''}>${t}${k && s.counts[k] ? `<i title="New">${s.counts[k]}</i>` : ''}</a>`).join('')}`).join('');
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)} · HireStaff GCC admin</title><style>${css}${SHELL_CSS}</style></head><body><header class="top"><a href="/admin">HireStaff GCC admin</a><span class="sp"></span><a href="/admin/password">Change password</a><a href="/" target="_blank">View site</a><form method="post" action="/admin/logout" style="margin:0"><button>Log out</button></form></header><div id="pub">${s.bar}</div><div class="shell"><nav class="nav" aria-label="Admin">${nav}</nav><main>${body}</main></div><script src="/admin/app.js" defer></script></body></html>`;
  };
}

export function send(res, code, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', ...extra });
  res.end(body);
}
export const sendJson = (res, code, body) => send(res, code, JSON.stringify(body), 'application/json; charset=utf-8');
export const redirect = (res, to, cookie) => { res.writeHead(303, { Location: to, 'Cache-Control': 'no-store', ...(cookie && { 'Set-Cookie': cookie }) }); res.end(); };
export function readRaw(req, max) {
  return new Promise((resolve, reject) => {
    const parts = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > max) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8'))); req.on('error', reject);
  });
}
export const readForm = async (req, max = 1500000) => new URLSearchParams(await readRaw(req, max));
export function sameOrigin(req) {
  const o = req.headers.origin || req.headers.referer;
  try { return !!o && new URL(o).host === req.headers.host; } catch { return false; }
}
export const csvCell = v => { const s = String(v ?? ''); const t = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return '"' + t.replace(/"/g, '""') + '"'; };
