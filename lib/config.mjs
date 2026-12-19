import {countries,services,candidates,routes,slugify} from './content.mjs';
import {routeInfo} from './render.mjs';
import {pages,label,description} from './catalog.mjs';
import {site} from './approval.mjs';
// Only what the browser needs.
export const config={countries,services,candidates,allServices:pages.filter(p=>p.kind==='service').map(p=>p.name),whatsapp:site.whatsapp};
export const jsonConfig=(preview=true)=>JSON.stringify({...config,...(preview?{routes:{...Object.fromEntries(routes.map(r=>['/'+r.join('/'),routeInfo(r)])),...Object.fromEntries(pages.map(p=>[p.url,{title:label(p),description:description(p),group:p.url.split('/')[1],action:p.url.startsWith('/jobs')?'profile':'requirement',children:pages.filter(x=>x.parent===p.url||(p.url.includes('/categories/')&&x.kind==='service'&&x.url.startsWith(p.url.split('/categories/')[0]+'/')&&slugify(x.category)===p.url.split('/').pop())).map(x=>[x.url,label(x)])}]))}}:{routes:{}})}).replace(/</g,'\\u003c');
