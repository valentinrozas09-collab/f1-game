import * as THREE from '../vendor/three.module.min.js';
import { EQUIPOS, CIRCUITOS, GOMAS, PUNTOS, DIFICULTAD } from './data.js';
import { TRAZADOS } from './circuits-data.js';
import { crearPista, curvas, MU } from './track.js';
import { Auto, Carrera, vueltaSola, mejorGoma, esSeco, MARCHAS, marchaDe } from './sim.js';
import { crearMundo, esNoche } from './world3d.js';
import { crearAuto } from './car3d.js';
import { crearPost } from './efectos.js';
import * as son from './audio.js';
import * as ges from './gestion.js';
import { crearOficina } from './oficina.js';
import { crearMuro, CAMARAS } from './muro.js';
import { crearCopia } from './partida.js';
import { crearControles } from './controles.js';
import { traerRamas, traerVentanas } from './texturas.js';

const $ = s => document.querySelector(s), menu = $('#menu'), hud = $('#hud'), capa = $('#capa'), ofi = $('#oficina'), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mod = (a, n) => ((a % n) + n) % n, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (x, a, b) => Math.max(a, Math.min(b, x));
const fT = t => !t ? '–' : `${Math.floor(t / 60)}:${(Math.floor(t % 60 * 1000) / 1000).toFixed(3).padStart(6, '0')}`;
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, leer = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const tactil = matchMedia('(pointer:coarse)').matches;

// ---------- Estado ----------
const ORIG = ['suzuka', 'monaco', 'monza', 'interlagos', 'vegas'], CALENDARIOS = { 5: ORIG, 12: ['melbourne', 'suzuka', 'bahrein', 'monaco', 'barcelona', 'silverstone', 'spa', 'monza', 'singapur', 'austin', 'interlagos', 'yas'], 24: CIRCUITOS.map(c => c.id) };
// Ayudas de manejo por nivel: 0 nada, 1 poca, 2 mucha.
const AYUDA0 = { freno: tactil ? 2 : 1, direccion: 2, acelerador: tactil ? 2 : 0, linea: 2, traccion: 2 };
const cfg = Object.assign({ eq: 5, pi: 1, cir: 'suzuka', fechas: 5, modo: 'rapida', vueltas: 5, dif: 'normal', clima: 'azar', largada: 'clasificar', danos: true, ...AYUDA0, grafica: 'auto', cartel: true, tabla: 'cerca', gEq: 5, exig: 'media', gVueltas: 10, mia: { nombre: 'Escudería propia', c1: '#1f2a44', c2: '#f2c230', c3: '#ffffff' } }, leer('gp26-opciones'));
{ const antes = { freno: tactil, direccion: true, acelerador: tactil, linea: true, traccion: true }; for (const k in AYUDA0) if (typeof cfg[k] === 'boolean') cfg[k] = cfg[k] === antes[k] ? AYUDA0[k] : cfg[k] ? 2 : 0; else if (![0, 1, 2].includes(cfg[k])) cfg[k] = AYUDA0[k]; } // antes eran sí o no: lo que estaba de fábrica toma el valor nuevo y lo elegido se respeta
if (!EQUIPOS[cfg.eq]) cfg.eq = 0; if (typeof cfg.cir === 'number') cfg.cir = ORIG[cfg.cir]; // antes se guardaba el orden de los cinco primeros circuitos
const circ = id => CIRCUITOS.find(c => c.id === id); if (!circ(cfg.cir)) cfg.cir = 'suzuka';
let G = ges.migrar(leer('gp26-gestion')); // partida del modo carrera; las de versiones anteriores se ponen al día
let camp = leer('gp26-campeonato'); if (camp && !camp.cal) camp.cal = ORIG;
let paso = 0, ses = null, estado = 'menu', camara = 0;

// ---------- Render ----------
const ren = new THREE.WebGLRenderer({ canvas: $('#lienzo'), antialias: true, powerPreference: 'high-performance' });
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
let prMax = Math.min(devicePixelRatio || 1, tactil ? 1.6 : 2), pr = prMax; ren.setPixelRatio(pr);
// nivel 2: posproceso y sombras; 1: solo sombras; 0: liviano. En automático baja solo si la placa no alcanza.
let nivel = 0; const post = crearPost(ren), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, elegirNivel = () => cfg.grafica === 'alta' ? 2 : cfg.grafica === 'baja' ? 0 : tactil ? 0 : Math.min(2, leer('gp26-nivel') ?? 2);
function pintar(E, vel = 0) { const no = !!ses && esNoche(ses.c); ren.toneMappingExposure = no ? 1.15 : 1.02; if (nivel === 2) post.render(E, cam, quieto ? 0 : vel, no ? .55 : .3, no ? 1 : 1.6); else ren.render(E, cam); }
const cam = new THREE.PerspectiveCamera(62, 1, .3, 5200);
const medir = () => { ren.setSize(innerWidth, innerHeight, false); }; addEventListener('resize', medir); medir();

// Exhibidor del menú
const exh = new THREE.Scene(); exh.add(new THREE.HemisphereLight('#ffffff', '#667077', 1)); const foco = new THREE.DirectionalLight('#fff', 3.4); foco.position.set(3, 6, 4); exh.add(foco); const contra = new THREE.DirectionalLight('#fff', 1.6); contra.position.set(-5, 3, -4); exh.add(contra);
const piso = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .16 })); exh.add(piso);
{ const e = new THREE.Scene(); e.background = new THREE.Color('#30343a'); for (const [x, y, z, w, h, k] of [[0, 6, 0, 9, 5, 9], [-7, 3, 3, 1, 5, 5], [7, 3, -2, 1, 5, 4], [0, 2.5, 8, 8, 1.4, 5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, y === 6 ? .1 : h, y === 6 ? h : .2 + (w === 1 ? 6 : 0)), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); e.add(m); } const pm = new THREE.PMREMGenerator(ren); exh.environment = pm.fromScene(e, .03).texture; exh.environmentIntensity = .8; pm.dispose(); }
let autoExh = null, claveExh = '';
const lum = c => new THREE.Color(c).getHSL({}).l, idMia = m => `mia-${m.c1}${m.c2}${m.c3}-${m.nombre}`, miEquipo = () => ({ ...cfg.mia, id: idMia(cfg.mia), color: [cfg.mia.c1, cfg.mia.c2].find(c => lum(c) < .5) || '#3a4148' });
function exhibir() {
  let e = EQUIPOS[cfg.eq], p = e.pilotos[cfg.pi]; if (estado === 'oficina' && G) { e = { ...G.equipos[G.mi], marcas: ges.marcasAuto(G) }; p = G.pilotos[e.pilotos[0]]; } else if (cfg.modo === 'gestion') { e = cfg.gEq < 0 ? miEquipo() : EQUIPOS[cfg.gEq]; p = e.pilotos?.[0] || { num: 26, a: '' }; }
  const k = e.id + p.num + (e.marcas || ''); document.documentElement.style.setProperty('--eq', e.color); exh.background = new THREE.Color(e.color);
  if (k === claveExh) return; claveExh = k; if (autoExh) exh.remove(autoExh); autoExh = crearAuto(e, p, GOMAS.blando.color, false, false, elegirNivel() < 2); exh.add(autoExh);
}

// ---------- Menú ----------
const silueta = id => { const p = TRAZADOS[id], xs = p.map(q => q[0]), ys = p.map(q => -q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = Math.min(94 / w, 68 / h); return `<svg viewBox="0 0 104 78" aria-hidden="true"><path style="stroke-width:3" d="M${p.map(q => `${((q[0] - x0) * s + (104 - w * s) / 2).toFixed(1)} ${((-q[1] - y0) * s + (78 - h * s) / 2).toFixed(1)}`).join('L')}Z"/></svg>`; };
const seg = (campo, ops) => `<div class="seg">${ops.map(([v, t]) => `<button type="button" data-c="${campo}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[campo] === v}">${t}</button>`).join('')}</div>`;
const AYUDAS = {
  freno: ['Freno', ['Frenás vos', 'Frena solo si llegás muy pasado', 'Frena solo antes de cada curva']], direccion: ['Dirección', ['Doblás vos', 'Acompaña un poco el giro', 'Acompaña el giro y te mantiene en la pista']],
  acelerador: ['Acelerador', ['Acelerás vos', 'Levanta el pie si llegás pasado', 'Siempre a fondo']], traccion: ['Tracción y ABS', ['Las ruedas patinan y se bloquean', 'Deja patinar un poco', 'Evita que patinen o se bloqueen']],
  linea: ['Trazada', ['No se dibuja', 'Solo donde hay que frenar', 'Completa: roja donde vas muy rápido']],
};
const segAyudas = () => `<h3>Ayudas de manejo</h3><div class="ayus">${Object.entries(AYUDAS).map(([k, [t, D]]) => `<div><b>${t}</b><span>${D[cfg[k]]}</span><div class="seg">${['Nada', 'Poca', 'Mucha'].map((q, v) => `<button type="button" data-c="${k}" data-v="${v}" aria-pressed="${cfg[k] === v}" aria-label="${t}: ${q.toLowerCase()}">${q}</button>`).join('')}</div></div>`).join('')}</div><p class="nota">Teclas, sensibilidad, cambios manuales y opciones del celular: <button type="button" class="enlace" data-ctl>Controles</button></p>`;
function menuGestion() {
  const m = cfg.mia, modos = seg('modo', [['rapida', 'Carrera rápida'], ['campeonato', 'Campeonato'], ['gestion', 'Modo carrera']]);
  if (G) { const e = G.equipos[G.mi]; return `<h3>Modo</h3>${modos}<h3>Tu carrera en curso</h3><p>Dirigís <strong>${esc(e.nombre)}</strong>. Temporada ${G.anio}, fecha ${Math.min(G.nf, G.fecha + 1)} de ${G.nf}. Caja: US$ ${G.caja.toLocaleString('es-AR', { maximumFractionDigits: 1 })} M.</p><p class="nota">Se guarda sola en este navegador después de cada decisión.</p><p class="nota"><button type="button" class="sec" id="gcopia">Copia de la partida</button> <button type="button" class="sec" id="gnueva">Empezar otra</button></p>`; }
  return `<h3>Modo</h3>${modos}<p class="nota">Dirigís una escudería durante varias temporadas de ${ges.FECHAS} fechas: desarrollás el auto, contratás pilotos y patrocinadores, y cuidás las cuentas. En cada fecha elegís si manejás uno de tus autos, si dirigís la carrera desde el muro o si vas directo al resultado.</p><p class="nota"><button type="button" class="sec" id="gcopia">Cargar una copia</button></p>
      <h3>Escudería</h3><div class="eqs">${EQUIPOS.map((q, i) => `<button type="button" data-c="gEq" data-v="${i}" aria-pressed="${i === cfg.gEq}"><i style="background:${q.color}"></i>${q.nombre}</button>`).join('')}<button type="button" data-c="gEq" data-v="-1" aria-pressed="${cfg.gEq < 0}"><i style="background:linear-gradient(${m.c1} 50%,${m.c2} 50%)"></i>Crear la mía</button></div>
      ${cfg.gEq < 0 ? `<div class="mia"><label>Nombre<input type="text" maxlength="18" data-mia="nombre" value="${esc(m.nombre)}"></label>${[['c1', 'Color principal'], ['c2', 'Secundario'], ['c3', 'Detalles']].map(([k, t]) => `<label>${t}<input type="color" data-mia="${k}" value="${m[k]}"></label>`).join('')}</div><p class="nota">Entrás como equipo número 12, con el auto más lento, dos pilotos poco conocidos y US$ 110 M de capital. Los pilotos se cambian en la oficina.</p>` : ''}
      <h3>Exigencia</h3>${seg('exig', Object.entries(ges.EXIGENCIA).map(([k, v]) => [k, v.n]))}<p class="nota">Cambia la caja inicial, cuánto mejoran los rivales y qué te pide el directorio.</p>
      <h3>Vueltas por Gran Premio</h3>${seg('gVueltas', [[6, '6'], [10, '10'], [15, '15']])}<p class="nota">Desde el muro podés acelerar el tiempo hasta 16 veces.</p>
      <h3>Gráficos</h3>${seg('grafica', [['auto', 'Automático'], ['alta', 'Alta'], ['baja', 'Baja']])}`;
}
function pintarMenu() {
  exhibir(); const e = EQUIPOS[cfg.eq], ch = cfg.modo === 'campeonato', top = menu.querySelector('.cuerpo')?.scrollTop || 0, foc = document.activeElement?.dataset;
  const ge = cfg.modo === 'gestion'; if (ge) paso = 0;
  const cont = [
    () => ge ? menuGestion() : `<h3>Modo</h3>${seg('modo', [['rapida', 'Carrera rápida'], ['campeonato', 'Campeonato'], ['gestion', 'Modo carrera']])}
      ${ch && camp ? `<p class="nota">Tenés un campeonato en curso con ${EQUIPOS[camp.eq].nombre}: fecha ${camp.ronda + 1} de ${camp.cal.length}. <button type="button" class="sec" id="seguir">Continuar</button></p>` : ''}
      <h3>Equipo</h3><div class="eqs">${EQUIPOS.map((q, i) => `<button type="button" data-c="eq" data-v="${i}" aria-pressed="${i === cfg.eq}"><i style="background:${q.color}"></i>${q.nombre}</button>`).join('')}</div>
      <h3>Piloto</h3><div class="seg pil">${e.pilotos.map((p, i) => `<button type="button" data-c="pi" data-v="${i}" aria-pressed="${i === cfg.pi}"><b>${p.num}</b>${p.n}</button>`).join('')}</div>
      <div class="fic"><span>Motor</span><div><i style="width:${lim((e.motor - .93) / .07, .05, 1) * 100}%"></i></div><span>Carga aerodinámica</span><div><i style="width:${lim((e.carga - .86) / .14, .05, 1) * 100}%"></i></div></div>`,
    () => `${ch ? `<h3>Fechas del campeonato</h3>${seg('fechas', [[5, '5'], [12, '12'], [24, '24']])}<h3>Calendario</h3>` : '<h3>Circuito</h3>'}<div class="cirs">${(ch ? CALENDARIOS[cfg.fechas].map(circ) : CIRCUITOS).map((c, i) => `<button type="button" data-c="cir" data-v='"${c.id}"' ${ch ? '' : `aria-pressed="${c.id === cfg.cir}"`}>${silueta(c.id)}<div><strong>${ch ? i + 1 + '. ' : ''}${c.nombre}</strong><span>${(c.largo / 1000).toLocaleString('es-AR', { minimumFractionDigits: 3 })} km, ${c.curvas} curvas. ${c.nota}</span></div></button>`).join('')}</div>`,
    () => `<h3>Vueltas</h3>${seg('vueltas', [[3, '3'], [5, '5'], [8, '8'], [12, '12']])}<p class="nota">Con 5 o más en seco hay que usar dos compuestos, así que se para en boxes al menos una vez.</p>
      <h3>Dificultad de los rivales</h3>${seg('dif', Object.entries(DIFICULTAD).map(([k, v]) => [k, v.nombre]))}
      <h3>Clima</h3>${seg('clima', [['azar', 'Al azar'], ['seco', 'Seco'], ['variable', 'Variable'], ['lluvia', 'Lluvia']])}
      ${ch ? '' : `<h3>Puesto de largada</h3>${seg('largada', [['clasificar', 'Clasificar'], ['auto', 'Según el auto'], ['ultimo', 'Último']])}`}
      <h3>Daños</h3>${seg('danos', [[true, 'Sí'], [false, 'No']])}
      ${segAyudas()}
      <h3>Gráficos</h3>${seg('grafica', [['auto', 'Automático'], ['alta', 'Alta'], ['baja', 'Baja']])}<p class="nota">Alta suma sombras, reflejos, pasto tupido y más público. Automático baja la calidad si el equipo no llega.</p>
      <h3>Tabla de posiciones</h3>${seg('tabla', [['cerca', 'Solo los cercanos'], ['todos', 'Todos']])}
      <h3>Cartel de la próxima curva</h3>${seg('cartel', [[true, 'Sí'], [false, 'No']])}`,
  ];
  menu.innerHTML = `<header><h1>Gran Premio 2026</h1><p>Elegí tu equipo y salí a correr.</p></header>
    <nav class="pasos" ${ge ? 'hidden' : ''}>${['Equipo', 'Circuito', 'Carrera'].map((t, i) => `<button type="button" data-paso="${i}" ${i === paso ? 'aria-current="step"' : ''}>${t}</button>`).join('')}</nav>
    <div class="cuerpo">${cont[paso]()}</div>
    <div class="pie">${paso ? '<button type="button" class="sec" id="atras">Volver</button>' : '<button type="button" class="sec" id="ayuda">Controles</button>'}<button type="button" class="prin" id="sig">${ge ? (G ? 'Continuar mi carrera' : 'Empezar mi carrera') : paso < 2 ? 'Continuar' : ch ? 'Empezar campeonato' : cfg.largada === 'clasificar' ? 'Ir a clasificación' : 'Ir a la carrera'}</button></div>`;
  menu.querySelector('.cuerpo').scrollTop = top; if (foc?.c) menu.querySelector(`[data-c="${foc.c}"][data-v='${foc.v}']`)?.focus();
}
menu.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; son.iniciarAudio();
  if (b.dataset.c) { if (b.dataset.c === 'cir' && cfg.modo === 'campeonato') return; if (b.dataset.c === 'grafica') guardar('gp26-nivel', null); cfg[b.dataset.c] = JSON.parse(b.dataset.v); guardar('gp26-opciones', cfg); pintarMenu(); }
  else if (b.dataset.paso) { paso = +b.dataset.paso; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; }
  else if (b.id === 'atras') { paso--; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; }
  else if (b.id === 'ayuda' || 'ctl' in b.dataset) controles(() => { capa.hidden = true; });
  else if (b.id === 'seguir') evento();
  else if (b.id === 'gcopia') copia.abrir();
  else if (b.id === 'gnueva') hoja('¿Empezar otra carrera?', '<p>Tu partida actual queda como partida anterior. Podés volver a ella desde «Cargar una copia», mientras no la reemplace otra.</p>', [['Empezar otra', () => { capa.hidden = true; guardar('gp26-anterior', G); borrarGestion(); }], ['Volver', () => { capa.hidden = true; }]]);
  else if (b.id === 'sig' && cfg.modo === 'gestion') {
    if (!G) { const m = miEquipo(); G = ges.crear({ eq: cfg.gEq < 0 ? null : cfg.gEq, propia: { ...m, nombre: m.nombre.trim() || 'Escudería propia' }, exigencia: cfg.exig, vueltas: cfg.gVueltas }); guardar('gp26-gestion', G); oficina.ir('resumen'); }
    abrirOficina();
  }
  else if (b.id === 'sig') {
    if (paso < 2) { paso++; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; return; }
    if (cfg.modo === 'campeonato') {
      const nuevo = () => { camp = { eq: cfg.eq, pi: cfg.pi, cal: CALENDARIOS[cfg.fechas], ronda: 0, pts: {}, vueltas: cfg.vueltas, dif: cfg.dif }; guardar('gp26-campeonato', camp); evento(); };
      if (camp) hoja('¿Empezar de nuevo?', `Se borra el campeonato en curso (fecha ${camp.ronda + 1} de ${camp.cal.length}).`, [['Empezar de nuevo', nuevo], ['Volver', () => { capa.hidden = true; }]]); else nuevo();
    } else evento();
  }
});
menu.addEventListener('change', ev => { const k = ev.target.dataset.mia; if (!k) return; cfg.mia = { ...cfg.mia, [k]: k === 'nombre' ? ev.target.value.slice(0, 18) : ev.target.value }; guardar('gp26-opciones', cfg); pintarMenu(); });
function hoja(tit, cuerpo, bots, sub = '') {
  capa.innerHTML = `<div class="hoja" role="dialog" aria-label="${tit}"><header><h2>${tit}</h2>${sub ? `<p>${sub}</p>` : ''}</header><div class="cuerpo">${cuerpo}</div><div class="pie">${bots.map((b, i) => `<button type="button" class="${i ? 'sec' : 'prin'}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
  capa.hidden = false; capa.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { son.iniciarAudio(); bots[b.dataset.i][1](); }); capa.querySelector('.prin')?.focus({ preventScroll: true });
}
const controles = volver => ctl.pantalla(volver);

// ---------- Fin de semana: clasificación -> carrera -> resultados ----------
const esperar = () => Promise.all([new Promise(r => setTimeout(r, 40)), elegirNivel() && Promise.all([traerRamas(), traerVentanas()])]); // las fotos de árboles y ventanas hacen falta antes de armar el circuito
async function evento() {
  const ch = cfg.modo === 'campeonato', o = ch ? camp : cfg, c = circ(ch ? camp.cal[camp.ronda] : cfg.cir);
  if (ch) { cfg.eq = camp.eq; cfg.pi = camp.pi; exhibir(); }
  hoja(c.gp, 'Preparando el circuito…', [], c.lugar); await esperar();
  let clima = cfg.clima; if (clima === 'azar') clima = Math.random() < c.lluvia ? (Math.random() < .6 ? 'variable' : 'lluvia') : 'seco';
  cerrar(); let mapa = null; try { const r = await fetch(`mapas/${c.id}.json`); if (r.ok) mapa = await r.json(); } catch { } // sin mapa se corre igual, con escenario mínimo
  const P = crearPista(c, mapa);
  ses = { P, mapa, c, ch, clima, vueltas: o.vueltas, dif: o.dif, autos: EQUIPOS.flatMap((e, i) => e.pilotos.map((p, j) => { const a = new Auto(e, p, i); a.jugador = i === cfg.eq && j === cfg.pi; return a; })) };
  menu.hidden = true;
  if (ch || cfg.largada === 'clasificar') {
    const op = { dificultad: o.dif }; ses.tq = new Map(); ses.aguaQ = clima === 'lluvia' ? .85 : 0;
    for (const a of ses.autos) if (!a.jugador) ses.tq.set(a.piloto.num, vueltaSola(P, a.equipo, a.piloto, op, ses.aguaQ));
    armarMundo(); hoja('Clasificación', `<p>Tenés dos vueltas lanzadas. La mejor define tu puesto de largada. Salirte de la pista con ventaja anula la vuelta.</p><p class="nota">El auto ya viene rodando: tomá la última parte del circuito para llegar rápido a la meta.</p>`, [['Salir a pista', clasificar], ['Saltear', () => { ses.tq.set(yo().piloto.num, vueltaSola(P, yo().equipo, yo().piloto, op, ses.aguaQ)); previa(); }], ['Menú', alMenu]], `${c.gp}. ${ses.aguaQ ? 'Pista mojada' : 'Pista seca'}`);
  } else { armarMundo(); previa(); }
}
const yo = () => ses.muro ? ses.foco : ses.autos.find(a => a.jugador);
const ayudas = () => ({ freno: cfg.freno, direccion: cfg.direccion, acelerador: cfg.acelerador, traccion: cfg.traccion });
function armarMundo() {
  nivel = elegirNivel(); ses.mundo = crearMundo(ses.P, ses.mapa, ren, { lluvia: ses.clima === 'lluvia', bajo: !nivel, trazada: cfg.linea }); ses.mundo.escena.userData.garajes(ses.equipos || EQUIPOS);
  ses.m3 = new Map(); for (const a of ses.autos) { const g = crearAuto(a.equipo, a.piloto, GOMAS.blando.color, !nivel, a.jugador || a.mio, nivel < 2); g.visible = false; ses.mundo.escena.add(g); ses.m3.set(a, g); } prepararMapa(); 
}
function nuevosAutos() { // autos limpios que conservan su modelo 3D
  const v = ses.autos, m3 = new Map(); ses.autos = v.map(a => { const b = new Auto(a.equipo, a.piloto, a.ei); b.jugador = a.jugador; b.mio = a.mio; m3.set(b, ses.m3.get(a)); return b; }); ses.m3 = m3;
}
function clasificar() {
  ofi.hidden = true;   nuevosAutos(); const a = yo(); a.riel = false; a.goma = ses.aguaQ ? mejorGoma(ses.aguaQ) : 'blando';
  ses.car = new Carrera(ses.P, [a], { vueltas: 2, dificultad: ses.dif, clima: 'seco', danos: false, modo: 'clasificacion', ayudas: ayudas(), manual: ctl.aj.manual }); ses.car.agua = ses.car.lluvia = ses.aguaQ;
  ses.car.lanzada(a, Math.min(700, ses.P.L * .16), 60); ses.tipo = 'q'; correr(); avisar('Vuelta de aproximación');
}
function previa() {
  estado = 'espera'; ses.car = null; hud.hidden = true; son.silencio(); nuevosAutos(); const ju = yo(), base = a => (a.equipo.carga * .6 + a.equipo.motor * .4) * a.piloto.nivel;
  let ord;
  if (ses.tq) ord = ses.autos.slice().sort((a, b) => (ses.tq.get(a.piloto.num) || 1e6) - (ses.tq.get(b.piloto.num) || 1e6));
  else { const r = new Map(ses.autos.map(a => [a, base(a) + (Math.random() - .5) * .012])); ord = ses.autos.slice().sort((a, b) => r.get(b) - r.get(a)); if (cfg.largada === 'ultimo') ord = ord.filter(a => a !== ju).concat(ju); }
  ses.ord = ord; const moj = ses.clima === 'lluvia', sug = moj ? 'lluvia' : 'medio'; ju.goma = sug;
  const fila = (a, i) => `<tr class="${a === ju ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${a.equipo.color}"></span>${a.piloto.n}</td><td>${ses.tq ? fT(ses.tq.get(a.piloto.num)) : a.equipo.nombre}</td></tr>`;
  hoja(`Largás ${ord.indexOf(ju) + 1}.º`, `<h3>Goma de largada</h3><div class="seg" id="gini">${Object.entries(GOMAS).map(([k, g]) => `<button type="button" data-g="${k}" aria-pressed="${k === sug}" style="border-bottom:6px solid ${g.color}">${g.nombre}</button>`).join('')}</div>
    <p class="nota">${moj ? 'Pista mojada: usá intermedios o lluvia.' : ses.vueltas >= 5 ? 'Blando: más agarre, dura media carrera. Duro: dura casi toda. Tenés que usar dos compuestos.' : 'Con pocas vueltas podés correr sin parar.'} ${ses.clima === 'variable' ? 'El pronóstico es inestable: el clima puede cambiar.' : ''}</p>
    <h3>Grilla</h3><div class="dos"><table>${ord.slice(0, 11).map(fila).join('')}</table><table>${ord.slice(11).map((a, i) => fila(a, i + 11)).join('')}</table></div>`,
    [['A la grilla', largar], ['Menú', alMenu]], `${ses.c.gp}. ${ses.vueltas} vueltas`);
  $('#gini').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; ju.goma = b.dataset.g; document.querySelectorAll('#gini button').forEach(q => q.setAttribute('aria-pressed', q === b)); };
}
function largar() {
  const ju = yo(); ju.riel = false; ju.sigGoma = esSeco(ju.goma) ? (ju.goma === 'medio' ? 'duro' : 'medio') : 'inter';
  ses.car = new Carrera(ses.P, ses.autos, { vueltas: ses.vueltas, dificultad: ses.dif, clima: ses.clima, danos: cfg.danos, modo: 'carrera', ayudas: ayudas(), manual: ctl.aj.manual && !ses.muro }); ses.car.grilla(ses.ord); ses.tipo = 'r'; correr();
}
function correr() { capa.hidden = true; hud.hidden = false; hud.classList.toggle('gest', !!ses.muro); $('#muro').hidden = !ses.muro; $('#curva').hidden = true; $('#tactil').hidden = !tactil || !!ses.muro; hud.classList.toggle('tac', tactil); estado = 'pista'; acum = 0; ult = 0; ses.fin = 0; ses.camR = null; ses.hist = []; ses.pasos = 0; ses.reb = null; ses.mundo.guia.visible = !!cfg.linea && !ses.muro; ses.mundo.guia.userData.u.solo.value = cfg.linea === 1 ? 1 : 0; for (const [a, g] of ses.m3) { g.visible = ses.car.autos.includes(a); g.goma(GOMAS[a.goma].color); } if (!ses.muro) pintarGomas(); $('#pbox').hidden = ses.tipo === 'q' || !!ses.muro; $('#semaforo').hidden = ses.tipo === 'q'; $('#batras').hidden = !hayAtras(); hud.classList.toggle('manual', !!ses.car.op.manual); document.activeElement?.blur(); ctl.largada(); }
function finClasif() { ses.tq.set(yo().piloto.num, yo().mejor || 0); if (ses.gest) { ses.qHecha = true; hud.hidden = true; son.silencio(); estrategia(); } else previa(); }
function resultados() {
  estado = 'espera'; hud.hidden = true; son.silencio(); ses.car.completar(); const r = ses.car.resultado(), g = r[0], ju = yo(), pos = r.findIndex(x => x.a === ju) + 1;
  const pts = r.map((x, i) => x.a.abandono ? 0 : PUNTOS[i] || 0);
  if (ses.ch) { r.forEach((x, i) => { camp.pts[x.a.piloto.num] = (camp.pts[x.a.piloto.num] || 0) + pts[i]; }); (camp.pod ||= []).push(r[0].a.piloto.n); camp.ronda++; guardar('gp26-campeonato', camp.ronda >= camp.cal.length ? null : camp); }
  const filas = r.map((x, i) => `<tr class="${x.a === ju ? 'yo' : ''}"><td>${x.a.abandono ? 'AB' : i + 1}</td><td><span class="pt" style="background:${x.a.equipo.color}"></span>${x.a.piloto.n}</td><td class="op">${x.a.equipo.nombre}</td><td>${x.a.abandono ? 'Abandono' : x.vueltas < g.vueltas ? `+${g.vueltas - x.vueltas} v.` : i ? `+${(x.t - g.t).toFixed(3)}` : fT(x.t)}${x.a.sancion ? ` (${x.a.sancion} s)` : ''}</td><td>${pts[i] || ''}</td></tr>`).join('');
  hoja(ju.abandono ? 'Abandonaste' : pos === 1 ? '¡Ganaste!' : pos <= 3 ? `¡Podio! ${pos}.º puesto` : `Terminaste ${pos}.º`, `<table><tr><th></th><th>Piloto</th><th class="op">Equipo</th><th>Tiempo</th><th>Pts</th></tr>${filas}</table><p class="nota">Vuelta rápida: ${ses.car.mejorV ? `${ses.car.mejorV.a.piloto.n}, ${fT(ses.car.mejorV.t)}` : '–'}. Entre paréntesis, los segundos de sanción incluidos.</p>`,
    ses.ch ? [['Ver campeonato', tabla]] : [['Correr de nuevo', () => { ses.tq = cfg.largada === 'clasificar' ? ses.tq : null; previa(); }], ['Menú', alMenu]], ses.c.gp);
}
function tabla() {
  const L = EQUIPOS.flatMap(e => e.pilotos.map(p => ({ e, p, t: camp.pts[p.num] || 0 }))).sort((a, b) => b.t - a.t), ju = EQUIPOS[camp.eq].pilotos[camp.pi], fin = camp.ronda >= camp.cal.length;
  const C = EQUIPOS.map(e => ({ e, t: e.pilotos.reduce((s, p) => s + (camp.pts[p.num] || 0), 0) })).sort((a, b) => b.t - a.t), yoP = L.findIndex(x => x.p === ju) + 1;
  hoja(fin ? (yoP === 1 ? '¡Campeón del mundo!' : `Campeonato: ${yoP}.º puesto`) : 'Campeonato', `<div class="dos"><div><h3>Pilotos</h3><table>${L.map((x, i) => `<tr class="${x.p === ju ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${x.e.color}"></span>${x.p.n}</td><td>${x.t}</td></tr>`).join('')}</table></div><div><h3>Constructores</h3><table>${C.map((x, i) => `<tr class="${x.e === EQUIPOS[camp.eq] ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${x.e.color}"></span>${x.e.nombre}</td><td>${x.t}</td></tr>`).join('')}</table></div></div>`,
    fin ? [['Volver al menú', () => { camp = null; alMenu(); }]] : [[`Ir a ${circ(camp.cal[camp.ronda]).nombre}`, evento], ['Guardar y salir', alMenu]], fin ? 'Clasificación final' : `Después de ${camp.ronda} de ${camp.cal.length} carreras`);
}
function cerrar() { if (ses?.mundo) ses.mundo.liberar(); ses = null; }

// ---------- Modo carrera ----------
const oficina = crearOficina({ caja: ofi, partida: () => G, guardar: () => guardar('gp26-gestion', G), hoja, cerrarHoja: () => { capa.hidden = true; }, correr: granPremio, menu: alMenu, borrar: () => { borrarGestion(); alMenu(); }, copia: () => copia.abrir() });
const copia = crearCopia({ hoja, cerrar: () => { capa.hidden = true; if (estado === 'oficina') oficina.pintar(); }, partida: () => G, anterior: () => ges.migrar(leer('gp26-anterior')), esc, alGuardar: () => { ges.marcarGuia(G, 'copia'); guardar('gp26-gestion', G); },
  poner: N => { if (G) guardar('gp26-anterior', G); else try { localStorage.removeItem('gp26-anterior'); } catch { } G = N; guardar('gp26-gestion', G); cfg.modo = 'gestion'; guardar('gp26-opciones', cfg); oficina.ir('resumen'); abrirOficina(); } });
const muro = crearMuro($('#muro'), { ses: () => ses, enfocar: a => { ses.foco = a; ses.camR = null; }, pausa, saltear: () => simularG() });
function borrarGestion() { G = null; try { localStorage.removeItem('gp26-gestion'); } catch { } pintarMenu(); }
function abrirOficina() { cerrar(); estado = 'oficina'; son.silencio(); hud.hidden = true; menu.hidden = true; capa.hidden = true; ofi.hidden = false; exhibir(); oficina.pintar(true); }
async function granPremio() {
  const c = ges.circuito(G); hoja(c.gp, 'Clasificación en curso…', [], c.lugar); await esperar(); let mapa = null; try { const q = await fetch(`mapas/${c.id}.json`); if (q.ok) mapa = await q.json(); } catch { }
  const P = crearPista(c, mapa), E = ges.equiposSim(G, c.id).map((e, i) => i === G.mi ? { ...e, marcas: ges.marcasAuto(G) } : e), clima = Math.random() < c.lluvia ? (Math.random() < .6 ? 'variable' : 'lluvia') : 'seco'; ses = { gest: true, maneja: -1, get muro() { return this.maneja < 0; }, P, mapa, c, clima, vueltas: G.vueltas, dif: 'dificil', equipos: E, vel: 1, cam: 'tv' }; autosG(); ses.tq = new Map(); ses.aguaQ = clima === 'lluvia' ? .85 : 0;
  for (const [i, a] of ses.autos.entries()) { ses.tq.set(a.piloto.num, vueltaSola(P, a.equipo, a.piloto, { dificultad: ses.dif }, ses.aguaQ)); if (i % 6 === 5) await esperar(); }
  const moj = clima === 'lluvia', v = G.vueltas; ses.est = [0, 1].map(j => ({ goma: moj ? 'lluvia' : 'medio', sig: moj ? 'inter' : 'duro', plan: moj ? 0 : Math.round(v * (j ? .55 : .45)) })); estrategia();
}
function autosG() {
  const m3 = ses.m3 && new Map([...ses.m3].map(([a, g]) => [a.piloto.num, g]));
  ses.autos = ses.equipos.flatMap((e, i) => e.pilotos.map((p, j) => { const a = new Auto(e, p, i); a.mio = i === G.mi; a.jugador = a.mio && j === ses.maneja; return a; })); if (m3) ses.m3 = new Map(ses.autos.map(a => [a, m3.get(a.piloto.num)]));
  const t = a => ses.tq.get(a.piloto.num) || 1e6; ses.ord = ses.tq && ses.autos.slice().sort((a, b) => t(a) - t(b)); ses.foco = ses.autos.find(a => a.mio);
}
/** Puesto que le corresponde al auto manejado, según el rendimiento de los autos y el nivel de los pilotos. */
function puestoEsperado(a) { const f = q => (q.equipo.carga * .6 + q.equipo.motor * .4) * q.piloto.nivel; return ses.autos.filter(q => q !== a && f(q) > f(a)).length + 1; }
/** Qué pide el circuito, a quién le conviene y qué equipos tienen un fin de semana fuera de lo normal. */
function panorama() {
  const E = G.equipos, n = L => L.length ? L.map(i => esc(E[i].nombre)).join(', ') : 'nadie', I = E.map((_, i) => i), id = ses.c.id, yoC = ges.conviene(G, G.mi, id), f = I.map(i => ges.finde(G, i)), bien = I.filter(i => f[i] > .025), mal = I.filter(i => f[i] < -.025);
  return `<h3>Este fin de semana</h3><p>El circuito pide ${ges.pideTxt(id)}. A tu auto ${yoC > 0 ? '<b class="si">le conviene</b>' : yoC < 0 ? '<b class="no">no le conviene</b>' : 'le da lo mismo'}.</p><p class="nota">A favor: ${n(I.filter(i => ges.conviene(G, i, id) > 0))}. En contra: ${n(I.filter(i => ges.conviene(G, i, id) < 0))}.</p>${bien.length || mal.length ? `<p class="nota">${bien.length ? `Encontraron una gran puesta a punto: ${n(bien)}. ` : ''}${mal.length ? `No le encuentran la vuelta al auto: ${n(mal)}.` : ''}</p>` : ''}`;
}
function estrategia() {
  estado = 'espera'; ses.car = null; autosG(); const mios = ses.autos.filter(a => a.mio), man = !ses.muro, ju = mios[ses.maneja], go = (j, k) => `<div class="seg gom">${Object.entries(GOMAS).map(([q, g]) => `<button type="button" data-j="${j}" data-k="${k}" data-g="${q}" aria-pressed="${ses.est[j][k] === q}" style="border-bottom:6px solid ${g.color}">${g.nombre}</button>`).join('')}</div>`, fila = (a, i) => `<tr class="${a.mio ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${a.equipo.color}"></span>${esc(a.piloto.n)}</td><td>${fT(ses.tq.get(a.piloto.num))}</td></tr>`, m = Math.ceil(ses.ord.length / 2), larga = a => `${esc(a.piloto.n)}: larga ${ses.ord.indexOf(a) + 1}.º`;
  const cada = (a, j) => `<h3>${larga(a)}</h3><p class="nota">Goma de largada</p>${go(j, 'goma')}${man ? '' : `<div class="paradaG"><span>Parada en la vuelta <b>${ses.est[j].plan || '–'}</b></span><button type="button" class="sec ch" data-j="${j}" data-p="-1" aria-label="Una vuelta antes">−</button><button type="button" class="sec ch" data-j="${j}" data-p="1" aria-label="Una vuelta después">+</button></div>`}<p class="nota">Goma para la parada</p>${go(j, 'sig')}`;
  hoja(man ? 'Antes de largar' : 'Estrategia', `<h3>¿Cómo corrés esta fecha?</h3><div class="seg">${[[-1, 'Dirigir desde el muro'], ...mios.map((a, j) => [j, `Manejar a ${esc(a.piloto.n)}`])].map(([v, t]) => `<button type="button" data-man="${v}" aria-pressed="${ses.maneja === v}">${t}</button>`).join('')}</div><p style="margin-top:12px">${{ seco: 'Pronóstico: seco. Tenés que usar dos compuestos distintos.', variable: 'Pronóstico inestable: el clima puede cambiar durante la carrera.', lluvia: 'Pista mojada: usá intermedios o lluvia.' }[ses.clima]}</p>${panorama()}
    ${man ? `${cada(ju, ses.maneja)}<p class="nota">Para entrar a boxes apretás ${tactil ? 'el botón Boxes' : 'B'} en la vuelta que quieras. ${esc(mios[1 - ses.maneja].piloto.n)} larga ${ses.ord.indexOf(mios[1 - ses.maneja]) + 1}.º y corre en automático, con su propia estrategia.</p>${ses.qHecha ? '' : '<p class="nota">El puesto de largada sale de la clasificación simulada. Si preferís, corrés vos la clasificación: son dos vueltas y vale lo que hagas.</p><button type="button" class="sec" data-q>Manejar la clasificación</button>'}<h3>Nivel de los rivales: ${G.manejo.nivel} de 100</h3><p class="nota">Se ajusta después de cada carrera que manejás, comparando tu puesto con el que le corresponde al auto (hoy, ${puestoEsperado(ju)}.º).</p>${segAyudas()}` : `${mios.map(cada).join('')}<p class="nota">Blando: más rápido, dura media carrera. Duro: dura casi toda. Durante la carrera podés cambiar el plan.</p>`}<h3>Grilla</h3><div class="dos"><table>${ses.ord.slice(0, m).map(fila).join('')}</table><table>${ses.ord.slice(m).map((a, i) => fila(a, i + m)).join('')}</table></div>`,
    [[man ? 'Salir a correr' : 'Ver la carrera', () => verG()], ['Saltear al resultado', () => { ses.maneja = -1; autosG(); simularG(); }], ['Oficina', abrirOficina]], `${ses.c.gp}. ${ses.vueltas} vueltas`);
  const otra = f => () => { const top = capa.querySelector('.cuerpo').scrollTop; f(); estrategia(); capa.querySelector('.cuerpo').scrollTop = top; };
  capa.querySelectorAll('[data-j]').forEach(b => b.onclick = otra(() => { const e = ses.est[b.dataset.j]; if (b.dataset.p) e.plan = lim((e.plan || 0) + +b.dataset.p, 0, ses.vueltas - 1); else e[b.dataset.k] = b.dataset.g; }));
  capa.querySelectorAll('[data-man]').forEach(b => b.onclick = otra(() => { ses.maneja = +b.dataset.man; })); capa.querySelectorAll('[data-c]').forEach(b => b.onclick = otra(() => { cfg[b.dataset.c] = JSON.parse(b.dataset.v); guardar('gp26-opciones', cfg); }));
  const q = capa.querySelector('[data-q]'), k = capa.querySelector('[data-ctl]'); if (q) q.onclick = clasificarG; if (k) k.onclick = () => controles(estrategia);
}
async function clasificarG() { // los demás vuelven a clasificar con el nivel ajustado al usuario
  hoja(ses.c.gp, 'Preparando el circuito…', [], ses.c.lugar); await esperar(); if (!ses.mundo) armarMundo(); const ritmo = ges.ritmoRival(G), ju = ses.autos.find(a => a.jugador);
  for (const [i, a] of ses.autos.entries()) { if (a !== ju) ses.tq.set(a.piloto.num, vueltaSola(ses.P, a.equipo, a.piloto, { ritmo }, ses.aguaQ)); if (i % 6 === 5) await esperar(); } clasificar();
}
function prepararG() { // carrera nueva con la estrategia elegida
  const ju = ses.muro ? null : ses.autos.find(a => a.jugador); ses.esp = ju && puestoEsperado(ju); if (ju) Object.assign(ju, { riel: false, goma: ses.est[ses.maneja].goma, sigGoma: ses.est[ses.maneja].sig });
  ses.car = new Carrera(ses.P, ses.autos, { vueltas: ses.vueltas, dificultad: ses.dif, ritmo: ju ? ges.ritmoRival(G) : undefined, clima: ses.clima, danos: true, caos: true, modo: 'carrera', ayudas: ayudas(), manual: ctl.aj.manual && !ses.muro });
  if (!ju) ses.autos.filter(a => a.mio).forEach((a, j) => { const e = ses.est[j]; Object.assign(a, { goma: e.goma, sigGoma: e.sig, plan: e.plan || null, usadas: new Set([e.goma]) }); }); ses.car.grilla(ses.ord); ses.tipo = 'r';
}
async function verG() { hoja(ses.c.gp, 'Preparando el circuito…', [], ses.c.lugar); await esperar(); ofi.hidden = true; if (!ses.mundo) armarMundo(); prepararG(); if (ses.muro) muro.armar(); correr(); }
/** Deja que el auto manejado termine solo. La carrera no cuenta para el nivel de los rivales. */
function soltarG() { ses.car.soltarMando(yo()); ses.maneja = -1; simularG(); }
async function simularG() {
  estado = 'espera'; son.silencio(); if (!ses.car) prepararG(); const c = ses.car, falta = () => c.autos.some(a => !a.fin && !a.abandono); hoja(ses.c.gp, '<p id="simt">Simulando la carrera…</p><span class="med"><i id="simb" style="width:0"></i></span>', []);
  for (let t = 0; t < 4500 && falta();) { const t0 = performance.now(); while (performance.now() - t0 < 60 && t < 4500 && falta()) { c.paso(1 / 30); c.eventos.length = 0; t += 1 / 30; } const v = lim((c.orden[0].vuelta + 1), 1, ses.vueltas); $('#simt').textContent = `Simulando la carrera: vuelta ${v} de ${ses.vueltas}`; $('#simb').style.width = `${lim(c.prog(c.orden.find(a => !a.abandono)) / (ses.P.L * ses.vueltas), 0, 1) * 100}%`; await new Promise(q => setTimeout(q, 0)); }
  resultadosG();
}
function resultadosG() {
  estado = 'espera'; hud.hidden = true; son.silencio(); ses.car.completar(2000); const r = ses.car.resultado(), g = r[0], c = ses.c, mv = ses.car.mejorV, M = x => `US$ ${x.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M`, tot = o => Object.values(o).reduce((a, b) => a + b, 0);
  const s = ges.cerrarFecha(G, r.map(x => ({ pid: x.a.piloto.pid, ei: x.a.ei, abandono: x.a.abandono, motivo: x.a.motivo, dano: Math.min(3, x.a.golpes) }))); const kj = ses.muro ? -1 : r.findIndex(x => x.a.jugador), ju = r[kj]?.a; let niv = '';
  if (ju) { const d = ges.ajustarNivel(G, kj + 1, ses.esp, { abandono: ju.abandono, motivo: ju.motivo }); niv = `<p>${ju.abandono ? `Abandonaste${ju.motivo ? ` por una rotura (${ju.motivo})` : ''}` : `Terminaste ${kj + 1}.º`} con un auto para el ${ses.esp}.º puesto. Nivel de los rivales: ${d ? `${d > 0 ? 'sube' : 'baja'} de ${G.manejo.nivel - d} a ${G.manejo.nivel}` : `sigue en ${G.manejo.nivel}`}.</p>`; }
  guardar('gp26-gestion', G); const mios = s.R.filter(x => x.ei === G.mi), mej = Math.min(...mios.map(x => x.abandono ? 99 : x.pos));
  const filas = r.map((x, i) => `<tr class="${x.a.mio ? 'yo' : ''}"><td>${x.a.abandono ? 'AB' : i + 1}</td><td><span class="pt" style="background:${x.a.equipo.color}"></span>${esc(x.a.piloto.n)}</td><td class="op">${esc(x.a.equipo.nombre)}</td><td>${x.a.abandono ? (x.a.motivo ? x.a.motivo[0].toUpperCase() + x.a.motivo.slice(1) : 'Daños') : x.vueltas < g.vueltas ? `+${g.vueltas - x.vueltas} v.` : i ? `+${(x.t - g.t).toFixed(3)}` : fT(x.t)}</td><td>${s.R[i].pts || ''}</td></tr>`).join('');
  hoja(mej === 1 ? '¡Victoria!' : mej <= 3 ? `¡Podio! ${mej}.º puesto` : mej < 99 ? `Mejor resultado: ${mej}.º` : 'Doble abandono', `${niv}<h3>Cuentas de la fecha</h3><table class="num"><tr><td>Ingresos</td><td>${M(tot(s.per.ing))}</td></tr><tr><td>Egresos</td><td>${M(tot(s.per.egr))}</td></tr><tr class="tot"><td>Resultado</td><td>${M(ges.resultado(s.per))}</td></tr><tr><td>Caja</td><td>${M(G.caja)}</td></tr></table>${s.avisos.length ? `<ul class="lista">${s.avisos.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ul>` : ''}<h3>Llegada</h3><table><tr><th></th><th>Piloto</th><th class="op">Equipo</th><th>Tiempo</th><th>Pts</th></tr>${filas}</table><p class="nota">Vuelta rápida: ${mv ? `${esc(mv.a.piloto.n)}, ${fT(mv.t)}` : '–'}. Quedaste ${s.pos}.º en constructores.</p>`, [['Volver a la oficina', () => { oficina.ir('resumen'); abrirOficina(); }]], c.gp);
}
function alMenu() { cerrar(); ofi.hidden = true; estado = 'menu'; son.silencio(); hud.hidden = true; capa.hidden = true; menu.hidden = false; paso = 0; pintarMenu(); }
function pausa() {
  if (estado !== 'pista') return; estado = 'pausa'; son.silencio();
  const seguir = () => { capa.hidden = true; estado = 'pista'; ult = 0; };
  if (ses.muro) { hoja('Pausa', `<p>Carrera en ${ses.c.nombre}. Si volvés a la oficina ahora, la carrera se descarta y la fecha queda pendiente.</p>`, [['Seguir', seguir], ['Saltear al resultado', () => simularG()], ['Oficina', abrirOficina]]); return; }
  const ver = () => hoja('Pausa', `<p>${ses.tipo === 'q' ? 'Clasificación' : 'Carrera'} en ${ses.c.nombre}.${ses.gest ? ` Si volvés a la oficina ahora, ${ses.tipo === 'q' ? 'la clasificación' : 'la carrera'} se descarta y la fecha queda pendiente.` : ''}</p>`, [['Seguir', seguir], ['Controles', () => controles(ver)], ...(ses.tipo === 'q' ? [['Terminar clasificación', finClasif]] : ses.gest ? [['Que termine solo', soltarG]] : []), ses.gest ? ['Oficina', abrirOficina] : ['Abandonar', alMenu]]); ver();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });

// ---------- Controles ----------
const ctl = crearControles({ tactil, leer, guardar, hoja, avisar, estado: () => estado, manejo: () => !!ses && !ses.muro,
  hacer: { box: () => pedirBox(), camara: () => { camara = (camara + 1) % 3; }, reponer: () => reponer(), sonido: () => sonido(), pausa: () => pausa(), goma: i => { const g = Object.keys(GOMAS)[i]; if (g) elegir(g); }, confirmar: () => capa.querySelector('.prin')?.click() } });
const sonido = () => avisar(son.alternarMudo() ? 'Sonido apagado' : 'Sonido encendido');
addEventListener('keydown', e => { // desde el muro de boxes las teclas son fijas
  if (estado !== 'pista' || !ses.muro || e.repeat) return; if (e.code === 'KeyC') { muro.camara(); muro.pintar(); } if (e.code === 'Space') { e.preventDefault(); pausa(); } if (e.code === 'KeyM') sonido();
});
function reponer() { if (ses.car.reponer(yo())) avisar('De nuevo en pista'); }

// Volver atrás: guarda la carrera cada décima de segundo y, con el botón apretado, la recorre al revés.
const HIST = 100, hayAtras = () => !ses.gest && ctl.aj.atras, puedeAtras = () => hayAtras() && !yo().fin && ses.hist.length > 5;
let botAtras = false; { const b = $('#batras'), on = v => e => { e.preventDefault(); botAtras = v; b.classList.toggle('on', v); }; b.addEventListener('pointerdown', on(true)); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(q, on(false)); }
function recordar() { if (hayAtras() && ses.car.fase === 'carrera' && ses.pasos++ % 6 === 0) { ses.hist.push(ses.car.foto()); if (ses.hist.length > HIST) ses.hist.shift(); } }
function retroceder(dt) {
  ses.reb ??= 0; ses.reb += dt * 2; while (ses.reb >= .1 && ses.hist.length > 1) { ses.reb -= .1; ses.car.volver(ses.hist.pop()); } if (ses.hist.length <= 1) ses.reb = Math.min(ses.reb, .1);
  ses.fin = 0; ses.camR = null; ses.sac = 0; avisar(ses.hist.length > 1 ? 'Volviendo atrás' : 'Hasta acá: soltá para seguir'); son.silencio(); pintarHud(dt); dibujar(dt, ses.reb / .1);
}
function finAtras() { for (const a of ses.car.autos) { a.px = a.x; a.py = a.y; a.pz = a.z; a.pr = a.r; } ses.reb = null; ses.pasos = 1; acum = 0; ctl.soltar(); pintarGomas(); avisar('¡Seguí!'); }
function pedirBox() { const a = yo(); if (ses.muro || ses.tipo !== 'r' || a.box || a.fin || ses.car.fase !== 'carrera') return; a.pideBox = !a.pideBox; avisar(a.pideBox ? `Boxes en esta vuelta: ${GOMAS[a.sigGoma].nombre.toLowerCase()}` : 'Parada cancelada'); pintarGomas(); }
function elegir(g) { if (ses.tipo !== 'r') return; yo().sigGoma = g; pintarGomas(); }
function pintarGomas() { const a = yo(); $('#bbox').classList.toggle('on', a.pideBox || !!a.box); $('#gomas').innerHTML = Object.entries(GOMAS).map(([k, g]) => `<button type="button" data-g="${k}" class="${k === a.sigGoma ? 'on' : ''}" style="--c:${g.color}" aria-label="${g.nombre}">${g.letra}</button>`).join(''); }
$('#bbox').onclick = e => { pedirBox(); e.currentTarget.blur(); }; $('#gomas').onclick = e => { const b = e.target.closest('[data-g]'); if (b) elegir(b.dataset.g); };
$('#bcam').onclick = () => { camara = (camara + 1) % 3; }; $('#brep').onclick = reponer; $('#bpau').onclick = pausa;

// ---------- HUD ----------
let tAviso = 0;
function avisar(t, malo) { if (!t) return; const a = $('#aviso'); a.textContent = t; a.className = 'on' + (malo ? ' malo' : ''); tAviso = 2.6; }
let mapaB = null, mE = null;
function prepararMapa() { const P = ses.P, c = document.createElement('canvas'); c.width = c.height = 300; const x0 = Math.min(...P.x), x1 = Math.max(...P.x), y0 = Math.min(...P.y), y1 = Math.max(...P.y), s = 270 / Math.max(x1 - x0, y1 - y0); mE = (x, y) => [150 + (x - (x0 + x1) / 2) * s, 150 - (y - (y0 + y1) / 2) * s]; const g = c.getContext('2d'); g.lineJoin = 'round'; for (const [w, col] of [[13, 'rgba(10,12,14,.75)'], [6, '#fff']]) { g.beginPath(); for (let i = 0; i < P.n; i += 2) g.lineTo(...mE(P.x[i], P.y[i])); g.closePath(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); } mapaB = c; }
// Cartel con la próxima curva: flecha según cuánto gira, marcha sugerida y distancia. En chico, la que sigue.
const flecha = g => {
  const q = Math.min(3, Math.abs(g)), r = q > 2.3 ? 7 : 11, L = q > 2.3 ? 5 : 8, P = [[0, 0], [0, q > 2.3 ? -13 : -12]]; for (let i = 1; i <= 12; i++) { const a = q * i / 12; P.push([r * (1 - Math.cos(a)), P[1][1] - r * Math.sin(a)]); }
  const e = P.at(-1), dx = Math.sin(q), dy = -Math.cos(q), t = [e[0] + dx * L, e[1] + dy * L]; P.push(t); const T = [[0, 6.5], [9.5, 0], [0, -6.5]].map(([l, w]) => [t[0] + dx * l - dy * w, t[1] + dy * l + dx * w]);
  const todo = [...P, ...T], x0 = Math.min(...todo.map(p => p[0])) - 2.7, x1 = Math.max(...todo.map(p => p[0])), y0 = Math.min(...todo.map(p => p[1])), y1 = 0, k = Math.min(29 / (x1 - x0), 31 / (y1 - y0), 1.15), sg = -Math.sign(g);
  const f = L => L.map(([x, y]) => { const u = 4.5 + (x - x0) * k; return `${(sg > 0 ? u : 40 - u).toFixed(1)},${(20 + (y - (y0 + y1) / 2) * k).toFixed(1)}`; }).join(' '); return `<svg viewBox="0 0 40 40" aria-hidden="true"><polyline points="${f(P)}"/><polygon points="${f(T)}"/></svg>`;
};
let curvaA = '';
function pintarCartel(a) {
  const C = $('#curva'), L = ses.curvas ||= curvas(ses.P), n = L.length; if (!cfg.cartel || !n || a.box || ses.car.fase === 'grilla' || !$('#semaforo').hidden) { C.hidden = true; curvaA = ''; return; }
  const s = mod(a.s, ses.P.L), faltan = c => mod(c.s - s, ses.P.L), dentro = L.findIndex(c => mod(s - c.s, ses.P.L) < (c.fin - c.s) * .55); let i = dentro; if (i < 0) { i = 0; for (let j = 1; j < n; j++) if (faltan(L[j]) < faltan(L[i])) i = j; }
  const c = L[i], d = dentro >= 0 ? 0 : faltan(c), sig = L[(i + 1) % n], ver = d < 420; C.hidden = !ver; if (!ver) { curvaA = ''; return; }
  const cerca = mod(sig.s - c.fin, ses.P.L) < 160, clave = i + ',' + cerca, mar = v => { const t = [85, 125, 165, 205, 245, 285, 318]; let g = 1; while (g < 8 && v * 3.6 > t[g - 1]) g++; return g; };
  if (clave !== curvaA) { curvaA = clave; const una = (c, k) => `<span class="${k}${mar(c.v) < 3 ? ' lenta' : ''}${c.g > 0 ? ' izq' : ''}">${flecha(c.g)}<b>${mar(c.v)}</b>${k === 'gr' ? '<em></em>' : ''}</span>`; C.innerHTML = una(c, 'gr') + (cerca ? una(sig, 'ch') : ''); }
  C.querySelector('em').textContent = d > 15 ? `${Math.round(d / 10) * 10} m` : '';
}
let tHud = 0;
function marchas(a) { // la marcha automática baja con 12 km/h de margen para no ir y venir
  const v = a.v * 3.6, tope = MARCHAS; let g = a.marcha || 1; if (!(ses.car.op.manual && a.jugador && !a.riel)) { g = Math.max(g, marchaDe(a.v)); while (g > 1 && v < tope[g - 1] - 12) g--; }
  const rpm = lim((v - tope[g - 1] * .72) / (tope[g] - tope[g - 1] * .72), 0, 1); a.rpm = g === 1 ? .15 + rpm * .85 : .35 + rpm * .65; return a.marcha = g;
}
$('#torre').addEventListener('pointerdown', e => { const d = e.target.closest('[data-n]'); if (d && ses?.muro) { ses.foco = ses.car.autos.find(b => b.piloto.num === +d.dataset.n); ses.camR = null; muro.pintar(); } });
function pintarHudG(dt) { // carrera vista desde el muro
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('#aviso').className = ''; if ((tHud -= dt) > 0) return; tHud = .15; const c = ses.car, a = ses.foco, L = c.orden.find(b => !b.abandono) || a;
  $('#vueltaN').textContent = `Vuelta ${lim(L.vuelta + 1, 1, ses.vueltas)} de ${ses.vueltas}`; $('#tiempos').textContent = `En pantalla: ${a.piloto.n}, ${Math.round(a.v * 3.6)} km/h`; $('#clima').textContent = c.agua > .84 ? 'Muy mojada' : c.agua > .3 ? 'Mojada' : c.agua > .08 ? 'Húmeda' : '';
  pintarTorre(a, innerWidth < 900 || innerHeight < 560 ? 5 : lim(Math.floor((innerHeight - 30) / 24), 5, c.autos.length)); muro.pintar();
}
function pintarHud(dt) {
  const a = yo(), c = ses.car, v = a.v * 3.6, mar = marchas(a); $('#vel strong').textContent = Math.round(v); $('#vel em').textContent = a.v < .3 ? 'N' : mar; const X = (s, q) => { $(s + ' b').style.transform = `scaleX(${lim(q, 0, 1)})`; };
  X('#rpm', a.rpm); X('#bat', a.bat); $('#bat').classList.toggle('on', a.impulso); X('#dano', a.dano); { const L = Math.max(a.limD, a.limT); X('#agarre', 1 - L / 1.3); $('#agarre').className = 'barra' + (L > 1 ? ' mal' : L > .74 ? ' cerca' : ''); } $('#vel em').classList.toggle('corte', !!ses.car.op.manual && a.rpm > .97 && a.marcha < 8);
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('#aviso').className = '';
  if ((tHud -= dt) > 0) return; tHud = .12;
  X('#desg', 1 - a.desg); $('#desg b').style.background = GOMAS[a.goma].color; $('#lgoma').firstChild.textContent = `${GOMAS[a.goma].nombre} ${Math.round(a.temp)}°`; $('#lgoma').className = a.temp > 118 ? 'cal' : a.temp < 76 ? 'fri' : '';
  $('#vueltaN').textContent = ses.tipo === 'q' ? (a.vuelta < 0 ? 'Aproximación' : `Vuelta ${Math.min(2, a.vuelta + 1)} de 2`) : `Vuelta ${lim(a.vuelta + 1, 1, ses.vueltas)} de ${ses.vueltas}`;
  $('#tiempos').innerHTML = `${a.vuelta >= 0 ? fT(a.tVuelta).slice(0, -2) : '0:00.0'}${a.valida ? '' : ' (anulada)'}${a.ultima ? `<br><small>Última ${fT(a.ultima)}${a.mejor && a.mejor !== a.ultima ? `, mejor ${fT(a.mejor)}` : ''}</small>` : ''}${a.sancion ? `<br>Sanción +${a.sancion} s` : ''}`;
  $('#clima').textContent = c.agua > .84 ? 'Muy mojada' : c.agua > .3 ? 'Mojada' : c.agua > .08 ? 'Húmeda' : ''; $('#ldano').hidden = a.dano < .02;
  pintarCartel(a);
  const n = cfg.tabla === 'cerca' ? (tactil ? 5 : 7) : tactil ? 7 : lim(Math.floor((innerHeight - 100) / 24), 5, 22); pintarTorre(a, n);
}
function pintarTorre(a, n) {
  const c = ses.car, T = $('#torre');
  if (ses.tipo === 'r') { const o = c.orden, k = o.indexOf(a), i0 = lim(k - (n >> 1), 0, o.length - n), p0 = c.prog(o[0]); T.hidden = false; T.innerHTML = o.slice(Math.max(0, i0), Math.max(0, i0) + n).map((b, j) => { const dp = p0 - c.prog(b), t = dp / Math.max(b.v, 35); return `<div class="${ses.muro ? b.mio ? 'yo' : '' : b === a ? 'yo' : ''}" data-n="${b.piloto.num}"><span>${j + Math.max(0, i0) + 1}</span><i style="background:${b.equipo.color}"></i><span>${b.piloto.a}</span><s style="color:${(ses.muro ? b.mio : b === a) && GOMAS[b.goma].letra !== 'S' ? '#555' : GOMAS[b.goma].color}">${GOMAS[b.goma].letra}</s><em>${b.abandono ? 'AB' : b.box ? 'Box' : b.fin ? 'Fin' : b === o[0] ? 'Líder' : dp > ses.P.L ? `+${Math.floor(dp / ses.P.L)} v.` : '+' + t.toFixed(1)}</em></div>`; }).join(''); }
  else { const o = [...ses.tq].filter(q => q[1] && q[0] !== a.piloto.num).map(q => [ses.autos.find(b => b.piloto.num === q[0]), q[1]]); if (a.mejor) o.push([a, a.mejor]); o.sort((x, y) => x[1] - y[1]); const k = a.mejor ? o.findIndex(q => q[0] === a) : 0, i0 = lim(k - (n >> 1), 0, Math.max(0, o.length - n)); T.innerHTML = o.slice(i0, i0 + n).map(([b, t], j) => `<div class="${b === a ? 'yo' : ''}"><span>${i0 + j + 1}</span><i style="background:${b.equipo.color}"></i><span>${b.piloto.a}</span><s></s><em>${fT(t)}</em></div>`).join(''); }
  const g = $('#mapa').getContext('2d'); g.clearRect(0, 0, 300, 300); g.drawImage(mapaB, 0, 0); for (const b of c.orden.slice().reverse().sort((x, y) => x.jugador - y.jugador)) { if (b.abandono) continue; g.beginPath(); g.arc(...mE(b.x, b.y), b === a ? 11 : 7, 0, 7); g.fillStyle = b.equipo.color; g.fill(); g.lineWidth = b === a ? 5 : 2; g.strokeStyle = b === a ? '#ffd21f' : '#101316'; g.stroke(); }
}
function eventos() {
  const c = ses.car; for (const e of c.eventos.splice(0)) {
    if (e.tipo === 'luz') { document.querySelectorAll('#semaforo i').forEach((x, i) => x.classList.toggle('on', i < c.luces)); if (c.luces) son.pip(); }
    else if (e.tipo === 'largada') { $('#semaforo').hidden = true; son.pip(1180, .35); avisar(c.antes ? 'Patinaste al largar' : '¡Largaron!'); }
    else if (e.tipo === 'golpe') { son.golpe(e.fuerza); ses.mundo.chispas(yo(), Math.min(40, 8 + e.fuerza * 3 | 0), Math.sign(yo().lat)); ses.sac = Math.min(1, e.fuerza * .05); ctl.vibrar(0, Math.min(1, .25 + e.fuerza * .06)); }
    else if (e.tipo === 'vuelta') { if (e.t) avisar(e.valida ? `Vuelta: ${fT(e.t)}` : 'Vuelta anulada', !e.valida); if (ses.tipo === 'r' && c.op.vueltas - yo().vuelta === 1 && !yo().fin) avisar('Última vuelta'); }
    else if (e.texto) avisar(e.texto, e.tipo === 'sancion' || e.tipo === 'dano' || e.tipo === 'abandono');
    if (e.tipo === 'box' || e.tipo === 'fin') pintarGomas();
  }
  c.luces !== ses.luzA && ses.mundo.luces.forEach((m, i) => m.color.set(i < c.luces ? '#ff1a10' : '#2a0505')); ses.luzA = c.luces;
}

// ---------- Bucle ----------
let ult = 0, acum = 0, fps = 60, tCal = 0; const H = 1 / 60, vA = new THREE.Vector3(), vB = new THREE.Vector3();
function cuadro(t) {
  requestAnimationFrame(cuadro); const dt = ult ? Math.min(.1, (t - ult) / 1000) : H; ult = t;
  if (estado === 'menu' || estado === 'oficina') {
    const menu = estado === 'menu' ? $('#menu') : ofi; if (estado === 'oficina' && innerWidth - ofi.offsetWidth < 160) return;
    if (cam.view) cam.clearViewOffset(); const W = innerWidth, A = innerHeight, vert = W <= 760 && A > W, r = vert ? [0, 0, W, A * .32] : [menu.offsetWidth, 0, W - menu.offsetWidth, A];
    if (autoExh) { autoExh.rotation.y = matchMedia('(prefers-reduced-motion:reduce)').matches ? -.9 : t * .00025 - .9; }
    cam.fov = 34; cam.aspect = r[2] / r[3]; const d = Math.max(7.4, 9.6 / Math.min(1.35, cam.aspect)); cam.position.set(0, d * .3, d); cam.lookAt(0, .5, 0); cam.updateProjectionMatrix();
    ren.setViewport(r[0], A - r[1] - r[3], r[2], r[3]); ren.setScissor(r[0], A - r[1] - r[3], r[2], r[3]); ren.setScissorTest(true); ren.render(exh, cam); ren.setScissorTest(false); return;
  }
  if (!ses?.mundo) return;
  if (estado === 'pista' && ses.muro) {
    const h = ses.vel >= 4 ? 1 / 30 : H; ses.h = h; acum = Math.min(acum + dt * ses.vel, h * 40); while (acum >= h) { ses.car.paso(h); acum -= h; } eventos(); if (ses.foco.abandono && dt) { ses.quieto = (ses.quieto || 0) + dt; if (ses.quieto > 2) { ses.quieto = 0; ses.foco = ses.car.autos.find(a => a.mio && !a.abandono) || ses.car.orden[0]; ses.camR = null; } }
    if (ses.car.autos.every(a => !a.mio || a.fin || a.abandono)) { ses.fin += dt; if (ses.fin > 4) { simularG(); return; } }
    pintarHudG(dt); const a = ses.foco; marchas(a); if (ses.vel <= 2) son.motor(a.rpm || .2, a.acel, a.v, 0, ses.car.lluvia, a.marcha, a.vib); else son.silencio();
  } else if (estado === 'pista') {
    const m = ctl.mando(); if ((m.atras || botAtras) && (ses.reb !== null || puedeAtras())) { retroceder(dt); return; } if (ses.reb !== null) finAtras();
    acum += dt; while (acum >= H) { ses.car.paso(H, m); ctl.usado(m); recordar(); acum -= H; } eventos(); if (estado !== 'pista') return;
    const a = yo(); if (!a.riel) ctl.vibrar(Math.max(a.vib * .6 * Math.min(1, a.v / 40), (Math.max(a.limD, a.limT) - .8) * 1.4, a.bloqueo || a.patina ? .7 : 0)); if (a.fin || a.abandono) { ses.fin += dt; if (ses.fin > 3.2) { ses.tipo === 'q' ? finClasif() : ses.gest ? simularG() : resultados(); return; } }
    pintarHud(dt); son.motor(a.rpm || .2, a.acel, a.v, a.box ? 0 : Math.max(a.derrape, a.bloqueo || a.patina ? .14 : 0), ses.car.lluvia, a.marcha, a.vib, a.riel ? 0 : a.limD, a.riel ? 0 : a.limT);
  } else if (estado === 'pausa' && !ses.muro) ctl.sondear();
  if (ses.car) dibujar(estado === 'pista' ? dt * (ses.muro ? Math.min(ses.vel, 4) : 1) : 0, acum / (ses.h || H), dt); else vista(t);
}
function vista(t) { // sobrevuelo mientras se muestran las pantallas previas
  const P = ses.P, p = P.pos(P.L - 60 - 40 * Math.sin(t * .0001), 0), q = P.pos(P.L + 90, 0); marco(); cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(p.x, p.z + 9, -p.y); cam.lookAt(q.x, q.z, -q.y); ses.mundo.animar(.016, cam, { lluvia: ses.clima === 'lluvia' ? .85 : 0, agua: ses.clima === 'lluvia' ? .85 : 0 }, [], innerHeight * pr); pintar(ses.mundo.escena);
}
function marco() { ren.setViewport(0, 0, innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; }
function dibujar(dt, f, real = dt) {
  if (dt) { const dt = real; fps += (1 / dt - fps) * .03; if ((tCal += dt) > 3) { tCal = 0; const n = fps < 42 ? Math.max(.7, pr * .82) : fps > 57 ? Math.min(prMax, pr * 1.1) : pr; if (cfg.grafica === 'auto' && nivel && fps < 40 && pr <= .72) { ses.lento = (ses.lento || 0) + 1; if (ses.lento > 1) { ses.lento = 0; nivel--; guardar('gp26-nivel', nivel); if (!nivel) ses.mundo.sol.castShadow = false; else post.liberar(); } } else ses.lento = 0;
    if (n !== pr) { pr = n; ren.setPixelRatio(pr); medir(); } } }
  const P = ses.P, ju = yo(); let jx, jy, jz, jr;
  for (const a of ses.car.autos) {
    const g = ses.m3.get(a), x = a.px + (a.x - a.px) * f, y = a.py + (a.y - a.py) * f, z = a.pz + (a.z - a.pz) * f, r = a.pr + ang(a.r - a.pr) * f, j = mod(a.i + 1, P.n), k = mod(a.i - 1, P.n);
    g.position.set(x, z, -y); const pe = Math.atan2(P.z[j] - P.z[k], 2 * P.ds) * Math.cos(r - P.rumbo[a.i]); const ac = a.ax || 0; a.cab = (a.cab || 0) + (lim(ac * .00035, -.017, .009) - (a.cab || 0)) * (1 - Math.exp(-dt * 9)); a.rol = (a.rol || 0) + (lim(a.giro * a.v * .0005, -.026, .026) - (a.rol || 0)) * (1 - Math.exp(-dt * 9));
    g.rotation.set(a.rol, r, pe + a.cab); g.goma(GOMAS[a.goma].color); if (ses.gest) g.visible = !a.abandono || a.jugador; g.poner(a, dt, ses.car.agua); g.lejos(a !== ju && (a.x - ju.x) ** 2 + (a.y - ju.y) ** 2 > (nivel ? 2500 : 700));
    if (a === ju) { jx = x; jy = y; jz = z; jr = r; }
  }
  marco(); const v = ju.v, kv = lim(v / 90, 0, 1); ses.camR ??= jr; ses.camR += ang(jr - ses.camR) * (1 - Math.exp(-dt * 7)); ses.sac = (ses.sac || 0) * Math.exp(-dt * 6);
  if (!ses.muro) { const u = ses.mundo.guia.userData.u; u.v.value = v / Math.sqrt(Math.max(.3, ses.car.mu(ju) / MU)); }
  // Peso del auto: la cámara se acerca al frenar, se aleja al acelerar y se inclina en las curvas.
  const vivo = !quieto && !ses.muro && ctl.aj.mueve, kc = 1 - Math.exp(-dt * 6); ses.cx = (ses.cx || 0) + ((vivo ? lim((ju.ax || 0) * .022, -1, .45) : 0) - (ses.cx || 0)) * kc; ses.cr = (ses.cr || 0) + ((vivo ? lim(-ju.giro * v * .0009, -.05, .05) : 0) - (ses.cr || 0)) * kc;
  const s = ses.sac * .35 + kv * kv * .01 + (vivo && !ju.riel ? .03 * Math.max(0, Math.max(ju.limD, ju.limT) - .85) : 0) + (ju.vib ? .035 * Math.min(1, v / 40) : 0), sx = (Math.random() - .5) * s, sy = (Math.random() - .5) * s, vertical = innerHeight > innerWidth, cm = ses.muro ? { cerca: 0, bordo: 2, tv: 3, aire: 4 }[ses.cam] : camara;
  if (cm === 3) { // cámaras fijas al borde de la pista, como en una transmisión
    const k = Math.floor(mod(ju.s, P.L) / 230), sP = Math.min(P.L - 5, k * 230 + 150), q = k % 2 ? 1 : 0, i = Math.floor(sP / P.ds) % P.n, p = P.pos(sP, (q ? -1 : 1) * (P.muro[q][i] - .8)); vA.set(p.x, p.z + 3.6, -p.y); vB.set(jx, jz + .7, -jy); const d = vA.distanceTo(vB); cam.fov = lim(2 * Math.atan((vertical ? 13 : 7.5) / d) * 57.3, 7, vertical ? 75 : 55);
  } else if (cm === 4) { ses.camR ??= jr; const c = Math.cos(ses.camR), q = Math.sin(ses.camR); vA.set(jx - c * 26, jz + 24, -(jy - q * 26)); vB.set(jx + c * 10, jz, -(jy + q * 10)); cam.fov = vertical ? 66 : 48; }
  else if (cm === 2) { const c = Math.cos(jr), q = Math.sin(jr); vA.set(jx - c * .35, jz + 1.22 + sy * .5, -(jy - q * .35)); const p = P.lin(P.z, ju.s + 30); vB.set(jx + c * 30, p + .35, -(jy + q * 30)); cam.fov = (vertical ? 84 : 68) + kv * 10; }
  else { const D = (cm ? 5.6 : 7.6) + ses.cx, h = cm ? 1.75 : 2.5, c = Math.cos(ses.camR), q = Math.sin(ses.camR), zc = P.lin(P.z, ju.s - D); vA.set(jx - c * D + sx, Math.max(zc, jz - 1) + h + sy, -(jy - q * D)); vB.set(jx + c * 9, P.lin(P.z, ju.s + 9) + .7, -(jy + q * 9)); cam.fov = (vertical ? 74 : 58) + kv * 16; }
  cam.position.copy(vA); cam.lookAt(vB); if (cm < 3) cam.rotateZ(ses.cr * (cm === 2 ? .6 : 1)); if (tactil && !ses.muro) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (vertical ? .1 : .13), innerWidth, innerHeight); else cam.updateProjectionMatrix();
  ses.mundo.animar(dt, cam, ses.car, ses.car.autos, innerHeight * pr); pintar(ses.mundo.escena, cm > 2 ? 0 : cm === 2 ? kv * .5 : kv);
}
document.fonts?.load('800 40px "Saira Condensed"').catch(() => { }).finally(() => { claveExh = ''; if (estado === 'menu') exhibir(); });
pintarMenu(); requestAnimationFrame(cuadro);
window.__juego = { get ses() { return ses; }, get G() { return G; }, ges, get estado() { return estado; }, get fps() { return fps; }, get nivel() { return nivel; }, ren, foto(x, y, z, a, b, c, f = 50) { cam.clearViewOffset(); cam.fov = f; marco(); cam.updateProjectionMatrix(); cam.position.set(x, z, -y); cam.lookAt(a, c, -b); ses.mundo.animar(0, cam, ses.car || { lluvia: 0, agua: 0 }, []); pintar(ses.mundo.escena); return ren.domElement.toDataURL('image/jpeg', .9); }, set camara(v) { camara = v; } };
