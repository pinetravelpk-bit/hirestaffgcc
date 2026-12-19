import {notFound} from 'next/navigation';
import {routes} from '../../lib/content.mjs';
import {subpage,routeInfo,header,footer,dialog} from '../../lib/render.mjs';
import {pages,lookup,metadataFor,absolute} from '../../lib/catalog.mjs';
import {catalogPage,legacyMap,jsonLD,arabicPage,expandFooter} from '../../lib/expanded.mjs';
import {finish} from '../../lib/site-text.mjs';
import {hidden} from '../../lib/overrides.mjs';
const ar=['/ar',...pages.filter(p=>p.kind==='country').map(p=>'/ar'+p.url)];
export const dynamicParams=false;
export function generateStaticParams(){return [...new Set([...pages.map(p=>p.url),...routes.map(r=>'/'+r.join('/')),...ar])].filter(u=>u!=='/'&&!hidden(u)).map(u=>({slug:u.slice(1).split('/')}));}
export async function generateMetadata({params}){const {slug}=await params;const url='/'+slug.join('/');if(ar.includes(url))return {title:'هاير ستاف الخليج | دليل التوظيف',description:'دليل التوظيف في دول الخليج',alternates:{canonical:absolute(url)},robots:{index:false,follow:true}};const p=lookup(url);if(p)return metadataFor(p);const target=legacyMap.get(url);const legacy=routeInfo(slug);return legacy?{title:legacy.title,description:legacy.description,alternates:{canonical:absolute(target||url)},robots:{index:false,follow:true}}:{};}
export default async function DetailPage({params}){const {slug}=await params;const url='/'+slug.join('/');if(ar.includes(url))return <div dangerouslySetInnerHTML={{__html:finish(arabicPage(slug,header,footer,dialog))}}/>;const p=lookup(url);if(p)return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(p)}}/><div dangerouslySetInnerHTML={{__html:finish(expandFooter(catalogPage(p,header,footer,dialog)))}}/></>;const markup=subpage(slug);if(!markup)notFound();return <div dangerouslySetInnerHTML={{__html:finish(markup)}}/>;}
