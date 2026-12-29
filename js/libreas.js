// Decoración de cada equipo, inspirada en los autos reales de 2026. Una sola descripción sirve para los dos niveles:
// en calidad alta se pinta nítida sobre la textura y en calidad baja se consulta punto por punto para colorear las caras.
// Vista de costado: puntos (x, altura). Vista de arriba: puntos (x, z), con la derecha del auto en z positivo.
// Figura: [color, [puntos], { g: [color final, x0, v0, x1, v1], a: opacidad }]
const C = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mez = (a, b, t) => { const p = C(a), q = C(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const NEG = '#0c0d0f', FIB = '#101113', TODO = [3, 0, 3, 1.2, -3, 1.2, -3, 0];
/** Franja de ancho g que sigue una línea quebrada. */
const cinta = (p, g) => { const a = [], b = []; for (let i = 0; i < p.length; i += 2) { a.push(p[i], p[i + 1] + g / 2); b.unshift(p[i], p[i + 1] - g / 2); } return [...a, ...b]; };
/** Lo mismo a los dos lados del eje, para la vista de arriba. */
const par = L => L.flatMap(([c, p, o]) => [[c, p, o], [c, p.map((v, i) => i % 2 ? -v : v), o]]);
const cejilla = (x, v, l, a, s = 1) => [x, v - a, x - l, v - a, x - l - a * .55 * s, v, x - l, v + a, x, v + a, x - a * .55 * s, v]; // galón en punta

const EQ = {
  // Plata adelante que se funde en negro, línea verde baja y rayas sobre los pontones
  mercedes: () => { const pl = '#c3c9cc', ne = '#0a0b0d', ve = '#00c9b1', R = Array.from({ length: 6 }, (_, i) => [pl, [-.02 - i * .15, .2, -.075 - i * .15, .2, -.255 - i * .15, .72, -.2 - i * .15, .72]]); return {
    base: ne, lado: [[pl, [3, 0, 3, 1.2, .1, 1.2, .1, 0], { g: [ne, 1.25, .5, .15, .6] }], [ve, cinta([2.7, .19, 1.9, .285, 1.1, .345, .45, .355, -.4, .33, -1.2, .37, -1.75, .5, -2.12, .72], .034)], [pl, cinta([.42, .315, -.4, .29, -1.2, .33, -1.75, .46], .009)]],
    arriba: [[pl, [3, -.9, 3, .9, .1, .9, .1, -.9], { g: [ne, 1.2, 0, .3, 0] }], ...par(R), ...par([[ve, [2.75, .085, 2.75, .1, 1.7, .145, 1.7, .125]]])],
    alaD: [FIB, pl, ve], placaD: ne, alaT: [FIB, ne, ve], placaT: ne, halo: ne, casco: [ve, '#e9ecee'], aca: [1, .06, .36, .35, .8], pie: ve }; },
  // Rojo brillante con blanco alrededor de la cabina y en la cubierta del motor
  ferrari: () => { const ro = '#d9000d', bl = '#f4f3f0'; return {
    base: ro, lado: [[NEG, [2.3, 0, 2.3, .262, 1.6, .345, .5, .36, .5, 0]], [bl, [.72, .665, .3, .69, -.38, .7, -.5, .735, -1.05, .7, -1.75, .56, -2.2, .47, -2.2, .74, -1.75, .84, -1.2, .915, -.72, .93, -.5, .87, -.36, .8, .2, .8, .72, .72]], [NEG, cinta([-.5, .722, -1.05, .687, -1.75, .547, -2.2, .457], .012)], [NEG, [-1.05, 0, -1.5, .5, -3, .5, -3, 0]]],
    arriba: [[bl, [.95, -.13, .5, -.33, -.45, -.33, -.5, -.05, -.5, .05, -.45, .33, .5, .33, .95, .13]]],
    alaD: [FIB, ro, bl], placaD: ro, alaT: [FIB, ro, ro], placaT: ro, halo: NEG, casco: ['#ffd400', ro], aca: [1, .03, .4, .04, 0], pie: ro }; },
  // Azul brillante, punta amarilla, cuña roja y sol amarillo en la cubierta
  redbull: () => { const az = '#10309a', os = '#0a1a55', ro = '#d9122c', am = '#ffc800'; return {
    base: az, lado: [[os, [2.2, 0, 2.2, .27, 1.4, .37, .5, .38, -.5, .33, -1.3, .36, -1.9, .5, -3, .6, -3, 0]], [am, [3, 0, 3, .6, 2.42, .6, 2.3, 0]], [am, [-.72, .8, -.75, .885, -.84, .94, -.95, .94, -1.04, .885, -1.07, .8, -1.04, .72, -.95, .665, -.84, .665, -.75, .72]], [ro, [-.55, .74, -.9, .79, -1.35, .83, -2.2, .9, -2.2, .8, -1.6, .72, -1.15, .68, -.8, .7]], [ro, [.3, .61, -.55, .63, -1.15, .54, -1.75, .43, -1.2, .485, -.5, .56]]],
    arriba: [[am, [3, -.3, 3, .3, 2.4, .3, 2.3, 0, 2.4, -.3]], [ro, [2.26, 0, 1.85, .055, 1.05, .04, 1.05, -.04, 1.85, -.055]], ...par([[ro, [.36, .3, .36, .36, -.9, .5, -1.4, .38, -.8, .42]]])],
    alaD: [FIB, az, ro], placaD: os, alaT: [FIB, az, ro], placaT: az, halo: os, marca: [-1.44, .745, .32], casco: [am, os], aca: [1, .03, .4, .12, .3], pie: ro }; },
  // Papaya con zonas antracita y filetes turquesa
  mclaren: () => { const pa = '#ff7d0a', an = '#24272c', tu = '#35c0cf'; return {
    base: pa, lado: [[an, [2.1, 0, 2.1, .3, 1.4, .39, .55, .4, .25, .36, -.35, .33, -.85, .4, -1.3, .62, -1.65, .7, -2.2, .74, -3, .76, -3, 0]], [tu, cinta([1.4, .4, .55, .41, .25, .37, -.35, .34, -.85, .41, -1.3, .63, -1.65, .71, -2.2, .75], .014)], [an, [-1.5, 1.2, -1.62, .8, -2.2, .84, -2.2, 1.2]]],
    arriba: [...par([[an, [-.55, .75, -.85, .28, -1.5, .2, -3, .2, -3, .75]], [tu, [-.535, .75, -.835, .28, -.85, .28, -.555, .75]]]), [an, [1.75, -.05, 1.75, .05, .75, .1, .75, -.1]]],
    alaD: [FIB, pa, an], placaD: pa, alaT: [FIB, pa, pa], placaT: an, halo: an, casco: [tu, pa], aca: [1, .05, .42, .05, 0], pie: pa }; },
  // Blanco con azul metalizado y toques de rojo y amarillo
  rb: () => { const bl = '#f2f4f8', az = '#1b3fc4', ro = '#e1142c', am = '#ffc800'; return {
    base: bl, lado: [[az, [-.62, 1.2, -1.05, .74, -1.5, .6, -2.2, .5, -3, .5, -3, 1.2]], [ro, cinta([-.6, 1.17, -1.03, .725, -1.5, .585, -2.2, .485], .022)], [az, [2.35, 0, 2.35, .235, 1.6, .33, .55, .35, .55, 0]], [az, [.44, .33, -.5, .3, -1.1, .33, -1.6, .42, -1.1, .39, -.5, .36, .2, .4]], [am, cinta([.44, .315, -.5, .285, -1.1, .315], .012)]],
    arriba: [[az, [3, -.045, 3, .045, 1.5, .09, 1.02, 0, 1.5, -.09]], ...par([[az, [-.9, .7, -1.15, .22, -3, .16, -3, .7]], [ro, [-.87, .7, -1.12, .22, -1.15, .22, -.9, .7]]])],
    alaD: [FIB, bl, az], placaD: az, alaT: [FIB, az, bl], placaT: az, halo: az, marca: [-1.43, .74, .34], casco: [ro, bl], aca: [1, .05, .42, .06, .2], pie: az }; },
  // Azul con rosa en la nariz y en la parte trasera
  alpine: () => { const az = '#0c5fc0', ro = '#ff80c2', os = '#071c3d'; return {
    base: az, lado: [[os, [2.2, 0, 2.2, .26, 1.4, .36, .5, .37, -.6, .3, -1.4, .33, -3, .3, -3, 0]], [ro, [3, 0, 3, .6, 2.2, .6, 2.42, 0]], [ro, [-.78, 1.2, -1.02, .7, -.72, .56, -.95, .3, -1.7, .3, -3, .5, -3, 1.2]], ['#ffffff', [-.755, 1.2, -.995, .705, -.695, .56, -.92, .31, -.95, .3, -.72, .56, -1.02, .7, -.78, 1.2]]],
    arriba: [[ro, [3, -.3, 3, .3, 2.2, .3, 2.05, 0, 2.2, -.3]], ...par([[ro, [-.75, .7, -.72, .5, -1.02, .22, -1.2, 0, -3, 0, -3, .7]]])],
    alaD: [FIB, ro, az], placaD: az, alaT: [FIB, ro, ro], placaT: az, halo: os, marca: [-1.38, .7, .4], casco: [ro, az], aca: [1, .05, .42, .12, .4], pie: ro }; },
  // Blanco dominante, bajos negros y franjas rojas inclinadas
  haas: () => { const bl = '#f0f1f2', ne = '#121315', ro = '#e00a1c'; return {
    base: bl, lado: [[ne, [2.5, 0, 2.5, .2, 1.6, .33, .5, .36, -.4, .32, -1.05, .4, -1.7, .4, -3, .5, -3, 0]], [ro, [-.98, 1.2, -1.42, .3, -1.62, .3, -1.18, 1.2]], [ne, [-1.22, 1.2, -1.66, .3, -1.74, .3, -1.3, 1.2]], [ro, [-1.34, 1.2, -1.78, .3, -3, .3, -3, 1.2]], [ro, [2.35, 0, 2.52, .6, 2.42, .6, 2.25, 0]], [ro, cinta([1.6, .342, .5, .372, -.4, .332, -1, .402], .016)]],
    arriba: [[ne, [2.1, -.055, 2.1, .055, .8, .12, .8, -.12]], ...par([[ro, [-1.28, 0, -1.28, .3, -1.36, .7, -3, .7, -3, 0]]]), [ro, [2.42, -.3, 2.42, .3, 2.33, .3, 2.33, -.3]]],
    alaD: [FIB, bl, ro], placaD: ne, alaT: [FIB, bl, ro], placaT: ne, halo: ne, marca: [-.76, .84, .32], casco: [ro, bl], aca: [1, .06, .45, .04, 0], pie: ro }; },
  // Titanio hasta la toma de aire; atrás carbono a la vista, con cortes rojos
  audi: () => { const ti = '#a7a39d', ca = '#141517', ro = '#f01414'; return {
    base: ca, lado: [[ti, [3, 0, 3, 1.2, -.52, 1.2, -.72, .72, -.42, .64, -.74, .3, -.6, 0]], [ro, [-.42, .64, -.74, .3, -1.15, .3, -1.5, .45, -1, .56, -.72, .7]], [ca, [2.1, 0, 2.1, .29, 1.4, .37, .6, .38, .6, 0]], [ro, [.47, .47, .47, .67, .385, .67, .385, .47]]],
    arriba: [[ti, [3, -.9, 3, .9, .1, .9, -.52, .22, -.6, 0, -.52, -.22, .1, -.9]], ...par([[ro, [-.35, .8, -.7, .24, -1.3, .28, -1, .8]]])],
    alaD: [FIB, ti, ro], placaD: ro, alaT: [FIB, ca, ca], placaT: ca, halo: ca, casco: [ro, ti], aca: [.8, .22, .38, .5, .7], pie: ro }; },
  // Azul brillante con negro y blanco, un celeste nuevo y filetes rojo y blanco
  williams: () => { const az = '#0a48d6', ne = '#0b0d14', bl = '#f3f5f8', ce = '#3fb0f5', ro = '#e2142b'; return {
    base: az, lado: [[ne, [2.3, 0, 2.3, .255, 1.5, .355, .5, .37, -.3, .32, -1, .36, -1.5, .5, -2.2, .62, -3, .64, -3, 0]], [bl, cinta([2.3, .262, 1.5, .364, .5, .379, -.3, .329, -1, .369, -1.5, .509, -2.2, .629], .014)], [ro, cinta([2.3, .28, 1.5, .382, .5, .397, -.3, .347, -1, .387, -1.5, .527, -2.2, .647], .014)], [ce, [-1.02, 1.2, -1.32, .62, -2.2, .7, -2.2, 1.2]], [bl, [-.98, 1.2, -1.28, .615, -1.32, .62, -1.02, 1.2]]],
    arriba: [...par([[bl, [.4, .3, .4, .63, .12, .66, -.05, .3]], [ce, [-1.05, .7, -1.25, .15, -3, .1, -3, .7]]]), [bl, [2.3, -.012, 2.3, .012, .8, .02, .8, -.02]], ...par([[ro, [2.3, .03, 2.3, .045, .8, .07, .8, .05]]])],
    alaD: [FIB, az, bl], placaD: bl, alaT: [FIB, bl, az], placaT: az, halo: ne, marca: [-.78, .8, .34], casco: [ro, bl], aca: [1, .03, .4, .12, .3], pie: ce }; },
  // Verde inglés satinado con filetes lima
  aston: () => { const ve = '#005a49', li = '#c6e000', ne = '#0a1210'; return {
    base: ve, lado: [[ne, [2.2, 0, 2.2, .27, 1.4, .36, .5, .37, -.4, .32, -1.05, .34, -1.6, .47, -2.2, .56, -3, .56, -3, 0]], [li, cinta([2.2, .278, 1.4, .368, .5, .378, -.4, .328, -1.05, .348, -1.6, .478, -2.2, .568], .013)], [li, cinta([-.6, 1.01, -1.1, .985, -2.2, .915], .014)]],
    arriba: [...par([[li, [2.72, .06, 2.72, .072, 1.1, .155, 1.1, .14]], [ne, [-1, .7, -1.2, .3, -3, .2, -3, .7]]])],
    alaD: [FIB, ve, ve], placaD: ne, alaT: [FIB, ve, ve], placaT: ve, borde: li, halo: ne, casco: [li, ve], aca: [.55, .38, .55, .12, .2], pie: li }; },
  // Mitad derecha negra y mitad izquierda blanca, fundidas con una trama de galones
  cadillac: () => { const ne = '#0b0c0e', bl = '#dfe1e3'; return {
    base: ne, lado: q => { const [a, b] = q ? [bl, ne] : [ne, bl]; return [[a, TODO], ...Array.from({ length: 60 }, (_, i) => { const c = i % 10, f = i / 10 | 0, t = c / 9; return [b, cejilla(-.98 - c * .125, .33 + f * .125, .02 + t * .085, .018 + t * .045)]; }), [NEG, [2.2, 0, 2.2, .25, 1.4, .34, .5, .35, -.4, .3, -3, .3, -3, 0]]]; },
    arriba: [[bl, [3, -.95, 3, 0, -3, 0, -3, -.95]], ...par([]), ...Array.from({ length: 32 }, (_, i) => { const c = i % 8, f = i / 8 | 0, t = c / 7, z = .2 + (f >> 1) * .16; return [f % 2 ? bl : ne, cejilla(-.98 - c * .125, f % 2 ? z : -z, .02 + t * .08, .02 + t * .055)]; })],
    alaD: [FIB, z => z > 0 ? ne : bl, z => z > 0 ? bl : ne], placaD: q => q ? bl : ne, alaT: [FIB, z => z > 0 ? ne : bl, z => z > 0 ? ne : bl], placaT: q => q ? bl : ne, halo: NEG, marca: [-.74, .84, .36], casco: ['#c9a45c', bl], aca: [1, .08, .45, .08, .1], pie: '#9aa0a5' }; },
};
/** Escudería propia del modo carrera: misma idea con los tres colores elegidos. */
const propia = ({ c1, c2, c3 }) => ({
  base: c1, lado: [[c2, [2.2, 0, 2.2, .27, 1.4, .37, .5, .38, -.4, .33, -.95, .42, -1.4, .62, -2.2, .72, -3, .74, -3, 0]], [c3, cinta([2.2, .28, 1.4, .38, .5, .39, -.4, .34, -.95, .43, -1.4, .63, -2.2, .73], .02)], [c3, [-1.38, 1.2, -1.62, .7, -1.76, .7, -1.52, 1.2]]],
  arriba: [[c2, [2.1, -.05, 2.1, .05, .8, .1, .8, -.1]], ...par([[c2, [-.75, .7, -1.05, .24, -3, .16, -3, .7]], [c3, [-.72, .7, -1.02, .24, -1.05, .24, -.75, .7]]])],
  alaD: [FIB, c1, c3], placaD: c2, alaT: [FIB, c1, c1], placaT: c2, halo: c2, casco: [c3, c2], aca: [1, .05, .42, .1, .2], pie: c3 });

const memo = {};
/** Decoración completa de un equipo (con los tres colores alcanza si no es uno de los once reales). */
export function librea(e) {
  const k = e.id + e.c1 + e.c2 + e.c3; if (memo[k]) return memo[k]; const L = (EQ[e.id] || propia)(e), l = L.lado, d = L.placaD, t = L.placaT;
  L.costado = [0, 1].map(q => typeof l === 'function' ? l(q) : l); L.plD = [0, 1].map(q => typeof d === 'function' ? d(q) : d); L.plT = [0, 1].map(q => typeof t === 'function' ? t(q) : t); return memo[k] = L;
}
const dentro = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** Color en un punto. q: 0 costado derecho, 1 izquierdo, 2 vista de arriba. */
export function colorEn(L, q, x, v) {
  let r = L.base; for (const [c, p, o] of q === 2 ? L.arriba : L.costado[q]) if (dentro(p, x, v)) { r = c; if (o?.g) { const [b, x0, v0, x1, v1] = o.g, t = ((x - x0) * (x1 - x0) + (v - v0) * (v1 - v0)) / ((x1 - x0) ** 2 + (v1 - v0) ** 2); r = mez(c, b, Math.min(1, Math.max(0, t))); } } return r;
}
