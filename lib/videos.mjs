// Explainer videos on service pages. The files are served from /videos/ on the server, outside this repository.
import data from './videos-data.mjs';
import { site } from './approval.mjs';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const file = (v, ext) => `/videos/${v.slug}.${ext}`;
const pageUrl = v => `${site.url}${v.url === '/' ? '' : v.url}/`;
const headline = v => v.title.split(' | ').slice(0, v.url === '/' ? 2 : 1).join(': ');

export const videoFor = url => data[url];

// City and country pages of a service show the video of that service. The video's own page stays the service page,
// so these pages carry no VideoObject, no sitemap entry and no transcript.
const bySlug = Object.fromEntries(Object.values(data).filter(v => v.url.startsWith('/services/')).map(v => [v.slug, v]));
export const sharedVideoFor = p => p.kind === 'local-service' ? bySlug[p.url.split('/').pop()] : undefined;

export function videoSection(p) {
  const own = videoFor(p.url), v = own || sharedVideoFor(p);
  if (!v) return '';
  return `<section class="cl-video cl-reveal" aria-label="Explainer video"><div class="cl-video-grid"><video id="explainer" controls playsinline preload="none" width="1280" height="720" poster="${file(v, 'jpg')}"><source src="${file(v, 'mp4')}" type="video/mp4"><track kind="captions" srclang="en" label="English" src="${file(v, 'vtt')}"></video><div class="cl-video-side"><p class="cl-video-tag">Video guide · ${clock(v.dur)} minutes</p><h2>${esc(headline(v))}</h2><ol>${v.chapters.map(([t, h]) => `<li><button type="button" data-video-at="${t}"><b>${clock(t)}</b><span>${esc(h)}</span></button></li>`).join('')}</ol></div></div>${own ? `<details><summary>Read the video text</summary>${v.text.map(([h, t]) => `<p><strong>${esc(h)}</strong> ${esc(t)}</p>`).join('')}</details>` : `<p class="cl-video-more"><a href="${v.url}/">Read the full ${esc(v.name.toLowerCase().replace(/\b(hr|it|hvac)\b/g, w => w.toUpperCase()))} guide for all Gulf countries</a></p>`}</section>`;
}

export function videoSchema(p) {
  const v = videoFor(p.url);
  if (!v) return [];
  const url = pageUrl(v);
  return [{
    '@type': 'VideoObject', '@id': url + '#video', name: v.title, description: `This video explains ${v.short}.`,
    thumbnailUrl: [site.url + file(v, 'jpg')], uploadDate: v.date, duration: `PT${Math.floor(v.dur / 60)}M${v.dur % 60}S`,
    contentUrl: site.url + file(v, 'mp4'), inLanguage: 'en', isFamilyFriendly: true, publisher: { '@id': site.url + '/#organization' },
    transcript: v.text.map(x => x[1]).join(' '),
    hasPart: v.chapters.map(([t, h], i) => ({ '@type': 'Clip', name: h, startOffset: t, endOffset: v.chapters[i + 1]?.[0] ?? v.dur, url: `${url}?t=${t}` })),
  }];
}

export function videoSitemap(p) {
  const v = videoFor(p.url);
  return v ? { videos: [{ title: esc(v.title), thumbnail_loc: site.url + file(v, 'jpg'), description: esc(`This video explains ${v.short}.`), content_loc: site.url + file(v, 'mp4'), duration: v.dur, publication_date: v.date }] } : {};
}
