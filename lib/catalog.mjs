import {roleCopy} from './role-copy.mjs';
import data from './catalog-data.mjs';
import {approvals,site} from './approval.mjs';
import {copyFor} from './page-copy.mjs';
import {routes} from './content.mjs';
import {pageEdits,edit,hidden,menuEdits,indexing} from './overrides.mjs';
// Pages added in the admin sit under the closest existing parent.
const added=Object.entries(pageEdits).filter(([,e])=>e.custom).map(([url,e])=>({url,name:e.name||e.h1||url,kind:'page',priority:'P2',group:'Main',gate:'',parent:'/',custom:true}));
export const basePages=data.pages;
export const baseMenu=data.menu;
export const pages=[...data.pages,...added];
for(const p of added){const urls=new Set(pages.map(q=>q.url));const bits=p.url.split('/');while(bits.length>2){bits.pop();if(urls.has(bits.join('/'))){p.parent=bits.join('/');break;}}}
// A hidden page leaves the menu, but hiding a section's main page keeps the rest of that section.
const reachable=new Set([...pages.map(p=>p.url),...routes.map(r=>'/'+r.join('/')),'/register','/ar']);
export const menu=[...data.menu.map(m=>({...m,...menuEdits.items?.[m.id],base:m.name})),...(menuEdits.added||[]).map((m,i)=>({id:'a'+i,level:m.main==='Footer'?1:2,placement:m.main==='Footer'?'Footer':'Mega menu',priority:'P2',...m}))].filter(m=>!m.hidden&&(m.level===1&&m.main!=='Footer'||!hidden(m.url))&&(!String(m.id).startsWith('a')||!m.url.startsWith('/')||reachable.has(m.url)));
export const byURL=new Map(pages.map(p=>[p.url,p]));
export const children=new Map();for(const p of pages){if(p.parent){if(!children.has(p.parent))children.set(p.parent,[]);children.get(p.parent).push(p);}}
for(const [u,list] of children)children.set(u,list.filter(p=>!hidden(p.url)));
export const normalize=u=>u.replace(/\/+$/,'')||'/';
export const absolute=u=>site.url+(u==='/'?'/':normalize(u)+'/');
export const lookup=u=>byURL.get(normalize(u));
export const approved=p=>!!p&&!['account','policy'].includes(p.kind)&&!!approvals[p.url]?.approved&&!!approvals[p.url]?.reviewer&&/^\d{4}-\d{2}-\d{2}$/.test(approvals[p.url]?.reviewedOn||'')&&!!approvals[p.url]?.summary&&!!approvals[p.url]?.paragraphs?.length;
// Search engines see nothing until indexing is switched on in the admin.
export const indexable=p=>!!p&&!hidden(p.url)&&edit(p.url).index!=='no'&&(approved(p)||(indexing&&p.kind!=='account'&&(!!copyFor(p.url)||edit(p.url).index==='yes')));
export const indexed=()=>pages.filter(indexable);
export const label=p=>p.url==='/'?'Staffing & Recruitment Across the GCC':p.kind==='local-service'?`${p.name} in ${p.city||p.country}`:p.kind==='country'||p.kind==='city'?`Staffing in ${p.name}`:p.kind==='page'?p.name.replace(/^View all /,''):p.name;
export const description=p=>edit(p.url).description||approvals[p.url]?.summary||copyFor(p.url)?.description|| (p.kind==='local-service'?`Plan ${p.name.toLowerCase()} hiring in ${p.city?`${p.city}, `:''}${p.country}: ${roleCopy.get(p.name)}. Confirm availability and request a quote.`:p.url==='/'?'Explore domestic staffing, corporate recruitment and workforce planning across the UAE, Saudi Arabia, Qatar, Oman, Kuwait and Bahrain.':p.kind==='service'?`Plan ${p.name.toLowerCase()} hiring across the GCC: ${roleCopy.get(p.name)}. Explore screening, schedules and quote requirements.`:p.kind==='country'||p.kind==='city'?`Explore staffing categories, recruitment requirements and planned service areas in ${p.name}${p.kind==='city'?`, ${p.country}`:''}. Confirm local availability before hiring.`:p.kind==='industry'?`Plan ${p.name.toLowerCase()} recruitment across the GCC, including staffing needs, candidate selection and employer inquiries.`:`Explore ${p.name.toLowerCase()} with HireStaff GCC. Find relevant staffing information, practical next steps and related resources.`);
export const trail=p=>{let list=[p],parent=p.parent;while(parent){const item=lookup(parent);if(!item)break;list.unshift(item);parent=item.parent;}return list;};
export function metadataFor(p){const indexed=indexable(p);const cp=copyFor(p.url)||(edit(p.url).title?{title:edit(p.url).title}:null);return {title:cp?{absolute:cp.title}:label(p),description:description(p),alternates:{canonical:absolute(p.url)},robots:{index:indexed,follow:true,googleBot:{index:indexed,follow:true,'max-image-preview':'large','max-snippet':-1}},openGraph:{title:cp?cp.title:label(p)+' | HireStaff GCC',description:description(p),url:absolute(p.url),siteName:site.name,type:'website',images:[{url:'/assets/hero-art.webp',alt:'HireStaff GCC recruitment illustration'}]},twitter:{card:'summary_large_image',title:cp?cp.title:label(p)+' | HireStaff GCC',description:description(p),images:['/assets/hero-art.webp']}};}
export function structured(p){const org={'@type':'Organization','@id':site.url+'/#organization',name:site.name,url:site.url,logo:site.url+'/assets/logo.svg',...(site.email?{email:site.email}:{})};let graph=[org,{'@type':'WebSite','@id':site.url+'/#website',url:site.url,name:site.name,publisher:{'@id':org['@id']},inLanguage:'en'},{'@type':'WebPage','@id':absolute(p.url)+'#page',url:absolute(p.url),name:label(p),description:description(p),inLanguage:'en',isPartOf:{'@id':site.url+'/#website'} }];if(p.url!=='/')graph.push({'@type':'BreadcrumbList',itemListElement:trail(p).map((q,i)=>({'@type':'ListItem',position:i+1,name:q.name,item:absolute(q.url)}))});if(approved(p)&&['service','local-service'].includes(p.kind))graph.push({'@type':'Service',name:label(p),description:description(p),provider:{'@id':org['@id']},url:absolute(p.url),...(p.country?{areaServed:{'@type':p.city?'City':'Country',name:p.city||p.country}}:{})});const cp=copyFor(p.url);if(cp?.faqs?.length)graph.push({'@type':'FAQPage','@id':absolute(p.url)+'#faq',mainEntity:cp.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});return {'@context':'https://schema.org','@graph':graph};}
