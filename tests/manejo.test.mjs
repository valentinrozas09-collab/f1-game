// Fecha manejada: el "robot" maneja un auto del equipo, el otro corre solo y el nivel de los rivales se ajusta.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as g from '../js/gestion.js';
import { Auto, Carrera } from '../js/sim.js';
import { crearPista } from '../js/track.js';
import { CIRCUITOS } from '../js/data.js';
const cfg = CIRCUITOS.find(c => c.id === (process.argv[2] || 'interlagos')), P = crearPista(cfg, JSON.parse(readFileSync(new URL(`../mapas/${cfg.id}.json`, import.meta.url)))), H = 1 / 60;
let s = 77; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, G = g.crear({ eq: 5, semilla: 5 }), mult = +process.argv[3] || .97;
function robot(c, a) { // apunta a la trazada, respeta la velocidad de cada curva, usa el impulso y se abre para pasar
  const d = 6 + a.v * .28, ad = c.autos.filter(b => b !== a && !b.abandono && !b.box).map(b => ({ b, d: ((b.s - a.s) % P.L + P.L) % P.L })).filter(x => x.d < 8 + a.v * .5).sort((x, y) => x.d - y.d)[0], li = P.lin(P.linea, a.s + d);
  let meta = li, vm = c.vAdm(a, c.mu(a), mult, .5); if (ad) { const q = ad.b.lat > 0 ? -1 : 1; meta = Math.max(-P.hw + 1.4, Math.min(P.hw - 1.4, ad.b.lat + q * 2.9)); if (Math.abs(a.lat - ad.b.lat) < 2 && ad.d < 7 + Math.max(0, a.v - ad.b.v) * .9) vm = Math.min(vm, ad.b.v - .5); if (Math.abs(meta - li) > 1.5) vm *= .97; }
  a.mt = (a.mt ?? li) + Math.max(-.07, Math.min(.07, meta - (a.mt ?? li))); const o = P.pos(a.s + d, a.mt), e = Math.atan2(o.y - a.y, o.x - a.x) - a.r, k = 2 * Math.sin(Math.atan2(Math.sin(e), Math.cos(e))) / d, kM = Math.min(.15, 1.1 * c.mu(a) * (9.81 + .00528 * a.v * a.v) / (a.v * a.v || 1));
  return { dir: k / kM, acel: c.fase !== 'semaforo' && a.v < vm ? 1 : 0, freno: a.v > vm + .5 ? 1 : 0, impulso: a.bat > .3 && a.v < vm - 4, analogico: true };
}
function correr(soltar) {
  const E = g.equiposSim(G, cfg.id); if (soltar) E[0].falla = 0; const A = E.flatMap((e, i) => e.pilotos.map((p, j) => { const a = new Auto(e, p, i); a.mio = i === G.mi; a.jugador = a.mio && j === 0; return a; })), ju = A.find(a => a.jugador), otro = A.find(a => a.mio && !a.jugador), f = q => (q.equipo.carga * .6 + q.equipo.motor * .4) * q.piloto.nivel, esp = A.filter(q => q !== ju && f(q) > f(ju)).length + 1; Object.assign(ju, { riel: false, sigGoma: 'duro' });
  const c = new Carrera(P, A, { vueltas: 6, dificultad: 'dificil', ritmo: g.ritmoRival(G), clima: 'seco', danos: true, caos: true, modo: 'carrera', ayudas: {} }, azar); c.grilla(A.slice().sort((a, b) => f(b) - f(a)));
  for (let t = 0; t < 1500 && A.some(a => !a.fin && !a.abandono); t += H) { if (ju.jugador && ju.vuelta === 3 && !ju.paradas && !ju.box) ju.pideBox = true; if (soltar && ju.jugador && ju.vuelta === 1) c.soltarMando(ju); c.paso(H, ju.jugador ? robot(c, ju) : undefined); c.eventos.length = 0; }
  const r = c.resultado(), pos = r.findIndex(x => x.a === ju) + 1; assert(A.every(a => a.fin || a.abandono), 'terminan todos'); assert(otro.abandono || otro.paradas >= 1, 'el compañero para solo'); return { ju, pos, esp, c };
}
const L = []; for (let i = 0; i < 3; i++) { const { ju, pos, esp } = correr(false), n = G.manejo.nivel; g.ajustarNivel(G, pos, esp, { abandono: ju.abandono, motivo: ju.motivo }); L.push(`${n}: ${ju.abandono ? 'AB ' + ju.motivo : pos + '.º'}/${esp}.º`); }
const q = correr(true); assert(!q.ju.jugador && (q.ju.fin || q.ju.abandono), 'el auto termina solo'); assert(q.ju.abandono || q.ju.paradas === 1 && q.ju.sancion < 30, 'cumple con los dos compuestos');
console.log(`Manejo OK en ${cfg.nombre}. Nivel y puesto/esperado: ${L.join(', ')}`);
