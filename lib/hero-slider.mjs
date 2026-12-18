// The visual source is one transparent still from each scene in the supplied video.
// No frames are played back, and no video element or decoder is required.
export const gccHeroScenes=[
  {slug:'uae',name:'United Arab Emirates',width:586,height:496},
  {slug:'dubai',name:'Dubai',width:371,height:505},
  {slug:'saudi-arabia',name:'Saudi Arabia',width:672,height:479},
  {slug:'qatar',name:'Qatar',width:400,height:499},
  {slug:'oman',name:'Oman',width:423,height:505},
  {slug:'kuwait',name:'Kuwait',width:510,height:483},
  {slug:'bahrain',name:'Bahrain',width:404,height:497}
];
export function heroSlider(){
  const slides=gccHeroScenes.map((scene,i)=>`<div class="hero-map-slide" data-gcc-slide data-state="${i===0?'active':i===1?'next':i===gccHeroScenes.length-1?'previous':'away'}" data-name="${scene.name}" role="group" aria-roledescription="slide" aria-label="${i+1} of ${gccHeroScenes.length}: ${scene.name}" aria-hidden="${i!==0}"><div class="hero-map-shadow" aria-hidden="true"></div><div class="hero-map-camera"><img class="hero-country-art" src="/assets/hero-3d-${scene.slug}.webp" alt="Three-dimensional illustrated map and landmarks of ${scene.name}" width="${scene.width}" height="${scene.height}" ${i===0?'fetchpriority="high"':'fetchpriority="low"'} decoding="async" draggable="false"></div></div>`).join('');
  const dots=gccHeroScenes.map((scene,i)=>`<button type="button" class="hero-slide-dot" data-gcc-index="${i}" aria-label="Show ${scene.name}" title="${scene.name}" aria-current="${i===0?'true':'false'}"><span aria-hidden="true"></span></button>`).join('');
  return `<div class="hero-map-slider" role="region" aria-roledescription="carousel" aria-label="Animated GCC country maps" data-gcc-slider data-playing="false" tabindex="0"><div class="hero-map-track">${slides}</div><div class="hero-map-controls" hidden><button type="button" class="hero-slide-control" data-gcc-prev aria-label="Previous country" title="Previous country"><span aria-hidden="true">‹</span></button><div class="hero-slide-dots" role="group" aria-label="Choose country">${dots}</div><button type="button" class="hero-slide-control" data-gcc-next aria-label="Next country" title="Next country"><span aria-hidden="true">›</span></button><button type="button" class="hero-slide-control hero-slide-play" data-gcc-play aria-label="Play automatic slides" title="Play automatic slides"><span aria-hidden="true">▶</span></button></div><span class="hero-slide-status" role="status" aria-live="polite"></span></div>`;
}
