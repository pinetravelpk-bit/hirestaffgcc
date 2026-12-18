# HireStaff GCC V6 — native 3D country slides (no video embedding)

This is the complete existing Next.js theme with a replacement hero-map carousel only. The original hero copy, CTA buttons, staff/skyline composition, mapless water and cyan orbit remain. All 2,376 routes remain in the previous catalog, including the pre-launch SEO noindex gate.

## Visuals and movement
Seven individual transparent 3D-illustrated WebP artworks were selected from the user-supplied video: United Arab Emirates, Dubai, Saudi Arabia, Qatar, Oman, Kuwait and Bahrain. Dubai is a city within UAE, not a seventh GCC sovereign country. Egypt is not a GCC country and is excluded. These are intentionally isolated rendered stills, rather than a video or a sequential-frame playback system. Small edge/crop imperfections inherited from the source and masks may remain.

CSS 3D perspective, camera-glide transforms, depth, shadows, yaw transitions and desktop pointer parallax animate each scene; an accessible native JavaScript carousel manages the automatic 4-second progression and wraparound, arrows, position dots, play/pause, swipe, keyboard controls, visibility behavior and reduced-motion preference. The art is not a free-rotating 3D mesh, so unseen sides of terrain are not synthesized. See `lib/hero-slider.mjs`, `public/expanded.js`, and the V6 style block in both theme CSS files.

The seven images total under 400 KiB. There are no MP4, WebM, video, source, canvas decoder, external video players or media streams in this release's hero. No new third-party dependencies.

## Run and verify
- Open the supplied self-contained preview HTML in a modern browser; its image assets are embedded, not video.
- Extract the full offline ZIP and open index.html for individual HTML pages.
- Next.js: npm install, npm run dev, npm run build.
- Dependency-free local site preview: npm run preview:site.
- npm run test:hero runs structural asset/controller tests; npm run test:catalog validates the route catalog.

All 2,376 HTML routes, WebP alpha channels, no-video structure, and native slider controller behavior were verified programmatically. Browser rendering and the production Next.js build were not verified because a Chromium executable and installed Next.js dependency are not available in this executor. Preview and deploy should be checked in actual browsers before launch.
