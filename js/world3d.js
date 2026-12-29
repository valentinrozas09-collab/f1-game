// Escenario 3D: relieve, pista, muros, edificios y ambientación propia de cada circuito.
import * as THREE from '../vendor/three.module.min.js';
import { abrir } from './track.js';
import { crearCielo, crearParticulas, crearHuellas } from './efectos.js';
import { lienzo, LETRA, ruido, fachada, grietas, publico, olas, foto, GLSL_FOTO } from './texturas.js';
import { arbol, mata, mataCopa, persona as figura, bandera, matFesteja, matPersona, conViento, matBandera, conHinchada } from './borde.js';
const mod = (a, n) => ((a % n) + n) % n, lim = (x, a, b) => Math.max(a, Math.min(b, x)), sua = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const AMB = {
  bosque: { cielo: ['#2f6db8', '#e6dcc6'], nubes: .4, sol: [4.4, 25, -1, '#ffd89e'], hem: ['#c4d8fa', '#7a7546', 1.12], pasto: '#5a7838', suelo: '#74844f', monte: '#33501f' },
  pradera: { cielo: ['#3373b4', '#e8dcc6'], nubes: .5, sol: [4.2, 28, 1, '#ffd9a2'], hem: ['#c9daf8', '#807a45', 1.15], pasto: '#6a8240', suelo: '#8b9a62', monte: '#35542a' },
  ciudad: { cielo: ['#2670c2', '#e9dfcc'], nubes: .25, sol: [4.3, 40, -1, '#ffe2b4'], hem: ['#cadffc', '#a58f6a', 1.25], pasto: '#6f8a48', suelo: '#a79f8e', monte: '#4a6a35' },
  noche: { cielo: ['#05060f', '#2a1a33'], nubes: .15, sol: [1.5, 72, 0, '#e9ecff'], hem: ['#b9b6dc', '#5a4a58', 1.35], pasto: '#4c5a34', suelo: '#5d5554', monte: '#2e3d25', noche: 1 },
  seco: { cielo: ['#2b70c0', '#ecdcc0'], nubes: .22, sol: [4.6, 34, -1, '#ffe0ae'], hem: ['#cadcf8', '#9a8455', 1.18], pasto: '#8a8a4c', suelo: '#ab9b6d', monte: '#5a6936' },
  playa: { cielo: ['#2a7ed0', '#e3e6dc'], nubes: .45, sol: [4.7, 46, -1, '#fff0d2'], hem: ['#cfe4ff', '#93a06a', 1.25], pasto: '#6d9446', suelo: '#93a374', monte: '#4a7038', palma: .8 },
  desierto: { cielo: ['#05070f', '#262031'], nubes: .06, sol: [1.6, 68, -1, '#f1eeff'], hem: ['#bcbad8', '#7a6650', 1.4], pasto: '#a18a63', suelo: '#94805c', monte: '#6b6a45', noche: 1, arena: 1, palma: 1 },
  costa: { cielo: ['#05060f', '#24203a'], nubes: .1, sol: [1.5, 70, -1, '#eef0ff'], hem: ['#b9bbdc', '#6e6152', 1.38], pasto: '#8d7c5e', suelo: '#84755b', monte: '#54603a', noche: 1, arena: 1, palma: 1 },
  tropico: { cielo: ['#060713', '#33213c'], nubes: .4, sol: [1.5, 72, 0, '#e9ecff'], hem: ['#bdb9e0', '#4f5a44', 1.38], pasto: '#4d6d38', suelo: '#5b604f', monte: '#2f4f2a', noche: 1, palma: .45 },
  ocaso: { cielo: ['#3c5fa6', '#f3b478'], nubes: .22, sol: [3.9, 13, 1, '#ffb673'], hem: ['#c3c8ee', '#9a7a52', 1.12], pasto: '#a8915f', suelo: '#b39b70', monte: '#5f6a3c', arena: 1, palma: 1 },
};
// Colores de carteles y tribunas, y de los pianos, por circuito
const PALETA = { monaco: ['#f4f4f4', '#c8102e'], suzuka: ['#f4f4f4', '#0b3f91'], monza: ['#0a7a3c', '#f4f4f4'], interlagos: ['#f7c600', '#0a4f2b'], vegas: ['#16131f', '#ff3fa4'], melbourne: ['#0b2d5e', '#f7c600'], shanghai: ['#c8102e', '#f7d24a'], bahrein: ['#f4f4f4', '#b3122b'], yeda: ['#0c6b43', '#f4f4f4'], miami: ['#0fa3a8', '#ff6f91'], montreal: ['#f4f4f4', '#d0202c'], barcelona: ['#f7c600', '#b3122b'], spielberg: ['#c8202b', '#f4f4f4'], silverstone: ['#0d2350', '#f4f4f4'], spa: ['#f2c500', '#1a1a1c'], hungaroring: ['#1f6b43', '#f4f4f4'], zandvoort: ['#ef6c00', '#f4f4f4'], madrid: ['#a3132a', '#f7c600'], baku: ['#0092bc', '#f4f4f4'], singapur: ['#221338', '#ff5a5f'], austin: ['#0e2a5c', '#e9e9ec'], mexico: ['#0b6b45', '#f4f4f4'], lusail: ['#6d1236', '#f4f4f4'], yas: ['#0f3a5c', '#e0b25a'] };
const PIANOS = { interlagos: '#1d7a45', monza: '#c9202b', vegas: '#a3218e', miami: '#0fa3a8', zandvoort: '#e06a10', baku: '#0083a8', mexico: '#0f7a4c', lusail: '#7a1a40', yas: '#1a6fa8', melbourne: '#1b4f9c', madrid: '#b8860b' };
const punto = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const marco = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const area = p => { let s = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return s / 2; };

/** Junta triángulos por zona de 320 m para dibujar mucho con pocas llamadas y descartar lo que no se ve. */
class Junta {
  constructor(tam = 320) { this.t = tam; this.m = new Map(); }
  de(x, y) { const k = Math.floor(x / this.t) + ',' + Math.floor(y / this.t); let q = this.m.get(k); if (!q) this.m.set(k, q = { p: [], n: [], u: [], c: [] }); return q; }
  static quad(q, a, b, c, d, n, uv, col) { q.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) { q.n.push(...n); q.c.push(...col); } const [u0, v0, u1, v1] = uv; q.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); }
  mallas(mat, E, som) { for (const q of this.m.values()) { if (!q.p.length) continue; const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', q.p, 3], ['normal', q.n, 3], ['uv', q.u, 2], ['color', q.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); const o = new THREE.Mesh(g, mat); o.castShadow = som > 1; o.receiveShadow = som > 0; E.add(o); } this.m.clear(); }
}

/** Circuitos que se corren con luz artificial. */
export const esNoche = cfg => !!AMB[cfg.ambiente].noche;

export function crearMundo(P, mapa, ren, { lluvia = false, bajo = false, trazada = true } = {}) {
  const cfg = P.cfg, A = AMB[cfg.ambiente], noche = !!A.noche, E = new THREE.Scene(), { n, hw, ds } = P, urb = !!cfg.urbano, monaco = cfg.id === 'monaco', mar = !!mapa?.mar?.length;
  mapa = { edificios: [], agua: [], piletas: [], leca: [], bosque: [], cesped: [], cemento: [], muelles: [], mar: [], calles: [], arboles: [], ...mapa };
  let sem = 11; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647, basura = [], T = t => (basura.push(t), t);
  const V = (i, lat, y) => { i = mod(i, n); return [P.x[i] - P.ty[i] * lat, y, -(P.y[i] + P.tx[i] * lat)]; };
  const abre = L => L.map(p => { const r = p.map(a => abrir(a)); return { r, m: marco(r[0]) }; }), en = (q, x, y) => x > q.m[0] && x < q.m[1] && y > q.m[2] && y < q.m[3] && punto(q.r[0], x, y) && !q.r.slice(1).some(h => punto(h, x, y));

  // --- Cielo y luz ---
  // El sol va bajo (altura en grados) y, dentro del lado por donde pasa en cada hemisferio, en el rumbo que más cruza la pista con sombras
  const [si, altSol, lado, sc] = A.sol, dirSol = new THREE.Vector3(); { let mej = -1; for (let a = 20; a <= 160; a += 5) { const x = Math.cos(a * Math.PI / 180), y = Math.sin(a * Math.PI / 180) * (lado || 1); let q = 0; for (let i = 0; i < n; i += 5) q += Math.abs(x * P.ty[i] - y * P.tx[i]); if (q > mej) { mej = q; const e = altSol * Math.PI / 180; dirSol.set(x * Math.cos(e), Math.sin(e), -y * Math.cos(e)); } } }
  const gris = new THREE.Color(noche ? '#0b0b12' : '#8b959d');
  const seco = { a: new THREE.Color(A.cielo[0]), b: new THREE.Color(A.cielo[1]) }, cielo = crearCielo({ arriba: seco.a.clone(), horizonte: seco.b.clone(), sol: dirSol, noche, nubes: A.nubes, bajo }), uC = cielo.material.uniforms; E.add(cielo);
  E.fog = new THREE.Fog(seco.b.clone(), 300, 3000);
  const hem = new THREE.HemisphereLight(...A.hem), sol = new THREE.DirectionalLight(sc, si); E.add(hem, sol, sol.target);
  if (!bajo) { sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, near: 10, far: 560 }); sol.shadow.bias = -.0005; sol.shadow.normalBias = .09; }
  const clima = g => { uC.a.value.copy(seco.a).lerp(gris, .85 * g); uC.b.value.copy(seco.b).lerp(gris, (noche ? .5 : .75) * g); uC.nub.value = A.nubes + (1 - A.nubes) * g; E.fog.color.copy(uC.b.value); E.fog.near = 300 - 260 * g; E.fog.far = 3000 - 2000 * g; sol.intensity = si * (1 - (noche ? .3 : .72) * g); hem.intensity = A.hem[2] * (1 + (noche ? 0 : .25) * g); };
  clima(lluvia ? 1 : 0);
  { // reflejos: el cielo visto desde la pista, más el piso y, de noche, carteles y columnas
    const e = new THREE.Scene(), c = crearCielo({ arriba: uC.a.value.clone(), horizonte: uC.b.value.clone(), sol: dirSol, noche, nubes: uC.nub.value, bajo: true }), pi = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: noche ? '#24222a' : urb ? '#77736c' : '#5f7350' })); pi.position.y = -3; e.add(c, pi);
    if (noche) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, m = new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 22 : 9, i % 2 ? 16 : 3, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(['#ff4fb0', '#ffd890', '#58b8ff', '#ffffff'][i % 4]).multiplyScalar(i % 2 ? 2.5 : 9) })); m.position.set(Math.cos(a) * 90, i % 2 ? 14 : 30, Math.sin(a) * 90); m.lookAt(0, 5, 0); e.add(m); }
    const pm = new THREE.PMREMGenerator(ren), r = pm.fromScene(e, 0, 1, 5000); E.environment = r.texture; E.environmentIntensity = noche ? .8 : .55; basura.push(r); pm.dispose(); e.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }

  // --- Relieve ---
  const CH = 60, hash = new Map(); for (let i = 0; i < n; i += 2) { const k = Math.floor(P.x[i] / CH) + ',' + Math.floor(P.y[i] / CH); hash.has(k) ? hash.get(k).push(i) : hash.set(k, [i]); }
  const vecinos = (x, y, r, f) => { const a = Math.floor((x - r) / CH), b = Math.floor((x + r) / CH), c = Math.floor((y - r) / CH), d = Math.floor((y + r) / CH); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const L = hash.get(i + ',' + j); if (L) for (const k of L) { const q = (x - P.x[k]) ** 2 + (y - P.y[k]) ** 2; if (q < r * r) f(k, q); } } };
  /** Distancia al muro más cercano de la pista (negativa adentro). */
  const alMuro = (x, y, r = 130) => { let d = r; vecinos(x, y, r, (k, q) => { const l = -P.ty[k] * (x - P.x[k]) + P.tx[k] * (y - P.y[k]); d = Math.min(d, Math.sqrt(q) - P.muroVisual[l > 0 ? 0 : 1][k]); }); return d; };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.x[i]); x1 = Math.max(x1, P.x[i]); y0 = Math.min(y0, P.y[i]); y1 = Math.max(y1, P.y[i]); }
  const D = mapa.dem || { x: x0 - 900, y: y0 - 900, s: 60, nx: Math.ceil((x1 - x0 + 1800) / 60) + 1, ny: Math.ceil((y1 - y0 + 1800) / 60) + 1 };
  let hd = D.h ? Float32Array.from(D.h, v => v / 10) : new Float32Array(D.nx * D.ny).fill(2);
  { const at = (h, i, j) => h[lim(j, 0, D.ny - 1) * D.nx + lim(i, 0, D.nx - 1)], filtro = (h, f) => h.map((_, k) => { const i = k % D.nx, j = k / D.nx | 0, v = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) v.push(at(h, i + a, j + b)); return f(v); }), media = v => v.reduce((s, q) => s + q, 0) / 9;
    if (urb) hd = filtro(filtro(hd, v => Math.min(...v)), v => v.sort((a, b) => a - b)[2]); hd = filtro(hd, media); } // en ciudad el satélite mide techos: tomar el mínimo cercano
  const base = (x, y) => { const u = lim((x - D.x) / D.s, 0, D.nx - 1.001), v = lim((y - D.y) / D.s, 0, D.ny - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * D.nx + i; return (hd[k] * (1 - f) + hd[k + 1] * f) * (1 - g) + (hd[k + D.nx] * (1 - f) + hd[k + D.nx + 1] * f) * g; };
  const mares = abre(mapa.mar), lagos = abre(mapa.agua).filter(q => Math.abs(area(q.r[0])) > 900);
  const alt0 = (x, y) => {
    let w = 0, z = 0, mn = 1e9, d0 = 1e9; vecinos(x, y, 125, (k, q) => { const p = 1 / (q * q + 400); w += p; z += p * P.z[k]; if (q < 2025) mn = Math.min(mn, P.z[k]); d0 = Math.min(d0, q); });
    let b = base(x, y); if (mar) b = Math.max(b, 2.2); const d = Math.sqrt(d0); if (mares.length && d > 13 && mares.some(q => en(q, x, y))) return -5; if (!w) return b;
    return Math.min(z / w, mn) * (1 - sua(28, 118, d)) + b * sua(28, 118, d) - .7 * (1 - sua(60, 118, d));
  };
  for (const q of lagos) { let m = 1e9; for (let i = 0; i < q.r[0].length; i += 2) m = Math.min(m, alt0(q.r[0][i], q.r[0][i + 1])); q.z = m + .1; }
  const alt = (x, y) => { let h = alt0(x, y); for (const q of lagos) if (en(q, x, y)) h = Math.min(h, q.z - 1.2); return h; };
  const AX = (D.nx - 1) * D.s, AY = (D.ny - 1) * D.s, uRu = { value: T(ruido()) };
  /** Suma detalle a un material: ruido y, en calidad alta, una foto. fotos: { nombre: uniforme }, mezcla: cómo se combinan en el sombreador. */
  const conDetalle = (m, k = 1, fotos = null, mezcla = '') => { if (bajo) fotos = null; m.customProgramCacheKey = () => 'det' + k + (fotos ? mezcla : ''); m.onBeforeCompile = s => { s.uniforms.ru = uRu; if (fotos) for (const f in fotos) s.uniforms[f] = foto(fotos[f]); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D ru${fotos ? Object.keys(fotos).map(f => ',' + f).join('') : ''};${fotos ? GLSL_FOTO : ''}`).replace('#include <color_fragment>', fotos ? `#include <color_fragment>\n{float me=texture2D(ru,vW.xz*.043).g;vec3 b=diffuseColor.rgb;${mezcla}diffuseColor.rgb*=mix(1.,.8+.4*me,${k.toFixed(2)})*(.8+.4*texture2D(ru,vW.xz*.0041).b);}` : `#include <color_fragment>\nfloat dc=length(vW-cameraPosition);diffuseColor.rgb*=mix(1.,.62+.76*mix(texture2D(ru,vW.xz*.31).r,texture2D(ru,vW.xz*.043).g,smoothstep(15.,140.,dc)),${k.toFixed(2)})*(.8+.4*texture2D(ru,vW.xz*.0041).b);`); }; return m; };
  const SUELO = A.arena ? 'arena' : 'pasto', escS = A.arena ? '.16' : '.42';
  {
    const lado = bajo ? 1024 : 4096, kx = lado / AX, ky = lado / AY; // "foto aérea" pintada con los datos del mapa
    const tA = T(lienzo(lado, lado, (g) => {
      const X = x => (x - D.x) * kx, Y = y => lado - (y - D.y) * ky, traza = q => { g.beginPath(); for (const r of q.r || [q]) { for (let i = 0; i < r.length; i += 2) i ? g.lineTo(X(r[i]), Y(r[i + 1])) : g.moveTo(X(r[i]), Y(r[i + 1])); g.closePath(); } g.fill('evenodd'); }, pinta = (L, c) => { g.fillStyle = c; abre(L).forEach(traza); };
      g.fillStyle = A.suelo; g.fillRect(0, 0, lado, lado); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? '255,245,210' : '20,40,10'},.045)`; g.beginPath(); g.ellipse(az() * lado, az() * lado, (8 + az() * 50) * lado / 2048, (5 + az() * 26) * lado / 2048, az() * 3, 0, 7); g.fill(); }
      pinta(mapa.cesped, A.pasto); pinta(mapa.bosque, A.monte); pinta(mapa.cemento, noche ? '#4b4a50' : '#a5a39e'); pinta(mapa.leca, noche ? A.pasto : '#d2bd8f');
      g.lineCap = g.lineJoin = 'round'; for (const [q, c] of [[2.4, noche ? '#6a6769' : '#b9b5ab'], [0, noche ? '#36353b' : '#77777a']]) { g.strokeStyle = c; for (const r of mapa.calles) { const p = abrir(r, 1); g.lineWidth = (r[0] / 10 + q) * kx; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); g.stroke(); } }
      pinta(mapa.agua, '#2a6d86'); pinta(mapa.piletas, '#39b6d8'); g.fillStyle = 'rgba(30,28,30,.55)'; for (const b of mapa.edificios) traza(abrir(b, 2));
    })); tA.wrapS = tA.wrapT = THREE.ClampToEdgeWrapping;
    const cel = Math.max(bajo ? 22 : 13, Math.max(AX, AY) / (bajo ? 130 : 240)), nx = Math.ceil(AX / cel), ny = Math.ceil(AY / cel), p = [], u = [], ix = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = D.x + AX * i / nx, y = D.y + AY * j / ny, h = alt(x, y); u.push(i / nx, j / ny); p.push(x + (i ? i === nx ? 3200 : 0 : -3200), h, -(y + (j ? j === ny ? 3200 : 0 : -3200))); if (i < nx && j < ny) { const k = j * (nx + 1) + i; ix.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    const o = new THREE.Mesh(g, conDetalle(new THREE.MeshLambertMaterial({ map: tA }), 1, { fa: SUELO, fb: 'hormigon' }, `float gris=1.-smoothstep(.02,.07,max(b.r,max(b.g,b.b))-min(b.r,min(b.g,b.b)));diffuseColor.rgb*=mix(fo(fa,vW.xz*${escS},me),4.*texture2D(fb,vW.xz*.3).rgb,gris);`)); o.receiveShadow = true; E.add(o);
  }
  // --- Agua ---
  const tOl = T(olas()), mAg = new THREE.MeshStandardMaterial({ color: noche ? '#0d3040' : '#14607f', roughness: .1, metalness: .25, normalMap: tOl, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.6 }); tOl.repeat.set(.035, .035);
  const lamina = (r, z) => { const s = new THREE.Shape(Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1]))), o = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), mAg); o.position.y = z; o.receiveShadow = true; E.add(o); return o; };
  if (mar) lamina([-6000, -6000, 6000, -6000, 6000, 6000, -6000, 6000].map((v, i) => v + (i % 2 ? (y0 + y1) / 2 : (x0 + x1) / 2)), .5);
  for (const q of lagos) lamina(q.r[0], q.z);

  // --- Herramientas de construcción ---
  const lam = o => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
  /** Cinta a lo largo de la pista: f(i) devuelve los puntos de cada sección. */
  const cinta = (i0, m, f, mat, vEsc = 1, extra = null) => {
    const p = [], u = [], ix = [], ex = {}; let w = 0;
    for (let j = 0; j <= m; j++) { const L = f(i0 + j); w = L.length; L.forEach((q, k) => { p.push(...q); u.push(k / (w - 1), j * ds / vEsc); }); if (extra) for (const [k, v] of Object.entries(extra(i0 + j))) (ex[k] ||= []).push(...v); if (j < m) for (let k = 0; k + 1 < w; k++) { const a = j * w + k; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); for (const k in ex) g.setAttribute(k, new THREE.Float32BufferAttribute(ex[k], ex[k].length / (m + 1) / w)); g.setIndex(ix); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mat); o.receiveShadow = true; E.add(o); return o;
  };
  const Z = i => P.z[mod(i, n)];
  /** Cintas largas en tramos de ~300 m para poder descartar lo que queda fuera de cuadro. */
  const tramos = (i0, m, f, mat, esc, ex, som) => { const r = Math.round(300 / ds); for (let a = 0; a < m; a += r) { const o = cinta(i0 + a, Math.min(r, m - a), f, mat, esc, ex); const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) + a * ds / esc); o.castShadow = !!som; } };

  const uMo = { value: 0 };
  // --- Asfalto: líneas, huella de goma y agua resueltas en el sombreador ---
  const uGr = { value: T(grietas()) }, mAsf = new THREE.MeshStandardMaterial({ color: noche ? '#47474e' : '#5d5e62', roughness: .9, metalness: 0 });
  mAsf.onBeforeCompile = s => {
    Object.assign(s.uniforms, { ru: uRu, mo: uMo, gt: uGr }); if (!bajo) { s.uniforms.fa = foto('asfalto'); s.uniforms.fr = foto('asfalto-relieve'); } s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pis;varying vec3 vP;varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=pis;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vW;uniform sampler2D ru,gt;uniform float mo;float charco;' + (bajo ? '' : `uniform sampler2D fa,fr;vec3 rel;${GLSL_FOTO}`))
      .replace('#include <color_fragment>', `#include <color_fragment>
      float dc=length(vW-cameraPosition),gr=mix(texture2D(ru,vW.xz*.55).r,.5,smoothstep(8.,70.,dc)),man=texture2D(ru,vW.xz*.03).g,gran=texture2D(ru,vW.xz*.006).b;
      ${bajo ? 'diffuseColor.rgb*=.72+.56*gr;' : 'rel=texture2D(fr,vW.xz*.5).rgb;rel.xy=(rel.xy*2.-1.)*(1.-smoothstep(25.,90.,dc));vec3 fas=fo(fa,vW.xz*.5,man);diffuseColor.rgb*=fas;gr=clamp(.5+(fas.g-1.)*.5,0.,1.);'}
      diffuseColor.rgb*=(.86+.28*man)*(.88+.24*gran);
      diffuseColor.rgb*=1.-.5*clamp(vP.z,0.,1.)*(.75+.5*texture2D(ru,vec2(vP.x*.5,vP.y*.004)).g);
      vec4 gk=texture2D(gt,vec2(vP.x/13.,vP.y/26.));float zo=smoothstep(.38,.6,texture2D(ru,vec2(.37,vP.y*.0011)).g+(gran-.5)*.5),es=${(urb ? 1 : .8).toFixed(1)};
      diffuseColor.rgb*=mix(1.,.8+.5*gk.g,zo*es);diffuseColor.rgb*=1.-gk.r*.45*zo*es*(1.-smoothstep(45.,130.,dc));
      float bo=smoothstep(.55,.0,${hw.toFixed(2)}-abs(vP.x)+(man-.5)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.02,.86)*(.75+.5*gr),bo*.8);
      float ju=smoothstep(.03,.0,abs(abs(vP.x)-${(hw * .5).toFixed(2)}))*.25*(1.-smoothstep(20.,60.,dc));diffuseColor.rgb*=1.-ju;
      float aa=fwidth(vP.x)+.012,li=smoothstep(aa,-aa,abs(abs(vP.x)-${(hw - .22).toFixed(2)})-.085);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76),li*(.5+.45*smoothstep(.28,.5,gr*.6+man*.45)));
      ${noche ? `diffuseColor.rgb*=.82+.3*(.5+.5*cos(vP.y*${(2 * Math.PI / (14 * ds)).toFixed(4)}));` : ''}
      charco=mo*smoothstep(.62-.4*mo,.75-.25*mo,man*.55+gran*.5);diffuseColor.rgb*=1.-.42*mo-.15*charco;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness${bajo ? '' : '*(.35+.78*rel.z)'},.42,mo);roughnessFactor=mix(roughnessFactor,.07,charco);`)
      .replace('#include <normal_fragment_maps>', bajo ? '#include <normal_fragment_maps>' : '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(rel.x,0.,-rel.y,0.)).xyz*1.3*(1.-.6*mo)*(1.-charco));');
  };
  const NL = bajo ? 6 : 12; let gomaP = Float32Array.from({ length: n }, (_, i) => lim(.35 + Math.abs(P.kl[i]) * 14 + Math.max(0, P.vref[i] - P.vref[mod(i + 4, n)]) * .35, .35, 1));
  tramos(0, n, i => Array.from({ length: NL + 1 }, (_, k) => V(i, hw - 2 * hw * k / NL, Z(i))), mAsf, 1, i => { const j = mod(i, n), a = []; for (let k = 0; k <= NL; k++) { const l = hw - 2 * hw * k / NL, d = (l - P.linea[j]) / 1.7; a.push(l, i * ds, gomaP[j] * Math.exp(-d * d)); } return { pis: a }; });

  // --- Banquina: pasto, leca y asfalto según la misma tabla que usa la física ---
  const RL = 32, ancM = 2 * RL + 1, dm = new Uint8Array(n * ancM * 4); for (let i = 0; i < n; i++) for (let l = -RL; l <= RL; l++) { const s = Math.abs(l) <= hw ? P.superficie(i, Math.sign(l || 1) * (hw + P.anchoPiano + .6)) : P.superficie(i, l), k = (i * ancM + l + RL) * 4; dm[k] = s === 2 ? 255 : 0; dm[k + 1] = s === 0 || s === 3 ? 255 : 0; dm[k + 3] = 255; }
  const tMa = T(new THREE.DataTexture(dm, ancM, n)); tMa.wrapT = THREE.RepeatWrapping; tMa.magFilter = tMa.minFilter = THREE.LinearFilter; tMa.needsUpdate = true;
  const mBan = new THREE.MeshLambertMaterial({ side: 2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  mBan.onBeforeCompile = s => {
    Object.assign(s.uniforms, { ru: uRu, mo: uMo, ma: { value: tMa }, pa: { value: new THREE.Color(A.pasto).lerp(new THREE.Color(A.suelo), .4) } }); if (!bajo) Object.assign(s.uniforms, { fp: foto(SUELO), fl: foto('leca'), fa: foto('asfalto') }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pis;varying vec2 vP;varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=pis;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;varying vec3 vW;uniform sampler2D ru,ma;uniform vec3 pa;uniform float mo;' + (bajo ? '' : 'uniform sampler2D fp,fl,fa;' + GLSL_FOTO))
      .replace('#include <color_fragment>', `float dc=length(vW-cameraPosition),gr=mix(texture2D(ru,vW.xz*.6).r,.5,smoothstep(10.,80.,dc)),me=texture2D(ru,vW.xz*.05).g,gd=texture2D(ru,vW.xz*.007).b;
      vec2 q=texture2D(ma,vec2((vP.x+${RL + .5})/${ancM}.,(vP.y+.5)/${n}.)).rg+(me-.5)*.35+(gr-.5)*.12;
      ${bajo ? 'vec3 Tp=vec3(.42+.95*gr),Tl=vec3(.62+.72*gr),Ta=vec3(.75+.5*gr);' : `vec3 Tp=.92*pow(fo(fp,vW.xz*${escS},me),vec3(1.35)),Tl=4.*texture2D(fl,vW.xz*.45).rgb,Ta=4.*texture2D(fa,vW.xz*.5).rgb;`}
      vec3 c=pa*Tp*(.72+.45*me)*(.85+.3*gd)*(sin(vP.x*1.57)>0.?1.06:.95);c=mix(c,vec3(.56,.45,.29)*Tl*(.9+.2*me),smoothstep(.44,.56,q.r));
      c=mix(c,vec3(${noche ? '.075,.075,.085' : urb ? '.2,.197,.19' : '.125,.127,.133'})*Ta*(.85+.3*me),smoothstep(.44,.56,q.g));{float ab=abs(vP.x)-${hw.toFixed(2)};c=mix(c,vec3(${noche ? '.09,.085,.08' : '.27,.23,.165'})*(.6+.8*gr),smoothstep(1.,.15,ab+(me-.5)*1.5)*(1.-smoothstep(.44,.56,q.g))*.85);}diffuseColor.rgb=c*(1.-.35*mo);`);
  };
  const B = P.boxes, bi = Math.round(B.ini / ds), bn = Math.round((B.fin - B.ini) / ds), puente = i => P.cruce && Math.abs(mod(i - P.cruce[0] + n / 2, n) - n / 2) * ds < 48, W = (q, i) => P.muroVisual[q][mod(i, n)];
  const mFal = conDetalle(new THREE.MeshLambertMaterial({ side: 2, color: urb ? (noche ? '#55525a' : '#a39c8e') : A.pasto }), 1, { fa: urb ? 'hormigon' : SUELO }, `diffuseColor.rgb*=fo(fa,vW.xz*${urb ? '.4' : escS},me);`);
  // hasta dónde puede bajar el talud sin meterse en otro tramo de pista (la horquilla de Mónaco, por ejemplo)
  const tope = [0, 1].map(q => { const o = new Float32Array(n).fill(99); for (let i = 0; i < n; i++) vecinos(P.x[i], P.y[i], 46, (k, d2) => { if (Math.min(mod(i - k, n), mod(k - i, n)) * ds < 40) return; const l = -P.ty[i] * (P.x[k] - P.x[i]) + P.tx[i] * (P.y[k] - P.y[i]); if (l > 0 === !q) o[i] = Math.min(o[i], Math.sqrt(d2) - Math.max(P.muroVisual[0][k], P.muroVisual[1][k]) - .8); }); return o.map((_, i) => { let m = 99; for (let j = -4; j <= 4; j++) m = Math.min(m, o[mod(i + j, n)]); return m; }); });
  for (const q of [0, 1]) {
    const s = q ? -1 : 1;
    tramos(0, n, i => [1, 0].map(k => V(i, s * (k ? W(q, i) : hw - .05), Z(i) - (k ? .05 : .02))), mBan, 1, i => ({ pis: [s * W(q, i), mod(i, n) + (i === n ? n : 0), s * hw, mod(i, n) + (i === n ? n : 0)] }));
    tramos(0, n, i => { const j = mod(i, n), z = P.z[j], w = W(q, i), e = puente(i) ? w + .1 : Math.max(w + .3, Math.min(w + 16, P.libre[q][j] - .2, tope[q][j])), b = V(i, s * e, 0); b[1] = puente(i) ? z - 1.3 : Math.min(z - .1, alt(b[0], -b[2]) - .25); return [b, V(i, s * w, z - .05)]; }, mFal, 1);
  }
  const horm = lam({ color: '#b4b6b8' });
  if (P.cruce) { const i0 = P.cruce[0] - Math.round(48 / ds), m = Math.round(96 / ds), b = (q, i, d) => (q ? -1 : 1) * (W(q, i) + d); cinta(i0, m, i => [V(i, b(0, i, .2), Z(i) - 1.35), V(i, b(1, i, .2), Z(i) - 1.35)], horm).castShadow = true; for (const q of [0, 1]) cinta(i0, m, i => [V(i, b(q, i, .2), Z(i) - 1.35), V(i, b(q, i, .2), Z(i) + .1)], horm); }
  const mPit = new THREE.MeshLambertMaterial({ color: noche ? '#46464e' : '#75767a', side: 2, polygonOffset: true, polygonOffsetFactor: -1 }), blanco = new THREE.MeshLambertMaterial({ color: '#eef0f2', side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  cinta(bi, bn, i => [V(i, B.lado * (hw + 12.8), Z(i) + .01), V(i, B.lado * (hw + .3), Z(i) + .01)], conDetalle(mPit, .6, { fa: 'asfalto' }, 'diffuseColor.rgb*=fo(fa,vW.xz*.5,me);')); cinta(bi + 8, bn - 16, i => [V(i, B.lado * (hw + 8.7), Z(i) + .03), V(i, B.lado * (hw + 8.5), Z(i) + .03)], blanco);
  // --- Pianos con relieve ---
  const tPi = T(lienzo(16, 64, (g, w, h) => { g.fillStyle = '#efefed'; g.fillRect(0, 0, w, h); g.fillStyle = PIANOS[cfg.id] || '#cf1f2b'; g.fillRect(0, 0, w, h / 2); g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); g.fillRect(12, 0, 4, h); }));
  const mPi = lam({ map: tPi, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), an = P.anchoPiano;
  for (const q of [0, 1]) { const s = q ? -1 : 1, U = P.piano[q]; for (let i = 0; i < n; i++) if (U[i] && !U[mod(i - 1, n)]) { let m = 0; while (U[mod(i + m, n)] && m < n) m++; cinta(i, m, j => { const f = Math.min(1, (j - i) / 2, (i + m - j) / 2); return [V(j, s * (hw + an + .06), Z(j) - .03), V(j, s * (hw + an), Z(j) + .02 + .08 * f), V(j, s * (hw + an * .5), Z(j) + .015 + .045 * f), V(j, s * (hw - .1), Z(j) + .012)]; }, mPi, 2.2); } }

  /** Foto sobre una pared que ya tiene dibujo (carteles, ventanas): esc pasa la textura a metros y fz es la fuerza. Los vidrios oscuros casi no cambian. */
  const conPared = (m, f, esc, fz) => { if (bajo || !f) return m; m.customProgramCacheKey = () => 'par' + esc + fz; m.onBeforeCompile = s => { s.uniforms.fa = foto(f); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D fa;${GLSL_FOTO}`).replace('#include <map_fragment>', `#include <map_fragment>\n{vec2 p=vMapUv*${esc};diffuseColor.rgb*=max(vec3(.4),1.+(fo(fa,p,.5+.5*sin(p.x*1.3+2.*sin(p.y*.9)))-1.)*${fz.toFixed(1)}*smoothstep(.08,.4,sampledDiffuseColor.g));}`); }; return m; };
  // --- Muros, guardarraíles, barreras de gomas y alambrado ---
  const nomb = cfg.nombre.toUpperCase(), pal = PALETA[cfg.id];
  const cart = () => T(lienzo(2048, 64, (g, w, h) => {
    g.fillStyle = urb ? '#c9cac9' : '#aeb3b7'; g.fillRect(0, 0, w, h); if (!urb) for (const y of [2, 22, 42]) { const d = g.createLinearGradient(0, y, 0, y + 20); d.addColorStop(0, '#6d7378'); d.addColorStop(.3, '#e3e6e8'); d.addColorStop(.5, '#8f969b'); d.addColorStop(.75, '#dfe3e5'); d.addColorStop(1, '#50565b'); g.fillStyle = d; g.fillRect(0, y, w, 20); }
    g.font = `800 50px ${LETRA}`; g.textBaseline = 'middle'; for (const [x, a, c] of [[0, 700, 0], [1024, 700, 1]]) { g.fillStyle = pal[c]; g.fillRect(x, 0, a, h); g.fillStyle = pal[1 - c]; g.textAlign = 'center'; g.fillText(c ? cfg.gp.toUpperCase() : nomb + '  ' + nomb, x + a / 2, h / 2 + 3, a - 30); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, h - 5, w, 5);
  }));
  const muro = (i0, m, f, h0, h, mat, esc, som) => tramos(i0, m, i => [V(i, f(i), Z(i) + h0), V(i, f(i), Z(i) + h)], mat, esc, null, som);
  // la textura corre a lo largo del muro: u = avance (al revés del lado derecho, para que se lea desde la pista), v = altura
  const acostar = (t, sg = 1) => { t.matrixAutoUpdate = false; t.matrix.set(0, sg, 0, 1, 0, 0, 0, 0, 1); return t; }, tCa = cart(), mMu = [0, 1].map(q => conPared(lam({ map: acostar(q ? T(tCa.clone()) : tCa, q ? -1 : 1) }), urb && 'hormigon', 'vec2(34.,1.15)*.46', 1.1));
  const tRe = T(lienzo(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,210,.8)'; g.lineWidth = 1; for (let i = 0; i <= 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.fillStyle = '#7b8085'; g.fillRect(0, 0, w, 5); for (const x of [20, 62, 104]) g.fillRect(x, 0, 2, h); })), mRe = new THREE.MeshLambertMaterial({ map: acostar(tRe), transparent: true, side: 2, depthWrite: false, opacity: .7 });
  const lento = i => { let v = 99; for (let j = -14; j <= 14; j++) v = Math.min(v, P.vref[mod(i + j, n)]); return v; };
  const tGo = T(lienzo(128, 64, (g, w, h) => { g.fillStyle = '#151618'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#d8dadc', PIANOS[cfg.id] || '#c8202b'][(x >> 1) % 2]; g.fillRect(x * 32 + 1, y * 16 + 2, 30, 12); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x * 32 + 1, y * 16 + 10, 30, 4); } })); acostar(tGo); const mGo = lam({ map: tGo });
  for (const q of [0, 1]) {
    const s = q ? -1 : 1, f = i => s * W(q, i); muro(0, n, f, -.1, 1.05, mMu[q], 34, true); tramos(0, n, i => [V(i, f(i), Z(i) + 1.05), V(i, f(i) + s * .3, Z(i) + 1.05), V(i, f(i) + s * .32, Z(i) - .8)], horm, 5);
    if (!bajo || urb) muro(0, n, i => f(i) + s * .18, 1, urb ? 3.9 : 3.2, mRe, 3.2);
    const Uq = Uint8Array.from({ length: n }, (_, i) => !(P.enBoxes(i * ds, -6) && q === (B.lado > 0 ? 0 : 1)) && lento(i) < 62 && P.kl[mod(i - 6, n)] * s < -.006 && W(q, i) > hw + (urb ? 1.3 : 6)); // gomas por fuera de las curvas
    for (let i = 0; i < n; i++) if (Uq[i] && !Uq[mod(i - 1, n)]) { let m = 0; while ((Uq[mod(i + m, n)] || Uq[mod(i + m + 3, n)]) && m < n - 1) m++; if (m > 3) cinta(i, m, j => { const e = urb ? .35 : .95; return [V(j, f(j) - s * e, Z(j) - .05), V(j, f(j) - s * e, Z(j) + 1.12), V(j, f(j), Z(j) + 1.12)]; }, mGo, 5).castShadow = true; }
  }
  muro(bi + 17, bn - 34, () => B.lado * (hw + 1.5), -.1, .95, conPared(lam({ color: '#d7dadd', map: acostar(T(lienzo(4, 4, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }))) }), 'hormigon', 'vec2(5.,1.05)*.46', 1.1), 5, true);

  // --- Instancias por zonas ---
  const inst = (geo, mat, L, som, tam = 340) => { const res = [], Q = new Map(); for (const q of L) { const k = Math.floor(q.x / tam) + ',' + Math.floor(q.y / tam); Q.has(k) ? Q.get(k).push(q) : Q.set(k, [q]); } const o = new THREE.Object3D(), c = new THREE.Color(); o.rotation.order = 'YXZ'; for (const G of Q.values()) { const m = new THREE.InstancedMesh(geo, mat, G.length); G.forEach((q, i) => { o.position.set(q.x, q.z, -q.y); o.rotation.set(0, q.r || 0, 0); o.scale.set(q.l, q.h, q.w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c || '#fff')); }); m.castShadow = !!som; m.receiveShadow = true; m.computeBoundingSphere(); E.add(m); res.push(m); } return res; };
  const gCa = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), gPl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), cajas = [], cj = (s, lat, y, l, h, w, c) => { const p = P.pos(s, lat); cajas.push({ x: p.x, y: p.y, z: p.z + y, r: p.r, l, h, w, c }); };
  // --- Meta, cajones, pórtico y carteles de frenada ---
  const tMeta = T(lienzo(32, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 8, j * 8, 8, 8); } }));
  { const p = P.pos(0, 0), o = new THREE.Mesh(new THREE.PlaneGeometry(1.6, hw * 2).rotateX(-Math.PI / 2), lam({ map: tMeta, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.position.set(p.x, p.z + .02, -p.y); o.rotation.y = p.r; o.receiveShadow = true; E.add(o); }
  const rayas = [], ry = (s, l, a, b) => { const p = P.pos(s, l); rayas.push({ x: p.x, y: p.y, z: p.z + .025, r: p.r, l: a, h: 1, w: b }); }; for (let k = 0; k < 24; k++) { const l = (k % 2 ? -1 : 1) * hw * .45; ry(-6.2 - k * 8, l, .16, 2.3); ry(-7 - k * 8, l + 1.15, 1.6, .12); ry(-7 - k * 8, l - 1.15, 1.6, .12); } inst(gPl, blanco, rayas);
  const mOsc = lam({ color: '#1b1d21' }), cartel = (s, y, h, txt, f, t) => { const p = P.pos(s, 0), tx = T(lienzo(1024, 96, (g, w, k) => { g.fillStyle = f; g.fillRect(0, 0, w, k); g.fillStyle = t; g.font = `800 66px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, k / 2 + 4, w - 60); })), m = new THREE.MeshLambertMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: noche ? .9 : .12 }), o = new THREE.Mesh(new THREE.BoxGeometry(.7, h, hw * 2 + 3.4), [mOsc, m, mOsc, mOsc, mOsc, mOsc]); o.position.set(p.x, p.z + y, -p.y); o.rotation.y = p.r; o.castShadow = true; E.add(o); for (const q of [1, -1]) cj(s, q * (hw + 1.35), -.3, .5, y + .3, .4, '#2a2d32'); };
  cartel(4, 6.3, 1.4, cfg.gp.toUpperCase(), '#14161a', '#fff');
  const luces = []; for (let i = 0; i < 5; i++) { const m = new THREE.MeshBasicMaterial({ color: '#2a0505' }), p = P.pos(3.55, (2 - i) * 1.1), o = new THREE.Mesh(new THREE.BoxGeometry(.3, .75, .75), [mOsc, m, mOsc, mOsc, mOsc, mOsc]); o.position.set(p.x, p.z + 5.15, -p.y); o.rotation.y = p.r; E.add(o); luces.push(m); }
  const frenadas = []; for (let i = 0; i < n; i++) { let m = i; while (P.vref[mod(m + 1, n)] < P.vref[mod(m, n)] - .05 && m - i < n / 3) m++; if (m - i > 8 && P.vref[i] - P.vref[mod(m, n)] > 17) frenadas.push([i, m]); if (m > i) i = m; }
  const tCar = [150, 100, 50].map(v => { const t = T(lienzo(128, 160, (g, w, h) => { g.fillStyle = '#f5f5f3'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202b'; g.fillRect(0, 0, w, 12); g.fillStyle = '#111'; g.font = `800 92px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, w / 2, h / 2 + 10, w - 10); })); return new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: noche ? .5 : .1 }); });
  for (const [a, m] of frenadas) { const sg = P.kl[mod(m, n)] > 0 ? -1 : 1; [150, 100, 50].forEach((d, k) => { const s = m * ds - 18 - d; if (s < a * ds - 60 || P.enBoxes(s, -30)) return; const w = W(sg > 0 ? 0 : 1, Math.round(s / ds)), p = P.pos(s, sg * (urb ? w + .1 : hw + 3.2)), o = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.25, 1), [mOsc, tCar[k], mOsc, mOsc, mOsc, mOsc]); o.position.set(p.x, p.z + (urb ? 1.9 : 1.05), -p.y); o.rotation.y = p.r; o.castShadow = true; E.add(o); }); }
  if (!urb) { const [a, m] = frenadas.reduce((x, y) => y[1] - y[0] > x[1] - x[0] ? y : x, [0, 0]); if (m) cartel(a * ds - 170, 6.4, 1.3, nomb, pal[0], pal[1]); }

  // --- Edificios reales: planta del mapa abierto, altura del mapa o estimada ---
  const luzV = noche ? 1 : 0, mF = [0, 1, 2, 3].map(t => { const m = T(fachada(t, false, noche)), o = { map: m, vertexColors: true, side: 2 }; if (noche) Object.assign(o, { emissive: '#fff', emissiveMap: T(fachada(t, true, true)), emissiveIntensity: .95 }); return t === 2 && !bajo ? new THREE.MeshStandardMaterial({ ...o, roughness: .25, metalness: .35 }) : conPared(new THREE.MeshLambertMaterial(o), t !== 2 && (t === 3 ? 'hormigon' : 'revoque'), 'vec2(12.,12.8)*.3', t === 3 ? 1.3 : 2); });
  const jF = mF.map(() => new Junta()), jT = new Junta(), jN = new Junta(), jP = new Junta(), jE = new Junta(), rejilla = new Map(), CR = 45, C = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; };
  const tonos = (T0 => T0[cfg.ambiente] || T0[noche ? 'noche' : A.arena ? 'arena' : 'pradera'])({ arena: ['#f6ead2', '#eadcc0', '#fff6e6', '#dccaa8', '#e8e4dc'], ciudad: ['#ffffff', '#fbe2c0', '#f6cfae', '#f3ead2', '#fff2da', '#eec3a2', '#e9e2d8'], noche: ['#5d566c', '#4b4757', '#6b5d50', '#4f5a69'], pradera: ['#ffffff', '#f0dcc0', '#e9e4da', '#d8c3ae', '#f4e7a8', '#cfe0e4', '#e2b79c'], bosque: ['#ffffff', '#f2e6d2', '#e2dccf', '#f0d9b8'] }).map(C);
  const techos = (T0 => T0[cfg.ambiente] || T0[noche ? 'noche' : A.arena ? 'arena' : 'pradera'])({ arena: ['#d8c7a4', '#cbbda0', '#b9b2a4'], ciudad: ['#b9694a', '#c07a58', '#c9c3b8', '#b8b2a6'], noche: ['#4a474e', '#57525a'], pradera: ['#a2684f', '#ad7358', '#8f8d88', '#a3a19b', '#93604c'], bosque: ['#956652', '#8d8f90', '#b3b5b5', '#a07058'] }).map(C), neon = ['#ff3fa4', '#ffb03a', '#43c8ff', '#b05cff', '#ff5038', '#fff2d0'];
  const anota = (r, m) => { for (let i = Math.floor(m[0] / CR); i <= Math.floor(m[1] / CR); i++) for (let j = Math.floor(m[2] / CR); j <= Math.floor(m[3] / CR); j++) { const k = i + ',' + j; rejilla.has(k) ? rejilla.get(k).push(r) : rejilla.set(k, [r]); } };
  const enEdif = (x, y) => (rejilla.get(Math.floor(x / CR) + ',' + Math.floor(y / CR)) || []).some(r => punto(r, x, y));
  /** Tribuna escalonada con público, techo y laterales. r: rumbo de la pista; el frente mira a -w. */
  const tribuna = (x, y, z, r, l, h, w, techo) => {
    const c = Math.cos(r), s = Math.sin(r), q = (a, b, k) => [x + c * a - s * b, z + k, -(y + s * a + c * b)], g = jP.de(x, y), e = jE.de(x, y), G = C('#c4c8cc'), Os = C('#7d8288'), N = (a, b, k) => [c * a - s * b, k, -(s * a + c * b)], a = l / 2, f = -w / 2, t = w / 2, k = Math.hypot(h, w);
    Junta.quad(g, q(-a, f, 1.4), q(a, f, 1.4), q(a, t, h), q(-a, t, h), N(0, -h / k, w / k), [0, 0, l / 14, k / 7], [1, 1, 1]);
    Junta.quad(e, q(-a, f, -12), q(a, f, -12), q(a, f, 1.4), q(-a, f, 1.4), N(0, -1, 0), [0, 0, 1, 1], C(pal[az() < .5 ? 0 : 1])); Junta.quad(e, q(a, t, -12), q(-a, t, -12), q(-a, t, h), q(a, t, h), N(0, 1, 0), [0, 0, 1, 1], G);
    for (const d of [1, -1]) { Junta.quad(e, q(d * a, f, -12), q(d * a, t, -12), q(d * a, t, h), q(d * a, f, 1.4), N(d, 0, 0), [0, 0, 1, 1], G); for (let u = -a; u <= a + .1; u += l / Math.max(2, Math.round(l / 12))) if (techo) Junta.quad(e, q(u, t - .3, h), q(u + .3, t - .3, h), q(u + .3, t - .3, h + 4.6), q(u, t - .3, h + 4.6), N(0, -1, 0), [0, 0, 1, 1], Os); }
    if (techo) { Junta.quad(e, q(-a, f + 1, h + 3.6), q(a, f + 1, h + 3.6), q(a, t + .5, h + 4.7), q(-a, t + .5, h + 4.7), [0, 1, 0], [0, 0, 1, 1], C('#f2f4f5')); Junta.quad(e, q(-a, f + 1, h + 3.1), q(a, f + 1, h + 3.1), q(a, f + 1, h + 3.75), q(-a, f + 1, h + 3.75), N(0, -1, 0), [0, 0, 1, 1], C(pal[0])); }
  };
  const especiales = ({ vegas: [[-983, 285, 60], [-78, 1260, 80]], montreal: [[-638, 1364, 45]], singapur: [[-101, -261, 60], [-384, -904, 180]] }[cfg.id] || []).map(q => [q[0] * P.esc, q[1] * P.esc, q[2]]);
  const grandes = mapa.edificios.filter(b => b[1] === 1).map(b => abrir(b, 2)).filter(r => Math.abs(area(r)) > 1500);
  for (const b of mapa.edificios) {
    const r = abrir(b, 2), m = marco(r), cx = (m[0] + m[1]) / 2, cy = (m[2] + m[3]) / 2; let h = b[0] / 10; if (especiales.some(e => (cx - e[0]) ** 2 + (cy - e[1]) ** 2 < e[2] ** 2 && (h > 90 || cfg.id !== 'vegas'))) continue;
    if (b[1] !== 1 && grandes.some(t => punto(t, cx, cy))) continue; // partes de una tribuna que ya se dibuja entera
    const S = area(r), N = r.length / 2; let z = 1e9, zM = -1e9; for (let i = 0; i < N; i += Math.ceil(N / 6)) { const q = alt(r[i * 2], r[i * 2 + 1]); z = Math.min(z, q); zM = Math.max(zM, q); } anota(r, m); if (b[1] !== 1) h = Math.max(h, zM - z + 2.6); // en laderas, que el techo no quede enterrado
    if (b[1] === 1) { // tribuna real: el menor rectángulo que la contiene
      let a = 0, mejor = 1e12, u0, u1, v0, v1; for (let i = 0; i < N; i++) { const j = (i + 1) % N, dx = r[j * 2] - r[i * 2], dy = r[j * 2 + 1] - r[i * 2 + 1]; if (Math.hypot(dx, dy) < 4) continue; const t = Math.atan2(dy, dx), C = Math.cos(t), D = Math.sin(t); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let q = 0; q < N; q++) { const u = C * r[q * 2] + D * r[q * 2 + 1], v = -D * r[q * 2] + C * r[q * 2 + 1]; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); } if (a1 - a0 >= b1 - b0 && (a1 - a0) * (b1 - b0) < mejor) { mejor = (a1 - a0) * (b1 - b0); a = t; u0 = a0; u1 = a1; v0 = b0; v1 = b1; } } if (mejor === 1e12) { u0 = v0 = 0; u1 = v1 = 0; } const c = Math.cos(a), s = Math.sin(a);
      const u = (u0 + u1) / 2; let v = (v0 + v1) / 2, x = c * u - s * v, y = s * u + c * v, d = 1e9, k = 0; vecinos(x, y, 130, (i, q) => { if (q < d) { d = q; k = i; } });
      const lg = u1 - u0, fr = -s * (P.x[k] - x) + c * (P.y[k] - y) > 0, choca = () => { for (let a = u0; a <= u1; a += 8) for (let b = v0; b <= v1; b += 4) if (alMuro(c * a - s * b, s * a + c * b) < .4) return true; return false; }; let invade = choca(); for (let q = 0; invade && q < 10; q++) { const po = v1 - v0 < 10; if (fr) { v1--; if (po) v0--; } else { v0++; if (po) v1++; } invade = choca(); } // si pisa la pista se achica de frente
      v = (v0 + v1) / 2; x = c * u - s * v; y = s * u + c * v; const w = v1 - v0;
      if (w > 5 && !invade && (lg < 170 || w < 85 && Math.abs(S) > lg * w * .38)) { // las muy largas van en tramos, así tienen público y techo como el resto
        const N2 = Math.max(1, Math.round(lg / 85)), te = lg >= 170 || w < 22 && az() < .55, W2 = Math.min(w, 34), v2 = v + (fr ? 1 : -1) * (w - W2) / 2; for (let q = 0; q < N2; q++) { const U = u0 + (q + .5) * lg / N2, X = c * U - s * (lg < 170 ? v : v2), Y = s * U + c * (lg < 170 ? v : v2); let kk = k, dd = 1e9; if (N2 > 1) vecinos(X, Y, 130, (i, q) => { if (q < dd) { dd = q; kk = i; } }); tribuna(X, Y, Math.max(z, d < 1e9 ? P.z[kk] - .5 : z), a + (fr ? Math.PI : 0), lg / N2 - (N2 > 1 ? 1.5 : 0), Math.max(6, Math.min(h, (lg < 170 ? w : W2) * .75)), lg < 170 ? w : W2, te); } continue; }
    }
    const t = cfg.id === 'vegas' ? (h > 34 ? (az() < .6 ? 2 : 1) : h < 14 ? 3 : 0) : monaco ? (h < 9 ? 0 : 1) : h > 60 ? 2 : S > 700 || S < -700 ? 3 : h > 22 ? 1 : 0, j = jF[t].de(cx, cy), col = tonos[az() * tonos.length | 0], sg = S > 0 ? 1 : -1, u0 = Math.floor(az() * 8) / 4, vv = Math.floor(az() * 4) / 4; let u = u0;
    for (let i = 0; i < N; i++) { const a = sg > 0 ? i : N - 1 - i, k = sg > 0 ? (i + 1) % N : (N - 2 - i + N) % N, xa = r[a * 2], ya = r[a * 2 + 1], xb = r[k * 2], yb = r[k * 2 + 1], d = Math.hypot(xb - xa, yb - ya); if (d < .1) continue; const no = [(yb - ya) / d, 0, (xb - xa) / d], du = Math.max(1, Math.round(d / 3)) / 4;
      const e = noche && h > 34 ? 1.6 : 1; Junta.quad(j, [xa, z - 2, -ya], [xb, z - 2, -yb], [xb, z + h, -yb], [xa, z + h, -ya], no, [u * e, vv - 2 / 12.8, (u + du) * e, vv + h / 12.8 * e], col); u += du;
      if (noche && h > 30) { const c = C(neon[(cx * 7 + cy | 0) % 6 + ((cx * 7 + cy | 0) < 0 ? 5 : 0)] || neon[0]).map(q => q * 2.6); Junta.quad(jN.de(cx, cy), [xa + no[0] * .3, z + h - 2.2, -ya + no[2] * .3], [xb + no[0] * .3, z + h - 2.2, -yb + no[2] * .3], [xb + no[0] * .3, z + h, -yb + no[2] * .3], [xa + no[0] * .3, z + h, -ya + no[2] * .3], no, [0, 0, 1, 1], c); } }
    const te = h > 24 || (!monaco && Math.abs(S) > 600) ? C(noche ? '#3a383e' : ['#aaa69f', '#c3c3bf', '#8f9496'][az() * 3 | 0]) : techos[az() * techos.length | 0], g = jT.de(cx, cy), pt = Array.from({ length: N }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1])); for (const f of THREE.ShapeUtils.triangulateShape(pt, [])) for (const i of f) { g.p.push(r[i * 2], z + h, -r[i * 2 + 1]); g.n.push(0, 1, 0); g.u.push(0, 0); g.c.push(...te); }
  }
  // Tribunas agregadas en la recta y las frenadas, donde el mapa deja lugar
  const lugares = [], ponerT = (s, lado, l, w = 14) => { const q = lado > 0 ? 0 : 1, i = mod(Math.round(s / ds), n), d = W(q, i) + 2.5 + w / 2, p = P.pos(s, lado * d); for (const [a, b] of [[0, 0], [-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5], [0, .5], [-.25, 0], [.25, 0]]) { const c = Math.cos(p.r), z = Math.sin(p.r), x = p.x + c * a * l - z * b * w, y = p.y + z * a * l + c * b * w; if (alMuro(x, y) < .8 || enEdif(x, y) || mares.some(m => en(m, x, y)) || lugares.some(o => (x - o[0]) ** 2 + (y - o[1]) ** 2 < o[2] ** 2)) return; } lugares.push([p.x, p.y, l * .5 + 3]); tribuna(p.x, p.y, Math.max(P.z[i], alt(p.x, p.y)) - .3, p.r + (lado > 0 ? 0 : Math.PI), l, 9 + (az() * 3 | 0), w, az() < .5); };
  for (let s = B.ini; s < B.fin + 60; s += 46) ponerT(s, -B.lado, 42); for (const [, m] of frenadas) for (const [a, l] of [[-70, 36], [-20, 30], [40, 30], [85, 34]]) for (const q of [1, -1]) if (az() < (urb ? .75 : .5)) ponerT(m * ds + a, q, l);

  // --- Edificio de boxes ---
  const garajes = [], mb = Math.min(15, (B.fin - B.ini - 130) / 11); for (let k = 0; k < 12; k++) garajes.push((B.ini + B.fin) / 2 + 6 + (5 - k) * mb);
  // --- Personas, columnas y demás instancias ---
  const uT = { value: 0 }, gPe = figura(false), gente = [], persona = (s, lat, c, r) => { const p = P.pos(s, lat); gente.push({ x: p.x, y: p.y, z: p.z, r: r ?? az() * 6.28, l: 1, h: .95 + az() * .1, w: 1, c }); };
  for (let i = 0; i < n; i += Math.round(220 / ds)) for (const q of [az() < .5 ? 0 : 1]) { const s = q ? -1 : 1; if (P.enBoxes(i * ds, -20)) continue; persona(i * ds, s * (W(q, i) + .9), '#ff7a1a'); persona(i * ds + 1.6, s * (W(q, i) + 1), '#ff7a1a'); const p = P.pos(i * ds - 3, s * (W(q, i) + .5)); cajas.push({ x: p.x, y: p.y, z: p.z + 1.2, r: p.r, l: .2, h: 1.1, w: 1.3, c: '#15171a' }); }
  E.userData.garajes = EQ => {
    const b = [], osc = []; garajes.forEach((s, k) => {
      if (!EQ[k]) return;
      const col = EQ[k].color, lt = d => B.lado * (hw + d), p = P.pos(s, lt(17.6)), it = (lat, y, l, h, w, c, L = b) => { const q = P.pos(s, lt(lat)); L.push({ x: q.x, y: q.y, z: p.z + y, r: p.r, l, h, w, c }); };
      it(17.8, 0, mb + .05, 4.4, 9, '#dfe2e5'); it(17.8, 4.4, mb + .05, 3.8, 8.4, noche ? '#4a5666' : '#6d8292'); it(17.4, 8.2, mb + .05, .45, 11.5, '#f1f3f4'); it(13.2, 4.25, mb + .05, .3, 1.2, '#f1f3f4'); it(13.25, 0, mb * .8, 3.5, .15, '#16181c'); it(13.15, 3.5, mb * .8, .12, .3, '#eef6ff', osc);
      const t = T(lienzo(512, 64, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); const l = new THREE.Color(col).getHSL({}).l; g.fillStyle = l > .55 ? '#111' : '#fff'; g.font = `800 46px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(EQ[k].nombre.toUpperCase(), w / 2, h / 2 + 3, w - 30); })), o = new THREE.Mesh(new THREE.PlaneGeometry(mb * .92, .85), new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: noche ? .8 : .15, side: 2 })), q = P.pos(s, lt(12.55)); o.position.set(q.x, q.z + 4.85, -q.y); o.rotation.y = q.r + (B.lado > 0 ? 0 : Math.PI); E.add(o);
      for (let i = 0; i < 5; i++) persona(s + (i - 2) * 1.5, lt(12.4 + (i % 2) * .4), col, p.r + (B.lado > 0 ? Math.PI / 2 * 3 : Math.PI / 2)); it(2.3, 0, 3.4, 1.5, .9, '#23262b'); it(2.3, 2.3, 3.6, .12, 1.7, col); for (const d of [-1.5, 1.5]) { const u = P.pos(s + d, lt(2.4)); b.push({ x: u.x, y: u.y, z: p.z + 1.4, r: p.r, l: .1, h: .95, w: .1, c: '#555' }); }
    });
    inst(gCa, new THREE.MeshLambertMaterial(), b, true); inst(gCa, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(noche ? 3 : 1) }), osc); inst(gPe, matPersona(uT), gente, true, 200);
  };
  // --- Árboles ---
  {
    const tr = [[], [], []], sirve = (x, y) => alMuro(x, y) > 3 && !enEdif(x, y) && !lugares.some(o => (x - o[0]) ** 2 + (y - o[1]) ** 2 < (o[2] + 2) ** 2) && !mares.some(m => en(m, x, y)), pon = (x, y, k, h) => { if (sirve(x, y)) tr[k].push({ x, y, z: alt(x, y) - .4, r: az() * 6.28, l: h, h, w: h, c: new THREE.Color().setHSL(.13 + az() * .13, noche ? .1 : .35, noche ? .5 : .74 + az() * .2) }); };
    const tipo = () => cfg.id === 'vegas' ? 2 : A.palma ? (A.palma === 1 || az() < A.palma ? 2 : 0) : monaco ? (az() < .55 ? 2 : 0) : cfg.id === 'suzuka' ? (az() < .5 ? 1 : 0) : az() < .1 ? 1 : 0, al = k => k === 2 ? 9 + az() * 5 : k ? 12 + az() * 8 : 9 + az() * 8;
    for (let i = 0; i < mapa.arboles.length; i += 2) if (!bajo || i % 4 === 0) { const k = tipo(); pon(mapa.arboles[i], mapa.arboles[i + 1], k, al(k)); }
    const paso = bajo ? 17 : 10; for (const q of abre(mapa.bosque)) for (let x = q.m[0]; x < q.m[1]; x += paso) for (let y = q.m[2]; y < q.m[3]; y += paso) { const a = x + az() * paso, b = y + az() * paso; if (!en(q, a, b)) continue; const d = alMuro(a, b, 330); if (d > 320 || (d > 110 && az() < .55)) continue; const k = monaco ? 0 : tipo(); pon(a, b, k, al(k) * (d > 110 ? 1.35 : 1)); }
    const ex = (urb ? 0 : A.arena ? 90 : cfg.id === 'interlagos' ? 420 : cfg.ambiente === 'seco' ? 460 : cfg.id === 'zandvoort' ? 160 : 700) * (bajo ? .5 : 1); for (let q = 0; q < ex; q++) { const i = az() * n | 0, s = az() < .5 ? 1 : -1, p = P.pos(i * ds, s * (W(s > 0 ? 0 : 1, i) + 6 + az() ** 1.6 * 110)), k = tipo(); if (!P.enBoxes(i * ds, -60)) pon(p.x, p.y, k, al(k)); }
    const mTr = () => conViento(new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), uT, .012), mA = mTr(); // cerca de la pista van los detallados
    for (let k = 0; k < 3; k++) { const c = [[], []], l = []; for (const t of tr[k]) !bajo && alMuro(t.x, t.y, 60) < 42 ? c[az() * 2 | 0].push(t) : l.push(t); inst(arbol(k, true), mA, l, true, 420); c.forEach((L, v) => inst(arbol(k, false, v), mA, L, true, 340)); }
    E.userData.arboles = tr.map(t => t.length);
  }
  // --- Borde de pista: pasto, arbustos, público, fotógrafos y banderas ---
  const cercanos = [], vivos = (L, d) => { for (const m of L) cercanos.push([m, d]); };
  {
    const ps = [], ar = [], cP = new THREE.Color(A.pasto), H = {}; cP.getHSL(H);
    if (!urb && !A.arena) { const paso = bajo ? 4 : .85; for (let s = 0; s < P.L; s += paso) for (const q of [1, -1]) { // más tupido contra el muro, ralo cerca del asfalto
      const k = q > 0 ? 0 : 1, i = mod(Math.round(s / ds), n), w = W(k, i); if (P.enBoxes(s, -30) && q === B.lado) continue; for (let j = 0; j < (bajo ? 4 : 9); j++) { const den = Math.sin(s * .045 + q) + Math.sin(s * .013 + j), l = j === 0 ? w - .15 - az() ** 2 * 1.6 : j === 1 ? w + .5 + az() * 5 : j === 2 ? w - .2 - az() * 3.2 : hw + 1.5 + az() ** 1.5 * Math.min(13, Math.max(0, w - hw - 1.8)); if (j >= 3 ? den < -.5 + az() * 1.2 : az() > .68 + den * .2) continue; if (l < w && P.superficie(i, q * l) !== 1) continue; if (l > w && l > P.libre[k][i] - 1) continue; const p = P.pos(s + az(), q * l), h = j >= 3 ? .13 + az() * .2 : j === 2 ? .22 + az() * .26 : .38 + az() * .5, z = l > w ? alt(p.x, p.y) - .06 : p.z - .05; if (l > w && (puente(i) || Math.abs(z - p.z) > 1.3)) continue;
        ps.push({ x: p.x, y: p.y, z, r: az() * 6.28, l: h * 1.5, h, w: h * 1.5, c: new THREE.Color().setHSL(H.h - az() * .08, .36 + az() * .2, .3 + az() * .17) }); } }
      for (let q = 0; q < (bajo ? 120 : 520); q++) { const i = az() * n | 0, g = az() < .5 ? 1 : -1, l = W(g > 0 ? 0 : 1, i) + 3.5 + az() * 9, p = P.pos(i * ds, g * l), h = .9 + az() * 1.5; if (P.enBoxes(i * ds, -40) || alMuro(p.x, p.y) < 2.6 || enEdif(p.x, p.y) || lugares.some(o => (p.x - o[0]) ** 2 + (p.y - o[1]) ** 2 < (o[2] + 2) ** 2)) continue; ar.push({ x: p.x, y: p.y, z: alt(p.x, p.y) - .15, r: az() * 6.28, l: h * 1.2, h, w: h * 1.2, c: new THREE.Color().setHSL(.16 + az() * .1, .3, .75 + az() * .2) }); } }
    vivos(inst(mata(bajo ? 5 : 7), conViento(new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), uT, .16), ps, false, 110), bajo ? 45 : 100); inst(mataCopa(), new THREE.MeshLambertMaterial({ vertexColors: true }), ar, true, 260);
    // grupos de público detrás del alambrado, sobre todo donde se frena
    const fe = [], qu = [], ro = ['#d9363e', '#f4f4f2', '#f2c230', '#2f7fd6', '#e87722', '#1f9c7a', '#7d4fc0', '#22262c', ...cfg.id === 'monza' ? ['#d9363e', '#d9363e', '#d9363e'] : cfg.id === 'interlagos' ? ['#f2d230', '#2f9c4a', '#f2d230'] : []], bs = [], bm = [];
    const grupo = (s0, q, N) => { const g = []; for (let j = 0; j < N; j++) { const s = s0 + (az() - .5) * N * 1.15, k = q > 0 ? 0 : 1, i = mod(Math.round(s / ds), n), p = P.pos(s, q * (W(k, i) + 1.7 + az() * 2.6)); if (P.enBoxes(s, -30) || puente(i) || alt(p.x, p.y) - p.z < -2.7 || alt(p.x, p.y) - p.z > .7 || P.libre[k][i] < W(k, i) + 4.5 || alMuro(p.x, p.y) < 1.2 || enEdif(p.x, p.y) || mares.some(m => en(m, p.x, p.y)) || lugares.some(o => (p.x - o[0]) ** 2 + (p.y - o[1]) ** 2 < o[2] ** 2)) continue; g.push({ x: p.x, y: p.y, z: p.z, r: p.r + (q > 0 ? -Math.PI / 2 : Math.PI / 2) + (az() - .5) * .7, l: 1, h: .9 + az() * .16, w: 1, c: ro[az() * ro.length | 0] }); }
      for (const p of g) { (az() < .62 ? fe : qu).push(p); gradas.push({ x: p.x, y: p.y, z: p.z - 3, r: p.r, l: 1.9, h: 3, w: 1.9, c: noche ? '#55515c' : urb ? '#b5ada0' : '#7f8a52' }); } if (g.length > 4) { const p = g[0], d = az() * ro.length | 0; bm.push({ x: p.x, y: p.y, z: p.z, l: .06, h: 5.2, w: .06, c: '#d8dadc' }); bs.push({ x: p.x, y: p.y, z: p.z + 4.5, r: az() * 6.28, l: 1, h: 1, w: 1, c: ro[d] }); } }, gradas = [];
    for (const [, m] of frenadas) for (const a of [-95, -55, -5, 28, 62, 105]) for (const q of [1, -1]) if (az() < (bajo ? .3 : .75)) grupo(m * ds + a, q, 7 + az() * 9 | 0); for (let s = 40; s < P.L; s += bajo ? 420 : 150) grupo(s + az() * 80, az() < .5 ? 1 : -1, 5 + az() * 8 | 0);
    vivos(inst(figura(true), matFesteja(uT), fe, true, 260), 230); vivos(inst(gPe, matPersona(uT), qu, true, 260), 230); inst(gCa, new THREE.MeshLambertMaterial(), gradas, false); inst(gCa, new THREE.MeshLambertMaterial(), bm); inst(bandera(), matBandera(uT), bs, true);
    // cinta de seguridad con estacas del lado de afuera del alambrado
    if (!urb) { const tC = T(lienzo(64, 16, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = PIANOS[cfg.id] || '#d3222c'; g.fillRect(0, 0, w / 2, h); })), mC = lam({ map: acostar(tC) }), es = []; for (const [, m] of frenadas) for (const q of [0, 1]) { const sg = q ? -1 : 1, i0 = m - Math.round(100 / ds), N = Math.round(210 / ds); let ok = true; for (let i = i0; i <= i0 + N; i++) if (P.enBoxes(i * ds, -30) || P.libre[q][mod(i, n)] < W(q, i) + 2 || puente(i)) ok = false; if (!ok) continue; const f = i => sg * (W(q, i) + 1.15); cinta(i0, N, i => [V(i, f(i), Z(i) + .92 - .1 * (i % 2)), V(i, f(i), Z(i) + 1.02 - .1 * (i % 2))], mC, 1.4); for (let i = i0; i <= i0 + N; i += 2) { const [x, y, z] = V(i, f(i), Z(i)); es.push({ x, y: -z, z: y - .5, l: .07, h: 1.6, w: .07, c: '#8a6a48' }); } } inst(gCa, new THREE.MeshLambertMaterial(), es); }
    E.userData.borde = { pasto: ps.length, publico: fe.length + qu.length };
  }
  // --- Detalles propios ---
  if (monaco) {
    const a = Math.round(mod(cfg.tunel[0] - cfg.inicio, P.L) / ds), m = Math.round((cfg.tunel[1] - cfg.tunel[0]) / ds), mT = lam({ color: '#b9aa90', emissive: '#53452e' }), mP = lam({ color: '#d8c8ac' }), M = (q, i) => (q ? -1 : 1) * P.muro[q][mod(i, n)], bo = q => q ? -1 : 1;
    cinta(a, m, i => [V(i, M(0, i) + .3, Z(i) + 5.6), V(i, M(1, i) - .3, Z(i) + 5.6)], mT); cinta(a, m, i => [V(i, M(0, i) + 4, Z(i) + 7), V(i, M(1, i) - 4, Z(i) + 7)], mP).castShadow = true;
    for (const q of [0, 1]) { cinta(a, m, i => [V(i, M(q, i) + bo(q) * .2, Z(i)), V(i, M(q, i) + bo(q) * .2, Z(i) + 5.6)], mT); cinta(a, m, i => [V(i, M(q, i) + bo(q) * 4, Z(i) - 2), V(i, M(q, i) + bo(q) * 4, Z(i) + 7)], mP); }
    for (const i of [a, a + m]) { cj(i * ds, 0, 5.55, .4, 1.5, 21, '#cdbb9b'); for (const q of [1, -1]) cj(i * ds, q * (hw + 4), -.2, .4, 7.1, 4, '#cdbb9b'); }
    const L = []; for (let i = a + 2; i < a + m - 1; i += 3) for (const q of [1, -1]) { const p = P.pos(i * ds, q * 3.4); L.push({ x: p.x, y: p.y, z: p.z + 5.45, r: p.r, l: 3.4, h: .1, w: .45 }); } inst(gCa, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.4, 2.3) }), L);
    for (const q of abre(mapa.muelles)) { const r = q.r[0], pt = Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1])), o = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pt), { depth: 4, bevelEnabled: false }).rotateX(-Math.PI / 2), lam({ color: '#c3bdb0' })); if (alMuro((q.m[0] + q.m[1]) / 2, (q.m[2] + q.m[3]) / 2) < 1) continue; o.position.y = -2.4; o.receiveShadow = true; E.add(o); }
    // yates amarrados
    const gY = (() => { const p = [], c = [], q = (x, y, z, w, h, d, col, pr = 0) => { const g = new THREE.BoxGeometry(w, h, d, 6, 1, 1).toNonIndexed(), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w + .5; if (pr) a.setZ(i, a.getZ(i) * (u > .55 ? 1 - ((u - .55) / .45) ** 1.6 * .96 : 1) * (a.getY(i) < 0 ? .72 : 1)); a.setXYZ(i, a.getX(i) + x + (pr && a.getY(i) > 0 ? u * .04 : 0), a.getY(i) + y, a.getZ(i) + z); } p.push(...a.array); const k = C(col); for (let i = 0; i < a.count; i++) c.push(...k); }; q(0, .06, 0, 1, .13, .24, '#fff', 1); q(-.08, .16, 0, .56, .07, .18, '#fff'); q(-.07, .165, 0, .565, .03, .183, '#1d2730'); q(-.13, .225, 0, .36, .06, .14, '#fff'); q(-.125, .23, 0, .365, .025, .143, '#1d2730'); q(-.2, .285, 0, .16, .05, .02, '#eee'); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })(), ya = [];
    for (let q = 0; q < 6000 && ya.length < 110; q++) { const i = az() * n | 0, p = P.pos(i * ds, W(0, i) + 22 + az() * 190), l = 12 + az() ** 2 * 34; if (!mares.some(m => en(m, p.x, p.y)) || alMuro(p.x, p.y) < l * .5 + 5 || enEdif(p.x, p.y) || ya.some(o => (o.x - p.x) ** 2 + (o.y - p.y) ** 2 < ((o.l + l) * .36) ** 2)) continue; ya.push({ x: p.x, y: p.y, z: .3, r: Math.round(p.r * 2) / 2 + Math.PI / 2, l, h: l * .8, w: l, c: az() < .85 ? '#fff' : '#9fb0bf' }); }
    inst(gY, new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), ya, true);
  }
  if (cfg.id === 'suzuka') { // vuelta al mundo del parque, ubicación aproximada
    let p = { x: 120 * P.esc, y: 330 * P.esc }; const r = 25, g = new THREE.Group(), mB = lam({ color: '#f4f6f8' });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, .5, 6, 48), mB)); for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(r, .22, .22), mB); b.position.set(Math.cos(t) * r / 2, Math.sin(t) * r / 2, 0); b.rotation.z = t; g.add(b); const c = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), lam({ color: ['#e4312b', '#f6b81a', '#2c8de0', '#35a853'][i % 4] })); c.position.set(Math.cos(t) * r, Math.sin(t) * r, 0); g.add(c); }
    const h = new THREE.Group(); h.add(g); for (const q of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1, 34, 1), mB); b.position.set(q * 8, -14, 0); b.rotation.z = q * .5; h.add(b); } h.position.set(p.x, alt(p.x, p.y) + 29, -p.y); h.rotation.y = .6; E.add(h); E.userData.rueda = g;
  }
  if (cfg.id === 'monza') { // puente del viejo óvalo peraltado, ubicación aproximada
    const p = P.pos(3050, 0), g = new THREE.Group(); for (const [y, w, d, z] of [[6.4, 11, 74, 0], [7.4, .5, 74, 5.4], [7.4, .5, 74, -5.4]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, y > 7 ? 1.2 : 1, d), horm); o.position.set(z, y, 0); o.castShadow = o.receiveShadow = true; g.add(o); } for (const q of [1, -1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(11, 9, 10), horm); o.position.set(0, 1.6, q * 32); o.castShadow = true; g.add(o); } g.position.set(p.x, p.z, -p.y); g.rotation.y = p.r + .22; E.add(g);
  }
  { // hitos en su lugar real (Overture Maps); las formas son una versión simplificada
    const e = P.esc, pon = (g, m, x, y, z, r = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x * e, alt(x * e, y * e) + z, -y * e); o.rotation.y = r; E.add(o); return o; }, luz = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), caja = (l, h, w) => new THREE.BoxGeometry(l, h, w), H = {
      singapur() { // Singapore Flyer y Marina Bay Sands
        const w = new THREE.Group(), m = luz('#8fa8ff', 1.6); w.add(new THREE.Mesh(new THREE.TorusGeometry(74, .9, 6, 72), m)); for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283, c = new THREE.Mesh(caja(6, 3.4, 3.4), luz('#e8f0ff', 1.1)), b = new THREE.Mesh(caja(74, .18, .18), m); c.position.set(Math.cos(t) * 77, Math.sin(t) * 77, 0); c.rotation.z = t; b.position.set(Math.cos(t) * 37, Math.sin(t) * 37, 0); b.rotation.z = t; w.add(c, b); }
        w.position.set(-101 * e, alt(-101 * e, -261 * e) + 90, 261 * e); w.rotation.y = 1.1; E.add(w); E.userData.rueda = w; for (const q of [1, -1]) pon(caja(1.6, 92, 1.6), lam({ color: '#c9ccd8' }), -101 + q * 6, -261 + q * 12, 44);
        const f = mF[2]; for (const [x, y] of [[-441, -1006], [-384, -904], [-353, -806]]) { const g = caja(26, 193, 62), c = new Float32Array(g.attributes.position.count * 3).fill(1.5), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * 15); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); pon(g, f, x, y, 96, -.35); } const d = pon(new THREE.CylinderGeometry(21, 14, 11, 24).scale(1, 1, 8), luz('#f4e3c0', .9), -396, -905, 199, -.35); d.name = 'terraza';
      },
      baku() { for (const [x, y, h] of [[-2239, -1503, 182], [-2327, -1418, 165], [-2262, -1341, 161]]) pon(new THREE.SphereGeometry(1, 20, 14).scale(17, h * .62, 27), new THREE.MeshStandardMaterial({ color: '#6fa3c4', roughness: .2, metalness: .5 }), x, y, h * .38, x); },
      bahrein() { const m = lam({ color: '#cdb893' }), v = luz('#ffd9a0', 1.3); pon(new THREE.CylinderGeometry(9, 12, 46, 20), m, 101, 411, 22); for (const z of [30, 36, 42]) pon(new THREE.CylinderGeometry(12.5, 12.5, 2.6, 20), v, 101, 411, z); for (const z of [33, 39, 46]) pon(new THREE.CylinderGeometry(13.5, 13.5, 1.6, 20), m, 101, 411, z); pon(new THREE.ConeGeometry(14, 8, 20), m, 101, 411, 51); },
      montreal() { const g = new THREE.IcosahedronGeometry(38, 3); pon(g, new THREE.MeshBasicMaterial({ color: '#e9eef2', wireframe: true }), -638, 1364, 24); pon(new THREE.IcosahedronGeometry(37.6, 3), new THREE.MeshLambertMaterial({ color: '#bcd2de', transparent: true, opacity: .28, depthWrite: false }), -638, 1364, 24); },
      spielberg() { const m = lam({ color: '#8a4a28' }), g = new THREE.Group(), q = (l, h, w, x, y, z, r = 0) => { const o = new THREE.Mesh(caja(l, h, w), m); o.position.set(x, y, z); o.rotation.z = r; o.castShadow = true; g.add(o); }; const a = new THREE.Mesh(new THREE.TorusGeometry(17, .8, 8, 40, Math.PI), lam({ color: '#c9ccd0' })); g.add(a);
        q(11, 5, 4, 0, 11, 0, .22); q(5, 6, 4.4, 5, 12.8, 0, .1); q(3.6, 3, 2.6, 9, 11.4, 0, -.5); for (const w of [1.4, -1.4]) { q(1, 7, 1, -5, 6.6, w, -.25); q(1, 6, 1, 5.5, 7.6, w, .5); q(2.6, .5, .5, 10.6, 13.8, w, .8); } q(5, .5, .5, -8, 12, 0, -.6); g.position.set(-304 * e, alt(-304 * e, 358 * e) - 1, -358 * e); g.rotation.y = -.5; E.add(g); },
      yas() { const g = new THREE.SphereGeometry(1, 40, 10, 0, 6.283, 0, Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: '#c9a9e8', wireframe: true, transparent: true, opacity: .75 }); for (const [x, y, l] of [[10, -262, 62], [62, -338, 62]]) pon(g.clone().scale(l, 13, 30), m, x, y, 24, -.95); },
      shanghai() { const m = lam({ color: '#e6e9ec' }), r = lam({ color: '#b5202a' }); for (const s of [-185, 125]) { const p = P.pos(s, 0), g = new THREE.SphereGeometry(1, 32, 10).scale(17, 3.4, 78); pon(g, m, p.x / e, p.y / e, 30, p.r).castShadow = true; for (const l of [58, -58]) { const q = P.pos(s, l); pon(caja(9, 44, 9), r, q.x / e, q.y / e, 8, p.r); } } },
    };
    H[cfg.id]?.();
  }
  let chorros = null;
  if (cfg.id === 'vegas') {
    const e = P.esc, tS = T(lienzo(1024, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#ff7a1a'); d.addColorStop(.35, '#ff2f92'); d.addColorStop(.7, '#5b2bff'); d.addColorStop(1, '#13c7ff'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalAlpha = .25; g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 46, 0, 7); g.fill(); } g.globalAlpha = .18; g.fillStyle = '#000'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); }));
    const o = new THREE.Mesh(new THREE.SphereGeometry(78, 48, 32), new THREE.MeshBasicMaterial({ map: tS, color: new THREE.Color(1.5, 1.5, 1.5) })); o.position.set(-78 * e, alt(-78 * e, 1260 * e) + 34, -1260 * e); E.add(o); E.userData.esfera = o;
    // Torre Eiffel de 165 m: cuatro patas reticuladas que se juntan
    const tE = T(lienzo(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#d9a24a'; g.lineWidth = 6; g.strokeRect(2, 2, 60, 60); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); })), mE = new THREE.MeshBasicMaterial({ map: tE, alphaTest: .4, side: 2, color: new THREE.Color(1.6, 1.4, 1.1) }), q = { p: [], n: [], u: [], c: [] }, zE = alt(-983 * e, 285 * e), rad = y => 33 * Math.pow(1 - y / 172, 2.1) + 1.2, gro = y => Math.max(1.2, 12 * (1 - y / 95));
    for (let y = 0; y < 162; y += 9) for (const a of [1, -1]) for (const b of [1, -1]) for (const [u, v] of [[1, 0], [0, 1]]) { const f = (Y, d) => { const R = rad(Y), g = gro(Y); return [a * (R - (u ? d * g : 0)), Y, b * (R - (v ? d * g : 0))]; }; Junta.quad(q, f(y, 0), f(y, 1), f(y + 9, 1), f(y + 9, 0), [0, 1, 0], [0, 0, 1, 1], [1, 1, 1]); }
    const gE = new THREE.BufferGeometry(); gE.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); gE.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); const tw = new THREE.Mesh(gE, mE); tw.position.set(-983 * e, zE, -285 * e); E.add(tw); for (const [y, w] of [[36, 50], [72, 26], [150, 7]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, w), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc870').multiplyScalar(1.5) })); b.position.set(-983 * e, zE + y, -285 * e); E.add(b); }
    // High Roller: rueda de 168 m
    const hr = new THREE.Group(), mH = new THREE.MeshBasicMaterial({ color: new THREE.Color('#c04bff').multiplyScalar(2) }); hr.add(new THREE.Mesh(new THREE.TorusGeometry(77, 1.1, 6, 72), mH)); for (let i = 0; i < 28; i++) { const t = i / 28 * 6.283, c = new THREE.Mesh(new THREE.SphereGeometry(3.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe3ff' })); c.position.set(Math.cos(t) * 80, Math.sin(t) * 80, 0); hr.add(c); if (i % 4 === 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(77, .3, .3), mH); b.position.set(Math.cos(t) * 38, Math.sin(t) * 38, 0); b.rotation.z = t; hr.add(b); } } hr.position.set(-629 * e, alt(-629 * e, 855 * e) + 86, -855 * e); hr.rotation.y = Math.PI / 2; E.add(hr); E.userData.rueda = hr;
    // Fuentes del Bellagio
    const F = []; for (let i = 0; i < 90; i++) { const t = i / 90 * 6.283, x = -1149 * e + Math.cos(t) * 62, y = 320 * e + Math.sin(t) * 38; F.push([x, y]); } const lg = lagos.find(l => en(l, -1149 * e, 320 * e)), zf = lg ? lg.z : alt(-1149 * e, 320 * e); chorros = new THREE.InstancedMesh(new THREE.ConeGeometry(.9, 1, 6, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#dfefff', transparent: true, opacity: .55, depthWrite: false }), F.length); chorros.userData = { F, z: zf }; chorros.frustumCulled = false; E.add(chorros);
  }
  if (noche) { const mL = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.8, 7.4) }), c2 = []; for (let i = 0; i < n; i += 14) { const s = (i / 14) % 2 ? 1 : -1, q = W(s > 0 ? 0 : 1, i); cj(i * ds, s * (q + .7), 0, .25, 10, .25, '#3b3b42'); const p = P.pos(i * ds, s * (q - .8)); c2.push({ x: p.x, y: p.y, z: p.z + 9.9, r: p.r, l: .9, h: .2, w: 3.2 }); } inst(gCa, mL, c2); }
  // --- Volcar lo acumulado ---
  jF.forEach((j, i) => j.mallas(mF[i], E, 2)); jT.mallas(conDetalle(new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), .7, { fa: 'tejas', fb: 'hormigon' }, 'diffuseColor.rgb*=mix(4.*texture2D(fb,vW.xz*.25).rgb,4.*texture2D(fa,vW.xz*.3).rgb,smoothstep(1.5,2.1,b.r/max(b.b,.01)));'), E, 1); jN.mallas(new THREE.MeshBasicMaterial({ vertexColors: true, side: 2 }), E, 0); jP.mallas(conHinchada(lam({ map: T(publico()), vertexColors: true, emissive: noche ? '#2a2630' : '#000' }), uT), E, 1); jE.mallas(lam({ vertexColors: true }), E, 2);
  inst(gCa, new THREE.MeshLambertMaterial(), cajas, true);

  // --- Ayuda: trazada ideal ---
  const col = i => { const j = mod(i, n), d = P.vref[mod(j + 3, n)] - P.vref[j]; return d < -1.1 ? [1, .06, .04] : d < -.25 || P.vref[j] < P.vref[mod(j + 12, n)] - 60 ? [1, .6, .03] : [.05, .75, .2]; };
  const tG = T(lienzo(32, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 26); g.lineTo(w / 2, 50); g.lineTo(w, 26); g.lineTo(w, 8); g.lineTo(w / 2, 32); g.lineTo(0, 8); g.fill(); }));
  const guia = cinta(0, n, i => { const j = mod(i, n), l = P.linea[j]; return [V(i, l + .4, Z(i) + .025), V(i, l - .4, Z(i) + .025)]; }, new THREE.MeshBasicMaterial({ map: tG, vertexColors: true, transparent: true, opacity: .6, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 4, i => { const c = col(i); return { color: [...c, ...c] }; }); guia.visible = trazada; guia.renderOrder = 2;

  // --- Lluvia, partículas y huellas ---
  const NG = bajo ? 700 : 1800, pl = new Float32Array(NG * 6), gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(pl, 3)); const go = Array.from({ length: NG }, () => [Math.random() * 40 - 20, Math.random() * 16, Math.random() * 40 - 20]);
  const mLl = new THREE.LineBasicMaterial({ color: '#cfdbe6', transparent: true, opacity: .4 }), ll = new THREE.LineSegments(gl, mLl); ll.frustumCulled = false; ll.visible = false; E.add(ll);
  const pt = crearParticulas(bajo ? 260 : 900), hue = crearHuellas(bajo ? 300 : 1000); E.add(pt, hue); const uCam = new THREE.Vector3(), O3 = new THREE.Object3D();
  const rueda = (a, x, z) => { const c = Math.cos(a.r), s = Math.sin(a.r); return [a.x + c * x + s * z, a.z + .03, -(a.y + s * x - c * z)]; }, polvo = [.42, .34, .22], tierra = [.2, .22, .1], blan = [.75, .77, .8];
  const vCam = new THREE.Vector3();
  return {
    escena: E, alt, luces, guia, sol, particulas: pt,
    /** Chispas por golpe o por tocar el piso. */
    chispas(a, k = 12, lat = 0) { const v = Math.max(a.v, 5); for (let i = 0; i < k; i++) { const p = rueda(a, -1.5 + Math.random() * 3, lat * .9 + (Math.random() - .5) * .8); pt.emitir(p[0], p[1] + .1, p[2], Math.cos(a.r) * v * (.4 + Math.random() * .4) + (Math.random() - .5) * 7, 1 + Math.random() * 4, -Math.sin(a.r) * v * (.4 + Math.random() * .4) + (Math.random() - .5) * 7, { t: .25 + Math.random() * .45, r: .07, crece: -.05, a: 1, c: [1, .62, .2], g: 9, luz: 1 }); } },
    animar(dt, cam, c, autos, alto = 600) {
      const w = c.agua, g = Math.min(1, c.lluvia * 1.3); uMo.value = w; clima(g); uC.t.value += dt; uT.value = uC.t.value; cam.getWorldPosition(uCam); for (const [m, d] of cercanos) { const b = m.boundingSphere.center, r = m.boundingSphere.radius; m.visible = Math.hypot(b.x - uCam.x, b.z - uCam.z) < d + r; } cielo.position.copy(uCam); tOl.offset.x += dt * .004; tOl.offset.y += dt * .0026;
      cam.getWorldDirection(vCam); if (sol.castShadow) { const t = .146, X = Math.round((uCam.x + vCam.x * 48) / t) * t, ZZ = Math.round((uCam.z + vCam.z * 48) / t) * t; sol.target.position.set(X, uCam.y - 2, ZZ); } else sol.target.position.copy(uCam); sol.position.copy(sol.target.position).addScaledVector(dirSol, 260);
      ll.visible = c.lluvia > .04; if (ll.visible) { mLl.opacity = .12 + .3 * c.lluvia; for (let i = 0; i < NG; i++) { const q = go[i]; q[1] -= 22 * dt; if (q[1] < 0) q[1] += 16; const x = mod(q[0] - uCam.x, 40) - 20 + uCam.x, z = mod(q[2] - uCam.z, 40) - 20 + uCam.z, y = q[1] - 6 + uCam.y; pl[i * 6] = x; pl[i * 6 + 1] = y; pl[i * 6 + 2] = z; pl[i * 6 + 3] = x + .05; pl[i * 6 + 4] = y + .55; pl[i * 6 + 5] = z; } gl.attributes.position.needsUpdate = true; }
      if (dt) for (const a of autos) {
        const dx = a.x - uCam.x, dz = -a.y - uCam.z, d2 = dx * dx + dz * dz; if (d2 > 14000 || a.abandono) { a.hu = null; continue; } const cerca = d2 < 3600, vx = Math.cos(a.r) * a.v, vz = -Math.sin(a.r) * a.v;
        if (w > .15 && a.v > 14 && Math.random() < dt * (bajo ? 14 : 34) * Math.min(1, w * 1.4)) { const p = rueda(a, -1.9, (Math.random() - .5) * 1.6); pt.emitir(p[0], p[1] + .3, p[2], vx * .35, 1.2 + a.v * .02, vz * .35, { t: .9, r: .8, crece: 3.6, a: .16 * w * Math.min(1, a.v / 50), c: blan }); }
        if (a.sup && a.v > 6 && Math.random() < dt * 60) { const L = a.sup === 2, p = rueda(a, -1.7, (Math.random() < .5 ? 1 : -1) * .8); pt.emitir(p[0], p[1] + .15, p[2], vx * .3 + (Math.random() - .5) * 3, 1 + Math.random() * 1.5, vz * .3 + (Math.random() - .5) * 3, { t: 1.1, r: .6, crece: 3, a: (L ? .4 : .2) * (1 - w * .7), c: L ? polvo : tierra }); if (cerca) for (let i = 0; i < (L ? 4 : 1); i++) pt.emitir(p[0], p[1] + .1, p[2], vx * .55 + (Math.random() - .5) * 6, 2 + Math.random() * 4, vz * .55 + (Math.random() - .5) * 6, { t: .7, r: .09, crece: 0, a: 1, c: L ? polvo : tierra, g: 9.8 }); }
        const hum = a.humo && w < .5; if (hum && Math.random() < dt * 45) { const p = rueda(a, a.bloqueo ? 1.6 : -1.75, (Math.random() < .5 ? 1 : -1) * .8); pt.emitir(p[0], p[1] + .15, p[2], vx * .12, .9, vz * .12, { t: 1.3, r: .5, crece: 2.8, a: .24, c: blan }); }
        const marca = cerca && (a.humo || (a.sup && a.v > 4)); if (marca) { const R = [[-1.75, .79], [-1.75, -.79], [1.6, .82], [1.6, -.82]].map(q => rueda(a, ...q)); if (a.hu) R.forEach((p, i) => { if (Math.hypot(p[0] - a.hu[i][0], p[2] - a.hu[i][2]) > .35 && Math.hypot(p[0] - a.hu[i][0], p[2] - a.hu[i][2]) < 6 && (i < 2 || a.bloqueo || a.sup)) hue.sumar(a.hu[i], p, i < 2 ? .34 : .27, a.sup ? .42 : .3 * (1 - w), a.sup ? .035 : .012); }); a.hu = R; } else a.hu = null;
        if (cerca && a.v > 70 && w < .3 && P.kz[a.i] > .0004 && Math.random() < dt * 5) this.chispas(a, 7);
      }
      if (dt) pt.mover(dt, alto); if (E.userData.rueda) E.userData.rueda.rotation.z += dt * .03; if (E.userData.esfera) E.userData.esfera.rotation.y += dt * .15;
      if (chorros) { const t = uC.t.value, { F, z } = chorros.userData; F.forEach(([x, y], i) => { const h = 6 + 34 * Math.max(0, Math.sin(t * .7 + i * .14)) ** 2 + 16 * Math.max(0, Math.sin(t * .31 + i * .035)) ** 6; O3.position.set(x, z, -y); O3.scale.set(1, h, 1); O3.updateMatrix(); chorros.setMatrixAt(i, O3.matrix); }); chorros.instanceMatrix.needsUpdate = true; }
    },
    liberar() { const M = new Set(); E.traverse(o => { if (o.userData.auto || o.parent?.userData.auto) { o.userData.auto = true; return; } if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) M.add(m); }); M.forEach(m => m.dispose()); basura.forEach(t => t.dispose()); sol.shadow.map?.dispose(); },
  };
}
