import {videoSchema} from './videos.mjs';
import {roleCopy} from './role-copy.mjs';
import data from './catalog-data.mjs';
import {approvals,site} from './approval.mjs';
import {copyFor} from './page-copy.mjs';
import {routes} from './content.mjs';
import {pageEdits,edit,hidden,menuEdits,indexing,settings} from './overrides.mjs';
import {photosFor,heroImageFor} from './copy-layout.mjs';
import {clip} from './seo.mjs';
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
export const description=p=>edit(p.url).description||approvals[p.url]?.summary||copyFor(p.url)?.description||clip(p.kind==='local-service'?`Plan ${p.name.toLowerCase()} hiring in ${p.city?`${p.city}, `:''}${p.country}: ${roleCopy.get(p.name)}. Confirm availability and request a quote.`:p.url==='/'?'Explore domestic staffing, corporate recruitment and workforce planning across the UAE, Saudi Arabia, Qatar, Oman, Kuwait and Bahrain.':p.kind==='service'?`Plan ${p.name.toLowerCase()} hiring across the GCC: ${roleCopy.get(p.name)}. Explore screening, schedules and quote requirements.`:p.kind==='country'||p.kind==='city'?`Explore staffing categories, recruitment requirements and planned service areas in ${p.name}${p.kind==='city'?`, ${p.country}`:''}. Confirm local availability before hiring.`:p.kind==='industry'?`Plan ${p.name.toLowerCase()} recruitment across the GCC, including staffing needs, candidate selection and employer inquiries.`:`Explore ${p.name.toLowerCase()} with HireStaff GCC. Find relevant staffing information, practical next steps and related resources.`);
export const trail=p=>{let list=[p],parent=p.parent;while(parent){const item=lookup(parent);if(!item)break;list.unshift(item);parent=item.parent;}return list;};
// The picture for link previews and search thumbnails: the page's own photo where there is one.
export const pageImage=p=>{const own=edit(p.url).image;if(own)return {url:own};if(copyFor(p.url)&&p.url!=='/'&&!heroImageFor(p)&&/^\/(services|industries|jobs|employers)/.test(p.url)){const f=photosFor(p)[0];return {url:`/assets/${f}.webp`,width:f.startsWith('service')?800:1000,height:f.startsWith('service')?680:760};}return {url:'/assets/og-hirestaff-gcc.jpg',width:1200,height:630};};
export function metadataFor(p){const indexed=indexable(p);const cp=copyFor(p.url)||(edit(p.url).title?{title:edit(p.url).title}:null);const name=label(p);const title=cp?cp.title:name.length>48?clip(name,65):name+' | HireStaff GCC';const image={...pageImage(p),alt:name+' – HireStaff GCC'};return {title:{absolute:title},description:description(p),alternates:{canonical:absolute(p.url)},robots:{index:indexed,follow:true,googleBot:{index:indexed,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1}},openGraph:{title,description:description(p),url:absolute(p.url),siteName:site.name,type:'website',locale:'en_US',images:[image]},twitter:{card:'summary_large_image',title,description:description(p),images:[image.url]}};}
const GCC=['United Arab Emirates','Saudi Arabia','Qatar','Kuwait','Oman','Bahrain'];
const place=p=>p.city?{'@type':'City',name:p.city,containedInPlace:{'@type':'Country',name:p.country}}:{'@type':'Country',name:p.country};
// The business itself. It becomes a local business (EmploymentAgency) once a real address is saved in the admin.
export function organization(){const same=['linkedin','facebook','instagram','youtube','x','tiktok'].map(k=>settings[k]).filter(u=>/^https:\/\//.test(u||''));const contact=site.phone||site.email;return {'@type':site.address?'EmploymentAgency':'Organization','@id':site.url+'/#organization',name:site.name,url:site.url+'/',logo:{'@type':'ImageObject',url:site.url+'/assets/logo.webp',width:820,height:184},image:site.url+'/assets/og-hirestaff-gcc.jpg',description:'Recruitment company based in Pakistan. It finds and screens staff from Pakistan and other countries for homes and businesses in the UAE, Saudi Arabia, Qatar, Kuwait, Oman and Bahrain. The employer provides the contract, visa and air ticket.',areaServed:GCC.map(name=>({'@type':'Country',name})),knowsAbout:['Domestic staffing','Healthcare staffing','Corporate recruitment','Contract manpower','Hospitality staffing','HR outsourcing'],...(site.email?{email:site.email}:{}),...(site.phone?{telephone:site.phone}:{}),address:{'@type':'PostalAddress',...(site.address?{streetAddress:site.address}:{}),addressCountry:'PK'},...(contact?{contactPoint:{'@type':'ContactPoint',contactType:'customer service',...(site.phone?{telephone:site.phone}:{}),...(site.email?{email:site.email}:{}),areaServed:['AE','SA','QA','KW','OM','BH'],availableLanguage:['English','Arabic']}}:{}),...(same.length?{sameAs:same}:{})};}
export function structured(p){const url=absolute(p.url),orgId={'@id':site.url+'/#organization'},cp=copyFor(p.url),img=pageImage(p);const type=p.url==='/about'?'AboutPage':p.url==='/contact'?'ContactPage':['directory','country','city'].includes(p.kind)||['/services','/industries','/locations','/resources','/jobs'].includes(p.url)?'CollectionPage':'WebPage';
 const graph=[organization(),{'@type':'WebSite','@id':site.url+'/#website',url:site.url+'/',name:site.name,publisher:orgId,inLanguage:'en'},{'@type':type,'@id':url+'#page',url,name:cp?.h1||label(p),description:description(p),inLanguage:'en',isPartOf:{'@id':site.url+'/#website'},publisher:orgId,primaryImageOfPage:{'@type':'ImageObject',url:img.url.startsWith('/')?site.url+img.url:img.url},...(cp?.updated?{dateModified:cp.updated}:{}),...(p.url!=='/'?{breadcrumb:{'@id':url+'#breadcrumb'}}:{}),...(p.country?{about:place(p)}:{})}];
 if(p.url!=='/')graph.push({'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:trail(p).map((q,i)=>({'@type':'ListItem',position:i+1,name:q.name,item:absolute(q.url)}))});
 if((cp||approved(p))&&['service','local-service','country','city'].includes(p.kind))graph.push({'@type':'Service','@id':url+'#service',name:cp?.h1||label(p),serviceType:p.kind==='service'||p.kind==='local-service'?p.name:'Staffing and recruitment',description:description(p),provider:orgId,url,areaServed:p.country?place(p):GCC.map(name=>({'@type':'Country',name}))});
 if(cp?.faqs?.length)graph.push({'@type':'FAQPage','@id':url+'#faq',mainEntity:cp.faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
 graph.push(...videoSchema(p));
 return {'@context':'https://schema.org','@graph':graph};}
