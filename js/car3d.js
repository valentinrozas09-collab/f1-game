// Modelo 3D del monoplaza, construido por código. Adelante = +X, arriba = +Y, izquierda = -Z.
import * as THREE from '../vendor/three.module.min.js';

class Malla { // acumula triángulos con color por vértice
  constructor() { this.p = []; this.c = []; }
  quad(a, b, c, d, col) { const k = new THREE.Color(col); for (const v of [a, b, c, a, c, d]) { this.p.push(...v); this.c.push(k.r, k.g, k.b); } }
  tri(a, b, c, col) { const k = new THREE.Color(col); for (const v of [a, b, c]) { this.p.push(...v); this.c.push(k.r, k.g, k.b); } }
  caja(x, y, z, l, h, w, col) { // centro y medidas
    const X = [x - l / 2, x + l / 2], Y = [y - h / 2, y + h / 2], Z = [z - w / 2, z + w / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
    this.quad(v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), col); this.quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), col);
    this.quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), col); this.quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), col);
    this.quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), col); this.quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), col);
  }
  /** Cuerpo por secciones [x, yCentro, zCentro, semialto, semiancho, exponente]; color(x, ángulo) por cara. */
  cuerpo(S, color, m = 20) {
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

const NEGRO = '#141517', CARB = '#212326';
const matAuto = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .15, side: THREE.DoubleSide });
const matRueda = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });

function carroceria(e) {
  const m = new Malla(), { c1, c2, c3 } = e;
  // Trompa y monocasco
  m.cuerpo([[2.72, .2, 0, .05, .1], [2.5, .25, 0, .085, .15], [1.9, .36, 0, .14, .19], [1.3, .44, 0, .2, .25], [.75, .46, 0, .25, .34], [.35, .46, 0, .26, .38]],
    (x, s) => x > 2.35 ? c3 : s < -.35 ? c2 : c1);
  m.cuerpo([[.4, .42, 0, .22, .38], [-.55, .42, 0, .22, .4]], (x, s) => s > .5 ? NEGRO : c1);
  for (const q of [1, -1]) m.cuerpo([[.5, .64, q * .32, .07, .07], [-.1, .7, q * .33, .09, .08], [-.6, .74, q * .27, .1, .1]], () => c1, 10);
  // Toma de aire, cubierta de motor y aleta
  m.cuerpo([[-.42, .86, 0, .2, .17, 3], [-.75, .8, 0, .26, .22], [-1.4, .66, 0, .27, .25], [-2.05, .5, 0, .18, .15], [-2.45, .42, 0, .1, .08]],
    (x, s) => x > -.55 ? NEGRO : x > -.8 ? c3 : s > .55 ? c1 : x < -1.7 ? c2 : c1);
  m.quad([-.85, 1.02, .012], [-2.15, .62, .012], [-2.3, .92, .012], [-1.4, 1.04, .012], c2);
  // Pontones
  for (const q of [1, -1]) {
    m.cuerpo([[.42, .47, q * .56, .16, .22, 4], [.1, .45, q * .58, .2, .26, 3.4], [-.6, .4, q * .54, .2, .27, 3], [-1.4, .3, q * .42, .15, .22], [-2, .24, q * .3, .08, .12]],
      (x, s) => x > .3 ? NEGRO : s < -.45 ? CARB : x < -1 ? c2 : s > .75 && x < .1 && x > -.7 ? c3 : c1);
    m.caja(.1, .78, q * .62, .1, .1, .2, c1); m.barra([.12, .62, q * .42], [.1, .76, q * .58], .02, NEGRO); // espejos
  }
  // Piso
  m.quad([.75, .07, -.45], [.35, .07, -.78], [-2.1, .07, -.72], [-2.1, .07, .72], CARB); m.quad([.75, .07, -.45], [-2.1, .07, .72], [.35, .07, .78], [.75, .07, .45], CARB);
  for (const q of [1, -1]) m.caja(-.8, .11, q * .77, 2.1, .06, .03, c3);
  m.caja(-2.3, .2, 0, .5, .2, .9, CARB);
  // Alerón delantero: tres planos con puntas curvadas
  for (let j = 0; j < 3; j++) for (const q of [1, -1]) {
    const x = 2.78 - j * .17, y = .1 + j * .05, col = j === 0 ? NEGRO : j === 1 ? c1 : c3;
    m.quad([x, y, q * .08], [x - .12, y + .02, q * .93], [x - .28, y + .06, q * .93], [x - .19, y + .04, q * .08], col);
  }
  for (const q of [1, -1]) { m.quad([2.76, .05, q * .94], [2.3, .05, q * .95], [2.28, .3, q * .95], [2.6, .24, q * .94], c2); m.barra([2.6, .12, q * .1], [2.58, .24, q * .08], .02, NEGRO); }
  // Alerón trasero
  for (const q of [1, -1]) { m.quad([-2.2, .3, q * .5], [-2.72, .34, q * .5], [-2.74, .95, q * .5], [-2.3, .95, q * .5], c2); m.barra([-2.35, .3, q * .06], [-2.45, .82, q * .06], .025, NEGRO); }
  m.caja(-2.48, .84, 0, .34, .03, 1, NEGRO);
  m.quad([-2.52, .87, -.5], [-2.52, .87, .5], [-2.74, .97, .5], [-2.74, .97, -.5], c1);
  m.caja(-2.5, .42, 0, .22, .03, .98, NEGRO);
  // Halo y casco
  const h = []; for (let i = 0; i <= 14; i++) { const t = -Math.PI * .62 + i / 14 * Math.PI * 1.24; h.push([-.12 + .56 * Math.cos(t), .83 + .05 * Math.cos(t), .33 * Math.sin(t)]); }
  for (let i = 0; i < 14; i++) m.barra(h[i], h[i + 1], .034, NEGRO);
  m.barra([.44, .87, 0], [.62, .66, 0], .03, NEGRO);
  m.cuerpo([[.06, .77, 0, .04, .05, 2], [.02, .78, 0, .1, .1, 2], [-.1, .79, 0, .135, .125, 2], [-.24, .78, 0, .1, .1, 2], [-.29, .77, 0, .04, .05, 2]], (x, s) => x > -.05 && s > -.2 && s < .6 ? '#0a0a0c' : s > .6 ? c3 : c2, 14);
  // Suspensión
  for (const q of [1, -1]) {
    m.barra([1.75, .42, q * .18], [1.62, .42, q * .66], .016, NEGRO); m.barra([1.35, .42, q * .24], [1.58, .42, q * .66], .016, NEGRO);
    m.barra([1.75, .26, q * .17], [1.62, .24, q * .66], .016, NEGRO); m.barra([1.35, .28, q * .22], [1.58, .24, q * .66], .016, NEGRO);
    m.barra([-1.35, .42, q * .2], [-1.72, .44, q * .62], .018, NEGRO); m.barra([-2.15, .4, q * .12], [-1.78, .44, q * .62], .018, NEGRO); m.barra([-1.7, .26, q * .15], [-1.74, .26, q * .62], .02, NEGRO);
  }
  return m.geo();
}
function rueda(ancho, r, banda) {
  const m = new Malla(), n = 22, P = (q, z, t) => [q * Math.cos(t), q * Math.sin(t), z], w = ancho / 2;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
    m.quad(P(r, -w * .9, a), P(r, w * .9, a), P(r, w * .9, b), P(r, -w * .9, b), '#1b1b1d');
    for (const q of [1, -1]) {
      const anillo = (r0, z0, r1, z1, col) => m.quad(P(r0, q * z0, a), P(r1, q * z1, a), P(r1, q * z1, b), P(r0, q * z0, b), col);
      anillo(r, w * .9, r * .93, w, '#1b1b1d'); anillo(r * .93, w, r * .87, w, '#1b1b1d'); anillo(r * .87, w, r * .76, w, banda); anillo(r * .76, w, r * .66, w, '#1b1b1d');
      anillo(r * .66, w, r * .6, w * .8, '#6d7074'); anillo(r * .6, w * .8, 0, w * .7, i % 4 ? '#25272a' : '#8a8d91');
    }
  }
  return m.geo();
}
const cGeo = {}, cRue = {}, cNum = {};
function dorsal(num, e) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.font = '800 58px "Saira Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8;
  const l = new THREE.Color(e.c1).getHSL({}).l; g.strokeStyle = l > .55 ? '#fff' : '#000'; g.fillStyle = l > .55 ? '#111' : '#fff'; g.strokeText(num, 64, 34); g.fillText(num, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
}
const matSombra = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 8, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.75)'); d.addColorStop(.6, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); })();
const geoSombra = new THREE.PlaneGeometry(6.6, 2.9).rotateX(-Math.PI / 2);
const luzT = new THREE.MeshBasicMaterial({ color: '#400' }), luzOn = new THREE.MeshBasicMaterial({ color: '#ff2a1a' });
const geoLuz = new THREE.BoxGeometry(.05, .12, .12), geoNum = new THREE.PlaneGeometry(.5, .25);

/** Crea el auto. Devuelve un Group con .poner(auto, dt) para animarlo y .goma(color). */
export function crearAuto(equipo, piloto, colorGoma) {
  const g = new THREE.Group(); g.rotation.order = 'YZX';
  g.add(new THREE.Mesh(cGeo[equipo.id] ||= carroceria(equipo), matAuto));
  const s = new THREE.Mesh(geoSombra, matSombra); s.position.y = .035; g.add(s);
  const mn = cNum[piloto.num] ||= dorsal(piloto.num, equipo);
  const n1 = new THREE.Mesh(geoNum, mn); n1.position.set(1.95, .53, 0); n1.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); n1.rotation.order = 'YXZ'; n1.rotation.set(-Math.PI / 2 + .13, -Math.PI / 2, 0, 'YXZ'); g.add(n1);
  for (const q of [1, -1]) { const m = new THREE.Mesh(geoNum, mn); m.position.set(-2, .82, q * .03); m.rotation.y = q > 0 ? 0 : Math.PI; m.scale.setScalar(.95); g.add(m); }
  const luz = new THREE.Mesh(geoLuz, luzT); luz.position.set(-2.58, .3, 0); g.add(luz);
  const R = [];
  for (const [x, z, w, r] of [[1.6, .82, .3, .345], [1.6, -.82, .3, .345], [-1.75, .79, .38, .355], [-1.75, -.79, .38, .355]]) {
    const p = new THREE.Group(), m = new THREE.Mesh(undefined, matRueda); m.userData = { w, r }; p.position.set(x, r, z); p.add(m); g.add(p); R.push(p);
  }
  let gAct = null, rot = 0;
  g.goma = c => { if (c === gAct) return; gAct = c; for (const p of R) { const m = p.children[0], { w, r } = m.userData; m.geometry = cRue[c + w] ||= rueda(w, r, c); } };
  g.goma(colorGoma);
  g.poner = (a, dt) => { rot -= a.v * dt / .35; for (const p of R) p.children[0].rotation.z = rot; R[0].rotation.y = R[1].rotation.y = a.volante * .3; luz.material = a.frenando ? luzOn : luzT; };
  return g;
}
