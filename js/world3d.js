// Escenario 3D: pista, pianos, muros, terreno y ambientación propia de cada circuito.
import * as THREE from '../vendor/three.module.min.js';
import { crearAuto } from './car3d.js';
const mod = (a, n) => ((a % n) + n) % n;
const AMB = {
  bosque: { cielo: ['#3d8fd6', '#cfe6f3'], sol: 2.6, hem: ['#dcecff', '#6f7f55', 1.5], pasto: '#5c8f3c', esc: '#6b9a45' },
  pradera: { cielo: ['#3f86c9', '#e3ebe6'], sol: 2.6, hem: ['#e6eeff', '#75804e', 1.5], pasto: '#76983f', esc: '#80a349' },
  ciudad: { cielo: ['#2f86d8', '#d8ecf6'], sol: 2.9, hem: ['#e4f0ff', '#a89a86', 1.5], pasto: '#a69c88', esc: '#8b8a88' },
  noche: { cielo: ['#04050d', '#2a1c3c'], sol: .7, hem: ['#c9c6ee', '#6a5a70', 2.3], pasto: '#3a3338', esc: '#4a4950' },
};
function lienzo(w, h, f, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function crearMundo(P, { lluvia = false, bajo = false, trazada = true } = {}) {
  const cfg = P.cfg, A = AMB[cfg.ambiente], noche = cfg.ambiente === 'noche', E = new THREE.Scene(), { n, hw, ds } = P;
  let sem = 11; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const V = (i, lat, y) => { i = mod(i, n); return [P.x[i] - P.ty[i] * lat, y, -(P.y[i] + P.tx[i] * lat)]; };
  // --- Cielo y luz ---
  const gris = new THREE.Color(noche ? '#0b0b12' : '#8d979f'), arriba = new THREE.Color(A.cielo[0]), abajo = new THREE.Color(A.cielo[1]);
  if (lluvia) { arriba.lerp(gris, .8); abajo.lerp(gris, noche ? .5 : .7); }
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(2600, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: arriba.clone() }, b: { value: abajo.clone() } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(p.y*1.8,0.,1.),.6)),1.);\n#include <colorspace_fragment>\n}' }));
  cielo.renderOrder = -1; E.add(cielo);
  E.fog = new THREE.Fog(abajo.clone(), lluvia ? 60 : 350, lluvia ? 900 : 2300);
  const hem = new THREE.HemisphereLight(...A.hem), sol = new THREE.DirectionalLight(noche ? '#cfd6ff' : '#fff3dc', A.sol * (lluvia ? .45 : 1)); sol.position.set(.5, 1, .35); E.add(hem, sol);

  const cinta = (i0, m, f, mat, vEsc = 1, cols) => { // f(i) -> [punto izq, punto der]
    const p = [], u = [], c = [], ix = [];
    for (let j = 0; j <= m; j++) { const [a, b] = f(i0 + j); p.push(...a, ...b); u.push(0, j * ds / vEsc, 1, j * ds / vEsc); if (cols) { const q = cols(i0 + j); c.push(...q, ...q); } if (j < m) { const k = j * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); E.add(o); return o;
  };
  const lam = o => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
  // --- Terreno ---
  const mar = cfg.id === 'monaco', prop = i => mod(i * ds + cfg.inicio, P.L);
  const cerca = (x, y, paso = 2) => { let d = 1e12, k = 0; for (let i = 0; i < n; i += paso) { const q = (x - P.x[i]) ** 2 + (y - P.y[i]) ** 2; if (q < d) { d = q; k = i; } } return [Math.sqrt(d), k]; };
  const alt = (x, y) => {
    let w = 0, z = 0, mn = 1e9, d0 = 1e9, k = 0;
    for (let i = 0; i < n; i += 3) { const q = (x - P.x[i]) ** 2 + (y - P.y[i]) ** 2; const p = 1 / (q * q + 400); w += p; z += p * P.z[i]; if (q < 1600) mn = Math.min(mn, P.z[i]); if (q < d0) { d0 = q; k = i; } }
    let h = z / w; if (mn < 1e8) h = Math.min(h, mn); h -= .7;
    if (mar) { const d = prop(k), l = -P.ty[k] * (x - P.x[k]) + P.tx[k] * (y - P.y[k]); if (d > 560 && d < 2010 && l > 0 && d0 > 200) return -7; if (l < 0 || d > 2010) h += Math.min(55, Math.max(0, Math.sqrt(d0) - 60) * .16) * (d < 560 || d > 2150 ? 1 : 0); }
    return h;
  };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.x[i]); x1 = Math.max(x1, P.x[i]); y0 = Math.min(y0, P.y[i]); y1 = Math.max(y1, P.y[i]); }
  const bor = 420, cel = bajo ? 20 : 14, nx = Math.ceil((x1 - x0 + 2 * bor) / cel), ny = Math.ceil((y1 - y0 + 2 * bor) / cel);
  {
    const g = new THREE.PlaneGeometry(nx * cel, ny * cel, nx, ny).rotateX(-Math.PI / 2), p = g.attributes.position, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = [], base = new THREE.Color(A.pasto), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, y = -p.getZ(i) + cy, h = alt(x, y); p.setXYZ(i, x, h, -y); q.copy(base).offsetHSL(0, 0, (az() - .5) * .045); if (h < -5) q.set('#1a6f93'); c.push(q.r, q.g, q.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); E.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
    const f = new THREE.Mesh(new THREE.CircleGeometry(2600, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: mar ? '#2380a8' : A.pasto })); f.position.set(cx, mar ? .4 : -8, -cy); E.add(f);
    if (mar) { const a = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1c7fa8', roughness: .25, metalness: .1 })); a.position.set(cx, .6, -cy); E.add(a); }
  }
  // --- Asfalto ---
  const rnd = (g, w, h, q, f) => { for (let i = 0; i < q; i++) { const v = f(); g.fillStyle = `rgba(${v},${v},${v},.10)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 5); } };
  const tAsf = lienzo(256, 512, (g, w, h) => {
    g.fillStyle = noche ? '#3b3b43' : '#55565b'; g.fillRect(0, 0, w, h); rnd(g, w, h, 9000, () => Math.random() < .5 ? 20 : 150);
    const d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(.12, 'rgba(0,0,0,0)'); d.addColorStop(.35, 'rgba(0,0,0,.16)'); d.addColorStop(.65, 'rgba(0,0,0,.16)'); d.addColorStop(.88, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eceef0'; g.fillRect(3, 0, 4, h); g.fillRect(w - 7, 0, 4, h);
  });
  const mAsf = new THREE.MeshStandardMaterial({ map: tAsf, roughness: .92, metalness: 0 });
  cinta(0, n, i => { const z = P.z[mod(i, n)]; return [V(i, hw, z), V(i, -hw, z)]; }, mAsf, 14);
  // Banquina hasta el muro y faldón hasta el terreno
  const mBan = lam({ color: A.esc, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), mFal = lam({ color: A.pasto });
  // Cruce a distinto nivel (Suzuka): el tramo alto va sobre un puente, sin terraplén que tape el de abajo
  let cruce = null; for (let i = 0; i < n && !cruce; i++) for (let j = i + 40; j < n; j++) if ((P.x[i] - P.x[j]) ** 2 + (P.y[i] - P.y[j]) ** 2 < 6 && Math.min(j - i, n - j + i) > 40) { cruce = P.z[i] > P.z[j] ? i : j; break; }
  const puente = i => cruce !== null && Math.abs(mod(i - cruce + n / 2, n) - n / 2) * ds < 48;
  for (const q of [0, 1]) {
    const s = q ? -1 : 1, W = i => P.muroVisual[q][mod(i, n)];
    cinta(0, n, i => { const z = P.z[mod(i, n)], a = V(i, s * (hw - .05), z - .02), b = V(i, s * W(i), z - .05); return q ? [b, a].reverse().reverse() : [b, a]; }, mBan);
    cinta(0, n, i => { const j = mod(i, n), z = P.z[j], w = W(i), e = puente(i) ? w + .1 : Math.max(w + .3, Math.min(w + 16, P.libre[q][j] - .2)), a = V(i, s * w, z - .05), b = V(i, s * e, 0); b[1] = puente(i) ? z - 1.3 : Math.min(z - .1, alt(b[0], -b[2]) - .1); return [b, a]; }, mFal);
  }
  if (cruce !== null) { // losa y laterales del puente
    const h = lam({ color: '#b4b6b8' }), i0 = cruce - Math.round(48 / ds), m = Math.round(96 / ds), b = (q, i, d) => (q ? -1 : 1) * (P.muroVisual[q][mod(i, n)] + d), Z = i => P.z[mod(i, n)];
    cinta(i0, m, i => [V(i, b(0, i, .2), Z(i) - 1.35), V(i, b(1, i, .2), Z(i) - 1.35)], h);
    for (const q of [0, 1]) cinta(i0, m, i => [V(i, b(q, i, .2), Z(i) - 1.35), V(i, b(q, i, .2), Z(i) + .1)], h);
  }
  // Asfalto de boxes
  const B = P.boxes, bi = Math.round(B.ini / ds), bn = Math.round((B.fin - B.ini) / ds), mPit = new THREE.MeshLambertMaterial({ color: noche ? '#4c4c55' : '#6a6b70', side: 2, polygonOffset: true, polygonOffsetFactor: -1 });
  cinta(bi, bn, i => { const z = P.z[mod(i, n)] + .01; return [V(i, B.lado * (hw + 12.8), z), V(i, B.lado * (hw + .3), z)]; }, mPit);
  const blanco = new THREE.MeshLambertMaterial({ color: '#eef0f2', side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  cinta(bi + 8, bn - 16, i => { const z = P.z[mod(i, n)] + .03; return [V(i, B.lado * (hw + 8.7), z), V(i, B.lado * (hw + 8.5), z)]; }, blanco);
  // --- Pianos ---
  const tPi = lienzo(16, 64, (g, w, h) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); g.fillStyle = { interlagos: '#1d8a45', monza: '#c9202b', vegas: '#a3218e' }[cfg.id] || '#cf1f2b'; g.fillRect(0, 0, w, h / 2); });
  const mPi = lam({ map: tPi, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const q of [0, 1]) {
    const s = q ? -1 : 1, usa = Array.from({ length: n }, (_, i) => { for (let j = -5; j <= 5; j++) if (Math.abs(P.kl[mod(i + j, n)]) > .0045 && P.linea[mod(i + j, n)] * s > hw - 2.3) return true; return false; });
    for (let i = 0; i < n; i++) if (usa[i] && !usa[mod(i - 1, n)]) { let m = 0; while (usa[mod(i + m, n)] && m < n) m++; const an = cfg.urbano ? .8 : 1.3; cinta(i, m, j => { const z = P.z[mod(j, n)]; return [V(j, s * (hw + an), z + .07), V(j, s * (hw - .1), z + .015)]; }, mPi, 2.2); }
  }
  // --- Muros ---
  const nomb = cfg.nombre.toUpperCase(), tMu = lienzo(1024, 64, (g, w, h) => {
    const pal = { monaco: ['#f4f4f4', '#c8102e'], suzuka: ['#f4f4f4', '#0b3f91'], monza: ['#0a7a3c', '#f4f4f4'], interlagos: ['#f7c600', '#0a4f2b'], vegas: ['#16131f', '#ff3fa4'] }[cfg.id];
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); g.fillStyle = pal[1]; g.fillRect(0, h - 8, w, 8); g.font = '800 44px "Saira Condensed","Arial Narrow",sans-serif'; g.textBaseline = 'middle'; g.fillText(nomb, 40, 28); g.fillText(nomb, 560, 28);
  });
  tMu.repeat.set(1, 1);
  const muro = (i0, m, f, h, mat, esc) => { const p = [], u = [], ix = []; for (let j = 0; j <= m; j++) { const i = i0 + j, z = P.z[mod(i, n)]; p.push(...V(i, f(i), z - .1), ...V(i, f(i), z + h)); u.push(j * ds / esc, 0, j * ds / esc, 1); if (j < m) { const k = j * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); E.add(new THREE.Mesh(g, mat)); };
  const mMu = lam({ map: tMu }), mMuR = lam({ map: (() => { const t = tMu.clone(); t.repeat.x = -1; return t; })() });
  const tRe = lienzo(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,195,200,.75)'; g.lineWidth = 1.5; for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.fillStyle = '#6c7075'; g.fillRect(0, 0, 3, h); });
  const mRe = new THREE.MeshBasicMaterial({ map: tRe, transparent: true, side: 2, depthWrite: false, opacity: noche ? .35 : .5 });
  for (const q of [0, 1]) { const s = q ? -1 : 1, f = i => s * P.muroVisual[q][mod(i, n)]; muro(0, n, f, 1, q ? mMuR : mMu, 24); if (!bajo) { const r = new THREE.Group(); muro(0, n, i => f(i) + s * .15, cfg.urbano ? 3.4 : 2.6, mRe, 3); E.add(r); } }
  muro(bi + 17, bn - 34, () => B.lado * (hw + 1.5), .95, lam({ color: '#d7dadd' }), 5); // muro de boxes
  // --- Meta, cajones de largada y pórtico ---
  const tMeta = lienzo(128, 32, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 8, j * 8, 8, 8); } });
  const plano = (s, lat, l, w, mat, y = .02) => { const p = P.pos(s, lat), o = new THREE.Mesh(new THREE.PlaneGeometry(l, w).rotateX(-Math.PI / 2), mat); o.position.set(p.x, p.z + y, -p.y); o.rotation.y = p.r; E.add(o); return o; };
  const mk = lam({ map: tMeta, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); tMeta.rotation = Math.PI / 2; plano(0, 0, 1.6, hw * 2, mk);
  for (let k = 0; k < 22; k++) { const l = (k % 2 ? -1 : 1) * hw * .45; plano(-6.2 - k * 8, l, .16, 2.3, blanco, .03); plano(-7 - k * 8, l + 1.15, 1.6, .12, blanco, .03); plano(-7 - k * 8, l - 1.15, 1.6, .12, blanco, .03); }
  const caja = (s, lat, y, l, h, w, mat) => { const p = P.pos(s, lat), o = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), mat); o.position.set(p.x, p.z + y, -p.y); o.rotation.y = p.r; E.add(o); return o; };
  const mOsc = lam({ color: '#1b1d21' }); caja(4, hw + 1.2, 3.3, .5, 6.6, .4, mOsc); caja(4, -hw - 1.2, 3.3, .5, 6.6, .4, mOsc);
  const tP = lienzo(1024, 96, (g, w, h) => { g.fillStyle = '#14161a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 64px "Saira Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(cfg.gp.toUpperCase(), w / 2, h / 2 + 4); });
  const por = new THREE.MeshBasicMaterial({ map: tP }); caja(4, 0, 6.2, .5, 1.3, hw * 2 + 2.8, [mOsc, por, mOsc, mOsc, mOsc, mOsc]);
  const luces = []; for (let i = 0; i < 5; i++) { const m = new THREE.MeshBasicMaterial({ color: '#2a0505' }), o = caja(3.6, (2 - i) * 1.1, 5.15, .3, .7, .7, m); luces.push(m); o.userData = 0; }
  // --- Tribunas y edificio de boxes ---
  const inst = (geo, mat, L) => { if (!L.length) return; const m = new THREE.InstancedMesh(geo, mat, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach((q, i) => { o.position.set(q.x, q.z, -q.y); o.rotation.y = q.r || 0; o.scale.set(q.l, q.h, q.w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(q.c || '#fff')); }); m.frustumCulled = false; E.add(m); return m; };
  const ocup = [], libre = (x, y, r, m = 3) => { for (let i = 0; i < n; i += 2) if ((x - P.x[i]) ** 2 + (y - P.y[i]) ** 2 < (r + P.muroVisual[0][i] + m) ** 2) return false; return !ocup.some(o => (x - o[0]) ** 2 + (y - o[1]) ** 2 < (r + o[2]) ** 2); };
  const tPu = lienzo(256, 128, (g, w, h) => { g.fillStyle = '#50545c'; g.fillRect(0, 0, w, h); const c = ['#e23', '#fff', '#fc2', '#29f', '#f70', '#1a1a1a', '#0a8', '#e8c39e', '#b97']; for (let y = 4; y < h - 12; y += 8) for (let x = 0; x < w; x += 4) { if (Math.random() < .12) continue; g.fillStyle = c[Math.random() * c.length | 0]; g.fillRect(x, y, 3, 5); } });
  const gTr = (() => { const g = new THREE.BufferGeometry(), v = (x, y, z) => [x, y, z], q = []; const f = (a, b, c, d) => q.push(...a, ...b, ...c, ...a, ...c, ...d); f(v(-.5, .12, .5), v(.5, .12, .5), v(.5, 1, -.5), v(-.5, 1, -.5)); f(v(-.5, 0, .5), v(.5, 0, .5), v(.5, .12, .5), v(-.5, .12, .5)); f(v(.5, 0, -.5), v(-.5, 0, -.5), v(-.5, 1, -.5), v(.5, 1, -.5)); f(v(.5, 0, .5), v(.5, 0, -.5), v(.5, 1, -.5), v(.5, .12, .5)); f(v(-.5, 0, -.5), v(-.5, 0, .5), v(-.5, .12, .5), v(-.5, 1, -.5)); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, ...Array(48).fill(.01)], 2)); g.computeVertexNormals(); return g; })();
  const trib = [];
  const ponerTrib = (s, lado, l) => { const i = mod(Math.round(s / ds), n), w = P.muroVisual[lado > 0 ? 0 : 1][i], p = P.pos(s, lado * (w + 9.5)); if (P.libre[lado > 0 ? 0 : 1][i] < w + 16) return; if (!libre(p.x, p.y, 4, -3)) return; for (const e of [-l / 2, l / 2]) { const a = P.pos(s + e, lado * (w + 9.5)); if (Math.abs(a.x - p.x - Math.cos(p.r) * e) + Math.abs(a.y - p.y - Math.sin(p.r) * e) > 3) return; } trib.push({ x: p.x, y: p.y, z: Math.min(p.z, alt(p.x, p.y) + .6) - .4, r: p.r + (lado > 0 ? 0 : Math.PI), l, h: 9, w: 13 }); ocup.push([p.x, p.y, l * .4]); };
  for (let s = B.ini; s < B.fin + 20; s += 44) ponerTrib(s, -B.lado, 40);
  for (let i = 0; i < n; i += 6) if (P.vref[mod(i + 25, n)] < P.vref[i] - 14 && az() < .5) ponerTrib(i * ds, az() < .5 ? 1 : -1, 34);
  inst(gTr, lam({ map: tPu }), trib);
  const eb = []; for (let k = 0; k < 11; k++) { const m = Math.min(15, (B.fin - B.ini - 130) / 11), s = (B.ini + B.fin) / 2 + 6 + (5 - k) * m, p = P.pos(s, B.lado * (hw + 17.6)); eb.push({ x: p.x, y: p.y, z: p.z, r: p.r, l: m + .05, h: 8, w: 9, k }); ocup.push([p.x, p.y, 9]); }
  // --- Edificios ---
  const tVe = lienzo(128, 256, (g, w, h) => { g.fillStyle = noche ? '#23232c' : '#e9e4da'; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 6; y += 16) for (let x = 6; x < w - 4; x += 15) { g.fillStyle = noche ? (Math.random() < .55 ? ['#ffd98a', '#fff1c9', '#9fd0ff'][Math.random() * 3 | 0] : '#14141b') : (Math.random() < .8 ? '#5b6f80' : '#90a4b0'); g.fillRect(x, y, 9, 10); } });
  const mEd = noche ? new THREE.MeshLambertMaterial({ map: tVe, emissiveMap: tVe, emissive: '#ffffff', emissiveIntensity: .75 }) : new THREE.MeshLambertMaterial({ map: tVe });
  const gCa = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); { const u = gCa.attributes.uv; for (let i = 8; i < 16; i++) u.setXY(i, .01, .01); }
  const ed = [], pal = { ciudad: ['#fff', '#f6d9b8', '#f2c4a0', '#efe3c8', '#f5e9d2', '#e8b79a'], noche: ['#fff', '#cfc5ff', '#ffd2ef', '#c6e6ff'], pradera: ['#dfe3e6', '#e8dcc8', '#cbd2d8'] }[cfg.ambiente];
  const esMar = (x, y) => mar && alt(x, y) < -5;
  if (cfg.id === 'vegas') { // la Sphere, en su ubicación aproximada real
    const t = lienzo(1024, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#ff7a1a'); d.addColorStop(.35, '#ff2f92'); d.addColorStop(.7, '#5b2bff'); d.addColorStop(1, '#13c7ff'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalAlpha = .25; g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 46, 0, 7); g.fill(); } });
    const o = new THREE.Mesh(new THREE.SphereGeometry(68, 40, 26), new THREE.MeshBasicMaterial({ map: t })); o.position.set(-47, 42, -1213); E.add(o); E.userData.esfera = o; ocup.push([-47, 1213, 135]);
  }
  if (pal) for (let i = 0; i < n; i += cfg.urbano ? 4 : 16) for (const s of [1, -1]) for (const f of cfg.urbano ? [0, 1] : [2]) {
    if (az() < .12) continue;
    const l = cfg.id === 'vegas' ? 22 + az() * 26 : 13 + az() * 12, w = 14 + az() * 10, r = Math.hypot(l, w) / 2, d = P.muroVisual[s > 0 ? 0 : 1][i] + 5 + r + f * (cfg.urbano ? 34 : 60 + az() * 90), p = P.pos(i * ds, s * d);
    if (!libre(p.x, p.y, r, 2.5) || esMar(p.x, p.y)) continue;
    const alto = cfg.id === 'vegas' ? (f ? 45 + az() * 95 : 14 + az() * 40) : mar ? 14 + az() * 18 + f * 14 : 12 + az() * 40;
    ed.push({ x: p.x, y: p.y, z: alt(p.x, p.y) - 6, r: p.r, l, h: alto + 6, w, c: pal[az() * pal.length | 0] }); ocup.push([p.x, p.y, r * .8]);
  }
  inst(gCa, mEd, ed);
  const mBx = noche ? new THREE.MeshLambertMaterial({ emissive: '#555' }) : new THREE.MeshLambertMaterial(); E.userData.garajes = eColores => { inst(gCa, mBx, eb.map(e => ({ ...e, c: eColores[e.k] }))); };
  inst(gCa, new THREE.MeshLambertMaterial(), eb.map(e => ({ ...e, z: e.z + 8, h: .5, w: 11, c: '#e9ecef' })));
  // Portones oscuros de cada garaje
  inst(gCa, new THREE.MeshBasicMaterial(), eb.map(e => { const p = P.pos((B.ini + B.fin) / 2 + 6 + (5 - e.k) * e.l, B.lado * (hw + 13.05)); return { x: p.x, y: p.y, z: p.z, r: p.r, l: e.l * .78, h: 4, w: .15, c: '#17191d' }; }));
  // --- Árboles ---
  if (!noche) {
    const g = new THREE.BufferGeometry(), p = [], c = [], add = (geo, col, y) => { const q = (geo.index ? geo.toNonIndexed() : geo).translate(0, y, 0); p.push(...q.attributes.position.array); const k = new THREE.Color(col); for (let i = 0; i < q.attributes.position.count; i++) c.push(k.r, k.g, k.b); };
    add(new THREE.CylinderGeometry(.04, .06, .35, 5), '#6b4b33', .17);
    if (mar) { add(new THREE.ConeGeometry(.34, .16, 7), '#8bb060', .95); } else { add(new THREE.IcosahedronGeometry(.3, 1), '#ffffff', .55); add(new THREE.IcosahedronGeometry(.22, 1), '#f0f5e0', .82); }
    if (mar) add(new THREE.CylinderGeometry(.03, .04, .7, 5), '#8a6a4a', .6);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const ar = [], N = (cfg.ambiente === 'bosque' ? 2600 : cfg.ambiente === 'pradera' ? 700 : 260) * (bajo ? .45 : 1), vs = ['#4a7d33', '#3d6e2f', '#5a8c3a', '#6b9440'];
    for (let q = 0; q < N * 3 && ar.length < N; q++) { const i = az() * n | 0, s = az() < .5 ? 1 : -1, w = P.muroVisual[s > 0 ? 0 : 1][i], t = P.pos(i * ds, s * (w + 5 + az() ** 2 * (mar ? 25 : 120))); if (!libre(t.x, t.y, 1.5, 2) || esMar(t.x, t.y)) continue; const h = mar ? 7 + az() * 4 : 8 + az() * 9; ar.push({ x: t.x, y: t.y, z: alt(t.x, t.y) - .3, r: az() * 6, l: h, h, w: h, c: mar ? '#fff' : vs[az() * 4 | 0] }); }
    inst(g, new THREE.MeshLambertMaterial({ vertexColors: true }), ar);
  }
  // --- Detalles propios ---
  if (mar) { // yates en el puerto y túnel
    const ya = [], cab = []; for (let q = 0; q < 900 && ya.length < 70; q++) { const i = az() * n | 0, d = prop(i); if (d < 640 || d > 1990) continue; const t = P.pos(i * ds, P.muro[0][i] + 24 + az() * 130); if (!esMar(t.x, t.y) || !libre(t.x, t.y, 9, 3)) continue; const l = 14 + az() * 20, r = t.r + Math.PI / 2; ya.push({ x: t.x, y: t.y, z: .3, r, l, h: 2.4, w: l * .24, c: '#fdfdfd' }); cab.push({ x: t.x, y: t.y, z: 2.6, r, l: l * .5, h: 2.6, w: l * .18, c: az() < .5 ? '#22303c' : '#f3f3f3' }); ocup.push([t.x, t.y, l * .35]); }
    inst(gCa, new THREE.MeshLambertMaterial(), ya); inst(gCa, new THREE.MeshLambertMaterial(), cab);
    const a = Math.round(mod(cfg.tunel[0] - cfg.inicio, P.L) / ds), m = Math.round((cfg.tunel[1] - cfg.tunel[0]) / ds), mT = lam({ color: '#b9aa90', emissive: '#4a3d28' }); mT.fog = false;
    cinta(a, m, i => { const j = mod(i, n), z = P.z[j] + 5.6; return [V(i, P.muro[0][j] + .3, z), V(i, -P.muro[1][j] - .3, z)]; }, mT);
    cinta(a, m, i => { const j = mod(i, n), z = P.z[j] + 7; return [V(i, P.muro[0][j] + 4, z), V(i, -P.muro[1][j] - 4, z)]; }, lam({ color: '#d8c8ac' }));
    for (const q of [0, 1]) muro(a, m, i => (q ? -1 : 1) * (P.muro[q][mod(i, n)] + .2), 5.6, mT, 5);
    for (const q of [0, 1]) muro(a, m, i => (q ? -1 : 1) * (P.muro[q][mod(i, n)] + 4), 7, lam({ color: '#d8c8ac' }), 5);
    for (const i of [a, a + m]) for (const q of [1, -1]) { const s = i * ds; caja(s, 0, 6.3, .3, 1.5, 21, lam({ color: '#cdbb9b' })); caja(s, q * (hw + 4), 3.4, .3, 6.9, 4, lam({ color: '#cdbb9b' })); }
    const mL = new THREE.MeshBasicMaterial({ color: '#ffe9b0', side: 2 }); for (let i = a + 2; i < a + m - 1; i += 4) for (const q of [1, -1]) { const o = plano(i * ds, q * 3.6, 3, .5, mL, 5.5); o.material = mL; }
  }
  if (cfg.id === 'suzuka') { // vuelta al mundo y pilares del puente
    const p = P.pos(-60, 95), r = 25, g = new THREE.Group(), mB = lam({ color: '#f4f6f8' });
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, .5, 6, 48), mB)); for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(r, .22, .22), mB); b.position.set(Math.cos(t) * r / 2, Math.sin(t) * r / 2, 0); b.rotation.z = t; g.add(b); const c = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), lam({ color: ['#e4312b', '#f6b81a', '#2c8de0', '#35a853'][i % 4] })); c.position.set(Math.cos(t) * r, Math.sin(t) * r, 0); g.add(c); }
    for (const q of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1, 34, 1), mB); b.position.set(q * 8, -14, 0); b.rotation.z = q * .5; g.add(b); }
    g.position.set(p.x, alt(p.x, p.y) + 28, -p.y); g.rotation.y = p.r; E.add(g); E.userData.rueda = g;
  }
  if (noche) { // columnas de luz
    const mL = new THREE.MeshBasicMaterial({ color: '#fdf4ff' }), c1 = [], c2 = []; for (let i = 0; i < n; i += 14) { const s = (i / 14) % 2 ? 1 : -1, p = P.pos(i * ds, s * (P.muroVisual[s > 0 ? 0 : 1][i] + .7)); c1.push({ x: p.x, y: p.y, z: p.z, r: p.r, l: .25, h: 10, w: .25, c: '#333' }); const q = P.pos(i * ds, s * (P.muroVisual[s > 0 ? 0 : 1][i] - .6)); c2.push({ x: q.x, y: q.y, z: q.z + 9.9, r: p.r, l: .8, h: .25, w: 3, c: '#fff' }); }
    inst(gCa, new THREE.MeshLambertMaterial(), c1); inst(gCa, mL, c2);
  }
  // --- Ayuda: trazada ideal ---
  const col = (i) => { const j = mod(i, n), d = P.vref[mod(j + 3, n)] - P.vref[j]; return d < -1.1 ? [1, .08, .05] : d < -.25 || P.vref[j] < P.vref[mod(j + 12, n)] - 60 ? [1, .75, .05] : [.1, .85, .3]; };
  const tG = lienzo(32, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 26); g.lineTo(w / 2, 50); g.lineTo(w, 26); g.lineTo(w, 8); g.lineTo(w / 2, 32); g.lineTo(0, 8); g.fill(); });
  const guia = cinta(0, n, i => { const j = mod(i, n), z = P.z[j] + .025, l = P.linea[j]; return [V(i, l + .4, z), V(i, l - .4, z)]; }, new THREE.MeshBasicMaterial({ map: tG, vertexColors: true, transparent: true, opacity: .6, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 4, col); guia.visible = trazada; guia.renderOrder = 1;
  // --- Lluvia y rocío ---
  const NL = bajo ? 700 : 1600, pl = new Float32Array(NL * 6), gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(pl, 3)); const go = Array.from({ length: NL }, () => [Math.random() * 40 - 20, Math.random() * 16, Math.random() * 40 - 20]);
  const mLl = new THREE.LineBasicMaterial({ color: '#cfdbe6', transparent: true, opacity: .4 }), ll = new THREE.LineSegments(gl, mLl); ll.frustumCulled = false; ll.visible = false; E.add(ll);
  const tR = lienzo(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(225,232,238,.55)'); d.addColorStop(1, 'rgba(225,232,238,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  const mRo = new THREE.SpriteMaterial({ map: tR, transparent: true, depthWrite: false }), rocio = Array.from({ length: 70 }, () => { const s = new THREE.Sprite(mRo.clone()); s.visible = false; s.t = 0; E.add(s); return s; }); let ri = 0;
  const seco = { a: new THREE.Color(A.cielo[0]), b: new THREE.Color(A.cielo[1]) };
  return {
    escena: E, alt, luces, guia,
    animar(dt, cam, c, autos, t) {
      const L = c.lluvia, w = c.agua; mAsf.roughness = .92 - .62 * w; mAsf.color.setScalar(1 - .38 * w); mAsf.metalness = .1 * w;
      const g = Math.min(1, L * 1.4); cielo.material.uniforms.a.value.copy(seco.a).lerp(gris, .8 * g); cielo.material.uniforms.b.value.copy(seco.b).lerp(gris, (noche ? .5 : .7) * g); E.fog.color.copy(cielo.material.uniforms.b.value); E.fog.near = 350 - 290 * g; E.fog.far = 2300 - 1400 * g; sol.intensity = A.sol * (1 - .55 * g);
      cielo.position.copy(cam.position); ll.visible = L > .04;
      if (ll.visible) { mLl.opacity = .15 + .35 * L; for (let i = 0; i < NL; i++) { const q = go[i]; q[1] -= 22 * dt; if (q[1] < 0) q[1] += 16; const x = mod(q[0] - cam.position.x, 40) - 20 + cam.position.x, z = mod(q[2] - cam.position.z, 40) - 20 + cam.position.z, y = q[1] - 6 + cam.position.y; pl.set([x, y, z, x + .06, y + .6, z], i * 6); } gl.attributes.position.needsUpdate = true; }
      for (const s of rocio) if (s.visible) { s.t -= dt; s.position.y += dt * 1.4; s.scale.setScalar(s.scale.x + dt * 5); s.material.opacity = Math.max(0, s.t) * w * .9; if (s.t <= 0) s.visible = false; }
      if (w > .2) for (const a of autos) { if (a.v < 20 || Math.random() > dt * 9) continue; const dx = a.x - cam.position.x, dz = -a.y - cam.position.z; if (dx * dx + dz * dz > 9000) continue; const s = rocio[ri++ % rocio.length]; s.visible = true; s.t = .8; s.scale.setScalar(1.4); s.position.set(a.x - Math.cos(a.r) * 3, a.z + .6, -(a.y - Math.sin(a.r) * 3)); }
      if (E.userData.rueda) E.userData.rueda.rotation.z += dt * .05;
      if (E.userData.esfera) E.userData.esfera.rotation.y += dt * .15;
    },
    liberar() { E.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.parent?.poner && !o.parent?.parent?.poner) o.geometry.dispose(); }); [tAsf, tMu, tRe, tPu, tVe, tP, tPi, tMeta].forEach(t => t.dispose()); },
  };
}
export { crearAuto };
