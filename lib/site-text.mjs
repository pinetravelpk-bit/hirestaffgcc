// Headings and paragraphs that can be changed in the admin. Each entry names the exact
// markup on the page; scripts/test-admin-content.mjs checks that every one is still there.
// In the admin, a new line is a line break and *word* is the highlighted colour.
import {texts,images} from './overrides.mjs';
import {slashLinks} from './seo.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const toText=h=>h.replace(/<br>/g,'\n').replace(/<\/?em>/g,'*').replace(/&amp;/g,'&');
export const toHtml=t=>esc(t).replace(/\r/g,'').replace(/\*([^*\n]+)\*/g,'<em>$1</em>').replace(/\n/g,'<br>');
// key, section, label, text (or all versions of it), [before, after] when the text alone is not unique
export const homeTexts=[
 ['hero_title','Top banner','Main heading','Trusted Staffing Agency<br>Across the <em>GCC</em>',['<h1>','</h1>']],
 ['hero_text','Top banner','Text','Domestic staff, corporate staffing, recruitment, and candidate screening for homes and businesses in UAE, Saudi Arabia, Qatar, Oman, Kuwait, and Bahrain.'],
 ['hero_point1','Top banner','Point 1','Candidate<br>Screening'],
 ['hero_point2','Top banner','Point 2','GCC-Wide<br>Coverage'],
 ['hero_point3','Top banner','Point 3','Homes &amp;<br>Businesses'],
 ['search_title','Staff search','Heading','Find the Right Staff in the GCC'],
 ['services_title','Services','Heading','Comprehensive Staffing Solutions for Homes &amp; Businesses'],
 ['services_text','Services','Text','From trusted domestic staff to professional corporate talent, explore staffing solutions across the GCC.'],
 ['countries_title','Countries','Heading','Serving All Major GCC Markets'],
 ['countries_text','Countries','Text','Staffing and recruitment coverage across the United Arab Emirates, Saudi Arabia, Qatar, Oman, Kuwait, and Bahrain.'],
 ['why_title','Why choose us','Heading','Why Choose HireStaff GCC?'],
 ['why_text','Why choose us','Text','An efficient, people-first approach to recruitment across the GCC.'],
 ['employer_title','Employers and job seekers','Employers heading','For Employers',['<h2>','</h2>']],
 ['employer_text','Employers and job seekers','Employers text','Hire the right talent for your home or business — quickly, safely, and with support.'],
 ['seeker_title','Employers and job seekers','Job seekers heading','For Job Seekers',['<h2>','</h2>']],
 ['seeker_text','Employers and job seekers','Job seekers text','Explore job opportunities across the GCC with employers.'],
 ['ai_title','AI shortlisting','Heading','<em>AI-Powered</em> Shortlisting<br>with Human Expertise'],
 ['ai_text','AI shortlisting','Text','Our matching process helps connect the right candidates with the right opportunities, backed by human support.'],
 ['steps_title','How it works','Heading','How It Works – A Simple &amp; Reliable Process'],
 ['steps_text','How it works','Text','From your requirement to a successful hire, a clear and transparent journey.'],
 ['candidates_title','Featured candidates','Heading','Sample Candidate Profiles'],
 ['candidates_text','Featured candidates','Text','Sample profiles that show how candidates are presented to employers.'],
 ['industries_title','Industries','Heading','Staffing Solutions for Every Need'],
 ['industries_text','Industries','Text','Flexible staffing solutions for a wide range of industries and use cases across the GCC.'],
 ['reviews_title','Client reviews','Heading','What Our Clients Say'],
 ['reviews_text','Client reviews','Text','Sample layout. Approved client reviews will appear here.'],
 ['faq_title','Questions','Heading','Frequently Asked Questions',['<h2>','</h2><p>']],
 ['faq_text','Questions','Text','Find quick answers to common questions about our staffing and recruitment services across the GCC.'],
 ['contact_title','Closing banner','Heading','Need Reliable Staff in the GCC?<br>Let HireStaff GCC Do the Hard Work.'],
 ['contact_text','Closing banner','Text','From domestic staff to corporate hiring, find the right talent — quickly, reliably, and with full support.'],
 ['explore_title','Platform links','Heading','Explore the complete HireStaff GCC platform'],
 ['explore_text','Platform links','Text','Browse the service directory, country and city hubs, employer resources and career tools.'],
];
export const sharedTexts=[
 ['top1','Top strip (every page)','Item 1',['Staffing Solutions Across the GCC','Trusted Staffing Solutions Across the GCC'],['<span>♟ ','</span>']],
 ['top2','Top strip (every page)','Item 2',['Screening workflow','Verified Candidates'],['<span>✓ ','</span><span>⚡']],
 ['top3','Top strip (every page)','Item 3','Fast Hiring',['<span>⚡ ','</span>']],
 ['top4','Top strip (every page)','Item 4','Replacement Support',['<span>⟳ ','</span>']],
 ['top5','Top strip (every page)','Item 5','GCC Expertise',['<span>◎ ','</span>']],
 ['top6','Top strip (every page)','Item 6','6 GCC Markets',['★ ','</span>']],
 ['btn_post','Header buttons','Employer button','Post Requirement',['>▣ ','</button>']],
 ['footer_about','Footer (every page)','About text','Based in Pakistan. We recruit staff from Pakistan and other countries for homes and businesses in the GCC.'],
 ['footer_contact','Footer (every page)','Contact text','Our team in Pakistan replies by phone, WhatsApp or email.'],
 ['footer_line','Footer (every page)','Bottom line','Staffing the GCC with trusted talent.'],
];
const variants=d=>(Array.isArray(d[3])?d[3]:[d[3]]);
const wrap=(d,h)=>(d[4]?.[0]||'')+h+(d[4]?.[1]||'');
export const findText=(html,d)=>variants(d).map(v=>wrap(d,v)).filter(v=>html.includes(v));
// Swaps in the edited texts and replaced site images. Works in two passes so that one edited text can't be mistaken for another.
export function finish(html,home=false){
 const set=[...(home?homeTexts:[]),...sharedTexts].filter(d=>texts[d[0]]);
 set.forEach((d,i)=>{for(const v of variants(d))html=html.split(wrap(d,v)).join(wrap(d,`\u0001${i}\u0002`));});
 if(set.length)html=html.replace(/\u0001(\d+)\u0002/g,(_,i)=>toHtml(texts[set[i][0]]));
 html=slashLinks(html);
 return Object.keys(images).length?html.replace(/\/assets\/([\w-]+\.\w+)/g,(m,f)=>images[f]||m):html;
}
export const textDefaults=()=>[...homeTexts,...sharedTexts].map(d=>({key:d[0],section:d[1],label:d[2],value:toText(variants(d)[0])}));
