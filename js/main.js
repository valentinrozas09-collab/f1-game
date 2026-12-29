import * as THREE from '../vendor/three.module.min.js';
import { EQUIPOS, CIRCUITOS, GOMAS, PUNTOS, DIFICULTAD } from './data.js';
import { TRAZADOS } from './circuits-data.js';
import { crearPista, curvas } from './track.js';
import { Auto, Carrera, vueltaSola, mejorGoma, esSeco } from './sim.js';
import { crearMundo } from './world3d.js';
import { crearAuto } from './car3d.js';
import { crearPost } from './efectos.js';
import * as son from './audio.js';

const $ = s => document.querySelector(s), menu = $('#menu'), hud = $('#hud'), capa = $('#capa');
const mod = (a, n) => ((a % n) + n) % n, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (x, a, b) => Math.max(a, Math.min(b, x));
const fT = t => !t ? '–' : `${Math.floor(t / 60)}:${(Math.floor(t % 60 * 1000) / 1000).toFixed(3).padStart(6, '0')}`;
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, leer = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const tactil = matchMedia('(pointer:coarse)').matches;

// ---------- Estado ----------
const cfg = Object.assign({ eq: 5, pi: 1, cir: 0, modo: 'rapida', vueltas: 5, dif: 'normal', clima: 'azar', largada: 'clasificar', danos: true, freno: tactil, direccion: true, acelerador: tactil, linea: true, traccion: true, grafica: 'auto', cartel: true, tabla: 'cerca' }, leer('gp26-opciones'));
if (!EQUIPOS[cfg.eq]) cfg.eq = 0; if (!CIRCUITOS[cfg.cir]) cfg.cir = 0;
let camp = leer('gp26-campeonato'), paso = 0, ses = null, estado = 'menu', camara = 0;

// ---------- Render ----------
const ren = new THREE.WebGLRenderer({ canvas: $('#lienzo'), antialias: true, powerPreference: 'high-performance' });
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
let prMax = Math.min(devicePixelRatio || 1, tactil ? 1.6 : 2), pr = prMax; ren.setPixelRatio(pr);
// nivel 2: posproceso y sombras; 1: solo sombras; 0: liviano. En automático baja solo si la placa no alcanza.
let nivel = 0; const post = crearPost(ren), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, elegirNivel = () => cfg.grafica === 'alta' ? 2 : cfg.grafica === 'baja' ? 0 : tactil ? 0 : Math.min(2, leer('gp26-nivel') ?? 2);
function pintar(E, vel = 0) { const no = ses?.c.ambiente === 'noche'; ren.toneMappingExposure = no ? 1.15 : 1.02; if (nivel === 2) post.render(E, cam, quieto ? 0 : vel, no ? .55 : .3, no ? 1 : 1.6); else ren.render(E, cam); }
const cam = new THREE.PerspectiveCamera(62, 1, .3, 5200);
const medir = () => { ren.setSize(innerWidth, innerHeight, false); }; addEventListener('resize', medir); medir();

// Exhibidor del menú
const exh = new THREE.Scene(); exh.add(new THREE.HemisphereLight('#ffffff', '#667077', 1)); const foco = new THREE.DirectionalLight('#fff', 3.4); foco.position.set(3, 6, 4); exh.add(foco); const contra = new THREE.DirectionalLight('#fff', 1.6); contra.position.set(-5, 3, -4); exh.add(contra);
const piso = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .16 })); exh.add(piso);
{ const e = new THREE.Scene(); e.background = new THREE.Color('#30343a'); for (const [x, y, z, w, h, k] of [[0, 6, 0, 9, 5, 9], [-7, 3, 3, 1, 5, 5], [7, 3, -2, 1, 5, 4], [0, 2.5, 8, 8, 1.4, 5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, y === 6 ? .1 : h, y === 6 ? h : .2 + (w === 1 ? 6 : 0)), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); e.add(m); } const pm = new THREE.PMREMGenerator(ren); exh.environment = pm.fromScene(e, .03).texture; exh.environmentIntensity = .8; pm.dispose(); }
let autoExh = null, claveExh = '';
function exhibir() {
  const e = EQUIPOS[cfg.eq], p = e.pilotos[cfg.pi], k = e.id + p.num; document.documentElement.style.setProperty('--eq', e.color); exh.background = new THREE.Color(e.color);
  if (k === claveExh) return; claveExh = k; if (autoExh) exh.remove(autoExh); autoExh = crearAuto(e, p, GOMAS.blando.color); exh.add(autoExh);
}

// ---------- Menú ----------
const silueta = id => { const p = TRAZADOS[id], xs = p.map(q => q[0]), ys = p.map(q => -q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = Math.min(94 / w, 68 / h); return `<svg viewBox="0 0 104 78" aria-hidden="true"><path style="stroke-width:3" d="M${p.map(q => `${((q[0] - x0) * s + (104 - w * s) / 2).toFixed(1)} ${((-q[1] - y0) * s + (78 - h * s) / 2).toFixed(1)}`).join('L')}Z"/></svg>`; };
const seg = (campo, ops) => `<div class="seg">${ops.map(([v, t]) => `<button type="button" data-c="${campo}" data-v='${JSON.stringify(v)}' aria-pressed="${cfg[campo] === v}">${t}</button>`).join('')}</div>`;
function pintarMenu() {
  exhibir(); const e = EQUIPOS[cfg.eq], ch = cfg.modo === 'campeonato', top = menu.querySelector('.cuerpo')?.scrollTop || 0, foc = document.activeElement?.dataset;
  const cont = [
    () => `<h3>Modo</h3>${seg('modo', [['rapida', 'Carrera rápida'], ['campeonato', 'Campeonato']])}
      ${ch && camp ? `<p class="nota">Tenés un campeonato en curso con ${EQUIPOS[camp.eq].nombre}: ronda ${camp.ronda + 1} de 5. <button type="button" class="sec" id="seguir">Continuar</button></p>` : ''}
      <h3>Equipo</h3><div class="eqs">${EQUIPOS.map((q, i) => `<button type="button" data-c="eq" data-v="${i}" aria-pressed="${i === cfg.eq}"><i style="background:${q.color}"></i>${q.nombre}</button>`).join('')}</div>
      <h3>Piloto</h3><div class="seg pil">${e.pilotos.map((p, i) => `<button type="button" data-c="pi" data-v="${i}" aria-pressed="${i === cfg.pi}"><b>${p.num}</b>${p.n}</button>`).join('')}</div>
      <div class="fic"><span>Motor</span><div><i style="width:${lim((e.motor - .93) / .07, .05, 1) * 100}%"></i></div><span>Carga aerodinámica</span><div><i style="width:${lim((e.carga - .86) / .14, .05, 1) * 100}%"></i></div></div>`,
    () => `<h3>${ch ? 'Calendario: se corren los cinco' : 'Circuito'}</h3><div class="cirs">${CIRCUITOS.map((c, i) => `<button type="button" data-c="cir" data-v="${i}" ${ch ? '' : `aria-pressed="${i === cfg.cir}"`}>${silueta(c.id)}<div><strong>${ch ? i + 1 + '. ' : ''}${c.nombre}</strong><span>${(c.largo / 1000).toLocaleString('es-AR', { minimumFractionDigits: 3 })} km, ${c.curvas} curvas. ${c.nota}</span></div></button>`).join('')}</div>`,
    () => `<h3>Vueltas</h3>${seg('vueltas', [[3, '3'], [5, '5'], [8, '8'], [12, '12']])}<p class="nota">Con 5 o más en seco hay que usar dos compuestos, así que se para en boxes al menos una vez.</p>
      <h3>Dificultad de los rivales</h3>${seg('dif', Object.entries(DIFICULTAD).map(([k, v]) => [k, v.nombre]))}
      <h3>Clima</h3>${seg('clima', [['azar', 'Al azar'], ['seco', 'Seco'], ['variable', 'Variable'], ['lluvia', 'Lluvia']])}
      ${ch ? '' : `<h3>Puesto de largada</h3>${seg('largada', [['clasificar', 'Clasificar'], ['auto', 'Según el auto'], ['ultimo', 'Último']])}`}
      <h3>Daños</h3>${seg('danos', [[true, 'Sí'], [false, 'No']])}
      <h3>Ayudas de manejo</h3><div class="seg">${[['freno', 'Freno'], ['direccion', 'Dirección'], ['acelerador', 'Acelerador'], ['traccion', 'Tracción y ABS'], ['linea', 'Trazada']].map(([k, t]) => `<button type="button" data-c="${k}" data-v="${!cfg[k]}" aria-pressed="${cfg[k]}">${t}</button>`).join('')}</div><p class="nota">Freno: frena solo antes de las curvas. Dirección: acompaña el giro. Acelerador: siempre a fondo. Tracción y ABS: evita que las ruedas patinen o se bloqueen. Trazada: la dibuja en la pista.</p>
      <h3>Gráficos</h3>${seg('grafica', [['auto', 'Automático'], ['alta', 'Alta'], ['baja', 'Baja']])}<p class="nota">Alta suma sombras, reflejos, pasto tupido y más público. Automático baja la calidad si el equipo no llega.</p>
      <h3>Tabla de posiciones</h3>${seg('tabla', [['cerca', 'Solo los cercanos'], ['todos', 'Todos']])}
      <h3>Cartel de la próxima curva</h3>${seg('cartel', [[true, 'Sí'], [false, 'No']])}`,
  ];
  menu.innerHTML = `<header><h1>Gran Premio 2026</h1><p>Elegí tu equipo y salí a correr.</p></header>
    <nav class="pasos">${['Equipo', 'Circuito', 'Carrera'].map((t, i) => `<button type="button" data-paso="${i}" ${i === paso ? 'aria-current="step"' : ''}>${t}</button>`).join('')}</nav>
    <div class="cuerpo">${cont[paso]()}</div>
    <div class="pie">${paso ? '<button type="button" class="sec" id="atras">Volver</button>' : '<button type="button" class="sec" id="ayuda">Controles</button>'}<button type="button" class="prin" id="sig">${paso < 2 ? 'Continuar' : ch ? 'Empezar campeonato' : cfg.largada === 'clasificar' ? 'Ir a clasificación' : 'Ir a la carrera'}</button></div>`;
  menu.querySelector('.cuerpo').scrollTop = top; if (foc?.c) menu.querySelector(`[data-c="${foc.c}"][data-v='${foc.v}']`)?.focus();
}
menu.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; son.iniciarAudio();
  if (b.dataset.c) { if (b.dataset.c === 'cir' && cfg.modo === 'campeonato') return; if (b.dataset.c === 'grafica') guardar('gp26-nivel', null); cfg[b.dataset.c] = JSON.parse(b.dataset.v); guardar('gp26-opciones', cfg); pintarMenu(); }
  else if (b.dataset.paso) { paso = +b.dataset.paso; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; }
  else if (b.id === 'atras') { paso--; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; }
  else if (b.id === 'ayuda') controles(() => { capa.hidden = true; });
  else if (b.id === 'seguir') evento();
  else if (b.id === 'sig') {
    if (paso < 2) { paso++; pintarMenu(); menu.querySelector('.cuerpo').scrollTop = 0; return; }
    if (cfg.modo === 'campeonato') {
      const nuevo = () => { camp = { eq: cfg.eq, pi: cfg.pi, ronda: 0, pts: {}, vueltas: cfg.vueltas, dif: cfg.dif }; guardar('gp26-campeonato', camp); evento(); };
      if (camp) hoja('¿Empezar de nuevo?', `Se borra el campeonato en curso (ronda ${camp.ronda + 1} de 5).`, [['Empezar de nuevo', nuevo], ['Volver', () => { capa.hidden = true; }]]); else nuevo();
    } else evento();
  }
});
function hoja(tit, cuerpo, bots, sub = '') {
  capa.innerHTML = `<div class="hoja" role="dialog" aria-label="${tit}"><header><h2>${tit}</h2>${sub ? `<p>${sub}</p>` : ''}</header><div class="cuerpo">${cuerpo}</div><div class="pie">${bots.map((b, i) => `<button type="button" class="${i ? 'sec' : 'prin'}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
  capa.hidden = false; capa.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { son.iniciarAudio(); bots[b.dataset.i][1](); }); capa.querySelector('.prin')?.focus({ preventScroll: true });
}
function controles(volver) {
  hoja('Controles', `<table class="tec">${[['Doblar', '<kbd>←</kbd> <kbd>→</kbd> o <kbd>A</kbd> <kbd>D</kbd>'], ['Acelerar / frenar', '<kbd>↑</kbd> <kbd>↓</kbd> o <kbd>W</kbd> <kbd>S</kbd>'], ['Impulso de energía', '<kbd>Espacio</kbd>'], ['Pedir boxes', '<kbd>B</kbd>'], ['Elegir goma', '<kbd>1</kbd> a <kbd>5</kbd>'], ['Cámara', '<kbd>C</kbd>'], ['Volver a la pista', '<kbd>R</kbd>'], ['Sonido', '<kbd>M</kbd>'], ['Pausa', '<kbd>Esc</kbd>']].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
  <p class="nota">También funciona con joystick: gatillos para acelerar y frenar, A para el impulso y X para boxes. En el celular aparecen botones en pantalla y conviene jugar con el teléfono horizontal.</p>
  <p class="nota">Juego de aficionados, no oficial. Trazados: Tomislav Bacinger, f1-circuits (MIT). Edificios, calles y vegetación: © colaboradores de OpenStreetMap y Overture Maps Foundation (ODbL). Relieve: Terrain Tiles de Mapzen (SRTM, GMTED y otras fuentes públicas).</p>
  <p class="nota">Largada: acelerá justo cuando se apagan las luces. Si ya venías acelerando, las ruedas patinan. En boxes el auto se maneja solo.</p>`, [['Listo', volver]]);
}

// ---------- Fin de semana: clasificación -> carrera -> resultados ----------
const esperar = () => new Promise(r => setTimeout(r, 40));
async function evento() {
  const ch = cfg.modo === 'campeonato', o = ch ? camp : cfg, c = CIRCUITOS[ch ? camp.ronda : cfg.cir];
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
const yo = () => ses.autos.find(a => a.jugador);
const ayudas = () => ({ freno: cfg.freno, direccion: cfg.direccion, acelerador: cfg.acelerador, traccion: cfg.traccion });
function armarMundo() {
  nivel = elegirNivel(); ses.mundo = crearMundo(ses.P, ses.mapa, ren, { lluvia: ses.clima === 'lluvia', bajo: !nivel, trazada: cfg.linea }); ses.mundo.escena.userData.garajes(EQUIPOS);
  ses.m3 = new Map(); for (const a of ses.autos) { const g = crearAuto(a.equipo, a.piloto, GOMAS.blando.color, !nivel); g.visible = false; ses.mundo.escena.add(g); ses.m3.set(a, g); } prepararMapa(); 
}
function nuevosAutos() { // autos limpios que conservan su modelo 3D
  const v = ses.autos, m3 = new Map(); ses.autos = v.map(a => { const b = new Auto(a.equipo, a.piloto, a.ei); b.jugador = a.jugador; m3.set(b, ses.m3.get(a)); return b; }); ses.m3 = m3;
}
function clasificar() {
  nuevosAutos(); const a = yo(); a.riel = false; a.goma = ses.aguaQ ? mejorGoma(ses.aguaQ) : 'blando';
  ses.car = new Carrera(ses.P, [a], { vueltas: 2, dificultad: ses.dif, clima: 'seco', danos: false, modo: 'clasificacion', ayudas: ayudas() }); ses.car.agua = ses.car.lluvia = ses.aguaQ;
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
  ses.car = new Carrera(ses.P, ses.autos, { vueltas: ses.vueltas, dificultad: ses.dif, clima: ses.clima, danos: cfg.danos, modo: 'carrera', ayudas: ayudas() }); ses.car.grilla(ses.ord); ses.tipo = 'r'; correr();
}
function correr() { capa.hidden = true; hud.hidden = false; $('#tactil').hidden = !tactil; hud.classList.toggle('tac', tactil); estado = 'pista'; acum = 0; ult = 0; ses.fin = 0; ses.camR = null; ses.mundo.guia.visible = cfg.linea; for (const [a, g] of ses.m3) { g.visible = ses.car.autos.includes(a); g.goma(GOMAS[a.goma].color); } pintarGomas(); $('#pbox').hidden = ses.tipo === 'q'; $('#semaforo').hidden = ses.tipo === 'q'; document.activeElement?.blur(); Object.keys(tec).forEach(k => tec[k] = false); }
function finClasif() { ses.tq.set(yo().piloto.num, yo().mejor || 0); previa(); }
function resultados() {
  estado = 'espera'; hud.hidden = true; son.silencio(); ses.car.completar(); const r = ses.car.resultado(), g = r[0], ju = yo(), pos = r.findIndex(x => x.a === ju) + 1;
  const pts = r.map((x, i) => x.a.abandono ? 0 : PUNTOS[i] || 0);
  if (ses.ch) { r.forEach((x, i) => { camp.pts[x.a.piloto.num] = (camp.pts[x.a.piloto.num] || 0) + pts[i]; }); (camp.pod ||= []).push(r[0].a.piloto.n); camp.ronda++; guardar('gp26-campeonato', camp.ronda >= 5 ? null : camp); }
  const filas = r.map((x, i) => `<tr class="${x.a === ju ? 'yo' : ''}"><td>${x.a.abandono ? 'AB' : i + 1}</td><td><span class="pt" style="background:${x.a.equipo.color}"></span>${x.a.piloto.n}</td><td class="op">${x.a.equipo.nombre}</td><td>${x.a.abandono ? 'Abandono' : x.vueltas < g.vueltas ? `+${g.vueltas - x.vueltas} v.` : i ? `+${(x.t - g.t).toFixed(3)}` : fT(x.t)}${x.a.sancion ? ` (${x.a.sancion} s)` : ''}</td><td>${pts[i] || ''}</td></tr>`).join('');
  hoja(ju.abandono ? 'Abandonaste' : pos === 1 ? '¡Ganaste!' : pos <= 3 ? `¡Podio! ${pos}.º puesto` : `Terminaste ${pos}.º`, `<table><tr><th></th><th>Piloto</th><th class="op">Equipo</th><th>Tiempo</th><th>Pts</th></tr>${filas}</table><p class="nota">Vuelta rápida: ${ses.car.mejorV ? `${ses.car.mejorV.a.piloto.n}, ${fT(ses.car.mejorV.t)}` : '–'}. Entre paréntesis, los segundos de sanción incluidos.</p>`,
    ses.ch ? [['Ver campeonato', tabla]] : [['Correr de nuevo', () => { ses.tq = cfg.largada === 'clasificar' ? ses.tq : null; previa(); }], ['Menú', alMenu]], ses.c.gp);
}
function tabla() {
  const L = EQUIPOS.flatMap(e => e.pilotos.map(p => ({ e, p, t: camp.pts[p.num] || 0 }))).sort((a, b) => b.t - a.t), ju = EQUIPOS[camp.eq].pilotos[camp.pi], fin = camp.ronda >= 5;
  const C = EQUIPOS.map(e => ({ e, t: e.pilotos.reduce((s, p) => s + (camp.pts[p.num] || 0), 0) })).sort((a, b) => b.t - a.t), yoP = L.findIndex(x => x.p === ju) + 1;
  hoja(fin ? (yoP === 1 ? '¡Campeón del mundo!' : `Campeonato: ${yoP}.º puesto`) : 'Campeonato', `<div class="dos"><div><h3>Pilotos</h3><table>${L.map((x, i) => `<tr class="${x.p === ju ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${x.e.color}"></span>${x.p.n}</td><td>${x.t}</td></tr>`).join('')}</table></div><div><h3>Constructores</h3><table>${C.map((x, i) => `<tr class="${x.e === EQUIPOS[camp.eq] ? 'yo' : ''}"><td>${i + 1}</td><td><span class="pt" style="background:${x.e.color}"></span>${x.e.nombre}</td><td>${x.t}</td></tr>`).join('')}</table></div></div>`,
    fin ? [['Volver al menú', () => { camp = null; alMenu(); }]] : [[`Ir a ${CIRCUITOS[camp.ronda].nombre}`, evento], ['Guardar y salir', alMenu]], fin ? 'Clasificación final' : `Después de ${camp.ronda} de 5 carreras`);
}
function cerrar() { if (ses?.mundo) ses.mundo.liberar(); ses = null; }
function alMenu() { cerrar(); estado = 'menu'; son.silencio(); hud.hidden = true; capa.hidden = true; menu.hidden = false; paso = 0; pintarMenu(); }
function pausa() {
  if (estado !== 'pista') return; estado = 'pausa'; son.silencio();
  const seguir = () => { capa.hidden = true; estado = 'pista'; ult = 0; };
  const ver = () => hoja('Pausa', `<p>${ses.tipo === 'q' ? 'Clasificación' : 'Carrera'} en ${ses.c.nombre}.</p>`, [['Seguir', seguir], ['Controles', () => controles(ver)], ...(ses.tipo === 'q' ? [['Terminar clasificación', finClasif]] : []), ['Abandonar', alMenu]]); ver();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(); });

// ---------- Controles ----------
const tec = {}, toc = {}, MAPA = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'acel', KeyW: 'acel', ArrowDown: 'freno', KeyS: 'freno', Space: 'impulso', ShiftLeft: 'impulso', ShiftRight: 'impulso' };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (estado === 'pista') pausa(); return; }
  if (estado !== 'pista') return; if (MAPA[e.code]) { tec[MAPA[e.code]] = true; e.preventDefault(); } if (e.repeat) return;
  if (e.code === 'KeyB' || e.code === 'KeyP') pedirBox(); if (e.code === 'KeyC') camara = (camara + 1) % 3; if (e.code === 'KeyR') ses.car.reponer(yo()); if (e.code === 'KeyM') avisar(son.alternarMudo() ? 'Sonido apagado' : 'Sonido encendido');
  const g = Object.keys(GOMAS)[+e.key - 1]; if (g) elegir(g);
});
addEventListener('keyup', e => { if (MAPA[e.code]) tec[MAPA[e.code]] = false; }); addEventListener('blur', () => { for (const k in tec) tec[k] = false; for (const k in toc) toc[k] = false; });
document.querySelectorAll('[data-m]').forEach(b => { const k = b.dataset.m, on = e => { e.preventDefault(); toc[k] = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } }, off = () => { toc[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', e => e.preventDefault()); });
let antesPad = [];
function mando() {
  const q = k => tec[k] || toc[k], m = { dir: (q('izq') ? 1 : 0) - (q('der') ? 1 : 0), acel: q('acel') ? 1 : 0, freno: q('freno') ? 1 : 0, impulso: q('impulso'), analogico: false };
  let p = null; try { p = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { }
  if (p) { const x = p.axes[0] || 0, B = i => p.buttons[i]?.value || 0; if (Math.abs(x) > .08) { m.dir = -Math.sign(x) * ((Math.abs(x) - .08) / .92) ** 1.4; m.analogico = true; } m.acel = Math.max(m.acel, B(7)); m.freno = Math.max(m.freno, B(6)); m.impulso ||= B(0) > .5; const f = i => B(i) > .5 && !antesPad[i]; if (f(2)) pedirBox(); if (f(3)) camara = (camara + 1) % 3; if (f(9)) pausa(); antesPad = p.buttons.map(b => b.value > .5); }
  return m;
}
function pedirBox() { const a = yo(); if (ses.tipo !== 'r' || a.box || a.fin || ses.car.fase !== 'carrera') return; a.pideBox = !a.pideBox; avisar(a.pideBox ? `Boxes en esta vuelta: ${GOMAS[a.sigGoma].nombre.toLowerCase()}` : 'Parada cancelada'); pintarGomas(); }
function elegir(g) { if (ses.tipo !== 'r') return; yo().sigGoma = g; pintarGomas(); }
function pintarGomas() { const a = yo(); $('#bbox').classList.toggle('on', a.pideBox || !!a.box); $('#gomas').innerHTML = Object.entries(GOMAS).map(([k, g]) => `<button type="button" data-g="${k}" class="${k === a.sigGoma ? 'on' : ''}" style="--c:${g.color}" aria-label="${g.nombre}">${g.letra}</button>`).join(''); }
$('#bbox').onclick = e => { pedirBox(); e.currentTarget.blur(); }; $('#gomas').onclick = e => { const b = e.target.closest('[data-g]'); if (b) elegir(b.dataset.g); };
$('#bcam').onclick = () => { camara = (camara + 1) % 3; }; $('#brep').onclick = () => ses.car.reponer(yo()); $('#bpau').onclick = pausa;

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
function pintarHud(dt) {
  const a = yo(), c = ses.car, v = a.v * 3.6, tope = [0, 85, 125, 165, 205, 245, 285, 318, 360], mar = a.marcha = (() => { let g = a.marcha || 1; while (g < 8 && v > tope[g]) g++; while (g > 1 && v < tope[g - 1] - 12) g--; return g; })(), rpm = lim((v - tope[mar - 1] * .72) / (tope[mar] - tope[mar - 1] * .72), 0, 1);
  a.rpm = mar === 1 ? .15 + rpm * .85 : .35 + rpm * .65; $('#vel strong').textContent = Math.round(v); $('#vel em').textContent = a.v < .3 ? 'N' : mar; const X = (s, q) => { $(s + ' b').style.transform = `scaleX(${lim(q, 0, 1)})`; };
  X('#rpm', a.rpm); X('#bat', a.bat); $('#bat').classList.toggle('on', a.impulso); X('#dano', a.dano);
  if (tAviso > 0 && (tAviso -= dt) <= 0) $('#aviso').className = '';
  if ((tHud -= dt) > 0) return; tHud = .12;
  X('#desg', 1 - a.desg); $('#desg b').style.background = GOMAS[a.goma].color; $('#lgoma').firstChild.textContent = `${GOMAS[a.goma].nombre} ${Math.round(a.temp)}°`; $('#lgoma').className = a.temp > 118 ? 'cal' : a.temp < 76 ? 'fri' : '';
  $('#vueltaN').textContent = ses.tipo === 'q' ? (a.vuelta < 0 ? 'Aproximación' : `Vuelta ${Math.min(2, a.vuelta + 1)} de 2`) : `Vuelta ${lim(a.vuelta + 1, 1, ses.vueltas)} de ${ses.vueltas}`;
  $('#tiempos').innerHTML = `${a.vuelta >= 0 ? fT(a.tVuelta).slice(0, -2) : '0:00.0'}${a.valida ? '' : ' (anulada)'}${a.ultima ? `<br><small>Última ${fT(a.ultima)}${a.mejor && a.mejor !== a.ultima ? `, mejor ${fT(a.mejor)}` : ''}</small>` : ''}${a.sancion ? `<br>Sanción +${a.sancion} s` : ''}`;
  $('#clima').textContent = c.agua > .84 ? 'Muy mojada' : c.agua > .3 ? 'Mojada' : c.agua > .08 ? 'Húmeda' : ''; $('#ldano').hidden = a.dano < .02;
  pintarCartel(a);
  const n = cfg.tabla === 'cerca' ? (tactil ? 5 : 7) : tactil ? 7 : lim(Math.floor((innerHeight - 100) / 24), 5, 22), T = $('#torre');
  if (ses.tipo === 'r') { const o = c.orden, k = o.indexOf(a), i0 = lim(k - (n >> 1), 0, o.length - n), p0 = c.prog(o[0]); T.hidden = false; T.innerHTML = o.slice(Math.max(0, i0), Math.max(0, i0) + n).map((b, j) => { const dp = p0 - c.prog(b), t = dp / Math.max(b.v, 35); return `<div class="${b === a ? 'yo' : ''}"><span>${j + Math.max(0, i0) + 1}</span><i style="background:${b.equipo.color}"></i><span>${b.piloto.a}</span><s style="color:${b === a && GOMAS[b.goma].letra !== 'S' ? '#555' : GOMAS[b.goma].color}">${GOMAS[b.goma].letra}</s><em>${b.abandono ? 'AB' : b.box ? 'Box' : b.fin ? 'Fin' : b === o[0] ? 'Líder' : dp > ses.P.L ? `+${Math.floor(dp / ses.P.L)} v.` : '+' + t.toFixed(1)}</em></div>`; }).join(''); }
  else { const o = [...ses.tq].filter(q => q[1] && q[0] !== a.piloto.num).map(q => [ses.autos.find(b => b.piloto.num === q[0]), q[1]]); if (a.mejor) o.push([a, a.mejor]); o.sort((x, y) => x[1] - y[1]); const k = a.mejor ? o.findIndex(q => q[0] === a) : 0, i0 = lim(k - (n >> 1), 0, Math.max(0, o.length - n)); T.innerHTML = o.slice(i0, i0 + n).map(([b, t], j) => `<div class="${b === a ? 'yo' : ''}"><span>${i0 + j + 1}</span><i style="background:${b.equipo.color}"></i><span>${b.piloto.a}</span><s></s><em>${fT(t)}</em></div>`).join(''); }
  const g = $('#mapa').getContext('2d'); g.clearRect(0, 0, 300, 300); g.drawImage(mapaB, 0, 0); for (const b of c.orden.slice().reverse().sort((x, y) => x.jugador - y.jugador)) { if (b.abandono) continue; g.beginPath(); g.arc(...mE(b.x, b.y), b === a ? 11 : 7, 0, 7); g.fillStyle = b.equipo.color; g.fill(); g.lineWidth = b === a ? 5 : 2; g.strokeStyle = b === a ? '#ffd21f' : '#101316'; g.stroke(); }
}
function eventos() {
  const c = ses.car; for (const e of c.eventos.splice(0)) {
    if (e.tipo === 'luz') { document.querySelectorAll('#semaforo i').forEach((x, i) => x.classList.toggle('on', i < c.luces)); if (c.luces) son.pip(); }
    else if (e.tipo === 'largada') { $('#semaforo').hidden = true; son.pip(1180, .35); avisar(c.antes ? 'Patinaste al largar' : '¡Largaron!'); }
    else if (e.tipo === 'golpe') { son.golpe(e.fuerza); ses.mundo.chispas(yo(), Math.min(40, 8 + e.fuerza * 3 | 0), Math.sign(yo().lat)); ses.sac = Math.min(1, e.fuerza * .05); }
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
  if (estado === 'menu') {
    if (cam.view) cam.clearViewOffset(); const W = innerWidth, A = innerHeight, vert = W <= 760 && A > W, r = vert ? [0, 0, W, A * .32] : [menu.offsetWidth, 0, W - menu.offsetWidth, A];
    if (autoExh) { autoExh.rotation.y = matchMedia('(prefers-reduced-motion:reduce)').matches ? -.9 : t * .00025 - .9; }
    cam.fov = 34; cam.aspect = r[2] / r[3]; const d = Math.max(7.4, 9.6 / Math.min(1.35, cam.aspect)); cam.position.set(0, d * .3, d); cam.lookAt(0, .5, 0); cam.updateProjectionMatrix();
    ren.setViewport(r[0], A - r[1] - r[3], r[2], r[3]); ren.setScissor(r[0], A - r[1] - r[3], r[2], r[3]); ren.setScissorTest(true); ren.render(exh, cam); ren.setScissorTest(false); return;
  }
  if (!ses?.mundo) return;
  if (estado === 'pista') {
    acum += dt; const m = mando(); while (acum >= H) { ses.car.paso(H, m); acum -= H; } eventos();
    const a = yo(); if (a.fin || a.abandono) { ses.fin += dt; if (ses.fin > 3.2) { ses.tipo === 'q' ? finClasif() : resultados(); return; } }
    pintarHud(dt); son.motor(a.rpm || .2, a.acel, a.v, a.box ? 0 : Math.max(a.derrape, a.bloqueo || a.patina ? .14 : 0), ses.car.lluvia, a.marcha, a.vib);
  }
  if (ses.car) dibujar(estado === 'pista' ? dt : 0, acum / H); else vista(t);
}
function vista(t) { // sobrevuelo mientras se muestran las pantallas previas
  const P = ses.P, p = P.pos(P.L - 60 - 40 * Math.sin(t * .0001), 0), q = P.pos(P.L + 90, 0); marco(); cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(p.x, p.z + 9, -p.y); cam.lookAt(q.x, q.z, -q.y); ses.mundo.animar(.016, cam, { lluvia: ses.clima === 'lluvia' ? .85 : 0, agua: ses.clima === 'lluvia' ? .85 : 0 }, [], innerHeight * pr); pintar(ses.mundo.escena);
}
function marco() { ren.setViewport(0, 0, innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; }
function dibujar(dt, f) {
  if (dt) { fps += (1 / dt - fps) * .03; if ((tCal += dt) > 3) { tCal = 0; const n = fps < 42 ? Math.max(.7, pr * .82) : fps > 57 ? Math.min(prMax, pr * 1.1) : pr; if (cfg.grafica === 'auto' && nivel && fps < 40 && pr <= .72) { ses.lento = (ses.lento || 0) + 1; if (ses.lento > 1) { ses.lento = 0; nivel--; guardar('gp26-nivel', nivel); if (!nivel) ses.mundo.sol.castShadow = false; else post.liberar(); } } else ses.lento = 0;
    if (n !== pr) { pr = n; ren.setPixelRatio(pr); medir(); } } }
  const P = ses.P, ju = yo(); let jx, jy, jz, jr;
  for (const a of ses.car.autos) {
    const g = ses.m3.get(a), x = a.px + (a.x - a.px) * f, y = a.py + (a.y - a.py) * f, z = a.pz + (a.z - a.pz) * f, r = a.pr + ang(a.r - a.pr) * f, j = mod(a.i + 1, P.n), k = mod(a.i - 1, P.n);
    g.position.set(x, z, -y); const pe = Math.atan2(P.z[j] - P.z[k], 2 * P.ds) * Math.cos(r - P.rumbo[a.i]); const ac = a.ax || 0; a.cab = (a.cab || 0) + (lim(ac * .00035, -.017, .009) - (a.cab || 0)) * (1 - Math.exp(-dt * 9)); a.rol = (a.rol || 0) + (lim(a.giro * a.v * .0005, -.026, .026) - (a.rol || 0)) * (1 - Math.exp(-dt * 9));
    g.rotation.set(a.rol, r, pe + a.cab); g.goma(GOMAS[a.goma].color); g.poner(a, dt, ses.car.agua); g.lejos(a !== ju && (a.x - ju.x) ** 2 + (a.y - ju.y) ** 2 > (nivel ? 2500 : 700));
    if (a === ju) { jx = x; jy = y; jz = z; jr = r; }
  }
  marco(); const v = ju.v, kv = lim(v / 90, 0, 1); ses.camR ??= jr; ses.camR += ang(jr - ses.camR) * (1 - Math.exp(-dt * 7)); ses.sac = (ses.sac || 0) * Math.exp(-dt * 6);
  const s = ses.sac * .35 + kv * kv * .01 + (ju.vib ? .035 * Math.min(1, v / 40) : 0), sx = (Math.random() - .5) * s, sy = (Math.random() - .5) * s, vertical = innerHeight > innerWidth;
  if (camara === 2) { const c = Math.cos(jr), q = Math.sin(jr); vA.set(jx - c * .35, jz + 1.22 + sy * .5, -(jy - q * .35)); const p = P.lin(P.z, ju.s + 30); vB.set(jx + c * 30, p + .35, -(jy + q * 30)); cam.fov = (vertical ? 84 : 68) + kv * 10; }
  else { const D = camara ? 5.6 : 7.6, h = camara ? 1.75 : 2.5, c = Math.cos(ses.camR), q = Math.sin(ses.camR), zc = P.lin(P.z, ju.s - D); vA.set(jx - c * D + sx, Math.max(zc, jz - 1) + h + sy, -(jy - q * D)); vB.set(jx + c * 9, P.lin(P.z, ju.s + 9) + .7, -(jy + q * 9)); cam.fov = (vertical ? 74 : 58) + kv * 16; }
  cam.position.copy(vA); cam.lookAt(vB); if (tactil) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (vertical ? .1 : .13), innerWidth, innerHeight); else cam.updateProjectionMatrix();
  ses.mundo.animar(dt, cam, ses.car, ses.car.autos, innerHeight * pr); pintar(ses.mundo.escena, camara === 2 ? kv * .5 : kv);
}
document.fonts?.load('800 40px "Saira Condensed"').catch(() => { }).finally(() => { claveExh = ''; if (estado === 'menu') exhibir(); });
pintarMenu(); requestAnimationFrame(cuadro);
window.__juego = { get ses() { return ses; }, get estado() { return estado; }, get fps() { return fps; }, get nivel() { return nivel; }, ren, foto(x, y, z, a, b, c, f = 50) { cam.clearViewOffset(); cam.fov = f; marco(); cam.updateProjectionMatrix(); cam.position.set(x, z, -y); cam.lookAt(a, c, -b); ses.mundo.animar(0, cam, ses.car || { lluvia: 0, agua: 0 }, []); pintar(ses.mundo.escena); return ren.domElement.toDataURL('image/jpeg', .9); }, set camara(v) { camara = v; } };
