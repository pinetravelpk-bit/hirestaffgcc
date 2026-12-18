// Profile fields accepted by POST /api/profile, grouped as the admin CV shows them.
// type: text (short), long (textarea), date, multi (several values), json (array), url
export const SECTIONS = [
  ['Personal details', [
    ['full_name', 'Full name', { req: true }],
    ['father_name', "Father's / guardian's name"],
    ['dob', 'Date of birth', { req: true, type: 'date' }],
    ['gender', 'Gender', { req: true }],
    ['marital_status', 'Marital status'],
    ['children', 'Number of children'],
    ['nationality', 'Nationality', { req: true }],
    ['country', 'Current country', { req: true }],
    ['city', 'Current city', { req: true }],
    ['address', 'Address', { type: 'long' }],
    ['phone', 'Phone', { req: true }],
    ['whatsapp', 'WhatsApp'],
    ['email', 'Email'],
    ['height_cm', 'Height (cm)'],
    ['weight_kg', 'Weight (kg)'],
    ['about', 'About me', { type: 'long' }],
  ]],
  ['Passport', [
    ['passport_status', 'Passport', { req: true }],
    ['passport_expiry', 'Passport expiry', { type: 'date' }],
  ]],
  ['Job preferences', [
    ['job_category', 'Job category', { req: true }],
    ['job_title', 'Job wanted', { req: true }],
    ['other_jobs', 'Other jobs I can do'],
    ['preferred_countries', 'Preferred GCC countries', { req: true, type: 'multi' }],
    ['expected_salary', 'Expected monthly salary'],
    ['salary_currency', 'Salary currency'],
    ['available_from', 'Available from', { type: 'date' }],
    ['live_in', 'Live-in / live-out'],
    ['why_gcc', 'Why I want to work in the GCC', { req: true, type: 'long' }],
  ]],
  ['Experience', [
    ['total_experience', 'Total experience (years)', { req: true }],
    ['gcc_experience', 'GCC experience (years)'],
    ['visited_gcc', 'Visited a GCC country before', { req: true }],
    ['visited_countries', 'GCC countries visited', { type: 'multi' }],
    ['visit_purpose', 'Purpose of visit', { type: 'multi' }],
    ['visit_details', 'Visit details', { type: 'long' }],
    ['work_history', 'Work history', { type: 'json' }],
  ]],
  ['Education and skills', [
    ['education', 'Highest education', { req: true }],
    ['institute', 'School / institute'],
    ['passing_year', 'Year completed'],
    ['certifications', 'Certificates and training', { type: 'long' }],
    ['languages', 'Languages', { type: 'json' }],
    ['skills', 'Skills', { req: true, type: 'long' }],
    ['driving_licence', 'Driving licence'],
    ['licence_details', 'Licence type / country'],
    ['computer_skills', 'Computer skills'],
  ]],
  ['Social media', [
    ['facebook', 'Facebook', { type: 'url' }],
    ['instagram', 'Instagram', { type: 'url' }],
    ['linkedin', 'LinkedIn', { type: 'url' }],
    ['tiktok', 'TikTok', { type: 'url' }],
    ['youtube', 'YouTube', { type: 'url' }],
    ['other_social', 'Other link', { type: 'url' }],
  ]],
  ['Reference', [
    ['reference_name', 'Reference name'],
    ['reference_phone', 'Reference phone'],
    ['heard_from', 'How I heard about HireStaff GCC'],
  ]],
];

export const FIELDS = new Map(SECTIONS.flatMap(([, fs]) => fs.map(([k, label, o = {}]) => [k, { label, ...o }])));

export const FILES = {
  photos: { min: 3, max: 5, maxBytes: 8 * 1024 * 1024, kinds: ['jpg', 'png', 'webp'] },
  video: { min: 0, max: 1, maxBytes: 200 * 1024 * 1024, kinds: ['mp4', 'mov', 'webm'] },
  cv: { min: 0, max: 1, maxBytes: 10 * 1024 * 1024, kinds: ['pdf', 'doc', 'docx'] },
};

// Detect the real file type from its first bytes (never trust the name or browser type).
export function sniff(b) {
  if (!b || b.length < 12) return null;
  const hex = b.subarray(0, 8).toString('hex');
  if (hex.startsWith('ffd8ff')) return 'jpg';
  if (hex === '89504e470d0a1a0a') return 'png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (b.subarray(4, 8).toString() === 'ftyp') return b.subarray(8, 10).toString() === 'qt' ? 'mov' : 'mp4';
  if (hex.startsWith('1a45dfa3')) return 'webm';
  if (b.subarray(0, 4).toString() === '%PDF') return 'pdf';
  if (hex === 'd0cf11e0a1b11ae1') return 'doc';
  if (hex.startsWith('504b0304')) return 'docx';
  return null;
}

export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
