// Prueba de las órdenes del muro: plan de paradas, ritmo, roturas y carrera completa con 24 autos.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as g from '../js/gestion.js';
import { Auto, Carrera } from '../js/sim.js';
import { crearPista } from '../js/track.js';
import { CIRCUITOS } from '../js/data.js';
const cfg = CIRCUITOS.find(c => c.id === (process.argv[2] || 'interlagos')), P = crearPista(cfg, JSON.parse(readFileSync(new URL(`../mapas/${cfg.id}.json`, import.meta.url))));
let s = 4242; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, G = g.crear({ eq: null, propia: { nombre: 'Muro', c1: '#111111', c2: '#ffffff', c3: '#ff0000' }, semilla: 5 }), E = g.equiposSim(G, cfg.id);
const autos = E.flatMap((e, i) => e.pilotos.map(p => { const a = new Auto(e, p, i); a.mio = i === G.mi; return a; })), mios = autos.filter(a => a.mio), rota = autos[0]; assert.equal(autos.length, 24);
E.forEach(e => { e.falla = 0; }); const c = new Carrera(P, autos, { vueltas: 6, dificultad: 'dificil', clima: 'seco', danos: true, caos: true, modo: 'carrera' }, azar); rota.falla = 1.5; rota.motivo = 'motor';
const [x, y] = mios; Object.assign(x, { auto: false, plan: 3, goma: 'medio', sigGoma: 'duro', usadas: new Set(['medio']), orden: 'cuidar' }); Object.assign(y, { auto: false, plan: null, goma: 'medio', sigGoma: 'blando', usadas: new Set(['medio']), orden: 'atacar' }); c.grilla(autos);
let vx = 0, d = null; for (let t = 0; t < 1500 && autos.some(a => !a.fin && !a.abandono); t += 1 / 30) { c.paso(1 / 30); if (!vx && x.paradas) vx = x.vuelta; if (!d && x.vuelta === 2 && y.vuelta === 2 && x.s > 100 && y.s > 100) d = [x.desg, y.desg]; if (y.vuelta === 3 && !y.pideBox && !y.box && !y.paradas) y.pideBox = true; }
assert(rota.abandono && rota.motivo === 'motor', 'la rotura programada abandona'); assert(autos.filter(a => a !== rota).every(a => a.fin || a.abandono), 'todos terminan'); assert.equal(c.resultado().length, 24); assert.equal(c.resultado().at(-1).a, rota);
if (!x.abandono) { assert.equal(x.paradas, 1, 'una sola parada, la del plan'); assert(vx >= 2 && vx <= 3, `paró en la vuelta ${vx}`); assert.equal(x.goma, 'duro'); } if (!y.abandono) { assert.equal(y.paradas, 1, 'para cuando lo piden'); assert.equal(y.goma, 'blando'); }
if (d) assert(d[1] > d[0] * 1.3, `atacar gasta más gomas que cuidar: ${d}`);
console.log(`Muro OK en ${cfg.nombre}: 24 autos, desgaste a las dos vueltas ${d?.map(q => (q * 100).toFixed(0) + ' %').join(' cuidando contra ')} atacando`);
