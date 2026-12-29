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
  // Plata sobre la trompa que se corta en negro con filo verde; barrido plata y verde al final del pontón
  mercedes: () => { const pl = '#aab2ba', ne = '#090a0c', ve = '#00c7b4', vo = '#0c4d43'; return {
    base: ne, lado: [[pl, [3, .16, 2.7, .235, 2, .4, 1.2, .56, .7, .64, .7, 1.2, 3, 1.2]], [ve, cinta([3, .15, 2.7, .222, 2, .386, 1.2, .546, .72, .628, .45, .63], .03)],
      [ve, [.3, .6, -.1, .53, -.5, .46, -1.1, .425, -1.6, .43, -1.35, .47, -1.05, .5, -.6, .54, -.2, .61, .05, .66]], [pl, [.1, .66, -.25, .585, -.62, .52, -1.05, .478, -1.25, .47, -1.05, .6, -.75, .665, -.2, .7]], ...Array.from({ length: 5 }, (_, i) => [ne, [-.5 - i * .13, .4 + .02 * i, -.55 - i * .13, .4 + .02 * i, -.42 - i * .13, .72, -.37 - i * .13, .72]]),
      [vo, [-1.05, .56, -1.35, .52, -1.75, .5, -2, .6, -1.55, .66, -1.2, .7]], ...Array.from({ length: 26 }, (_, i) => { const x = -.95 - (i * 7 % 13) * .085, y = .62 + (i * 5 % 11) * .032, r = .016 + (i % 3) * .005; return ['#59636b', [x, y + r, x - r * .28, y + r * .2, x - r, y - r * .6, x, y - r * .22, x + r, y - r * .6, x + r * .28, y + r * .2]]; })],
    arriba: [[pl, [3, -.2, 3, .2, .72, .2, .62, 0, .72, -.2]], ...par([[ve, [2.95, .07, 2.95, .085, .75, .2, .75, .165]], [pl, [.05, .32, -.5, .3, -1.05, .28, -1.1, .4, -.5, .6, .05, .64]], [ne, [-.3, .28, -.36, .28, -.5, .66, -.44, .66]], [ne, [-.52, .28, -.58, .28, -.72, .62, -.66, .62]]])],
    alaD: [FIB, ne, ne], placaD: ne, alaT: [FIB, ne, ne], placaT: ne, halo: ne, casco: ['#b9c4ea', '#8fa0d8'], aca: [1, .04, .3, .35, .35], pie: ve, num: ['#e8edf0'],
    txt: [['Petronas', -.72, .4, .105, .62, '#f2f5f6'], ['Microsoft', -.62, .87, .075, .42], ['Solera', -.78, .74, .045, .26], ['TeamViewer', -.36, .605, .05, .34], ['AMG', .98, .52, .055, .2, '#101214'], ['Signify', .15, .33, .05, .28, '#9aa2a8'], ['IWC', 1.95, .3, .05, .16]], txT: ['Snapdragon', 'CrowdStrike'], txD: 'Microsoft', txA: ['Petronas', ''] }; },
  // Rojo con la cabina y la tapa del motor blancas, cortadas en diagonal con un filete rojo; alerones de carbono
  ferrari: () => { const ro = '#dc0a14', bl = '#f3f2f0'; return {
    base: ro, lado: [[NEG, [3, 0, 3, .155, 2.6, .185, 2.1, .27, 1.6, .33, 1.05, .36, .62, .47, .5, .5, .36, .46, .1, .35, -.25, .27, -.7, .235, -1.3, .24, -1.9, .3, -2.3, .33, -2.3, 0]], [bl, [.52, .64, .1, .645, -.4, .665, -.9, .625, -1.02, .7, -1.42, 1, -1.42, 1.2, -.3, 1.2, -.3, .8, .52, .8]], [ro, cinta([.5, .655, .1, .66, -.4, .68, -.87, .643, -.985, .705, -1.4, 1.02], .012)]],
    arriba: [[bl, [.55, -.13, .5, -.33, -.4, -.33, -.9, -.2, -1, 0, -.9, .2, -.4, .33, .5, .33, .55, .13]]],
    alaD: [FIB, NEG, NEG], placaD: NEG, alaT: [FIB, NEG, NEG], placaT: NEG, halo: NEG, casco: ['#f2e21a', '#f2e21a'], aca: [1, .035, .36, .04, 0], pie: '#f2f2f2', num: ['#ffffff', '#ffffff'],
    txt: [['Shell', -.4, .47, .1, .28, '#ffd21a'], ['Ceva', -.98, .45, .065, .26, '#ffffff'], ['Puma', .12, .56, .05, .2, '#ffffff'], ['HP', -.72, .86, .15, .22, '#1b4fd6'], ['UniCredit', -1.5, .655, .07, .4, '#ffffff'], ['Ferrari', .85, .57, .06, .24, '#ffd21a'], ['UniCredit', 1.95, .37, .055, .3, '#ffffff'], ['Shell', 2.35, .285, .05, .2, '#ffd21a']], txT: ['V-Power', 'Peroni 0.0'], txD: 'UniCredit', txA: ['Shell', ''] }; },
  // Azul brillante con punta amarilla, sol amarillo y cuña roja en la tapa del motor; bajos y alerones de carbono
  redbull: () => { const az = '#1338a8', ro = '#e01230', am = '#ffc400'; return {
    base: az, lado: [[am, [3, 0, 3, .6, 2.5, .6, 2.42, 0]], [am, [-.72, .8, -.75, .885, -.84, .94, -.95, .94, -1.04, .885, -1.07, .8, -1.04, .72, -.95, .665, -.84, .665, -.75, .72]], [ro, [-.55, .74, -.9, .79, -1.35, .83, -2.2, .9, -2.2, .8, -1.6, .72, -1.15, .68, -.8, .7]], [NEG, [3, 0, 3, .15, 2.5, .185, 2, .27, 1.5, .33, .95, .36, .55, .43, .3, .35, -.1, .27, -.7, .235, -1.4, .24, -2.3, .33, -2.3, 0]]],
    arriba: [[am, [3, -.3, 3, .3, 2.52, .3, 2.44, 0, 2.52, -.3]], [ro, [2.3, 0, 1.85, .055, 1.05, .04, 1.05, -.04, 1.85, -.055]]],
    alaD: [FIB, NEG, az], placaD: az, alaT: [FIB, NEG, az], placaT: az, halo: '#0c1b52', casco: [am, '#0a1a55'], aca: [1, .03, .34, .12, .3], pie: ro, num: ['#ffffff', '#ffffff'],
    txt: [['Oracle', -.45, .47, .17, .6, '#ffffff'], ['Red Bull', -1.5, .69, .1, .44, '#ffffff'], ['Mobil 1', .15, .575, .06, .22, '#ffffff'], ['Ford', -.35, .62, .06, .16, '#ffffff'], ['Visa', .98, .56, .075, .2, '#ffffff'], ['TAG Heuer', -.6, .7, .045, .24, '#ffffff'], ['Oracle', 1.95, .37, .06, .28, '#ffffff']], txT: ['Oracle', 'Ford'], txD: 'Oracle', txA: ['Oracle', ''] }; },
  // Papaya cortado en ángulos con negro: banda sobre la tapa del motor, cuña en el pontón y toma de aire verde azulada
  mclaren: () => { const pa = '#ff8a14', ne = '#0d0e11', tu = '#0f6d6c'; return {
    base: pa, lado: [[NEG, [3, 0, 3, .15, 2.6, .17, 2.4, .235, 2, .27, 1.5, .34, .95, .4, .6, .55, .42, .62, .3, .52, .02, .54, -.36, .47, -.66, .42, -.98, .33, -1.2, .235, -1.9, .27, -2.3, .33, -2.3, 0]], [ne, [-.12, .5, -.5, .575, -.78, .66, -.98, .78, -1.12, 1.2, -1.62, 1.2, -1.4, .82, -1.06, .6, -.86, .4, -.5, .36]], [ne, [-1.72, 1.2, -1.86, .84, -2.3, .72, -2.3, 1.2]], [tu, [-.3, 1.2, -.3, .93, -.62, .9, -1.02, .92, -1.12, 1.2]]],
    arriba: [...par([[NEG, [.1, .67, -.2, .56, -.5, .3, -.95, .28, -.75, .5, -.6, .7]], [NEG, [-1.2, .7, -1.35, .3, -3, .2, -3, .7]]]), [ne, [2.9, -.12, 2.9, .12, 2.68, .12, 2.68, -.12]]],
    alaD: [FIB, NEG, pa], placaD: pa, alaT: [FIB, NEG, pa], placaT: pa, borde: NEG, halo: NEG, casco: ['#c8e03a', '#3aa89a'], aca: [1, .05, .38, .05, 0], pie: pa, num: ['#14161a'], aro: 'google',
    txt: [['Mastercard', -.72, .455, .075, .46, '#ffffff'], ['Gemini', -1.12, .77, .105, .36, '#ffffff'], ['Allwyn', -.66, .955, .055, .22, '#ffffff'], ['Cisco', -.5, .72, .06, .2, '#14161a'], ['Dell', -1.62, .67, .08, .22, '#14161a'], ['Richard Mille', .95, .585, .05, .36, '#14161a'], ['McLaren', .15, .3, .05, .26, pa]], txT: ['Dropbox', 'Google'], txD: 'Workday', txA: ['Mastercard', ''] }; },
  // Blanco con azul metalizado en la aleta y los bajos, y filetes rojos
  rb: () => { const bl = '#f2f4f8', az = '#1b3fc4', ro = '#e1142c'; return {
    base: bl, lado: [[az, [-.72, 1.2, -1.15, .74, -1.6, .6, -2.3, .5, -2.3, 1.2]], [ro, cinta([-.7, 1.17, -1.13, .725, -1.6, .585, -2.3, .485], .022)], [az, cinta([.4, .36, -.1, .31, -.7, .27, -1.4, .3, -2, .38], .07)], [NEG, [3, 0, 3, .15, 2.5, .185, 2, .27, 1.5, .33, .95, .36, .55, .42, .3, .34, -.1, .26, -.7, .23, -1.4, .24, -2.3, .33, -2.3, 0]]],
    arriba: [[az, [3, -.045, 3, .045, 1.5, .09, 1.02, 0, 1.5, -.09]], ...par([[az, [-1, .7, -1.25, .22, -3, .16, -3, .7]], [ro, [-.97, .7, -1.22, .22, -1.25, .22, -1, .7]]])],
    alaD: [FIB, NEG, az], placaD: az, alaT: [FIB, NEG, bl], placaT: az, halo: az, casco: [ro, bl], aca: [1, .05, .4, .08, .2], pie: az, num: ['#14257a', '#ffffff'],
    txt: [['Visa', -.55, .46, .18, .42, az], ['Cash App', -1.62, .7, .09, .4, '#ffffff'], ['Racing Bulls', -.62, .84, .065, .36, '#14257a'], ['Mobil 1', .15, .575, .055, .2, '#14257a'], ['Cash App', .98, .56, .06, .28, '#14257a'], ['ThreatLocker', -.4, .67, .045, .28, '#14257a']], txT: ['Visa', 'Cash App'], txD: 'Cash App', txA: ['Visa', ''] }; },
  // Azul profundo; rosa en el lomo de la trompa, el halo, las derivas, los aros y la A quebrada delante de la aleta negra
  alpine: () => { const az = '#122c78', ro = '#f283c4', ne = '#0a0c14'; return {
    base: az, lado: [[ro, [2.62, .262, 2.1, .4, 1.4, .555, .7, .65, .7, 1.2, 2.62, 1.2]], [NEG, [3, 0, 3, .15, 2.5, .18, 2, .26, 1.5, .33, .95, .36, .55, .42, .3, .34, -.1, .26, -.7, .23, -1.4, .24, -2.3, .33, -2.3, 0]], [ne, [-1.22, 1.2, -1.36, .93, -1.62, .7, -2.3, .55, -2.3, 1.2]], [ro, [-1.12, .82, -1.24, .82, -1.4, .44, -1.28, .44]], [ro, [-1.24, .82, -1.36, .78, -1.74, .5, -1.62, .47]], [ro, [-1.3, .6, -1.52, .6, -1.58, .54, -1.32, .54]]],
    arriba: [[ro, [2.6, -.11, 2.6, .11, .75, .2, .62, 0, .75, -.2]], ...par([[ne, [-1.5, 0, -1.6, .12, -3, .12, -3, 0]]])],
    alaD: [FIB, NEG, ro], placaD: ro, alaT: [FIB, NEG, ro], placaT: ro, borde: NEG, halo: ro, casco: ['#f6c3de', '#2b57c8'], aca: [1, .04, .34, .15, .3], pie: '#f2f2f2', num: ['#0e1c48', '#ffffff'], aro: '#ee7fbe',
    txt: [['BWT', -.72, .44, .2, .5, ro], ['MSC', .06, .56, .1, .26, '#ffffff'], ['Eni', -.98, .82, .13, .24, '#ffffff'], ['Mercado Libre', -.8, .655, .042, .3, '#ffffff'], ['Avature', -.42, .655, .042, .22, '#ffffff'], ['Eni', 1.95, .34, .055, .16, '#ffffff'], ['Alpine', -.62, .945, .05, .2, '#ffffff']], txT: ['Eni', 'MSC'], txD: 'BWT', txA: ['BWT', ''] }; },
  // Blanco con toma de aire roja, filetes rojos en la trompa y a lo largo del pontón, y bajos negros
  haas: () => { const bl = '#f1f1f0', ne = '#0e0f11', ro = '#e01020'; return {
    base: bl, lado: [[ro, cinta([2.75, .235, 2.2, .355, 1.7, .47, 1.2, .565, .75, .625], .06)], [ne, cinta([1.75, .4, 1.3, .505, .75, .56], .05)], [ro, [-.3, 1.2, -.3, .9, -.5, .84, -.74, .9, -.8, 1.2]], [ro, cinta([.3, .66, -.3, .64, -.8, .62, -1.4, .585, -2.2, .5], .035)], [ne, [-1.0, .6, -1.45, .565, -2.3, .47, -2.3, .33, -1.95, .33, -1.62, .42, -1.3, .52]], [ne, [-1.28, 1.2, -1.4, .84, -1.62, .66, -2.3, .56, -2.3, 1.2]], [NEG, [3, 0, 3, .15, 2.5, .185, 2, .28, 1.5, .37, .95, .42, .55, .47, .3, .4, -.1, .32, -.6, .265, -1.2, .25, -1.7, .31, -2.3, .34, -2.3, 0]]],
    arriba: [...par([[ro, [2.75, .085, 2.75, .12, 1.4, .165, .75, .22, .75, .175, 1.4, .125]]]), [ne, [1.35, -.05, 1.35, .05, .7, .1, .7, -.1]], [ro, [2.95, -.15, 2.95, .15, 2.78, .15, 2.78, -.15]]],
    alaD: [FIB, NEG, ro], placaD: bl, alaT: [FIB, NEG, ro], placaT: bl, halo: bl, casco: ['#dfe43a', '#2a57c9'], aca: [1, .05, .42, .04, 0], pie: ro, num: ['#0e0f11', '#ffffff'],
    txt: [['Haas', -.66, .445, .19, .56, ne], ['GR', -1.05, .81, .2, .32, ro], ['Toyota Gazoo Racing', -.5, .7, .04, .4, ne], ['TGR', .2, .575, .06, .16, ne], ['Castore', .95, .5, .045, .22, '#ffffff']], txT: ['TGR', 'Haas'], txD: 'TGR', txA: ['Haas', ''] }; },
  // Titanio gris oscuro hasta mitad del pontón, un bloque rojo y carbono detrás; boca de la toma de aire roja
  audi: () => { const ti = '#7e7a75', ca = '#0f1012', ro = '#f5141c'; return {
    base: ti, lado: [[ca, [-.98, 0, -.9, .56, -1.02, .64, -1.18, 1.2, -3, 1.2, -3, 0]], [ro, [-.72, .2, -.62, .56, -1.0, .665, -1.32, .6, -1.02, .2]], [NEG, [3, 0, 3, .14, 2.4, .175, 2, .25, 1.5, .31, .95, .33, .55, .4, .3, .33, -.1, .25, -.7, .225, -1.4, .235, -2.3, .32, -2.3, 0]], [ro, [-.3, .97, -.3, 1.2, -.44, 1.2, -.44, .97]]],
    arriba: [...par([[ro, [-.62, .7, -.66, .24, -1.02, .2, -1.02, .7]], [ca, [-1.0, .7, -1.02, 0, -3, 0, -3, .7]]])],
    alaD: [FIB, NEG, NEG], placaD: NEG, alaT: [FIB, NEG, NEG], placaT: NEG, halo: '#4a4846', casco: ['#e9ecee', '#c8322e'], aca: [.85, .16, .36, .55, .7], pie: ro, num: [ro, '#ffffff'],
    txt: [['Revolut', -.36, .45, .15, .52, '#0c0d0f'], ['Audi', -.82, .84, .105, .3, ro], ['bp', -1.3, .74, .09, .14, '#7ddc2a'], ['Adidas', -.98, .47, .05, .22, '#ffffff'], ['Revolut', 2.15, .36, .06, .26, '#0c0d0f']], txT: ['Revolut', 'Castrol'], txD: 'Visit Qatar', txA: ['Revolut', ''] }; },
  // Azul brillante con negro y blanco, celeste en la aleta y filetes rojo y blanco
  williams: () => { const az = '#0a48d6', bl = '#f3f5f8', ce = '#3fb0f5', ro = '#e2142b', ne = '#0b0d14'; return {
    base: az, lado: [[bl, cinta([2.3, .27, 1.5, .37, .8, .42, .3, .4, -.3, .32, -1, .28, -1.6, .3], .02)], [ro, cinta([2.3, .295, 1.5, .395, .8, .445, .3, .425, -.3, .345, -1, .305, -1.6, .325], .016)], [ce, [-1.12, 1.2, -1.42, .62, -2.3, .7, -2.3, 1.2]], [bl, [-1.08, 1.2, -1.38, .615, -1.42, .62, -1.12, 1.2]], [NEG, [3, 0, 3, .15, 2.5, .185, 2, .27, 1.5, .33, .95, .36, .55, .42, .3, .35, -.1, .27, -.7, .235, -1.4, .24, -2.3, .33, -2.3, 0]]],
    arriba: [...par([[ce, [-1.15, .7, -1.35, .15, -3, .1, -3, .7]]]), [bl, [2.6, -.012, 2.6, .012, .8, .02, .8, -.02]], ...par([[ro, [2.6, .03, 2.6, .045, .8, .07, .8, .05]]])],
    alaD: [FIB, NEG, bl], placaD: bl, alaT: [FIB, NEG, az], placaT: az, halo: ne, casco: [ro, bl], aca: [1, .03, .36, .12, .3], pie: ce, num: ['#ffffff', '#ffffff'],
    txt: [['Atlassian', -.5, .465, .135, .62, '#ffffff'], ['Barclays', -.72, .83, .08, .34, '#ffffff'], ['Duracell', -.42, .665, .05, .26, '#ffffff'], ['Gulf', .15, .575, .07, .18, '#ffffff'], ['Kraken', -1.62, .69, .065, .26, ne], ['Barclays', .95, .56, .065, .3, '#ffffff'], ['BNY', 1.95, .37, .06, .16, '#ffffff']], txT: ['Atlassian', 'Kraken'], txD: 'Barclays', txA: ['Atlassian', 'BNY'] }; },
  // Verde satinado con filo lima a lo largo de la trompa y el pontón; bajos, toma de aire y alerones en carbono
  aston: () => { const ve = '#00665a', li = '#cfe600', ne = '#0a100f'; return {
    base: ve, lado: [[NEG, [3, 0, 3, .15, 2.5, .185, 2, .27, 1.5, .33, .95, .35, .5, .4, .3, .33, -.1, .27, -.35, .3, -.62, .52, -1.15, .5, -1.6, .41, -2.3, .36, -2.3, 0]], [li, cinta([2.45, .222, 2.05, .3, 1.7, .39, 1.35, .425, .85, .395, .55, .42], .018)], [li, cinta([.18, .635, -.1, .6, -.35, .52, -.6, .54], .018)], [ne, [-.3, 1.2, -.3, .93, -.62, .9, -.98, .97, -1.6, .95, -2.3, .92, -2.3, 1.2]], [li, cinta([-.4, .99, -.52, .9, -.55, .8], .016)]],
    arriba: [...par([[NEG, [-.35, .66, -.62, .42, -1.2, .33, -3, .3, -3, .7, -.35, .7]]])],
    alaD: [FIB, NEG, ve], placaD: ve, alaT: [FIB, NEG, NEG], placaT: ve, halo: ve, casco: ['#3f7fe0', '#2f9fd8'], aca: [.75, .2, .46, .15, .25], pie: '#e8ecea', num: [li, '#ffffff'], aro: '#c3c8cb',
    txt: [['Aramco', -.72, .41, .13, .5, '#ffffff'], ['Boss', -.12, .515, .065, .2, '#ffffff'], ['Cohere', -.42, .665, .06, .26, '#ffffff'], ['Maaden', -.98, .8, .075, .34, '#ffffff'], ['Honda', -1.5, .66, .07, .28, '#ffffff'], ['CoreWeave', -.66, .925, .045, .26, '#ffffff'], ['Glenfiddich', -1.9, .87, .04, .3, '#ffffff'], ['Cognizant', .75, .27, .05, .28, '#d8dcdc'], ['Coinpayments', 1.95, .23, .035, .3, '#d8dcdc']], txT: ['Aramco', 'Valvoline'], txD: 'Aramco', txA: ['Valvoline', ''] }; },
  // Mitad derecha negra y mitad izquierda blanca, bajos negros y barras escalonadas hacia la aleta
  cadillac: () => { const ne = '#0b0c0e', bl = '#e6e7e9'; return {
    base: ne, lado: q => { const [a, b] = q ? [bl, ne] : [ne, bl]; return [[a, TODO], ...Array.from({ length: 30 }, (_, i) => { const c = i % 6, f = i / 6 | 0, w = .05 + c * .03, x = -1.05 - c * .15 - f * .03, y = .6 + f * .085; return [b, [x, y, x - w, y, x - w - .02, y + .042, x - .02, y + .042]]; }), [q ? ne : '#1b1d20', [-1.3, 1.2, -1.42, .95, -1.9, .84, -2.3, .82, -2.3, 1.2]], [NEG, [3, 0, 3, .14, 2.5, .18, 2, .26, 1.5, .33, .95, .37, .55, .44, .3, .37, -.1, .3, -.6, .285, -1.2, .27, -2.3, .33, -2.3, 0]]]; },
    arriba: [[bl, [3, -.95, 3, 0, -3, 0, -3, -.95]], ...Array.from({ length: 16 }, (_, i) => { const c = i % 8, s = i < 8 ? 1 : -1, w = .04 + c * .012; return [s > 0 ? bl : ne, [-.95 - c * .13, s * .24, -.95 - c * .13 - w, s * .24, -1 - c * .13 - w, s * .7, -1 - c * .13, s * .7]]; })],
    alaD: [FIB, NEG, z => z > 0 ? ne : bl], placaD: q => q ? bl : ne, alaT: [FIB, NEG, z => z > 0 ? ne : bl], placaT: q => q ? '#c4c7ca' : ne, halo: bl, casco: ['#24304e', bl], aca: [1, .06, .4, .12, .15], pie: '#9aa0a5', aro: '#e8eaec',
    txt: [['TWG AI', -.68, .435, .15, .52], ['Core Scientific', -.4, .675, .042, .32], ['Cadillac', -.72, .87, .07, .34], ['Claro', .2, .575, .055, .2], ['Cadillac', .98, .565, .065, .34], ['Jim Beam', .72, .27, .05, .24, '#d8dcdf'], ['Tenneco', -1.5, .655, .05, .28]], txT: ['IFS', '3M'], txD: 'Tommy Hilfiger', txA: ['Cadillac', ''] }; },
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
