// Copia de la partida: ida y vuelta, partidas viejas, contenido dañado y contenido hostil.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as g from '../js/gestion.js';
import { archivo, codigo, leerCopia } from '../js/partida.js';

const mal = async (t, re, q) => { await assert.rejects(leerCopia(t), e => re.test(e.message) || assert.fail(`${q}: ${e.message}`)); };
for (const op of [{ eq: 5, semilla: 4 }, { eq: null, propia: { nombre: "Equipo Ñandú d'Or", c1: '#123456', c2: '#ffffff', c3: '#ff0000', color: '#123456' }, semilla: 8 }]) {
  const G = g.crear(op), corre = () => g.cerrarFecha(G, g.equiposSim(G, g.circuito(G).id).flatMap((e, ei) => e.pilotos.map(p => ({ pid: p.pid, ei, abandono: false, dano: 0 }))));
  for (let i = 0; i < 26; i++) { if (G.fase === 'cierre') g.nuevaTemporada(G); if (i % 7 === 0) g.iniciarProyecto(G, 'aero', 'mediano', i % 2 === 1); if ([0, 3, 23, 25].includes(i)) { const c = await codigo(G), a = await leerCopia(c), b = await leerCopia(archivo(G)); assert.deepEqual(a, JSON.parse(JSON.stringify(G))); assert.deepEqual(b, a); if (i === 25) console.log(`Código de ${c.length} caracteres; archivo de ${archivo(G).length}`); } if (G.fin) break; corre(); }
}
const v1 = JSON.parse(readFileSync(new URL('./partida-v1.json', import.meta.url))), M = await leerCopia(JSON.stringify({ juego: 'gran-premio-2026', partida: v1 })); assert.equal(M.v, g.VERSION); assert.equal(M.nf, 15);
const G = g.crear({ eq: 2, semilla: 6 }), c = await codigo(G), con = f => { const P = structuredClone(G); f(P); return archivo(P); };
assert.equal((await leerCopia(c.replace(/(.{60})/g, '$1\n'))).sem, G.sem, 'un mail puede cortar las líneas');
await mal('', /Pegá/, 'vacío'); await mal('hola', /no es una copia/, 'texto'); await mal('{"a":1}', /no es una copia/, 'otro json'); await mal(c.slice(0, -40), /incompleto/, 'cortado'); await mal(c.slice(0, 900) + 'A' + c.slice(901), /incompleto|errores|no es una copia/, 'letra cambiada');
await mal(con(P => { P.caja += 500; }), /cuentas/, 'caja inventada'); await mal(con(P => { delete P.equipos; }), /faltan datos/, 'sin equipos'); await mal(con(P => { P.v = 99; }), /más nueva/, 'versión'); await mal(con(P => { P.equipos[0].color = 'red;x:url(y)'; }), /color/, 'color'); await mal('x'.repeat(4e6), /demasiado grande/, 'enorme');
const H = await leerCopia(con(P => { P.noticias.unshift({ anio: 2026, fecha: 1, t: '<img src=x onerror=alert(1)>', tipo: '' }); P.ofertas.forEach(o => { o.marca = '<b>"x"</b>'; }); })); assert(!/[<>"]/.test(H.noticias[0].t + H.ofertas.map(o => o.marca).join('')));
console.log('Copia de la partida OK');
