// node scripts/build-videos.mjs <folder with one json file per video> : writes lib/videos-data.mjs. Keeps the date of videos that are already listed.
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], out = new URL('../lib/videos-data.mjs', import.meta.url);
const old = fs.existsSync(out) ? (await import(out)).default : {}, data = {};
const now = new Date().toISOString().slice(0, 19) + 'Z';
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) { const v = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); data[v.url] = { ...v, date: old[v.url]?.date || now }; }
fs.writeFileSync(out, '// Written by scripts/build-videos.mjs\nexport default ' + JSON.stringify(data, null, 1) + ';\n');
console.log(Object.keys(data).length, 'videos');
