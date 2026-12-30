// Controles: teclado, mando y pantalla táctil, con sus ajustes. Traduce todo a un solo formato para la simulación.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), $ = s => document.querySelector(s);

/** Acciones que se pueden cambiar de tecla, con las teclas de fábrica. */
export const ACCIONES = {
  izq: ['Doblar a la izquierda', ['ArrowLeft', 'KeyA']], der: ['Doblar a la derecha', ['ArrowRight', 'KeyD']], acel: ['Acelerar', ['ArrowUp', 'KeyW']], freno: ['Frenar', ['ArrowDown', 'KeyS']],
  impulso: ['Impulso de energía', ['Space', 'ShiftLeft']], baja: ['Bajar marcha', ['KeyQ', '']], sube: ['Subir marcha', ['KeyE', '']], atras: ['Volver atrás', ['KeyZ', 'Backspace']],
  box: ['Pedir boxes', ['KeyB', 'KeyP']], camara: ['Cámara', ['KeyC', '']], reponer: ['Reponer en la pista', ['KeyR', '']], sonido: ['Sonido', ['KeyM', '']],
};
const FIJAS = /^(Escape|Digit\d|F\d+|Tab|Meta.*|Alt.*|Control.*)$/; // no se pueden asignar
export const deFabrica = () => ({ sens: 3, suav: 3, frenos: 5, zona: 3, vibra: true, mueve: true, tac: 'volante', manual: false, atras: true, teclas: Object.fromEntries(Object.entries(ACCIONES).map(([k, v]) => [k, [...v[1]]])) });
/** Completa y corrige los ajustes guardados: si falta algo o no es válido, queda lo de fábrica. */
export function sanear(o) {
  const d = deFabrica(), r = { ...d }; if (!o || typeof o !== 'object') return r;
  for (const k of ['sens', 'suav', 'frenos', 'zona']) if (Number.isInteger(o[k]) && o[k] >= 1 && o[k] <= 5) r[k] = o[k];
  for (const k of ['vibra', 'mueve', 'manual', 'atras']) if (typeof o[k] === 'boolean') r[k] = o[k];
  if (['volante', 'botones', 'inclinar'].includes(o.tac)) r.tac = o.tac;
  for (const k in ACCIONES) { const t = o.teclas?.[k]; if (Array.isArray(t)) r.teclas[k] = [0, 1].map(i => typeof t[i] === 'string' && !FIJAS.test(t[i]) ? t[i] : ''); }
  return r;
}
/** Asigna una tecla. Si otra acción la usaba, la pierde. */
export function asignar(aj, accion, i, codigo) { if (codigo && FIJAS.test(codigo)) return false; if (codigo) for (const k in aj.teclas) aj.teclas[k] = aj.teclas[k].map(t => t === codigo ? '' : t); aj.teclas[accion][i] = codigo; return true; }
const NOMBRES = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Espacio', ShiftLeft: 'Shift izq.', ShiftRight: 'Shift der.', Backspace: 'Retroceso', Enter: 'Enter', NumpadEnter: 'Enter num.', Comma: ',', Period: '.', Semicolon: 'Ñ', Slash: '-', Minus: "'", Equal: '¿', CapsLock: 'Bloq Mayús' };
export const nombreTecla = c => !c ? 'Sin tecla' : NOMBRES[c] || (c.startsWith('Key') ? c.slice(3) : c.startsWith('Numpad') ? `Num ${c.slice(6)}` : c);

const EXPO = [1.9, 1.6, 1.35, 1.15, 1], RECORRIDO = [1.5, 1.25, 1, .8, .65], RESP = [.65, .82, 1, 1.25, 1.6], SUAVE = [1.7, 1.3, 1, .72, .5], FRENOS = [.6, .7, .8, .9, 1], ZONA = [.02, .05, .08, .13, .2];
/** Eje gradual: quita la zona muerta y hace más fino el centro del recorrido. Conserva el signo. */
export const eje = (x, zona, sens) => { const a = Math.abs(x); return a <= zona ? 0 : Math.sign(x) * Math.min(1, (a - zona) / (1 - zona)) ** EXPO[sens - 1]; };
/** Giro del teléfono como si fuera un volante (grados, positivo a la derecha) según cómo está la pantalla. */
export const giroTelefono = (beta, gamma, pantalla) => { const g = Math.PI / 180, y = Math.asin(Math.sin(beta * g)) / g, x = Math.asin(lim(Math.cos(beta * g) * Math.sin(gamma * g), -1, 1)) / g; return pantalla === 90 ? y : pantalla === 270 || pantalla === -90 ? -y : pantalla === 180 ? -x : x; };

/** hacer: { box, camara, reponer, sonido, pausa, goma(i), confirmar }. estado(): 'pista', 'pausa', etc. manejo(): si el usuario maneja. */
export function crearControles({ tactil, leer, guardar, hacer, estado, manejo, hoja, avisar }) {
  let aj = sanear(leer('gp26-controles')); const tec = {}, toc = {}, pend = { sube: 0, baja: 0 }; let vol = 0, grados = null, pidio = false, antes = [], pad = null, conPad = false, tVib = 0, escucha = null;
  const G = () => guardar('gp26-controles', aj), accion = c => { for (const k in aj.teclas) if (aj.teclas[k].includes(c)) return k; };
  const UNA = { box: 'box', camara: 'camara', reponer: 'reponer', sonido: 'sonido' };

  // ---------- Teclado ----------
  addEventListener('keydown', e => {
    if (escucha) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const f = escucha; escucha = null; f(e.code); return; }
    if (e.code === 'Escape') { if (estado() === 'pista') hacer.pausa(); return; }
    if (estado() !== 'pista') { if (capaAbierta()) { const k = accion(e.code); if (['izq', 'der', 'acel', 'freno'].includes(k)) tec[k] = true; } return; }
    if (!manejo()) return; const k = accion(e.code);
    if (k) { e.preventDefault(); tec[k] = true; if (e.repeat) return; if (k === 'sube' || k === 'baja') pend[k]++; else if (UNA[k]) hacer[UNA[k]](); }
    const g = /^Digit([1-5])$/.exec(e.code); if (g && !e.repeat) hacer.goma(+g[1] - 1);
  }, true);
  addEventListener('keyup', e => { const k = accion(e.code); if (k) tec[k] = false; });
  const soltar = () => { for (const k in tec) tec[k] = false; for (const k in toc) toc[k] = false; vol = 0; pend.sube = pend.baja = 0; pintarVolante(); };
  addEventListener('blur', soltar);
  const capaAbierta = () => !!$('#prueba');

  // ---------- Pantalla táctil ----------
  document.querySelectorAll('[data-m]').forEach(b => {
    const k = b.dataset.m, on = e => { e.preventDefault(); if (k === 'sube' || k === 'baja') pend[k]++; else toc[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } }, off = () => { toc[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, off); b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const zonaV = $('#volante'), aro = zonaV.querySelector('i'); let dedo = null, x0 = 0;
  const RADIO = 78; // píxeles de recorrido hasta el tope con sensibilidad media
  const pintarVolante = () => { aro.style.transform = `translateX(${vol * 52}px)`; zonaV.classList.toggle('on', dedo !== null); };
  zonaV.addEventListener('pointerdown', e => { if (dedo !== null) return; e.preventDefault(); dedo = e.pointerId; x0 = e.clientX; vol = 0; try { zonaV.setPointerCapture(dedo); } catch { } pintarVolante(); });
  zonaV.addEventListener('pointermove', e => { if (e.pointerId !== dedo) return; const R = RADIO * RECORRIDO[aj.sens - 1]; let d = e.clientX - x0; if (Math.abs(d) > R) { x0 = e.clientX - Math.sign(d) * R; d = Math.sign(d) * R; } vol = d / R; pintarVolante(); }); // el centro sigue al dedo: volver siempre responde enseguida
  for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) zonaV.addEventListener(q, e => { if (e.pointerId !== dedo) return; dedo = null; vol = 0; pintarVolante(); });
  zonaV.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- Inclinar el teléfono ----------
  const oir = e => { if (e.beta == null) return; const nuevo = grados === null; grados = giroTelefono(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0); if (nuevo) vestir(); };
  /** iPhone pide permiso y solo lo acepta dentro de un toque, así que se llama desde los botones. */
  async function sensor() { if (aj.tac !== 'inclinar' || pidio) return; pidio = true; try { const D = window.DeviceOrientationEvent; if (D?.requestPermission && await D.requestPermission() !== 'granted') return; addEventListener('deviceorientation', oir); } catch { } }
  addEventListener('click', sensor);

  // ---------- Mando ----------
  const mandoFisico = () => { try { return [...(navigator.getGamepads?.() || [])].find(p => p && p.connected) || null; } catch { return null; } };
  const valor = i => pad.buttons[i]?.value || 0;
  function leerMando(m) {
    pad = mandoFisico(); if (!pad) { antes = []; conPad = false; return; }
    const x = eje(pad.axes[0] || 0, ZONA[aj.zona - 1], aj.sens), cruz = valor(14) - valor(15), f = i => valor(i) > .5 && !antes[i];
    if (x) { m.dir = -x; m.analogico = true; } else if (cruz) m.dir = cruz;
    m.acel = Math.max(m.acel, valor(7)); m.freno = Math.max(m.freno, valor(6)); m.impulso ||= valor(0) > .5; m.atras ||= valor(1) > .5; if (x || valor(7) > .1 || valor(6) > .1) conPad = true;
    if (estado() === 'pista' && manejo() && antes.length) { if (f(2)) hacer.box(); if (f(3)) hacer.camara(); if (f(8)) hacer.reponer(); if (f(5)) pend.sube++; if (f(4)) pend.baja++; if (f(9)) hacer.pausa(); }
    else if (estado() === 'pausa' && antes.length && (f(9) || f(0))) hacer.confirmar();
    antes = pad.buttons.map(b => b.value > .5);
  }
  /** Lo que el usuario pide ahora mismo. dir: positivo a la izquierda. */
  function mando() {
    const q = k => !!(tec[k] || toc[k]), m = { dir: (q('izq') ? 1 : 0) - (q('der') ? 1 : 0), acel: q('acel') ? 1 : 0, freno: q('freno') ? 1 : 0, impulso: q('impulso'), atras: q('atras'), analogico: false, resp: RESP[aj.sens - 1], suave: SUAVE[aj.suav - 1], frenos: FRENOS[aj.frenos - 1] };
    if (!m.dir && vol) { m.dir = -eje(vol, .03, aj.sens); m.analogico = true; }
    else if (!m.dir && aj.tac === 'inclinar' && grados !== null) { m.dir = -eje(lim(grados / (26 * RECORRIDO[aj.sens - 1]), -1, 1), .06, aj.sens); m.analogico = true; }
    leerMando(m); m.sube = pend.sube; m.baja = pend.baja; return m;
  }
  /** La simulación ya usó los cambios de marcha pedidos. */
  const usado = m => { pend.sube = pend.baja = m.sube = m.baja = 0; };

  /** Vibración del mando o del teléfono: pianos, límite de agarre, bloqueo y golpes. fuerza y seco (golpe) de 0 a 1. */
  function vibrar(fuerza, golpe = 0) {
    if (!aj.vibra) return; const t = performance.now(), F = Math.max(fuerza, golpe); if (F < .08 || !golpe && t < tVib) return; tVib = t + (golpe ? 220 : 70);
    try {
      if (pad && conPad) pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: golpe ? 220 : 90, strongMagnitude: lim(golpe || fuerza * .5, 0, 1), weakMagnitude: lim(fuerza, 0, 1) })?.catch?.(() => { });
      else if (tactil && (golpe > .2 || fuerza > .35)) { navigator.vibrate?.(golpe ? 60 : 18); if (!golpe) tVib = t + 130; }
    } catch { }
  }

  // ---------- Pantalla de ajustes ----------
  /** Muestra en la pista solo los botones que corresponden al modo elegido. */
  function vestir() {
    const t = $('#tactil'), gira = aj.tac === 'inclinar' && grados !== null; t.dataset.tac = gira ? 'inclinar' : aj.tac === 'botones' ? 'botones' : 'volante'; t.classList.toggle('man', aj.manual);
  }
  function largada() { soltar(); vestir(); if (tactil && aj.tac === 'inclinar') { sensor(); setTimeout(() => { if (grados === null && estado() === 'pista' && manejo()) avisar('El teléfono no informa la inclinación: usá el volante en pantalla'); }, 1500); } }
  function pantalla(volver, aviso = '') {
    const cinco = (k, a, b) => `<div class="seg cinco">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-aj="${k}" data-v="${n}" aria-pressed="${aj[k] === n}" aria-label="${n} de 5">${n}</button>`).join('')}</div><p class="nota ext"><span>1: ${a}</span><span>5: ${b}</span></p>`, op = (k, L) => `<div class="seg">${L.map(([v, t]) => `<button type="button" data-aj="${k}" data-v='${JSON.stringify(v)}' aria-pressed="${aj[k] === v}">${t}</button>`).join('')}</div>`, tocar = tactil || navigator.maxTouchPoints > 0;
    hoja('Controles', `${aviso ? `<p class="ojo">${aviso}</p>` : ''}
      <h3>Probalos acá</h3><div id="prueba"><span>Volante</span><div class="medio"><b data-p="dir"></b></div><span>Acelerador</span><div class="barra"><b data-p="acel"></b></div><span>Freno</span><div class="barra"><b data-p="freno"></b></div></div><p class="nota" id="hayPad"></p>
      <h3>Sensibilidad del volante</h3>${cinco('sens', 'más fino', 'más rápido')}
      <h3>Suavidad</h3>${cinco('suav', 'directo', 'más suave')}
      <h3>Fuerza de los frenos</h3>${cinco('frenos', 'suave', 'a fondo')}<p class="nota">Sin ABS, un valor más bajo evita que las ruedas se bloqueen.</p>
      <h3>Cambios</h3>${op('manual', [[false, 'Automáticos'], [true, 'Manuales']])}<p class="nota">Manuales: ${nombreTecla(aj.teclas.baja.find(Boolean))} baja y ${nombreTecla(aj.teclas.sube.find(Boolean))} sube. En el mando, LB y RB. Si pasás de vueltas, el motor deja de empujar. Se aplica desde la próxima salida a pista.</p>
      <h3>Volver atrás después de un error</h3>${op('atras', [[true, 'Sí'], [false, 'No']])}<p class="nota">Mantené ${nombreTecla(aj.teclas.atras.find(Boolean))} (B en el mando) y la carrera retrocede hasta 10 segundos. No está en el modo carrera.</p>
      ${tocar ? `<h3>Dirección en pantalla táctil</h3>${op('tac', [['volante', 'Deslizar'], ['botones', 'Botones'], ['inclinar', 'Inclinar']])}<p class="nota">Deslizar: apoyá el pulgar izquierdo donde quieras y movelo. Inclinar: girá el teléfono como un volante.</p>` : ''}
      <h3>Mando: zona muerta de la palanca</h3>${cinco('zona', 'mínima', 'amplia')}<p class="nota">Subila si el auto se va solo hacia un lado.</p>
      <h3>Señales</h3><div class="seg"><button type="button" data-aj="vibra" data-v="${!aj.vibra}" aria-pressed="${aj.vibra}">Vibración</button><button type="button" data-aj="mueve" data-v="${!aj.mueve}" aria-pressed="${aj.mueve}">Movimiento de cámara</button></div>
      <h3>Teclas</h3><table class="tec">${Object.entries(ACCIONES).map(([k, [t]]) => `<tr><td>${t}</td><td>${[0, 1].map(i => `<button type="button" class="tecla" data-tecla="${k}" data-i2="${i}" aria-label="${t}, tecla ${i + 1}: ${nombreTecla(aj.teclas[k][i])}">${aj.teclas[k][i] ? nombreTecla(aj.teclas[k][i]) : '+'}</button>`).join('')}</td></tr>`).join('')}<tr><td>Elegir goma</td><td><kbd>1</kbd> a <kbd>5</kbd></td></tr><tr><td>Pausa</td><td><kbd>Esc</kbd></td></tr></table><p class="nota">Tocá una tecla de la lista y apretá la nueva. Con Retroceso queda vacía.</p>
      <h3>Botones del mando</h3><table class="tec">${[['Palanca izquierda o cruz', 'Doblar'], ['RT y LT', 'Acelerar y frenar'], ['A', 'Impulso'], ['B', 'Volver atrás'], ['X', 'Boxes'], ['Y', 'Cámara'], ['LB y RB', 'Bajar y subir marcha'], ['Select', 'Reponer'], ['Start', 'Pausa']].map(([a, b]) => `<tr><td>${b}</td><td>${a}</td></tr>`).join('')}</table>
      <p class="nota">Largada: acelerá justo cuando se apagan las luces. Si ya venías acelerando, las ruedas patinan. En boxes el auto se maneja solo.</p>
      <p class="nota"><button type="button" class="sec" id="fabrica">Volver a los valores de fábrica</button></p>
      <p class="nota">Juego de aficionados, no oficial. Trazados: Tomislav Bacinger, f1-circuits (MIT). Edificios, calles y vegetación: © colaboradores de OpenStreetMap y Overture Maps Foundation (ODbL). Relieve: Terrain Tiles de Mapzen (SRTM, GMTED y otras fuentes públicas).</p>`, [['Listo', () => { escucha = null; soltar(); volver(); }]]);
    const C = $('#capa .cuerpo'), otra = (f, sel) => { const top = C.scrollTop; const av = f(); G(); vestir(); pantalla(volver, av || ''); const N = $('#capa .cuerpo'); N.scrollTop = av ? 0 : top; $(`#capa ${sel}`)?.focus({ preventScroll: true }); };
    C.querySelectorAll('[data-aj]').forEach(b => b.onclick = () => otra(() => { aj[b.dataset.aj] = JSON.parse(b.dataset.v); if (b.dataset.aj === 'tac') { pidio = false; sensor(); } }, `[data-aj="${b.dataset.aj}"][aria-pressed="true"]`));
    C.querySelectorAll('[data-tecla]').forEach(b => b.onclick = () => { C.querySelectorAll('.tecla.on').forEach(x => { x.classList.remove('on'); x.textContent = x.dataset.t; }); b.dataset.t = b.textContent; b.classList.add('on'); b.textContent = 'Apretá…'; const k = b.dataset.tecla, i = +b.dataset.i2; escucha = c => otra(() => { if (c === 'Escape') return ''; if (c === 'Backspace') { asignar(aj, k, i, ''); return ''; } if (!asignar(aj, k, i, c)) return 'Esa tecla está reservada. Elegí otra.'; }, `[data-tecla="${k}"][data-i2="${i}"]`); });
    $('#fabrica').onclick = () => otra(() => { aj = deFabrica(); }, '#fabrica');
    const id = requestAnimationFrame(function ver() { const P = $('#prueba'); if (!P || !C.isConnected) return; const m = mando(); usado(m); P.querySelector('[data-p=dir]').style.transform = `translateX(${-m.dir * 50}%)`; for (const k of ['acel', 'freno']) P.querySelector(`[data-p=${k}]`).style.transform = `scaleX(${m[k]})`; $('#hayPad').textContent = pad ? `Mando conectado: ${pad.id.replace(/\s*\(.*$/, '').slice(0, 40)}.` : 'Mové el volante o apretá los pedales. Si usás un mando, apretá un botón para que aparezca.'; requestAnimationFrame(ver); }); void id;
  }
  vestir();
  return { mando, usado, vibrar, pantalla, largada, soltar, sondear: () => { const m = {}; leerMando(m); }, get aj() { return aj; } };
}
