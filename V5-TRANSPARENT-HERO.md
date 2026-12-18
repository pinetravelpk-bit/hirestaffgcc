# HireStaff GCC V5 — integrated transparent 3D map
Based on the complete V4/V3 Next.js theme. No page catalog or marketing copy was changed.

## What's changed
- The old golden peninsula was removed from the rebuilt hero-art backdrop using ImageGen. Its blue water and cyan light trails were reconstructed. In the website, the original upper photo is layered on top to keep the original staff faces and skyline.
- 248 frames from the original portrait video were tracked/rotoscoped to cut away the sky, clouds and surrounding sea. The resulting 3D land and landmarks retain the original animation; masks follow the moving subjects. Small coastal water detail remains as part of the illustrative landscape. Some edges and source-cropped geography are approximate.
- The composited map has genuine transparency, not a filled rectangle. The video container has no background, border or box shadow. The cutout casts an integrated subtle shadow over the existing hero waterfront.
- Seven scenes (six GCC countries plus Dubai) retained; Egypt ending and audio excluded.
- Transparent native WebM with alpha; packed H.264 color+matte asset for a transparent canvas on browser playback. Transparent WebP poster is the fallback. Muted loop/inline start, play/pause and reduced-motion preference.
- MP4 composited demo is a media preview of the changed hero artwork, not a browser screenshot.
- All 2,376 routes retained and original pre-launch indexing approval gate unchanged.

## Run/view
Open the standalone HTML preview, or extract the complete offline ZIP and open index.html.
Next.js source: npm install, npm run dev, npm run build. For dependency-free local preview: npm run preview:site.

## Verification
Catalog and local markup/asset tests, video duration/alpha decode, offline export and archive integrity are checked. Browser playback and actual production build remain unverified in this executor because Chromium executable and Next.js dependencies are unavailable.
