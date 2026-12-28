// Convierte los GeoJSON de https://github.com/bacinger/f1-circuits (licencia MIT)
// a metros locales (x = este, y = norte).
// Uso: node tools/build-circuits.mjs <carpeta-del-clon>
import { readFileSync, writeFileSync } from 'node:fs';
const ids = { suzuka: 'jp-1962', monaco: 'mc-1929', monza: 'it-1922', interlagos: 'br-1940', vegas: 'us-2023' };
let out = `// GENERADO por tools/build-circuits.mjs: no editar a mano.
// Trazados: github.com/bacinger/f1-circuits, Copyright (c) 2019-2025 Tomislav Bacinger, licencia MIT.
export const TRAZADOS = {\n`;
for (const [k, id] of Object.entries(ids)) {
  const c = JSON.parse(readFileSync(`${process.argv[2]}/circuits/${id}.geojson`)).features[0].geometry.coordinates;
  const kx = Math.cos(c[0][1] * Math.PI / 180) * 111320;
  const p = c.slice(0, -1).map(q => [+((q[0] - c[0][0]) * kx).toFixed(1), +((q[1] - c[0][1]) * 111132).toFixed(1)]);
  out += `  ${k}: ${JSON.stringify(p)},\n`;
}
writeFileSync(new URL('../js/circuits-data.js', import.meta.url), out + '};\n');
