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
/** Fotos de ramas, cortezas y palmas en una sola imagen de 4 x 4. Hay que esperarla antes de armar el circuito; si no baja, los árboles se dibujan como antes. */
let ramas = null; export const RAMAS = { textura: null };
export const traerRamas = () => ramas ||= Promise.race([new Promise(r => setTimeout(r, 9000)), fetch('texturas/arboles.webp').then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(i => { const t = RAMAS.textura = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = false; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; })]).catch(() => { ramas = null; });
/** Ventanas y paños de vidrio fotografiados, de día y con la luz prendida (1024 x 2560). Si no baja, las fachadas se dibujan como antes. */
let ventanas = null, VEN = null;
export const traerVentanas = () => ventanas ||= Promise.race([new Promise(r => setTimeout(r, 9000)), fetch('texturas/fachadas.webp').then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => createImageBitmap(b)).then(i => { VEN = i; })]).catch(() => { ventanas = null; });
// filas de ventanas: [y, ancho, cuántas]; paños de vidrio de 8 pisos: [x, y] y su versión nocturna
const FILAS = [[0, 128, 8], [256, 128, 8], [512, 64, 16], [768, 128, 8]], PANOS = [[0, 1024], [512, 1024], [0, 1536], [512, 1536]], DENOCHE = [[512, 2048], [512, 2048], [512, 2048], [0, 2048]];
/** Fachada con fotos. est: { v: fila de ventanas, p: paño de vidrio, postigo, balcon, muro: color del muro }. */
function fachadaFoto(tipo, luz, noche, est) {
  if (tipo === 2) { const t = lienzo(1024, 1024, (g, w) => { g.drawImage(VEN, ...(luz ? DENOCHE : PANOS)[est.p], 512, 512, 0, 0, w, w); if (!luz) { g.globalCompositeOperation = 'soft-light'; const d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(0, 'rgba(255,255,255,.3)'); d.addColorStop(.5, 'rgba(0,0,0,.12)'); d.addColorStop(1, 'rgba(255,255,255,.3)'); g.fillStyle = d; g.fillRect(0, 0, w, w); if (noche) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#6a6e80'; g.fillRect(0, 0, w, w); } } }); t.repeat.set(.5, .5); return t; }
  const [y0, an, nu] = FILAS[est.v], alta = est.v === 2;
  return lienzo(1024, 1024, (g, w) => {
    let s = 11 + tipo * 7 + est.v; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, col = est.muro || (tipo ? '#f1ede4' : '#efe9df'); g.fillStyle = luz ? '#000' : col; g.fillRect(0, 0, w, w);
    if (!luz) for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${az() < .5 ? '0,0,0' : '255,255,255'},.025)`; g.fillRect(az() * w, az() * w, 20 + az() * 90, 10 + az() * 40); }
    if (!luz) for (let j = 0; j < 4; j++) { const y = j * 256; if (est.balcon) continue; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, y + 2, w, 7); g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(0, y + 9, w, 4); } // moldura de cada piso
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const X = i * 256, Y = j * 256, q = az(), k = az() * nu | 0, on = az() < .4, esp = az() * 3 | 0, [a, b, c, d] = alta ? [84, 52, 88, 172] : tipo ? [44, 46, 168, 164] : [70, 62, 116, 128]; if (!tipo && !est.balcon && q < .12) { if (!luz && q < .07) { g.fillStyle = '#b4b7b8'; g.fillRect(X + 100, Y + 120, 52, 36); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X + 120, Y + 138, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(60,45,30,.2)'; g.fillRect(X + 104, Y + 156, 44, 40); } continue; }
      if (luz) { if (on) { g.globalAlpha = .6 + q * .4; g.drawImage(VEN, k * an, y0 + 128, an, 128, X + a, Y + b, c, d); g.globalAlpha = 1; } continue; }
      if (est.postigo) { const p = ['#5f7560', '#7b5d47', '#66798a', '#8b8578'][est.postigo % 4], l = alta ? 40 : 34; for (const z of [X + a - l - 5, X + a + c + 5]) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(z + 3, Y + b + 3, l, d + 3); g.fillStyle = p; g.fillRect(z, Y + b - 2, l, d + 4); g.fillStyle = 'rgba(0,0,0,.3)'; for (let n = 6; n < d; n += 7) g.fillRect(z + 5, Y + b + n, l - 10, 2.4); } }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X + a - 9, Y + b - 7, c + 20, d + 14); g.fillStyle = est.v === 3 ? '#4c5358' : '#e9e6de'; g.fillRect(X + a - 9, Y + b - 9, c + 18, d + 14); // hueco y marco
      g.drawImage(VEN, k * an, y0, an, 128, X + a, Y + b, c, d); if (noche) { g.fillStyle = 'rgba(8,10,20,.7)'; g.fillRect(X + a, Y + b, c, d); }
      let D = g.createLinearGradient(X + a, Y + b, X + a + c * .7, Y + b + d); D.addColorStop(0, 'rgba(178,205,230,.34)'); D.addColorStop(.45 + q * .2, 'rgba(150,178,205,.12)'); D.addColorStop(.5 + q * .2, 'rgba(0,0,0,0)'); if (!noche) { g.fillStyle = D; g.fillRect(X + a, Y + b, c, d); } // cielo reflejado
      g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(X + a, Y + b, c, 9); g.fillRect(X + a, Y + b, 5, d); // sombra del hueco
      if (!est.balcon) { g.fillStyle = '#d9d4c8'; g.fillRect(X + a - 14, Y + b + d + 4, c + 28, 10); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + a - 14, Y + b + d + 14, c + 28, 6); D = g.createLinearGradient(0, Y + b + d + 18, 0, Y + 256); D.addColorStop(0, 'rgba(60,50,38,.2)'); D.addColorStop(1, 'rgba(60,50,38,0)'); g.fillStyle = D; for (const z of [X + a - 10, X + a + c - 4]) g.fillRect(z, Y + b + d + 18, 8 + q * 8, 50); }
      if (est.balcon && !esp) { g.fillStyle = '#4c6b39'; for (let l = 0; l < 7; l++) { g.beginPath(); g.arc(X + 40 + l * 11, Y + 200 + l % 2 * 5, 10, 0, 7); g.fill(); } }
    }
    if (est.balcon && !luz) for (let j = 0; j < 4; j++) { const y = j * 256; g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, y + 232, w, 24); g.fillStyle = '#e4e0d6'; g.fillRect(0, y + 212, w, 20); if (est.balcon === 2) { g.fillStyle = 'rgba(150,178,196,.42)'; g.fillRect(0, y + 156, w, 56); g.fillStyle = 'rgba(235,240,244,.7)'; for (let x = 0; x < w; x += 128) g.fillRect(x, y + 154, 4, 58); } else { g.fillStyle = 'rgba(44,50,56,.75)'; for (let x = 0; x < w; x += 13) g.fillRect(x, y + 156, 3.4, 56); } g.fillStyle = 'rgba(60,66,72,.9)'; g.fillRect(0, y + 152, w, 5); }
  });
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
/** Fachadas de 12 x 12,8 m. est: estilo de la ciudad, con fotos (solo calidad alta). tipo: 0 casa, 1 departamentos con balcón, 2 torre vidriada, 3 galpón. luz: solo las ventanas prendidas. */
export function fachada(tipo, luz, noche, fino = false, est = null) {
  if (fino && est && VEN && tipo < 3) return fachadaFoto(tipo, luz, noche, est);
  const LIBRE = {}; let s = 7 + tipo; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return lienzo(fino ? 1024 : 256, fino ? 1024 : 256, (g, w, h) => {
    if (fino) { g.scale(4, 4); w = h = 256; }
    g.fillStyle = luz ? '#000' : ['#efe9df', '#f1ede4', '#8fa0ae', '#cfd2d4'][tipo]; g.fillRect(0, 0, w, h);
    const tibio = ['#ffd58a', '#ffe9bd', '#ffc46b', '#cfe4ff'];
    if (!luz) for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${az() < .5 ? '0,0,0' : '255,255,255'},.03)`; g.fillRect(az() * w, az() * h, 4 + az() * 20, 2 + az() * 10); }
    if (tipo === 3) { if (!luz) { for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(x, 0, 3, h); } g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 6, w, 6); } for (let x = 20; x < w; x += 120) if (!luz || az() < .5) { g.fillStyle = luz ? tibio[1] : '#4d5a64'; g.fillRect(x, 150, 70, 22); } return; }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 64, y = j * 64; if (tipo === 0 && az() < .35) { LIBRE[j * 4 + i] = 1; continue; } const on = az() < (tipo === 2 ? .3 : .34);
      const [a, b, c, d] = tipo === 2 ? [2, 5, 60, 48] : tipo === 1 ? [14, 12, 36, 40] : [20, 18, 24, 28];
      if (luz) { if (on) { g.fillStyle = tibio[az() * 4 | 0]; g.globalAlpha = .45 + az() * .55; g.fillRect(x + a, y + b, c, d); g.globalAlpha = 1; } continue; }
      const q = g.createLinearGradient(0, y + b, 0, y + b + d); q.addColorStop(0, tipo === 2 ? '#7f9db5' : '#55646f'); q.addColorStop(1, tipo === 2 ? '#3f5668' : '#2f3a43'); g.fillStyle = noche ? '#161b24' : q; g.fillRect(x + a, y + b, c, d);
      if (tipo < 2) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(x + a, y + b, c, d); g.beginPath(); g.moveTo(x + a + c / 2, y + b); g.lineTo(x + a + c / 2, y + b + d); g.stroke(); }
    }
    if (fino && !luz && tipo < 3) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { // marcos, reflejos, cortinas, alféizares y chorreaduras
      const x = i * 64, y = j * 64, [a, b, c, d] = tipo === 2 ? [2, 5, 60, 48] : tipo === 1 ? [14, 12, 36, 40] : [20, 18, 24, 28], r = ((i * 7 + j * 13 + tipo * 5) % 11) / 11, X = x + a, Y = y + b; if (tipo === 0 && LIBRE[j * 4 + i]) continue;
      g.save(); g.beginPath(); g.rect(X, Y, c, d); g.clip(); if (!noche) { g.fillStyle = 'rgba(210,228,244,.2)'; g.beginPath(); g.moveTo(X + c * r, Y); g.lineTo(X + c * (r + .4), Y); g.lineTo(X + c * (r - .1), Y + d); g.lineTo(X + c * (r - .5), Y + d); g.fill(); } if (tipo < 2 && r > .35) { g.fillStyle = `rgba(236,228,210,${.25 + r * .4})`; const q = c * (.14 + r * .2); g.fillRect(X, Y, q, d); g.fillRect(X + c - q, Y, q, d); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X, Y, c, 3); g.fillRect(X, Y, 2, d); g.restore();
      if (tipo < 2) { g.fillStyle = 'rgba(255,252,244,.8)'; g.fillRect(X - 3, Y + d, c + 6, 2.5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X - 3, Y + d + 2.5, c + 6, 1.5); const q = g.createLinearGradient(0, Y + d + 4, 0, Y + d + 16); q.addColorStop(0, 'rgba(60,50,38,.2)'); q.addColorStop(1, 'rgba(60,50,38,0)'); g.fillStyle = q; for (const z of [X - 2, X + c - 2]) g.fillRect(z, Y + d + 4, 3 + r * 2, 12); }
      if (tipo === 0 && r < .6) { g.fillStyle = ['#7d8f7a', '#8a6b52', '#6f8494'][(i + j) % 3]; for (const z of [X - 9, X + c + 1]) { g.fillRect(z, Y - 1, 8, d + 2); g.fillStyle = 'rgba(0,0,0,.22)'; for (let l = 2; l < d; l += 3) g.fillRect(z + 1, Y + l, 6, 1); g.fillStyle = ['#7d8f7a', '#8a6b52', '#6f8494'][(i + j) % 3]; } }
    }
    if (fino && !luz) { // detalle fino: molduras, juntas, aires acondicionados, ropa de cama y paños de vidrio desparejos
      if (tipo === 0) for (let j = 0; j < 4; j++) { const y = j * 64; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y + 1, w, 2); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(0, y + 3, w, 1.2); }
      if (tipo < 2) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const r = ((i * 5 + j * 11 + tipo * 3) % 13) / 13, x = i * 64, y = j * 64; if (tipo === 0 && LIBRE[j * 4 + i]) { if (r < .5) { g.fillStyle = '#b9bcbd'; g.fillRect(x + 24, y + 30, 13, 9); g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 29, y + 34.5, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(60,45,30,.25)'; g.fillRect(x + 25, y + 39, 11, 9); } continue; }
        const [a, b, c, d] = tipo ? [14, 12, 36, 40] : [20, 18, 24, 28]; if (r > .72) { g.fillStyle = ['#c9c2b3', '#a9b3b6', '#b5a08c'][(i + j) % 3]; const q = d * (.25 + (r - .7) * 1.6); g.fillRect(x + a + 1, y + b + 1, c - 2, q); g.fillStyle = 'rgba(0,0,0,.16)'; for (let l = 2; l < q; l += 1.6) g.fillRect(x + a + 1, y + b + l, c - 2, .5); } // persiana a medio bajar
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + a - 1.4, y + b - 1.6, c + 2.8, 1.3); if (tipo === 1 && r < .3) { g.fillStyle = '#9ea3a5'; g.fillRect(x + 53, y + 44, 8, 7); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + 57, y + 47.5, 2.4, 0, 7); g.fill(); } if (tipo === 1 && r > .3 && r < .5) { g.fillStyle = '#4c6b39'; for (let l = 0; l < 6; l++) { g.beginPath(); g.arc(x + 12 + l * 2.4, y + 36 + (l % 2), 2.2, 0, 7); g.fill(); } } }
      if (tipo === 2) { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const r = ((i * 7 + j * 5) % 17) / 17; g.fillStyle = r < .5 ? `rgba(12,22,34,${r * .5})` : `rgba(214,230,244,${(r - .5) * .4})`; g.fillRect(i * 16, j * 64 + 5, 16, 48); } g.fillStyle = 'rgba(30,38,46,.85)'; for (let i = 0; i < 16; i++) g.fillRect(i * 16, 0, .9, h); for (let j = 0; j < 4; j++) { g.fillRect(0, j * 64 + 53, w, 1); g.fillStyle = 'rgba(230,238,244,.5)'; g.fillRect(0, j * 64 + 54, w, .8); g.fillStyle = 'rgba(30,38,46,.85)'; g.fillRect(0, j * 64 + 4, w, 1); } }
      if (tipo === 3) { g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 1.2, h); for (let x = 20; x < w; x += 120) { g.fillStyle = 'rgba(220,234,244,.35)'; g.fillRect(x + 4, 152, 24, 18); g.fillStyle = '#d9dcde'; for (let k = 0; k <= 4; k++) g.fillRect(x + k * 17.2, 150, 1.4, 22); g.fillRect(x, 149, 70, 1.6); g.fillStyle = 'rgba(70,55,40,.25)'; g.fillRect(x + 2, 173, 5, 20); g.fillRect(x + 60, 173, 4, 14); } }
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
/** Follaje: miles de hojas superpuestas, oscuras las de abajo y claras las de arriba. Repite sin cortes. */
export const hojas = () => { const t = lienzo(512, 512, (g, w) => { g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, w, w); const N = 2600; for (let i = 0; i < N; i++) { const f = i / N, x = R() * w, y = R() * w, a = R() * 6.28, l = 9 + R() * 11, v = 30 + f * 165 + (R() - .5) * 60 | 0; for (const X of x < 24 ? [0, w] : x > w - 24 ? [0, -w] : [0]) for (const Y of y < 24 ? [0, w] : y > w - 24 ? [0, -w] : [0]) { g.save(); g.translate(x + X, y + Y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .62, l, 0); g.quadraticCurveTo(0, l * .62, -l, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore(); } } }); t.colorSpace = THREE.NoColorSpace; return t; };
/** Planta alta de los boxes: paños de vidrio con parantes, cielo reflejado y gente adentro. */
export const vidriera = noche => lienzo(1024, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); (noche ? ['#ffe3b0', '#c99a5e', '#6b5136'] : ['#a9c4d8', '#5f7f98', '#2c3d4a']).forEach((c, i) => d.addColorStop(i / 2, c)); g.fillStyle = d; g.fillRect(0, 0, w, h);
  if (!noche) for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${.05 + R() * .1})`; const x = R() * w, a = 20 + R() * 60; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + a, 0); g.lineTo(x + a - 120, h); g.lineTo(x - 120, h); g.fill(); }
  for (let i = 0; i < 16; i++) { const x = R() * w, k = 70 + R() * 26; g.fillStyle = `rgba(12,16,22,${.35 + R() * .3})`; g.beginPath(); g.arc(x, h - k, 11, 0, 7); g.fill(); g.fillRect(x - 15, h - k + 9, 30, k); }
  g.fillStyle = '#d7dadd'; for (let i = 0; i <= 8; i++) g.fillRect(i * 128 - 4, 0, 8, h); g.fillRect(0, 0, w, 12); g.fillRect(0, h - 26, w, 26); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i <= 8; i++) g.fillRect(i * 128 + 4, 12, 4, h - 38); });
/** Interior de un box: paneles, luces, pantallas y muebles de herramientas del color del equipo. */
export const interior = col => lienzo(512, 192, (g, w, h) => { g.fillStyle = '#23262b'; g.fillRect(0, 0, w, h); const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,.34)'); d.addColorStop(.5, 'rgba(255,255,255,.1)'); d.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 34, w, 16); g.fillStyle = 'rgba(0,0,0,.4)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
  g.fillStyle = '#fbfdff'; for (const x of [30, 200, 370]) g.fillRect(x, 6, 110, 7); for (let i = 0; i < 5; i++) { const x = 40 + i * 92; g.fillStyle = '#07090c'; g.fillRect(x, 62, 58, 34); for (let j = 0; j < 4; j++) { g.fillStyle = ['#3fd0ff', '#7dff9a', '#ffd24a', '#ff6a5a'][j]; g.globalAlpha = .8; g.fillRect(x + 5, 67 + j * 7, 12 + R() * 34, 3); } g.globalAlpha = 1; }
  for (let i = 0; i < 6; i++) { const x = 10 + i * 86; g.fillStyle = i % 2 ? '#3b4047' : col; g.fillRect(x, 124, 74, 62); g.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < 4; j++) g.fillRect(x + 4, 136 + j * 13, 66, 2); g.fillStyle = 'rgba(255,255,255,.5)'; for (let j = 0; j < 4; j++) g.fillRect(x + 28, 130 + j * 13, 18, 2); } });
/** Público visto de frente. En calidad alta son cuatro filas de 14 x 1,75 m con fondo transparente (butacas, gente sentada y parada) para poner sobre cada grada. */
export const publico = (fino = false) => fino ? lienzo(2048, 1024, (g, w, h) => {
  const N = 28, F = 4, W = w / N, H = h / F, ropa = ['#c62f36', '#f0efec', '#e6b52c', '#2b6fc0', '#d8701f', '#23272e', '#23826a', '#6f7f8e', '#efeeea', '#2a2d33', '#8d2f49', '#40566f', '#b9b2a4', '#5a7f4a'], piel = ['#e8c39e', '#c99a72', '#8c5f3f', '#f0d3b4'], pelo = ['#1d1713', '#3a281c', '#7a5a34', '#17181a', '#b59a6a', '#8f8f8f'], tela = ['#2b3445', '#23262b', '#4a5568', '#6b6048', '#33455c'], de = a => a[R() * a.length | 0];
  g.lineCap = 'round'; for (let j = 0; j < F; j++) for (let i = 0; i < N; i++) {
    const x = i * W, y = (j + 1) * H, cx = x + W / 2; g.save(); g.beginPath(); g.rect(x - 14, j * H + 2, W + 28, H - 2); g.clip(); // y: piso de la grada; 146 píxeles = 1 m
    g.fillStyle = '#27405c'; g.fillRect(x + 8, y - 62, W - 16, 8); g.fillStyle = (i + j) % 7 ? '#33506e' : '#3d5d7e'; g.beginPath(); g.roundRect(x + 4, y - 118, W - 8, 60, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 9, y - 115, W - 18, 3); g.fillStyle = '#3a3f46'; g.fillRect(x + 14, y - 56, 5, 56); g.fillRect(x + W - 19, y - 56, 5, 56);
    if (R() < .1) { g.restore(); continue; }
    const c = de(ropa), p = de(piel), k = .92 + R() * .16, pie = R() < .2, so = y - (pie ? 196 : 146) * k, hy = so - 21 * k, a = R(), X = cx + (R() - .5) * 6, t = de(tela);
    g.strokeStyle = t; g.lineWidth = 17 * k; for (const q of [1, -1]) { g.beginPath(); g.moveTo(X + q * 10, y - (pie ? 100 : 62)); g.lineTo(X + q * 11, y - 12); g.stroke(); g.fillStyle = '#ddd'; g.fillRect(X + q * 11 - 9, y - 9, 18, 8); } if (!pie) { g.fillStyle = t; g.fillRect(X - 20, y - 76, 40, 20); }
    const brazo = (q, x1, y1, x2, y2) => { g.strokeStyle = c; g.lineWidth = 12 * k; g.beginPath(); g.moveTo(X + q * 19 * k, so + 9); g.lineTo(X + q * x1, y1); g.stroke(); g.strokeStyle = p; g.lineWidth = 8 * k; g.beginPath(); g.moveTo(X + q * x1, y1); g.lineTo(X + q * x2, y2); g.stroke(); };
    const T = g.createLinearGradient(X - 24, 0, X + 24, 0); T.addColorStop(0, 'rgba(255,255,255,.12)'); T.addColorStop(.5, 'rgba(0,0,0,0)'); T.addColorStop(1, 'rgba(0,0,0,.34)'); const ba = y - (pie ? 96 : 66); for (const f of [c, T]) { g.fillStyle = f; g.beginPath(); g.moveTo(X - 19 * k, ba); g.lineTo(X - 24 * k, so + 14); g.quadraticCurveTo(X - 21 * k, so + 1, X - 7, so - 2); g.lineTo(X + 7, so - 2); g.quadraticCurveTo(X + 21 * k, so + 1, X + 24 * k, so + 14); g.lineTo(X + 19 * k, ba); g.fill(); }
    if (R() < .3) { g.fillStyle = de(ropa); g.fillRect(X - 15, so + 18, 30, 10); }
    if (a < .16) for (const q of [1, -1]) brazo(q, 27, so - 14, 22, so - 44); else if (a < .28) { brazo(1, 25, so + 24, 12, so - 4); brazo(-1, 25, so + 30, 12, so + 52); g.fillStyle = '#101216'; g.fillRect(X + 3, so - 13, 14, 10); } else for (const q of [1, -1]) brazo(q, 26, so + 32, 12, so + 58);
    g.fillStyle = p; g.fillRect(X - 5, so - 9, 10, 12); g.beginPath(); g.ellipse(X, hy, 11 * k, 14 * k, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(X + 4, hy + 2, 7 * k, 12 * k, 0, 0, 7); g.fill();
    const go = R() < .36; g.fillStyle = go ? de(ropa) : de(pelo); g.beginPath(); g.ellipse(X, hy - 3, 12 * k, 13 * k, 0, 3.14, 6.29); g.fill(); if (go) g.fillRect(X - 14, hy - 5, 28, 4); else if (R() < .35) { g.fillRect(X - 13 * k, hy - 5, 5, 22); g.fillRect(X + 8 * k, hy - 5, 5, 22); } if (R() < .3) { g.fillStyle = '#0c0d10'; g.fillRect(X - 9, hy - 1, 18, 4); }
    g.restore();
  }
}) : lienzo(512, 256, (g, w, h) => { g.fillStyle = '#5b6068'; g.fillRect(0, 0, w, h); const c = ['#d9363e', '#f4f4f2', '#f2c230', '#2f7fd6', '#e87722', '#22262c', '#1f9c7a', '#7a8894', '#f4f4f2', '#22262c'], p = ['#e8c39e', '#c99a72', '#8c5f3f', '#f0d3b4']; for (let y = 0; y < h; y += 21) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 17, w, 4); for (let x = 2; x < w; x += 9) { if (R() < .13) continue; const d = R() * 2, k = y + R() * 2; g.fillStyle = c[R() * c.length | 0]; g.fillRect(x + d, k + 7, 7, 11); g.fillStyle = p[R() * 4 | 0]; g.beginPath(); g.arc(x + d + 3.5, k + 4.5, 2.8, 0, 7); g.fill(); } } });
/** Mapa de normales para el agua. */
export function olas() {
  const n = 128, H = new Float32Array(n * n), D = new Uint8Array(n * n * 4), W = Array.from({ length: 14 }, () => [Math.round(R() * 10 - 5), Math.round(R() * 10 - 5), R() * 6.28, .4 + R()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, b, f, k] of W) H[y * n + x] += k * Math.sin((a * x + b * y) / n * 6.283 + f);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]; D[i] = 128 - dx * 30; D[i + 1] = 128 - dy * 30; D[i + 2] = 235; D[i + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
