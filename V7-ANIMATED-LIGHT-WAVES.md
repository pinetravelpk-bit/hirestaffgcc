# V7 — continuously flowing hero light waves

Based on the exact supplied V6 preview (the source file matched byte-for-byte). Only the cyan orbit/light trails in the homepage hero were animated. The existing artwork/copy, seven native 3D country slides, routes and SEO settings remain.

Four smooth SVG paths align with the original cyan rings. Each features a soft moving glow, bright tail and luminous white-cyan core. CSS animates the dash position linearly and indefinitely at independently staggered speeds, providing continuous light flow during country changes, hovering and slider pause. The SVG is transparent, non-interactive, beneath the country art, and scales with the original hero art on desktop/mobile. Reduced-motion users receive a still subtle highlight. No video is used.

## Check
- npm run test:orbit checks four paths, normalized paths, continuous animation, layer order, identical CSS, independent slider script, reduced motion, and no video.
- npm run test:hero checks the original country slider; npm run test:catalog checks all 2,376 routes.
- Two SVG still renders with different dash offsets were visually inspected against the source hero artwork. Actual browser playback and production Next.js build remain unverified in this executor.

Open the self-contained preview HTML in Chrome/Edge, or extract the offline ZIP and open index.html. Next.js source can be run with npm install and npm run dev.
