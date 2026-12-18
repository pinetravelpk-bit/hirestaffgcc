// /register/ — detailed candidate profile (CV) form. Submits to the profiles service at /api/profile.
import { pages } from './catalog.mjs';
import { siteHeader, expandFooter } from './expanded.mjs';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GCC = ['UAE', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain'];
const CATEGORIES = ['Domestic & Household Staffing', 'Healthcare & Care Staffing', 'Hospitality & Retail Staffing', 'Corporate Recruitment', 'Manpower & Contract Staffing', 'Drivers & Transport', 'Construction & Skilled Trades', 'Security', 'Other'];
const COUNTRIES = ['Pakistan', 'India', 'Bangladesh', 'Nepal', 'Sri Lanka', 'Philippines', 'Indonesia', 'Myanmar', 'Vietnam', 'Kenya', 'Uganda', 'Ethiopia', 'Ghana', 'Nigeria', 'Egypt', 'Sudan', 'Morocco', 'Jordan', 'Lebanon', ...GCC];
const EDUCATION = ['No formal education', 'Primary', 'Middle', 'Matric / O-Level / Secondary', 'Intermediate / A-Level / Higher Secondary', 'Diploma / Vocational', "Bachelor's degree", "Master's degree", 'Doctorate', 'Other'];
const LEVELS = ['None', 'Basic', 'Good', 'Fluent'];

const opt = (list, ph = 'Select') => `<option value="">${ph}</option>${list.map(o => `<option>${esc(o)}</option>`).join('')}`;
const field = (name, label, input, { req, hint, wide } = {}) => `<label class="rg-f${wide ? ' wide' : ''}"><span>${esc(label)}${req ? ' <i>*</i>' : ''}</span>${input}${hint ? `<small>${esc(hint)}</small>` : ''}</label>`;
const text = (name, label, o = {}) => field(name, label, `<input name="${name}" ${o.type ? `type="${o.type}"` : ''} ${o.req ? 'required' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.attrs || ''}>`, o);
const sel = (name, label, list, o = {}) => field(name, label, `<select name="${name}" ${o.req ? 'required' : ''}>${opt(list)}</select>`, o);
const area = (name, label, o = {}) => field(name, label, `<textarea name="${name}" rows="${o.rows || 3}" ${o.req ? 'required' : ''} ${o.attrs || ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}></textarea>`, { ...o, wide: true });
const radios = (name, label, list, o = {}) => `<fieldset class="rg-f wide rg-choice"><legend>${esc(label)}${o.req ? ' <i>*</i>' : ''}</legend>${list.map((v, i) => `<label><input type="radio" name="${name}" value="${esc(v)}" ${o.req && i === 0 ? 'required' : ''}><span>${esc(v)}</span></label>`).join('')}</fieldset>`;
const checks = (name, label, list, o = {}) => `<fieldset class="rg-f wide rg-choice" ${o.req ? 'data-required-group' : ''}><legend>${esc(label)}${o.req ? ' <i>*</i>' : ''}</legend>${list.map(v => `<label><input type="checkbox" name="${name}" value="${esc(v)}"><span>${esc(v)}</span></label>`).join('')}</fieldset>`;

const STEPS = ['Personal', 'Job & GCC', 'Experience', 'Education & skills', 'Photos & video', 'Review'];

export function registerPage(header, footer, dialog) {
  const roles = [...new Set(pages.filter(p => p.kind === 'service' && p.priority === 'P1').map(p => p.name.replace(/s$/, '')))];
  const today = new Date().toISOString().slice(0, 10);
  const steps = [
    `<h2>Personal details</h2><p class="rg-lead">Tell employers who you are. Fields marked <i>*</i> are required.</p><div class="rg-grid">
      ${text('full_name', 'Full name (as in passport)', { req: true, attrs: 'autocomplete="name" maxlength="120"' })}
      ${text('father_name', "Father's / guardian's name", { attrs: 'maxlength="120"' })}
      ${text('dob', 'Date of birth', { req: true, type: 'date', attrs: `max="${today}"`, hint: 'You must be 18 or older' })}
      ${sel('gender', 'Gender', ['Male', 'Female'], { req: true })}
      ${sel('marital_status', 'Marital status', ['Single', 'Married', 'Divorced', 'Widowed'])}
      ${text('children', 'Number of children', { type: 'number', attrs: 'min="0" max="20"' })}
      ${text('nationality', 'Nationality', { req: true, attrs: 'list="rg-countries" maxlength="80"' })}
      ${text('country', 'Country you live in now', { req: true, attrs: 'list="rg-countries" maxlength="80"' })}
      ${text('city', 'City', { req: true, attrs: 'maxlength="80" autocomplete="address-level2"' })}
      ${text('phone', 'Phone number', { req: true, type: 'tel', ph: '+92 300 1234567', attrs: 'autocomplete="tel" maxlength="22"' })}
      ${text('whatsapp', 'WhatsApp number (if different)', { type: 'tel', attrs: 'maxlength="22"' })}
      ${text('email', 'Email', { type: 'email', attrs: 'autocomplete="email" maxlength="120"' })}
      ${text('height_cm', 'Height (cm)', { type: 'number', attrs: 'min="100" max="230"' })}
      ${text('weight_kg', 'Weight (kg)', { type: 'number', attrs: 'min="30" max="200"' })}
      ${area('address', 'Address', { attrs: 'maxlength="400"', rows: 2 })}
      ${area('about', 'About you', { ph: 'A short introduction: your personality, strengths and what makes you a good worker.', attrs: 'maxlength="1500"' })}
      ${sel('passport_status', 'Do you have a passport?', ['Yes, valid passport', 'Applied / in process', 'No passport yet'], { req: true })}
      ${text('passport_expiry', 'Passport expiry date', { type: 'date', hint: 'If you have a passport' })}
    </div>`,
    `<h2>Job you want and why the GCC</h2><div class="rg-grid">
      ${sel('job_category', 'Job category', CATEGORIES, { req: true })}
      ${text('job_title', 'Job you want', { req: true, ph: 'e.g. Housemaid, Driver, Nurse, Chef', attrs: 'list="rg-roles" maxlength="100"' })}
      ${text('other_jobs', 'Other jobs you can do', { ph: 'e.g. Cook, Babysitter', attrs: 'maxlength="200"' })}
      ${sel('live_in', 'Live-in or live-out?', ['Live-in', 'Live-out', 'Either'])}
      ${checks('preferred_countries', 'Which GCC countries do you want to work in?', [...GCC, 'Any GCC country'], { req: true })}
      ${text('expected_salary', 'Expected monthly salary', { type: 'number', attrs: 'min="0"' })}
      ${sel('salary_currency', 'Currency', ['AED', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD', 'USD', 'PKR', 'INR'])}
      ${text('available_from', 'Available to start from', { type: 'date', attrs: `min="${today}"` })}
      ${area('why_gcc', 'Why do you want to work in the GCC?', { req: true, rows: 4, attrs: 'maxlength="2000" minlength="20"', ph: 'Tell us in your own words: your goals, your family, what you hope to achieve.' })}
    </div>`,
    `<h2>Experience and GCC history</h2><div class="rg-grid">
      ${text('total_experience', 'Total work experience (years)', { req: true, type: 'number', attrs: 'min="0" max="50" step="0.5"' })}
      ${text('gcc_experience', 'Experience in GCC countries (years)', { type: 'number', attrs: 'min="0" max="50" step="0.5"' })}
      ${radios('visited_gcc', 'Have you ever visited or worked in a GCC country?', ['Yes', 'No'], { req: true })}
      <div class="rg-when wide" data-when="visited_gcc=Yes">
        ${checks('visited_countries', 'Which countries?', GCC)}
        ${checks('visit_purpose', 'Purpose of the visit', ['Work', 'Visit / tourism', 'Umrah / Hajj', 'Family visit', 'Business'])}
        ${area('visit_details', 'Visit details', { ph: 'Which years, how long you stayed, employer name if you worked there', attrs: 'maxlength="1500"' })}
      </div>
    </div>
    <h3 class="rg-sub">Work history <small>Most recent first, up to 8 jobs</small></h3>
    <div class="rg-repeat" data-repeat="work_history" data-max="8">
      <template><div class="rg-item"><div class="rg-grid">
        ${text('wh_employer', 'Employer / family name', { attrs: 'maxlength="120" data-k="employer"' })}
        ${text('wh_position', 'Position', { attrs: 'maxlength="100" data-k="position"' })}
        ${text('wh_country', 'Country', { attrs: 'list="rg-countries" maxlength="80" data-k="country"' })}
        ${text('wh_from', 'From', { type: 'month', attrs: 'data-k="from"' })}
        ${text('wh_to', 'To', { type: 'month', attrs: 'data-k="to"', hint: 'Leave empty if current job' })}
        ${area('wh_duties', 'Main duties', { rows: 2, attrs: 'maxlength="600" data-k="duties"' })}
      </div><button type="button" class="rg-remove">Remove this job</button></div></template>
      <div class="rg-items"></div><button type="button" class="btn outline rg-add">+ Add a job</button>
    </div>`,
    `<h2>Education, languages and skills</h2><div class="rg-grid">
      ${sel('education', 'Highest education', EDUCATION, { req: true })}
      ${text('institute', 'School / college / institute', { attrs: 'maxlength="150"' })}
      ${text('passing_year', 'Year completed', { type: 'number', attrs: 'min="1960" max="2030"' })}
      ${area('certifications', 'Certificates and training', { ph: 'e.g. First aid, caregiver course, nursing licence, culinary diploma, HSE', attrs: 'maxlength="1500"' })}
      ${area('skills', 'Your skills', { req: true, ph: 'e.g. cooking Arabic and Pakistani food, ironing, child care, elderly care, AC repair, forklift', attrs: 'maxlength="1500"' })}
      ${sel('driving_licence', 'Driving licence', ['None', 'Home country licence', 'GCC licence', 'International driving permit'])}
      ${text('licence_details', 'Licence type and country', { ph: 'e.g. LTV Pakistan, UAE light vehicle', attrs: 'maxlength="120"' })}
      ${sel('computer_skills', 'Computer skills', ['None', 'Basic', 'Good (MS Office, email)', 'Advanced'])}
    </div>
    <h3 class="rg-sub">Languages</h3>
    <div class="rg-langs" data-levels='${JSON.stringify(LEVELS)}'>
      <div class="rg-lang-head"><span>Language</span><span>Speak</span><span>Read</span><span>Write</span><span></span></div>
      <div class="rg-lang-rows"></div><button type="button" class="btn outline rg-add-lang">+ Add language</button>
    </div>`,
    `<h2>Photos, intro video and social media</h2>
    <div class="rg-upload" data-upload="photos">
      <h3 class="rg-sub">Your photos <i>*</i> <small>3 to 5 clear photos: one passport-style face photo and full-length photos. JPG, PNG or WebP.</small></h3>
      <div class="rg-drop"><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="rg-photos"><label for="rg-photos"><b>Choose photos</b><span>or drag them here</span></label></div>
      <div class="rg-thumbs"></div><p class="rg-count"></p>
    </div>
    <div class="rg-upload" data-upload="video">
      <h3 class="rg-sub">Intro video <small>Optional, up to 200 MB. Say your name, age, country, experience and the job you want (30–90 seconds). MP4, MOV or WebM.</small></h3>
      <div class="rg-drop"><input type="file" accept="video/mp4,video/quicktime,video/webm" id="rg-video"><label for="rg-video"><b>Choose video</b><span>or record one on your phone</span></label></div>
      <div class="rg-video-preview"></div>
    </div>
    <div class="rg-upload" data-upload="cv">
      <h3 class="rg-sub">Your CV file <small>Optional. PDF or Word, up to 10 MB.</small></h3>
      <div class="rg-drop small"><input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" id="rg-cv"><label for="rg-cv"><b>Choose CV</b></label></div>
      <p class="rg-cv-name"></p>
    </div>
    <h3 class="rg-sub">Social media <small>Optional. Paste your profile links.</small></h3><div class="rg-grid">
      ${text('facebook', 'Facebook', { ph: 'facebook.com/yourname', attrs: 'maxlength="200"' })}
      ${text('instagram', 'Instagram', { ph: 'instagram.com/yourname', attrs: 'maxlength="200"' })}
      ${text('linkedin', 'LinkedIn', { ph: 'linkedin.com/in/yourname', attrs: 'maxlength="200"' })}
      ${text('tiktok', 'TikTok', { ph: 'tiktok.com/@yourname', attrs: 'maxlength="200"' })}
      ${text('youtube', 'YouTube', { attrs: 'maxlength="200"' })}
      ${text('other_social', 'Other link', { attrs: 'maxlength="200"' })}
    </div>
    <h3 class="rg-sub">Reference <small>Optional. Someone who can confirm your work.</small></h3><div class="rg-grid">
      ${text('reference_name', 'Reference name and relation', { attrs: 'maxlength="120"' })}
      ${text('reference_phone', 'Reference phone', { type: 'tel', attrs: 'maxlength="22"' })}
      ${sel('heard_from', 'How did you hear about us?', ['Google', 'Facebook', 'Instagram', 'TikTok', 'YouTube', 'WhatsApp', 'Friend or family', 'Agency', 'Other'])}
    </div>`,
    `<h2>Review and submit</h2><p class="rg-lead">Check your details. Use <b>Back</b> to change anything.</p><div class="rg-review"></div>
    <label class="rg-consent"><input type="checkbox" name="consent" value="yes" required><span>I agree that HireStaff GCC may store my profile, photos and video and share them with employers and licensed recruitment partners for job matching. I can ask for my profile to be deleted at any time.</span></label>
    <label class="rg-consent"><input type="checkbox" name="declaration" value="yes" required><span>I confirm the information I have given is true and complete.</span></label>
    <p class="rg-note">HireStaff GCC never charges job seekers a recruitment fee.</p>`,
  ];
  const nav = `<ol class="rg-steps">${STEPS.map((s, i) => `<li data-step="${i}"><b>${i + 1}</b><span>${s}</span></li>`).join('')}</ol>`;
  const form = `<form class="rg-form" id="rg-form" novalidate data-endpoint="/api/profile">
    <input type="text" name="website" class="rg-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
    ${steps.map((s, i) => `<section class="rg-step" data-step="${i}" ${i ? 'hidden' : ''}>${s}</section>`).join('')}
    <div class="rg-errors" role="alert" hidden></div>
    <div class="rg-progress" hidden><div><span></span></div><p>Uploading… <b>0%</b></p></div>
    <div class="rg-actions"><button type="button" class="btn outline rg-back" hidden>← Back</button><span class="rg-saved"></span><button type="button" class="btn gold rg-next">Next ➜</button><button type="submit" class="btn gold rg-submit" hidden>Submit my profile ➜</button></div>
  </form>
  <div class="rg-done" hidden><div class="rg-done-icon">✓</div><h2>Your profile has been submitted</h2><p>Your reference number is <b class="rg-ref"></b>. Please save it. Our recruiters will contact you on your phone or WhatsApp when a suitable job is available.</p><p><a class="btn gold" href="/jobs">Browse GCC jobs ➜</a></p></div>`;
  const datalists = `<datalist id="rg-countries">${COUNTRIES.map(c => `<option value="${esc(c)}">`).join('')}</datalist><datalist id="rg-roles">${roles.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;
  const aside = `<aside class="rg-aside"><div class="rg-card"><h3>Why register?</h3><ul><li>Recruiters across the UAE, Saudi Arabia, Qatar, Kuwait, Oman and Bahrain can find your profile</li><li>Your photos and intro video help employers choose you faster</li><li>No recruitment fees for job seekers</li><li>Your details are kept private and shared only for job matching</li></ul></div><div class="rg-card"><h3>Tips for a strong profile</h3><ul><li>Use a clear, recent face photo with a plain background</li><li>Add every job you have done, with real dates</li><li>Record a short video in good light and a quiet place</li><li>Your progress is saved on this device, so you can come back later</li></ul></div></aside>`;
  const main = `<main id="main" class="subpage expanded-page rg-page"><section class="sub-hero rg-hero"><div class="wrap"><nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/jobs">Job Seekers</a> / <span>Register your profile</span></nav><h1>Register your profile to work in the GCC</h1><p>Create a complete CV-style profile with photos and an intro video, so employers in the UAE, Saudi Arabia, Qatar, Kuwait, Oman and Bahrain can find you. It takes about 10 minutes and it is free.</p></div><img src="/assets/jobseeker.webp" alt=""></section><div class="wrap sub-content"><div class="rg-layout"><div class="rg-main">${nav}${form}</div>${aside}</div></div>${datalists}</main>`;
  return expandFooter(`${siteHeader(header)}${main}${footer()}${dialog()}`);
}
