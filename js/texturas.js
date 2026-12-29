// Texturas dibujadas por código. Nada se baja de otros sitios.
import * as THREE from '../vendor/three.module.min.js';
export function lienzo(w, h, f, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const LETRA = '"Saira Condensed","Arial Narrow",sans-serif', R = Math.random;
/** Ruido repetible en tres escalas: R grano fino, G manchas medianas, B manchas grandes. */
export function ruido(n = 256) {
  const capa = c => { const q = Float32Array.from({ length: c * c }, R), o = new Float32Array(n * n), s = c / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * s, v = y * s, i = u | 0, j = v | 0, f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i2 = (i + 1) % c, j2 = (j + 1) % c; o[y * n + x] = (q[j * c + i] * (1 - a) + q[j * c + i2] * a) * (1 - b) + (q[j2 * c + i] * (1 - a) + q[j2 * c + i2] * a) * b; } return o; };
  const a = capa(256), b = capa(64), c = capa(32), d = capa(8), e = capa(16), D = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { D[i * 4] = (a[i] * .65 + b[i] * .35) * 255; D[i * 4 + 1] = (b[i] * .3 + c[i] * .7) * 255; D[i * 4 + 2] = (d[i] * .65 + e[i] * .35) * 255; D[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Fachadas de 12 x 12,8 m. tipo: 0 casa, 1 departamentos con balcón, 2 torre vidriada, 3 galpón. luz: solo las ventanas prendidas. */
export function fachada(tipo, luz, noche) {
  let s = 7 + tipo; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return lienzo(256, 256, (g, w, h) => {
    g.fillStyle = luz ? '#000' : ['#efe9df', '#f1ede4', '#8fa0ae', '#cfd2d4'][tipo]; g.fillRect(0, 0, w, h);
    const tibio = ['#ffd58a', '#ffe9bd', '#ffc46b', '#cfe4ff'];
    if (!luz) for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${az() < .5 ? '0,0,0' : '255,255,255'},.03)`; g.fillRect(az() * w, az() * h, 4 + az() * 20, 2 + az() * 10); }
    if (tipo === 3) { if (!luz) { for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(x, 0, 3, h); } g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 6, w, 6); } for (let x = 20; x < w; x += 120) if (!luz || az() < .5) { g.fillStyle = luz ? tibio[1] : '#4d5a64'; g.fillRect(x, 150, 70, 22); } return; }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 64, y = j * 64; if (tipo === 0 && az() < .35) continue; const on = az() < (tipo === 2 ? .3 : .34);
      const [a, b, c, d] = tipo === 2 ? [2, 5, 60, 48] : tipo === 1 ? [14, 12, 36, 40] : [20, 18, 24, 28];
      if (luz) { if (on) { g.fillStyle = tibio[az() * 4 | 0]; g.globalAlpha = .45 + az() * .55; g.fillRect(x + a, y + b, c, d); g.globalAlpha = 1; } continue; }
      const q = g.createLinearGradient(0, y + b, 0, y + b + d); q.addColorStop(0, tipo === 2 ? '#7f9db5' : '#55646f'); q.addColorStop(1, tipo === 2 ? '#3f5668' : '#2f3a43'); g.fillStyle = noche ? '#161b24' : q; g.fillRect(x + a, y + b, c, d);
      if (tipo < 2) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(x + a, y + b, c, d); g.beginPath(); g.moveTo(x + a + c / 2, y + b); g.lineTo(x + a + c / 2, y + b + d); g.stroke(); }
    }
    if (tipo === 1 && !luz) for (let j = 0; j < 4; j++) { const y = j * 64; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 58, w, 6); g.fillStyle = '#e8e4db'; g.fillRect(0, y + 52, w, 6); g.fillStyle = 'rgba(60,70,80,.4)'; for (let x = 0; x < w; x += 5) g.fillRect(x, y + 38, 1.5, 14); g.fillRect(0, y + 37, w, 2); }
  });
}
/** Árboles pintados en una lámina 3x1: copa redonda, conífera y palmera. */
export function arboles() {
  const t = lienzo(1536, 512, (g) => { g.scale(2, 2);
    const hoja = (x, y, r, l, tono, n = 1) => { g.fillStyle = `hsl(${tono + R() * 16 - 8},${24 + R() * 18}%,${l}%)`; g.beginPath(); g.ellipse(x, y, r, r * (.6 + R() * .4) * n, R() * 3, 0, 7); g.fill(); };
    g.fillStyle = '#54402e'; g.beginPath(); g.moveTo(120, 256); g.lineTo(136, 256); g.lineTo(131, 120); g.lineTo(125, 120); g.fill(); g.strokeStyle = '#54402e'; g.lineWidth = 5; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(128, 190); g.lineTo(128 + q * 38, 135); g.stroke(); }
    for (let i = 0; i < 2600; i++) { const a = R() * 6.28, d = Math.sqrt(R()), lob = 1 + .16 * Math.sin(a * 5 + 1), x = 128 + Math.cos(a) * d * 100 * lob, y = 104 + Math.sin(a) * d * 88 * lob; hoja(x, y, 2 + R() * 4.5, 9 + (200 - y) * .11 + (x - 128) * -.03 + R() * R() * 26, 90); }
    g.fillStyle = '#4a3626'; g.fillRect(380, 200, 8, 56);
    for (let i = 0; i < 2400; i++) { const k = R(), y = 8 + k * 214, an = (6 + k * 78) * (.72 + .28 * Math.abs(Math.sin(k * 24))), x = 384 + (R() * 2 - 1) * an; hoja(x, y, 1.6 + R() * 3.6, 7 + (1 - Math.abs(x - 384) / 90) * 6 + R() * R() * 20, 112, .7); }
    g.strokeStyle = '#7d654c'; g.lineWidth = 9; g.beginPath(); g.moveTo(640, 256); g.quadraticCurveTo(646, 150, 640, 66); g.stroke();
    for (let i = 0; i < 26; i++) { const a = -Math.PI + i / 25 * Math.PI * 1.0 + (R() - .5) * .3, L = 70 + R() * 26, dx = Math.cos(a) * L, dy = Math.sin(a) * L * .55; for (let k = 0; k < 44; k++) { const u = k / 44, x = 640 + dx * u, y = 64 + dy * u + 58 * u * u; g.strokeStyle = `hsl(${88 + R() * 14},38%,${20 + R() * 16}%)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 12, y + 15 * (1 - u * .6)); g.stroke(); } }
  }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; return t;
}
/** Público sentado, 16 x 6 filas. */
export const publico = () => lienzo(512, 256, (g, w, h) => { g.fillStyle = '#5b6068'; g.fillRect(0, 0, w, h); const c = ['#d9363e', '#f4f4f2', '#f2c230', '#2f7fd6', '#e87722', '#22262c', '#1f9c7a', '#7a8894', '#f4f4f2', '#22262c'], p = ['#e8c39e', '#c99a72', '#8c5f3f', '#f0d3b4']; for (let y = 0; y < h; y += 21) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 17, w, 4); for (let x = 2; x < w; x += 9) { if (R() < .13) continue; const d = R() * 2, k = y + R() * 2; g.fillStyle = c[R() * c.length | 0]; g.fillRect(x + d, k + 7, 7, 11); g.fillStyle = p[R() * 4 | 0]; g.beginPath(); g.arc(x + d + 3.5, k + 4.5, 2.8, 0, 7); g.fill(); } } });
/** Mapa de normales para el agua. */
export function olas() {
  const n = 128, H = new Float32Array(n * n), D = new Uint8Array(n * n * 4), W = Array.from({ length: 14 }, () => [Math.round(R() * 10 - 5), Math.round(R() * 10 - 5), R() * 6.28, .4 + R()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, b, f, k] of W) H[y * n + x] += k * Math.sin((a * x + b * y) / n * 6.283 + f);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]; D[i] = 128 - dx * 30; D[i + 1] = 128 - dy * 30; D[i + 2] = 235; D[i + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
