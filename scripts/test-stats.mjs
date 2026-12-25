// The visitor counter must count people, real Google visits and nothing else.
import assert from 'node:assert/strict';
import { countLines } from '../server/collect-stats.mjs';
const UA = 'Mozilla/5.0 (Windows NT 10.0) Chrome/150.0'; const PHONE = 'Mozilla/5.0 (iPhone) Mobile Safari'; const G = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const l = (ip, p, ua, status = 200, ref = '-') => `${ip} - - [22/Dec/2026:10:00:00 +0000] "GET ${p} HTTP/1.1" ${status} 100 "${ref}" "${ua}"`;
const d = countLines([
  l('1.1.1.1', '/', UA, 200, 'https://www.google.com/'), l('1.1.1.1', '/interactions.js', UA), l('1.1.1.1', '/about/?x=1', UA), l('1.1.1.1', '/old', UA, 404), l('1.1.1.1', '/admin', UA),
  l('2.2.2.2', '/', PHONE), l('2.2.2.2', '/expanded.js', PHONE),
  l('3.3.3.3', '/', UA), l('3.3.3.3', '/wp-admin/install.php', UA, 404), // never loads the script: a scanner
  l('66.249.70.1', '/about/', G), l('66.249.70.1', '/services', G, 301), l('9.9.9.9', '/about/', G), // the last one only says it is Google
  l('40.77.1.1', '/', 'Mozilla/5.0 (compatible; bingbot/2.0)'), 'broken line',
])['2026-12-22'];
assert.deepEqual([d.visitors, d.views, d.phone, d.google], [2, 3, 1, 1]);
assert.deepEqual(d.pages, { '/': 2, '/about': 1 }); assert.deepEqual(d.missing, { '/old': 1 });
assert.deepEqual(d.refs, { 'google.com': 1, direct: 1 }); assert.deepEqual(d.gpages['/about'].slice(0, 2), [1, 200]); assert.equal(d.bots.Bing, 1);
console.log('Visitor counter: ok');
