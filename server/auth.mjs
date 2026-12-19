// Admin login: one account, scrypt-hashed password, server-side sessions, single-use reset links.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import nodemailer from 'nodemailer';

const scrypt = promisify(crypto.scrypt);
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const SESSION_MS = 12 * 3600e3;
const LINK_MS = 30 * 60e3;
export const MIN_PASSWORD = 12;

export function initAuth(db) {
  db.exec(`PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS admin_account(id INTEGER PRIMARY KEY CHECK(id=1), hash TEXT NOT NULL, changed_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admin_links(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
}

// Creates a single-use link token; any earlier link stops working.
export function createLink(db) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.exec('DELETE FROM admin_links');
  db.prepare('INSERT INTO admin_links VALUES(?,?)').run(sha(token), Date.now() + LINK_MS);
  return token;
}

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(pw, salt, 64)).toString('hex');
}
async function checkPassword(pw, stored) {
  const [salt, hash] = (stored || `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
  const got = await scrypt(pw, Buffer.from(salt, 'hex'), 64);
  return crypto.timingSafeEqual(got, Buffer.from(hash, 'hex')) && !!stored;
}

export function createAuth({ db, env = process.env }) {
  initAuth(db);
  const email = String(env.ADMIN_EMAIL || '').trim().toLowerCase();
  const publicUrl = env.PUBLIC_URL || 'https://hirestaffgcc.com';
  const secure = env.NODE_ENV === 'production' ? '; Secure' : '';
  const mailReady = !!(email && env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  const attempts = new Map();

  function limited(key, max) {
    const now = Date.now();
    for (const [k, v] of attempts) if (now - v[v.length - 1] > 900e3) attempts.delete(k);
    const list = (attempts.get(key) || []).filter(t => now - t < 900e3);
    if (list.length >= max) return true;
    list.push(now); attempts.set(key, list);
    return false;
  }
  const tokenOf = req => /(?:^|;\s*)hsg_admin=([\w-]+)/.exec(req.headers.cookie || '')?.[1] || '';
  const account = () => db.prepare('SELECT hash FROM admin_account WHERE id=1').get();

  async function setPassword(pw) {
    const hash = await hashPassword(pw);
    db.prepare('INSERT INTO admin_account VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET hash=excluded.hash, changed_at=excluded.changed_at').run(hash, new Date().toISOString());
    db.exec('DELETE FROM admin_sessions; DELETE FROM admin_links;'); // sign out everywhere
  }
  return {
    mailReady, limited,
    clearLimit: key => attempts.delete(key),
    loggedIn: req => !!db.prepare('SELECT 1 FROM admin_sessions WHERE token=? AND expires>?').get(sha(tokenOf(req)), Date.now()),
    startSession() {
      const token = crypto.randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM admin_sessions WHERE expires<?').run(Date.now());
      db.prepare('INSERT INTO admin_sessions VALUES(?,?)').run(sha(token), Date.now() + SESSION_MS);
      return `hsg_admin=${token}; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MS / 1000}${secure}`;
    },
    endSession(req) {
      db.prepare('DELETE FROM admin_sessions WHERE token=?').run(sha(tokenOf(req)));
      return `hsg_admin=; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
    },
    verify: pw => checkPassword(pw, account()?.hash),
    setPassword,
    linkValid: t => !!db.prepare('SELECT 1 FROM admin_links WHERE token=? AND expires>?').get(sha(t), Date.now()),
    // Deleting the row claims the link, so two requests cannot both use it.
    useLink: t => db.prepare('DELETE FROM admin_links WHERE token=? AND expires>?').run(sha(t), Date.now()).changes === 1,
    async sendReset(to) {
      if (!mailReady || String(to).trim().toLowerCase() !== email) return;
      const port = Number(env.SMTP_PORT || 465);
      const mail = nodemailer.createTransport({ host: env.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } });
      await mail.sendMail({
        from: `HireStaff GCC <${env.SMTP_USER}>`, to: email, subject: 'Reset your HireStaff GCC admin password',
        text: `Open this link to choose a new admin password:\n\n${publicUrl}/admin/reset?token=${createLink(db)}\n\nIt works once and expires in 30 minutes. If you did not ask for this, ignore this email.`,
      });
    },
  };
}
