// Controles y manejo: ajustes, teclas, ejes, ayudas por nivel, cambios manuales, volver atrás y reponer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCIONES, asignar, deFabrica, eje, giroTelefono, nombreTecla, sanear } from '../js/controles.js';
import { Auto, Carrera, MARCHAS, empujeMarcha, marchaDe, nivelAyuda } from '../js/sim.js';
import { crearPista } from '../js/track.js';
import { CIRCUITOS, EQUIPOS } from '../js/data.js';
const H = 1 / 60, pista = id => crearPista(CIRCUITOS.find(c => c.id === id), JSON.parse(readFileSync(new URL(`../mapas/${id}.json`, import.meta.url))));
// Ajustes guardados: lo inválido vuelve a fábrica y ninguna tecla queda en dos acciones
assert.deepEqual(sanear(null), deFabrica()); const S = sanear({ sens: 9, suav: 5, tac: 'otro', manual: 'sí', vibra: false, teclas: { box: ['KeyT', 7], izq: ['Escape'], nada: ['KeyJ'] } });
assert.deepEqual([S.sens, S.suav, S.tac, S.manual, S.vibra, S.teclas.box, S.teclas.izq, S.teclas.nada], [3, 5, 'volante', false, false, ['KeyT', ''], ['', ''], undefined]);
{ const a = deFabrica(); assert(asignar(a, 'box', 0, 'KeyW')); assert.deepEqual(a.teclas.acel, ['ArrowUp', '']); assert(!asignar(a, 'box', 0, 'Escape')); assert.equal(a.teclas.box[0], 'KeyW'); const T = Object.values(deFabrica().teclas).flat().filter(Boolean); assert.equal(new Set(T).size, T.length); assert(T.every(nombreTecla) && Object.keys(ACCIONES).length === 12); }
assert.equal(eje(.07, .08, 3), 0); assert.equal(eje(-1, .08, 1), -1); assert(eje(.5, .08, 1) < eje(.5, .08, 5)); for (const [b, g, p, q] of [[20, -40, 90, 20], [20, 40, 270, -20], [0, 15, 0, 15], [0, 15, 180, -15]]) assert(Math.abs(giroTelefono(b, g, p) - q) < .5);
assert.deepEqual([undefined, true, false, 1, 7].map(x => nivelAyuda(x, 2)), [2, 2, 0, 1, 2]);

/** Persona con teclado: aprieta o suelta, con reflejos de `ref` cuadros. */
function correr(P, op, { ref = 9, mult = .95, vueltas = 1, cambia = false } = {}) {
  const a = new Auto(EQUIPOS[0], EQUIPOS[0].pilotos[0], 0); a.jugador = true; a.riel = false; a.goma = 'blando'; const c = new Carrera(P, [a], { vueltas, dificultad: 'normal', clima: 'seco', danos: true, modo: 'clasificacion', ...op }, () => .5); c.lanzada(a); let fuera = 0; const cola = [];
  for (let t = 0; t < 260 && !a.fin; t += H) {
    const d = 6 + a.v * .28, o = P.pos(a.s + d, P.lin(P.linea, a.s + d)), e = Math.atan2(o.y - a.y, o.x - a.x) - a.r, k = 2 * Math.sin(Math.atan2(Math.sin(e), Math.cos(e))) / d, kM = Math.min(.15, 1.1 * c.mu(a) * (9.81 + .00528 * a.v * a.v) / (a.v * a.v)), vm = c.vAdm(a, c.mu(a), mult, .5);
    cola.push(k / kM); let u = cola.length > ref ? cola.shift() : 0; u = Math.abs(u - a.volante * .5) < .18 ? 0 : Math.sign(u - a.volante * .5); const kmh = a.v * 3.6;
    c.paso(H, { dir: u, acel: a.v < vm ? 1 : 0, freno: a.v > vm + .5 ? 1 : 0, sube: cambia && kmh > MARCHAS[a.marcha] * .985 ? 1 : 0, baja: cambia && a.marcha > 1 && kmh < MARCHAS[a.marcha - 1] * .9 ? 1 : 0 }); if (Math.abs(a.lat) > P.hw) fuera += H;
  }
  return { t: a.mejor, fuera, a };
}
const Z = pista('suzuka'), I = pista('interlagos');
for (const ref of [6, 9, 12]) { const r = correr(Z, { ayudas: { direccion: 2 } }, { ref }); assert(r.t && r.t < 97 && r.fuera < .5, `teclado en Suzuka, reflejos ${ref}: ${r.t} fuera ${r.fuera}`); }
{ // cada ayuda hace lo suyo: quien frena tarde se salva con la ayuda, y la dirección alcanza para no salirse
  const tarde = f => correr(I, { ayudas: { direccion: 2, freno: f } }, { mult: 1.5 }); const n = tarde(0), p = tarde(1), m = tarde(2); assert(p.t && m.t && p.fuera < 2 && m.fuera < 1 && n.fuera > p.fuera + 2, `freno: ${[n, p, m].map(x => x.fuera.toFixed(1))}`);
  const l = correr(I, { ayudas: { direccion: 2, acelerador: 1 } }), q = correr(I, { ayudas: { direccion: 2 } }); assert(l.t && Math.abs(l.t - q.t) < 4, `acelerador ${l.t} ${q.t}`);
}
{ // cambios manuales: bien usados rinden igual que los automáticos; en primera no se pasa de 90 km/h
  const au = correr(I, { ayudas: { direccion: 2 } }), ma = correr(I, { ayudas: { direccion: 2 }, manual: true }, { cambia: true }), pr = correr(I, { ayudas: { direccion: 2 }, manual: true }, {}); assert(ma.t && Math.abs(ma.t - au.t) < 1.5, `manual ${ma.t} automático ${au.t}`); assert(!pr.t || pr.t > au.t + 3); assert.equal(marchaDe(20), 1); assert.equal(marchaDe(99), 8); assert.equal(empujeMarcha(1, 26), 0); assert.equal(empujeMarcha(8, 90), 1); console.log(`Cambios: automático ${au.t.toFixed(1)}, manual ${ma.t.toFixed(1)}`);
}
{ // volver atrás: repetir lo mismo da exactamente lo mismo, con lluvia, rivales y boxes incluidos
  const A = EQUIPOS.flatMap((e, i) => e.pilotos.map((p, j) => { const a = new Auto(e, p, i); a.jugador = !i && !j; return a; })), ju = A[0], c = new Carrera(I, A, { vueltas: 3, dificultad: 'normal', clima: 'variable', danos: true, modo: 'carrera', ayudas: { direccion: 2, freno: 2 } }, () => .4), m = { dir: 0, acel: 1, freno: 0 }, n = k => { for (let i = 0; i < k; i++) c.paso(H, m); }, ver = () => JSON.stringify([c.t, c.agua, c.orden.map(a => a.piloto.num), A.map(a => [a.x, a.y, a.v, a.desg, a.bat, a.vuelta, a.dano, [...a.usadas], a.goma])]);
  ju.riel = false; c.grilla(A); n(1500); const f = c.foto(); ju.usadas.add('duro'); n(400); c.volver(f); assert(!ju.usadas.has('duro')); n(400); const uno = ver(); c.volver(f); n(400); assert.equal(ver(), uno);
  // reponer: en pista y andando bien no regala velocidad; afuera y parado sale rodando, sin chocar por un momento
  ju.fuera = ju.contra = ju.quieto = 0; assert.equal(c.reponer(ju), false); assert.equal(ju.v, 0); ju.fuera = 1; assert.equal(c.reponer(ju), true); assert(ju.v > 3 && ju.v <= 20 && ju.fantasma > 1 && Math.abs(ju.lat) < I.hw);
}
console.log('Controles OK');
