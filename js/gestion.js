// Modo carrera: gestión de una escudería durante varias temporadas. Es solo el modelo; no toca la pantalla.
// Todos los importes están en millones de dólares y son valores de juego: no son cifras reales de los equipos ni sueldos reales.
// Contabilidad por lo devengado, con partida doble: cada movimiento pasa por ingreso(), egreso(), mover() o invertir().
import { EQUIPOS, CIRCUITOS, PUNTOS } from './data.js';

export const FECHAS = 24, TOPE = 215, IMPUESTO = .2, VERSION = 4;
/** Fechas de la temporada en curso: G.nf. Las partidas viejas terminan la suya de 15 y después pasan a 24. */
/** Los valores por carrera están pensados para 15 fechas: así el año cuesta y rinde lo mismo con cualquier calendario. */
const esc = G => 15 / G.nf; export const plazo = (G, n) => Math.round(n / esc(G));
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), r2 = x => Math.round(x * 100) / 100, suma = o => Object.values(o).reduce((s, x) => s + x, 0);
/** Azar propio de la partida: se guarda con ella, así recargar no cambia lo que va a pasar. */
export const az = G => { G.sem = (G.sem * 48271) % 2147483647; return G.sem / 2147483647; };
const elegir = (G, L) => L[az(G) * L.length | 0];

// ---------- Tablas ----------
export const AREAS = {
  aero: { n: 'Aerodinámica', d: 'Agarre en curvas rápidas. Pesa más en Silverstone, Suzuka, Barcelona y Lusail.', inst: 'tunel', jefe: 'aero' },
  chasis: { n: 'Chasis', d: 'Agarre en curvas lentas y cuidado de las gomas. Clave en Mónaco, Singapur y Bakú.', inst: 'simu', jefe: 'tecnico' },
  motor: { n: 'Unidad de potencia', d: 'Aceleración y velocidad en recta. Clave en Monza, Las Vegas y Bakú.', inst: 'banco', jefe: 'tecnico' },
  fiab: { n: 'Fiabilidad', d: 'Menos abandonos por roturas.', inst: 'taller', jefe: 'tecnico' },
};
export const TAMANOS = {
  chico: { n: 'Retoque', puntos: 2.2, fechas: 2, costo: 1.8, falla: .04 },
  mediano: { n: 'Paquete', puntos: 5, fechas: 4, costo: 4.5, falla: .08 },
  grande: { n: 'Rediseño', puntos: 10, fechas: 7, costo: 9.5, falla: .13 },
};
export const INSTALACIONES = {
  tunel: { n: 'Túnel de viento', d: 'Mejora los proyectos de aerodinámica.', k: 1.3 },
  diseno: { n: 'Centro de diseño', d: 'Nivel 3 y nivel 5 suman un proyecto simultáneo. Abarata el desarrollo.', k: 1 },
  simu: { n: 'Simulador', d: 'Mejora los proyectos de chasis y hace crecer a los pilotos jóvenes.', k: .8 },
  banco: { n: 'Banco de motores', d: 'Mejora los proyectos de unidad de potencia.', k: 1.1 },
  taller: { n: 'Taller', d: 'Mejora la fiabilidad y abarata los repuestos.', k: 1 },
  boxes: { n: 'Centro de boxes', d: 'Paradas más rápidas y parejas.', k: .5 },
};
const OBRA = [0, 6, 10, 16, 26, 40], VIDA = 10; // costo de llegar a cada nivel; vida útil, en temporadas
export const JEFES = {
  tecnico: { n: 'Dirección técnica', d: 'Chasis, motor y fiabilidad' }, aero: { n: 'Jefatura de aerodinámica', d: 'Proyectos de aerodinámica' }, pista: { n: 'Ingeniería de pista', d: 'Cuidado de las gomas' },
  mecanicos: { n: 'Jefatura de mecánicos', d: 'Velocidad de las paradas' }, comercial: { n: 'Dirección comercial', d: 'Valor de los patrocinios' },
};
export const DOTACION = { ing: { n: 'Ingeniería', costo: .15, min: 80, max: 450, d: 'Potencia el desarrollo.' }, mec: { n: 'Mecánica y taller', costo: .095, min: 60, max: 250, d: 'Acelera paradas y reparaciones.' } };
export const CUPOS = { titular: { n: 'Titular', c: 1, base: 45 }, principal: { n: 'Principal', c: 2, base: 14 }, tecnico: { n: 'Técnico', c: 3, base: 4.5 } };
export const RUBROS = {
  ing: { premios: 'Premios del campeonato', patrocinio: 'Patrocinios', bonos: 'Bonos por objetivos', comercial: 'Comercial y hospitalidad' },
  egr: { pilotos: 'Pilotos', personal: 'Personal', idi: 'Desarrollo del auto', operacion: 'Logística de carreras', motores: 'Unidades de potencia', repuestos: 'Repuestos y reparaciones', instal: 'Mantenimiento de fábrica', amort: 'Amortizaciones', intereses: 'Intereses', otros: 'Indemnizaciones y multas', impuesto: 'Impuesto a las ganancias' },
};
export const EN_TOPE = ['personal', 'idi', 'operacion', 'repuestos', 'instal']; // rubros que cuentan para el tope presupuestario
const LOGISTICA = { melbourne: 3, shanghai: 2.6, suzuka: 2.6, bahrein: 2.4, yeda: 2.4, miami: 2.5, montreal: 2.5, monaco: 1.7, barcelona: 1.6, spielberg: 1.6, silverstone: 1.5, spa: 1.6, hungaroring: 1.6, zandvoort: 1.6, monza: 1.6, madrid: 1.6, baku: 2.2, singapur: 2.6, austin: 2.6, mexico: 2.6, interlagos: 2.7, vegas: 2.6, lusail: 2.4, yas: 2.4 }, MOTORES = 1.1;
const PESO_AERO = { melbourne: .58, shanghai: .6, suzuka: .7, bahrein: .52, yeda: .52, miami: .55, montreal: .42, monaco: .35, barcelona: .68, spielberg: .55, silverstone: .7, spa: .62, hungaroring: .5, zandvoort: .64, monza: .5, madrid: .5, baku: .42, singapur: .38, austin: .62, mexico: .5, interlagos: .62, vegas: .55, lusail: .68, yas: .55 };
/** Qué pide cada circuito, de 1 a 5: [curvas rápidas, curvas lentas, rectas]. Valores del juego. */
export const PIDE = { melbourne: [3, 3, 3], shanghai: [3, 3, 4], suzuka: [5, 2, 2], bahrein: [2, 4, 4], yeda: [4, 1, 5], miami: [3, 3, 4], montreal: [1, 4, 5], monaco: [1, 5, 1], barcelona: [5, 3, 2], spielberg: [3, 2, 5], silverstone: [5, 2, 3], spa: [4, 1, 5], hungaroring: [3, 5, 1], zandvoort: [4, 4, 1], monza: [1, 2, 5], madrid: [3, 4, 3], baku: [1, 4, 5], singapur: [2, 5, 1], austin: [4, 3, 3], mexico: [2, 4, 4], interlagos: [3, 3, 4], vegas: [1, 3, 5], lusail: [5, 2, 2], yas: [2, 4, 3] };
export const TIPOS = ['curvas rápidas', 'curvas lentas', 'rectas'];
export const pideTxt = c => { const m = PIDE[c], L = TIPOS.filter((_, k) => m[k] >= 4); return L.length ? L.join(' y ') : m[0] === m[1] && m[1] === m[2] ? 'un auto equilibrado' : TIPOS[m.indexOf(Math.max(...m))]; };
const RUBRO = ['aero', 'chasis', 'motor'], partes = c => { const s = PIDE[c][0] + PIDE[c][1] + PIDE[c][2]; return PIDE[c].map(v => v / s); };
const MEDIO = [0, 1, 2].map(k => CIRCUITOS.reduce((s, c) => s + partes(c.id)[k], 0) / CIRCUITOS.length);
const viajes = (G, c) => LOGISTICA[c.id] * esc(G);
export const EXIGENCIA = { baja: { n: 'Accesible', rival: .88, caja: 1.35, pos: 1 }, media: { n: 'Normal', rival: 1, caja: 1, pos: 0 }, alta: { n: 'Exigente', rival: 1.12, caja: .75, pos: -1 } };
// Fuerza económica de cada equipo (0 a 1), en el orden de EQUIPOS. Estimación de juego.
const FUERZA = [.95, 1, .95, .95, .55, .6, .5, .75, .65, .8, .6];
const MARCAS = [['Norvexa', 'software'], ['Altiplano Seguros', 'seguros'], ['Kirunda', 'telefonía'], ['Vulcora', 'energía'], ['Brisalba', 'bebidas'], ['Orbilán', 'satélites'], ['Tecnopampa', 'maquinaria'], ['Quimeral', 'relojes'], ['Lumbrera', 'iluminación'], ['Cargosur', 'logística'], ['Zentrika', 'semiconductores'], ['Marfesa', 'neumáticos industriales'], ['Polarkit', 'indumentaria'], ['Fintura', 'pagos'], ['Aerolinde', 'aerolínea'], ['Nubarrón', 'servidores'], ['Granvía Hoteles', 'hoteles'], ['Oxidiana', 'lubricantes'], ['Temploran', 'herramientas'], ['Sirocal', 'climatización'], ['Bravonte', 'motos'], ['Hexalume', 'pantallas'], ['Pampero Gas', 'gas'], ['Dínamo Vial', 'baterías']];
const NOMBRES = ['Tomás', 'Luca', 'Emil', 'Sofía', 'Kaito', 'Rafael', 'Oskar', 'Maia', 'Julien', 'Felix', 'Ivo', 'Andrés', 'Ingrid', 'Theo', 'Dario', 'Samir', 'Henrik', 'Clara', 'Elias', 'Marek', 'Naomi', 'Bruno', 'Joaquín', 'Aiko'];
const APELLIDOS = ['Ferreyra', 'Lindqvist', 'Moretti', 'Okada', 'Duarte', 'Kowalczyk', 'Brandt', 'Salvatierra', 'Hoang', 'Nakagawa', 'Castellanos', 'Vermeulen', 'Haugen', 'Rinaldi', 'Szabo', 'Quiroga', 'Eriksen', 'Morel', 'Zeller', 'Achterberg', 'Iturralde', 'Benítez', 'Dragan', 'Whitlock', 'Osei', 'Galván', 'Tierney', 'Rousselle'];
const OBJ = {
  puntos: { t: 'sumar puntos', ok: R => R.some(r => r.pts > 0), v: 1 }, ambos: { t: 'terminar con los dos autos', ok: R => R.every(r => !r.abandono), v: .55 }, top6: { t: 'terminar entre los seis primeros', ok: R => R.some(r => r.pos <= 6 && !r.abandono), v: 1.7 },
  podio: { t: 'subir al podio', ok: R => R.some(r => r.pos <= 3 && !r.abandono), v: 2.8 }, victoria: { t: 'ganar', ok: R => R.some(r => r.pos === 1 && !r.abandono), v: 5 },
};
export const objetivoTxt = o => o ? `${OBJ[o].t} (por carrera)` : '';

// ---------- Contabilidad ----------
const periodo = () => ({ ing: Object.fromEntries(Object.keys(RUBROS.ing).map(k => [k, 0])), egr: Object.fromEntries(Object.keys(RUBROS.egr).map(k => [k, 0])), oper: 0, inv: 0, fin: 0 });
const mover = (G, tipo, m) => { m = r2(m); G.per[tipo] = r2(G.per[tipo] + m); G.caja = r2(G.caja + m); };
const ingreso = (G, k, m, aCobrar) => { m = r2(m); G.per.ing[k] = r2(G.per.ing[k] + m); if (aCobrar) G.cxc = r2(G.cxc + m); else mover(G, 'oper', m); return m; };
const egreso = (G, k, m) => { m = r2(m); G.per.egr[k] = r2(G.per.egr[k] + m); mover(G, 'oper', -m); return m; };
export const resultado = p => r2(suma(p.ing) - suma(p.egr));
/** Suma de períodos de una temporada (por defecto la actual, con el período abierto incluido). */
export function acumulado(G, anio = G.anio) {
  const T = periodo(), L = G.libro.filter(p => p.anio === anio); if (anio === G.anio && G.fase !== 'cierre') L.push(G.per);
  for (const p of L) { for (const s of ['ing', 'egr']) for (const k in T[s]) T[s][k] = r2(T[s][k] + p[s][k]); for (const k of ['oper', 'inv', 'fin']) T[k] = r2(T[k] + p[k]); }
  return T;
}
export const neto = b => r2(b.costo - b.amort), deuda = G => r2(G.prestamos.reduce((s, p) => s + p.saldo, 0));
export function balance(G) {
  const A = { caja: Math.max(0, G.caja), cxc: G.cxc, bienes: r2(G.bienes.reduce((s, b) => s + neto(b), 0)), obras: r2(G.obras.reduce((s, o) => s + o.costo, 0)) };
  const P = { descubierto: Math.max(0, -G.caja), prestamos: deuda(G), impuestos: G.imp };
  const act = r2(suma(A)), pas = r2(suma(P)), ej = G.fase === 'cierre' ? resultadoAnio(G) : resultado(acumulado(G)), N = { capital: G.capital, anteriores: r2(G.resAnt), ejercicio: ej };
  return { A, P, N, activo: act, pasivo: pas, patrimonio: r2(suma(N)) };
}
const resultadoAnio = G => resultado(acumulado(G, G.anio));
export const gastoTope = G => { const e = acumulado(G).egr; return r2(EN_TOPE.reduce((s, k) => s + e[k], 0)); };
export const tope = G => G.tope;

// ---------- Personas ----------
export const sueldoDe = r => r2(.8 + Math.max(0, (r - 60) / 38) ** 3 * 45), edad = (G, p) => G.anio - p.nac, sueldoJefe = s => r2(1 + Math.max(0, (s - 45) / 47) ** 2 * 5);
const nivelSim = r => .985 + (r - 60) / 40 * .02;
const nombre = G => { const us = new Set([...Object.values(G.pilotos).map(p => p.n), ...G.usados]); for (let i = 0; i < 400; i++) { const n = `${elegir(G, NOMBRES)} ${elegir(G, APELLIDOS)}`; if (!us.has(n)) { G.usados.push(n); return n; } } return 'Piloto ' + G.cont; };
function juvenil(G, veterano) {
  const n = nombre(G), id = 'p' + G.cont++, ap = n.split(' ')[1].normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(), ab = new Set(Object.values(G.pilotos).map(p => p.a)), nu = new Set(Object.values(G.pilotos).map(p => p.num));
  let a = ap.slice(0, 3); for (let i = 3; ab.has(a) && i < ap.length + 26; i++) a = ap.slice(0, 2) + (ap[i] || String.fromCharCode(65 + i - ap.length)); let num = 2 + (az(G) * 97 | 0); while (nu.has(num) || num === 17) num = num >= 99 ? 2 : num + 1; // el 17 está retirado
  const ed = veterano ? 26 + (az(G) * 8 | 0) : 18 + (az(G) * 5 | 0), niv = r2(veterano ? 68 + az(G) * 9 : 63 + az(G) * 10), pot = r2(veterano ? niv + 1 : lim(niv + 4 + az(G) * 22, niv, 97));
  return G.pilotos[id] = { id, n, a, num, nac: G.anio - ed, nivel: niv, pot, sueldo: 0, hasta: 0, eq: -1 };
}
const libres = G => Object.values(G.pilotos).filter(p => p.eq < 0 && !p.retirado);
const jefe = (G, k, s) => ({ id: G.cont++, rol: k, n: nombre(G), nivel: Math.round(s), sueldo: sueldoJefe(s), hasta: G.anio + 1 + (az(G) * 2 | 0) });
function candidatos(G) { const q = G.equipos[G.mi].prest; G.cands = Object.keys(JEFES).flatMap(k => [0, 1].map(() => { const c = jefe(G, k, lim(48 + az(G) * 38 + q * 10, 45, 95)); c.sueldo = r2(c.sueldo * (.95 + az(G) * .2)); return c; })); }

// ---------- Rendimiento ----------
const rinde = x => lim(.35 + (115 - x) / 90, .25, 1.1); // cuanto más arriba se está, más cuesta cada punto
const comp = (e, w = .6) => e.x.aero * w + e.x.chasis * (1 - w);
export const fuerzaAuto = e => e.x.aero * .4 + e.x.chasis * .27 + e.x.motor * .33;
/** Forma del fin de semana (-0,5 a 0,5): cambia por fecha y por auto, pero no gasta azar de la partida. */
const AJ = { car: 13, afi: .008, tope: .024, fin: .034, pil: .016 }; // carácter del auto, peso y tope del circuito, puesta a punto y forma del piloto
const forma = (G, k, f = G.fecha) => { let h = (G.sf * 13 + G.anio * 733 + f * 97 + k * 31 + 11) * 2654435761 % 4294967296; h ^= h >>> 13; h = Math.imul(h, 1540483477) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296 - .5; };
/** Carácter del auto en la temporada: dónde rinde más y dónde menos. Suma cero, así que no lo hace mejor ni peor en el año. */
export function caracter(G, i) { const v = RUBRO.map((_, k) => forma(G, 900 + i * 7 + k, 99)), m = (v[0] + v[1] + v[2]) / 3, t = Math.max(.01, ...v.map(x => Math.abs(x - m))); return v.map(x => (x - m) / t * AJ.car); }
/** Cuánto le conviene un circuito a un equipo (en agarre). Junta el carácter del auto con lo desarrollado en cada área. */
export function afinidad(G, i, cir) {
  const w = partes(cir), c = caracter(G, i), n = G.equipos.length; let s = 0;
  RUBRO.forEach((a, k) => { s += (w[k] - MEDIO[k]) * (c[k] + (G.equipos[i].x[a] - G.equipos.reduce((t, e) => t + e.x[a], 0) / n) * .5); }); return AJ.tope * Math.tanh(s * AJ.afi / AJ.tope);
}
/** Dónde rinde mejor y peor el auto propio, contando lo desarrollado: índices de TIPOS. */
export function perfil(G) { const c = caracter(G, G.mi), n = G.equipos.length, v = RUBRO.map((a, k) => c[k] + (G.equipos[G.mi].x[a] - G.equipos.reduce((t, e) => t + e.x[a], 0) / n) * .5); return { mejor: v.indexOf(Math.max(...v)), peor: v.indexOf(Math.min(...v)) }; }
/** 1 a favor, 0 neutral, -1 en contra. */
export const conviene = (G, i, cir) => { const a = afinidad(G, i, cir); return a > .0062 ? 1 : a < -.0062 ? -1 : 0; };
/** Puesta a punto del fin de semana: cambia poco, y alguna vez un poco más, para bien o para mal. */
export const finde = (G, i) => (forma(G, i) + forma(G, i + 300)) * AJ.fin * (forma(G, i + 600) > .32 ? 1.3 : 1);
/** Equipos en el formato que usa la simulación. El mejor de cada rubro vale 1 y el resto se mide contra él. */
export function equiposSim(G, cir) {
  const w = PESO_AERO[cir], mc = Math.max(...G.equipos.map(e => comp(e, w))), mm = Math.max(...G.equipos.map(e => e.x.motor));
  return G.equipos.map((e, i) => {
    const d = afinidad(G, i, cir) + finde(G, i), mio = i === G.mi, q = mio ? lim(G.niveles.boxes / 5 * .45 + G.jefes.mecanicos.nivel / 100 * .35 + Math.min(1, G.dot.mec / 200) * .2, 0, 1) : .42 + .42 * e.fuerza;
    return { id: e.id, nombre: e.nombre, color: e.color, c1: e.c1, c2: e.c2, c3: e.c3, carga: 1 - (mc - comp(e, w)) * .0019 + d, motor: 1 - (mm - e.x.motor) * .001 + d * .4, pit: (1 - q) * 1.7 - .4, falla: lim(.26 - .0028 * e.x.fiab, .02, .26),
      cuida: lim(1.12 - (e.x.chasis - 40) * .002 - (mio ? (G.jefes.pista.nivel - 55) * .0025 : e.fuerza * .05), .85, 1.15), pilotos: e.pilotos.map(id => { const p = G.pilotos[id]; return { n: p.n, a: p.a, num: p.num, nivel: nivelSim(p.nivel) + forma(G, 50 + p.num) * AJ.pil, pid: id }; }) };
  });
}
const VIEJO = ['suzuka', 'monaco', 'monza', 'interlagos', 'vegas'].map(id => CIRCUITOS.find(c => c.id === id));
export const circuito = (G, f = G.fecha) => G.nf === 15 ? VIEJO[f % 5] : CIRCUITOS[f % CIRCUITOS.length];
export const tablaE = G => G.equipos.map((e, i) => ({ i, e, pts: G.ptsE[i], v: G.vic[i] || 0 })).sort((a, b) => b.pts - a.pts || b.v - a.v || (G.mejorPos[a.i] || 99) - (G.mejorPos[b.i] || 99) || a.e.posAnt - b.e.posAnt);
export const tablaP = G => G.equipos.flatMap((e, i) => e.pilotos.map(id => ({ p: G.pilotos[id], e, i }))).map(x => ({ ...x, pts: G.ptsP[x.p.id] || 0 })).sort((a, b) => b.pts - a.pts || b.p.nivel - a.p.nivel);
export const miPos = G => tablaE(G).findIndex(x => x.i === G.mi) + 1;
const noticia = (G, t, tipo = '') => { G.noticias.unshift({ anio: G.anio, fecha: G.fecha + 1, t, tipo }); G.noticias.length = Math.min(G.noticias.length, 40); };

// ---------- Guía de la primera temporada ----------
const anotar = (G, id) => { G.guia.h[id] = 1; };
/** desde: fecha (contada desde 0) en la que aparece la tarea. */
export const GUIA = [
  { id: 'patro', desde: 0, tab: 'patro', t: 'Firmá un patrocinador', d: 'Es plata fija en cada carrera. Compará el fijo con el objetivo del bono.' },
  { id: 'proyecto', desde: 0, tab: 'auto', t: 'Iniciá un proyecto para el auto', d: 'Los rivales mejoran en cada fecha: si no desarrollás, te quedás atrás.' },
  { id: 'ppto', desde: 0, tab: 'ppto', t: 'Aprobá el presupuesto', d: 'Es la vara contra la que después se miden los desvíos.' },
  { id: 'correr', desde: 0, tab: '', t: 'Corré la primera fecha', d: 'Podés manejar uno de tus autos, dirigir desde el muro o ir directo al resultado.' },
  { id: 'cuentas', desde: 1, tab: 'resultados', t: 'Mirá cómo cerró la fecha', d: 'En Finanzas se ve qué entró, qué salió y cuánto queda para el tope.' },
  { id: 'copia', desde: 1, tab: 'copia', t: 'Guardá una copia de la partida', d: 'La partida vive en este navegador: con la copia no la perdés.' },
  { id: 'dotacion', desde: 2, tab: 'fabrica', t: 'Revisá la fábrica', d: 'Más ingenieros terminan antes y mejor los proyectos. Una obra rinde varios años.' },
  { id: 'proximo', desde: 12, tab: 'auto', t: 'Empezá a trabajar en el auto del año próximo', d: 'Lo que termine antes del cierre ya está puesto cuando arranca la temporada.' },
];
/** Tareas para mostrar ahora, o null si la guía está cerrada o terminada. */
export function guia(G) {
  if (G.guia.cerrada) return null; if (G.pptoOk) anotar(G, 'ppto'); const h = G.guia.h, tarde = G.anio > 2026;
  const L = GUIA.filter(x => (tarde || G.fecha >= x.desde) && (x.id !== 'patro' || h.patro || G.ofertas.some(o => lugarPatro(G, o) > 0))).map(x => ({ ...x, ok: !!h[x.id] })); // sin una oferta para firmar, esa tarea no se pide
  return L.every(x => x.ok) && (tarde || G.fecha >= GUIA.at(-1).desde) ? null : L;
}
export const marcarGuia = anotar;

// ---------- Manejar un auto ----------
const manejo0 = () => ({ nivel: 35, n: 0, dif: 0 });
/** Ritmo de los demás autos cuando maneja el usuario: 0,77 (nivel 0), 0,95 (nivel 50, dificultad normal) y 1,01 (nivel 100). */
export const ritmoRival = G => { const n = G.manejo.nivel; return n < 50 ? .77 + .0036 * n : .95 + .0012 * (n - 50); };
/** Ajusta el nivel después de una carrera manejada. esp: puesto que le corresponde al auto; motivo: rotura ajena al manejo. Las tres primeras carreras corrigen más. */
export function ajustarNivel(G, pos, esp, { abandono = false, motivo = '' } = {}) {
  const M = G.manejo, d = abandono ? (motivo ? 0 : -4) : lim((esp - pos) * (M.n < 3 ? 2.7 : 1.8) + (pos === 1 ? 3 : 0), M.n < 3 ? -16 : -10, M.n < 3 ? 16 : 10), n = Math.round(lim(M.nivel + d, 0, 100)); M.dif = n - M.nivel; M.nivel = n; M.n++; return M.dif;
}

// ---------- Desarrollo ----------
export const cupoProyectos = G => 2 + (G.niveles.diseno >= 3) + (G.niveles.diseno >= 5);
/** Aporte de la dotación de ingeniería, con rendimiento decreciente (raíz cuadrada). 1 = 240 personas. */
const aporteIng = n => Math.sqrt(n / 240);
export const calidadIng = n => 1 + .55 * (aporteIng(n) - 1), velocidadIng = n => 1 / (1 - .6 * (aporteIng(n) - 1));
export function eficiencia(G, area) { const A = AREAS[area]; return lim((.55 + .075 * G.niveles[A.inst] + .005 * (G.jefes[A.jefe].nivel - 50)) * calidadIng(G.dot.ing), .3, 1.6) * (1 - G.castigo); }
export function estimar(G, area, tam) {
  const T = TAMANOS[tam], x = G.equipos[G.mi].x[area], g = T.puntos * (area === 'fiab' ? 1.7 : 1) * eficiencia(G, area) * rinde(x), trabajo = plazo(G, T.fechas);
  return { min: r2(g * .65), max: r2(g * 1.35), medio: g, costo: r2(T.costo * (1.06 - .03 * G.niveles.diseno)), trabajo, fechas: Math.ceil(trabajo / velocidadIng(G.dot.ing) - .001), riesgo: T.falla };
}
/** Carreras que faltan para terminar un proyecto con la dotación actual. */
export const faltan = (G, p) => Math.max(1, Math.ceil((p.fechas - p.hecho) / velocidadIng(G.dot.ing) - .001));
/** Cuándo termina algo que lleva n carreras más: { anio, fecha, pasa } (pasa: después del cierre de esta temporada). */
export const cuandoTermina = (G, n) => { const f = G.fecha + n; return f <= G.nf ? { anio: G.anio, fecha: f, pasa: false } : { anio: G.anio + 1, fecha: f - G.nf, pasa: true }; };
export function iniciarProyecto(G, area, tam, prox = false) {
  if (G.proyectos.length >= cupoProyectos(G)) return { ok: false, msg: 'No quedan lugares: esperá a que termine un proyecto o ampliá el centro de diseño.' };
  if (tam === 'grande' && recorta(G)) return { ok: false, msg: 'Con esta confianza, el directorio solo aprueba retoques y paquetes.' };
  const e = estimar(G, area, tam), c = cuandoTermina(G, e.fechas), para = G.anio + (prox ? 1 : 0); G.proyectos.push({ id: G.cont++, area, tam, para, costo: e.costo, fechas: e.trabajo, hecho: 0, medio: e.medio, gastado: 0 }); anotar(G, 'proyecto'); if (prox) anotar(G, 'proximo');
  return { ok: true, msg: `${TAMANOS[tam].n} de ${AREAS[area].n.toLowerCase()} en marcha.${c.pasa ? ` No llega al cierre de ${G.anio}: la mejora entra al auto de ${c.anio} en la fecha ${c.fecha}.` : ''}` };
}
export function cancelarProyecto(G, id) { G.proyectos = G.proyectos.filter(p => p.id !== id); return { ok: true, msg: 'Proyecto cancelado. Lo ya gastado no se recupera.' }; }

// ---------- Fábrica ----------
export const costoObra = (G, k) => r2(OBRA[G.niveles[k] + 1] * INSTALACIONES[k].k), fechasObra = (G, k) => plazo(G, 2 + G.niveles[k]);
export function construir(G, k) {
  if (G.niveles[k] >= 5) return { ok: false, msg: 'Ya está en el nivel máximo.' }; if (G.obras.some(o => o.k === k)) return { ok: false, msg: 'Esa obra ya está en curso.' };
  if (frenaObras(G)) return { ok: false, msg: `El directorio no aprueba obras con la confianza por debajo de ${CONF.obras}.` };
  const c = costoObra(G, k); if (G.caja < c) return { ok: false, msg: 'No alcanza la caja para esta obra.' };
  mover(G, 'inv', -c); G.obras.push({ k, costo: c, fechas: fechasObra(G, k), hecho: 0 }); return { ok: true, msg: `Obra iniciada: ${INSTALACIONES[k].n}.` };
}
export function dotacion(G, k, d) {
  const D = DOTACION[k], n = lim(G.dot[k] + d, D.min, D.max), q = n - G.dot[k]; if (!q) return { ok: false, msg: 'Llegaste al límite de dotación.' };
  const c = q > 0 ? q * D.costo * .1 : -q * D.costo * .3; egreso(G, q > 0 ? 'personal' : 'otros', c); G.dot[k] = n;
  return { ok: true, msg: q > 0 ? `Se incorporan ${q} personas (selección: US$ ${plata(c)} M).` : `Salen ${-q} personas (indemnizaciones: US$ ${plata(c)} M).` };
}
export const salidaJefe = (G, k) => r2(G.jefes[k].sueldo * ((G.nf - G.fecha) / G.nf + Math.max(0, G.jefes[k].hasta - G.anio)) * .5);
export function contratarJefe(G, id) { const c = G.cands.find(x => x.id === id); if (!c) return { ok: false, msg: 'Esa persona ya no está disponible.' }; const s = salidaJefe(G, c.rol); egreso(G, 'otros', s); G.jefes[c.rol] = c; G.cands = G.cands.filter(x => x.id !== id); return { ok: true, msg: `${c.n} se suma al equipo.` }; }
export function renovarJefe(G, k) { const j = G.jefes[k]; j.sueldo = r2(Math.max(j.sueldo * 1.06, sueldoJefe(j.nivel))); j.hasta = Math.max(j.hasta, G.anio) + 2; return { ok: true, msg: `${j.n} renueva hasta ${j.hasta}.` }; }

// ---------- Pilotos ----------
export const abreMercado = G => Math.round(G.nf / 3), abiertoMercado = G => G.fecha >= abreMercado(G);
export const pide = (G, p) => r2(Math.max(.8, sueldoDe(p.nivel + Math.max(0, p.pot - p.nivel) * .25) * lim(1.3 - G.equipos[G.mi].prest * .4, .9, 1.3)));
export function probAcepta(G, p, factor) { const mio = p.eq === G.mi; return lim(.5 + (G.equipos[G.mi].prest - (p.nivel - 64) / 36 + .3) * 1.15 + (factor - 1) * 2.2 + (mio ? .2 : 0) + (p.eq < 0 ? .35 : 0), 0, .97); }
export const interes = q => q > .75 ? 'Alto' : q > .45 ? 'Medio' : q > .15 ? 'Bajo' : 'Nulo';
const plata = x => x.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Antes de la primera carrera de un equipo recién creado, elegir pilotos no tiene costo. */
export const eligeLibre = G => G.mi === 11 && !G.carreras.length && !G.hist.length;
export const salidaPiloto = (G, p) => eligeLibre(G) ? 0 : r2(p.sueldo * ((G.nf - G.fecha) / G.nf + .3 * Math.max(0, p.hasta - G.anio)));
/** Oferta a un piloto. lugar: 0 o 1. ya: reemplazo inmediato (solo libres); si no, contrato desde la próxima temporada. */
export function ofrecerPiloto(G, id, factor, anios, lugar, ya) {
  const p = G.pilotos[id], mi = G.equipos[G.mi], clave = `${G.anio}-${G.fecha}`; if (p.trato === clave) return { ok: false, msg: `${p.n} ya respondió. Podés volver a intentar después de la próxima carrera.` };
  if (p.firmo) return { ok: false, msg: `${p.n} ya firmó para la próxima temporada.` };
  p.trato = clave; if (az(G) > probAcepta(G, p, factor)) return { ok: false, msg: `${p.n} rechaza la oferta.` };
  const s = r2(pide(G, p) * factor), act = G.pilotos[mi.pilotos[lugar]];
  if (p.eq === G.mi) { p.sueldoProx = s; p.hasta = G.anio + anios; p.firmo = true; G.futuros = G.futuros.map(f => f === id ? null : f); return { ok: true, msg: `${p.n} renueva hasta ${p.hasta}.` }; }
  if (ya) { egreso(G, 'otros', salidaPiloto(G, act)); soltar(act); mi.pilotos[lugar] = id; Object.assign(p, { eq: G.mi, sueldo: s, hasta: G.anio + anios - 1 }); if (G.futuros[lugar] === act.id) G.futuros[lugar] = null; noticia(G, `${p.n} reemplaza a ${act.n}.`); return { ok: true, msg: `${p.n} corre para el equipo desde la próxima carrera.` }; }
  const ant = G.futuros[lugar]; if (ant) Object.assign(G.pilotos[ant], { firmo: false }); G.futuros[lugar] = id; p.firmo = true; p.sueldoProx = s; p.hastaProx = G.anio + anios; noticia(G, `${p.n} firma para ${G.anio + 1}.`); return { ok: true, msg: `${p.n} firmó: llega en ${G.anio + 1} por el lugar de ${act.n}.` };
}
const soltar = p => Object.assign(p, { eq: -1, sueldo: 0, hasta: 0, firmo: false, sueldoProx: 0 });
export const mercado = G => Object.values(G.pilotos).filter(p => !p.retirado && !p.firmo && p.eq !== G.mi && (p.eq < 0 || p.hasta <= G.anio)).sort((a, b) => b.nivel - a.nivel);

// ---------- Patrocinadores ----------
const activos = (G, t) => G.patro.filter(s => s.tipo === t && s.desde <= G.anio);
function oferta(G, tipo, desde, base) {
  const e = G.equipos[G.mi], usadas = new Set([...G.patro, ...G.ofertas].map(s => s.marca)), M = base ? [base.marca, base.rubro] : elegir(G, MARCAS.filter(m => !usadas.has(m[0]))), pos = miPos(G) || e.posAnt, c = CUPOS[tipo];
  const nivel = pos <= 2 ? ['podio', 'victoria', 'top6'] : pos <= 4 ? ['podio', 'top6', 'puntos'] : pos <= 8 ? ['puntos', 'top6', 'ambos'] : ['puntos', 'ambos', 'ambos'], obj = tipo === 'tecnico' && az(G) < .4 ? 'ambos' : elegir(G, nivel);
  const fijo = r2(c.base * (.55 + .75 * e.prest) * (.8 + .4 * az(G)) * (1 + (G.jefes.comercial.nivel - 60) * .004) * (base ? 1.03 : 1)), bono = r2(c.base * .011 * esc(G) * OBJ[obj].v * (.7 + .6 * az(G)));
  return { id: G.cont++, marca: M[0], rubro: M[1], tipo, fijo, bono, obj, anios: 1 + (az(G) * 3 | 0), desde, vence: G.fecha + plazo(G, 3), renueva: !!base, si: 0, tot: 0 };
}
function ofertas(G) {
  G.ofertas = G.ofertas.filter(o => o.vence > G.fecha && o.desde >= G.anio);
  for (const t in CUPOS) {
    const libre = CUPOS[t].c - activos(G, t).length, pend = d => G.ofertas.filter(o => o.tipo === t && o.desde === d).length;
    if (libre > 0 && pend(G.anio) < libre + 1 && az(G) < .75) G.ofertas.push(oferta(G, t, G.anio));
    if (G.fecha >= plazo(G, 9)) {
      const vencen = activos(G, t).filter(s => s.hasta <= G.anio), fut = G.patro.filter(s => s.tipo === t && s.desde > G.anio).length; if (libre + vencen.length - fut <= 0) continue;
      const s = vencen.find(s => !s.hablo); if (s) { s.hablo = true; if (az(G) < .35 + .6 * (s.tot ? s.si / s.tot : .5)) { G.ofertas.push(oferta(G, t, G.anio + 1, s)); continue; } noticia(G, `${s.marca} no va a renovar cuando termine el contrato.`, 'malo'); }
      if (pend(G.anio + 1) < 2 && az(G) < .5) G.ofertas.push(oferta(G, t, G.anio + 1));
    }
  }
}
/** Patrocinadores vigentes, del más importante al menor: van pintados en el auto. */
export const marcasAuto = G => ['titular', 'principal', 'tecnico'].flatMap(t => activos(G, t).map(s => s.marca));
export const lugarPatro = (G, o) => o.desde <= G.anio ? CUPOS[o.tipo].c - activos(G, o.tipo).length : CUPOS[o.tipo].c - G.patro.filter(s => s.tipo === o.tipo && (s.desde > G.anio || s.hasta > G.anio)).length;
export function aceptarPatro(G, id) { const o = G.ofertas.find(x => x.id === id); if (!o) return { ok: false, msg: 'La oferta ya no está.' }; if (lugarPatro(G, o) <= 0) return { ok: false, msg: 'No hay lugar para ese tipo de patrocinador.' }; o.hasta = o.desde + o.anios - 1; G.patro.push(o); anotar(G, 'patro'); G.ofertas = G.ofertas.filter(x => x !== o); noticia(G, `${o.marca} firma como patrocinador ${CUPOS[o.tipo].n.toLowerCase()} hasta ${o.hasta}.`); return { ok: true, msg: `Contrato firmado con ${o.marca}.` }; }
/** Qué puede pasar al negociar: { mejora, igual, retira }. La oferta se cae solo algunas veces. */
export function riesgoNegociar(G) { const n = G.jefes.comercial.nivel, m = lim(.34 + .006 * (n - 45) + .16 * G.equipos[G.mi].prest, .25, .8), r = (1 - m) * lim(.24 - .003 * (n - 45), .08, .24); return { mejora: m, igual: 1 - m - r, retira: r }; }
export function negociarPatro(G, id) {
  const o = G.ofertas.find(x => x.id === id); if (!o || o.nego) return { ok: false, msg: 'No aceptan volver a negociar.' }; o.nego = true; const q = riesgoNegociar(G), z = az(G);
  if (z < q.mejora) { o.fijo = r2(o.fijo * 1.15); o.bono = r2(o.bono * 1.1); return { ok: true, msg: `${o.marca} mejora la oferta.` }; }
  if (z < 1 - q.retira) return { ok: false, msg: `${o.marca} no mejora la oferta, pero la mantiene.` };
  G.ofertas = G.ofertas.filter(x => x !== o); return { ok: false, msg: `${o.marca} retira la oferta.` };
}

// ---------- Préstamos ----------
export const ingresoAnual = G => r2(premioDe(G.equipos[G.mi].posAnt) + activos(G, 'titular').concat(activos(G, 'principal'), activos(G, 'tecnico')).reduce((s, p) => s + p.fijo, 0) + comercialAnual(G));
export const limiteDeuda = G => Math.max(0, r2(ingresoAnual(G) * .5 - deuda(G))), tasa = (G, m) => r2(7 + 12 * (deuda(G) + m) / Math.max(1, ingresoAnual(G)) + (G.caja < 0 ? 3 : 0));
export function tomarPrestamo(G, m, cuotas) { if (m > limiteDeuda(G)) return { ok: false, msg: 'El banco no presta más que la mitad de tus ingresos anuales, contando la deuda que ya tenés.' }; const t = tasa(G, m); mover(G, 'fin', m); G.prestamos.push({ id: G.cont++, capital: m, saldo: m, tasa: t, cuotas, restan: cuotas }); return { ok: true, msg: `Ingresan US$ ${m} M al ${t.toLocaleString('es-AR')} % anual.` }; }
export function cancelarPrestamo(G, id) { const p = G.prestamos.find(x => x.id === id); if (!p || G.caja < p.saldo) return { ok: false, msg: 'No alcanza la caja para cancelarlo.' }; mover(G, 'fin', -p.saldo); G.prestamos = G.prestamos.filter(x => x !== p); return { ok: true, msg: 'Préstamo cancelado.' }; }
/** Cuota que viene de un préstamo: capital fijo (sistema alemán) más interés sobre el saldo. */
export const cuota = (G, p) => { const c = p.restan <= 1 ? p.saldo : r2(p.capital / p.cuotas), i = r2(p.saldo * p.tasa / 100 / G.nf); return { capital: c, interes: i, total: r2(c + i) }; };

// ---------- Presupuesto y proyección ----------
export const premioDe = pos => 146 - 6 * (pos - 1), comercialAnual = G => 10 + 25 * G.equipos[G.mi].prest;
const porFecha = G => ({ pilotos: G.equipos[G.mi].pilotos.reduce((s, id) => s + G.pilotos[id].sueldo, 0) / G.nf, personal: (G.dot.ing * DOTACION.ing.costo + G.dot.mec * DOTACION.mec.costo + Object.values(G.jefes).reduce((s, j) => s + j.sueldo, 0)) / G.nf, instal: suma(G.niveles) * .06 * esc(G) });
/** Cómo cierra el año si no se decide nada nuevo: lo ya registrado más lo comprometido para las fechas que faltan. */
export function proyeccion(G) {
  const T = acumulado(G), n = G.fase === 'cierre' ? 0 : G.nf - G.fecha, F = porFecha(G), pas = G.fecha, m = r2; if (!n) return T;
  T.ing.premios = m(T.ing.premios + premioDe(G.equipos[G.mi].posAnt) / G.nf * n); T.ing.patrocinio = m(T.ing.patrocinio + G.patro.filter(s => s.desde <= G.anio).reduce((s, p) => s + p.fijo, 0) / G.nf * n); T.ing.comercial = m(T.ing.comercial + comercialAnual(G) / G.nf * n);
  T.ing.bonos = m(T.ing.bonos + (pas ? T.ing.bonos / pas : G.patro.filter(s => s.desde <= G.anio).reduce((s, p) => s + p.bono, 0) * .4) * n);
  for (const k of ['pilotos', 'personal', 'instal']) T.egr[k] = m(T.egr[k] + F[k] * n); T.egr.motores = m(T.egr.motores + MOTORES * esc(G) * n); T.egr.repuestos = m(T.egr.repuestos + (pas ? T.egr.repuestos / pas : .75 * esc(G)) * n);
  for (let f = G.fecha; f < G.nf; f++) T.egr.operacion = m(T.egr.operacion + viajes(G, circuito(G, f))); for (const p of G.proyectos) T.egr.idi = m(T.egr.idi + (p.costo - p.gastado) * Math.min(1, n * velocidadIng(G.dot.ing) / (p.fechas - p.hecho)));
  for (const b of G.bienes) T.egr.amort = m(T.egr.amort + Math.min(neto(b), b.costo / b.vida * n)); for (const p of G.prestamos) { let s = p.saldo, c = p.capital / p.cuotas; for (let i = 0; i < n && s > 0; i++) { T.egr.intereses += s * p.tasa / 100 / G.nf; s -= c; } } T.egr.intereses = m(T.egr.intereses);
  const antes = resultado(T); T.egr.impuesto = Math.max(0, m(antes * IMPUESTO)); return T;
}
export function sugerirPresupuesto(G) {
  const T = proyeccion(G), B = { ing: { ...T.ing }, egr: { ...T.egr } }, lugar = G.tope * .97 - EN_TOPE.reduce((s, k) => s + (k === 'idi' ? 0 : B.egr[k]), 0), otros = suma(B.egr) - B.egr.idi - B.egr.amort - B.egr.impuesto;
  B.egr.idi = r2(lim(Math.min(lugar, suma(B.ing) - otros + G.caja * .15), 10, 60)); B.egr.impuesto = Math.max(0, r2((suma(B.ing) - suma(B.egr) + B.egr.impuesto) * IMPUESTO)); for (const s of ['ing', 'egr']) for (const k in B[s]) B[s][k] = Math.round(B[s][k] * 10) / 10; return B;
}
/** Presupuesto contra real. Desvío positivo = más de lo previsto. */
export function control(G) {
  const T = acumulado(G), Y = proyeccion(G), n = G.fase === 'cierre' ? G.nf : G.fecha, f = lado => Object.entries(RUBROS[lado]).map(([k, t]) => { const a = G.ppto[lado][k], af = k === 'impuesto' ? (n >= G.nf ? a : 0) : k === 'operacion' ? a * logisticaHasta(G, n) : a * n / G.nf; return { k, t, anual: a, afecha: r2(af), real: T[lado][k], desvio: r2(T[lado][k] - af), proy: Y[lado][k] }; });
  return { ing: f('ing'), egr: f('egr') };
}
const logisticaHasta = (G, n) => { let a = 0, b = 0; for (let f = 0; f < G.nf; f++) { const c = viajes(G, circuito(G, f)); b += c; if (f < n) a += c; } return a / b; };

// ---------- Directorio ----------
/** Desde qué confianza aporta plata al empezar el año, y por debajo de cuál frena obras, recorta proyectos y despide al cierre. */
export const CONF = { aporta: 75, obras: 45, recorte: 35, despido: 25 }, MEDIA = 55;
/** Lo que suma confianza rinde cada vez menos cerca de 100; lo que resta vale entero. */
const confiar = (G, d) => { G.dir.conf = lim(r2(G.dir.conf + (d > 0 ? d * Math.min(1, (100 - G.dir.conf) / 50) : d)), 0, 100); };
export const frenaObras = G => G.dir.conf < CONF.obras, recorta = G => G.dir.conf < CONF.recorte;
/** Puesto que pide el directorio: dos tercios el último resultado y un tercio la fuerza del auto, sin aflojar más de un puesto (dos si cambia el reglamento). */
export function puestoPedido(ant, auto, cambio = false) { return ant ? lim(Math.round(ant * .65 + auto * .35), ant - 2, ant + (cambio ? 2 : 1)) : auto; }
function objetivos(G) {
  const E = EXIGENCIA[G.exig], fz = G.equipos.map((e, i) => ({ i, f: fuerzaAuto(e) + e.pilotos.reduce((s, id) => s + G.pilotos[id].nivel, 0) * .12 + e.fuerza * 8 })).sort((a, b) => b.f - a.f), auto = fz.findIndex(x => x.i === G.mi) + 1, n = G.equipos.length, ant = G.hist.at(-1)?.pos || 0;
  const pos = lim(puestoPedido(ant, auto, G.regla > G.anio + 3) + E.pos, 1, G.anio < 2028 ? n : n - 1); // las dos primeras temporadas al último solo se le pide no quebrar
  G.dir = { conf: G.dir?.conf ?? 60, pos, caja: Math.max(5, Math.round(G.caja * .4)), ant, auto, meta: null };
}
/** Revisión de mitad de año: si el equipo está por debajo de lo pedido, fija una meta de puntos para las seis fechas siguientes. */
function revisar(G, pos) {
  const D = G.dir, f = G.fecha + 1, mios = G.ptsE[G.mi];
  if (D.meta) {
    const van = mios - D.meta.desde; if (van < D.meta.pts && f < D.meta.hasta) return null; const ok = van >= D.meta.pts; confiar(G, ok ? 8 : -6);
    const t = ok ? `Cumpliste la meta del directorio: ${van} puntos de los ${D.meta.pts} que pedía.` : `No llegaste a la meta del directorio: ${van} puntos de los ${D.meta.pts} que pedía.`; D.meta = null; noticia(G, t, ok ? 'bueno' : 'malo'); return t;
  }
  if (f !== Math.round(G.nf / 2) || D.pos >= G.equipos.length) return null;
  if (pos <= D.pos) { confiar(G, 3); const t = `Revisión de mitad de año: el directorio está conforme con el ${pos}.º puesto.`; noticia(G, t, 'bueno'); return t; }
  const pts = Math.max(1, Math.ceil(Math.max(tablaE(G)[D.pos - 1].pts / f * 6 * .8, mios / f * 6 * 1.15))); D.meta = { pts, desde: mios, hasta: f + 6 }; confiar(G, -4);
  const t = `Revisión de mitad de año: vas ${pos}.º y se esperaba el ${D.pos}.º. El directorio pide ${pts} ${pts === 1 ? 'punto' : 'puntos'} en las próximas 6 fechas.`; noticia(G, t, 'malo'); return t;
}
export const textosObjetivo = G => [G.dir.pos >= G.equipos.length ? 'Completar la temporada: este año no se exige un puesto' : `Terminar ${G.dir.pos}.º o mejor en constructores`, `Cerrar el año con US$ ${G.dir.caja} M o más en caja`, 'No superar el tope presupuestario'];

// ---------- Partida nueva ----------
/** op: { eq: índice de EQUIPOS o null, propia: {nombre, c1, c2, c3}, exigencia, vueltas, semilla } */
export function crear(op) {
  const sem = op.semilla || (Math.random() * 2e9 | 0) + 7, G = { v: VERSION, nf: FECHAS, sem, sf: sem % 99991, anio: 2026, fecha: 0, fase: 'temporada', exig: op.exigencia || 'media', vueltas: op.vueltas || 10, cont: 1, usados: [], pilotos: {}, equipos: [], noticias: [], libro: [], per: periodo(), caja: 0, cxc: 0, imp: 0, resAnt: 0, tope: TOPE, castigo: 0,
    proyectos: [], obras: [], bienes: [], prestamos: [], patro: [], ofertas: [], futuros: [null, null], prox: { aero: 0, chasis: 0, motor: 0, fiab: 0 }, ptsE: [], ptsP: {}, vic: {}, mejorPos: {}, hist: [], carreras: [], rojo: 0, regla: 2030, fin: null, manejo: manejo0(), guia: { h: {}, cerrada: false } };
  for (let i = 0; i < 6; i++) az(G); const E = EXIGENCIA[G.exig];
  EQUIPOS.forEach((e, i) => {
    const c = 90 - (1 - e.carga) / .0019, d = (az(G) - .5) * 9, f = FUERZA[i]; G.equipos.push({ id: e.id, nombre: e.nombre, color: e.color, c1: e.c1, c2: e.c2, c3: e.c3, fuerza: f, posAnt: i + 1, prest: r2(f * .5 + (11 - i) / 11 * .5), x: { aero: r2(c + d * .4), chasis: r2(c - d * .6), motor: r2(90 - (1 - e.motor) / .001), fiab: r2(48 + 30 * f + az(G) * 8) }, pilotos: e.pilotos.map(p => 'r' + p.num) });
    for (const p of e.pilotos) { const niv = r2(60 + (p.nivel - .985) / .02 * 40), ed = 2026 - p.nac; G.pilotos['r' + p.num] = { id: 'r' + p.num, n: p.n, a: p.a, num: p.num, nac: p.nac, nivel: niv, pot: r2(Math.min(99, niv + Math.max(0, 27 - ed) * (.5 + az(G) * .8))), sueldo: sueldoDe(niv), hasta: 2026 + (az(G) * 3 | 0), eq: i }; }
  });
  for (let i = 0; i < 9; i++) juvenil(G, i % 3 === 0);
  const propia = op.eq == null; G.mi = propia ? 11 : op.eq;
  if (propia) {
    const q = op.propia, L = libres(G).sort((a, b) => b.nivel - a.nivel).slice(0, 2); G.equipos.push({ id: `mia-${q.c1}${q.c2}${q.c3}-${q.nombre}`, nombre: q.nombre, color: q.color || q.c1, c1: q.c1, c2: q.c2, c3: q.c3, fuerza: .4, posAnt: 12, prest: .1, x: { aero: 27, chasis: 27, motor: 52, fiab: 52 }, pilotos: L.map(p => p.id) });
    for (const p of L) Object.assign(p, { eq: 11, sueldo: Math.max(.8, sueldoDe(p.nivel)), hasta: 2027 }); for (let i = 0; i < 2; i++) juvenil(G);
  }
  const mi = G.equipos[G.mi], f = mi.fuerza; G.ptsE = G.equipos.map(() => 0);
  G.niveles = Object.fromEntries(Object.keys(INSTALACIONES).map((k, i) => [k, propia ? (k === 'tunel' || k === 'banco' ? 1 : 2) : lim(Math.round(1.1 + f * 2.7 + (az(G) - .5) * 1.4), 1, 4)]));
  G.dot = propia ? { ing: 180, mec: 110 } : { ing: Math.round((150 + 250 * f) / 10) * 10, mec: Math.round((105 + 105 * f) / 10) * 10 };
  G.jefes = Object.fromEntries(Object.keys(JEFES).map(k => [k, jefe(G, k, lim(46 + 34 * f + az(G) * 12, 45, 92))]));
  for (const k in G.niveles) { let c = 0; for (let n = 1; n <= G.niveles[k]; n++) c += OBRA[n] * INSTALACIONES[k].k; c = r2(c); G.bienes.push({ k, n: `${INSTALACIONES[k].n} (existente)`, costo: c, amort: r2(c / 2), vida: VIDA * G.nf, alta: 'Apertura' }); }
  G.caja = r2((propia ? 110 : 26 + 30 * f) * E.caja); G.capital = r2(G.caja + G.bienes.reduce((s, b) => s + neto(b), 0));
  if (!propia) for (const [t, n] of [['titular', 1], ['principal', 2], ['tecnico', 2]]) for (let i = 0; i < n; i++) { const o = oferta(G, t, 2026); o.hasta = 2026 + (az(G) * 2.6 | 0); G.patro.push(o); }
  candidatos(G); ofertas(G); if (propia) for (const [t, n] of [['titular', 2], ['principal', 3], ['tecnico', 3]]) while (G.ofertas.filter(o => o.tipo === t).length < n) G.ofertas.push(oferta(G, t, 2026));
  objetivos(G); G.ppto = sugerirPresupuesto(G); noticia(G, `Asumís la conducción de ${mi.nombre}. Revisá los objetivos del directorio y aprobá el presupuesto.`); return G;
}

// ---------- Cierre de cada fecha ----------
/** res: autos en orden de llegada, [{ pid, ei, abandono, motivo, dano }]. */
export function cerrarFecha(G, res) {
  const cir = circuito(G), mi = G.equipos[G.mi], ult = G.fecha === G.nf - 1, avisos = [];
  // Se cobran los bonos de la carrera anterior y se paga el impuesto del año pasado
  if (G.cxc) { mover(G, 'oper', G.cxc); G.cxc = 0; } if (G.imp && G.fecha === 0) { mover(G, 'oper', -G.imp); G.imp = 0; }
  anotar(G, 'correr');
  // Resultado deportivo
  const R = res.map((r, i) => ({ ...r, pos: i + 1, pts: r.abandono ? 0 : PUNTOS[i] || 0 })); for (const r of R) { G.ptsE[r.ei] += r.pts; G.ptsP[r.pid] = (G.ptsP[r.pid] || 0) + r.pts; if (r.pos === 1) G.vic[r.ei] = (G.vic[r.ei] || 0) + 1; if (!r.abandono) G.mejorPos[r.ei] = Math.min(G.mejorPos[r.ei] || 99, r.pos); }
  const M = R.filter(r => r.ei === G.mi), pos = miPos(G); G.carreras.push({ cir: cir.id, gana: G.pilotos[R[0].pid].n, eq: R[0].ei, mios: M.map(r => ({ n: G.pilotos[r.pid].a, pos: r.pos, ab: !!r.abandono, pts: r.pts })), puesto: pos });
  // Ingresos
  ingreso(G, 'premios', premioDe(mi.posAnt) / G.nf); ingreso(G, 'comercial', comercialAnual(G) / G.nf * (.9 + .2 * az(G)));
  const act = G.patro.filter(s => s.desde <= G.anio); let bonos = 0; ingreso(G, 'patrocinio', act.reduce((s, p) => s + p.fijo, 0) / G.nf);
  for (const s of act) { s.tot++; if (OBJ[s.obj].ok(M)) { s.si++; bonos += ingreso(G, 'bonos', s.bono, true); } } if (bonos) avisos.push(`Bonos por objetivos: US$ ${plata(bonos)} M, a cobrar en la próxima fecha.`);
  // Egresos corrientes
  const F = porFecha(G); egreso(G, 'pilotos', F.pilotos); egreso(G, 'personal', F.personal); egreso(G, 'instal', F.instal); egreso(G, 'operacion', viajes(G, cir)); egreso(G, 'motores', MOTORES * esc(G));
  egreso(G, 'repuestos', M.reduce((s, r) => s + .22 + (r.dano || 0) * 1.4 + (r.abandono ? .8 : 0), 0) * (1.12 - .06 * G.niveles.taller) * (1.1 - .1 * Math.min(1, G.dot.mec / 200)) * esc(G));
  // Desarrollo
  for (const p of G.proyectos) {
    const v = Math.min(velocidadIng(G.dot.ing), p.fechas - p.hecho); p.hecho = p.fechas - p.hecho - v < .005 ? p.fechas : Math.round((p.hecho + v) * 1e4) / 1e4; const c = p.hecho >= p.fechas ? r2(p.costo - p.gastado) : r2(p.costo * v / p.fechas); p.gastado = r2(p.gastado + egreso(G, 'idi', c));
    if (p.hecho >= p.fechas) { const mal = az(G) < TAMANOS[p.tam].falla, g = r2(p.medio * (mal ? .12 : .65 + .7 * az(G))); const sig = p.para > G.anio; if (sig) G.prox[p.area] = r2(G.prox[p.area] + g); else mi.x[p.area] = r2(Math.min(118, mi.x[p.area] + g)); const t = `${TAMANOS[p.tam].n} de ${AREAS[p.area].n.toLowerCase()}: ${mal ? 'no funcionó como se esperaba' : 'listo'}, +${g.toLocaleString('es-AR', { maximumFractionDigits: 1 })} puntos${sig ? ` para el auto de ${G.anio + 1}` : ''}.`; avisos.push(t); noticia(G, t, mal ? 'malo' : 'bueno'); }
  }
  G.proyectos = G.proyectos.filter(p => p.hecho < p.fechas);
  // Amortización lineal de lo que ya está en uso; después entran en servicio las obras terminadas
  for (const b of G.bienes) { const c = Math.min(neto(b), r2(b.costo / b.vida)); b.amort = r2(b.amort + c); G.per.egr.amort = r2(G.per.egr.amort + c); } G.bienes = G.bienes.filter(b => neto(b) > 0);
  for (const o of G.obras) if (++o.hecho >= o.fechas) { G.niveles[o.k]++; G.bienes.push({ k: o.k, n: `${INSTALACIONES[o.k].n}, nivel ${G.niveles[o.k]}`, costo: o.costo, amort: 0, vida: VIDA * G.nf, alta: `${G.anio}, fecha ${G.fecha + 1}` }); const t = `Obra terminada: ${INSTALACIONES[o.k].n}, nivel ${G.niveles[o.k]}.`; avisos.push(t); noticia(G, t, 'bueno'); } G.obras = G.obras.filter(o => o.hecho < o.fechas);
  // Financiación
  for (const p of G.prestamos) { const c = cuota(G, p); egreso(G, 'intereses', c.interes); mover(G, 'fin', -c.capital); p.saldo = r2(p.saldo - c.capital); p.restan--; } G.prestamos = G.prestamos.filter(p => p.restan > 0 && p.saldo > 0);
  if (G.caja < 0) { egreso(G, 'intereses', -G.caja * .012 * esc(G)); G.rojo++; avisos.push(`La caja quedó en descubierto. Tenés ${Math.max(0, 3 - G.rojo)} ${3 - G.rojo === 1 ? 'fecha' : 'fechas'} para volver a positivo.`); noticia(G, 'La caja quedó en descubierto.', 'malo'); } else G.rojo = 0;
  // Rivales y pilotos
  const E = EXIGENCIA[G.exig]; for (const e of G.equipos) if (e !== mi) { for (const a of ['aero', 'chasis', 'motor']) e.x[a] = r2(Math.min(118, e.x[a] + (.4 + .27 * e.fuerza) * esc(G) * E.rival * rinde(e.x[a]) * (.6 + .8 * az(G)))); e.x.fiab = r2(Math.min(92, e.x.fiab + .35 * esc(G) * az(G))); }
  for (const p of Object.values(G.pilotos)) if (p.eq >= 0) { const ed = edad(G, p); if (p.nivel < p.pot) p.nivel = r2(p.nivel + (p.pot - p.nivel) * (.011 + (p.eq === G.mi ? .0025 * G.niveles.simu : .006)) * esc(G)); else if (ed > 35) p.nivel = r2(p.nivel - .03 * esc(G) * (ed - 35)); }
  if (G.fecha >= plazo(G, 7)) for (const p of Object.values(G.pilotos)) if (p.eq >= 0 && p.eq !== G.mi && !p.firmo && p.hasta <= G.anio && az(G) < .13 * esc(G)) { p.hasta = G.anio + 1 + (az(G) * 3 | 0); if (p.nivel > 82) noticia(G, `${p.n} renueva con ${G.equipos[p.eq].nombre}.`); }
  // Directorio
  if (G.fecha >= plazo(G, 2)) { const d = G.dir.pos - pos; confiar(G, lim(d * .5, -2, 1.6) * esc(G)); } if (G.caja < 0) confiar(G, -6); if (M.some(r => r.pos === 1 && !r.abandono)) confiar(G, 2 * esc(G));
  const rev = revisar(G, pos); if (rev) avisos.push(rev);
  const cierre = ult ? cierreAnual(G, pos) : null;
  G.libro.push({ anio: G.anio, fecha: G.fecha + 1, cir: cir.id, ...G.per, caja: G.caja }); const per = G.per; G.per = periodo(); if (G.libro.length > 144) G.libro = G.libro.filter(p => p.anio > G.anio - 5);
  if (G.rojo >= 3) G.fin = 'quiebra'; else if (G.dir.conf <= 0 && G.fecha >= plazo(G, 5)) G.fin = 'despido';
  if (ult) { G.fase = 'cierre'; G.cierre = cierre; if (cierre.conf < CONF.despido && !G.fin) G.fin = 'despido'; } else { G.fecha++; ofertas(G); if (G.fecha % plazo(G, 5) === 0) candidatos(G); }
  return { avisos, per, pos, R };
}
function cierreAnual(G, pos) {
  const gt = gastoTope(G), ex = r2(gt - G.tope), mi = G.equipos[G.mi], c = { anio: G.anio, pos, obj: [], pts: G.ptsE[G.mi], ex };
  if (ex > 0) { const grave = ex > G.tope * .05; egreso(G, 'otros', ex * (grave ? 1 : .5)); G.castigoProx = grave ? .2 : .1; noticia(G, `Superaste el tope por US$ ${plata(ex)} M: multa y ${grave ? 20 : 10} % menos de desarrollo el año próximo.`, 'malo'); }
  const res = resultado(acumulado(G)); if (res > 0) { G.imp = r2(res * IMPUESTO); G.per.egr.impuesto = r2(G.per.egr.impuesto + G.imp); }
  const okP = pos <= G.dir.pos, okC = G.caja >= G.dir.caja, t = textosObjetivo(G); c.obj = [{ t: t[0], ok: okP }, { t: t[1], ok: okC }, { t: t[2], ok: ex <= 0 }];
  confiar(G, (okP ? 6 + Math.min(12, (G.dir.pos - pos) * 4) : 0) + (okC ? 3 : 0) + (ex <= 0 ? 1 : 0)); confiar(G, (okP ? 0 : -Math.min(24, 7 + (pos - G.dir.pos) * 4)) - (okC ? 0 : 7) - (ex <= 0 ? 0 : 10)); c.conf = G.dir.conf; const gan = resultado(acumulado(G)); if (G.caja > 90 && gan > 0) { c.div = r2(Math.min(gan, (G.caja - 90) * .5)); mover(G, 'fin', -c.div); G.resAnt = r2(G.resAnt - c.div); noticia(G, `El directorio retira US$ ${plata(c.div)} M como dividendos.`); } c.aporte = c.conf >= CONF.aporta && G.caja <= 90 ? r2(6 + (c.conf - CONF.aporta) * .3) : 0; c.res = resultado(acumulado(G)); c.caja = G.caja;
  const P = tablaP(G); c.campeon = P[0].p.n; c.campeonE = tablaE(G)[0].e.nombre; G.hist.push({ anio: c.anio, pos, pts: c.pts, vic: G.vic[G.mi] || 0, res: c.res, caja: c.caja, campeon: c.campeon, campeonE: c.campeonE }); return c;
}

// ---------- Cambio de temporada ----------
/** Una partida de 15 fechas pasa a 24: lo pactado por año no cambia; lo pactado por carrera se reparte entre más carreras. */
function alargar(G) {
  const k = FECHAS / G.nf; G.nf = FECHAS; for (const b of G.bienes) b.vida = r2(b.vida * k);
  for (const p of G.proyectos) { p.fechas = Math.round(p.fechas * k); p.hecho = Math.min(p.fechas - 1, r2(p.hecho * k)); } for (const o of G.obras) { o.fechas = Math.round(o.fechas * k); o.hecho = Math.min(o.fechas - 1, Math.round(o.hecho * k)); }
  for (const p of G.prestamos) { p.cuotas = Math.round(p.cuotas * k); p.restan = Math.max(1, Math.ceil(p.saldo / (p.capital / p.cuotas) - .01)); } for (const s of G.patro) s.bono = r2(s.bono / k);
  noticia(G, 'El calendario pasa de 15 a 24 fechas. Sueldos, premios y patrocinios anuales no cambian; los bonos por carrera se reparten entre las 24.');
}
/** Pone al día una partida guardada con una versión anterior. Devuelve null si no se puede usar. */
export function migrar(G) {
  if (!G || typeof G !== 'object' || ![1, 2, 3, 4].includes(G.v)) return null;
  if (G.v === 1) { G.v = 2; G.nf = 15; for (const p of G.proyectos) { p.para = G.anio + (p.prox ? 1 : 0); delete p.prox; } G.manejo = manejo0(); G.guia = { h: {}, cerrada: true }; }
  if (G.v === 2) { G.v = 3; G.sf = G.sem % 99991; }
  if (G.v === 3) { // el puesto pedido se rehace solo si el año todavía no empezó: cambiarlo con la temporada en marcha no sería justo
    G.v = 4; if (!G.fin && G.fase === 'temporada') { const viejo = G.dir.pos, caja = G.dir.caja; if (!G.fecha && G.hist.length) { objetivos(G); G.dir.caja = caja; } noticia(G, `El directorio cambia su forma de evaluar${G.dir.pos !== viejo ? `: ahora pide terminar ${G.dir.pos}.º o mejor` : ''}. La confianza cuesta más y tiene consecuencias.`); }
  }
  return G;
}
export function nuevaTemporada(G) {
  const T = tablaE(G), n = G.equipos.length, mi = G.equipos[G.mi]; G.resAnt = r2(G.resAnt + resultadoAnio(G)); if (G.nf !== FECHAS) alargar(G); G.anio++; G.fecha = 0; G.fase = 'temporada'; const ap = G.cierre?.aporte || 0; G.cierre = null; G.castigo = G.castigoProx || 0; G.castigoProx = 0; G.carreras = [];
  T.forEach((x, k) => { x.e.posAnt = k + 1; x.e.prest = r2(lim(x.e.prest * .6 + .4 * (n - 1 - k) / (n - 1), .05, 1)); });
  // Auto nuevo: se conserva parte de la ventaja; con reglamento nuevo, mucho menos
  const cambio = G.anio >= G.regla, keep = cambio ? .35 : .72, med = {}; for (const a of ['aero', 'chasis', 'motor']) med[a] = G.equipos.reduce((s, e) => s + e.x[a], 0) / n;
  for (const e of G.equipos) { for (const a of ['aero', 'chasis', 'motor']) e.x[a] = r2(lim(60 + (e.x[a] - med[a]) * keep + (e === mi ? G.prox[a] - 1.5 : (az(G) - .5) * (cambio ? 22 : 9) + (e.fuerza - .7) * 6), 15, 95)); e.x.fiab = r2(lim(e.x.fiab * .8 + 12 + (e === mi ? G.prox.fiab : az(G) * 6) - (cambio ? 12 : 0), 20, 90)); if (e !== mi) e.fuerza = r2(lim(e.fuerza + (az(G) - .5) * .06, .35, 1)); }
  G.prox = { aero: 0, chasis: 0, motor: 0, fiab: 0 }; if (cambio) { noticia(G, 'Entra en vigencia el reglamento técnico nuevo: el orden de los equipos puede cambiar mucho.'); G.regla = G.anio + 4 + (az(G) * 2 | 0); } G.ptsE = G.equipos.map(() => 0); G.ptsP = {}; G.vic = {}; G.mejorPos = {};
  if (G.regla === G.anio + 1) noticia(G, `En ${G.regla} cambia el reglamento técnico. Conviene invertir en el auto del año próximo.`);
  mercadoAnual(G);
  // Contratos de personal y patrocinios
  for (const k in JEFES) if (G.jefes[k].hasta < G.anio) { const j = G.jefes[k]; G.jefes[k] = jefe(G, k, 45 + az(G) * 6); noticia(G, `Venció el contrato de ${j.n}. ${G.jefes[k].n} asume en ${JEFES[k].n.toLowerCase()}.`, 'malo'); }
  for (const s of G.patro) if (s.desde <= G.anio && s.hasta < G.anio) noticia(G, `Terminó el contrato con ${s.marca}.`); G.patro = G.patro.filter(s => s.hasta >= G.anio); G.ofertas = []; candidatos(G); ofertas(G); ofertas(G); G.tope = r2(G.tope * 1.015); objetivos(G); G.dir.conf = r2(G.dir.conf + (MEDIA - G.dir.conf) * .35);
  if (ap) { mover(G, 'fin', ap); G.capital = r2(G.capital + ap); noticia(G, `El directorio respalda tu gestión y aporta US$ ${plata(ap)} M de capital.`, 'bueno'); }
  G.ppto = sugerirPresupuesto(G); G.pptoOk = false;
  return G;
}
function mercadoAnual(G) {
  const mi = G.equipos[G.mi], P = Object.values(G.pilotos), fut = new Set(G.futuros.filter(Boolean));
  for (const p of P) { if (p.eq < 0 && !p.retirado) { p.nivel = r2(p.nivel + (p.pot > p.nivel ? (p.pot - p.nivel) * .08 : -.4)); } if (!fut.has(p.id) && p.eq !== G.mi) { const ed = edad(G, p); if (p.eq >= 0 && (ed >= 41 && az(G) < .45 || ed >= 45) || p.eq < 0 && (ed > 33 || az(G) < .06)) { if (p.eq >= 0) noticia(G, `${p.n} se retira de la categoría.`); p.retirado = true; } } }
  // Mi equipo
  const mios = [0, 1].map(j => { const act = G.pilotos[mi.pilotos[j]], f = G.futuros[j]; if (f) { const p = G.pilotos[f]; if (act.id !== f) { if (act.hasta >= G.anio) egreso(G, 'otros', act.sueldo * .3 * (act.hasta - G.anio + 1)); soltar(act); } if (p.eq >= 0) p.eq = -1; Object.assign(p, { eq: G.mi, sueldo: p.sueldoProx, hasta: p.hastaProx }); return f; } if (act.hasta >= G.anio) { if (act.sueldoProx) act.sueldo = act.sueldoProx; return act.id; } soltar(act); noticia(G, `${act.n} deja el equipo: terminó su contrato.`, 'malo'); return null; });
  for (const p of P) { p.firmo = false; p.sueldoProx = 0; p.trato = ''; } G.futuros = [null, null]; mi.pilotos = mios;
  // Rivales: por prestigio, se quedan con quien tiene contrato y buscan lo mejor disponible
  const O = G.equipos.map((e, i) => i).filter(i => i !== G.mi).sort((a, b) => G.equipos[b].prest - G.equipos[a].prest), previos = {}; while (libres(G).length < 8) juvenil(G);
  for (const i of O) { const e = G.equipos[i]; e.pilotos = e.pilotos.map(id => { const p = G.pilotos[id]; if (p && p.eq === i && !p.retirado && p.hasta >= G.anio) return id; if (p && p.eq === i) { previos[id] = i; soltar(p); } return null; }); }
  const poner = (e, i, j) => { const L = libres(G); if (!L.length) L.push(juvenil(G)); const v = p => p.nivel + (p.pot - p.nivel) * .35 + (previos[p.id] === i ? 5 : 0) + az(G) * 3, q = L.map(p => [v(p), p]).sort((a, b) => b[0] - a[0])[0][1]; e.pilotos[j] = q.id; Object.assign(q, { eq: i, sueldo: sueldoDe(q.nivel), hasta: G.anio + (az(G) * 3 | 0) }); if (previos[q.id] !== i) noticia(G, `${e.nombre} suma a ${q.n}.`); };
  for (const i of O) for (const j of [0, 1]) if (!G.equipos[i].pilotos[j]) poner(G.equipos[i], i, j);
  for (const j of [0, 1]) if (!mi.pilotos[j]) { const q = libres(G).sort((a, b) => b.nivel - a.nivel)[0] || juvenil(G); mi.pilotos[j] = q.id; Object.assign(q, { eq: G.mi, sueldo: sueldoDe(q.nivel), hasta: G.anio }); noticia(G, `Sin acuerdo con otro piloto, ${q.n} ocupa el lugar por una temporada.`); }
  while (libres(G).length < 8) juvenil(G); for (const id in G.pilotos) if (G.pilotos[id].retirado) delete G.pilotos[id];
}
