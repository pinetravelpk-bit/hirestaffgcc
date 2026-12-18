import {indexed,absolute} from '../lib/catalog.mjs';
import {approvals} from '../lib/approval.mjs';
export const dynamic='force-static';
export default function sitemap(){return indexed().map(p=>({url:absolute(p.url),lastModified:approvals[p.url].reviewedOn}));}
