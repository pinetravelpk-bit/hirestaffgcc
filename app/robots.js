// Crawlers stay blocked until "Let Google show this site" is switched on in the admin settings.
import {indexing} from '../lib/overrides.mjs';
export const dynamic='force-static';
export default function robots(){return indexing?{rules:[{userAgent:'*',allow:'/',disallow:['/admin','/api/']}],sitemap:['https://hirestaffgcc.com/sitemap.xml','https://hirestaffgcc.com/sitemap-ar.xml']}:{rules:[{userAgent:'*',disallow:'/'}]};}
