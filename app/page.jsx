import {home} from '../lib/render.mjs';
import {enhanceHome,expandFooter,jsonLD} from '../lib/expanded.mjs';
import {lookup,metadataFor} from '../lib/catalog.mjs';
import {finish} from '../lib/site-text.mjs';
import {copyFor} from '../lib/page-copy.mjs';
const withCopy=h=>{const c=copyFor('/');return c?h.replace(/<\/main>(?![\s\S]*<\/main>)/,`<section class="wrap sub-content home-copy">${c.html}</section></main>`):h;};
export const metadata=metadataFor(lookup('/'));
export default function HomePage(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(lookup('/'))}}/><div dangerouslySetInnerHTML={{__html:finish(expandFooter(withCopy(enhanceHome(home()))),true)}}/></>}
