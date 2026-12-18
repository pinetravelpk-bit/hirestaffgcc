// Native SVG light paths traced over the cyan lines in the existing 1534×887
// hero artwork. These are independent of the country slideshow state.
const orbits=[
 {duration:'5.8s',delay:'-1.3s',strength:'main',points:[[452,528],[400,536],[360,545],[320,558],[280,577],[250,595],[230,611],[215,631],[211,649],[215,674],[230,689],[250,711],[280,727],[320,745],[360,752],[400,765],[440,782],[480,793],[520,805],[600,827],[700,848],[800,864],[900,883],[985,894]]},
 {duration:'6.8s',delay:'-3.1s',strength:'fine',points:[[450,516],[384,529],[324,548],[273,567],[230,587],[194,608],[171,632],[160,651],[170,675],[186,690],[207,705],[250,725],[298,750],[338,765],[384,780],[430,795],[520,820],[650,850],[760,867],[890,887]]},
 {duration:'5.4s',delay:'-2.6s',strength:'main',points:[[979,894],[1065,885],[1119,870],[1187,855],[1258,840],[1303,825],[1362,810],[1382,795],[1393,780],[1397,765],[1394,750],[1386,735],[1373,720],[1354,705],[1329,690],[1289,675],[1248,660],[1225,645],[1160,630],[1080,615],[1031,600],[970,592]]},
 {duration:'7.1s',delay:'-4.8s',strength:'fine',points:[[1410,899],[1454,867],[1478,830],[1488,795],[1482,780],[1471,765],[1456,750],[1431,735],[1418,720],[1391,705],[1357,690],[1321,675],[1282,660],[1246,645],[1176,630],[1124,615],[1056,603],[1000,596]]}
];
// Catmull–Rom traces converted to smooth cubic Béziers.
export function orbitPath(points){
 const f=n=>Number(n.toFixed(2));
 let d=`M${points[0][0]} ${points[0][1]}`;
 for(let i=0;i<points.length-1;i++){
  const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  const a=[f(p1[0]+(p2[0]-p0[0])/6),f(p1[1]+(p2[1]-p0[1])/6)];
  const b=[f(p2[0]-(p3[0]-p1[0])/6),f(p2[1]-(p3[1]-p1[1])/6)];
  d+=` C${a.join(' ')} ${b.join(' ')} ${p2.join(' ')}`;
 }
 return d;
}
export function heroOrbitLights(){
 return `<svg class="hero-orbit-lights" width="1534" height="887" viewBox="0 0 1534 887" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><filter id="gcc-orbit-halo" x="-30%" y="-50%" width="160%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5.5"/></filter><filter id="gcc-orbit-soft" x="-30%" y="-50%" width="160%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.55"/></filter></defs>${orbits.map(({duration,delay,strength,points})=>{const d=orbitPath(points);return `<g class="gcc-orbit-track gcc-orbit-${strength}" style="--orbit-duration:${duration};--orbit-delay:${delay}"><path class="gcc-orbit-trail gcc-orbit-halo" d="${d}" pathLength="1000" filter="url(#gcc-orbit-halo)"/><path class="gcc-orbit-trail gcc-orbit-tail" d="${d}" pathLength="1000" filter="url(#gcc-orbit-soft)"/><path class="gcc-orbit-trail gcc-orbit-core" d="${d}" pathLength="1000"/></g>`;}).join('')}</svg>`;
}
