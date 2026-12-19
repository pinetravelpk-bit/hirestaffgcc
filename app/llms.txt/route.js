// A plain list of the main pages for AI assistants that read it. Google Search ignores this file.
import {pages,absolute,description,organization} from '../../lib/catalog.mjs';
import {allCopy,copyFor} from '../../lib/page-copy.mjs';
import {arList} from '../../lib/arabic.mjs';
import {hidden} from '../../lib/overrides.mjs';
export const dynamic='force-static';
const groups=[['Main pages',u=>u==='/'||/^\/(about|contact)/.test(u)],['Services',u=>u.startsWith('/services')],['Locations',u=>u.startsWith('/locations')],['Industries',u=>u.startsWith('/industries')],['Employers',u=>u.startsWith('/employers')],['Job seekers',u=>u.startsWith('/jobs')],['Resources',u=>u.startsWith('/resources')]];
export function GET(){const list=pages.filter(p=>allCopy[p.url]&&!hidden(p.url));const text=['# HireStaff GCC','','> '+organization().description,'',...groups.flatMap(([name,test])=>{const ps=list.filter(p=>test(p.url));return ps.length?['## '+name,'',...ps.map(p=>`- [${copyFor(p.url).h1||p.name}](${absolute(p.url)}): ${description(p)}`),'']:[];}),'## Arabic','',...arList.map(p=>`- [${p.h1}](${absolute(p.url)}): ${p.description}`),''].join('\n');return new Response(text,{headers:{'Content-Type':'text/plain; charset=utf-8'}});}
