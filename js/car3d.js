// Modelo 3D del monoplaza, construido por código. Adelante = +X, arriba = +Y, izquierda = -Z.
import * as THREE from '../vendor/three.module.min.js';
import { lienzo, LETRA } from './texturas.js';
import { indexar } from './optimo.js';
import { librea, colorEn } from './libreas.js';
const mezcla = (a, b, c, d, t) => a.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
/** Normales suaves salvo en las aristas de más de 38 grados. */
function suavizar(g) {
  const p = g.attributes.position, n = p.count, N = new Float32Array(n * 3), F = [], M = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), clave = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const q = b.clone().sub(a).cross(c.clone().sub(a)); F.push(q); for (let k = 0; k < 3; k++) { const h = clave(i + k); M.has(h) ? M.get(h).push(i / 3) : M.set(h, [i / 3]); } }
  const U = F.map(f => f.clone().normalize()); for (let i = 0; i < n; i++) { const f = i / 3 | 0; a.set(0, 0, 0); for (const q of M.get(clave(i))) if (U[q].dot(U[f]) > .79) a.add(F[q]); a.normalize().toArray(N, i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}

class Malla { // acumula triángulos con color por vértice
  constructor() { this.p = []; this.c = []; }
  quad(a, b, c, d, col) { if (!col) return; const k = new THREE.Color(col); for (const v of [a, b, c, a, c, d]) { this.p.push(...v); this.c.push(k.r, k.g, k.b); } }
  tri(a, b, c, col) { if (!col) return; const k = new THREE.Color(col); for (const v of [a, b, c]) { this.p.push(...v); this.c.push(k.r, k.g, k.b); } }
  caja(x, y, z, l, h, w, col) { // centro y medidas
    const X = [x - l / 2, x + l / 2], Y = [y - h / 2, y + h / 2], Z = [z - w / 2, z + w / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
    this.quad(v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), col); this.quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), col);
    this.quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), col); this.quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), col);
    this.quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), col); this.quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), col);
  }
  /** Cuerpo por secciones [x, yCentro, zCentro, semialto, semiancho, exponente]; color(x, ángulo) por cara. */
  cuerpo(S0, color, m = 24, sub = 3) {
    const Q = S0.map(q => q.length > 5 ? q : [...q, 2.6]), S = []; for (let i = 0; i + 1 < Q.length; i++) for (let k = 0; k < sub; k++) S.push(mezcla(Q[Math.max(0, i - 1)], Q[i], Q[i + 1], Q[Math.min(Q.length - 1, i + 2)], k / sub)); S.push(Q.at(-1));
    const an = ([x, y, z, h, w, e = 2.6]) => Array.from({ length: m }, (_, i) => {
      const t = i / m * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), f = q => Math.sign(q) * Math.abs(q) ** (2 / e);
      return [x, y + h * f(s), z + w * f(c)];
    });
    const R = S.map(an);
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < m; i++) {
      const k = (i + 1) % m, t = (i + .5) / m * Math.PI * 2;
      const a = R[j][i], b = R[j + 1][i], c = R[j + 1][k], d = R[j][k], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w) || 1;
      this.quad(a, b, c, d, color((S[j][0] + S[j + 1][0]) / 2, Math.sin(t), Math.cos(t), (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, Math.abs(w[1]) / l, Math.abs(w[2]) / l));
    }
    for (const [r, s, inv] of [[R[0], S[0], 0], [R.at(-1), S.at(-1), 1]]) for (let i = 0; i < m; i++) {
      const c = [s[0], s[1], s[2]], k = (i + 1) % m; inv ? this.tri(c, r[k], r[i], color(s[0], 0, 0, s[1], s[2], 0, 1)) : this.tri(c, r[i], r[k], color(s[0], 0, 0, s[1], s[2], 0, 1));
    }
  }
  barra(a, b, r, col) { // brazo de suspensión
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
    const u = new THREE.Vector3(0, 1, 0).cross(d).normalize().multiplyScalar(r * 1.8), w = new THREE.Vector3().crossVectors(d, u).normalize().multiplyScalar(r * .7);
    const f = (P, q, s) => P.clone().addScaledVector(u, q).addScaledVector(w, s).toArray(), e = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (let i = 0; i < 4; i++) { const p = e[i], q = e[(i + 1) % 4]; this.quad(f(A, ...p), f(A, ...q), f(B, ...q), f(B, ...p), col); }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); return g;
  }
}

const NEGRO = '#101113', CARB = '#1b1d20';
const matPint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, metalness: .1, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide, envMapIntensity: 1.25 });
const matRueda = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide });
const matSimple = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .1, side: THREE.DoubleSide });

/** Pinta sobre carbono o pintura según el color, para que cada uno brille distinto. */
/** Pontón base: [x, y, z, semialto, semiancho, exponente]. */
const PON = [[.45, .572, .435, .082, .19, 4.4], [.36, .565, .45, .1, .218, 4.2], [.15, .545, .462, .124, .24, 3.8], [-.2, .515, .46, .146, .246, 3.4], [-.6, .465, .43, .16, .232, 3], [-1, .395, .37, .156, .2, 2.8], [-1.4, .32, .295, .13, .155, 2.6], [-1.8, .262, .22, .098, .11, 2.6], [-2.12, .24, .17, .07, .075, 2.6]];
class Doble { constructor() { this.a = new Malla(); this.b = new Malla(); } de(c) { return c === NEGRO || c === CARB ? this.b : this.a; } quad(...q) { this.de(q[4]).quad(...q); } tri(...q) { this.de(q[3]).tri(...q); } caja(...q) { this.de(q[6]).caja(...q); } barra(...q) { this.de(q[3]).barra(...q); }
  cuerpo(S, col, m, s) { const f = x => (...q) => { const c = col(...q); return this.de(c) === x ? c : null; }; this.a.cuerpo(S, f(this.a), m, s); this.b.cuerpo(S, f(this.b), m, s); } geos() { return [suavizar(this.a.geo()), suavizar(this.b.geo())]; } }
/** Perfil de ala curvo entre dos puntas: cuerda c, combadura k, altura y según la posición lateral. */
function ala(m, x, z0, z1, c, k, yf, col, inc = .3, esp = .012, N = 10, bajo = CARB) {
  const P = (u, z) => { const y = yf(z); return [x - u * c * Math.cos(inc), y + u * c * Math.sin(inc) - k * 4 * u * (1 - u), z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = z0 + (z1 - z0) * i / N, b = z0 + (z1 - z0) * (i + 1) / N, u = j / 5, v = (j + 1) / 5, up = q => [q[0], q[1] + esp, q[2]], A = P(u, a), B = P(v, a), C = P(v, b), D = P(u, b), co = typeof col === 'function' ? col((a + b) / 2) : col; m.quad(up(A), up(B), up(C), up(D), co); m.quad(A, D, C, B, bajo || co); }
}
/** Anclajes de los planos móviles: alerón delantero y trasero. */
const PD = [2.58, .125], PT = [-2.5, .79];
/** Chapa de contorno libre: puntos (x, altura), posición lateral según el punto y espesor. */
function placa(m, p, zf, esp, col) {
  const V = Array.from({ length: p.length / 2 }, (_, i) => new THREE.Vector2(p[i * 2], p[i * 2 + 1])), P = (v, s) => [v.x, v.y, zf(v.x, v.y) + s * esp / 2];
  for (const f of THREE.ShapeUtils.triangulateShape(V, [])) { const [a, b, c] = f.map(i => V[i]); m.tri(P(a, 1), P(b, 1), P(c, 1), col); m.tri(P(c, -1), P(b, -1), P(a, -1), col); }
  V.forEach((a, i) => { const b = V[(i + 1) % V.length]; m.quad(P(a, 1), P(a, -1), P(b, -1), P(b, 1), col); });
}
/** Forma propia de cada auto, estimada a ojo sobre fotos: [ancho y alto de la punta de la trompa, caída del pontón, ancho del pontón, alto de la boca, socavado de abajo, tamaño de la toma de aire, alto del lomo del motor, largo de la aleta]. 1 es la forma base. */
const FORMA = { mercedes: [1, 1, .9, .94, .92, 1.25, .94, .95, 1.05], ferrari: [1.05, 1.05, 1.15, .97, 1.05, 1.35, 1.02, 1.03, .9], redbull: [.95, 1.1, 1.05, .98, .85, 1.3, .97, 1, 1], mclaren: [1.1, .95, 1.2, .96, .95, 1.2, .96, .97, 1], rb: [1, 1.05, 1, 1, .95, 1.1, 1, 1, 1], alpine: [1.05, 1, .7, 1.03, 1.05, 1, 1, 1.03, 1.05],
  haas: [1.05, 1, .95, 1, 1, 1.05, 1.04, 1.02, .95], audi: [.92, 1.1, .6, .95, 1.1, 1.3, 1.05, .98, .92], williams: [1, .95, 1.1, .98, .9, 1.15, 1, .98, 1.05], aston: [1.1, 1.05, 1.3, .92, .9, 1.4, 1.06, 1.05, 1], cadillac: [1, 1, .85, 1, 1, 1.05, 1, 1, 1] };
function carroceria(e) {
  const [nA, nH, caida, pA, pB, soc, toA, lomo, aleta] = FORMA[e.id] || Array(9).fill(1);
  const m = new Doble(), L = librea(e), tubo = (a, b, r, c = NEGRO) => m.barra(a, b, r, c);
  /** Color de la librea en cada cara, según mire al costado o hacia arriba. */
  const piel = (x, s, c, y, z, ny, nz) => ny > .7 && s < 0 ? CARB : nz > .46 || s < 0 ? colorEn(L, z > 0 ? 0 : 1, x, y) : colorEn(L, 2, x, z);
  // Trompa y monocasco: punta fina y baja, costados altos y casi planos
  m.cuerpo([[2.84, .2, 0, .03 * nH, .07 * nA, 2.6], [2.77, .207, 0, .06 * nH, .118 * nA, 2.8], [2.5, .25, 0, .086 * nH, .134 * nA, 3], [2.1, .327, 0, .116, .146, 3.4], [1.65, .43, 0, .152, .16, 3.8], [1.2, .492, 0, .188, .19, 4], [.8, .505, 0, .2, .24, 4], [.52, .49, 0, .205, .28, 3.8], [.42, .47, 0, .18, .29, 3.6]], piel, 28);
  m.cuerpo([[.45, .42, 0, .19, .3], [0, .42, 0, .2, .3], [-.55, .42, 0, .2, .3]], () => NEGRO, 16, 1);
  for (const q of [1, -1]) m.cuerpo([[.66, .6, q * .17, .06, .05, 3], [.5, .585, q * .215, .125, .062, 3.4], [.2, .585, q * .262, .155, .066, 3.6], [-.15, .6, q * .27, .175, .072, 3.4], [-.45, .615, q * .22, .195, .105, 3], [-.75, .6, q * .15, .175, .11, 2.8], [-1.1, .55, q * .1, .1, .06, 2.6]], piel, 18);
  // Toma de aire, arco de seguridad, cubierta de motor y aleta
  m.cuerpo([[-.37, .875, 0, .115 * toA, .105 * toA, 2.7], [-.42, .868, 0, .135 * toA, .125 * toA, 2.7], [-.6, .82, 0, .185, .155, 2.6], [-.95, .73 + .06 * (lomo - 1), 0, .235 * lomo, .168, 2.5], [-1.4, .61 + .06 * (lomo - 1), 0, .235 * lomo, .148, 2.5], [-1.9, .475, 0, .17 * lomo, .108, 2.5], [-2.3, .4, 0, .1, .068, 2.4], [-2.44, .385, 0, .075, .056, 2.4]], (x, ...r) => x > -.372 ? NEGRO : piel(x, ...r), 26);
  m.cuerpo([[-.375, .875, 0, .096 * toA, .086 * toA, 2.7], [-.362, .875, 0, .094 * toA, .084 * toA, 2.7]], () => NEGRO, 16, 1); m.quad([-.365, .78, .006], [-.365, .97, .006], [-.365, .97, -.006], [-.365, .78, -.006], CARB);
  placa(m, [-.8, .9, -.84, .985, -1.3 * aleta, .985, -2.14, .915, -2.17, .74, -1.95, .55, -1.3, .72], () => 0, .014, colorEn(L, 0, -1.5, .9));
  m.barra([-.5, .98, 0], [-.52, 1.045, 0], .014, NEGRO); m.cuerpo([[-.42, 1.055, 0, .02, .05, 3], [-.5, 1.057, 0, .024, .075, 3], [-.6, 1.055, 0, .012, .05, 3]], () => CARB, 10, 1); // cámara
  for (const [x, y] of [[1.35, .69], [1.02, .705]]) m.barra([x, y - .03, 0], [x - .02, y + .06, 0], .006, NEGRO); // antena y tubo de Pitot
  // Pontones: boca alta y ancha, socavado abajo y caída hacia la cola
  for (const q of [1, -1]) {
    m.cuerpo(PON.map(([x, y, z, h, w, p]) => { const f = Math.min(1, Math.max(0, .3 - x) / 1.3), b = x > .1 ? pB : 1; return [x, y - .05 * (caida - 1) * f * (1.6 - f), q * (z - (1 - pA) * .12), h * b * (1 - .1 * (caida - 1) * f), w * pA, p]; }), (x, ...r) => x > .425 ? NEGRO : piel(x, ...r), 28);
    m.cuerpo([[.452, .572, q * (.435 - (1 - pA) * .12), .062 * pB, .168 * pA, 4.4], [.462, .572, q * (.435 - (1 - pA) * .12), .06 * pB, .166 * pA, 4.4]], () => NEGRO, 16, 1);
    m.cuerpo([[.5, .32, q * .27, .15, .07, 3], [.2, .3, q * .33 / soc ** .4, .17, .13 / soc ** .5, 3], [-.4, .27, q * .37 / soc ** .25, .17, .17 / soc ** .4, 3], [-1, .24, q * .32, .15, .16, 3], [-1.6, .2, q * .22, .11, .11, 3]], (x, s, c, y, z) => y < .16 ? CARB : colorEn(L, z > 0 ? 0 : 1, x, Math.min(y, .3)), 18, 2);
    m.cuerpo([[.655, .765, q * .665, .024, .06, 3.4], [.6, .767, q * .665, .044, .092, 3.4], [.535, .767, q * .665, .046, .094, 3.4]], x => x < .56 ? NEGRO : L.costado[0] === L.costado[1] ? L.base : L.plD[q > 0 ? 0 : 1], 12, 2); m.quad([.532, .728, q * .665 - .08], [.532, .728, q * .665 + .08], [.532, .806, q * .665 + .08], [.532, .806, q * .665 - .08], '#aab4bd'); m.barra([.52, .66, q * .3], [.585, .755, q * .6], .01, NEGRO); m.barra([.5, .64, q * .5], [.56, .73, q * .64], .009, NEGRO); // espejos
    // paneles detrás de la rueda delantera: tres láminas horizontales que llevan el aire hacia adentro
    for (let k = 0; k < 3; k++) { const y = .13 + k * .075; m.quad([1.08 - k * .05, y - .012, q * .42], [1.02 - k * .05, y - .012, q * (.68 - k * .03)], [.5, y + .012, q * (.7 - k * .03)], [.55, y + .012, q * .4], CARB); }
    placa(m, [1.06, .075, 1, .25, .9, .325, .52, .3, .42, .075], x => q * (.695 - .03 * Math.max(0, x - .6)), .012, CARB); placa(m, [1.12, .075, 1.06, .26, .94, .3, .86, .075], () => q * .44, .01, CARB);
  }
  // Piso casi plano, más angosto delante de las ruedas traseras; difusor corto y plancha
  const pi = [1.12, .3, .98, .5, .72, .68, .35, .715, -1.12, .715, -1.36, .66, -1.46, .5, -2.02, .49, -2.02, 0, 1.12, 0], N = pi.length / 2;
  for (const q of [1, -1]) for (const [y, c] of [[.072, CARB], [.05, NEGRO]]) for (const f of THREE.ShapeUtils.triangulateShape(Array.from({ length: N }, (_, i) => new THREE.Vector2(pi[i * 2], pi[i * 2 + 1])), [])) m.tri(...f.map(i => [pi[i * 2], y, q * pi[i * 2 + 1]]), c);
  m.caja(-.2, .04, 0, 2.2, .02, .3, '#5b4a38'); // plancha de madera
  for (const q of [1, -1]) { placa(m, [.3, .062, .3, .085, -.4, .125, -1.1, .105, -1.12, .062], () => q * .712, .012, CARB); m.caja(-.42, .13, q * .7, 1.25, .01, .05, CARB); m.caja(-.42, .1325, q * .722, 1.25, .012, .008, L.pie); m.barra([-.1, .08, q * .7], [-.1, .13, q * .7], .006, NEGRO); m.barra([-.8, .08, q * .7], [-.8, .13, q * .7], .006, NEGRO);
    for (const z of [.14, .3]) placa(m, [-1.86, .055, -2.3, .12, -2.42, .25, -2.36, .27, -1.9, .1], () => q * z, .008, NEGRO); placa(m, [-1.8, .05, -2.3, .06, -2.44, .16, -2.44, .3, -2.2, .24, -1.86, .1], () => q * .49, .012, CARB); }
  m.quad([-1.86, .075, -.49], [-1.86, .075, .49], [-2.42, .27, .49], [-2.42, .27, -.49], CARB); m.cuerpo([[-2, .32, 0, .12, .13, 3], [-2.3, .325, 0, .075, .07, 3], [-2.56, .33, 0, .055, .05, 3]], () => CARB, 12, 1); m.cuerpo([[-2.2, .47, 0, .05, .05, 2], [-2.5, .475, 0, .05, .05, 2]], () => '#6b6259', 12, 1);
  // Alerón trasero: plano principal fijo y dos móviles (aparte). Sin plano inferior, como pide el reglamento 2026
  for (const q of [1, -1]) { placa(m, [-2.2, .56, -2.215, .86, -2.27, .935, -2.36, .955, -2.74, .955, -2.755, .66, -2.68, .52, -2.52, .42, -2.46, .28, -2.36, .27, -2.34, .46], (x, y) => q * (.535 - .1 * Math.max(0, .5 - y)), .016, L.plT[q > 0 ? 0 : 1]); if (L.borde) placa(m, [-2.36, .957, -2.36, .967, -2.74, .967, -2.74, .957], () => q * .535, .02, L.borde); placa(m, [-2.2, .43, -2.26, .73, -2.34, .775, -2.42, .77, -2.36, .72, -2.32, .42], () => q * .075, .014, NEGRO); m.caja(-2.752, .8, q * .535, .012, .22, .014, '#7a0a0c'); }
  ala(m, -2.26, -.53, .53, .27, .03, () => .748, L.alaT[0], .13, .014, 12);
  // Halo, casco, volante y manos
  const h = []; for (let i = 0; i <= 20; i++) { const t = -Math.PI * .62 + i / 20 * Math.PI * 1.24; h.push([-.12 + .56 * Math.cos(t), .825 + .05 * Math.cos(t), .3 * Math.sin(t)]); }
  { const an = h.map(([x, y, z], i) => { const a = h[Math.max(0, i - 1)], b = h[Math.min(20, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; return Array.from({ length: 10 }, (_, k) => { const t = k / 10 * Math.PI * 2, u = Math.cos(t) * .034, v = Math.sin(t) * .027; return [x + nx * u, y + v, z + nz * u]; }); });
    for (let i = 0; i < 20; i++) for (let k = 0; k < 10; k++) { const q = (k + 1) % 10; m.quad(an[i][k], an[i + 1][k], an[i + 1][q], an[i][q], L.halo); } }
  m.barra([.44, .87, 0], [.62, .68, 0], .02, L.halo);
  m.cuerpo([[.07, .765, 0, .05, .06, 2], [.02, .78, 0, .1, .1, 2], [-.1, .79, 0, .138, .125, 2], [-.24, .78, 0, .1, .1, 2], [-.29, .77, 0, .04, .05, 2]], (x, s) => x > -.06 && s > -.15 && s < .62 ? NEGRO : s > .7 ? L.casco[0] : L.casco[1], 20);
  m.caja(-.42, .7, 0, .22, .24, .3, NEGRO); m.caja(.33, .68, 0, .03, .13, .25, NEGRO); m.caja(.312, .7, 0, .01, .05, .09, '#7fd4ff'); for (const q of [1, -1]) { m.cuerpo([[.35, .68, q * .13, .035, .03, 2], [.28, .68, q * .14, .04, .035, 2]], () => L.casco[0], 8, 1); m.barra([.28, .67, q * .14], [-.02, .6, q * .17], .03, L.casco[1]); }
  // Suspensión y tomas de freno
  for (const q of [1, -1]) {
    tubo([1.8, .5, q * .14], [1.64, .47, q * .66], .013); tubo([1.36, .57, q * .17], [1.6, .47, q * .66], .013); tubo([1.55, .56, q * .15], [1.62, .25, q * .64], .013);
    tubo([1.8, .31, q * .13], [1.64, .22, q * .66], .013); tubo([1.36, .33, q * .16], [1.6, .22, q * .66], .013); tubo([1.86, .37, q * .13], [1.74, .33, q * .66], .01);
    tubo([-1.38, .45, q * .16], [-1.75, .48, q * .58], .014); tubo([-2.12, .43, q * .08], [-1.8, .48, q * .58], .014); tubo([-1.6, .24, q * .13], [-1.75, .22, q * .58], .015); tubo([-2.1, .26, q * .08], [-1.82, .22, q * .58], .013); tubo([-1.96, .345, 0], [-1.78, .355, q * .58], .024);
    m.cuerpo([[1.81, .35, q * .655, .09, .02, 3], [1.62, .355, q * .66, .165, .028, 3], [1.44, .35, q * .655, .12, .018, 3]], () => CARB, 10, 1); m.cuerpo([[1.8, .4, q * .635, .05, .03, 4], [1.7, .4, q * .635, .055, .032, 4]], () => NEGRO, 10, 1); m.cuerpo([[-1.57, .36, q * .565, .1, .022, 3], [-1.78, .36, q * .57, .17, .028, 3], [-1.98, .36, q * .565, .12, .018, 3]], () => CARB, 10, 1); placa(m, [-1.62, .2, -1.6, .27, -1.92, .33, -1.94, .25], () => q * .54, .01, CARB);
  }
  return m.geos();
}
/** Parte fija del alerón delantero, aparte porque se rompe: plano principal, derivas y soportes de la trompa. */
function trompa(e) {
  const m = new Doble(), L = librea(e), yf = z => .078 + .028 * Math.max(0, (Math.abs(z) - .45) / .42) ** 2 + .022 * Math.exp(-((z / .16) ** 2));
  for (const q of [1, -1]) {
    const a = Math.min(q * .005, q * .885), b = Math.max(q * .005, q * .885), f = q > 0 ? 0 : 1; ala(m, 2.86, a, b, .27, .016, yf, L.alaD[0], .07, .014, 12);
    placa(m, [2.84, .05, 2.85, .1, 2.78, .165, 2.62, .225, 2.3, .265, 2.2, .25, 2.17, .05], x => q * (.89 + .035 * (2.84 - x)), .012, L.plD[f]);
    m.quad([2.74, .052, q * .89], [2.2, .052, q * .912], [2.24, .056, q * .95], [2.6, .056, q * .945], CARB); m.quad([2.66, .1, q * .9], [2.3, .135, q * .905], [2.3, .13, q * .955], [2.58, .1, q * .945], L.pie);
    placa(m, [2.8, .1, 2.8, .175, 2.62, .2, 2.58, .1], () => q * .075, .012, NEGRO); for (const z of [.34, .64]) placa(m, [2.66, .085, 2.62, .15, 2.36, .24, 2.34, .22, 2.56, .085], () => q * z, .006, NEGRO); // soportes y separadores
  }
  return m.geos();
}
function flapD(e) { const m = new Doble(), L = librea(e), c = k => z => typeof L.alaD[k] === 'function' ? L.alaD[k](z) : L.alaD[k]; for (const q of [1, -1]) { const a = Math.min(q * .115, q * .878), b = Math.max(q * .115, q * .878), yf = z => .028 * Math.max(0, (Math.abs(z) - .45) / .42) ** 2 + .012 * Math.sin((Math.abs(z) - .115) / .76 * 3.14); ala(m, .02, a, b, .165, .016, yf, c(1), .3, .01, 12); ala(m, -.13, a, b, .15, .014, z => yf(z) + .058, c(2), .5, .01, 12); } return m.geos(); }
function flapT(e) { const m = new Doble(), L = librea(e), c = k => z => typeof L.alaT[k] === 'function' ? L.alaT[k](z) : L.alaT[k]; ala(m, 0, -.525, .525, .14, .014, () => 0, c(1), .42, .012, 12, null); ala(m, -.115, -.525, .525, .125, .012, () => .06, c(2), .7, .012, 12, null); m.caja(-.13, .1, 0, .06, .06, .03, NEGRO); return m.geos(); }
function rueda(ancho, r, banda) {
  const m = new Malla(), n = 36, P = (q, z, t) => [q * Math.cos(t), q * Math.sin(t), z], w = ancho / 2, G = '#1a1a1c';
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, an = (r0, z0, r1, z1, col, q = 1) => m.quad(P(r0, q * z0, a), P(r1, q * z1, a), P(r1, q * z1, b), P(r0, q * z0, b), col);
    m.quad(P(r, -w * .84, a), P(r, w * .84, a), P(r, w * .84, b), P(r, -w * .84, b), G);
    for (const q of [1, -1]) {
      an(r, w * .84, r * .985, w * .93, G, q); an(r * .985, w * .93, r * .94, w * .985, G, q); an(r * .94, w * .985, r * .86, w, G, q); an(r * .86, w, r * .79, w, i % 18 < 13 ? banda : G, q); an(r * .79, w, r * .7, w * .97, G, q);
      an(r * .7, w * .97, r * .665, w * .9, '#2c2e31', q); an(r * .665, w * .9, r * .62, w * .84, '#55595e', q); // tapa de llanta
      an(r * .62, w * .84, r * .2, w * .78, i % 6 < 2 ? '#3a3d41' : '#1c1e21', q); an(r * .2, w * .78, r * .13, w * .9, '#8b9096', q); an(r * .13, w * .9, 0, w * .92, q > 0 ? '#c22' : '#26c', q);
    }
  }
  return suavizar(m.geo());
}
// --- Terminaciones de calidad alta: decoración pintada sobre la carrocería, trama de carbono e inscripciones de las gomas ---
const LX = 5.8, LY = 1.1, LZ = 1.9, ALTO = LY * 2 + LZ; // metros que cubre la decoración: costado derecho, izquierdo y vista de arriba
const VARS = 'varying vec3 vO,vNo;', PASA = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VARS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vNo=normal;'); };
const MARCAS = ['Norvexa', 'Altiplano', 'Kirunda', 'Vulcora', 'Brisalba', 'Orbilán', 'Tecnopampa', 'Quimeral', 'Lumbrera', 'Cargosur', 'Zentrika', 'Marfesa', 'Polarkit', 'Fintura', 'Aerolinde', 'Nubarrón', 'Granvía', 'Oxidiana', 'Temploran', 'Sirocal', 'Bravonte', 'Hexalume', 'Pampero', 'Dínamo'];
/** Decoración del equipo: la librea pintada nítida, y encima marcas, juntas y etiquetas. En el modo carrera el auto propio lleva las marcas (ficticias) que firmó. */
function decoracion(e, ancho) {
  const S = ancho / LX, L = librea(e), k = [...e.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7) >>> 0, real = !e.marcas && L.txt, M = [...(e.marcas || []), ...MARCAS.map((_, i) => MARCAS[(k + i * 7) % MARCAS.length])];
  const t = lienzo(LX * S | 0, ALTO * S | 0, g => {
    g.scale(S, S); g.textAlign = 'center'; g.textBaseline = 'middle';
    const X = x => x + 2.85, letra = (txt, x, y, al, an, c, esp) => { g.save(); g.translate(X(x), y); if (esp) g.scale(-1, 1); g.fillStyle = c; g.font = `800 ${al * 100}px ${LETRA}`; g.scale(.01, .01); g.fillText(txt.toUpperCase(), 0, 0, an * 100); g.restore(); };
    const tinta = (q, x, y) => claro(colorEn(L, q, x, y)) ? '#101214' : '#ffffff';
    /** Pinta las figuras de la librea; V pasa la segunda coordenada al lienzo. */
    const figuras = (F, V) => { for (const [c, p, o] of F) { g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(X(p[i]), V(p[i + 1])) : g.moveTo(X(p[i]), V(p[i + 1])); g.closePath(); if (o?.g) { const [b, x0, v0, x1, v1] = o.g, d = g.createLinearGradient(X(x0), V(v0), X(x1), V(v1)); d.addColorStop(0, c); d.addColorStop(1, b); g.fillStyle = d; } else g.fillStyle = c; g.fill(); } };
    // emblema inventado de cada marca, a la izquierda del nombre
    const emblema = (n, x, y, r, c) => { const h = [...n].reduce((s, q) => s * 33 + q.charCodeAt(0) >>> 0, 5); g.save(); g.translate(X(x), y); g.scale(r, r); g.fillStyle = g.strokeStyle = c; g.lineWidth = .32; g.beginPath(); if (h % 5 === 0) { g.arc(0, 0, .8, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, .3, 0, 7); g.fill(); } else if (h % 5 === 1) { g.moveTo(-1, .8); g.lineTo(0, -1); g.lineTo(1, .8); g.lineTo(.45, .8); g.lineTo(0, -.1); g.lineTo(-.45, .8); g.fill(); } else if (h % 5 === 2) { for (const i of [-1, 0, 1]) { g.moveTo(-.9 + i * .25, i * .62 - .2); g.lineTo(.8 + i * .25, i * .62 - .2); g.lineTo(.6 + i * .25, i * .62 + .2); g.lineTo(-1.1 + i * .25, i * .62 + .2); } g.fill(); } else if (h % 5 === 3) { g.moveTo(0, -1); g.lineTo(1, 0); g.lineTo(0, 1); g.lineTo(-1, 0); g.closePath(); g.moveTo(0, -.45); g.lineTo(-.45, 0); g.lineTo(0, .45); g.lineTo(.45, 0); g.closePath(); g.fill(); } else { g.arc(0, 0, .9, .6, 3.9); g.stroke(); g.beginPath(); g.arc(.25, -.05, .42, 0, 7); g.fill(); } g.restore(); };
    const marca = (n, x, y, al, an, c, q) => { g.font = `800 100px ${LETRA}`; const w = Math.min(an, g.measureText(n.toUpperCase()).width * al / 100), r = al * .36, d = r * 1.25 * (q ? 1 : -1); emblema(n, x + (q ? 1 : -1) * (w / 2 + r * .2), y, r, c); letra(n, x - d * .9, y, al, an, c, q); };
    for (const q of [0, 1]) {
      const y0 = q * LY, Y = y => y0 + LY - y; g.save(); g.beginPath(); g.rect(0, y0, LX, LY); g.clip(); g.fillStyle = L.base; g.fillRect(0, y0, LX, LY); figuras(L.costado[q], Y);
      // las derivas tienen su propio lugar: la trasera detrás de la cola y la delantera arriba de la trompa
      g.fillStyle = L.plT[q]; g.fillRect(0, y0, X(-2.17), LY); g.fillStyle = L.plD[q]; g.fillRect(X(2.1), Y(1.1), .9, .5);
      g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(0, Y(.5), X(-2.17), .5);
      const T = (x, y) => tinta(q, x, y), pD = claro(L.plD[q]) ? '#101214' : '#ffffff', pT = claro(L.plT[q]) ? '#101214' : '#ffffff';
      if (real) { for (const [n, x, y, al, an, c] of L.txt) letra(n, x, Y(y), al, an, c || T(x, y), q); L.txT.forEach((n, i) => letra(n, -2.47, Y(i ? .69 : .84), i ? .055 : .085, .38, pT, q)); letra(L.txD, 2.42, Y(.79), .055, .32, pD, q); }
      else { letra(e.nombre, -.2, Y(.535), .135, .74, T(-.2, .53), q); marca(M[1], -.2, Y(.43), .05, .42, T(-.2, .43), q); { const [x, y, w] = L.marca || [-1.02, .8, .46]; marca(M[0], x, Y(y), .1, w, T(x, y), q); } marca(M[2], 1.13, Y(.5), .085, .44, T(1.13, .5), q); marca(M[6], .2, Y(.7), .04, .3, T(.2, .7), q);
      marca(M[3], -2.47, Y(.84), .1, .4, pT, q); marca(M[4], -2.47, Y(.69), .055, .36, pT, q); marca(M[5], 2.44, Y(.8), .055, .34, pD, q); }
      { const l = (x, y, w, h, r) => { g.beginPath(); g.roundRect(X(x), Y(y), w, h, r); g.stroke(); }; g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = .003; l(-1.62, .66, .16, .09, .018); l(.84, .62, .16, .08, .02); g.fillStyle = 'rgba(15,15,18,.65)'; for (const [x, y, w, h] of [[-1.62, .66, .16, .09], [.84, .62, .16, .08]]) for (const a of [.014, w - .014]) for (const b of [.014, h - .014]) { g.beginPath(); g.arc(X(x + a), Y(y - b), .0042, 0, 7); g.fill(); }
        const px = .62, py = Y(.6); g.fillStyle = '#c8161d'; g.beginPath(); g.arc(X(px), py, .02, 0, 7); g.fill(); letra('E', px, py + .001, .03, .04, '#ffffff', q); g.fillStyle = '#ffcf1a'; g.beginPath(); g.moveTo(X(px + .06), py - .02); g.lineTo(X(px + .083), py + .018); g.lineTo(X(px + .037), py + .018); g.fill(); letra('!', px + .06, py + .004, .026, .03, '#111111', q); }
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .004; for (const L of [[[2, .2], [2, .5]], [[.68, .28], [.72, .72]], [[-.66, .66], [-.72, 1.04]], [[-1.72, .3], [-1.66, .72]], [[.06, .4], [.06, .68]], [[-.62, .3], [-.58, .64]]]) { g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); const [[a, b], [c, d]] = L, n = 9; g.fillStyle = 'rgba(20,20,22,.55)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(X(a + (c - a) * i / n + .02), Y(b + (d - b) * i / n), .004, 0, 7); g.fill(); } } // juntas y remaches
      g.restore();
    }
    const Z = z => LY * 2 + LZ / 2 + z; g.save(); g.beginPath(); g.rect(X(-2.17), LY * 2, 5.1, LZ); g.clip(); g.fillStyle = L.base; g.fillRect(0, LY * 2, LX, LZ); figuras(L.arriba, Z);
    for (const s of [1, -1]) { for (let i = 0; i < 7; i++) { const x = -.62 - i * .095, z = .33 - i * .006, w = .24 - i * .016, b = .03; g.beginPath(); g.moveTo(X(x), Z(s * z)); g.lineTo(X(x - .05), Z(s * (z + w))); g.lineTo(X(x - .05 - b), Z(s * (z + w))); g.lineTo(X(x - b), Z(s * z)); g.closePath(); g.fillStyle = 'rgba(4,4,5,.94)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = .004; g.beginPath(); g.moveTo(X(x), Z(s * z)); g.lineTo(X(x - .05), Z(s * (z + w))); g.stroke(); } // branquias de refrigeración
      g.save(); g.translate(X(.14), Z(s * .47)); g.rotate(-Math.PI / 2); real ? L.txA[1] && letra(L.txA[1], -2.85, 0, .06, .3, tinta(2, .14, s * .47)) : marca(M[7 + (s > 0)], -2.85, 0, .06, .34, tinta(2, .14, s * .47), 0); g.restore(); }
    g.save(); g.translate(X(1.32), Z(0)); g.rotate(-Math.PI / 2); g.fillStyle = tinta(2, 1.32, 0); g.font = `800 9px ${LETRA}`; g.scale(.01, .01); g.fillText((real ? L.txA[0] : M[0]).toUpperCase(), 0, 0, 24); g.restore();
    g.fillStyle = 'rgba(10,10,12,.7)'; for (const x of [2.1, 1.02]) for (const z of [-.045, .045]) { g.beginPath(); g.arc(X(x), Z(z), .006, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .004; for (const x of [2, .7]) { g.beginPath(); g.moveTo(X(x), Z(-.4)); g.lineTo(X(x), Z(.4)); g.stroke(); } g.restore();
  }); t.anisotropy = 16; return t;
}
const RUIDO = 'float hz(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1.,0.)),f.x),mix(hz(i+vec2(0.,1.)),hz(i+1.),f.x),f.y);}';
/** Oclusión medida por vértice (atributo oc; sin él no oscurece) y barniz que refleja más de canto. */
const SOMBRA = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float oc;varying float vOc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOc=oc;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOc;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nclearcoatRadiance*=1.8;iblIrradiance*=1.6;radiance*=1.5;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
  {float li=1.-clamp((vOc-.1)*1.3,0.,.88),l2=li*sqrt(li);reflectedLight.indirectDiffuse*=li;reflectedLight.indirectSpecular*=l2;clearcoatSpecularIndirect*=l2;reflectedLight.directDiffuse*=.65+.35*li;}`); };
/** Proyecta la decoración de costado y de arriba, salvo en casco, cola, halo, cabina, espejos y piso. */
const CALCO = `vec3 nn=normalize(vNo)*(gl_FrontFacing?1.:-1.);float co=smoothstep(.42,.5,abs(nn.z)),ar=(1.-co)*smoothstep(.3,.45,nn.y);float ux=(vO.x+2.85)/${LX.toFixed(2)};
      vec4 a=texture2D(td,vec2(ux,1.-(${LY.toFixed(2)}*(nn.z>0.?1.:2.)-vO.y-.6*step(.7,abs(vO.z))*step(2.1,vO.x))/${ALTO.toFixed(2)})),b=texture2D(td,vec2(ux,1.-(${(LY * 2 + LZ / 2).toFixed(3)}+vO.z)/${ALTO.toFixed(2)}));
      bool cas=vO.x>-.31&&vO.x<.09&&vO.y>.655&&abs(vO.z)<.15,no=cas||(vO.x<-2.16&&abs(vO.z)<.4)||(vO.x>-.36&&vO.x<.66&&vO.y>.79)||(abs(vO.z)<.2&&vO.x>-.3&&vO.x<.4&&vO.y>.55)||(vO.x>0.&&vO.x<1.1&&vO.y>.7&&abs(vO.z)>.55)||(vO.y<.3&&vO.x<1.1&&abs(vO.z)>.6&&vO.x>-2.1);if(!no){diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb,a.a*co);diffuseColor.rgb=mix(diffuseColor.rgb,b.rgb,b.a*ar);}`;
/** Pintura: decoración proyectada de costado y de arriba, casco, escape y el polvo fino que se junta abajo. */
function pintura(tex, e) {
  const m = matPint.clone(), [cc, cr, ro, me, es] = e ? librea(e).aca : [1, .035, .45, .05, 0]; // barniz, su rugosidad, rugosidad de la base, metal y escamas
  Object.assign(m, { clearcoat: cc, clearcoatRoughness: cr, roughness: ro, metalness: me }); const u = { es: { value: es }, cb: { value: new THREE.Color(e && claro(librea(e).casco[1]) ? '#15171b' : '#f4f4f4') } };
  m.customProgramCacheKey = () => 'pintura' + !!tex; m.onBeforeCompile = s => {
    PASA(s); SOMBRA(s); Object.assign(s.uniforms, u); if (tex) s.uniforms.td = { value: tex };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}float sucio,esc_;uniform float es;uniform vec3 cb;${RUIDO}${tex ? 'uniform sampler2D td;' : ''}`).replace('#include <color_fragment>', `#include <color_fragment>\nesc_=0.;\n{${tex ? `
      ${CALCO}
      if(cas){vec3 p=vO-vec3(-.1,.79,0.);float w=max(fwidth(p.z),.0008)*.7,c1_=1.-smoothstep(.014-w,.014+w,abs(p.z)),d=p.y-.02+p.x*.45,c2_=(1.-smoothstep(.011-w,.011+w,abs(d)))*step(.05,abs(p.z)),c3_=(1.-smoothstep(.004-w,.004+w,abs(d-.024)))*step(.05,abs(p.z));diffuseColor.rgb=mix(diffuseColor.rgb,cb,max(max(c1_,c2_),c3_));}
      esc_=step(vO.x,-2.19)*step(abs(vO.z),.056)*step(.41,vO.y)*step(vO.y,.53);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.3,.2),vec3(.2,.24,.42),smoothstep(-2.3,-2.5,vO.x)),esc_);` : ''}
      float q=rz(vec2(vO.x*2.2,vO.y*70.+vO.z*38.))*.65+rz(vec2(vO.x*90.,vO.y*110.+vO.z*70.))*.35;sucio=clamp(smoothstep(.34,.05,vO.y)*.6+smoothstep(.7,.0,abs(vO.x-.85))*smoothstep(.42,.15,vO.y)*.25+smoothstep(-2.1,-2.7,vO.x)*.08,0.,1.)*smoothstep(.2,.85,q)*${tex ? '.7' : '0.'};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.043,.04),sucio*.6);
      vec3 ce=floor(vO*700.);float lj=1.-smoothstep(.25,1.1,length(fwidth(vO))*700.);diffuseColor.rgb*=1.+es*lj*(fract(sin(dot(ce,vec3(12.98,78.23,37.7)))*4375.5)-.45)*.55;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.8,sucio),.3,esc_);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor*(1.-sucio),1.,esc_);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-sucio*.8)*(1.-esc_);').replace('#include <lights_fragment_end>', BRILLO(1.1, 5));
  }; return m;
}
const matLisa = pintura(null);
/** Calidad baja: el auto entero en una malla; pin vale 1 donde va la decoración. */
function pinturaSimple(tex) {
  const m = matSimple.clone(); m.customProgramCacheKey = () => 'simple'; m.onBeforeCompile = s => { PASA(s); s.uniforms.td = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pin;varying float vPin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPin=pin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}varying float vPin;uniform sampler2D td;`).replace('#include <color_fragment>', `#include <color_fragment>\nif(vPin>.5){${CALCO}}`); }; return m;
}
/** Limita el destello del sol: sin esto, con el sol bajo de frente la pieza se quema en blanco. a: base, b: barniz. */
const BRILLO = (a, b) => `#include <lights_fragment_end>
{float h_=max(max(reflectedLight.directSpecular.r,reflectedLight.directSpecular.g),reflectedLight.directSpecular.b);reflectedLight.directSpecular*=min(1.,${a.toFixed(1)}/max(h_,.001));
#ifdef USE_CLEARCOAT
float k_=max(clearcoatSpecularDirect.r,max(clearcoatSpecularDirect.g,clearcoatSpecularDirect.b));clearcoatSpecularDirect*=min(1.,${b.toFixed(1)}/max(k_,.001));
#endif
}`;
/** Fibra de carbono: sarga de 2 x 2 con mechas de 1 cm; de lejos se funde en un tono parejo. */
const matFibra = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: .2, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide });
matFibra.customProgramCacheKey = () => 'fibra'; matFibra.onBeforeCompile = s => { PASA(s); SOMBRA(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}float mecha,vis;`).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 n=abs(vNo);vec2 p=(n.y>n.x&&n.y>n.z?vO.xz:n.z>n.x?vO.xy:vO.zy)*95.;vec2 c=floor(p),f=fract(p);float cu=mod(c.x+c.y,4.)<2.?1.:0.,b=cu>.5?f.y:f.x,h=cu>.5?f.x:f.y,ve=1.-smoothstep(.25,.9,max(fwidth(p.x),fwidth(p.y)));
  vis=step(-.07,vO.x)*step(vO.x,.1)*step(.66,vO.y)*step(vO.y,.93)*step(abs(vO.z),.14);mecha=((cu>.5?.55:-.45)+.35*sin(h*3.1416)-.5*pow(abs(b*2.-1.),4.))*ve*(1.-vis);diffuseColor.rgb*=1.45+1.25*mecha;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.5,.16,.03),vec3(.04,.12,.42),smoothstep(.72,.86,vO.y)),vis);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor-.16*mecha,.2,1.),.12,vis);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.95,vis);').replace('#include <lights_fragment_end>', BRILLO(.3, 1.6)); };
/** Inscripción del flanco: una vuelta entera, dos veces el mismo texto. */
const tFlanco = lienzo(4096, 256, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.0042)'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; for (const q of [0, 1]) { const x = w * (.25 + q * .5); g.font = `800 120px ${LETRA}`; g.fillText('GRAN PREMIO', x, 72, 800); g.font = `700 56px ${LETRA}`; g.globalAlpha = .6; g.fillText('RODADO 18  305/720', x, 204, 640); g.globalAlpha = 1; } }); tFlanco.anisotropy = 16;
/** Llanta desplegada (horizontal: ángulo; vertical: radio). R tono, G y B inclinación del relieve, A metal. Nueve rayos dobles, tuerca, bulones y labio torneado. */
const tLlanta = (() => {
  const W = 2048, H = 256, N = 9, Z = new Float32Array(W * H), D = new Uint8Array(W * H * 4), T = Math.PI * 2, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const r = (j + .5) / H, a = i / W, s = (a * N % 1) - .5, x = s * T * r / N, of = .125 * ss(.38, .86, r), d = Math.min(Math.abs(x - of), Math.abs(x + of)) - (.05 - .014 * r), ra = Math.max(ss(.014, -.014, d), ss(.33, .29, r), ss(.875, .9, r)); let z = ra * .022 + ss(0, -.035, d) * ss(.28, .34, r) * .003, t = .012 + ra * .2, m = ra * .85;
    if (r > .86) { const l = ss(.9, .955, r) * ss(1, .985, r); z += l * .012; t += l * .38; m = Math.max(m, l); }
    if (r < .33) { const b = Math.hypot(((a * N + .5) % 1 - .5) * T * .255 / N, r - .255); if (b < .02) { z += .006 * ss(.02, .012, b); t = b > .015 ? .04 : .45; } t *= .8 + .4 * ss(.33, .3, r); }
    const hx = r * Math.cos(((a * 6 % 1) - .5) * T / 6); if (hx < .19) { z += .02 * ss(.19, .172, hx); t = .5; m = .9; } if (r < .085) { z -= .02 * ss(.085, .075, r); t = r < .078 ? .03 : .4; }
    { const v = Math.hypot((((a + .5) % 1) - .5) * T * .84, r - .845); if (v < .022) { z += .01; t = .5; m = .6; } } // válvula
    const k = j * W + i; Z[k] = z; D[k * 4] = Math.min(1, t) * 255; D[k * 4 + 3] = m * 255;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, r = (j + .5) / H * .245, gr = (Z[Math.min(H - 1, j + 1) * W + i] - Z[Math.max(0, j - 1) * W + i]) / (2 * .245 / H), ga = (Z[j * W + (i + 1) % W] - Z[j * W + (i + W - 1) % W]) / (2 * T * Math.max(r, .012) / W), q = v => (Math.max(-1, Math.min(1, v * .55)) * .5 + .5) * 255; D[k * 4 + 1] = q(-gr); D[k * 4 + 2] = q(-ga); }
  const t = new THREE.DataTexture(D, W, H); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
})();
/** Goma y llanta de un auto. giro: fracción de vuelta que recorre la rueda mientras se ve un cuadro; estira el dibujo en ese sentido. */
function goma(aro) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), u = m.userData.u = { giro: { value: 0 }, banda: { value: new THREE.Color() }, aro: { value: new THREE.Color(aro === 'google' ? '#fff' : aro || '#17181a') }, arco: { value: +(aro === 'google') } };
  m.customProgramCacheKey = () => 'goma'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { tf: { value: tFlanco }, tl: { value: tLlanta } }); PASA(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEx,vEy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEx=normalize(normalMatrix*vec3(1.,0.,0.));vEy=normalize(normalMatrix*vec3(0.,1.,0.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}varying vec3 vEx,vEy;uniform sampler2D tf,tl;uniform float giro,arco;uniform vec3 banda,aro;float mate,met;vec2 inc;${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n{float R=length(vO.xy),r=R/.35,la=smoothstep(.5,.7,abs(vNo.z)),a=atan(vO.y,vO.x)/6.28318,u=a*-sign(vO.z);vec2 dx=vec2(dFdx(u),0.),dy=vec2(dFdy(u),0.);if(abs(dx.x)>.4)dx.x-=sign(dx.x);if(abs(dy.x)>.4)dy.x-=sign(dy.x);
  float px=max(abs(dx.x),abs(dy.x)),bo=smoothstep(.02,.12,giro);dx.x+=giro*(dx.x<0.?-1.:1.);mate=0.;met=0.;inc=vec2(0.);float go=step(.7,r);
  if(r>.7){float v=(r-.72)/.245;vec2 ex=vec2(dx.x,dFdx(v)),ey=vec2(dy.x,dFdy(v));
    float b2=fract(a*2.),wb=px*2.+.0004,ma=mix(smoothstep(0.,wb,b2)*(1.-smoothstep(.7222-wb,.7222,b2)),.7222,bo),fr=fwidth(r),an_=smoothstep(.79-fr,.79,r)*(1.-smoothstep(.834,.834+fr,r));if(la>.5&&r>.78&&r<.87)diffuseColor.rgb=mix(vec3(.0103,.0103,.0116),banda*.92,an_*ma);
    if(v>0.&&v<1.){float te=textureGrad(tf,vec2(fract(u),v),ex,ey).a*la;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),te*.85);}
    float g1=rz(vec2(vO.z*46.,a*5.)),g2=rz(vec2(a*620.,vO.z*240.)),bz=abs(vO.z)/.19,ban=1.-la,lj=1.-smoothstep(.3,1.2,px*620.);
    diffuseColor.rgb*=mix(1.,.8+.35*g1,ban);diffuseColor.rgb+=ban*vec3(.011,.011,.012)*(.4+g1*.6+(g2-.5)*.9*lj*(.4+bz));diffuseColor.rgb*=1.-.25*la*smoothstep(.02,0.,abs(fract(r*24.)-.5)-.44)*(1.-smoothstep(.2,.8,fr*24.));mate=ban*(.12+.16*(g1-.5));}
  else{float v=r/.7;vec2 ex=vec2(dx.x,dFdx(v)),ey=vec2(dy.x,dFdy(v));vec4 l=textureGrad(tl,vec2(a,v),ex,ey);float nu=1.-step(.186,v);vec3 t=mix(vec3(.3,.31,.33),vColor*2.6,nu*step(.09,v));diffuseColor.rgb=t*l.r*(.85+.3*rz(vec2(a*7.,v*9.)));met=l.a;mate=.42*l.a;{float w=fwidth(v),ani=smoothstep(.8-w,.8+w,v)*(1.-smoothstep(.93-w,.93+w,v));vec3 ca=aro;if(arco>.5){float q=fract(a)*4.;ca=q<1.?vec3(.05,.23,.9):q<2.?vec3(.83,.05,.03):q<3.?vec3(.96,.5,.0):vec3(.03,.4,.09);}diffuseColor.rgb=mix(diffuseColor.rgb,ca*(.75+.6*l.r),ani);met=mix(met,.35,ani);}inc=(l.gb*2.-1.)*(1.-.0*bo);}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-mate,.25,1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 e=normalize(vO.xy+1e-5);normal=normalize(normal+(vEx*e.x+vEy*e.y)*inc.x+(vEy*e.x-vEx*e.y)*inc.y);}'); };
  return m;
}
const cGom = {}, cPin = {}, cGeo = {}, cRue = {}, cNum = {}, cNom = {};
const calco = (w, h, f) => { const t = lienzo(w, h, f); return new THREE.MeshStandardMaterial({ map: t, transparent: true, forceSinglePass: true, side: THREE.DoubleSide, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
const claro = c => new THREE.Color(c).getHSL({}).l > .55;
const dorsal = (num, l, c) => calco(512, 256, g => { g.scale(4, 4); g.font = `800 58px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c || (l ? '#111' : '#fff'); if (!c) { g.lineWidth = 8; g.strokeStyle = l ? '#fff' : '#000'; g.strokeText(num, 64, 34); } g.fillText(num, 64, 34); });
const letrero = (txt, fondo, liso) => calco(1536, 288, g => { g.scale(3, 3); if (liso) { g.fillStyle = liso; g.fillRect(0, 0, 512, 96); } g.font = `800 74px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = claro(fondo) ? '#111' : '#fff'; g.fillText(txt.toUpperCase(), 256, 52, 500); });
const matSombra = new THREE.MeshBasicMaterial({ map: lienzo(64, 64, g => { const d = g.createRadialGradient(32, 32, 8, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.8)'); d.addColorStop(.6, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
const geoSombra = new THREE.PlaneGeometry(6.6, 2.9).rotateX(-Math.PI / 2);
const luzT = new THREE.MeshBasicMaterial({ color: '#400' }), luzOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .5, .25) });
const geoLuz = new THREE.BoxGeometry(.04, .1, .12), geoNum = new THREE.PlaneGeometry(.5, .25), geoNom = new THREE.PlaneGeometry(1, .19), geoDisco = new THREE.RingGeometry(.09, .165, 24);

const unir = L => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3]]) { const o = []; for (const [G, x, y] of L) for (const q of G) { const a = q.attributes[k].array; for (let i = 0; i < a.length; i += 3) k === 'position' ? o.push(a[i] + x, a[i + 1] + y, a[i + 2]) : o.push(a[i], a[i + 1], a[i + 2]); } g.setAttribute(k, new THREE.Float32BufferAttribute(o, n)); } return g; };
/** Piezas fijas del auto en dos mallas (pintura y carbono). La pintura lleva atrás, sin dibujarse, el resto del auto: así la sombra sale en una sola orden. */
const fijo = (C, sano) => {
  const v = g => g.attributes.position.count, P = unir(sano ? [[[C.c[0]], 0, 0], [[C.t[0]], 0, 0]] : [[[C.c[0]], 0, 0]]), K = unir(sano ? [[[C.c[1]], 0, 0], [[C.t[1]], 0, 0]] : [[[C.c[1]], 0, 0]]), R = []; for (const [x, z, w, r] of EJES) { const g = new THREE.CylinderGeometry(r, r, w * .94, 30).rotateX(Math.PI / 2).toNonIndexed().translate(0, 0, z); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(v(g) * 3), 3)); R.push([[g], x, r]); }
  const S = unir([[[P, K], 0, 0], ...(sano ? [[C.d, ...PD]] : []), [C.a, ...PT], ...R]), n = v(P), g = indexar(ocluir(S, P, K)); g.setDrawRange(0, n); g.userData.n = n; return [g, indexar(K)];
};
const cOcl = {};
/** Sombra de contacto: cuánto cielo tapa el resto del auto en cada vértice. Se mide una vez en una grilla de 4 cm y sirve para todos los equipos. */
function ocluir(S, P, K) {
  const a = S.attributes.position.array, k = a.length + '-' + K.attributes.position.count, NX = 152, NY = 32, NZ = 54, H = .04;
  if (!cOcl[k]) {
    const G = new Uint8Array(NX * NY * NZ), cel = (x, y, z) => { const i = (x + 3) / H | 0, j = y / H | 0, l = (z + 1.08) / H | 0; return i < 0 || i >= NX || j < 0 || j >= NY || l < 0 || l >= NZ ? -1 : (i * NY + j) * NZ + l; };
    for (let i = 0; i < a.length; i += 9) { const u = [a[i + 3] - a[i], a[i + 4] - a[i + 1], a[i + 5] - a[i + 2]], v = [a[i + 6] - a[i], a[i + 7] - a[i + 1], a[i + 8] - a[i + 2]], n = Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / .03) + 1; for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const c = cel(a[i] + (u[0] * p + v[0] * q) / n, a[i + 1] + (u[1] * p + v[1] * q) / n, a[i + 2] + (u[2] * p + v[2] * q) / n); if (c >= 0) G[c] = 1; } }
    const D = Array.from({ length: 40 }, (_, i) => { const y = 1 - (i + .5) / 20, r = Math.sqrt(1 - y * y), t = i * 2.39996; return [r * Math.cos(t), y, r * Math.sin(t)]; }), memo = new Map();
    const medir = g => { const p = g.attributes.position.array, m = g.attributes.normal.array, o = new Float32Array(p.length / 3); for (let i = 0; i < p.length; i += 3) {
      const c = [p[i], p[i + 1], p[i + 2], m[i], m[i + 1], m[i + 2]].map(x => Math.round(x * 50)).join(); let r = memo.get(c); if (r === undefined) { r = 1; for (const e of [1, -1]) { let s = 0, w = 0; for (const d of D) { const f = e * (d[0] * m[i] + d[1] * m[i + 1] + d[2] * m[i + 2]); if (f < .1) continue; w += f; for (let t = 0; t < .5; t += .035) { const y = p[i + 1] + m[i + 1] * e * .065 + d[1] * t; if (y < 0) { s += f * .5; break; } const q = cel(p[i] + m[i] * e * .065 + d[0] * t, y, p[i + 2] + m[i + 2] * e * .065 + d[2] * t); if (q >= 0 && G[q]) { s += f * (1 - t * 1.6); break; } } } if (w) r = Math.min(r, Math.round(s / w * 64) / 64); } memo.set(c, r); } o[i / 3] = r; }
      // se promedia con los vecinos de la misma superficie para que no queden manchas de la grilla
      const K = Array.from({ length: o.length }, (_, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]].map(x => Math.round(x * 500)).join() + [m[i * 3], m[i * 3 + 1], m[i * 3 + 2]].map(x => Math.round(x * 4)).join()); for (let v = 0; v < 4; v++) { const M = new Map(); for (let i = 0; i < o.length; i++) { const t = i - i % 3, f = (o[t] + o[t + 1] + o[t + 2] + o[i]) / 4, q = M.get(K[i]); q ? (q[0] += f, q[1]++) : M.set(K[i], [f, 1]); } for (let i = 0; i < o.length; i++) { const q = M.get(K[i]); o[i] = q[0] / q[1]; } }
      return o; };
    const o = new Float32Array(a.length / 3); o.set(medir(P)); cOcl[k] = [o, medir(K)];
  }
  S.setAttribute('oc', new THREE.BufferAttribute(cOcl[k][0], 1)); K.setAttribute('oc', new THREE.BufferAttribute(cOcl[k][1], 1)); return S;
}
const EJES = [[1.62, .81, .28, .3525], [1.62, -.81, .28, .3525], [-1.78, .7625, .375, .355], [-1.78, -.7625, .375, .355]]; // 3,40 m entre ejes y 1,90 m de ancho, el máximo de 2026
/** Crea el auto. Devuelve un Group con .poner(auto, dt, lluvia) para animarlo, .goma(color) y .lejos(sí/no). */
export function crearAuto(equipo, piloto, colorGoma, bajo = false, propio = false, chico = false) {
  const g = new THREE.Group(); g.rotation.order = 'YZX'; g.userData.auto = true; const tam = bajo ? 1024 : (propio ? 4096 : 2048) / (chico ? 2 : 1), kP = equipo.id + (bajo ? 'b' : tam) + (equipo.marcas || ''), mP = cPin[kP] ||= bajo ? pinturaSimple(decoracion(equipo, tam)) : pintura(decoracion(equipo, tam), equipo), mG = bajo ? matRueda : cGom[piloto.num + equipo.id] ||= goma(librea(equipo).aro), uG = mG.userData.u; if (uG) uG.giro.value = 0; const mC = bajo ? matSimple : matFibra, C = cGeo[equipo.id] ||= { c: carroceria(equipo), t: trompa(equipo), d: flapD(equipo), a: flapT(equipo) }, chicos = [];
  const pieza = (k, x = 0, y = 0) => { const q = new THREE.Group(); C[k].forEach((geo, i) => { if (!geo.attributes.position.count) return; const m = new THREE.Mesh(geo, i ? mC : matLisa); m.receiveShadow = true; q.add(m); }); q.position.set(x, y, 0); g.add(q); return q; };
  if (bajo) { // una sola pieza: menos trabajo para el celular
    if (!C.u) { const G = [C.c, C.t], n = q => q.attributes.position.count, pi = []; C.u = unir([[C.c, 0, 0], [C.t, 0, 0], [C.d, ...PD], [C.a, ...PT]]); for (const q of G) for (const k of [0, 1]) for (let i = 0; i < n(q[k]); i++) pi.push(1 - k); while (pi.length < n(C.u)) pi.push(0); C.u.setAttribute('pin', new THREE.Float32BufferAttribute(pi, 1)); C.u = indexar(C.u); }
    g.add(new THREE.Mesh(C.u, mP));
  }
  const F = !bajo && (C.f ||= [fijo(C, true), fijo(C, false)]), mF = []; if (F) for (const i of [0, 1]) { const m = new THREE.Mesh(F[0][i], i ? mC : mP); m.receiveShadow = true; g.add(m); mF.push(m); }
  if (F) { const m = mF[0]; m.castShadow = true; m.onBeforeShadow = (r, o, c, s, geo) => { geo.setDrawRange(0, Infinity); }; m.onAfterShadow = (r, o, c, s, geo) => { geo.setDrawRange(0, geo.userData.n); }; }
  const fD = bajo ? new THREE.Group() : pieza('d', ...PD), fT = bajo ? new THREE.Group() : pieza('a', ...PT); if (bajo) { fT.position.set(...PT, 0); g.add(fT); }
  const s = new THREE.Mesh(geoSombra, matSombra); s.position.y = .035; g.add(s); s.material = bajo ? matSombra : (matSombra.suave ||= Object.assign(matSombra.clone(), { opacity: .55 }));
  const pon = (geo, mat, x, y, z, rx, ry, rz, e = 1, o = 'YXZ') => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, o); m.scale.setScalar(e); g.add(m); chicos.push(m); return m; };
  const li = librea(equipo), mn = cNum[piloto.num + equipo.id] ||= [[2, 1.86, 0], [0, -1.55, .86], [1, -1.55, .86]].map((q, i) => dorsal(piloto.num, claro(colorEn(li, ...q)), li.num?.[i ? 1 : 0])), alT = typeof li.alaT[2] === 'function' ? li.alaT[2](1) : li.alaT[2], nm = cNom[equipo.id] ||= Object.assign(letrero(equipo.nombre, alT, alT), { emissive: new THREE.Color('#fff'), emissiveIntensity: .3 });
  pon(geoNum, mn[0], 1.87, .513, 0, -Math.PI / 2 + .33, -Math.PI / 2, 0, .72); for (const q of [1, -1]) { pon(geoNum, mn[q > 0 ? 1 : 2], -1.55, .86, q * .012, 0, q > 0 ? 0 : Math.PI, 0, .62); }
  { const m = pon(geoNom, nm, -.178, .066, 0, .87, -Math.PI / 2, 0, .9); m.scale.y = .62; g.remove(m); m.material.emissiveMap = m.material.map; fT.add(m); }
  const luz = new THREE.Mesh(geoLuz, luzT); luz.position.set(-2.575, .33, 0); g.add(luz);
  let lej = false; const discos = [], R = [], mD = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, forceSinglePass: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, z, w, r] of EJES) {
    const p = new THREE.Group(), m = new THREE.Mesh(undefined, mG); m.userData = { w, r }; p.position.set(x, r, z); p.add(m); g.add(p); R.push(p); if (!bajo && x > 0) for (const q of [1, -1]) { const d = new THREE.Mesh(geoDisco, mD); d.position.z = q * w * .46; p.add(d); discos.push(d); }
  }
  let gAct = null, rot = 0, calor = 0, t = 0;
  g.goma = c => { if (c === gAct) return; gAct = c; if (uG) uG.banda.value.set(c); for (const p of R) { const m = p.children[0], { w, r } = m.userData; m.geometry = cRue[c + w] ||= indexar(rueda(w, r, c)); } };
  g.goma(colorGoma); g.lejos = si => { lej = si; for (const c of chicos) c.visible = !si; };
  g.poner = (a, dt, agua = 0) => {
    t += dt; if (uG) uG.giro.value = Math.min(.5, Math.abs(a.v) * (a.bloqueo ? .15 : 1) * .0035); rot -= (a.bloqueo ? .15 : a.patina ? 1.6 : 1) * a.v * dt / .35; for (const p of R) p.children[0].rotation.z = rot; R[0].rotation.y = R[1].rotation.y = a.volante * .3;
    calor += ((a.frenando && a.v > 25 ? 1 : 0) - calor) * Math.min(1, dt * (a.frenando ? 2.2 : 1.1)); mD.color.setRGB(3.2 * calor ** 1.5, .7 * calor ** 2, .08 * calor ** 3); for (const d of discos) d.visible = !lej && calor > .015;
    luz.material = a.frenando || (agua > .2 && t % .5 < .25) ? luzOn : luzT; if (!bajo) fT.rotation.z = -.5 * (a.ala || 0); fD.rotation.z = -.32 * (a.ala || 0); if (!bajo) { const s = !(a.dano > .55); fD.visible = s; mF.forEach((m, i) => { m.geometry = F[s ? 0 : 1][i]; }); }
    if (a.vib && a.v > 10) g.position.y += Math.random() * .022;
  };
  const mueve = new Set([g, fD, fT, ...R, ...R.map(p => p.children[0])]); g.traverse(o => { if (!mueve.has(o)) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); // lo que no se mueve respecto del auto se calcula una sola vez
  return g;
}
