// Modelo 3D del monoplaza, construido por código. Adelante = +X, arriba = +Y, izquierda = -Z.
import * as THREE from '../vendor/three.module.min.js';
import { lienzo, LETRA } from './texturas.js';
import { indexar } from './optimo.js';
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
      this.quad(R[j][i], R[j + 1][i], R[j + 1][k], R[j][k], color((S[j][0] + S[j + 1][0]) / 2, Math.sin(t), Math.cos(t)));
    }
    for (const [r, s, inv] of [[R[0], S[0], 0], [R.at(-1), S.at(-1), 1]]) for (let i = 0; i < m; i++) {
      const c = [s[0], s[1], s[2]], k = (i + 1) % m; inv ? this.tri(c, r[k], r[i], color(s[0], 0, 0)) : this.tri(c, r[i], r[k], color(s[0], 0, 0));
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
class Doble { constructor() { this.a = new Malla(); this.b = new Malla(); } de(c) { return c === NEGRO || c === CARB ? this.b : this.a; } quad(...q) { this.de(q[4]).quad(...q); } caja(...q) { this.de(q[6]).caja(...q); } barra(...q) { this.de(q[3]).barra(...q); }
  cuerpo(S, col, m, s) { const f = x => (...q) => { const c = col(...q); return this.de(c) === x ? c : null; }; this.a.cuerpo(S, f(this.a), m, s); this.b.cuerpo(S, f(this.b), m, s); } geos() { return [suavizar(this.a.geo()), suavizar(this.b.geo())]; } }
/** Perfil de ala curvo entre dos puntas: cuerda c, combadura k, altura y según la posición lateral. */
function ala(m, x, z0, z1, c, k, yf, col, inc = .3, esp = .012, N = 10) {
  const P = (u, z) => { const y = yf(z); return [x - u * c * Math.cos(inc), y + u * c * Math.sin(inc) - k * 4 * u * (1 - u), z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) { const a = z0 + (z1 - z0) * i / N, b = z0 + (z1 - z0) * (i + 1) / N, u = j / 5, v = (j + 1) / 5, up = q => [q[0], q[1] + esp, q[2]], A = P(u, a), B = P(v, a), C = P(v, b), D = P(u, b), co = typeof col === 'function' ? col((a + b) / 2) : col; m.quad(up(A), up(B), up(C), up(D), co); m.quad(A, D, C, B, CARB); }
}
function carroceria(e) {
  const m = new Doble(), { c1, c2, c3 } = e;
  // Trompa y monocasco
  m.cuerpo([[2.74, .2, 0, .035, .07], [2.62, .22, 0, .065, .12], [2.3, .28, 0, .1, .15], [1.9, .36, 0, .14, .18], [1.3, .45, 0, .195, .235], [.75, .47, 0, .24, .32], [.35, .46, 0, .25, .37]],
    (x, s, c) => x > 2.4 ? c3 : s < -.35 ? c2 : Math.abs(c) < .2 && s > 0 && x < 2.3 && x > 1.2 ? c2 : c1, 28);
  m.cuerpo([[.4, .42, 0, .22, .37], [0, .42, 0, .22, .39], [-.55, .42, 0, .22, .4]], (x, s) => s > .5 ? NEGRO : c1);
  for (const q of [1, -1]) m.cuerpo([[.52, .62, q * .32, .05, .05], [.2, .67, q * .33, .085, .08], [-.1, .7, q * .33, .095, .085], [-.6, .74, q * .26, .11, .11]], () => c1, 14);
  // Toma de aire, cubierta de motor y aleta
  m.cuerpo([[-.4, .88, 0, .17, .15, 3], [-.62, .85, 0, .22, .185, 2.8], [-.9, .77, 0, .27, .215], [-1.4, .66, 0, .26, .22], [-2.05, .5, 0, .17, .13], [-2.45, .42, 0, .09, .07]],
    (x, s) => x > -.47 ? NEGRO : x > -.8 ? c3 : s > .55 ? c1 : x < -1.7 ? c2 : c1, 26);
  m.cuerpo([[-.41, .885, 0, .12, .105, 3], [-.395, .885, 0, .115, .1, 3]], () => NEGRO, 16, 1);
  m.quad([-.85, 1.02, .012], [-2.1, .6, .012], [-2.25, .9, .012], [-1.4, 1.05, .012], c2); m.quad([-1.4, 1.05, -.012], [-2.25, .9, -.012], [-2.1, .6, -.012], [-.85, 1.02, -.012], c2);
  m.barra([-.55, 1.05, 0], [-.55, 1.16, 0], .018, NEGRO); m.caja(-.55, 1.17, 0, .1, .05, .16, CARB); // cámara
  // Pontones con socavado y bajada hacia atrás
  for (const q of [1, -1]) {
    m.cuerpo([[.44, .5, q * .55, .13, .21, 4], [.3, .49, q * .565, .165, .235, 3.8], [.1, .465, q * .575, .185, .25, 3.4], [-.6, .41, q * .53, .19, .255, 3], [-1.1, .345, q * .46, .16, .23, 2.8], [-1.6, .27, q * .37, .11, .17], [-2, .23, q * .29, .07, .1]],
      (x, s) => x > .36 ? NEGRO : s < -.5 ? CARB : x < -1 ? c2 : s > .75 && x < .1 && x > -.7 ? c3 : c1, 26);
    m.cuerpo([[.6, .78, q * .66, .035, .07, 3], [.52, .78, q * .66, .055, .1, 3], [.47, .78, q * .66, .055, .1, 3]], x => x < .5 ? NEGRO : c1, 12, 2); m.barra([.45, .6, q * .38], [.5, .75, q * .6], .014, NEGRO); // espejos
    for (let k = 0; k < 4; k++) m.quad([-.95 - k * .13, .555 - k * .025, q * .36], [-1.0 - k * .13, .555 - k * .025, q * .36], [-1.03 - k * .13, .5 - k * .028, q * .56], [-.98 - k * .13, .5 - k * .028, q * .56], NEGRO); // branquias
    m.cuerpo([[.95, .24, q * .55, .11, .012, 6], [.6, .26, q * .62, .14, .012, 6], [.42, .22, q * .66, .1, .012, 6]], () => CARB, 10, 2); // deflectores
  }
  // Piso, difusor y plancha
  for (const [y, col] of [[.075, CARB], [.045, NEGRO]]) { m.quad([.85, y, -.4], [.4, y, -.74], [-2, y, -.74], [-2, y, .74], col); m.quad([.85, y, -.4], [-2, y, .74], [.4, y, .74], [.85, y, .4], col); }
  for (const q of [1, -1]) { m.caja(-.8, .1, q * .755, 2.2, .05, .03, CARB); m.caja(-.7, .13, q * .755, 1.2, .012, .035, c3); for (const z of [.12, .28, .44]) m.quad([-1.95, .06, q * z], [-2.3, .11, q * (z + .04)], [-2.42, .28, q * (z + .05)], [-1.95, .08, q * z], NEGRO); }
  m.quad([-1.95, .07, -.5], [-1.95, .07, .5], [-2.45, .3, .54], [-2.45, .3, -.54], CARB); m.cuerpo([[-2, .3, 0, .13, .16, 3], [-2.5, .32, 0, .09, .07, 3]], () => CARB, 12, 1); m.cuerpo([[-2.2, .47, 0, .05, .05, 2], [-2.52, .47, 0, .05, .05, 2]], () => '#6b6259', 12, 1);
  // Alerón trasero (el flap móvil va aparte)
  for (const q of [1, -1]) { m.cuerpo([[-2.16, .62, q * .5, .3, .009, 7], [-2.3, .64, q * .5, .33, .011, 7], [-2.6, .66, q * .5, .32, .011, 7], [-2.74, .68, q * .5, .29, .009, 7]], (x, s) => s < -.5 ? NEGRO : c2, 16, 2); m.barra([-2.35, .35, q * .08], [-2.44, .82, q * .08], .02, NEGRO); }
  ala(m, -2.3, -.49, .49, .3, .035, () => .81, NEGRO, .12); ala(m, -2.38, -.49, .49, .2, .02, () => .4, CARB, .25);
  // Halo, casco, volante y manos
  const h = []; for (let i = 0; i <= 20; i++) { const t = -Math.PI * .62 + i / 20 * Math.PI * 1.24; h.push([-.12 + .56 * Math.cos(t), .83 + .05 * Math.cos(t), .33 * Math.sin(t)]); }
  { const an = h.map(([x, y, z], i) => { const a = h[Math.max(0, i - 1)], b = h[Math.min(20, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; return Array.from({ length: 10 }, (_, k) => { const t = k / 10 * Math.PI * 2, u = Math.cos(t) * .036, v = Math.sin(t) * .03; return [x + nx * u, y + v, z + nz * u]; }); });
    for (let i = 0; i < 20; i++) for (let k = 0; k < 10; k++) { const q = (k + 1) % 10; m.quad(an[i][k], an[i + 1][k], an[i + 1][q], an[i][q], i > 5 && i < 14 ? NEGRO : c2); } }
  m.barra([.44, .87, 0], [.64, .66, 0], .026, NEGRO);
  m.cuerpo([[.07, .765, 0, .05, .06, 2], [.02, .78, 0, .1, .1, 2], [-.1, .79, 0, .138, .125, 2], [-.24, .78, 0, .1, .1, 2], [-.29, .77, 0, .04, .05, 2]], (x, s) => x > -.06 && s > -.15 && s < .62 ? NEGRO : s > .7 ? c3 : c2, 20);
  m.caja(-.42, .72, 0, .3, .26, .34, NEGRO); m.caja(.33, .68, 0, .03, .13, .25, NEGRO); m.caja(.312, .7, 0, .01, .05, .09, '#7fd4ff'); for (const q of [1, -1]) { m.cuerpo([[.35, .68, q * .13, .035, .03, 2], [.28, .68, q * .14, .04, .035, 2]], () => c3, 8, 1); m.barra([.28, .67, q * .14], [-.02, .6, q * .2], .03, c2); }
  // Suspensión y tomas de freno
  for (const q of [1, -1]) {
    m.barra([1.78, .43, q * .16], [1.62, .43, q * .66], .013, NEGRO); m.barra([1.35, .45, q * .22], [1.58, .43, q * .66], .013, NEGRO); m.barra([1.55, .33, q * .19], [1.6, .47, q * .64], .013, NEGRO);
    m.barra([1.78, .27, q * .15], [1.62, .22, q * .66], .013, NEGRO); m.barra([1.35, .29, q * .2], [1.58, .22, q * .66], .013, NEGRO);
    m.barra([-1.35, .42, q * .2], [-1.72, .44, q * .6], .015, NEGRO); m.barra([-2.15, .4, q * .1], [-1.78, .44, q * .6], .015, NEGRO); m.barra([-1.6, .24, q * .15], [-1.72, .24, q * .6], .016, NEGRO); m.barra([-1.95, .33, 0], [-1.75, .35, q * .6], .024, NEGRO);
    m.cuerpo([[1.8, .35, q * .64, .1, .025, 3], [1.6, .35, q * .65, .16, .03, 3], [1.42, .35, q * .64, .12, .02, 3]], () => CARB, 10, 1); m.cuerpo([[-1.55, .36, q * .58, .1, .025, 3], [-1.75, .36, q * .59, .17, .03, 3], [-1.95, .36, q * .58, .12, .02, 3]], () => CARB, 10, 1);
  }
  return m.geos();
}
/** Alerón delantero de cuatro planos, aparte porque se rompe. */
function trompa(e) {
  const m = new Doble(), { c1, c2, c3 } = e, yf = b => z => b + .05 * Math.max(0, (Math.abs(z) - .5) / .4) ** 2 - .02 * Math.cos(z * 3.4);
  for (const q of [1, -1]) { const a = Math.min(q * .02, q * .9), b = Math.max(q * .02, q * .9); ala(m, 2.86, a, b, .2, .012, yf(.085), NEGRO, .08); ala(m, 2.7, a + (q > 0 ? .1 : 0), b - (q < 0 ? .1 : 0), .16, .012, yf(.115), c1, .26);
    m.cuerpo([[2.86, .15, q * .91, .09, .008, 7], [2.65, .17, q * .92, .12, .011, 7], [2.3, .19, q * .93, .14, .01, 7]], (x, s) => s > -.2 ? c2 : NEGRO, 12, 2); m.barra([2.66, .12, q * .09], [2.6, .24, q * .07], .018, NEGRO); m.quad([2.62, .06, q * .93], [2.32, .06, q * .93], [2.32, .06, q * .99], [2.56, .06, q * .99], c3); }
  return m.geos();
}
function flapD(e) { const m = new Doble(); for (const q of [1, -1]) { const a = Math.min(q * .14, q * .89), b = Math.max(q * .14, q * .89), yf = z => .05 * Math.max(0, (Math.abs(z) - .5) / .4) ** 2; ala(m, .0, a, b, .14, .012, yf, e.c3, .42); ala(m, -.11, a, b, .12, .012, z => yf(z) + .055, e.c1, .55); } return m.geos(); }
function flapT(e) { const m = new Doble(); ala(m, 0, -.485, .485, .2, .02, () => 0, e.c1, .62, .014); return m.geos(); }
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
/** Decoración del equipo. Las marcas son inventadas; en el modo carrera el auto propio lleva las que firmó. */
function decoracion(e, ancho) {
  const S = ancho / LX, k = [...e.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7) >>> 0, M = [...(e.marcas || []), ...MARCAS.map((_, i) => MARCAS[(k + i * 7) % MARCAS.length])], est = k % 4;
  const t = lienzo(LX * S | 0, ALTO * S | 0, g => {
    g.scale(S, S); g.textAlign = 'center'; g.textBaseline = 'middle';
    const X = x => x + 2.85, letra = (txt, x, y, al, an, c, esp) => { g.save(); g.translate(X(x), y); if (esp) g.scale(-1, 1); g.fillStyle = c; g.font = `800 ${al * 100}px ${LETRA}`; g.scale(.01, .01); g.fillText(txt.toUpperCase(), 0, 0, an * 100); g.restore(); };
    const gr = new THREE.Color(e.c1).getHSL({}), s1 = claro(e.c1) || (gr.s < .3 && gr.l > .4) ? '#101214' : '#ffffff', s2 = claro(e.c2) ? '#101214' : '#ffffff', faja = (p, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(X(x), y) : g.moveTo(X(x), y)); g.closePath(); g.fill(); g.globalAlpha = 1; };
    // emblema inventado de cada marca, a la izquierda del nombre
    const emblema = (n, x, y, r, c) => { const h = [...n].reduce((s, q) => s * 33 + q.charCodeAt(0) >>> 0, 5); g.save(); g.translate(X(x), y); g.scale(r, r); g.fillStyle = g.strokeStyle = c; g.lineWidth = .32; g.beginPath(); if (h % 5 === 0) { g.arc(0, 0, .8, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, .3, 0, 7); g.fill(); } else if (h % 5 === 1) { g.moveTo(-1, .8); g.lineTo(0, -1); g.lineTo(1, .8); g.lineTo(.45, .8); g.lineTo(0, -.1); g.lineTo(-.45, .8); g.fill(); } else if (h % 5 === 2) { for (const i of [-1, 0, 1]) { g.moveTo(-.9 + i * .25, i * .62 - .2); g.lineTo(.8 + i * .25, i * .62 - .2); g.lineTo(.6 + i * .25, i * .62 + .2); g.lineTo(-1.1 + i * .25, i * .62 + .2); } g.fill(); } else if (h % 5 === 3) { g.moveTo(0, -1); g.lineTo(1, 0); g.lineTo(0, 1); g.lineTo(-1, 0); g.closePath(); g.moveTo(0, -.45); g.lineTo(-.45, 0); g.lineTo(0, .45); g.lineTo(.45, 0); g.closePath(); g.fill(); } else { g.arc(0, 0, .9, .6, 3.9); g.stroke(); g.beginPath(); g.arc(.25, -.05, .42, 0, 7); g.fill(); } g.restore(); };
    const marca = (n, x, y, al, an, c, q) => { g.font = `800 100px ${LETRA}`; const w = Math.min(an, g.measureText(n.toUpperCase()).width * al / 100), r = al * .36, d = r * 1.25 * (q ? 1 : -1); emblema(n, x + (q ? 1 : -1) * (w / 2 + r * .2), y, r, c); letra(n, x - d * .9, y, al, an, c, q); };
    // Fondo casi transparente del color de las letras: sin él, el borde de cada letra se mezcla con negro
    const halo = (c, x0, y0, w, h) => { if (c === '#ffffff') { g.fillStyle = 'rgba(255,255,255,.0042)'; g.fillRect(X(x0), y0, w, h); } }; halo(s2, -2.85, 0, .75, LY * 2); halo(s1, -2.1, 0, 5.05, LY * 2); halo(s2, -2.85, LY * 2, 5.8, LZ);
    for (const q of [0, 1]) {
      const y0 = q * LY, Y = y => y0 + LY - y, F = (p, c, a) => faja(p.map(([x, y]) => [x, Y(y)]), c, a); g.save(); g.beginPath(); g.rect(0, y0, LX, LY); g.clip();
      // franjas del pontón y de la cubierta del motor, distintas según el equipo
      if (est === 0) for (let i = 0; i < 5; i++) F([[-.72 - i * .11, .1], [-.68 - i * .11 + .02 * i, .1], [-.5 - i * .11 + .02 * i, .6], [-.54 - i * .11, .6]], e.c3, .95 - i * .15);
      if (est === 1) { F([[.36, .3], [-1.1, .3], [-1.3, .22], [.36, .25]], e.c3); F([[.36, .235], [-1.35, .205], [-1.4, .19], [.36, .215]], e.c2); }
      if (est === 2) for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const r = .026 * (1 - i / 26); g.fillStyle = e.c2; g.beginPath(); g.arc(X(-1 + i * .05 + (j % 2) * .025), Y(.2 + j * .045), r, 0, 7); g.fill(); }
      if (est === 3) { F([[-.55, .1], [-1.02, .1], [-.75, .62], [-.45, .62]], e.c2); F([[-.48, .1], [-.53, .1], [-.43, .62], [-.38, .62]], e.c3); }
      F([[-1.42, .98], [-1.56, .98], [-1.86, .6], [-1.72, .6]], e.c3, .95); F([[-1.6, .98], [-1.64, .98], [-1.94, .6], [-1.9, .6]], e.c3, .8); F([[2.2, .345], [1.46, .4215], [1.46, .4037], [2.2, .335]], e.c3); F([[.9, .479], [.7, .5], [.7, .478], [.9, .459]], e.c3);
      letra(e.nombre, -.14, Y(.49), .14, .72, s1, q); marca(M[1], -.16, Y(.385), .055, .42, s1, q); marca(M[0], -1.2, Y(.77), .1, .42, s1, q); marca(M[2], 1.18, Y(.455), .08, .42, s1, q); marca(M[3], -2.45, Y(.8), .09, .36, s2, q); marca(M[4], -2.45, Y(.62), .055, .34, s2, q); marca(M[5], 2.56, Y(.225), .045, .28, s2, q);
      // la pintura se oscurece hacia abajo y hacia atrás, como los degradados de los autos reales
      { const d = g.createLinearGradient(X(-.35), 0, X(-1.05), 0); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,.34)'); g.globalCompositeOperation = 'destination-over'; g.fillStyle = d; g.fillRect(X(-1.05), Y(.58), .7, .4); g.globalCompositeOperation = 'source-over'; }
      // tapas, tornillos y etiquetas de seguridad
      { const l = (x, y, w, h, r) => { g.beginPath(); g.roundRect(X(x), Y(y), w, h, r); g.stroke(); }; g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = .003; l(-1.52, .72, .16, .1, .018); l(.8, .5, .2, .1, .02); l(-.98, .4, .13, .09, .015); g.fillStyle = 'rgba(15,15,18,.65)'; for (const [x, y, w, h] of [[-1.52, .72, .16, .1], [.8, .5, .2, .1], [-.98, .4, .13, .09]]) for (const a of [.014, w - .014]) for (const b of [.014, h - .014]) { g.beginPath(); g.arc(X(x + a), Y(y - b), .0042, 0, 7); g.fill(); }
        const px = .56, py = Y(.575); g.fillStyle = '#c8161d'; g.beginPath(); g.arc(X(px), py, .02, 0, 7); g.fill(); letra('E', px, py + .001, .03, .04, '#ffffff', q); g.fillStyle = '#ffcf1a'; g.beginPath(); g.moveTo(X(px + .06), py - .02); g.lineTo(X(px + .083), py + .018); g.lineTo(X(px + .037), py + .018); g.fill(); letra('!', px + .06, py + .004, .026, .03, '#111111', q); }
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .005; for (const L of [[[1.92, .2], [1.92, .52]], [[.62, .2], [.7, .75]], [[-.82, .6], [-.95, 1.08]], [[-1.78, .3], [-1.7, .85]], [[.02, .22], [.02, .4]], [[.02, .22], [-1, .22]]]) { g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.stroke(); const [[a, b], [c, d]] = L, n = 9; g.fillStyle = 'rgba(20,20,22,.6)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(X(a + (c - a) * i / n + .022), Y(b + (d - b) * i / n), .0045, 0, 7); g.fill(); } } // juntas y remaches
      g.restore();
    }
    const Z = z => LY * 2 + LZ / 2 + z; g.save(); g.translate(X(1.5), Z(0)); g.rotate(-Math.PI / 2); g.fillStyle = claro(e.c2) ? '#101214' : '#fff'; g.font = `800 9px ${LETRA}`; g.scale(.01, .01); g.fillText(M[0].toUpperCase(), 0, 0, 24); g.restore();
    g.fillStyle = 'rgba(10,10,12,.7)'; for (const x of [2.12, 1.05]) for (const z of [-.045, .045]) { g.beginPath(); g.arc(X(x), Z(z), .006, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .005; for (const x of [1.92, .66]) { g.beginPath(); g.moveTo(X(x), Z(-.4)); g.lineTo(X(x), Z(.4)); g.stroke(); }
  }); t.anisotropy = 16; return t;
}
const RUIDO = 'float hz(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1.,0.)),f.x),mix(hz(i+vec2(0.,1.)),hz(i+1.),f.x),f.y);}';
/** Oclusión medida por vértice (atributo oc; sin él no oscurece) y barniz que refleja más de canto. */
const SOMBRA = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float oc;varying float vOc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOc=oc;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOc;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nclearcoatRadiance*=1.8;iblIrradiance*=1.6;radiance*=1.5;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
  {float li=1.-clamp((vOc-.1)*1.3,0.,.88),l2=li*sqrt(li);reflectedLight.indirectDiffuse*=li;reflectedLight.indirectSpecular*=l2;clearcoatSpecularIndirect*=l2;reflectedLight.directDiffuse*=.65+.35*li;}`); };
/** Terminación de cada equipo: [barniz, rugosidad del barniz, rugosidad de la base, metal, escamas]. */
const ACABADOS = [[1, .035, .45, .05, 0], [.6, .3, .5, .1, .15], [1, .05, .4, .22, 1]];
/** Pintura: decoración proyectada de costado y de arriba, casco, escape y el polvo fino que se junta abajo. */
function pintura(tex, e) {
  const m = matPint.clone(), k = e ? [...e.id].reduce((s, c) => s * 37 + c.charCodeAt(0) >>> 0, 11) % 3 : 0, [cc, cr, ro, me, es] = ACABADOS[k]; Object.assign(m, { clearcoat: cc, clearcoatRoughness: cr, roughness: ro, metalness: me }); const u = { es: { value: es }, cb: { value: new THREE.Color(e && claro(e.c2) ? '#15171b' : '#f4f4f4') } };
  m.customProgramCacheKey = () => 'pintura' + !!tex; m.onBeforeCompile = s => {
    PASA(s); SOMBRA(s); Object.assign(s.uniforms, u); if (tex) s.uniforms.td = { value: tex };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}float sucio,esc_;uniform float es;uniform vec3 cb;${RUIDO}${tex ? 'uniform sampler2D td;' : ''}`).replace('#include <color_fragment>', `#include <color_fragment>\nesc_=0.;\n{${tex ? `
      vec3 nn=normalize(vNo)*(gl_FrontFacing?1.:-1.);float co=smoothstep(.42,.5,abs(nn.z)),ar=(1.-co)*smoothstep(.3,.45,nn.y);float ux=(vO.x+2.85)/${LX.toFixed(2)};
      vec4 a=texture2D(td,vec2(ux,1.-(${LY.toFixed(2)}*(nn.z>0.?1.:2.)-vO.y)/${ALTO.toFixed(2)})),b=texture2D(td,vec2(ux,1.-(${(LY * 2 + LZ / 2).toFixed(3)}+vO.z)/${ALTO.toFixed(2)}));
      bool cas=vO.x>-.31&&vO.x<.09&&vO.y>.655&&abs(vO.z)<.15,no=cas||(vO.x<-1.85&&abs(vO.z)<.3)||(vO.x>2.24&&abs(vO.z)<.6);if(!no){diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb,a.a*co);diffuseColor.rgb=mix(diffuseColor.rgb,b.rgb,b.a*ar);}
      if(cas){vec3 p=vO-vec3(-.1,.79,0.);float w=max(fwidth(p.z),.0008)*.7,c1_=1.-smoothstep(.014-w,.014+w,abs(p.z)),d=p.y-.02+p.x*.45,c2_=(1.-smoothstep(.011-w,.011+w,abs(d)))*step(.05,abs(p.z)),c3_=(1.-smoothstep(.004-w,.004+w,abs(d-.024)))*step(.05,abs(p.z));diffuseColor.rgb=mix(diffuseColor.rgb,cb,max(max(c1_,c2_),c3_));}
      esc_=step(vO.x,-2.19)*step(abs(vO.z),.056)*step(.41,vO.y)*step(vO.y,.53);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.3,.2),vec3(.2,.24,.42),smoothstep(-2.3,-2.5,vO.x)),esc_);` : ''}
      float q=rz(vec2(vO.x*2.2,vO.y*70.+vO.z*38.))*.65+rz(vec2(vO.x*90.,vO.y*110.+vO.z*70.))*.35;sucio=clamp(smoothstep(.34,.05,vO.y)*.6+smoothstep(.7,.0,abs(vO.x-.85))*smoothstep(.42,.15,vO.y)*.25+smoothstep(-2.1,-2.7,vO.x)*.08,0.,1.)*smoothstep(.2,.85,q)*${tex ? '.7' : '0.'};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.043,.04),sucio*.6);
      vec3 ce=floor(vO*700.);float lj=1.-smoothstep(.25,1.1,length(fwidth(vO))*700.);diffuseColor.rgb*=1.+es*lj*(fract(sin(dot(ce,vec3(12.98,78.23,37.7)))*4375.5)-.45)*.55;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.8,sucio),.3,esc_);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor*(1.-sucio),1.,esc_);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-sucio*.8)*(1.-esc_);');
  }; return m;
}
const matLisa = pintura(null);
/** Fibra de carbono: sarga de 2 x 2 con mechas de 1 cm; de lejos se funde en un tono parejo. */
const matFibra = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: .2, clearcoat: .7, clearcoatRoughness: .12, side: THREE.DoubleSide });
matFibra.customProgramCacheKey = () => 'fibra'; matFibra.onBeforeCompile = s => { PASA(s); SOMBRA(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}float mecha,vis;`).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 n=abs(vNo);vec2 p=(n.y>n.x&&n.y>n.z?vO.xz:n.z>n.x?vO.xy:vO.zy)*95.;vec2 c=floor(p),f=fract(p);float cu=mod(c.x+c.y,4.)<2.?1.:0.,b=cu>.5?f.y:f.x,h=cu>.5?f.x:f.y,ve=1.-smoothstep(.25,.9,max(fwidth(p.x),fwidth(p.y)));
  vis=step(-.07,vO.x)*step(vO.x,.1)*step(.66,vO.y)*step(vO.y,.93)*step(abs(vO.z),.14);mecha=((cu>.5?.55:-.45)+.35*sin(h*3.1416)-.5*pow(abs(b*2.-1.),4.))*ve*(1.-vis);diffuseColor.rgb*=1.45+1.25*mecha;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.5,.16,.03),vec3(.04,.12,.42),smoothstep(.72,.86,vO.y)),vis);}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor-.16*mecha,.2,1.),.12,vis);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.95,vis);'); };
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
function goma() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), u = m.userData.u = { giro: { value: 0 }, banda: { value: new THREE.Color() } };
  m.customProgramCacheKey = () => 'goma'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { tf: { value: tFlanco }, tl: { value: tLlanta } }); PASA(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEx,vEy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEx=normalize(normalMatrix*vec3(1.,0.,0.));vEy=normalize(normalMatrix*vec3(0.,1.,0.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${VARS}varying vec3 vEx,vEy;uniform sampler2D tf,tl;uniform float giro;uniform vec3 banda;float mate,met;vec2 inc;${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n{float R=length(vO.xy),r=R/.35,la=smoothstep(.5,.7,abs(vNo.z)),a=atan(vO.y,vO.x)/6.28318,u=a*-sign(vO.z);vec2 dx=vec2(dFdx(u),0.),dy=vec2(dFdy(u),0.);if(abs(dx.x)>.4)dx.x-=sign(dx.x);if(abs(dy.x)>.4)dy.x-=sign(dy.x);
  float px=max(abs(dx.x),abs(dy.x)),bo=smoothstep(.02,.12,giro);dx.x+=giro*(dx.x<0.?-1.:1.);mate=0.;met=0.;inc=vec2(0.);float go=step(.7,r);
  if(r>.7){float v=(r-.72)/.245;vec2 ex=vec2(dx.x,dFdx(v)),ey=vec2(dy.x,dFdy(v));
    float b2=fract(a*2.),wb=px*2.+.0004,ma=mix(smoothstep(0.,wb,b2)*(1.-smoothstep(.7222-wb,.7222,b2)),.7222,bo),fr=fwidth(r),an_=smoothstep(.79-fr,.79,r)*(1.-smoothstep(.858,.858+fr,r));if(la>.5&&r>.78&&r<.87)diffuseColor.rgb=mix(vec3(.0103,.0103,.0116),banda*.92,an_*ma);
    if(v>0.&&v<1.){float te=textureGrad(tf,vec2(fract(u),v),ex,ey).a*la;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),te*.85);}
    float g1=rz(vec2(vO.z*46.,a*5.)),g2=rz(vec2(a*620.,vO.z*240.)),bz=abs(vO.z)/.19,ban=1.-la,lj=1.-smoothstep(.3,1.2,px*620.);
    diffuseColor.rgb*=mix(1.,.8+.35*g1,ban);diffuseColor.rgb+=ban*vec3(.011,.011,.012)*(.4+g1*.6+(g2-.5)*.9*lj*(.4+bz));diffuseColor.rgb*=1.-.25*la*smoothstep(.02,0.,abs(fract(r*24.)-.5)-.44)*(1.-smoothstep(.2,.8,fr*24.));mate=ban*(.12+.16*(g1-.5));}
  else{float v=r/.7;vec2 ex=vec2(dx.x,dFdx(v)),ey=vec2(dy.x,dFdy(v));vec4 l=textureGrad(tl,vec2(a,v),ex,ey);float nu=1.-step(.186,v);vec3 t=mix(vec3(.94,.97,1.),vColor*2.6,nu*step(.09,v));diffuseColor.rgb=t*l.r*(.85+.3*rz(vec2(a*7.,v*9.)));met=l.a;mate=.42*l.a;inc=(l.gb*2.-1.)*(1.-.0*bo);}}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-mate,.25,1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 e=normalize(vO.xy+1e-5);normal=normalize(normal+(vEx*e.x+vEy*e.y)*inc.x+(vEy*e.x-vEx*e.y)*inc.y);}'); };
  return m;
}
const cGom = {}, cPin = {}, cGeo = {}, cRue = {}, cNum = {}, cNom = {};
const calco = (w, h, f) => { const t = lienzo(w, h, f); return new THREE.MeshStandardMaterial({ map: t, transparent: true, forceSinglePass: true, side: THREE.DoubleSide, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
const claro = c => new THREE.Color(c).getHSL({}).l > .55;
const dorsal = (num, e) => calco(512, 256, g => { g.scale(4, 4); g.font = `800 58px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; const l = claro(e.c1); g.strokeStyle = l ? '#fff' : '#000'; g.fillStyle = l ? '#111' : '#fff'; g.strokeText(num, 64, 34); g.fillText(num, 64, 34); });
const letrero = (txt, fondo, liso) => calco(1536, 288, g => { g.scale(3, 3); if (liso) { g.fillStyle = liso; g.fillRect(0, 0, 512, 96); } g.font = `800 74px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = claro(fondo) ? '#111' : '#fff'; g.fillText(txt.toUpperCase(), 256, 52, 500); });
const matSombra = new THREE.MeshBasicMaterial({ map: lienzo(64, 64, g => { const d = g.createRadialGradient(32, 32, 8, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.8)'); d.addColorStop(.6, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
const geoSombra = new THREE.PlaneGeometry(6.6, 2.9).rotateX(-Math.PI / 2);
const luzT = new THREE.MeshBasicMaterial({ color: '#400' }), luzOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .5, .25) });
const geoLuz = new THREE.BoxGeometry(.04, .1, .12), geoNum = new THREE.PlaneGeometry(.5, .25), geoNom = new THREE.PlaneGeometry(1, .19), geoDisco = new THREE.RingGeometry(.09, .165, 24);

const unir = L => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3]]) { const o = []; for (const [G, x, y] of L) for (const q of G) { const a = q.attributes[k].array; for (let i = 0; i < a.length; i += 3) k === 'position' ? o.push(a[i] + x, a[i + 1] + y, a[i + 2]) : o.push(a[i], a[i + 1], a[i + 2]); } g.setAttribute(k, new THREE.Float32BufferAttribute(o, n)); } return g; };
/** Piezas fijas del auto en dos mallas (pintura y carbono). La pintura lleva atrás, sin dibujarse, el resto del auto: así la sombra sale en una sola orden. */
const fijo = (C, sano) => {
  const v = g => g.attributes.position.count, P = unir(sano ? [[[C.c[0]], 0, 0], [[C.t[0]], 0, 0]] : [[[C.c[0]], 0, 0]]), K = unir(sano ? [[[C.c[1]], 0, 0], [[C.t[1]], 0, 0]] : [[[C.c[1]], 0, 0]]), R = []; for (const [x, z, w, r] of EJES) { const g = new THREE.CylinderGeometry(r, r, w * .94, 30).rotateX(Math.PI / 2).toNonIndexed().translate(0, 0, z); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(v(g) * 3), 3)); R.push([[g], x, r]); }
  const S = unir([[[P, K], 0, 0], ...(sano ? [[C.d, 2.55, .155]] : []), [C.a, -2.5, .855], ...R]), n = v(P), g = indexar(ocluir(S, P, K)); g.setDrawRange(0, n); g.userData.n = n; return [g, indexar(K)];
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
const EJES = [[1.6, .82, .3, .345], [1.6, -.82, .3, .345], [-1.75, .79, .38, .355], [-1.75, -.79, .38, .355]];
/** Crea el auto. Devuelve un Group con .poner(auto, dt, lluvia) para animarlo, .goma(color) y .lejos(sí/no). */
export function crearAuto(equipo, piloto, colorGoma, bajo = false, propio = false, chico = false) {
  const g = new THREE.Group(); g.rotation.order = 'YZX'; g.userData.auto = true; const tam = (propio ? 4096 : 2048) / (chico ? 2 : 1), kP = equipo.id + tam + (equipo.marcas || ''), mP = bajo ? matSimple : cPin[kP] ||= pintura(decoracion(equipo, tam), equipo), mG = bajo ? matRueda : cGom[piloto.num + equipo.id] ||= goma(), uG = mG.userData.u; if (uG) uG.giro.value = 0; const mC = bajo ? matSimple : matFibra, C = cGeo[equipo.id] ||= { c: carroceria(equipo), t: trompa(equipo), d: flapD(equipo), a: flapT(equipo) }, chicos = [];
  const pieza = (k, x = 0, y = 0) => { const q = new THREE.Group(); C[k].forEach((geo, i) => { if (!geo.attributes.position.count) return; const m = new THREE.Mesh(geo, i ? mC : matLisa); m.receiveShadow = true; q.add(m); }); q.position.set(x, y, 0); g.add(q); return q; };
  if (bajo) { const m = new THREE.Mesh(C.u ||= unir([[C.c, 0, 0], [C.t, 0, 0], [C.d, 2.55, .155], [C.a, -2.5, .855]]), matSimple); g.add(m); } // una sola pieza: menos trabajo para el celular
  const F = !bajo && (C.f ||= [fijo(C, true), fijo(C, false)]), mF = []; if (F) for (const i of [0, 1]) { const m = new THREE.Mesh(F[0][i], i ? mC : mP); m.receiveShadow = true; g.add(m); mF.push(m); }
  if (F) { const m = mF[0]; m.castShadow = true; m.onBeforeShadow = (r, o, c, s, geo) => { geo.setDrawRange(0, Infinity); }; m.onAfterShadow = (r, o, c, s, geo) => { geo.setDrawRange(0, geo.userData.n); }; }
  const fD = bajo ? new THREE.Group() : pieza('d', 2.55, .155), fT = bajo ? new THREE.Group() : pieza('a', -2.5, .855); if (bajo) { fT.position.set(-2.5, .855, 0); g.add(fT); }
  const s = new THREE.Mesh(geoSombra, matSombra); s.position.y = .035; g.add(s); s.material = bajo ? matSombra : (matSombra.suave ||= Object.assign(matSombra.clone(), { opacity: .55 }));
  const pon = (geo, mat, x, y, z, rx, ry, rz, e = 1, o = 'YXZ') => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, o); m.scale.setScalar(e); g.add(m); chicos.push(m); return m; };
  const mn = cNum[piloto.num + equipo.id] ||= dorsal(piloto.num, equipo), nm = cNom[equipo.id] ||= [letrero(equipo.nombre, equipo.c1), letrero(equipo.nombre, equipo.c1, equipo.c1)];
  pon(geoNum, mn, 1.98, .505, 0, -Math.PI / 2 + .16, -Math.PI / 2, 0, .8); for (const q of [1, -1]) { pon(geoNum, mn, -1.85, .84, q * .03, 0, q > 0 ? 0 : Math.PI, 0, .8); if (bajo) pon(geoNom, nm[0], -.28, .475, q * .815, q * -.12, q > 0 ? .05 : Math.PI - .05, 0, .95); }
  { const m = pon(geoNom, nm[1], -.19, .062, 0, 0, -Math.PI / 2, 0, .95); m.scale.y = .66; g.remove(m); fT.add(m); }
  const luz = new THREE.Mesh(geoLuz, luzT); luz.position.set(-2.52, .31, 0); g.add(luz);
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
