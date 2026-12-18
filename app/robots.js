// Site is not launched yet: block all crawlers.
// To open it up later, change `disallow:'/'` back to `allow:'/'` and rebuild.
export const dynamic='force-static';
export default function robots(){return {rules:[{userAgent:'*',disallow:'/'}]};}
