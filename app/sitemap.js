import {indexed,absolute} from '../lib/catalog.mjs';
import {approvals} from '../lib/approval.mjs';
import {copyFor} from '../lib/page-copy.mjs';
import {jobs,jobUrl} from '../lib/jobs.mjs';
import {arUrls,arUpdated} from '../lib/arabic.mjs';
import {indexing} from '../lib/overrides.mjs';
export const dynamic='force-static';
export default function sitemap(){return [...indexed().map(p=>({url:absolute(p.url),lastModified:approvals[p.url]?.reviewedOn||copyFor(p.url)?.updated||undefined})),...(indexing?[{url:absolute('/register')}]:[]),...(indexing?arUrls.map(u=>({url:absolute(u),lastModified:arUpdated(u)})):[]),...(indexing?jobs.map(j=>({url:absolute(jobUrl(j)),lastModified:j.updated||j.posted})):[])];}
