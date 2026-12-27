// The Arabic pages have their own sitemap. Each entry also names its English version (hreflang).
import {absolute} from '../../lib/catalog.mjs';
import {arUrls,arUpdated,languages} from '../../lib/arabic.mjs';
import {indexing,hidden} from '../../lib/overrides.mjs';
export const dynamic='force-static';
export function GET(){const urls=indexing?arUrls.filter(u=>!hidden(u)):[];const entry=u=>['<url>',`<loc>${absolute(u)}</loc>`,...Object.entries(languages(u)).map(([l,h])=>`<xhtml:link rel="alternate" hreflang="${l}" href="${h}"/>`),...(arUpdated(u)?[`<lastmod>${arUpdated(u)}</lastmod>`]:[]),'</url>'].join('\n');return new Response(['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',...urls.map(entry),'</urlset>',''].join('\n'),{headers:{'Content-Type':'application/xml; charset=utf-8'}});}
