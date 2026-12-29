// Convierte los GeoJSON de https://github.com/bacinger/f1-circuits (licencia MIT)
// a metros locales (x = este, y = norte).
// Uso: node tools/build-circuits.mjs <f1-circuits.geojson>
import { readFileSync, writeFileSync } from 'node:fs';
const ids = { melbourne: 'au-1953', shanghai: 'cn-2004', suzuka: 'jp-1962', bahrein: 'bh-2002', yeda: 'sa-2021', miami: 'us-2022', montreal: 'ca-1978', monaco: 'mc-1929', barcelona: 'es-1991', spielberg: 'at-1969', silverstone: 'gb-1948', spa: 'be-1925', hungaroring: 'hu-1986', zandvoort: 'nl-1948', monza: 'it-1922', madrid: 'es-2026', baku: 'az-2016', singapur: 'sg-2008', austin: 'us-2012', mexico: 'mx-1962', interlagos: 'br-1940', vegas: 'us-2023', lusail: 'qa-2004', yas: 'ae-2009' };
const alReves = ['singapur']; // la fuente lo trae en sentido horario y se corre al revés
const F = JSON.parse(readFileSync(process.argv[2])).features, origen = {};
let out = `// GENERADO por tools/build-circuits.mjs: no editar a mano.
// Trazados: github.com/bacinger/f1-circuits, Copyright (c) 2019-2025 Tomislav Bacinger, licencia MIT.
export const TRAZADOS = {\n`;
for (const [k, id] of Object.entries(ids)) {
  const c = F.find(f => f.properties.id === id).geometry.coordinates;
  if (alReves.includes(k)) c.reverse();
  const kx = Math.cos(c[0][1] * Math.PI / 180) * 111320;
  const p = c.slice(0, -1).map(q => [+((q[0] - c[0][0]) * kx).toFixed(1), +((q[1] - c[0][1]) * 111132).toFixed(1)]);
  out += `  ${k}: ${JSON.stringify(p)},\n`; origen[k] = c[0];
}
writeFileSync(new URL('../js/circuits-data.js', import.meta.url), out + `};\n/** Longitud y latitud del punto (0, 0) de cada trazado. */\nexport const ORIGEN = ${JSON.stringify(origen)};\n`);
