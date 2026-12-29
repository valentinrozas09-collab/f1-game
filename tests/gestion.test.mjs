// Prueba del modo carrera: contabilidad, desarrollo, mercado y varias temporadas con resultados rápidos.
import assert from 'node:assert';
import * as g from '../js/gestion.js';
const cerca = (a, b, t) => assert(Math.abs(a - b) < .02, `${t}: ${a} contra ${b}`);
function verificar(G) {
  const b = g.balance(G); cerca(b.activo, b.pasivo + b.patrimonio, 'activo = pasivo + patrimonio');
  let c = null; for (const p of G.libro) { if (c != null) cerca(p.caja, c + p.oper + p.inv + p.fin, 'flujo de caja'); c = p.caja; } if (c != null) cerca(G.caja, c + G.per.oper + G.per.inv + G.per.fin, 'caja abierta');
  const ids = G.equipos.flatMap(e => e.pilotos); assert(ids.every(i => G.pilotos[i]) && new Set(ids).size === G.equipos.length * 2, 'dos pilotos distintos por equipo'); G.equipos.forEach((e, i) => e.pilotos.forEach(p => assert.equal(G.pilotos[p].eq, i)));
  const ps = Object.values(G.pilotos); assert(new Set(ps.map(p => p.num)).size === ps.length && new Set(ps.map(p => p.a)).size === ps.length, 'números y siglas únicos');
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
  while (G.proyectos.length < g.cupoProyectos(G) && margen > 0 && g.gastoTope(G) + (P.egr.personal + P.egr.operacion) * 0 < 1e3 && P.egr.personal + P.egr.idi + P.egr.operacion + P.egr.repuestos + P.egr.instal + 6 < G.tope) { const mi = G.equipos[G.mi], L = ['aero', 'chasis', 'motor'].filter(a => !G.proyectos.some(p => p.area === a)).sort((x, y) => mi.x[x] - mi.x[y]), a = mi.x.fiab < 50 && !G.proyectos.some(p => p.area === 'fiab') ? 'fiab' : L[0] || 'fiab'; g.iniciarProyecto(G, a, 'mediano', G.fecha > 9); if (G.proyectos.length > 1 && tipo !== 'todo') break; }
  if (tipo === 'todo' && G.caja > 45) for (const k of ['tunel', 'diseno', 'simu', 'banco']) if (G.caja - g.costoObra(G, k) > 30) { g.construir(G, k); break; }
  for (const k in G.jefes) if (G.jefes[k].hasta <= G.anio) g.renovarJefe(G, k);
  if (g.abiertoMercado(G)) for (const j of [0, 1]) { const p = G.pilotos[G.equipos[G.mi].pilotos[j]]; if (p.hasta <= G.anio && !p.firmo && !G.futuros[j]) { if (!g.ofrecerPiloto(G, p.id, 1.05, 2, j, false).ok) { const q = g.mercado(G).filter(x => g.probAcepta(G, x, 1) > .3)[0]; if (q) g.ofrecerPiloto(G, q.id, 1.1, 2, j, false); } } }
  if (G.caja < 5 && g.limiteDeuda(G) > 15) g.tomarPrestamo(G, 15, 30);
}
const ver = process.argv.includes('-v'); let quiebras = 0, partidas = 0;
for (const [eq, tipo, exig] of [[5, 'nada', 'media'], [5, 'medio', 'media'], [5, 'todo', 'media'], [1, 'medio', 'media'], [10, 'medio', 'media'], [10, 'todo', 'alta'], [null, 'medio', 'media'], [null, 'todo', 'baja'], [null, 'nada', 'media']]) for (let sem = 1; sem <= 3; sem++) {
  const G = g.crear({ eq, propia: { nombre: 'Prueba', c1: '#123456', c2: '#ffffff', c3: '#ff0000' }, exigencia: exig, semilla: sem * 991 }), lin = []; partidas++; verificar(G); const p0 = g.proyeccion(G);
  for (let t = 0; t < 8 && !G.fin; t++) { for (let f = 0; f < g.FECHAS && !G.fin; f++) { politica(G, tipo); verificar(G); g.cerrarFecha(G, carreraRapida(G)); verificar(G); } if (G.fase === 'cierre') { const h = { ...G.hist.at(-1) }; { const m = k => G.equipos.reduce((s, e) => s + e.x[k], 0) / G.equipos.length, mi = G.equipos[G.mi]; h.dif = ['aero', 'chasis', 'motor'].reduce((s, k) => s + mi.x[k] - m(k), 0) / 3; } lin.push(`${h.pos}.º(${h.dif.toFixed(0)}) caja ${h.caja.toFixed(0)} res ${h.res.toFixed(0)} conf ${G.dir.conf.toFixed(0)}`); if (G.fin) break; g.nuevaTemporada(G); verificar(G); } }
  if (G.fin === 'quiebra') quiebras++; if (ver) console.log(eq, tipo, exig, 'obj', G.dir.pos, `| 2026 ing ${Object.values(p0.ing).reduce((a, b) => a + b).toFixed(0)} egr ${Object.values(p0.egr).reduce((a, b) => a + b).toFixed(0)} |`, lin.join(' | '), G.fin || '');
}
// Decisiones al azar: después de cada una, las cuentas y el mercado tienen que seguir cerrando.
let acciones = 0, hechas = 0;
for (let sem = 1; sem <= 12; sem++) {
  const G = g.crear({ eq: sem % 3 ? sem - 1 : null, propia: { nombre: 'Azar', c1: '#111111', c2: '#ffffff', c3: '#ff0000' }, exigencia: 'baja', semilla: sem * 77 }); let s = sem * 9301; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, de = L => L[r() * L.length | 0];
  for (let t = 0; t < 3 && !G.fin; t++) { for (let f = 0; f < g.FECHAS && !G.fin; f++) {
    for (let k = 0; k < 5; k++) {
      const m = g.mercado(G), op = [() => g.iniciarProyecto(G, de(Object.keys(g.AREAS)), de(Object.keys(g.TAMANOS)), r() < .4), () => G.proyectos.length && g.cancelarProyecto(G, de(G.proyectos).id), () => g.construir(G, de(Object.keys(g.INSTALACIONES))), () => g.dotacion(G, de(['ing', 'mec']), r() < .5 ? 10 : -10), () => G.cands.length && g.contratarJefe(G, de(G.cands).id), () => g.renovarJefe(G, de(Object.keys(g.JEFES))),
        () => { const p = de(m); return p && (p.eq < 0 || g.abiertoMercado(G)) && g.ofrecerPiloto(G, p.id, 1.3, 1 + (r() * 3 | 0), r() * 2 | 0, p.eq < 0 && r() < .6); }, () => g.ofrecerPiloto(G, de(G.equipos[G.mi].pilotos), 1.15, 2, 0, false), () => G.ofertas.length && g.aceptarPatro(G, de(G.ofertas).id), () => G.ofertas.length && g.negociarPatro(G, de(G.ofertas).id), () => g.tomarPrestamo(G, de([10, 25, 50]), 30), () => G.prestamos.length && g.cancelarPrestamo(G, de(G.prestamos).id)];
      const q = de(op)(); acciones++; if (q && q.ok) hechas++; verificar(G);
    }
    g.cerrarFecha(G, carreraRapida(G)); verificar(G);
  } if (G.fin) break; g.nuevaTemporada(G); verificar(G); }
}
assert(hechas > acciones * .2, 'las decisiones al azar casi nunca se aplican');
console.log(`Decisiones al azar OK: ${hechas} aplicadas de ${acciones}`);
console.log(`Gestión OK: ${partidas} partidas de hasta 8 temporadas, ${quiebras} quiebras`);
