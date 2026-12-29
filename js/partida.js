// Copia de la partida del modo carrera: archivo o código para copiar, y lectura con control de contenido.
import * as g from './gestion.js';

const LIM = 3e6, HEX = /^#[0-9a-f]{6}$/i, falla = t => { throw new Error(t); };
const aB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function pasar(b, T) { // comprime o descomprime; gzip lleva su propia suma de control, así que un código cortado se detecta
  const r = new Blob([b]).stream().pipeThrough(T).getReader(), L = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > LIM) falla('El contenido es demasiado grande para ser una partida.'); L.push(value); }
  const o = new Uint8Array(n); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o;
}
/** Texto del archivo de copia. */
export const archivo = G => JSON.stringify({ juego: 'gran-premio-2026', guardada: new Date().toISOString().slice(0, 10), partida: G });
/** Código corto para copiar y pegar. */
export async function codigo(G) { return 'GP26:' + aB64(await pasar(new TextEncoder().encode(archivo(G)), new CompressionStream('gzip'))); }

/** Recorre lo leído: saca de los textos lo que podría interpretarse como HTML y rechaza lo que no es de una partida. */
function limpiar(x, k = '', prof = 0) {
  if (prof > 12) falla('El contenido no corresponde a una partida.');
  if (typeof x === 'string') { if (/^(color|c[123])$/.test(k) && !HEX.test(x)) falla('Hay un color que no es válido.'); return x.slice(0, 400).replace(/[<>"&`]/g, ''); }
  if (Array.isArray(x)) return x.map(v => limpiar(v, '', prof + 1));
  if (x && typeof x === 'object') { const o = {}; for (const q in x) { if (!/^[\w .:-]{1,40}$/.test(q) || q === '__proto__') falla('El contenido no corresponde a una partida.'); o[q] = limpiar(x[q], q, prof + 1); } return o; }
  return x;
}
/** Prueba la partida sin tocarla: las cuentas tienen que cerrar y se tiene que poder correr una fecha. */
function controlar(G) {
  try {
    const T = structuredClone(G), b = g.balance(T); if (!Number.isFinite(T.caja) || !(T.fecha >= 0 && T.fecha <= T.nf) || !T.equipos[T.mi]) throw 0; if (!(Math.abs(b.activo - b.pasivo - b.patrimonio) < .1)) return 'Las cuentas de la partida no cierran: el archivo está dañado o fue modificado.';
    g.proyeccion(T); g.control(T); g.tablaP(T); g.guia(T); for (const p of T.proyectos) g.faltan(T, p);
    if (T.fase !== 'cierre' && !T.fin) { const E = g.equiposSim(T, g.circuito(T).id); g.cerrarFecha(T, E.flatMap((e, ei) => e.pilotos.map(p => ({ pid: p.pid, ei, abandono: false, dano: 0 })))); if (!Number.isFinite(T.caja)) throw 0; }
    return '';
  } catch { return 'A la partida le faltan datos o están dañados.'; }
}
/** Lee un archivo o un código. Devuelve la partida lista para usar o lanza un Error con el motivo. */
export async function leerCopia(txt) {
  let t = String(txt || '').trim(); if (!t) falla('Pegá un código o elegí un archivo.'); if (t.length > LIM) falla('El contenido es demasiado grande para ser una partida.');
  if (t.startsWith('GP26:')) { try { t = new TextDecoder().decode(await pasar(deB64(t.slice(5).replace(/\s+/g, '')), new DecompressionStream('gzip'))); } catch { falla('El código está incompleto o tiene errores. Copialo de nuevo, entero.'); } }
  let o; try { o = JSON.parse(t); } catch { falla('Esto no es una copia de una partida.'); }
  if (o?.juego !== 'gran-premio-2026' || !o.partida) falla('Esto no es una copia de una partida.');
  if (o.partida.v > g.VERSION) falla('La copia es de una versión más nueva del juego. Actualizá la página y probá de nuevo.');
  let G; try { G = g.migrar(limpiar(o.partida)); } catch (e) { falla(e.message?.startsWith('Hay un') ? e.message : 'A la partida le faltan datos o están dañados.'); } if (!G) falla('A la partida le faltan datos o están dañados.');
  const mal = controlar(G); if (mal) falla(mal); return G;
}
export const resumenDe = G => `${G.equipos[G.mi].nombre}, temporada ${G.anio}, ${G.fase === 'cierre' ? 'cierre del año' : `fecha ${G.fecha + 1} de ${G.nf}`}, caja de US$ ${G.caja.toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`;

/** Pantalla. ctx: { hoja, cerrar, partida(), anterior(), poner(G), alGuardar(), esc } */
export function crearCopia(ctx) {
  const $ = s => document.querySelector('#capa ' + s), decir = (t, mal) => { const m = $('#cmsg'); if (m) { m.textContent = t; m.className = 'res' + (mal ? ' no' : ''); } };
  async function abrir() {
    const G = ctx.partida(), A = ctx.anterior(); let cod = ''; if (G) try { cod = await codigo(G); } catch { cod = archivo(G); }
    ctx.hoja('Copia de la partida', `${G ? `<p>${ctx.esc(resumenDe(G))}.</p><h3>Guardar una copia</h3><div class="par"><button type="button" class="sec" id="cbaj">Descargar archivo</button><button type="button" class="sec" id="ccop">Copiar código</button></div><textarea id="ccod" readonly rows="3" aria-label="Código de la partida">${cod}</textarea><p class="nota">Las dos copias traen lo mismo. El código sirve para mandártelo por mail o WhatsApp y seguir en otro dispositivo.</p>` : ''}
      <h3>Cargar una copia</h3><label class="arch">Desde un archivo<input type="file" id="carc" accept=".json,.txt,application/json,text/plain"></label><textarea id="cpeg" rows="3" placeholder="O pegá acá el código" aria-label="Código para cargar"></textarea><button type="button" class="sec" id="ccar">Cargar</button>${A ? `<h3>Partida anterior</h3><p>${ctx.esc(resumenDe(A))}.</p><button type="button" class="sec" id="cant">Volver a esa partida</button>` : ''}<p id="cmsg" role="status"></p>`, [['Listo', ctx.cerrar]]);
    if (G) {
      $('#cbaj').onclick = () => { const u = URL.createObjectURL(new Blob([archivo(G)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `gran-premio-${G.anio}-fecha-${Math.min(G.nf, G.fecha + 1)}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4e3); ctx.alGuardar(); decir('Se pidió la descarga. Si no aparece el archivo, usá el código.'); };
      $('#ccop').onclick = async () => { let ok = false; const c = $('#ccod'); try { await navigator.clipboard.writeText(cod); ok = true; } catch { c.focus(); c.select(); try { ok = document.execCommand('copy'); } catch { } } if (ok) ctx.alGuardar(); decir(ok ? 'Código copiado. Pegalo en un lugar seguro.' : 'El navegador no permitió copiar: seleccioná el texto y copialo a mano.', !ok); };
    }
    const cargar = async t => { let N; try { N = await leerCopia(t); } catch (e) { decir(e.message, true); return; } const si = () => { ctx.poner(N); };
      if (!G) return si(); ctx.hoja('¿Cargar esta partida?', `<p>Vas a seguir con: <strong>${ctx.esc(resumenDe(N))}</strong>.</p><p>Tu partida actual (${ctx.esc(resumenDe(G))}) queda guardada como partida anterior y podés volver a ella desde esta misma pantalla.${A ? ' Reemplaza a la que hoy figura como anterior.' : ''}</p>`, [['Cargar partida', si], ['Volver', abrir]]); };
    $('#ccar').onclick = () => cargar($('#cpeg').value); $('#carc').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > LIM) return decir('El archivo es demasiado grande para ser una partida.', true); cargar(await f.text()); };
    if (A) $('#cant').onclick = () => ctx.poner(A);
  }
  return { abrir };
}
