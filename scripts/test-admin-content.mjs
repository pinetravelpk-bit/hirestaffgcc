// Every text the admin can edit must still exist in the rendered site.
import assert from 'node:assert/strict';
import { homeTexts, sharedTexts, findText, toText, toHtml } from '../lib/site-text.mjs';
import { home, header, footer, dialog } from '../lib/render.mjs';
import { enhanceHome, catalogPage } from '../lib/expanded.mjs';
import { pages, lookup } from '../lib/catalog.mjs';
const h = enhanceHome(home());
for (const d of homeTexts) { const f = findText(h, d); assert.equal(f.length, 1, 'home text missing: ' + d[0]); assert.equal(h.split(f[0]).length, 2, 'home text not unique: ' + d[0]); assert.equal(toHtml(toText(d[3])), d[3], 'round trip: ' + d[0]); }
for (const u of ['/services', '/about']) { const s = catalogPage(lookup(u), header, footer, dialog); for (const d of sharedTexts) { assert.equal(findText(s, d).length, 1, u + ' missing ' + d[0]); assert.equal(findText(h, d).length, 1, 'home missing ' + d[0]); } }
console.log('Admin content: all texts found,', pages.length, 'pages');
