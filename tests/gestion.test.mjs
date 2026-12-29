// Prueba del modo carrera: contabilidad, desarrollo, mercado y varias temporadas con resultados rápidos.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as g from '../js/gestion.js';
const cerca = (a, b, t) => assert(Math.abs(a - b) < .02, `${t}: ${a} contra ${b}`);
function verificar(G) {
  const b = g.balance(G); cerca(b.activo, b.pasivo + b.patrimonio, 'activo = pasivo + patrimonio');
  let c = null; for (const p of G.libro) { if (c != null) cerca(p.caja, c + p.oper + p.inv + p.fin, 'flujo de caja'); c = p.caja; } if (c != null) cerca(G.caja, c + G.per.oper + G.per.inv + G.per.fin, 'caja abierta');
  const ids = G.equipos.flatMap(e => e.pilotos); assert(ids.every(i => G.pilotos[i]) && new Set(ids).size === G.equipos.length * 2, 'dos pilotos distintos por equipo'); G.equipos.forEach((e, i) => e.pilotos.forEach(p => assert.equal(G.pilotos[p].eq, i)));
  const ps = Object.values(G.pilotos); assert(new Set(ps.map(p => p.num)).size === ps.length && new Set(ps.map(p => p.a)).size === ps.length, 'números y siglas únicos');
  assert(G.proyectos.every(p => p.hecho < p.fechas && p.gastado <= p.costo + .01 && p.para >= 2026) && G.obras.every(o => o.hecho < o.fechas), 'proyectos y obras en curso');
  assert(G.proyectos.length <= g.cupoProyectos(G)); for (const t in g.CUPOS) assert(G.patro.filter(s => s.tipo === t && s.desde <= G.anio).length <= g.CUPOS[t].c, 'cupo de patrocinadores');
  assert(JSON.stringify(JSON.parse(JSON.stringify(G))) === JSON.stringify(G), 'se guarda sin perder nada');
}
export function carreraRapida(G) {
  const E = g.equiposSim(G, g.circuito(G).id), L = E.flatMap((e, ei) => e.pilotos.map(p => ({ pid: p.pid, ei, abandono: g.az(G) < e.falla, dano: g.az(G) < .3 ? g.az(G) * .4 : 0, f: e.carga * .55 + e.motor * .3 + p.nivel * .7 + (g.az(G) - .5) * .02 })));
  return L.sort((a, b) => a.abandono - b.abandono || b.f - a.f);
}
function politica(G, tipo) {
  if (tipo === 'nada') return; const P = g.proyeccion(G), margen = G.caja - 12;
  for (const o of [...G.ofertas].sort((a, b) => b.fijo - a.fijo)) if (g.lugarPatro(G, o) > 0) g.aceptarPatro(G, o.id);
  while (G.proyectos.length < g.cupoProyectos(G) && margen > 0 && g.gastoTope(G) + (P.egr.personal + P.egr.operacion) * 0 < 1e3 && P.egr.personal + P.egr.idi + P.egr.operacion + P.egr.repuestos + P.egr.instal + 6 < G.tope) { const mi = G.equipos[G.mi], L = ['aero', 'chasis', 'motor'].filter(a => !G.proyectos.some(p => p.area === a)).sort((x, y) => mi.x[x] - mi.x[y]), a = mi.x.fiab < 50 && !G.proyectos.some(p => p.area === 'fiab') ? 'fiab' : L[0] || 'fiab'; g.iniciarProyecto(G, a, 'mediano', G.fecha > 14); if (G.proyectos.length > 1 && tipo !== 'todo') break; }
  if (tipo === 'todo' && G.caja > 45) for (const k of ['tunel', 'diseno', 'simu', 'banco']) if (G.caja - g.costoObra(G, k) > 30) { g.construir(G, k); break; }
  for (const k in G.jefes) if (G.jefes[k].hasta <= G.anio) g.renovarJefe(G, k);
  if (g.abiertoMercado(G)) for (const j of [0, 1]) { const p = G.pilotos[G.equipos[G.mi].pilotos[j]]; if (p.hasta <= G.anio && !p.firmo && !G.futuros[j]) { if (!g.ofrecerPiloto(G, p.id, 1.05, 2, j, false).ok) { const q = g.mercado(G).filter(x => g.probAcepta(G, x, 1) > .3)[0]; if (q) g.ofrecerPiloto(G, q.id, 1.1, 2, j, false); } } }
  if (G.caja < 5 && g.limiteDeuda(G) > 15) g.tomarPrestamo(G, 15, 48);
}
const ver = process.argv.includes('-v'); let quiebras = 0, partidas = 0;
for (const [eq, tipo, exig] of [[5, 'nada', 'media'], [5, 'medio', 'media'], [5, 'todo', 'media'], [1, 'medio', 'media'], [10, 'medio', 'media'], [10, 'todo', 'alta'], [null, 'medio', 'media'], [null, 'todo', 'baja'], [null, 'nada', 'media']]) for (let sem = 1; sem <= 3; sem++) {
  const G = g.crear({ eq, propia: { nombre: 'Prueba', c1: '#123456', c2: '#ffffff', c3: '#ff0000' }, exigencia: exig, semilla: sem * 991 }), lin = []; partidas++; verificar(G); const p0 = g.proyeccion(G);
  for (let t = 0; t < 8 && !G.fin; t++) { for (let f = 0; f < G.nf && !G.fin; f++) { politica(G, tipo); verificar(G); g.cerrarFecha(G, carreraRapida(G)); verificar(G); } if (G.fase === 'cierre') { const h = { ...G.hist.at(-1) }; { const m = k => G.equipos.reduce((s, e) => s + e.x[k], 0) / G.equipos.length, mi = G.equipos[G.mi]; h.dif = ['aero', 'chasis', 'motor'].reduce((s, k) => s + mi.x[k] - m(k), 0) / 3; } lin.push(`${h.pos}.º(${h.dif.toFixed(0)}) caja ${h.caja.toFixed(0)} res ${h.res.toFixed(0)} conf ${G.dir.conf.toFixed(0)}`); if (G.fin) break; g.nuevaTemporada(G); verificar(G); } }
  if (G.fin === 'quiebra') quiebras++; if (ver) console.log(eq, tipo, exig, 'obj', G.dir.pos, `| 2026 ing ${Object.values(p0.ing).reduce((a, b) => a + b).toFixed(0)} egr ${Object.values(p0.egr).reduce((a, b) => a + b).toFixed(0)} |`, lin.join(' | '), G.fin || '');
}
// Decisiones al azar: después de cada una, las cuentas y el mercado tienen que seguir cerrando.
let acciones = 0, hechas = 0;
for (let sem = 1; sem <= 12; sem++) {
  const G = g.crear({ eq: sem % 3 ? sem - 1 : null, propia: { nombre: 'Azar', c1: '#111111', c2: '#ffffff', c3: '#ff0000' }, exigencia: 'baja', semilla: sem * 77 }); let s = sem * 9301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, de = L => L[r() * L.length | 0];
  for (let t = 0; t < 3 && !G.fin; t++) { for (let f = 0; f < G.nf && !G.fin; f++) {
    for (let k = 0; k < 5; k++) {
      const m = g.mercado(G), op = [() => g.iniciarProyecto(G, de(Object.keys(g.AREAS)), de(Object.keys(g.TAMANOS)), r() < .4), () => G.proyectos.length && g.cancelarProyecto(G, de(G.proyectos).id), () => g.construir(G, de(Object.keys(g.INSTALACIONES))), () => g.dotacion(G, de(['ing', 'mec']), r() < .5 ? 10 : -10), () => G.cands.length && g.contratarJefe(G, de(G.cands).id), () => g.renovarJefe(G, de(Object.keys(g.JEFES))),
        () => { const p = de(m); return p && (p.eq < 0 || g.abiertoMercado(G)) && g.ofrecerPiloto(G, p.id, 1.3, 1 + (r() * 3 | 0), r() * 2 | 0, p.eq < 0 && r() < .6); }, () => g.ofrecerPiloto(G, de(G.equipos[G.mi].pilotos), 1.15, 2, 0, false), () => G.ofertas.length && g.aceptarPatro(G, de(G.ofertas).id), () => G.ofertas.length && g.negociarPatro(G, de(G.ofertas).id), () => g.tomarPrestamo(G, de([10, 25, 50]), 48), () => G.prestamos.length && g.cancelarPrestamo(G, de(G.prestamos).id)];
      const q = de(op)(); acciones++; if (q && q.ok) hechas++; verificar(G);
    }
    g.cerrarFecha(G, carreraRapida(G)); verificar(G);
  } if (G.fin) break; g.nuevaTemporada(G); verificar(G); }
}
assert(hechas > acciones * .2, 'las decisiones al azar casi nunca se aplican');
console.log(`Decisiones al azar OK: ${hechas} aplicadas de ${acciones}`);
console.log(`Gestión OK: ${partidas} partidas de hasta 8 temporadas, ${quiebras} quiebras`);

// Partida guardada con la versión anterior (15 fechas): termina su temporada como estaba y después sigue con 24.
{
  const G = g.migrar(JSON.parse(readFileSync(new URL('./partida-v1.json', import.meta.url)))), id = G.proyectos.find(p => p.para === G.anio + 1).id, am = G.bienes.reduce((s, b) => s + b.costo / b.vida, 0) * 15, pt = G.patro.map(s => [s.id, s.fijo, s.bono]); assert.equal(G.nf, 15); verificar(G); assert.equal(g.guia(G), null);
  while (G.fase !== 'cierre') { g.cerrarFecha(G, carreraRapida(G)); verificar(G); } assert.equal(G.libro.filter(p => p.anio === G.anio).length, 15); const an = G.anio; g.nuevaTemporada(G); verificar(G); assert.equal(G.nf, 24);
  const b = G.bienes.filter(x => x.alta === 'Apertura').reduce((s, b) => s + b.costo / b.vida, 0) * 24; assert(b <= am + .01 && b > 0, 'la amortización anual no cambia'); for (const [i, f, bo] of pt) { const q = G.patro.find(s => s.id === i); if (q) { assert.equal(q.fijo, f); cerca(q.bono, bo * 15 / 24, 'bono por carrera'); } }
  assert(!G.proyectos.some(p => p.id === id && p.para !== an + 1)); for (let t = 0; t < 2 && !G.fin; t++) { while (G.fase !== 'cierre' && !G.fin) { g.cerrarFecha(G, carreraRapida(G)); verificar(G); } if (!G.fin) g.nuevaTemporada(G); }
  assert.equal(g.migrar({ v: 99 }), null); console.log('Partida de 15 fechas OK');
}
// Proyecto para el año próximo que no termina antes del cierre: mejora el auto del año al que estaba destinado.
{
  const G = g.crear({ eq: 5, semilla: 3 }); while (G.fecha < 21) g.cerrarFecha(G, carreraRapida(G)); const q = g.iniciarProyecto(G, 'aero', 'grande', true); assert(/No llega al cierre/.test(q.msg), q.msg); while (G.fase !== 'cierre') g.cerrarFecha(G, carreraRapida(G)); g.nuevaTemporada(G); const p = G.proyectos[0]; assert.equal(p.para, G.anio);
  let x; while (G.proyectos.length) { x = G.equipos[G.mi].x.aero; g.cerrarFecha(G, carreraRapida(G)); } assert(G.equipos[G.mi].x.aero > x, 'la mejora entra al auto en curso'); assert.equal(G.prox.aero, 0);
}
// Ingeniería: más gente mejora y acelera, cada vez menos. Negociar: la oferta se mantiene casi siempre.
{
  const c = [100, 200, 300, 400].map(g.calidadIng), v = [100, 200, 300, 400].map(g.velocidadIng); for (const L of [c, v]) assert(L.every((x, i) => !i || x > L[i - 1])); assert(c[1] - c[0] > c[3] - c[2]);
  let r = { m: 0, i: 0, x: 0 }; for (let k = 1; k <= 400; k++) { const G = g.crear({ eq: 5, semilla: k }), o = G.ofertas[0]; if (!o) continue; const f = o.fijo, q = g.negociarPatro(G, o.id); q.ok ? r.m++ : G.ofertas.includes(o) ? (assert.equal(o.fijo, f), r.i++) : r.x++; } const n = r.m + r.i + r.x; assert(r.x / n < .15 && r.x > 0 && r.m / n > .4, JSON.stringify(r)); console.log(`Negociar: mejora ${Math.round(r.m / n * 100)} %, igual ${Math.round(r.i / n * 100)} %, la retiran ${Math.round(r.x / n * 100)} %`);
}
// Nivel de los rivales: converge a donde el usuario termina según su auto.
{
  const G = g.crear({ eq: 5, semilla: 9 }); for (let k = 0; k < 30; k++) g.ajustarNivel(G, Math.round(10 + (G.manejo.nivel - 70) * .4), 10); assert(Math.abs(G.manejo.nivel - 70) < 6, G.manejo.nivel); const n = G.manejo.nivel; g.ajustarNivel(G, 22, 10, { abandono: true, motivo: 'motor' }); assert.equal(G.manejo.nivel, n, 'una rotura no cuenta');
}
// La guía nunca pide algo que no se puede hacer, y termina cuando se cumple todo.
for (const eq of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, null]) {
  const G = g.crear({ eq, propia: { nombre: 'Guía', c1: '#111111', c2: '#ffffff', c3: '#ff0000' }, semilla: 40 + (eq ?? 11) }), pide = id => g.guia(G)?.some(x => x.id === id && !x.ok); assert.equal(pide('patro'), G.ofertas.some(o => g.lugarPatro(G, o) > 0)); assert(pide('proyecto') && pide('ppto') && pide('correr'));
  while (G.fecha < 13 && !G.fin) { if (pide('patro')) g.aceptarPatro(G, G.ofertas.find(o => g.lugarPatro(G, o) > 0).id); if (pide('proyecto')) g.iniciarProyecto(G, 'aero', 'chico'); if (pide('proximo') && g.iniciarProyecto(G, 'aero', 'chico', true).ok) break; G.pptoOk = true; for (const x of ['cuentas', 'copia', 'dotacion']) if (pide(x)) g.marcarGuia(G, x); g.cerrarFecha(G, carreraRapida(G)); } assert(G.fin || g.guia(G) === null, `guía sin terminar, equipo ${eq}`);
}
console.log('Guía OK');
// Directorio: el pedido sigue al último resultado, la confianza no se queda en 100, la revisión pone una meta y tiene consecuencias.
{
  assert.deepEqual([[7, 11], [7, 7], [7, 3], [0, 9], [1, 1], [12, 12]].map(([a, b]) => g.puestoPedido(a, b)), [8, 7, 6, 9, 1, 12]); assert.equal(g.puestoPedido(2, 12), 3); assert.equal(g.puestoPedido(2, 12, true), 4);
  const orden = (G, p) => { const L = G.equipos.map((_, i) => i).filter(i => i !== G.mi); L.splice(p - 1, 0, G.mi); return L.flatMap(i => G.equipos[i].pilotos.map(pid => ({ pid, ei: i, abandono: false, dano: 0 }))); }, anio = (G, p, h = 99) => { while (G.fase !== 'cierre' && !G.fin && G.fecha < h) { g.cerrarFecha(G, orden(G, p)); verificar(G); } return G; }, nueva = () => { const G = g.crear({ eq: 5, semilla: 21 }); G.dir.pos = 7; return G; };
  const A = anio(nueva(), 7); assert(A.dir.conf > 60 && A.dir.conf < 85, `cumplir justo suma poco: ${A.dir.conf}`); const c0 = A.dir.conf; g.nuevaTemporada(A); verificar(A); assert(A.dir.conf < c0 && A.dir.pos >= 6 && A.dir.pos <= 8, 'desgaste y pedido cerca del último puesto');
  const B = anio(nueva(), 1); assert(B.cierre.conf >= g.CONF.aporta && B.dir.conf < 100); B.cierre.aporte ||= 7; const cap = B.capital, ap = B.cierre.aporte; g.nuevaTemporada(B); cerca(B.capital, cap + ap, 'aporte de capital'); cerca(B.per.fin, ap, 'aporte en el flujo de fondos'); verificar(B);
  const C = anio(nueva(), 11, 12); assert(C.dir.meta && C.dir.meta.pts >= 1 && C.dir.meta.hasta === 18, 'meta de mitad de año'); const D = JSON.parse(JSON.stringify(C)), c1 = C.dir.conf; anio(C, 11, 18); assert(!C.dir.meta && C.dir.conf < c1, 'meta no cumplida'); anio(D, 2, 13); assert(!D.dir.meta && D.dir.conf > C.dir.conf, 'meta cumplida antes de tiempo');
  C.dir.conf = 40; C.caja = 300; assert(!g.construir(C, 'taller').ok); C.proyectos = []; assert(g.iniciarProyecto(C, 'aero', 'grande').ok); C.proyectos = []; C.dir.conf = 30; assert(!g.iniciarProyecto(C, 'aero', 'grande').ok && g.iniciarProyecto(C, 'aero', 'mediano').ok);
  const V = g.crear({ eq: 5, semilla: 4 }); anio(V, 7); g.nuevaTemporada(V); V.v = 3; V.dir = { conf: 100, pos: 11, caja: 20 }; const W = JSON.parse(JSON.stringify(V)); g.migrar(V); assert(V.v === 4 && V.dir.pos <= 8 && V.dir.caja === 20 && V.dir.conf === 100, 'sin empezar el año, el pedido se rehace'); W.fecha = 3; g.migrar(W); assert.equal(W.dir.pos, 11, 'con el año en marcha se respeta'); verificar(g.migrar(V)); console.log('Directorio OK');
}
// Circuitos y fines de semana: se compensan en el año, no cambian al volver a entrar y mezclan el orden sin invertirlo.
{
  let g4 = 0, tot = 0; const suman = G => new Set(G.ptsE.map((p, i) => p ? i : -1).filter(i => i >= 0)).size, L = [];
  for (let k = 1; k <= 6; k++) {
    const G = g.crear({ eq: 5, semilla: k * 17 }); assert.deepEqual(g.equiposSim(G, 'monza'), g.equiposSim(G, 'monza')); assert.deepEqual(Object.keys(g.PIDE).sort(), Array.from({ length: 24 }, (_, f) => g.circuito(G, f).id).sort());
    for (const i of [0, 5, 10]) { const c = g.caracter(G, i), A = Object.keys(g.PIDE).map(q => g.afinidad(G, i, q)); cerca(c[0] + c[1] + c[2], 0, 'carácter'); assert(Math.abs(A.reduce((a, b) => a + b)) / 24 < .004, 'un auto no gana en promedio'); assert(Math.max(...A) > .01 && Math.min(...A) < -.01); }
    while (G.fase !== 'cierre' && !G.fin) g.cerrarFecha(G, carreraRapida(G)); const T = g.tablaE(G); g4 += T.slice(0, 4).reduce((s, x) => s + x.pts, 0); tot += T.reduce((s, x) => s + x.pts, 0); L.push(suman(G));
  }
  const V = JSON.parse(readFileSync(new URL('./partida-v1.json', import.meta.url))); assert(Number.isFinite(g.migrar(V).sf)); assert(g4 / tot < .9, g4 / tot); /* 87 a 89 % es lo aceptado a cambio de menos saltos entre fechas */ console.log(`Paridad (modelo rápido): cuatro primeros ${Math.round(g4 / tot * 100)} %, equipos con puntos ${L.join(' ')}`);
}
