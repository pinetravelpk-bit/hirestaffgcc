// Layout for pages that have written SEO copy: hero CTAs, process strip,
// in-article photos and CTA bands, a sticky request form, and a closing CTA.
import { videoSection } from './videos.mjs';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COUNTRIES = ['UAE', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain'];
const PILLARS = ['Domestic & Household Staffing', 'Healthcare & Care Staffing', 'Corporate Recruitment', 'Manpower & Contract Staffing', 'Hospitality & Retail Staffing', 'HR & Workforce Solutions'];
const PILLAR_PHOTO = { 'Domestic & Household Staffing': 'service-0', 'Healthcare & Care Staffing': 'service-5', 'Corporate Recruitment': 'service-7', 'Manpower & Contract Staffing': 'service-6', 'Hospitality & Retail Staffing': 'service-3', 'HR & Workforce Solutions': 'service-7' };
const COUNTRY_KEY = { 'United Arab Emirates': 'uae', 'Saudi Arabia': 'saudi-arabia', Qatar: 'qatar', Kuwait: 'kuwait', Oman: 'oman', Bahrain: 'bahrain' };

export const audienceFor = p => p.url.startsWith('/jobs') ? 'candidate' : p.url.startsWith('/about/partner') || p.url.startsWith('/about/become') ? 'partner' : 'employer';

const isRole = p => p.kind === 'service' || p.kind === 'local-service';
const lower = s => s.toLowerCase().replace(/\b(hr|it)\b/g, w => w.toUpperCase());
const pillarOf = p => p.pillar || (p.url.startsWith('/services/') ? PILLARS.find(x => p.url.includes(x.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-'))) : '');

export function photosFor(p) {
  const aud = audienceFor(p);
  if (aud === 'candidate') return ['jobseeker', 'service-3'];
  const pill = pillarOf(p);
  if (pill) return [PILLAR_PHOTO[pill], 'employer'];
  if (p.url.startsWith('/industries')) return ['service-6', 'employer'];
  return ['employer', 'service-0'];
}

export function heroImageFor(p) {
  const key = COUNTRY_KEY[p.country];
  return key ? `hero-3d-${key}` : null;
}

const STEPS = {
  employer: [['clipboard', 'Share your requirement', 'Role, headcount, country and start date'], ['search', 'Get a shortlist', 'Candidates screened for your brief'], ['people', 'Interview and select', 'By video, with practical questions'], ['shield', 'You send visa and ticket', 'We prepare the candidate and papers'], ['handshake', 'Arrival and follow-up', 'Check-ins and written replacement terms']],
  candidate: [['user', 'Create your profile', 'Upload your CV in minutes'], ['search', 'Get matched', 'We match you to genuine vacancies'], ['people', 'Interview', 'Meet the employer, often by video'], ['shield', 'Offer and visa', 'Written contract and work permit'], ['handshake', 'Travel and start', 'Support from arrival day']],
  partner: [['chat', 'Send your enquiry', 'Tell us who you are and what you offer'], ['search', 'Due diligence', 'Licence and practice checks'], ['clipboard', 'Written agreement', 'Clear standards and terms'], ['people', 'Pilot assignment', 'A first brief, reviewed together'], ['handshake', 'Long-term partnership', 'Regular briefs and reviews']],
};

const TRUST = {
  employer: [['shield', 'Licensed hiring channels'], ['search', 'Screening matched to the role'], ['cycle', 'Replacement terms in writing'], ['globe', 'All 6 GCC countries']],
  candidate: [['shield', 'No fees for job seekers'], ['clipboard', 'Written contracts'], ['globe', 'Jobs across 6 GCC countries'], ['headset', 'Support until you start']],
  partner: [['shield', 'Licensed partners only'], ['handshake', 'Ethical recruitment'], ['globe', '6 GCC countries'], ['clipboard', 'Written terms']],
};

const icon = n => `<img class="cl-icon" src="/assets/icon-${n}.svg" alt="" width="28" height="28" loading="lazy">`;
const cta = (label, action, cls = 'gold', attrs = '') => `<button class="btn ${cls}" type="button" data-action="${action}" ${attrs}>${esc(label)} ➜</button>`;

export function heroExtras(p) {
  const aud = audienceFor(p);
  const primary = aud === 'candidate' ? cta('Create your profile', 'profile') : aud === 'partner' ? cta('Send a partnership enquiry', 'consult') : cta('Request staff now', 'requirement', 'gold', `data-service="${esc(isRole(p) ? p.name : '')}"`);
  const secondary = cta(aud === 'candidate' ? 'Ask a question' : 'Talk to a consultant', 'consult', 'outline');
  const chips = TRUST[aud].map(([i, t]) => `<span class="cl-chip">${icon(i)}${esc(t)}</span>`).join('');
  return `<div class="cl-hero-ctas">${primary}${secondary}<button class="btn wa" type="button" data-action="whatsapp">WhatsApp</button></div><div class="cl-chips">${chips}</div>`;
}

function processStrip(aud) {
  const title = aud === 'candidate' ? 'Your path to a Gulf job' : aud === 'partner' ? 'How partnership works' : 'How hiring works with HireStaff GCC';
  return `<section class="cl-process cl-reveal" aria-label="${esc(title)}"><h2>${esc(title)}</h2><ol>${STEPS[aud].map(([i, h, s], n) => `<li style="--d:${n}"><span class="cl-step-icon">${icon(i)}<b>${n + 1}</b></span><strong>${esc(h)}</strong><small>${esc(s)}</small></li>`).join('')}</ol></section>`;
}

// Who does what: the company works from Pakistan, the employer provides the visa and ticket.
const SHOW_ROLES = p => audienceFor(p) === 'employer' && pillarOf(p) !== 'HR & Workforce Solutions' && (/^\/(services|locations|industries|employers)/.test(p.url) || ['/contact', '/about/how-we-work', '/about/our-coverage'].includes(p.url));
function rolesPanel(p) {
  if (!SHOW_ROLES(p)) return '';
  const home = pillarOf(p) === 'Domestic & Household Staffing' || /(personal-drivers|housemaids|housekeepers|nannies|babysitters|home-cooks|private-chefs|elderly-caregivers)$/.test(p.url);
  const list = rows => `<ul>${rows.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const kuwait = home && p.country === 'Kuwait' ? ' Kuwait accepts new domestic workers only from its own list of approved countries, and Pakistan is not on the list as reported.' : '';
  return `<section class="cl-roles cl-reveal" aria-label="Who does what"><h2>Who does what</h2><div class="cl-roles-grid"><div><h3>HireStaff GCC</h3>${list(['Finds candidates in Pakistan and other countries', 'Screens experience, documents and skills', 'Arranges your video interviews'])}</div><div><h3>${home ? 'You, the family' : 'You, the employer'}</h3>${list(['Give the official contract', 'Apply and pay for the visa', 'Provide the air ticket'])}</div></div><p>We are based only in Pakistan and work with you by phone, WhatsApp and video. Workers never pay for the visa or ticket.${kuwait}</p></section>`;
}

function bandTitle(p, name) {
  if (p.kind === 'local-service') return `Looking for ${lower(name)} in ${esc(p.city || p.country)}?`;
  if (p.kind === 'service' || p.url.startsWith('/services')) return `Looking for ${lower(name).replace(/&amp;/g, 'and')}?`;
  if (p.kind === 'city' || p.kind === 'country') return `Hiring in ${name}?`;
  if (p.kind === 'industry') return `Hiring for ${name.toLowerCase().replace(/&amp;/g, 'and')}?`;
  return 'Ready to hire across the GCC?';
}

function band(p, variant) {
  const aud = audienceFor(p);
  const name = esc(p.name.replace(/^View all /, ''));
  const copy = {
    employer: [[bandTitle(p, name), 'Tell us the role, headcount and start date. A specialist recruiter will reply with a shortlist plan and written terms.'], ['Get a written staffing quote', 'Itemised fees, timelines and replacement terms before you commit. No obligation.']],
    candidate: [['Looking for work in the Gulf?', 'Create a free profile and we will contact you when a genuine vacancy matches your experience. You never pay a recruitment fee.'], ['Upload your CV today', 'Keep your profile up to date so recruiters can match you to new roles quickly.']],
    partner: [['Ready to work together?', 'Tell us about your organisation, licences and the roles you recruit for.'], ['Talk to our partnerships team', 'We will explain our standards, due diligence and how a pilot assignment works.']],
  }[aud][variant];
  const buttons = aud === 'candidate'
    ? `${cta('Create profile', 'profile')}<a class="btn outline" href="/register/">Register profile ➜</a>`
    : aud === 'partner' ? `${cta('Send enquiry', 'consult')}`
    : variant === 0 ? `${cta('Request staff', 'requirement')}${cta('Talk to a consultant', 'consult', 'outline')}` : `<a class="btn gold" href="/employers/get-a-staffing-quote">Get a quote ➜</a>${cta('Request staff', 'requirement', 'outline')}`;
  return `<aside class="cl-band cl-band-${variant} cl-reveal"><div class="cl-band-text"><h3>${copy[0]}</h3><p>${copy[1]}</p></div><div class="cl-band-actions">${buttons}</div></aside>`;
}

function figure(photo, caption) {
  return `<figure class="cl-figure cl-reveal"><img src="/assets/${photo}.webp" alt="${esc(caption)}" loading="lazy" decoding="async"><figcaption>${esc(caption)}</figcaption></figure>`;
}

function leadForm(p) {
  if (audienceFor(p) === 'candidate') return '<div class="cl-lead cl-register"><h2>Register your profile</h2><p>Create a free, detailed profile so GCC employers can find you.</p><ol><li>Personal details and passport</li><li>Job you want and why the GCC</li><li>Experience and GCC history</li><li>Education, languages and skills</li><li>3 to 5 photos and an intro video</li></ol><a class="btn gold" href="/register/">Register now ➜</a><ul class="cl-lead-points" style="display:grid"><li>Free for job seekers</li><li>About 10 minutes</li><li>UAE, KSA, Qatar, Kuwait, Oman, Bahrain</li></ul></div>';
  const aud = audienceFor(p);
  const sel = (name, label, opts, chosen) => `<label>${label}<select name="${name}" required><option value="">Select</option>${opts.map(o => `<option${o === chosen ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  const country = { 'United Arab Emirates': 'UAE' }[p.country] || p.country;
  const pill = pillarOf(p);
  const staffOpts = isRole(p) ? [...new Set([p.name, ...PILLARS])] : PILLARS;
  const staffChosen = isRole(p) ? p.name : pill;
  const head = aud === 'candidate' ? ['Create your free profile', 'Tell us what work you are looking for.'] : aud === 'partner' ? ['Partnership enquiry', 'Tell us about your organisation.'] : ['Request staff', 'Free, no-obligation enquiry. A recruiter will contact you.'];
  const fields = aud === 'candidate'
    ? `<label>Full name<input name="name" required autocomplete="name"></label><label>Phone / WhatsApp<input name="phone" type="tel" required autocomplete="tel"></label><label>Email<input name="email" type="email" autocomplete="email"></label>${sel('country', 'Preferred country', COUNTRIES, country)}<label>Job you want<input name="role" required placeholder="e.g. Nurse, Driver, Chef"></label><label>Years of experience<input name="experience" type="number" min="0"></label>`
    : aud === 'partner'
      ? `<label>Organisation<input name="company" required></label><label>Contact name<input name="name" required autocomplete="name"></label><label>Phone / WhatsApp<input name="phone" type="tel" required autocomplete="tel"></label><label>Email<input name="email" type="email" required autocomplete="email"></label><label>Country of licence<input name="country" required></label><label>Message<textarea name="message" rows="2"></textarea></label>`
      : `<label>Full name<input name="name" required autocomplete="name"></label><label>Phone / WhatsApp<input name="phone" type="tel" required autocomplete="tel"></label><label>Email<input name="email" type="email" autocomplete="email"></label>${sel('country', 'Country', COUNTRIES, country)}${sel('service', 'Staff needed', staffOpts, staffChosen)}<label>Number of staff<input name="headcount" type="number" min="1" value="1"></label><label>Details<textarea name="message" rows="2" placeholder="Duties, start date, live-in or live-out, budget"></textarea></label>`;
  return `<div class="cl-lead"><h2>${head[0]}</h2><p>${head[1]}</p><form class="cl-form" data-lead="${aud}" data-page="${esc(p.url)}">${fields}<button class="btn gold" type="submit">${aud === 'candidate' ? 'Submit profile' : aud === 'partner' ? 'Send enquiry' : 'Request staff'} ➜</button><p class="cl-form-note" aria-live="polite">By sending this form you agree that we may store these details and contact you.</p></form><div class="cl-lead-alt"><span>Prefer to talk?</span>${cta('Consultant', 'consult', 'outline')}<button class="btn wa" type="button" data-action="whatsapp">WhatsApp</button></div><ul class="cl-lead-points"><li>No recruitment fees for workers</li><li>Written terms before you commit</li><li>UAE, KSA, Qatar, Kuwait, Oman, Bahrain</li></ul></div>`;
}

function finalCta(p) {
  const aud = audienceFor(p);
  const [h, s] = aud === 'candidate' ? ['Your next job in the Gulf starts here', 'Create a free profile and get matched to genuine vacancies.'] : aud === 'partner' ? ['Build an ethical recruitment partnership', 'Licensed agencies, training providers and employers are welcome.'] : [`Hire with confidence across the GCC`, 'Screened candidates, licensed channels and written replacement terms.'];
  const buttons = aud === 'candidate' ? `${cta('Create profile', 'profile')}<a class="btn outline light" href="/jobs">Browse jobs ➜</a>` : aud === 'partner' ? cta('Send enquiry', 'consult') : `${cta('Request staff', 'requirement')}<a class="btn outline light" href="/employers/get-a-staffing-quote">Get a quote ➜</a>`;
  return `<section class="cl-final cl-reveal" style="--bg:url('/assets/${photosFor(p)[1]}.webp')"><div class="cl-final-inner"><h2>${esc(h)}</h2><p>${esc(s)}</p><div class="cl-band-actions">${buttons}</div></div></section>`;
}

export function copyLayout(p, html, updated = '') {
  const aud = audienceFor(p);
  const [photoA, photoB] = photosFor(p);
  const marker = '<section class="deep-panel copy-section"';
  const parts = html.split(marker);
  const head = parts.shift();
  const sections = parts.map(s => marker + s.replace('class="deep-panel copy-section"', ''));
  const out = sections.map((s, i) => {
    const sec = s;
    let pre = '';
    if (i === 1) pre = figure(photoA, p.name.replace(/^View all /, '') + (p.kind === 'local-service' ? ` in ${p.city || p.country}` : '') + ' — HireStaff GCC');
    if (i === 3) pre = band(p, 0);
    if (i === 6) pre = figure(photoB, aud === 'candidate' ? 'Interview and onboarding support' : 'Meet shortlisted candidates before you decide');
    if (i === 9) pre = band(p, 1);
    return pre + sec;
  }).join('');
  return `${videoSection(p)}${processStrip(aud)}${rolesPanel(p)}<div class="cl-layout"><div class="cl-main">${updated}${head}${out}</div><aside class="cl-aside" aria-label="Enquiry">${leadForm(p)}</aside></div>${finalCta(p)}`;
}
