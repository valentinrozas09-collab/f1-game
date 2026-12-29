// Prueba automática: vueltas, carreras completas y manejo del jugador en los 5 circuitos.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { CIRCUITOS, EQUIPOS } from '../js/data.js';
import { crearPista, curvas } from '../js/track.js';
import { Auto, Carrera, vueltaSola } from '../js/sim.js';
let sem = 7; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
const f = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const autos = () => EQUIPOS.flatMap((e, i) => e.pilotos.map(p => new Auto(e, p, i)));
// Sin argumento corre todo; con un id (suzuka, monaco...) solo ese circuito.
for (const cfg of CIRCUITOS.filter(c => !process.argv[2] || c.id === process.argv[2])) {
  const P = crearPista(cfg, JSON.parse(readFileSync(new URL(`../mapas/${cfg.id}.json`, import.meta.url))));
  assert(Math.abs(P.L - cfg.largo) / cfg.largo < .02, 'largo');
  const cu = curvas(P); assert(cu.length >= 8 && cu.every((c, i) => c.fin > c.s && Number.isFinite(c.g + c.v) && (!i || c.s > cu[i - 1].s)), 'cartel de curvas');
  const q = EQUIPOS.map(e => vueltaSola(P, e, e.pilotos[0], { dificultad: 'dificil' }, 0, azar));
  console.log(`\n${cfg.nombre} L=${P.L.toFixed(0)} pole=${f(q[0])} último=${f(q[10])} mojado=${f(vueltaSola(P, EQUIPOS[0], EQUIPOS[0].pilotos[0], { dificultad: 'dificil' }, .9, azar))} radio mín=${(1 / Math.max(...P.k.map(Math.abs))).toFixed(1)}`);
  assert(q[10] > q[0]);
  for (const clima of ['seco', 'variable', 'lluvia']) {
    const A = autos(), c = new Carrera(P, A, { vueltas: 5, dificultad: 'normal', clima, danos: true, modo: 'carrera' }, azar);
    c.grilla(A.slice().reverse()); let pases = 0, ant = null;
    for (let t = 0; t < 1500 && A.some(a => !a.fin); t += 1 / 60) {
      c.paso(1 / 60); const o = c.orden.map(a => a.piloto.a).join(); if (ant && o !== ant) pases++; ant = o;
      for (const a of A) assert(Number.isFinite(a.x + a.v + a.lat), 'NaN');
    }
    const r = c.resultado(); assert(A.every(a => a.fin), 'no terminaron todos');
    console.log(` ${clima}: ${f(r[0].t)} ${r.slice(0, 6).map(x => x.a.piloto.a).join(' ')} … ${r.at(-1).a.piloto.a} +${(r.at(-1).t - r[0].t).toFixed(0)}s, paradas ${A.reduce((s, a) => s + a.paradas, 0)}, cambios ${pases}, mejor ${f(c.mejorV.t)}, daño máx ${Math.max(...A.map(a => a.dano)).toFixed(2)}`);
  }
  // Jugador: un "robot" usa el mismo volante, freno y acelerador que una persona
  for (const [ay, tecla] of [[{}, 0], [{ direccion: true }, 1], [{ freno: true, direccion: true, acelerador: true }, 1], [{ traccion: false }, 0], [{ direccion: true, traccion: false }, 1]]) { // tecla: solo -1, 0 o 1, con reflejos de 0,15 s
    const a = new Auto(EQUIPOS[0], EQUIPOS[0].pilotos[0], 0); a.jugador = true; a.riel = false; a.goma = 'blando'; const cola = [];
    const c = new Carrera(P, [a], { vueltas: 2, dificultad: 'normal', clima: 'seco', danos: true, modo: 'clasificacion', ayudas: ay }, azar);
    c.lanzada(a); let mx = 0, av = 0, Tm = 0, tr = 0;
    for (let t = 0; t < 500 && !a.fin && !a.abandono; t += 1 / 60) {
      const d = 6 + a.v * .28, o = P.pos(a.s + d, P.lin(P.linea, a.s + d)), e = Math.atan2(o.y - a.y, o.x - a.x) - a.r;
      const er = Math.atan2(Math.sin(e), Math.cos(e)), k = 2 * Math.sin(er) / d, kM = Math.min(.15, 1.1 * c.mu(a) * (9.81 + .00528 * a.v * a.v) / (a.v * a.v));
      const vm = c.vAdm(a, c.mu(a), .95, .5); mx = Math.max(mx, Math.abs(a.lat));
      let q = k / kM; if (tecla) { cola.push(q); q = cola.length > 9 ? cola.shift() : 0; q = Math.abs(q - a.volante * .5) < .18 ? 0 : Math.sign(q - a.volante * .5); }
      const sinTC = ay.traccion === false, suave = sinTC ? Math.max(.25, 1 - Math.abs(k / kM) * .9) * (a.v < 45 ? .75 : 1) : 1;
      c.paso(1 / 60, { dir: q, acel: a.v < vm ? suave : 0, freno: a.v > vm + .5 ? (sinTC ? .75 : 1) : 0, analogico: !tecla }); av += c.eventos.filter(e => e.tipo === 'golpe').length; Tm = Math.max(Tm, a.temp); tr = Math.max(tr, a.derrape); c.eventos = [];
    }
    console.log(` jugador, ${tecla ? 'teclado' : 'volante'}, ayudas ${Object.keys(ay).join('+') || 'ninguna'}: ${a.mejor ? f(a.mejor) : 'sin tiempo'} lat máx ${mx.toFixed(1)}/${P.hw} golpes ${av} daño ${a.dano.toFixed(2)} temp ${Tm.toFixed(0)} derrape ${tr.toFixed(2)}`);
    assert(ay.traccion === false || a.fin && a.mejor, 'el jugador no completa la vuelta');
  }
  // Parada en boxes del jugador
  const a = new Auto(EQUIPOS[3], EQUIPOS[3].pilotos[0], 3); a.jugador = true; a.riel = false; a.goma = 'blando'; a.pideBox = true; a.sigGoma = 'duro';
  const c = new Carrera(P, [a], { vueltas: 2, dificultad: 'normal', clima: 'seco', danos: true, modo: 'carrera', ayudas: {} }, azar); c.lanzada(a);
  let t = 0; while (t < 80 && !(a.paradas && !a.riel)) { c.paso(1 / 60, { dir: 0, acel: 1, freno: 0 }); t += 1 / 60; }
  assert(a.goma === 'duro' && !a.riel, 'boxes'); console.log(` boxes: ${t.toFixed(1)} s, sale a ${(a.v * 3.6).toFixed(0)} km/h`);
}
console.log('\nOK');
