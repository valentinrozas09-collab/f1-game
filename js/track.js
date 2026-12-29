// Geometría del circuito, sin gráficos. Coordenadas: x = este, y = norte, z = altura (m).
// lat > 0 es a la izquierda de la línea central; curvatura k > 0 es curva a la izquierda.
import { TRAZADOS } from './circuits-data.js';
import { RELIEVE } from './relieve-data.js';

export const MU = 1.78, AERO = .0033; // agarre base y carga aerodinámica
export const G = 9.81;
export const agarreTotal = (mu, v) => mu * (G + AERO * 1.6 * v * v);
export const CA = AERO * 1.6;
/** Velocidad máxima posible en una curva de curvatura k con agarre mu. */
export function vCurva(k, mu) {
  const d = Math.abs(k) - mu * CA;
  return d <= 0.0001 ? 120 : Math.min(120, Math.sqrt(mu * G / d));
}

const mod = (a, n) => ((a % n) + n) % n;

function spline(P) { // Catmull-Rom centrípeta cerrada, muestreada fino
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = [P[mod(i - 1, n)], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    const t = [0];
    for (let j = 1; j < 4; j++) t.push(t[j - 1] + Math.max(.01, Math.sqrt(Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]))));
    const m = Math.max(2, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1])));
    const L = (a, b, ta, tb, u) => { const f = (u - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    for (let q = 0; q < m; q++) {
      const u = t[1] + (t[2] - t[1]) * q / m;
      const A1 = L(p[0], p[1], t[0], t[1], u), A2 = L(p[1], p[2], t[1], t[2], u), A3 = L(p[2], p[3], t[2], t[3], u);
      out.push(L(L(A1, A2, t[0], t[2], u), L(A2, A3, t[1], t[3], u), t[1], t[2], u));
    }
  }
  return out;
}
function remuestrear(P, paso) {
  const n = P.length, d = [0];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; d.push(d[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = d[n], m = Math.round(L / paso), out = [];
  for (let i = 0, j = 0; i < m; i++) {
    const s = i * L / m;
    while (d[j + 1] < s) j++;
    const f = (s - d[j]) / (d[j + 1] - d[j]), a = P[j], b = P[(j + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return { P: out, L };
}
function suavizar(a, sigma) { // gaussiana periódica
  const n = a.length, r = Math.ceil(sigma * 3), w = [], out = new Float64Array(n);
  let W = 0;
  for (let j = -r; j <= r; j++) { const q = Math.exp(-j * j / (2 * sigma * sigma)); w.push(q); W += q; }
  for (let i = 0; i < n; i++) { let q = 0; for (let j = -r; j <= r; j++) q += a[mod(i + j, n)] * w[j + r]; out[i] = q / W; }
  return out;
}

/** Punto dentro de un polígono con huecos, en formato [[x,y,...], ...]. */
function dentro(P, x, y) { let c = false; for (const a of P) for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) if ((a[i + 1] > y) !== (a[j + 1] > y) && x < (a[j] - a[i]) * (y - a[i + 1]) / (a[j + 1] - a[i + 1]) + a[i]) c = !c; return c; }
/** Pasa un anillo guardado en deltas de decímetros a metros absolutos. */
export function abrir(a, desde = 0) { const o = [a[desde] / 10, a[desde + 1] / 10]; let x = a[desde], y = a[desde + 1]; for (let i = desde + 2; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push(x / 10, y / 10); } return o; }

export const ASFALTO = 0, PASTO = 1, LECA = 2, PIANO = 3;
export function crearPista(cfg, mapa = null) {
  // 1. Girar el trazado para que empiece en la meta
  let raw = TRAZADOS[cfg.id], f = remuestrear(spline(raw), 1), corte = Math.round(cfg.inicio / f.L * f.P.length);
  const largo0 = f.L;
  let pts = f.P.slice(corte).concat(f.P.slice(0, corte));
  // 2. Suavizar (quita el ruido de la digitalización) y remuestrear cada ~3 m
  const sx = suavizar(pts.map(p => p[0]), cfg.sigma), sy = suavizar(pts.map(p => p[1]), cfg.sigma);
  const esc = cfg.largo / remuestrear(pts, 3).L;
  f = remuestrear(pts.map((_, i) => [sx[i] * esc, sy[i] * esc]), 3);
  const n = f.P.length, L = f.L, ds = L / n;
  const T = { cfg, n, L, ds, esc, x: new Float64Array(n), y: new Float64Array(n), tx: new Float64Array(n), ty: new Float64Array(n), rumbo: new Float64Array(n), hw: cfg.ancho };
  for (let i = 0; i < n; i++) { T.x[i] = f.P[i][0]; T.y[i] = f.P[i][1]; }
  for (let i = 0; i < n; i++) {
    const a = mod(i - 1, n), b = (i + 1) % n, dx = T.x[b] - T.x[a], dy = T.y[b] - T.y[a], h = Math.hypot(dx, dy);
    T.tx[i] = dx / h; T.ty[i] = dy / h; T.rumbo[i] = Math.atan2(dy, dx);
  }
  const curv = r => { const k = new Float64Array(n); for (let i = 0; i < n; i++) { let d = r[(i + 1) % n] - r[mod(i - 1, n)]; d = Math.atan2(Math.sin(d), Math.cos(d)); k[i] = d / (2 * ds); } return k; };
  T.k = suavizar(curv(T.rumbo), 1.2);

  // 3. Relieve: medido (RELIEVE) o, donde el satélite mide edificios, un perfil aproximado (cfg.alturas)
  const z = new Float64Array(n), R = RELIEVE[cfg.id];
  if (R) { const m = R.length; for (let i = 0; i < n; i++) { const u = mod(i / n + cfg.inicio / largo0, 1) * m, j = Math.floor(u), q = u - j; z[i] = R[j % m] * (1 - q) + R[(j + 1) % m] * q; } }
  else {
    const h = (cfg.alturas || [[0, 4], [500, 4]]).map(([d, a]) => [mod(d - cfg.inicio, largo0) / largo0 * n, a]).sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < n; i++) {
      let j = h.findIndex(q => q[0] > i); if (j < 0) j = 0;
      const b = h[j], a = h[mod(j - 1, h.length)], u = mod(i - a[0], n) / mod(b[0] - a[0], n) || 0, e = (1 - Math.cos(Math.PI * u)) / 2;
      z[i] = a[1] + (b[1] - a[1]) * e;
    }
  }
  // Cruce a distinto nivel (Suzuka): asegurar altura para pasar por debajo
  T.cruce = null;
  for (let i = 0; i < n && !T.cruce; i++) for (let j = i + 40; j < n; j++) if ((T.x[i] - T.x[j]) ** 2 + (T.y[i] - T.y[j]) ** 2 < 6 && mod(i - j, n) > 40) { T.cruce = z[i] > z[j] ? [i, j] : [j, i]; break; }
  if (T.cruce) { const [a, b] = T.cruce, f = Math.max(0, 8.2 - (z[a] - z[b])) / 2; for (let i = 0; i < n; i++) { const g = c => { const d = Math.min(mod(i - c, n), mod(c - i, n)) * ds; return Math.exp(-d * d / (2 * 75 * 75)); }; z[i] += f * (g(a) - g(b)); } }
  T.z = suavizar(z, 9);
  T.pend = Float64Array.from(T.z, (_, i) => (T.z[(i + 1) % n] - T.z[mod(i - 1, n)]) / (2 * ds));
  T.kz = suavizar(Float64Array.from(T.pend, (_, i) => (T.pend[(i + 1) % n] - T.pend[mod(i - 1, n)]) / (2 * ds)), 3);

  // 4. Distancia libre a cada lado (para que muros y escapes no invadan otro tramo)
  const libre = [new Float64Array(n).fill(40), new Float64Array(n).fill(40)]; // [izq, der]
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const arc = Math.min(mod(i - j, n), mod(j - i, n)) * ds; if (arc < 30) continue;
      const dx = T.x[j] - T.x[i], dy = T.y[j] - T.y[i], d = Math.hypot(dx, dy);
      if (d > 80 || d > .75 * arc || Math.abs(T.z[i] - T.z[j]) > 5) continue;
      const l = -T.ty[i] * dx + T.tx[i] * dy, q = l > 0 ? 0 : 1;
      libre[q][i] = Math.min(libre[q][i], d / 2);
    }
    if (Math.abs(T.k[i]) > .01) { const q = T.k[i] > 0 ? 0 : 1; libre[q][i] = Math.min(libre[q][i], .85 / Math.abs(T.k[i])); }
  }
  T.muro = libre.map(l => {
    const m = Array.from(l, d => Math.max(T.hw + .9, Math.min(T.hw + cfg.escape, d - .5)));
    const mn = m.map((_, i) => { let q = 99; for (let j = -5; j <= 5; j++) q = Math.min(q, m[mod(i + j, n)]); return q; });
    return suavizar(mn, 1.7);
  });
  T.libre = libre.map(l => l.map((_, i) => { let q = 99; for (let j = -3; j <= 3; j++) q = Math.min(q, l[mod(i + j, n)]); return q; }));

  // 5. Boxes
  T.boxes = { ini: cfg.boxes[0], fin: cfg.boxes[1], lado: cfg.lado, lat: cfg.lado * (T.hw + 6.5) };
  T.u = s => { s = mod(s, L); return s > L / 2 ? s - L : s; };
  T.enBoxes = (s, m = 0) => { const u = T.u(s); return u > T.boxes.ini + m && u < T.boxes.fin - m; };
  T.muroVisual = T.muro.map(m => Float64Array.from(m)); // el del lado de boxes se corre hacia afuera
  const qb = cfg.lado > 0 ? 0 : 1;
  for (let i = 0; i < n; i++) if (T.enBoxes(i * ds)) { T.muroVisual[qb][i] = T.hw + 13; T.muro[qb][i] = T.hw + 1.5; }

  // 6. Trazada ideal: curvatura mínima dentro del ancho disponible
  const M = Math.round(L / 9), nx = [], ny = [], cx = [], cy = [], off = new Float64Array(M), lim = T.hw - 1.35;
  for (let i = 0; i < M; i++) { const j = Math.floor(i * n / M); cx.push(T.x[j]); cy.push(T.y[j]); nx.push(-T.ty[j]); ny.push(T.tx[j]); }
  const X = i => cx[i] + nx[i] * off[i], Y = i => cy[i] + ny[i] * off[i];
  for (let it = 0; it < 900; it++) for (let i = 0; i < M; i++) {
    const a = mod(i - 2, M), b = mod(i - 1, M), c = (i + 1) % M, d = (i + 2) % M;
    const px = (4 * (X(b) + X(c)) - X(a) - X(d)) / 6, py = (4 * (Y(b) + Y(c)) - Y(a) - Y(d)) / 6;
    const o = (px - cx[i]) * nx[i] + (py - cy[i]) * ny[i];
    off[i] = Math.max(-lim, Math.min(lim, off[i] + 1.4 * (o - off[i])));
  }
  const linea = new Float64Array(n);
  for (let i = 0; i < n; i++) { const u = i * M / n, a = Math.floor(u), q = u - a; linea[i] = off[a % M] * (1 - q) + off[(a + 1) % M] * q; }
  T.linea = suavizar(linea, 2.5);
  const r = new Float64Array(n), lx = i => T.x[i] - T.ty[i] * T.linea[i], ly = i => T.y[i] + T.tx[i] * T.linea[i];
  const kl = new Float64Array(n);
  for (let i = 0; i < n; i++) { const a = mod(i - 1, n), b = (i + 1) % n; r[i] = Math.atan2(ly(b) - ly(a), lx(b) - lx(a)); }
  for (let i = 0; i < n; i++) {
    const a = mod(i - 1, n), b = (i + 1) % n; let d = r[b] - r[a]; d = Math.atan2(Math.sin(d), Math.cos(d));
    kl[i] = d / Math.max(.5, Math.hypot(lx(b) - lx(a), ly(b) - ly(a)));
  }
  T.kl = suavizar(kl, 1.5);

  // 7. Velocidad de referencia sobre la trazada (para la ayuda visual y los límites de pista)
  const v = Float64Array.from(T.kl, k => Math.min(92, vCurva(k, MU)));
  for (let p = 0; p < 2 * n; p++) { const i = mod(n - 1 - p, n), j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * .75 * agarreTotal(MU, v[j]) * ds)); }
  T.vref = v;

  // 8. Pianos y superficies fuera de la calzada
  const usa = q => Uint8Array.from(T.x, (_, i) => { const g = q ? -1 : 1; for (let j = -5; j <= 5; j++) { const m = mod(i + j, n); if (Math.abs(T.kl[m]) > .0045 && T.linea[m] * g > T.hw - 2.3) return 1; } return 0; });
  T.piano = [usa(0), usa(1)]; T.anchoPiano = cfg.urbano ? .8 : 1.4;
  const RL = 32, sup = new Uint8Array(n * (2 * RL + 1)).fill(cfg.urbano ? ASFALTO : PASTO);
  if (!cfg.urbano) {
    // banquina asfaltada por fuera de las curvas lentas
    T.escAsf = [new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) if (Math.abs(T.kl[i]) > .012) { const q = T.kl[i] > 0 ? 1 : 0; for (let j = -8; j <= 22; j++) { const m = mod(i + j, n), a = 5.5 * Math.min(1, (j + 9) / 6, (23 - j) / 9); T.escAsf[q][m] = Math.max(T.escAsf[q][m], a); } }
    const L = (mapa?.leca || []).map(p => p.map(a => abrir(a))).map(p => { const X = p[0].filter((_, i) => !(i % 2)), Y = p[0].filter((_, i) => i % 2); return { p, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Y), d: Math.max(...Y) }; });
    for (let i = 0; i < n; i++) for (let l = -RL; l <= RL; l++) {
      if (Math.abs(l) < T.hw) { sup[i * (2 * RL + 1) + l + RL] = ASFALTO; continue; }
      if (Math.abs(l) < T.hw + T.escAsf[l > 0 ? 0 : 1][i]) { sup[i * (2 * RL + 1) + l + RL] = ASFALTO; continue; }
      const x = T.x[i] - T.ty[i] * l, y = T.y[i] + T.tx[i] * l;
      if (L.some(q => x > q.a && x < q.b && y > q.c && y < q.d && dentro(q.p, x, y))) sup[i * (2 * RL + 1) + l + RL] = LECA;
    }
  }
  /** Superficie bajo un punto: ASFALTO, PASTO, LECA o PIANO. */
  T.superficie = (i, lat) => {
    const a = Math.abs(lat); if (a <= T.hw) return ASFALTO;
    if (a < T.hw + T.anchoPiano && T.piano[lat > 0 ? 0 : 1][i]) return PIANO;
    return sup[i * (2 * RL + 1) + Math.max(-RL, Math.min(RL, Math.round(lat))) + RL];
  };

  T.pos = (s, lat) => { // punto interpolado sobre la pista
    const u = mod(s, L) / ds, i = Math.floor(u) % n, q = u - Math.floor(u), j = (i + 1) % n;
    const tx = T.tx[i] + (T.tx[j] - T.tx[i]) * q, ty = T.ty[i] + (T.ty[j] - T.ty[i]) * q;
    return { x: T.x[i] + (T.x[j] - T.x[i]) * q - ty * lat, y: T.y[i] + (T.y[j] - T.y[i]) * q + tx * lat, z: T.z[i] + (T.z[j] - T.z[i]) * q, r: Math.atan2(ty, tx), i };
  };
  T.lin = (a, s) => { const u = mod(s, L) / ds, i = Math.floor(u) % n, q = u - Math.floor(u); return a[i] + (a[(i + 1) % n] - a[i]) * q; };
  return T;
}

/** Curvas del circuito en orden: dónde empiezan (m), giro total (rad, + izquierda) y velocidad mínima (m/s). Las que se hacen a fondo no cuentan. */
export function curvas(P) {
  const L = [], f = i => Math.abs(P.k[i]) > .0032 ? Math.sign(P.k[i]) : 0; let i0 = 0; while (i0 < P.n && f(i0)) i0++;
  for (let j = 0; j < P.n;) { const i = (i0 + j) % P.n, s = f(i); if (!s) { j++; continue; } let g = 0, v = 1e3, m = 0, hueco = 0; while (j + m < P.n) { const q = (i + m) % P.n; if (f(q) === -s) break; hueco = f(q) ? 0 : hueco + P.ds; if (hueco > 22) break; g += P.k[q] * P.ds; v = Math.min(v, P.vref[q]); m++; } if (Math.abs(g) > .3 && v < 88) L.push({ s: i * P.ds, fin: (i + m) * P.ds, g, v }); j += Math.max(1, m); }
  return L.sort((a, b) => a.s - b.s);
}
