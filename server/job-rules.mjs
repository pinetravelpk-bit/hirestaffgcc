// Fields of a job in the admin, and the checks that keep it valid for Google job listings.
// https://developers.google.com/search/docs/appearance/structured-data/job-posting
const COUNTRIES = ['UAE', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain'];
const h = t => ['', t, 'head'];
// [key, label, type, options, hint]
export const JOB_FIELDS = [
  ['open', 'Show on the website', 'select', ['yes', 'no'], 'Choose "no" to keep it as a draft or to close the job.'],
  h('The job'),
  ['title', 'Job title *', 'text', { req: 1 }, 'Only the title, for example "Private Driver". No salary, city or "urgent".'],
  ['category', 'Category', 'select', ['', 'Domestic & Household', 'Healthcare & Care', 'Hospitality & Retail', 'Corporate & Office', 'Manpower & Contract', 'Drivers & Transport', 'Construction & Trades', 'Security', 'Other']],
  ['type', 'Job type *', 'select', ['', 'Full-time', 'Part-time', 'Contract', 'Temporary', 'Internship', 'Paid by the day']],
  ['vacancies', 'Number of open positions', 'number'],
  ['posted', 'Date posted', 'date', null, 'Filled in with today if empty.'],
  ['closing', 'Last date to apply *', 'date', null, 'The job closes by itself after this day.'],
  h('Employer'),
  ['company', 'Company name', 'text', null, 'Leave empty if the employer wants to stay confidential.'],
  ['company_url', 'Company website', 'url', null, 'https://…'],
  ['logo', 'Company logo', 'image'],
  h('Location'),
  ['country', 'Country *', 'select', ['', ...COUNTRIES]],
  ['city', 'City *'],
  ['region', 'Region or emirate'], ['street', 'Area and street'], ['postal', 'Postal code'],
  ['workplace', 'Workplace', 'select', ['On site', 'Remote'], 'Remote means 100% work from home.'],
  ['remote_from', 'Remote only: countries people may work from', 'text', null, 'Separate with commas.'],
  h('Salary'),
  ['currency', 'Currency', 'select', ['', 'AED', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD', 'USD']],
  ['period', 'Paid per', 'select', ['month', 'hour', 'day', 'week', 'year']],
  ['salary_min', 'Salary from', 'number', null, 'The real salary from the employer, not a guess.'], ['salary_max', 'Salary to', 'number'],
  h('Full description'),
  ['description', 'About the job *', 'long', null, 'At least two or three full sentences.'],
  ['duties', 'Responsibilities *', 'long', null, 'One per line.'],
  ['requirements', 'Requirements *', 'long', null, 'One per line: skills, licences, documents.'],
  ['benefits', 'Benefits', 'long', null, 'One per line: accommodation, food, transport, tickets, insurance.'],
  h('Conditions'),
  ['hours', 'Working hours and days off'], ['contract', 'Contract length'],
  ['experience', 'Minimum experience in years', 'number', null, 'Type 0 if no experience is needed.'],
  ['education', 'Education', 'select', ['', 'No requirement', 'High school', 'Professional certificate', 'Diploma', "Bachelor's degree", 'Postgraduate degree']],
  ['languages', 'Languages'], ['visa', 'Visa', 'select', ['', 'Employer provides the visa', 'Applicant needs a valid visa']],
  ['id', '', 'hidden'], ['slug', '', 'hidden'], ['updated', '', 'hidden'],
];

// An example of a complete job. It starts as a draft and must be replaced with a real vacancy.
const day = n => new Date(Date.now() + n * 864e5 + 4 * 3600e3).toISOString().slice(0, 10);
export const jobExample = () => ({
  open: 'no', title: 'Private Driver', category: 'Drivers & Transport', type: 'Full-time', vacancies: '2', posted: '', closing: day(45), company: '', company_url: '', logo: '', country: 'UAE', city: 'Dubai', region: 'Dubai', street: 'Jumeirah', postal: '', workplace: 'On site', remote_from: '', currency: 'AED', period: 'month', salary_min: '2500', salary_max: '3000',
  description: 'A family in Jumeirah is looking for a reliable private driver for daily school runs, office trips and errands.\nYou will drive a family car and report to the household manager. The position is available immediately.',
  duties: 'Drive family members safely and on time\nPlan routes and follow UAE traffic rules\nKeep the car clean and arrange regular servicing\nHelp with shopping and other errands',
  requirements: 'Valid UAE light vehicle driving licence\nGood knowledge of Dubai roads\nClean driving record\nBasic spoken English',
  benefits: 'Furnished accommodation\nMedical insurance\nReturn air ticket every two years\n30 days of paid annual leave',
  hours: '8 hours a day, 6 days a week, Friday off', contract: '2 years, renewable', experience: '2', education: 'High school', languages: 'English, Arabic is a plus', visa: 'Employer provides the visa',
});

const today = () => day(0);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const number = s => /^\d{1,9}(\.\d{1,3})?$/.test(s);
export const isOpen = j => j.open !== 'no' && !(j.closing && j.closing < today());

// Returns a sentence that says what to fix, or ''.
export function checkJob(j) {
  if (!j.title) return 'the job title is empty.';
  for (const [k, l] of [['vacancies', 'Number of open positions'], ['salary_min', 'Salary from'], ['salary_max', 'Salary to'], ['experience', 'Minimum experience']]) if (j[k] && !number(j[k])) return `"${l}" must be a number.`;
  for (const [k, l] of [['posted', 'Date posted'], ['closing', 'Last date to apply']]) if (j[k] && !isDate(j[k])) return `"${l}" is not a valid date.`;
  if (j.company_url && !/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/.test(j.company_url)) return 'the company website must start with https://';
  if (Number(j.salary_min) && Number(j.salary_max) && Number(j.salary_min) > Number(j.salary_max)) return '"Salary from" is higher than "Salary to".';
  if ((Number(j.salary_min) || Number(j.salary_max)) && !j.currency) return 'choose the currency of the salary.';
  if (j.open === 'no') return '';
  if (/[!*|@#]|\d{4,}/.test(j.title) || (j.title.length > 6 && /[A-Z]/.test(j.title) && j.title === j.title.toUpperCase())) return 'write only the job title in normal letters, without symbols, salary or phone number. Google rejects other titles.';
  for (const [k, l] of [['type', 'the job type'], ['country', 'the country'], ['city', 'the city'], ['closing', 'the last date to apply'], ['duties', 'the responsibilities'], ['requirements', 'the requirements']]) if (!j[k] && !(k === 'city' && j.workplace === 'Remote')) return `fill in ${l}, or set "Show on the website" to "no" to save it as a draft.`;
  if ((j.description || '').length < 80) return 'write two or three full sentences in "About the job". Google does not accept incomplete descriptions.';
  if (j.posted > today()) return 'the date posted is in the future.';
  return '';
}

const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Gives every job a permanent ID and address, and records when its content last changed.
export function finishJobs(items, old, nextId) {
  const before = new Map(old.map(j => [j.id, j])); const seen = new Set();
  return items.map(j => {
    const o = !seen.has(j.id) && before.get(j.id);
    if (o) Object.assign(j, { slug: o.slug || '', updated: o.updated || '' }); else Object.assign(j, { id: 'HSG-' + nextId(), slug: '', updated: '' });
    seen.add(j.id);
    if (j.open !== 'no') { j.posted ||= today(); j.slug ||= slugify(`${j.title} ${j.city} ${j.id}`); }
    if (!o || JSON.stringify(o) !== JSON.stringify(j)) j.updated = today();
    return j;
  });
}
