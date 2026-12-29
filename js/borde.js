// Vida al costado de la pista: árboles con volumen, matas de pasto, público animado y banderas.
import * as THREE from '../vendor/three.module.min.js';

/** Junta geometrías en una sola, con color por vértice calculado a partir de la posición. */
class Pieza {
  constructor() { this.p = []; this.n = []; this.c = []; this.x = []; }
  sumar(g, color, extra = 0) {
    g = g.index ? g.toNonIndexed() : g; if (!g.userData.suave) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); const j = i - i % 3, cx = (p.getX(j) + p.getX(j + 1) + p.getX(j + 2)) / 3, cy = (p.getY(j) + p.getY(j + 1) + p.getY(j + 2)) / 3; k.set(typeof color === 'function' ? color(cx, cy, p.getY(i)) : color); this.c.push(k.r, k.g, k.b); this.x.push(extra); }
    return this;
  }
  geo(nombre) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); if (nombre) g.setAttribute(nombre, new THREE.Float32BufferAttribute(this.x, 1)); return g; }
}
let s = 5; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
let SUAVE = false; // en calidad alta las copas van redondeadas y con textura de hojas
/** Follaje facetado: icosaedro con los vértices movidos, igual en los vértices repetidos para no abrir grietas. */
function copa(r, det, x, y, z, aplasta = .82, ruido = .24, suave = SUAVE) {
  const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, M = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / r * 50)},${Math.round(p.getY(i) / r * 50)},${Math.round(p.getZ(i) / r * 50)}`; if (!M.has(k)) M.set(k, 1 + (az() - .5) * ruido * 2); const f = M.get(k), v = p.getY(i) * f * aplasta; p.setXYZ(i, p.getX(i) * f + x, Math.max(v, -r * .5) + y, p.getZ(i) * f + z); }
  if (suave) { g.computeVertexNormals(); const n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { a.set(p.getX(i) - x, p.getY(i) - y + r * .15, p.getZ(i) - z).normalize().multiplyScalar(3).add(b.fromBufferAttribute(n, i)).normalize(); n.setXYZ(i, a.x, a.y, a.z); } g.userData.suave = true; }
  return g;
}
/** Ramilletes de hojas que sobresalen de las copas y rompen el contorno. B: lista de [radio, x, y, z]. Marca cada vértice con su lugar en la hoja (fro). */
function ramilletes(P, B, n, tam, col) {
  const t0 = P.p.length / 3, p = [], N = [], F = [], d = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const [r, x, y, z] = B[i % B.length], t = tam * (.75 + az() * .5); d.set(az() - .5, az() * .95 - .3, az() - .5).normalize(); a.set(az() - .5, az() - .5, az() - .5).cross(d).normalize(); c.set(x, y, z).addScaledVector(d, r * .93); const o = az() * .6 - .3; d.addScaledVector(a, o).normalize(); const e = a.clone().cross(d).multiplyScalar(az() < .5 ? .5 : -.5).add(a).normalize();
    for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.copy(c).addScaledVector(d, (u - .5) * t).addScaledVector(e, (w - .5) * t); p.push(v.x, v.y, v.z); N.push(d.x, d.y, d.z); F.push(u + 1, w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.userData.suave = true; P.sumar(g, col); const G = P.geo(), f = new Float32Array(G.attributes.position.count * 2); f.set(F, t0 * 2); G.setAttribute('fro', new THREE.BufferAttribute(f, 2)); return G;
}
/** Tres especies de 1 m de alto (se escalan): copa redonda, conífera y palmera. */
export function arbol(especie, lejos, variante = 0, suave = false) {
  SUAVE = suave; s = 31 + especie * 7 + variante * 13; const P = new Pieza(), hoja = (a, b, y0, y1) => { const A = new THREE.Color(a), B = new THREE.Color(b); return (x, y) => A.clone().lerp(B, Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))).multiplyScalar(.88 + az() * .24); };
  if (especie === 0) {
    const t = new THREE.CylinderGeometry(.022, .04, .5, lejos ? 4 : 7).translate(0, .25, 0), col = hoja('#3f5f2a', '#97b355', .34, .98); P.sumar(t, '#5b4433');
    if (lejos) { P.sumar(copa(.33, 0, 0, .56, 0, .95, .16), col); P.sumar(copa(.23, 0, .07, .8, .04, .9, .16), col); P.sumar(copa(.2, 0, -.18, .62, -.12, .9, .16), col); if (suave) return ramilletes(P, [[.33, 0, .56, 0], [.23, .07, .8, .04], [.2, -.18, .62, -.12]], 27, .24, col); }
    else { for (const [a, b] of [[.6, .19], [2.7, .17], [4.6, .18]]) { const r = new THREE.CylinderGeometry(.01, .018, .3, 5).translate(0, .15, 0).rotateZ(-.75).rotateY(a).translate(0, .3, 0); P.sumar(r, '#5b4433'); }
      const L = variante ? [[.24, 0, .82, 0], [.23, .17, .66, .06], [.22, -.14, .64, .14], [.21, -.06, .62, -.18], [.15, .2, .52, -.12], [.14, -.24, .5, -.03]] : [[.27, 0, .74, 0], [.21, .19, .58, .08], [.21, -.17, .57, .12], [.2, -.03, .55, -.2], [.16, .1, .86, .08], [.14, -.23, .7, -.08]]; for (const [r, x, y, z] of L) P.sumar(copa(r, 1, x, y, z), col); if (suave) return ramilletes(P, L, 120, .19, col); }
  } else if (especie === 1) {
    P.sumar(new THREE.CylinderGeometry(.014, .03, .3, 5).translate(0, .15, 0), '#4d3a2b'); const col = hoja('#2c4a34', '#6b9457', .12, .95), n = lejos ? 3 : 5, m = lejos ? 6 : 10;
    for (let i = 0; i < n; i++) { const f = i / n, r = .23 * (1 - f * .82), h = lejos ? .42 : .3, g = new THREE.ConeGeometry(r, h * (1 - f * .35), m, 1, false), q = g.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) < 0) { const a = Math.round(Math.atan2(q.getZ(k), q.getX(k)) / 6.2832 * m), e = a % 2 ? .78 : 1.12; q.setXYZ(k, q.getX(k) * e, q.getY(k) - (a % 2 ? 0 : .03), q.getZ(k) * e); } g.rotateY(i * 1.1).translate(0, .2 + f * .74, 0); P.sumar(g, col); }
    if (suave) return ramilletes(P, Array.from({ length: 9 }, (_, i) => [.2 * (1 - i / 9.5) + .015, 0, .17 + i * .085, 0]), lejos ? 27 : 81, .13, col);
  } else {
    for (let i = 0; i < 5; i++) P.sumar(new THREE.CylinderGeometry(.017, .024, .18, lejos ? 4 : 6).translate(Math.sin(i * .5) * .02, .08 + i * .16, 0), i % 2 ? '#8a7357' : '#7a6349'); const n = lejos ? 7 : 11, m = lejos ? 3 : 5, p = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + az() * .25, L = .27 + az() * .06, sube = .5 + (i % 3) * .28, q = u => { const r = L * u, y = .84 + r * sube - 1.5 * r * r / L; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, an = u => (suave ? .085 : .055) * Math.sin(Math.min(1, u * 1.15 + .12) * 3.05), sx = -Math.sin(a), sz = Math.cos(a);
      for (let j = 0; j < m; j++) { const u = j / m, v = (j + 1) / m, A = q(u), B = q(v), w = an(u), x = an(v); for (const g of [1, -1]) { const C = [A[0] + sx * w * g, A[1] - w * .7, A[2] + sz * w * g], D = [B[0] + sx * x * g, B[1] - x * .7, B[2] + sz * x * g]; g > 0 ? p.push(...A, ...B, ...D, ...A, ...D, ...C) : p.push(...A, ...D, ...B, ...A, ...C, ...D); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); P.sumar(g, hoja('#3d5a2a', '#8da653', .62, .93)); P.sumar(copa(.045, 0, 0, .83, 0), '#6b5236');
    // posición dentro de cada hoja de palma (largo, ancho), para recortarle los folíolos
    const t = P.p.length / 3, f = new Float32Array(t * 2), i0 = t - p.length / 3 - copa(.045, 0, 0, 0, 0).attributes.position.count, V = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1], [0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]];
    for (let i = 0; i < p.length / 3; i++) { const [u, v] = V[i % 12], j = (i / 12 | 0) % m; f[(i0 + i) * 2] = (j + u) / m; f[(i0 + i) * 2 + 1] = v; } const G = P.geo(); G.setAttribute('fro', new THREE.BufferAttribute(f, 2)); return G;
  }
  return P.geo();
}
export const mataCopa = (suave = false) => { SUAVE = suave; s = 77; const P = new Pieza(), c = (x, y) => new THREE.Color('#3a5626').lerp(new THREE.Color('#87a24a'), Math.min(1, Math.max(0, y))); P.sumar(copa(.5, 1, 0, .35, 0, .8), c); P.sumar(copa(.36, 1, .42, .25, .1, .8), c); P.sumar(copa(.33, 0, -.38, .22, -.12, .8), c); return suave ? ramilletes(P, [[.5, 0, .35, 0], [.36, .42, .25, .1], [.33, -.38, .22, -.12]], 26, .42, c) : P.geo(); };
/** Mata de pasto: hojas en abanico, oscuras abajo y claras arriba. */
export function mata(hojas) { s = 19; const p = [], c = [], n = []; for (let i = 0; i < hojas; i++) { const a = i / hojas * 6.283 + az(), r = .06 + az() * .3, h = .5 + az() * .5, d = .12 + az() * .3, x = Math.cos(a), z = Math.sin(a), w = .045 + az() * .03; p.push(x * r - z * w, 0, z * r + x * w, x * r + z * w, 0, z * r - x * w, x * (r + d), h, z * (r + d)); for (let k = 0; k < 3; k++) { n.push(x * .2, 1, z * .2); const q = k === 2 ? 1.35 : .62; c.push(q, q, q * .92); } } const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', p], ['color', c], ['normal', n]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); return g; }
/** Persona. El atributo "bra" marca brazos (1) para que el sombreador los mueva; "ropa" indica qué partes toman el color. */
export function persona(arriba) {
  const P = new Pieza(), caja = (l, h, w, x, y, z) => new THREE.BoxGeometry(l, h, w).translate(x, y, z), piel = '#c98f6b';
  for (const q of [1, -1]) { P.sumar(caja(.15, .82, .15, 0, .43, q * .1), '#2c3340'); P.sumar(caja(.26, .08, .13, .04, .04, q * .1), '#191a1c'); }
  P.sumar(new THREE.CylinderGeometry(.2, .16, .6, 7).scale(.75, 1, 1.1).translate(0, 1.12, 0), '#fff'); P.sumar(new THREE.IcosahedronGeometry(.135, 1).translate(0, 1.6, 0), piel); P.sumar(new THREE.SphereGeometry(.145, 7, 3, 0, 6.3, 0, 1.45).translate(0, 1.62, 0), '#fff'); P.sumar(caja(.14, .02, .18, .15, 1.63, 0), '#fff');
  for (const q of [1, -1]) if (arriba) { P.sumar(caja(.1, .34, .1, 0, 1.5, q * .29).rotateX(0), '#fff', 1); P.sumar(caja(.08, .3, .08, 0, 1.8, q * .31), piel, 1); } else { P.sumar(caja(.1, .34, .1, 0, 1.2, q * .27), '#fff'); P.sumar(caja(.08, .28, .08, .06, .92, q * .28), piel); }
  return P.geo('bra');
}
export const bandera = () => { const g = new THREE.PlaneGeometry(1.9, 1.1, 8, 1).translate(.95, 0, 0); return g; };

const conTiempo = (m, uT, cab, cuerpo, frag) => { m.onBeforeCompile = q => { q.uniforms.tt = uT; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform float tt;\n' + cab).replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 io=instanceMatrix[3].xyz;\n#else\nvec3 io=vec3(0.);\n#endif\n' + cuerpo); if (frag) frag(q); }; m.customProgramCacheKey = () => cab + cuerpo; return m; };
const ROPA = q => { q.vertexShader = q.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#if defined(USE_COLOR)&&defined(USE_INSTANCING_COLOR)\nif(color.g<.98)vColor.xyz=color.xyz;\n#endif'); }; // solo la ropa (blanca) toma el color de cada persona
export const matPersona = uT => conTiempo(new THREE.MeshLambertMaterial({ vertexColors: true }), uT, '', '// quieto\n', ROPA);
/** Público que salta y agita los brazos, cada uno a su ritmo. */
export const matFesteja = uT => conTiempo(new THREE.MeshLambertMaterial({ vertexColors: true }), uT, 'attribute float bra;', 'float fa=fract(sin(dot(io.xz,vec2(12.98,78.23)))*4375.5);float ri=tt*(5.+fa*3.)+fa*20.;float an=smoothstep(-.4,.5,sin(tt*.6+fa*30.));transformed.y+=abs(sin(ri*.5))*.11*an;if(bra>.5)transformed.z+=sin(ri)*.34*max(0.,position.y-1.36)*(.35+an);', ROPA);
/** Pasto y árboles con viento. */
export const conViento = (m, uT, k) => conTiempo(m, uT, '', `float vi=sin(tt*1.7+io.x*.11+io.z*.13)+.5*sin(tt*3.9+io.x*.37);transformed.x+=vi*${k.toFixed(4)}*position.y*position.y;transformed.z+=vi*${(k * .6).toFixed(4)}*position.y*position.y;`);
/** Hojas: la textura se proyecta en los tres ejes según el tamaño real de cada árbol y recorta el contorno. palma: recorta folíolos. */
export const conHojas = (m, uT, k, tex, palma = false) => { const v = (palma ? '//palma\n' : '') + 'varying vec3 vH,vHn,vHw;' + 'attribute vec2 fro;varying vec2 vF;'; return conTiempo(m, uT, v, `float vi=sin(tt*1.7+io.x*.11+io.z*.13)+.5*sin(tt*3.9+io.x*.37);
#ifdef USE_INSTANCING
vec3 es=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#else
vec3 es=vec3(1.);
#endif
vH=position*es+io.yzx*.37;vHn=normal;vHw=io+position*es;vF=fro;transformed.x+=vi*${k.toFixed(4)}*position.y*position.y;transformed.z+=vi*${(k * .6).toFixed(4)}*position.y*position.y;`, q => {
  q.uniforms.th = { value: tex }; q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vH,vHn,vHw;varying vec2 vF;uniform sampler2D th;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <color_fragment>', `#include <color_fragment>\nif(!gl_FrontFacing&&vF.x<.5)diffuseColor.rgb*=.45;\n{float ver=smoothstep(.0,.04,vColor.g-vColor.r),dc=length(vHw-cameraPosition);${palma ? `
    if(vF.y>.14&&fract(vF.x*19.-vF.y*2.2)>mix(.62,1.1,smoothstep(40.,140.,dc)))discard;diffuseColor.rgb*=.8+.5*vF.y;` : `
    vec3 n=abs(normalize(vHn));n=pow(n,vec3(4.));n/=n.x+n.y+n.z;
    float a=dot(n,vec3(texture2D(th,vH.zy*.26).g,texture2D(th,vH.xz*.26).g,texture2D(th,vH.xy*.26).g)),b=dot(n,vec3(texture2D(th,vH.zy*.11+.3).g,texture2D(th,vH.xz*.11+.3).g,texture2D(th,vH.xy*.11+.3).g));
    float bo=abs(dot(normalize(vNormal),normalize(vViewPosition)));
    if(vF.x>.5){vec2 q=vec2(vF.x-1.,vF.y)*2.-1.;a=texture2D(th,vF*.3+vHw.xz*.02).g;if(a<.12+.62*dot(q,q))discard;b=.5;}else if(ver>.5&&a*.75+b*.25<mix(.5,.0,smoothstep(.1,.6,bo))*(1.-smoothstep(90.,200.,dc)))discard;
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.42,.5,.4),vec3(1.62,1.56,1.3),a)*(.62+.8*b),ver);`}}`); }); };
export const matBandera = (uT) => conTiempo(new THREE.MeshLambertMaterial({ side: 2 }), uT, '', 'transformed.z+=sin(position.x*3.4-tt*7.+io.x)*.13*position.x;transformed.y+=sin(position.x*2.-tt*5.+io.z)*.05*position.x;');
/** El público de las tribunas se mueve en el asiento: cada butaca corre un poquito la textura. */
export const conHinchada = (m, uT, fino = false) => { m.onBeforeCompile = q => { q.uniforms.tt = uT; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float tt;').replace('#include <map_fragment>', 'vec2 ub=vMapUv;vec2 bu=floor(ub*' + (fino ? 'vec2(28.,4.)' : 'vec2(56.9,12.2)') + ');float fa=fract(sin(dot(bu,vec2(12.98,78.23)))*4375.5);ub.y-=' + (fino ? '.011' : '.012') + '*max(0.,sin(tt*(4.+fa*4.)+fa*30.))*step(.45,fa);diffuseColor*=textureGrad(map,ub,dFdx(vMapUv),dFdy(vMapUv));'); }; return m; };
