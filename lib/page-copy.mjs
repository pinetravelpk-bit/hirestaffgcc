import data from './page-copy-data.mjs';
import {pageEdits} from './overrides.mjs';
const merged={...data};
for(const [u,e] of Object.entries(pageEdits)){const base=data[u];if((!base&&!e.html)||/^\/ar(\/|$)/.test(u))continue;merged[u]={url:u,faqs:[],...base,...Object.fromEntries(['title','description','h1','html','faqs','words'].filter(k=>e[k]!==undefined&&e[k]!=='').map(k=>[k,e[k]]))};}
export const copyFor=u=>merged[u];
export const allCopy=merged;
