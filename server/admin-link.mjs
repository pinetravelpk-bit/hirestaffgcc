// Prints a one-time link for setting the admin password. Run on the server: hirestaffgcc-admin-link
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initAuth, createLink } from './auth.mjs';

const db = new DatabaseSync(path.join(process.env.DATA_DIR, 'profiles.db'));
initAuth(db);
console.log(`Open this link to set the admin password (works once, expires in 30 minutes):\n${process.env.PUBLIC_URL || 'https://hirestaffgcc.com'}/admin/reset?token=${createLink(db)}`);
