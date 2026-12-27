import {indexed,absolute} from '../lib/catalog.mjs';
import {approvals} from '../lib/approval.mjs';
import {copyFor} from '../lib/page-copy.mjs';
import {jobs,jobUrl} from '../lib/jobs.mjs';
import {indexing} from '../lib/overrides.mjs';
// Arabic pages are in their own file: app/sitemap-ar.xml/route.js
import {videoSitemap} from '../lib/videos.mjs';
export const dynamic='force-static';
export default function sitemap(){return [...indexed().map(p=>({url:absolute(p.url),lastModified:approvals[p.url]?.reviewedOn||copyFor(p.url)?.updated||undefined,...videoSitemap(p)})),...(indexing?[{url:absolute('/register')}]:[]),...(indexing?jobs.map(j=>({url:absolute(jobUrl(j)),lastModified:j.updated||j.posted})):[])];}
