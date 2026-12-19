// Job board, job pages and Google JobPosting data. Jobs are entered in the admin (see server/cms.mjs).
// Rules: https://developers.google.com/search/docs/appearance/structured-data/job-posting
// JobPosting data goes only on a single job's own page, never on the board.
import { jobs as saved } from './content.mjs';
import { site } from './approval.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CODE = { UAE: 'AE', 'Saudi Arabia': 'SA', Qatar: 'QA', Kuwait: 'KW', Oman: 'OM', Bahrain: 'BH' };
const EMIRATES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain'];
const TYPE = { 'Full-time': 'FULL_TIME', 'Part-time': 'PART_TIME', Contract: 'CONTRACTOR', Temporary: 'TEMPORARY', Internship: 'INTERN', 'Paid by the day': 'PER_DIEM' };
const PERIOD = { hour: 'HOUR', day: 'DAY', week: 'WEEK', month: 'MONTH', year: 'YEAR' };
const EDUCATION = { 'High school': 'high school', Diploma: 'associate degree', 'Professional certificate': 'professional certificate', "Bachelor's degree": 'bachelor degree', 'Postgraduate degree': 'postgraduate degree' };

// The last moment of the closing date, in the job's own country.
export const closes = j => j.closing ? `${j.closing}T23:59:59${['UAE', 'Oman'].includes(j.country) ? '+04:00' : '+03:00'}` : '';
export const jobs = saved.filter(j => j.slug && !(j.closing && Date.parse(closes(j)) < Date.now())).sort((a, b) => (b.posted || '').localeCompare(a.posted || ''));
export const jobUrl = j => '/jobs/vacancies/' + j.slug;
export const byUrl = new Map(jobs.map(j => [jobUrl(j), j]));

const remote = j => j.workplace === 'Remote';
const lines = s => String(s || '').split('\n').map(x => x.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
const date = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
const place = j => remote(j) ? `Remote (${j.remote_from || j.country})` : [j.city, j.country].filter(Boolean).join(', ');
const company = j => j.company || 'Confidential employer';
const num = n => Number(n).toLocaleString('en', { maximumFractionDigits: 3 });
export const salary = j => { const a = j.salary_min || j.salary_max; if (!a || !j.currency) return ''; const b = j.salary_min && j.salary_max && Number(j.salary_max) !== Number(j.salary_min) ? '–' + num(j.salary_max) : ''; return `${j.currency} ${num(a)}${b} a ${j.period || 'month'}`; };
const experience = j => j.experience === '' || j.experience == null ? '' : Number(j.experience) === 0 ? 'No experience needed' : `${num(j.experience)}+ year${Number(j.experience) === 1 ? '' : 's'}`;
const facts = j => [['Job type', j.type], ['Workplace', j.workplace || 'On site'], ['Working hours', j.hours], ['Contract length', j.contract], ['Experience', experience(j)], ['Education', j.education], ['Languages', j.languages], ['Visa', j.visa], ['Open positions', Number(j.vacancies) ? num(j.vacancies) : ''], ['Category', j.category], ['Job ID', j.id]].filter(f => f[1]);

// Google wants the whole job in the description: duties, qualifications, hours, education and experience.
function googleDescription(j) {
  const ul = (h, s) => lines(s).length ? `<p>${h}:</p><ul>${lines(s).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const f = facts(j).filter(x => !['Job ID', 'Category'].includes(x[0]));
  if (salary(j)) f.unshift(['Salary', salary(j)]);
  return lines(j.description).map(x => `<p>${esc(x)}</p>`).join('') + (remote(j) ? `<p>This job is 100% remote. Applicants must be located in: ${esc(j.remote_from || j.country)}.</p>` : '') + ul('Responsibilities', j.duties) + ul('Qualifications', j.requirements) + ul('Benefits', j.benefits) + `<p>Job details:</p><ul>${f.map(([k, v]) => `<li>${esc(k)}: ${esc(v)}</li>`).join('')}</ul>`;
}

export function jobPosting(j) {
  const absolute = v => v.startsWith('/') ? site.url + v : v;
  const address = { '@type': 'PostalAddress', ...(j.street && { streetAddress: j.street }), ...(j.city && { addressLocality: j.city }), ...((j.region || (EMIRATES.includes(j.city) && j.city)) && { addressRegion: j.region || j.city }), ...(j.postal && { postalCode: j.postal }), addressCountry: CODE[j.country] };
  const lo = Number(j.salary_min || j.salary_max), hi = Number(j.salary_max || j.salary_min);
  return {
    '@context': 'https://schema.org/', '@type': 'JobPosting', title: j.title, description: googleDescription(j), url: site.url + jobUrl(j) + '/',
    identifier: { '@type': 'PropertyValue', name: j.company || site.name, value: j.id },
    datePosted: j.posted, ...(j.closing && { validThrough: closes(j) }),
    ...(TYPE[j.type] && { employmentType: TYPE[j.type] }),
    hiringOrganization: j.company ? { '@type': 'Organization', name: j.company, ...(j.company_url && { sameAs: j.company_url }), ...(j.logo && { logo: absolute(j.logo) }) } : { '@type': 'Organization', name: 'confidential' },
    ...(remote(j) ? { jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: (j.remote_from || j.country).split(',').map(s => s.trim()).filter(Boolean).map(name => ({ '@type': 'Country', name })) } : { jobLocation: { '@type': 'Place', address } }),
    ...(salary(j) && { baseSalary: { '@type': 'MonetaryAmount', currency: j.currency, value: { '@type': 'QuantitativeValue', ...(lo === hi ? { value: lo } : { minValue: lo, maxValue: hi }), unitText: PERIOD[j.period] || 'MONTH' } } }),
    ...(experience(j) && { experienceRequirements: Number(j.experience) === 0 ? 'no requirements' : { '@type': 'OccupationalExperienceRequirements', monthsOfExperience: Math.round(Number(j.experience) * 12) } }),
    ...(j.education && { educationRequirements: EDUCATION[j.education] ? { '@type': 'EducationalOccupationalCredential', credentialCategory: EDUCATION[j.education] } : 'no requirements' }),
    ...(Number(j.vacancies) && { totalJobOpenings: Number(j.vacancies) }),
    directApply: true,
  };
}
export const jobJsonLD = j => JSON.stringify([jobPosting(j), { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Jobs', '/jobs/'], [j.title, jobUrl(j) + '/']].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url + u })) }]).replace(/</g, '\\u003c');

export function jobMeta(j, indexing) {
  const url = site.url + jobUrl(j) + '/'; const title = `${j.title} job in ${remote(j) ? 'the GCC (remote)' : place(j)} | HireStaff GCC`;
  const description = [`${j.title} vacancy at ${j.company || 'a confidential employer'}, ${place(j)}.`, [j.type, salary(j)].filter(Boolean).join(', ') + '.', 'See duties, requirements and benefits, and apply online for free.'].join(' ');
  return { title: { absolute: title }, description, alternates: { canonical: url }, robots: { index: indexing, follow: true, googleBot: { index: indexing, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } }, openGraph: { title, description, url, siteName: site.name, type: 'website' } };
}

// ---- HTML ----
const ICON = {
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', bag: '<rect x="3" y="7.5" width="18" height="12" rx="2"/><path d="M9 7.5V5h6v2.5M3 13h18"/>', money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.7"/>',
  save: '<path d="M6 3.5h12V21l-6-4.5L6 21z"/>', share: '<path d="M12 15V3.5M8 7l4-3.5L16 7M5 12v8h14v-8"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>', calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
};
const svg = n => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
const logo = j => j.logo ? `<img class="jb-logo" src="${esc(j.logo)}" alt="" width="52" height="52">` : `<span class="jb-logo" aria-hidden="true">${esc((j.company || j.title).trim()[0] || 'J').toUpperCase()}</span>`;
const posted = j => `<time datetime="${esc(j.posted)}" data-ago>Posted ${date(j.posted)}</time>`;
const tags = j => `<ul class="jb-tags"><li>${svg('clock')}${posted(j)}</li>${salary(j) ? `<li class="pay">${svg('money')}${esc(salary(j))}</li>` : ''}<li>${svg('bag')}${esc(j.type)}</li>${remote(j) ? `<li>${svg('home')}Work from home</li>` : ''}</ul>`;

const card = j => `<li class="jb-item" data-job="${esc(j.id)}" data-closes="${closes(j)}" data-posted="${esc(j.posted)}" data-category="${esc(j.category)}" data-country="${esc(j.country)}" data-city="${esc(j.city)}" data-type="${esc(j.type)}" data-text="${esc([j.title, company(j), place(j), j.category, j.type, j.languages, j.id, j.requirements].join(' ').toLowerCase())}"><a class="jb-card" href="${jobUrl(j)}/">${logo(j)}<span class="jb-sum"><strong>${esc(j.title)}</strong><span>${esc(company(j))}</span><span>${esc(place(j))}</span></span></a>${tags(j)}<button type="button" class="jb-save" data-save="${esc(j.id)}" aria-pressed="false" aria-label="Save ${esc(j.title)}">${svg('save')}</button></li>`;

const bullets = (h, s, cls) => lines(s).length ? `<section class="jb-hl ${cls}"><h3>${h}</h3><ul>${lines(s).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
export function jobDetail(j, h = 'h2') {
  const apply = `<a class="btn gold" href="${jobUrl(j)}/#apply">Apply now ➜</a>`;
  return `<article class="jb-detail" data-job="${esc(j.id)}" data-closes="${closes(j)}"><header class="jb-head">${logo(j)}<div><${h}>${esc(j.title)}</${h}><p class="jb-co">${j.company_url && j.company ? `<a href="${esc(j.company_url)}" target="_blank" rel="noopener nofollow">${esc(company(j))}</a>` : esc(company(j))}</p><p class="jb-loc">${svg('pin')}${esc([remote(j) ? '' : j.street, place(j)].filter(Boolean).join(', '))}</p></div></header>
${tags(j)}<p class="jb-closed" hidden>This vacancy has closed. It no longer accepts applications.</p><div class="jb-actions">${apply}<button type="button" class="jb-btn" data-save="${esc(j.id)}" aria-pressed="false">${svg('save')}<span>Save</span></button><button type="button" class="jb-btn" data-share="${jobUrl(j)}/" data-title="${esc(j.title)}">${svg('share')}<span>Share</span></button></div>
${j.closing ? `<p class="jb-deadline">${svg('calendar')}Apply by <b>${date(j.closing)}</b></p>` : ''}
${j.requirements || j.duties || j.benefits ? `<h3 class="jb-h">Job highlights</h3><div class="jb-hls">${bullets('Qualifications', j.requirements, 'q')}${bullets('Responsibilities', j.duties, 'r')}${bullets('Benefits', j.benefits, 'b')}</div>` : ''}
<h3 class="jb-h">Job description</h3><div class="jb-text">${lines(j.description).map(x => `<p>${esc(x)}</p>`).join('')}${remote(j) ? `<p>This job is 100% remote. Applicants must be located in: ${esc(j.remote_from || j.country)}.</p>` : ''}</div>
<h3 class="jb-h">Job details</h3><dl class="jb-facts">${[...(salary(j) ? [['Salary', salary(j)]] : []), ...facts(j)].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<p class="jb-safe"><b>Stay safe.</b> Never pay anyone for a job offer, interview or visa promise. <a href="/jobs/report-a-job-scam">Report a job scam</a></p></article>`;
}

const pill = (name, label, opts) => `<label class="jb-pill"><span class="sr">${label}</span><select name="${name}"><option value="">${label}</option>${opts.map(o => Array.isArray(o) ? `<option value="${o[0]}">${esc(o[1])}</option>` : `<option>${esc(o)}</option>`).join('')}</select></label>`;
export function jobsBoard(url) {
  const list = url === '/jobs/remote-jobs' ? jobs.filter(remote) : jobs;
  if (!list.length) return `<section class="jb jb-none" aria-labelledby="jb-title"><span class="jb-none-ico">${svg('bag')}</span><h2 id="jb-title">No open vacancies right now</h2><p>New jobs appear here as soon as employers confirm them. Register your profile for free and our recruiters can contact you when a job fits your experience.</p><div class="jb-actions"><a class="btn gold" href="/register/">Register your profile ➜</a><button class="btn wa" type="button" data-action="whatsapp">WhatsApp</button></div></section>`;
  const values = k => [...new Set(list.map(j => j[k]).filter(Boolean))].sort();
  return `<section class="jb" aria-labelledby="jb-title" data-board><div class="jb-top"><h2 id="jb-title">${url === '/jobs/remote-jobs' ? 'Remote jobs' : 'Jobs in the Gulf'}</h2><form class="jb-filters" role="search" onsubmit="return false"><label class="jb-q">${svg('search')}<span class="sr">Search jobs</span><input type="search" name="q" placeholder="Job title, skill or company" autocomplete="off"></label><div class="jb-pills">${[['country', 'Country'], ['city', 'City'], ['category', 'Category'], ['type', 'Job type']].map(([k, l]) => values(k).length ? pill(k, l, values(k)) : '').join('')}${pill('days', 'Date posted', [[1, 'Past day'], [3, 'Past 3 days'], [7, 'Past week'], [30, 'Past month']])}<button type="button" class="jb-pill-btn" data-saved aria-pressed="false">${svg('save')}Saved</button><button type="button" class="jb-clear" data-clear-filters hidden>Clear all</button></div></form></div>
<p class="jb-count" aria-live="polite"><b>${list.length}</b> ${list.length === 1 ? 'job' : 'jobs'}</p><div class="jb-split"><ul class="jb-list">${list.map(card).join('')}</ul><div class="jb-pane" aria-live="polite">${jobDetail(list[0])}</div></div><div class="jb-empty" hidden><b>No jobs match these filters.</b><p>Try a different word or clear the filters.</p></div></section>`;
}

const applyForm = j => `<aside class="jb-apply" id="apply" data-closes="${closes(j)}"><h2>Apply for this job</h2><p>Free to apply. Our recruiters will contact you.</p><form data-apply data-title="${esc(j.title)}" data-vacancy="${esc(`${j.title}, ${place(j)} (${j.id})`)}"><label>Full name<input name="name" required autocomplete="name" maxlength="120"></label><label>Phone / WhatsApp, with country code<input name="phone" type="tel" required autocomplete="tel" placeholder="+971…" maxlength="22"></label><label><span>Email <small>optional</small></span><input name="email" type="email" autocomplete="email" maxlength="160"></label><div class="jb-2"><label>Country you live in<input name="country" required autocomplete="country-name" maxlength="80"></label><label>Nationality<input name="nationality" required maxlength="80"></label></div><label>Years of experience<input name="experience" type="number" min="0" max="60" required></label><label><span>Why are you a good fit? <small>optional</small></span><textarea name="message" rows="3" maxlength="3000"></textarea></label><input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="jb-hp"><label class="jb-ck"><input type="checkbox" name="consent" required><span>HireStaff GCC may store these details and share them with the employer for this job. <a href="/privacy-policy">Privacy</a></span></label><p class="jb-err" role="alert"></p><button class="btn gold" type="submit">Send application ➜</button></form><p class="jb-more">Want to add your CV, photos and a video? <a href="/register/?job=${encodeURIComponent(j.title)}">Create a full profile</a></p></aside>`;

export function jobMain(j) {
  const similar = jobs.filter(x => x !== j && (x.category === j.category || x.country === j.country)).slice(0, 3);
  return `<main id="main" class="subpage expanded-page jb-page"><div class="wrap"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true"> / </span><a href="/jobs">Jobs</a><span aria-hidden="true"> / </span><span aria-current="page">${esc(j.title)}</span></nav><div class="jb-one"><div class="jb-white">${jobDetail(j, 'h1')}</div>${applyForm(j)}</div>${similar.length ? `<section class="jb jb-similar"><h2>Similar jobs</h2><ul class="jb-list">${similar.map(card).join('')}</ul></section>` : ''}<p><a href="/jobs">← All jobs</a></p></div><a class="btn gold jb-sticky" href="#apply">Apply now ➜</a></main>`;
}
