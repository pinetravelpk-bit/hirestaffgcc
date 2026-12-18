import {home} from '../lib/render.mjs';
import {enhanceHome,expandFooter,jsonLD} from '../lib/expanded.mjs';
import {lookup,metadataFor} from '../lib/catalog.mjs';
export const metadata=metadataFor(lookup('/'));
export default function HomePage(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(lookup('/'))}}/><div dangerouslySetInnerHTML={{__html:expandFooter(enhanceHome(home()))}}/></>}
