// Export real individual HTML files with relative links so they can be opened offline.
import {mkdirSync,writeFileSync,cpSync,readFileSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pages,lookup,label,description,absolute} from '../lib/catalog.mjs';
import {routes} from '../lib/content.mjs';
import {header,footer,dialog,home,subpage,routeInfo} from '../lib/render.mjs';
import {enhanceHome,expandFooter,catalogPage,jsonLD,legacyMap} from '../lib/expanded.mjs';
import {arabicPage} from '../lib/arabic.mjs';
import {jsonConfig} from '../lib/config.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');const out=resolve(process.argv[2]||resolve(root,'offline-site'));
const arabic=new Set(['/ar',...pages.filter(p=>p.kind==='country').map(p=>'/ar'+p.url)]);
const all=[...new Set([...pages.map(p=>p.url),...routes.map(r=>'/'+r.join('/')),...arabic])];const routeSet=new Set(all);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
mkdirSync(out,{recursive:true});cpSync(resolve(root,'public/assets'),resolve(out,'assets'),{recursive:true});
for(const f of ['theme.css','expanded.js','interactions.js']){let text=readFileSync(resolve(root,'public',f),'utf8');if(f==='theme.css')text=text.replaceAll('/assets/','assets/');if(f==='interactions.js')text=text.replace('`/assets/${name}.webp`','`${window.HIRESTAFF_ROOT||""}assets/${name}.webp`').replace("location.href='/#find-staff'","location.href=(window.HIRESTAFF_ROOT||'')+'index.html#find-staff'");writeFileSync(resolve(out,f),text);}
writeFileSync(resolve(out,'config.js'),'window.HIRESTAFF_DATA='+jsonConfig(false)+';');
const file=u=>resolve(out,u==='/'?'index.html':u.slice(1)+'/index.html');
for(const u of all){const dest=file(u),dir=dirname(dest),prefix=relative(dir,out).replaceAll('\\','/')||'.';const rel=t=>relative(dir,t).replaceAll('\\','/')||'./';const p=lookup(u),parts=u.slice(1).split('/');let body=u==='/'?expandFooter(enhanceHome(home())):arabic.has(u)?arabicPage(u):p?expandFooter(catalogPage(p,header,footer,dialog)):subpage(parts);if(!body)throw Error('No render '+u);
body=body.replace(/(href|src|poster)="(\/[^" ]*)"/g,(m,attr,target)=>{const [path,hash]=target.split('#');const normalized=path.replace(/\/$/,'')||'/';if(routeSet.has(normalized))return `${attr}="${e(rel(file(normalized))+(hash?'#'+hash:''))}"`;if(path.startsWith('/assets/'))return `${attr}="${e(rel(resolve(out,path.slice(1))))}"`;return m;});
const title=p?label(p):arabic.has(u)?'هاير ستاف الخليج':routeInfo(parts)?.title||'HireStaff GCC';mkdirSync(dir,{recursive:true});writeFileSync(dest,`<!doctype html><html lang="${arabic.has(u)?'ar':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,follow"><title>${e(title)} | HireStaff GCC</title><meta name="description" content="${e(p?description(p):title)}"><link rel="canonical" href="${e(absolute(legacyMap.get(u)||u))}"><link rel="stylesheet" href="${prefix}/theme.css">${p?`<script type="application/ld+json">${jsonLD(p)}</script>`:''}</head><body>${body}<script>window.HIRESTAFF_ROOT=${JSON.stringify(prefix+'/')};</script><script src="${prefix}/config.js"></script><script src="${prefix}/interactions.js"></script><script src="${prefix}/expanded.js"></script></body></html>`);}
writeFileSync(resolve(out,'START-HERE.txt'),'Extract the entire ZIP, then open index.html in your browser. All 2,376 pages are included. This offline edition is not a production deployment. No data is transmitted and all pages are noindex.\n');
writeFileSync(resolve(out,'page-inventory.csv'),'URL,Page title,Type\n'+all.map(u=>[u,lookup(u)?label(lookup(u)):u,lookup(u)?.kind||'legacy or Arabic'].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n'));
console.log('Wrote '+all.length+' individual HTML pages to '+out);
