export const vectorNames=new Set(['logo','ai-art','faq-art',...Array.from({length:6},(_,i)=>`benefit-${i}`),...Array.from({length:6},(_,i)=>`country-${i}`),...Array.from({length:6},(_,i)=>`industry-${i}`),...Array.from({length:3},(_,i)=>`review-${i}`)]);
export const assetPath=name=>name.startsWith('/')?name:`/assets/${name}.${vectorNames.has(name)||name.startsWith('icon-')?'svg':'webp'}`;
const iconMap={'⌂':'home','♧':'headset','◉':'chat','♨':'chef','✦':'clean','♡':'heart','▣':'case','♟':'people','📍':'pin','⚡':'bolt','▦':'calendar','▤':'clipboard','⟳':'cycle','🛡':'shield','◎':'globe','⌕':'search','☏':'headset'};
export const visualIcon=(value,key)=>`<span class="vector-icon" aria-hidden="true"><img alt="" src="${assetPath('icon-'+(key||iconMap[value]||'people'))}"></span>`;
