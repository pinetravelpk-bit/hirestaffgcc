import {header,footer,dialog} from '../../lib/render.mjs';
import {registerPage} from '../../lib/register-page.mjs';
import {finish} from '../../lib/site-text.mjs';
import {indexing} from '../../lib/overrides.mjs';
export const metadata={robots:{index:indexing,follow:true},title:'Register Your Profile to Work in the GCC',description:'Create a free, detailed job-seeker profile with photos and an intro video for jobs in the UAE, Saudi Arabia, Qatar, Kuwait, Oman and Bahrain.',alternates:{canonical:'https://hirestaffgcc.com/register/'}};
export default function RegisterPage(){return <><div dangerouslySetInnerHTML={{__html:finish(registerPage(header,footer,dialog))}}/><script src="/register.js" defer/></>;}
