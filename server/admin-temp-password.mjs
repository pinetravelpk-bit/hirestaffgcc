// Sets a random temporary admin password and prints it. Run on the server: hirestaffgcc-admin-temp-password
import crypto from 'node:crypto';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createAuth } from './auth.mjs';

const db = new DatabaseSync(path.join(process.env.DATA_DIR, 'profiles.db'));
const abc = 'abcdefghjkmnpqrstuvwxyz23456789'; // no look-alike characters
const password = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => abc[crypto.randomInt(abc.length)]).join('')).join('-');
await createAuth({ db }).setPassword(password);
console.log(`Login page:         ${process.env.PUBLIC_URL || 'https://hirestaffgcc.com'}/admin\nTemporary password: ${password}\nChange it after logging in: "Change password" at the top of the page.`);
