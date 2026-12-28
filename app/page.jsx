import Shell from '../lib/shell.jsx';
import {home} from '../lib/render.mjs';
import {enhanceHome,expandFooter,jsonLD} from '../lib/expanded.mjs';
import {lookup,metadataFor} from '../lib/catalog.mjs';
import {languages} from '../lib/arabic.mjs';
import {finish} from '../lib/site-text.mjs';
import {copyFor} from '../lib/page-copy.mjs';
import {videoSection} from '../lib/videos.mjs';
const withCopy=h=>{const c=copyFor('/');return c?h.replace(/<\/main>(?![\s\S]*<\/main>)/,`<section class="wrap sub-content home-copy">${videoSection({url:'/'})}${c.html}</section></main>`):h;};
const base=metadataFor(lookup('/'));
export const metadata={...base,alternates:{...base.alternates,languages:languages('/')}};
export default function HomePage(){return <Shell><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(lookup('/'))}}/><div dangerouslySetInnerHTML={{__html:finish(expandFooter(withCopy(enhanceHome(home()))),true)}}/></Shell>}
