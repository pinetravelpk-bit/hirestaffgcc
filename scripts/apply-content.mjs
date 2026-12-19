// Turns the content saved in the admin (JSON file) into lib/overrides-data.mjs for the build.
// Usage: node scripts/apply-content.mjs content.json
import fs from 'node:fs';
import { convertBody } from '../server/markdown.mjs';

const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const e of Object.values(data.pages || {})) if (e.body) { Object.assign(e, convertBody(e.body)); delete e.body; }
fs.writeFileSync('lib/overrides-data.mjs', 'export default ' + JSON.stringify(data) + ';\n');
console.log(`Applied admin content: ${Object.keys(data.pages || {}).length} pages, ${Object.keys(data.texts || {}).length} texts, ${Object.keys(data.images || {}).length} images`);
