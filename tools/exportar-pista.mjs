// Exporta la geometría de cada pista para que tools/build-mapas.py recorte edificios y calles alrededor.
import { CIRCUITOS } from '../js/data.js'; import { crearPista } from '../js/track.js'; import { TRAZADOS } from '../js/circuits-data.js';
const o = {}; for (const c of CIRCUITOS) { const P = crearPista(c); o[c.id] = { esc: P.esc, urbano: !!c.urbano, hw: P.hw, inicio: c.inicio, crudo: TRAZADOS[c.id], x: [...P.x], y: [...P.y], tx: [...P.tx], ty: [...P.ty], muro: P.muroVisual.map(a => [...a]), tunel: c.tunel, enBoxes: [...P.x].map((_, i) => P.enBoxes(i * P.ds)), lado: c.lado, ds: P.ds, L: P.L }; }
console.log(JSON.stringify(o));
