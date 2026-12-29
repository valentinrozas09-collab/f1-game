// Texturas: unas dibujadas por código y otras hechas con fotos de materiales (carpeta texturas/). Nada se baja de otros sitios.
import * as THREE from '../vendor/three.module.min.js';
export function lienzo(w, h, f, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const LETRA = '"Saira Condensed","Arial Narrow",sans-serif', R = Math.random;
const FOTOS = {};
/** Foto de un material. Devuelve enseguida una textura neutra (gris que no cambia nada) y la completa cuando termina de bajar; si no baja, el juego sigue igual. */
export function foto(n) {
  if (FOTOS[n]) return FOTOS[n];
  const re = n.endsWith('relieve'), c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = re ? '#8080d4' : '#898989'; g.fillRect(0, 0, 1, 1);
  const u = FOTOS[n] = { value: null }, arma = i => { const t = new THREE.Texture(i); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = re ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }; u.value = arma(c);
  u.lista = fetch(`texturas/${n}.jpg`).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => createImageBitmap(b)).then(i => { const v = u.value; u.value = arma(i); v.dispose(); }).catch(() => { delete FOTOS[n]; });
  return u;
}
/** Sombreador: la foto en dos tamaños mezclados por manchas, para que no se note la repetición. Devuelve 1 donde no cambia nada. */
export const GLSL_FOTO = 'vec3 fo(sampler2D t,vec2 p,float m){return 4.*mix(texture2D(t,p).rgb,texture2D(t,mat2(.8,.6,-.6,.8)*p*.71+.37).rgb,smoothstep(.38,.62,m));}';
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
/** Desgaste del asfalto. R: grietas y juntas selladas. G: parches más claros u oscuros (medio = sin parche). */
export function grietas() {
  const t = lienzo(512, 1024, (g, w, h) => {
    g.fillStyle = 'rgb(0,102,0)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { const x = R() * w, y = R() * h, a = 70 + R() * 150, b = 90 + R() * 260, v = 102 + (R() < .65 ? -1 : .7) * (22 + R() * 36) | 0; for (const X of [0, -w]) for (const Y of [0, -h]) { g.fillStyle = `rgb(0,${v},0)`; g.fillRect(x + X, y + Y, a, b); g.strokeStyle = `rgb(150,${v},0)`; g.lineWidth = 2.5; g.strokeRect(x + X, y + Y, a, b); } }
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const raya = (x, y, a, L, gr, k) => { const p = [[x, y]]; for (let i = 0; i < L; i++) { a += (R() - .5) * .75; x += Math.cos(a) * 9; y += Math.sin(a) * 9; p.push([x, y]); if (k && R() < .07) raya(x, y, a + (R() < .5 ? 1 : -1) * (.6 + R() * .7), L * .4 | 0, gr * .7, k - 1); } for (const X of [0, -w, w]) for (const Y of [0, -h, h]) { g.beginPath(); p.forEach(([u, v], i) => i ? g.lineTo(u + X, v + Y) : g.moveTo(u + X, v + Y)); g.lineWidth = gr; g.strokeStyle = 'rgb(215,0,0)'; g.stroke(); } };
    for (let i = 0; i < 9; i++) raya(R() * w, R() * h, R() * 6.28, 26 + R() * 34 | 0, 1.1 + R() * 1.2, 2);
  }); t.colorSpace = THREE.NoColorSpace; return t;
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
