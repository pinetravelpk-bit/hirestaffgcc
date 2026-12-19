// Search helpers shared by every page.
// Internal links point straight at the final address (with the closing slash), so nobody goes through a redirect.
export const slashLinks=h=>h.replace(/href="(\/[^"#?]*[^"#?\/])((?:[?#][^"]*)?)"/g,(m,u,r)=>/\.\w+$/.test(u)||/^\/(admin|api)(\/|$)/.test(u)?m:`href="${u}/${r}"`);
export const clip=(s,n=158)=>{s=String(s).replace(/\s+/g,' ').trim();if(s.length<=n)return s;const keep=[];for(const x of s.match(/[^.!?]+[.!?]+/g)||[])if((keep.join('')+x).length<=n)keep.push(x);else break;const t=keep.join('').trim();return t.length>=70?t:s.slice(0,n-1).replace(/[\s,;:]+\S*$/,'')+'…';};
// Government bodies that set the hiring rules in each country.
export const authorities={
 'United Arab Emirates':[['Ministry of Human Resources and Emiratisation (MOHRE)','https://www.mohre.gov.ae/'],['UAE Government portal','https://u.ae/']],
 'Saudi Arabia':[['Ministry of Human Resources and Social Development (HRSD)','https://www.hrsd.gov.sa/'],['Qiwa','https://www.qiwa.sa/'],['Musaned, for domestic workers','https://musaned.gov.sa/']],
 'Qatar':[['Ministry of Labour','https://www.mol.gov.qa/']],
 'Kuwait':[['Public Authority for Manpower (PAM)','https://www.manpower.gov.kw/']],
 'Oman':[['Ministry of Labour','https://www.mol.gov.om/']],
 'Bahrain':[['Labour Market Regulatory Authority (LMRA)','https://www.lmra.gov.bh/']],
};
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const longDate=d=>{const [y,m,x]=d.split('-').map(Number);return `${x} ${months[m-1]} ${y}`;};
export const updatedLine=d=>d?`<p class="cl-updated">Last updated <time datetime="${d}">${longDate(d)}</time></p>`:'';
export function sources(p){
 if(/^\/(about|contact)/.test(p.url))return '';
 const rows=p.country&&authorities[p.country]?authorities[p.country].map(([n,u])=>[n,u]):Object.entries(authorities).map(([c,l])=>[c+': '+l[0][0],l[0][1]]);
 return `<section class="deep-panel copy-section cl-sources" id="official-sources"><h2>Official sources</h2><p>Rules, fees and quotas change. Check the current position with the responsible authority before you hire or accept a job.</p><ul>${rows.map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul></section>`;
}
