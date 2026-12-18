# HireStaff GCC V4 — Animated GCC Hero

This revision is based on the complete V3 theme. The original hero artwork and all 2,376 existing routes remain in the project. Only the homepage hero map and the offline/preview playback pipeline were updated.

## New hero
- Original staff portraits, skyline, hero copy and calls to action remain in place.
- The supplied 720 × 1280 video is adapted into a 1440 × 640 H.264 video with a proportional central subject and softly extended sides. The underlying golden map is visually covered by the video.
- GCC scenes are retained; the ending Egyptian scene and audio are excluded.
- Muted playback, loop, inline mobile playback, poster fallback, a play/pause control, and reduced-motion preference handling.
- Video and poster stored locally: `public/assets/gcc-map-motion.mp4` and `public/assets/gcc-map-poster.webp`.

## Run
- `npm run preview:site` for a dependency-free local site preview.
- `npm install` and `npm run dev` for Next.js development.
- `npm run build` for Next.js static production export.
- `npm run export:pages` for the offline edition.
- The existing prelaunch noindex settings and approval gate remain unchanged.

## Verification
Catalog checks, route counts, markup, local assets, MP4 stream properties, and offline export were verified. Full visual browser playback and the Next.js production build could not be verified in this execution environment (browser binary and Next.js dependencies are unavailable). Check desktop and mobile rendering and playback before deployment.
