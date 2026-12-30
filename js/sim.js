// Simulación de la carrera: física, rivales, boxes, clima, energía, daños y sanciones. No depende de los gráficos.
import { GOMAS, DIFICULTAD } from './data.js';
import { MU, G, CA, agarreTotal, vCurva, PASTO, LECA, PIANO } from './track.js';

const lim = (x, a, b) => x < a ? a : x > b ? b : x;
const mod = (a, n) => ((a % n) + n) % n;
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const MASA = 770, POT = 640e3, IMPULSO = 140e3, ARRASTRE = 1.02, V_BOX = 80 / 3.6, COMB = 60;
// Chasis: distancia entre ejes, reparto de peso y de carga aerodinámica adelante, altura del centro de gravedad, inercia (I/m)
const EJES = 3.4, PESO_D = .455, AERO_D = .445, H_CG = .3, INERCIA = 1.35, A_D = EJES * (1 - PESO_D), A_T = EJES * PESO_D;
const DERIVA_D = .105, DERIVA_T = .09, AG_T = 1.05; // deriva (rad) en la que cada eje da su máximo agarre
/** Fuerza lateral relativa según la deriva: crece, llega a 1 en el pico y después cae (el auto se va). */
const neum = x => Math.sin(1.3 * Math.atan(2.63 * x)); // curva suave: responde enseguida y, pasado el límite, pierde poco
const neumInv = u => { u = lim(u, -.985, .985); return Math.tan(Math.asin(u) / 1.3) / 2.63; };
/** Nivel de una ayuda: 0 nada, 1 poca, 2 mucha. Las partidas y pruebas viejas usan sí o no. */
export const nivelAyuda = (x, def = 0) => x === undefined ? def : x === true ? 2 : lim(+x || 0, 0, 2);
/** Velocidad máxima (km/h) de cada marcha, de 1.ª a 8.ª. */
export const MARCHAS = [0, 85, 125, 165, 205, 245, 285, 318, 360];
/** Marcha que corresponde a una velocidad (m/s). */
export const marchaDe = v => { let g = 1; while (g < 8 && v * 3.6 > MARCHAS[g]) g++; return g; };
/** Con cambios manuales: cuánto empuja el motor según el régimen de la marcha puesta. Fuera de vueltas no empuja; muy bajo, empuja poco. */
export function empujeMarcha(m, v) { const x = v * 3.6 / MARCHAS[m]; return x > 1.02 ? 0 : m === 1 ? 1 : lim(.35 + (x - .3) * 1.6, .35, 1); }
// Estabilidad por nivel de tracción (0, 1, 2): cuánto sigue el auto al volante, techo de giro, y con cuánta fuerza y desde qué deriva se endereza la cola.
const ESTAB = [[5, 1.1, 34, 1.1], [9, 1.13, 42, 1.05], [16, 1.15, 50, 1]];
const LARGO = 5.3, ANCHO = 1.95;

/** Agarre relativo de un compuesto según el agua en pista (0 seco, 1 empapado). */
export function agarreGoma(tipo, agua) {
  if (tipo === 'inter') return .885 - .105 * agua;
  if (tipo === 'lluvia') return .775 + .025 * agua;
  return GOMAS[tipo].agarre * (1 - .42 * agua);
}
export const esSeco = t => t === 'blando' || t === 'medio' || t === 'duro';
export const mejorGoma = agua => agua > .84 ? 'lluvia' : agua > .3 ? 'inter' : 'medio';

// Órdenes del muro en el modo carrera: cuidar, normal, atacar. ritmo, desgaste y probabilidad de error.
export const RITMOS = { cuidar: { n: 'Cuidar', v: .982, d: .7, e: .4 }, normal: { n: 'Normal', v: 1, d: 1, e: 1 }, atacar: { n: 'Atacar', v: 1.009, d: 1.38, e: 1.9 } };
const ROTURAS = ['motor', 'caja de cambios', 'sistema hidráulico', 'frenos', 'suspensión', 'batería'];

export class Auto {
  constructor(equipo, piloto, ei) {
    Object.assign(this, {
      equipo, piloto, ei, jugador: false, riel: true, x: 0, y: 0, z: 0, r: 0, vx: 0, vy: 0, giro: 0, v: 0, s: 0, lat: 0, i: 0, vlat: 0,
      vuelta: 0, volante: 0, goma: 'medio', desg: 0, usadas: new Set(), bat: 1, impulso: false, dano: 0, frenando: false, acel: 0,
      pideBox: false, sigGoma: 'medio', box: null, tBox: 0, paradas: 0, fin: false, tFin: 0, vueltasFin: 0, abandono: false,
      tVuelta: 0, ultima: 0, mejor: 0, valida: true, sancion: 0, avisos: 0, ritmo: 1, off: 0, reaccion: .2, plan: null,
      mio: false, orden: 'normal', auto: true, falla: 0, grave: false, motivo: '', golpes: 0, fuera: 0, fueraV: 0, derrape: 0, muroT: 0, rebufo: 0, temp: 72, comb: COMB, ala: 0, vib: 0, humo: 0, sup: 0, pAc: 0, pFr: 0, ax: 0, bloqueo: false, patina: false, limD: 0, limT: 0, marcha: 1, fantasma: 0, quieto: 0, error: 0, contra: 0, uso: .4, px: 0, py: 0, pr: 0, pz: 0,
    });
  }
}

export class Carrera {
  /** op: { vueltas, dificultad, clima:'seco'|'lluvia'|'variable', danos, modo:'carrera'|'clasificacion', ayudas:{freno,direccion,acelerador} } */
  constructor(pista, autos, op, azar = Math.random) {
    Object.assign(this, { P: pista, autos, op, azar, t: 0, fase: 'semaforo', tFase: 0, luces: 0, agua: 0, lluvia: 0, eventos: [], lider: null, terminada: false, mejorV: null });
    this.jug = autos.find(a => a.jugador) || null;
    this.apagado = 5.2 + azar() * 1.3;
    const est = pista.L / 62 * op.vueltas;
    this.dosGomas = op.modo === 'carrera' && op.vueltas >= 5;
    if (op.clima === 'lluvia') this.agua = this.lluvia = .7 + azar() * .3;
    if (op.clima === 'variable') { this.moja = azar() < .7; this.cambio = est * (.2 + .35 * azar()); if (!this.moja) this.agua = this.lluvia = .75; this.objLluvia = this.moja ? .55 + .45 * azar() : 0; }
    const dif = this.dif = op.ritmo ?? DIFICULTAD[op.dificultad].ritmo, rotura = a => { if (op.modo === 'carrera' && a.equipo.falla && azar() < a.equipo.falla) { a.falla = (.1 + .88 * azar()) * op.vueltas; a.motivo = ROTURAS[azar() * ROTURAS.length | 0]; } };
    for (const a of autos) {
      if (a.jugador) { a.ritmo = 1; a.usadas.add(a.goma); rotura(a); continue; }
      a.ritmo = dif * a.piloto.nivel;
      a.reaccion = .15 + azar() * .3;
      if (this.agua > .3) a.goma = mejorGoma(this.agua);
      else { a.goma = azar() < .55 ? 'medio' : azar() < .7 ? 'blando' : 'duro'; if (!this.dosGomas && a.goma === 'duro') a.goma = 'medio'; }
      if (op.modo === 'clasificacion' && this.agua < .3) a.goma = 'blando';
      if (this.dosGomas) { a.plan = lim(Math.round(op.vueltas * ({ blando: .36, medio: .5, duro: .62 })[a.goma] + (azar() - .5) * 2), 1, op.vueltas - 2); a.sigGoma = a.goma === 'medio' ? 'duro' : 'medio'; }
      a.usadas.add(a.goma);
      rotura(a);
    }
    if (op.modo === 'clasificacion') for (const a of autos) { a.comb = 5; a.temp = 88; }
  }
  avisar(tipo, texto, extra) { this.eventos.push({ tipo, texto, ...extra }); }

  /** Forma la grilla en el orden dado. */
  grilla(orden) {
    orden.forEach((a, k) => { a.vuelta = -1; a.salida = k; this.ubicar(a, -9 - k * 8, (k % 2 ? -1 : 1) * this.P.hw * .45, 0); a.off = a.lat - this.P.lin(this.P.linea, a.s); });
    this.orden = orden.slice();
  }
  /** Vuelta lanzada: arranca rodando antes de la meta. */
  lanzada(a, desde = 420, v = 45) {
    a.vuelta = -1; const s = -desde; v = Math.min(v, .8 * this.P.lin(this.P.vref, s)); this.ubicar(a, s, this.P.lin(this.P.linea, s), v); this.fase = 'carrera'; this.orden = this.autos.slice();
  }
  ubicar(a, s, lat, v) {
    const p = this.P.pos(s, lat);
    Object.assign(a, { s: mod(s, this.P.L), lat, i: p.i, x: p.x, y: p.y, z: p.z, r: p.r, v, vx: Math.cos(p.r) * v, vy: Math.sin(p.r) * v, giro: 0, vlat: 0, marcha: marchaDe(v) });
    a.px = a.x; a.py = a.y; a.pz = a.z; a.pr = a.r;
  }
  mu(a) {
    const g = agarreGoma(a.goma, this.agua), w = a.desg, dt = (a.temp - 95) / 75;
    const uso = 1 - .07 * w - (w > .75 ? (w - .75) * .5 : 0), calor = 1 - .16 * Math.min(1, dt * dt);
    const sucio = 1 - .07 * a.rebufo * Math.min(1, (a.v / 70) ** 2); // aire turbulento del auto de adelante
    return MU * .98 * a.equipo.carga * g * Math.max(.55, uso) * calor * sucio * (1 - .22 * a.dano) * (1 - .0005 * a.comb);
  }
  prog(a) { return a.vuelta * this.P.L + a.s; }

  /** Velocidad admisible ahora para llegar bien a lo que viene. */
  vAdm(a, mu, extra = 1, fb = .72) {
    const P = this.P, v = Math.max(a.v, 12), b = fb * agarreTotal(mu, v * .75), m = Math.ceil((v * v / (2 * b) + 25) / P.ds);
    let r = 130;
    for (let j = 0; j < m; j++) { const vc = vCurva(P.kl[(a.i + j) % P.n], mu) * extra; const q = vc * vc + 2 * b * Math.max(0, j - 1) * P.ds; if (q < r * r) r = Math.sqrt(q); }
    return r;
  }
  fuerza(a, mu, impulso) { // aceleración a fondo, sin contar el arrastre
    const v = Math.max(a.v, 8), p = (POT + (impulso ? IMPULSO : 0)) * a.equipo.motor;
    return Math.min(p / ((MASA + a.comb) * v), .62 * agarreTotal(mu, v));
  }
  arrastre(a) { return ARRASTRE * (1 - .2 * a.ala) * a.v * a.v / (MASA + a.comb) * (1 - .28 * a.rebufo) * (1 + .1 * a.dano) + .25; }

  paso(dt, mando) {
    this.tFase += dt;
    for (const a of this.autos) { a.px = a.x; a.py = a.y; a.pz = a.z; a.pr = a.r; }
    if (this.fase === 'semaforo') {
      const l = Math.min(5, Math.floor(this.tFase)); if (l !== this.luces) { this.luces = l; this.avisar('luz'); }
      if (this.tFase > this.apagado) { this.fase = 'carrera'; this.tFase = 0; this.luces = 0; this.antes = mando?.acel > .5 && !this.op.ayudas?.acelerador; this.avisar('largada'); }
      return;
    }
    this.t += dt; this.clima(dt);
    for (const a of this.autos) this.rebufoDe(a);
    for (const a of this.autos) {
      if (a.abandono) continue;
      const s0 = a.s;
      if (a.jugador && !a.riel && a.pideBox) { const u = this.P.u(a.s), d = this.P.boxes.ini - u; if (d < 190 && d > 0) this.tomarRiel(a); }
      if (a.riel) this.pasoRiel(a, dt); else this.pasoManejo(a, dt, mando);
      this.cruce(a, s0, dt); this.consumo(a, dt);
      if (a.falla && !a.fin && !a.box && a.vuelta + a.s / this.P.L > a.falla) { a.abandono = true; a.v = a.vx = a.vy = 0; this.avisar('rotura', `Abandona ${a.piloto.n}: ${a.motivo}`, { a }); }
    }
    this.choques();
    this.ordenar();
  }

  clima(dt) {
    if (this.op.clima === 'variable' && this.t > this.cambio) {
      if (!this.avisoClima) { this.avisoClima = true; this.avisar('clima', this.moja ? 'Empieza a llover' : 'Para de llover: la pista se va a secar'); }
      this.lluvia += lim(this.objLluvia - this.lluvia, -dt / 15, dt / 15);
      this.agua += lim(this.lluvia - this.agua, -dt / 90, dt / 45);
    }
  }
  rebufoDe(a) {
    let r = 0;
    if (a.v > 40 && !a.box) for (const b of this.autos) {
      if (b === a || b.box || b.abandono) continue;
      const d = mod(b.s - a.s, this.P.L);
      if (d > 4 && d < 45 && Math.abs(b.lat - a.lat) < 1.8) r = Math.max(r, 1 - (d - 4) / 41);
    }
    a.rebufo = r;
  }

  // ---------- Auto sobre rieles: rivales, boxes y vuelta de honor ----------
  tomarRiel(a) { a.riel = true; a.off = a.lat - this.P.lin(this.P.linea, a.s); a.volante = 0; a.v = Math.hypot(a.vx, a.vy); }
  soltarRiel(a) { a.riel = false; a.pAc = a.pFr = a.ax = a.volante = 0; a.vx = Math.cos(a.r) * a.v; a.vy = Math.sin(a.r) * a.v; a.giro = 0; a.marcha = marchaDe(a.v); }

  pasoRiel(a, dt) {
    const P = this.P, B = P.boxes, L = P.L;
    if (this.fase === 'carrera' && this.op.modo === 'carrera' && this.tFase < a.reaccion) return;
    let mu = this.mu(a), ord = RITMOS[a.orden], rit = a.jugador ? .97 : a.ritmo * ord.v, vm = this.vAdm(a, mu, rit);
    if (a.fin) vm = Math.min(vm * .8, 60);
    const cao = this.op.caos ? (this.agua > .3 ? 3 : 1.4) : 1;
    if (a.error > 0) { a.error -= dt; vm *= a.grave ? .6 : .955; } else if (!a.jugador && !a.box && this.op.modo === 'carrera' && this.azar() < dt * (.004 + (1 - a.piloto.nivel) * .8) * ord.e * cao) { a.error = 1.6; a.grave = !!this.op.caos && !a.fin && this.t > 15 && this.azar() < .22; if (a.grave) { a.error = 3.2; this.avisar('despiste', a.mio ? `Se despista ${a.piloto.n}` : null, { a }); } a.off += this.azar() < .5 ? 1.2 : -1.2; }
    const u = P.u(a.s), lim0 = P.hw - 1.1;
    // --- ¿Entrar a boxes? ---
    if (!a.jugador && !a.fin && !a.box && this.op.modo === 'carrera') this.decidirBox(a, u);
    if (a.pideBox && !a.box && !a.fin) {
      const d = B.ini - u; if (d > 0 && d < 260) vm = Math.min(vm, Math.sqrt(V_BOX * V_BOX + 2 * 28 * d));
      if (u >= B.ini && u < B.ini + 25) { a.box = 'entra'; a.pideBox = false; if (a.jugador) this.avisar('box', 'Calle de boxes: control automático'); }
    }
    let meta;
    if (a.box) {
      const parada = (B.ini + B.fin) / 2 + 6 + (5 - a.ei) * Math.min(15, (B.fin - B.ini - 130) / 11);
      vm = Math.min(vm, V_BOX); mu = Math.min(mu, 1.4);
      meta = B.lat;
      if (a.box === 'entra') {
        const libre = !this.autos.some(b => b !== a && b.ei === a.ei && b.box === 'para');
        const d = parada - (libre ? 0 : 7) - u;
        vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 9 * d)));
        if (d < 10) meta = B.lat + B.lado * 2.2;
        if (libre && (d < .4 || a.v < .15 && d < 1.5)) { a.box = 'para'; a.v = 0; a.tBox = 2.1 + this.azar() * .8 + (a.equipo.pit || 0) + (a.dano > .08 ? 2 + a.dano * 5 : 0); a.tParada = a.tBox; }
      } else if (a.box === 'para') {
        a.v = 0; a.tBox -= dt;
        if (a.tBox <= 0) {
          a.goma = a.sigGoma; a.usadas.add(a.goma); a.desg = 0; a.dano = 0; a.temp = 72; a.paradas++; a.box = 'sale'; a.plan = null;
          if (a.mio) this.avisar('parada', `${a.piloto.a}: parada de ${a.tParada.toFixed(1)} s, goma ${GOMAS[a.goma].nombre.toLowerCase()}`, { a });
          if (a.jugador) this.avisar('box', `Parada: ${a.tParada.toFixed(1)} s. Neumático ${GOMAS[a.goma].nombre.toLowerCase()}`);
        }
        return;
      } else if (u > B.fin - 22 || u < B.ini) {
        meta = B.lado * (P.hw - 1.6);
        if (u > B.fin || u < B.ini) { a.box = null; a.off = a.lat - P.lin(P.linea, a.s); if (a.jugador && !a.fin) { this.soltarRiel(a); this.avisar('box', 'Tenés el control'); return; } }
      }
    } else {
      const ln = P.lin(P.linea, a.s + a.v * .1);
      a.off += lim(-a.off, -1.6 * dt, 1.6 * dt);
      meta = lim(ln + a.off, -lim0, lim0);
    }
    // --- Tránsito ---
    let ad = null, dAd = 1e9;
    for (const b of this.autos) {
      if (b === a || b.abandono || !!b.box !== !!a.box || a.box && b.box === 'para') continue;
      const d = mod(b.s - a.s + L / 2, L) - L / 2, dl = b.lat - a.lat;
      if (d > 0 && d < 60 && d < dAd && Math.abs(dl) < 2.1) { ad = b; dAd = d; }
      if (Math.abs(d) < LARGO + .8 && !a.box) { // al costado: respetar el espacio
        if (dl >= 0 && meta > b.lat - 2.25) meta = b.lat - 2.25; else if (dl < 0 && meta < b.lat + 2.25) meta = b.lat + 2.25;
        meta = lim(meta, -lim0, lim0);
      }
    }
    const recta = vm > a.v + 6;
    if (ad) {
      const dif = a.v - ad.v;
      if (!a.box && dAd < 14 + Math.max(0, dif) * 1.6 && (dif > .6 || vm > ad.v + 5) && !a.fin) {
        let mejor = null;
        for (const q of [1, -1]) {
          const l = ad.lat + q * 2.6; if (Math.abs(l) > lim0) continue;
          let ok = true; for (const c of this.autos) { if (c === a || c === ad || c.box) continue; const d = mod(c.s - a.s + L / 2, L) - L / 2; if (d > -7 && d < dAd + 8 && Math.abs(c.lat - l) < 2.1) ok = false; }
          if (ok && (mejor === null || Math.abs(l - a.lat) < Math.abs(mejor - a.lat))) mejor = l;
        }
        if (mejor !== null) { meta = mejor; a.off = meta - P.lin(P.linea, a.s); }
      }
      const hueco = dAd - LARGO - 1.2;
      if (Math.abs(ad.lat - a.lat) < 2.05) vm = Math.min(vm, Math.max(a.box ? 0 : 3, ad.v + hueco * 1.1));
    }
    if (!a.box && Math.abs(a.lat - P.lin(P.linea, a.s)) > 1.6) vm *= .975;
    // --- Longitudinal ---
    a.impulso = !a.box && !a.fin && recta && a.v > 25 && (a.bat > .55 || a.bat > .06 && (ad || a.usaBat)); a.usaBat = a.impulso;
    const F = this.fuerza(a, mu, a.impulso) * (a.jugador ? 1 : lim(rit / .97, .92, 1)), D = this.arrastre(a) + G * P.pend[a.i];
    const v0 = a.v; a.ala += lim((recta && a.v > 45 && !a.box ? 1 : 0) - a.ala, -8 * dt, 4 * dt);
    if (a.v > vm) a.v = Math.max(vm, a.v - (.95 * agarreTotal(mu, a.v) + D) * dt); else a.v = Math.min(vm, a.v + (F - D) * dt);
    a.frenando = a.v < v0 - 8 * dt; a.acel = a.v >= v0 ? 1 : 0;
    // --- Lateral ---
    const vl = lim((meta - a.lat) * 3.2, -1, 1) * Math.min(a.box ? 5 : 6.5, a.v * .3);
    a.vlat += lim(vl - a.vlat, -22 * dt, 22 * dt); a.lat += a.vlat * dt;
    const k = P.k[a.i];
    a.s = mod(a.s + a.v * dt / lim(1 - k * a.lat, .5, 1.6), L);
    const p = P.pos(a.s, a.lat);
    a.x = p.x; a.y = p.y; a.z = p.z; a.i = p.i;
    const nr = p.r + Math.atan2(a.vlat, Math.max(a.v, 6)); a.giro = ang(nr - a.r) / dt; a.r = nr;
    a.volante = lim(P.kl[a.i] * 14, -1, 1); a.vx = Math.cos(a.r) * a.v; a.vy = Math.sin(a.r) * a.v; a.derrape = 0; a.ax = (a.v - v0) / dt; a.humo = 0; a.sup = 0;
    a.vib = P.superficie(a.i, a.lat + Math.sign(a.lat) * .9) === PIANO ? 1 : 0; a.uso = Math.min(1, Math.hypot(k * a.v * a.v, a.ax) / agarreTotal(mu, a.v));
  }
  decidirBox(a, u) {
    const d = this.P.boxes.ini - u; if (!(d > 250 && d < 290) || a.pideBox) return;
    const v = a.vuelta + 1, quedan = this.op.vueltas - v; // vueltas completas que quedan al salir
    if (quedan < 1) return;
    if (a.mio && !a.auto) { if (a.plan && v >= a.plan) a.pideBox = true; return; } // el muro decide
    const mej = this.agua > .3 ? mejorGoma(this.agua) : null, act = agarreGoma(a.goma, this.agua);
    if (mej && agarreGoma(mej, this.agua) - act > .05 || this.agua < .22 && !esSeco(a.goma)) {
      a.sigGoma = mej || (quedan > this.op.vueltas * .5 ? 'medio' : 'blando'); a.pideBox = true;
    } else if (a.dano > .45 || a.desg > .95 && quedan > 1) { a.pideBox = true; if (this.agua > .3) a.sigGoma = mejorGoma(this.agua); }
    else if (a.plan && v >= a.plan && this.agua < .3) a.pideBox = true;
  }

  // ---------- Auto manejado por el jugador ----------
  // Modelo de dos ejes: cada uno tiene su carga, su deriva y su límite de agarre, que comparte entre doblar y acelerar o frenar.
  pasoManejo(a, dt, m) {
    const P = this.P, ay = this.op.ayudas || {}, tc = nivelAyuda(ay.traccion, 2), fre = nivelAyuda(ay.freno), dirA = nivelAyuda(ay.direccion), ace = nivelAyuda(ay.acelerador), acel2 = ace > 1;
    a.v = Math.hypot(a.vx, a.vy);
    // --- Suelo: cada lado del auto puede pisar algo distinto ---
    const sI = P.superficie(a.i, a.lat + .9), sD = P.superficie(a.i, a.lat - .9), ag = x => x === PASTO ? .66 - .16 * this.agua : x === LECA ? .58 : x === PIANO ? .98 - .1 * this.agua : 1;
    const fr = x => x === PASTO ? 1.8 + a.v * .045 : x === LECA ? 5 + a.v * .06 : 0;
    const mu = this.mu(a) * (ag(sI) + ag(sD)) / 2, roce = (fr(sI) + fr(sD)) / 2, tiron = fr(sI) - fr(sD), pasto = sI === PASTO && sD === PASTO || sI === LECA && sD === LECA;
    a.sup = Math.max(sI === PIANO ? 0 : sI, sD === PIANO ? 0 : sD); a.vib = a.v < 4 ? 0 : sI === PIANO || sD === PIANO ? 1 : a.sup ? .7 : 0;
    const rel = Math.cos(a.r - P.rumbo[a.i]), pend = P.pend[a.i] * rel, bache = lim(a.v * a.v * P.kz[a.i] / G, -.45, .6);
    const g0 = G * (1 + bache), aero = CA * (1 - .35 * a.ala) * a.v * a.v, Gt = mu * (g0 + aero);
    // --- Mandos --- (resp: qué tan rápido llega a fondo el volante con teclas; suave: rapidez de todo el volante; frenos: fuerza máxima del pedal)
    const dir = lim(m.dir, -1, 1), vel = (m.analogico ? 14 : dir * a.volante < 0 || Math.abs(dir) < Math.abs(a.volante) ? 11 : (7.5 - 2 * Math.min(1, a.v / 80)) * (m.resp ?? 1)) * (m.suave ?? 1);
    a.volante += lim(dir - a.volante, -vel * dt, vel * dt);
    let ac = m.acel, fn = m.freno; if (acel2) ac = 1; if (fn > .05) ac = 0;
    if (!pasto) {
      if (fre) { const vm = fre > 1 ? this.vAdm(a, mu, .97, .55) : this.vAdm(a, mu, 1.03, .66); if (a.v > vm) { fn = Math.max(fn, lim((a.v - vm) * .5, 0, 1)); ac = 0; } else if (fre > 1 && a.v > vm - 1.5) ac = Math.min(ac, .4); }
      if (ace === 1 && ac > 0) ac = Math.min(ac, lim((this.vAdm(a, mu, 1, .6) - a.v) * .4, 0, 1)); // levanta el pie si se llega pasado
    }
    a.pAc += lim(ac - a.pAc, -16 * dt, (m.analogico ? 20 : 9) * dt); a.pFr += lim(fn - a.pFr, -16 * dt, (m.analogico ? 20 : 11) * dt);
    if (fn > .05) a.pAc = 0;
    const kMax = Math.min(.15, (tc === 2 ? 1.01 : 1.04) * Gt / Math.max(a.v * a.v, 1)); let k = lim(a.volante, -1, 1) * kMax, recto = 0;
    for (let j = 0; j < 40; j += 5) recto = Math.max(recto, Math.abs(P.kl[(a.i + j) % P.n]));
    if (dirA && a.v > 8) {
      const j = (a.i + Math.round(a.v * .12 / P.ds)) % P.n, err = ang(P.rumbo[j] - a.r), quieto = 1 - Math.min(1, Math.abs(a.volante) * 1.5), f = dirA > 1 ? 1 : .5;
      k += f * (.6 * lim(P.kl[j], -kMax, kMax) * (1 - .6 * Math.abs(a.volante)) + quieto * lim(err * .05, -.012, .012));
      if (Math.cos(err) > 0) k += f * lim((lim(a.lat, -P.hw + 1.6, P.hw - 1.6) - a.lat) * .006, -.012, .012); // cerca del borde y en el pasto acompaña hacia adentro
      k = lim(k, -kMax, kMax);
    }
    a.ala += lim((a.pAc > .9 && a.v > 45 && recto < .0022 && Math.abs(a.volante) < .5 ? 1 : 0) - a.ala, -8 * dt, 4 * dt);
    a.impulso = !!m.impulso && a.bat > .01 && a.pAc > .5 && a.v > 15;
    if (this.op.manual) { a.marcha = lim((a.marcha || 1) + (m.sube || 0), 1, 8); if (m.baja && a.marcha > 1 && a.v * 3.6 < MARCHAS[a.marcha - 1] * 1.04) a.marcha--; }
    const motor = this.fuerza(a, mu, a.impulso) * (this.op.manual ? empujeMarcha(a.marcha, a.v) : 1), delta = Math.atan(EJES * k) + (DERIVA_D - DERIVA_T) * neumInv(a.v * a.v * k / Math.max(Gt, 1));
    const patinada = this.op.modo === 'carrera' && this.tFase < 1.3 && a.vuelta < 0 && this.antes;
    a.bloqueo = a.patina = false; let dMax = 0, dD = 0, dT = 0;
    const N = 4, h = dt / N;
    for (let q = 0; q < N; q++) {
      const c = Math.cos(a.r), s = Math.sin(a.r); let vf = a.vx * c + a.vy * s, vl = -a.vx * s + a.vy * c;
      const den = Math.max(Math.abs(vf), 3), bD = Math.atan2(vl + A_D * a.giro, den), tope = DERIVA_D * [1.35, 1.2, 1.05][tc], dl = vf > 6 ? lim(delta, bD - tope, bD + tope) : delta, aD = bD - dl * Math.sign(vf || 1), aT = Math.atan2(vl - A_T * a.giro, den);
      const tot = g0 + aero, nD = lim(g0 * PESO_D + aero * AERO_D - a.ax * H_CG / EJES, tot * .12, tot * .88), nT = tot - nD, mD = mu * nD, mT = mu * nT * AG_T;
      let yD = -mD * neum(aD / DERIVA_D), yT = -mT * neum(aT / DERIVA_T), xD = 0, xT = 0;
      dD = Math.max(dD, Math.abs(aD) / DERIVA_D); dT = Math.max(dT, Math.abs(aT) / DERIVA_T); dMax = Math.max(dMax, dD, dT);
      // Motor: solo al eje trasero
      if (a.pAc > 0 && a.pFr < .05) {
        let F = motor * a.pAc * (patinada ? .5 : 1);
        if (tc) xT = Math.min(F, Math.max(mT * (tc > 1 ? .16 : .34), Math.sqrt(Math.max(0, (mT * (tc > 1 ? .97 : 1.04)) ** 2 - yT * yT)))) * (Math.abs(aT) > DERIVA_T * 1.5 ? (tc > 1 ? .4 : .7) : 1);
        else if (F > mT * .98 || F * F + yT * yT > (mT * 1.06) ** 2) { a.patina = true; xT = Math.min(F, mT * .82); yT *= .84; }
        else { xT = F; yT *= Math.sqrt(Math.max(.35, 1 - (F / mT) ** 2)); }
      } else if (a.pFr < .05) xT = -Math.sign(vf) * Math.min(1.8, Math.abs(vf)); // freno motor
      // Frenos: 57 % adelante
      if (a.pFr > .04) {
        if (vf > .5) {
          const eje = (d, mx, y) => {
            if (tc) { const x = Math.min(d, Math.max(mx * .5, Math.sqrt(Math.max(0, (mx * .97) ** 2 - y * y)))); return [-x, y * Math.sqrt(Math.max(.4, 1 - (x / mx) ** 2 * .7))]; }
            if (d > mx) { a.bloqueo = true; return [-mx * .88, y * .5]; }
            return [-d, y * Math.sqrt(Math.max(.25, 1 - (d / mx) ** 2))];
          };
          const d = a.pFr * (m.frenos ?? 1) * Gt * (tc ? 1.06 : 1.05); [xD, yD] = eje(d * .57, mD, yD); [xT, yT] = eje(d * .43, mT, yT);
        } else if (vf > -7) xT = -5 * a.pFr;
      }
      const cd = Math.cos(dl), sd = Math.sin(dl), D = this.arrastre(a) + roce;
      let ax = xD * cd - yD * sd + xT - Math.sign(vf) * Math.min(D, Math.abs(vf) / h) - G * pend, ay2 = yD * cd + xD * sd + yT;
      const par = (A_D * (yD * cd + xD * sd) - A_T * yT) / INERCIA + tiron * .22;
      if (Math.abs(vf) < .4 && a.pAc + a.pFr < .05) ax = -vf / h * .5;
      const lento = lim((Math.abs(vf) - 2.5) / 4, 0, 1); // a paso de hombre los neumáticos no derivan: giro geométrico
      a.giro += par * h * lento;
      a.giro += (vf * Math.tan(delta) / EJES - a.giro) * (1 - lento);
      const [gan, techo, est, lb] = ESTAB[tc]; a.giro += ((lim(vf * k, -techo * Gt / den, techo * Gt / den) - a.giro) * Math.min(1 / h, gan) + (aT - lim(aT, -DERIVA_T * lb, DERIVA_T * lb)) * est) * h * lento; // control de estabilidad; sin ayudas queda solo la propia del auto
      vf += ax * h; vl += ay2 * h * lento; vl *= lento + (1 - lento) * .7;
      a.vx = c * vf - s * vl; a.vy = s * vf + c * vl; a.r = ang(a.r + a.giro * h); a.x += a.vx * h; a.y += a.vy * h;
      a.ax += (ax - a.ax) * Math.min(1, 14 * h); a.uso = Math.min(1.2, Math.hypot(ax, ay2) / Math.max(Gt, 1)); a.v = Math.abs(vf);
    }
    // Cuánto falta para el límite de cada eje (1 = justo ahí): lo usan el sonido, la vibración y la cámara. Con el pedal cuenta también el freno.
    const u = Math.min(1, a.v / 12), q = Math.min(1, dt * 14); a.limD += (Math.min(1.6, Math.max(dD, a.bloqueo ? 1.4 : 0)) * u - a.limD) * q; a.limT += (Math.min(1.6, Math.max(dT, a.patina ? 1.4 : 0)) * u - a.limT) * q;
    a.derrape = lim(dMax - 1, 0, 3) * .12; a.humo = a.v > 6 && (a.bloqueo || a.patina || a.derrape > .1) ? 1 : 0;
    a.frenando = a.pFr > .1 && a.v > 1; a.acel = a.pAc;
    a.fantasma = Math.max(0, a.fantasma - dt); a.quieto = a.v < 3 && (a.sup || Math.abs(a.lat) > P.hw || rel < .3) ? a.quieto + dt : 0; if (a.quieto > 1.5 && a.quieto - dt <= 1.5) this.avisar('contra', 'Volvé a la pista con Reponer');
    a.contra = rel < -.2 ? a.contra + dt : 0; if (a.contra > 1.5 && a.contra - dt <= 1.5) this.avisar('contra', 'Estás al revés: usá Reponer');
    this.proyectar(a); this.muros(a, dt); this.limites(a, dt, Math.abs(a.lat) > P.hw + 1.1);
  }
  proyectar(a) {
    const P = this.P; let mejor = 1e9, mi = a.i;
    for (let q = -6; q <= 6; q++) { const i = mod(a.i + q, P.n), d = (a.x - P.x[i]) ** 2 + (a.y - P.y[i]) ** 2; if (d < mejor) { mejor = d; mi = i; } }
    const dx = a.x - P.x[mi], dy = a.y - P.y[mi];
    a.i = mi; a.s = mod(mi * P.ds + dx * P.tx[mi] + dy * P.ty[mi], P.L); a.lat = -P.ty[mi] * dx + P.tx[mi] * dy; a.z = P.lin(P.z, a.s);
  }
  muros(a, dt) {
    const P = this.P, izq = P.muro[0][a.i] - .95, der = -(P.muro[1][a.i] - .95); a.muroT = Math.max(0, a.muroT - dt);
    const ex = a.lat > izq ? a.lat - izq : a.lat < der ? a.lat - der : 0; if (!ex) return;
    const nx = -P.ty[a.i], ny = P.tx[a.i], q = Math.sign(ex); a.x -= nx * ex; a.y -= ny * ex; a.lat -= ex;
    const vn = (a.vx * nx + a.vy * ny) * q;
    if (vn > 0) {
      a.vx -= nx * vn * 1.15 * q; a.vy -= ny * vn * 1.15 * q;
      const roce = 1 - Math.min(.28, vn * .02); a.vx *= roce; a.vy *= roce;
      if (vn > 2.5) { this.golpe(a, Math.max(0, vn - 3) * .012); this.avisar('golpe', null, { fuerza: vn }); }
      const err = ang(P.rumbo[a.i] - a.r); if (Math.cos(err) > 0) a.r += err * .4;
      a.giro *= .3;
    } else { a.vx *= 1 - .3 * dt; a.vy *= 1 - .3 * dt; }
  }
  golpe(a, d) {
    if (!this.op.danos || a.box || a.fin) return;
    a.golpes += d; const antes = a.dano; a.dano = Math.min(1, a.dano + d);
    if (!a.jugador) { a.dano = Math.min(.6, a.dano); return; }
    if (a.dano >= 1) { a.abandono = true; a.v = a.vx = a.vy = 0; this.avisar('abandono', 'Daño total: abandonás la carrera'); }
    else if (antes < .3 && a.dano >= .3) this.avisar('dano', 'Alerón dañado: conviene parar en boxes');
  }
  limites(a, dt, fuera) {
    const P = this.P;
    if (fuera) { a.fuera += dt; a.fueraV += dt * (a.v / P.vref[a.i]); }
    else if (a.fuera) {
      if (a.fuera > .35 && a.fueraV / a.fuera > .62 && !P.cfg.urbano && a.vuelta >= 0) {
        if (this.op.modo === 'clasificacion') { if (a.valida) this.avisar('sancion', 'Límites de pista: vuelta anulada'); a.valida = false; }
        else { a.avisos++; if (a.avisos > 3) this.sancionar(a, 5, 'Límites de pista'); else this.avisar('sancion', `Límites de pista: aviso ${a.avisos} de 3`); }
      }
      a.fuera = a.fueraV = 0;
    }
  }
  sancionar(a, s, por) { if (a.fin || this.op.modo !== 'carrera') return; a.sancion += s; this.avisar('sancion', `${por}: +${s} s`); }
  /** El auto que se manejaba sigue solo hasta el final. */
  soltarMando(a) { a.jugador = false; this.jug = null; a.ritmo = this.dif * a.piloto.nivel; a.auto = true; if (this.dosGomas && a.usadas.size < 2 && [...a.usadas].every(esSeco)) { a.plan = Math.max(1, Math.min(this.op.vueltas - 2, Math.max(a.vuelta + 1, Math.round(this.op.vueltas * .5)))); if (a.sigGoma === a.goma || !esSeco(a.sigGoma)) a.sigGoma = a.goma === 'medio' ? 'duro' : 'medio'; } if (!a.riel && !a.abandono) this.tomarRiel(a); }
  /** Devuelve el auto a la pista. Si estaba afuera, cruzado o parado sale rodando y, por dos segundos, no choca con nadie. */
  reponer(a) {
    if (a.riel || a.abandono) return false; const P = this.P, m = P.hw - 2, mal = this.fase === 'carrera' && this.t > 8 && (a.fuera > 0 || a.contra > .5 || a.quieto > 1);
    this.ubicar(a, a.s, mal ? lim(P.lin(P.linea, a.s), -m, m) : lim(a.lat, -m, m), mal ? Math.min(20, .5 * P.vref[a.i]) : 0); a.volante = a.pAc = a.pFr = a.ax = a.contra = a.quieto = 0; a.fuera = a.fueraV = 0; if (mal) a.fantasma = 2; return mal;
  }

  choques() {
    const L = this.P.L, A = this.autos;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (a.abandono || b.abandono || a.box || b.box || a.fantasma > 0 || b.fantasma > 0) continue;
      const d = mod(a.s - b.s + L / 2, L) - L / 2; if (Math.abs(d) >= LARGO) continue;
      const l = a.lat - b.lat; if (Math.abs(l) >= ANCHO) continue;
      const pl = ANCHO - Math.abs(l), ps = LARGO - Math.abs(d);
      if (pl < ps * .6) { // costado
        const q = l >= 0 ? 1 : -1; this.empujar(a, 0, q * pl / 2, .5); this.empujar(b, 0, -q * pl / 2, .5);
        if (a.jugador || b.jugador) this.avisar('roce');
      } else {
        const [t, f] = d < 0 ? [a, b] : [b, a], dv = t.v - f.v; // t = el de atrás
        this.empujar(t, -ps / 2, 0); this.empujar(f, ps / 2, 0);
        if (dv > 0) {
          this.cambiarV(t, -dv * .62); this.cambiarV(f, dv * .4); if (!f.riel) f.giro += (f.lat - t.lat) * -Math.min(dv, 12) * .02;
          if (dv > 3) { this.golpe(t, dv * .017); this.golpe(f, dv * .008); }
          if (t.jugador || f.jugador) this.avisar('golpe', null, { fuerza: dv });
          if (t.jugador && !t.riel && dv > 9 && this.t > 12 && !(t.tToque > this.t - 6)) { t.tToque = this.t; this.sancionar(t, 5, `Provocar un choque con ${f.piloto.a}`); }
        }
      }
    }
  }
  empujar(a, ds, dl, frena = 0) {
    const P = this.P;
    if (a.riel) { a.s = mod(a.s + ds, P.L); a.lat = lim(a.lat + dl, -P.hw - .5, P.hw + .5); if (dl) { a.off += dl; a.vlat = dl * 6; } const p = P.pos(a.s, a.lat); a.x = p.x; a.y = p.y; a.i = p.i; a.z = p.z; if (frena) a.v *= 1 - frena * .004; }
    else {
      const tx = P.tx[a.i], ty = P.ty[a.i]; a.x += tx * ds - ty * dl; a.y += ty * ds + tx * dl;
      if (dl) { const vn = -a.vx * ty + a.vy * tx; if (vn * dl < 0) { a.vx += ty * vn * 1.1; a.vy -= tx * vn * 1.1; } }
      this.proyectar(a);
    }
  }
  cambiarV(a, dv) { if (a.riel) a.v = Math.max(0, a.v + dv); else { a.vx += Math.cos(a.r) * dv; a.vy += Math.sin(a.r) * dv; a.v = Math.max(0, a.v + dv); } }

  consumo(a, dt) {
    if (a.fin || a.box) return;
    const P = this.P, vida = GOMAS[a.goma].vida * Math.max(3, this.op.vueltas) * (this.op.modo === 'clasificacion' ? 6 : 1);
    let f = (a.jugador ? 1 : RITMOS[a.orden].d) * (a.equipo.cuida || 1) + a.derrape * 4 + (a.bloqueo ? 2.5 : 0) + (a.patina ? 1.2 : 0) + Math.max(0, a.temp - 105) * .03;
    const seco = esSeco(a.goma), eq = 62 + 50 * GOMAS[a.goma].calor * a.uso + Math.min(70, a.derrape * 260) + (a.bloqueo || a.patina ? 45 : 0) - this.agua * (seco ? 28 : 12) + (!seco && this.agua < .25 ? 30 : 0);
    a.temp = Math.min(150, a.temp + (eq - a.temp) * dt / 13); a.comb = Math.max(3, a.comb - (COMB - 4) * a.v * dt / (P.L * this.op.vueltas)); if (!esSeco(a.goma) && this.agua < .25) f *= 3; if (esSeco(a.goma) && this.agua > .5) f *= .7;
    a.desg = Math.min(1, a.desg + a.v * dt / (P.L * vida) * f);
    if (a.impulso) a.bat = Math.max(0, a.bat - dt / 11); else if (a.frenando) a.bat = Math.min(1, a.bat + dt / 11); else a.bat = Math.min(1, a.bat + dt / 130);
  }
  cruce(a, s0, dt) {
    const L = this.P.L; a.tVuelta += dt;
    if (s0 > L * .75 && a.s < L * .25) {
      const exc = a.s / Math.max(a.v, 1); a.vuelta++;
      if (a.vuelta > 0) {
        a.ultima = a.tVuelta - exc;
        if (a.valida && (!a.mejor || a.ultima < a.mejor)) a.mejor = a.ultima;
        if (a.valida && (!this.mejorV || a.ultima < this.mejorV.t)) { this.mejorV = { t: a.ultima, a }; if (this.op.modo === 'carrera' && a.vuelta > 1) this.avisar('rapida', `Vuelta rápida: ${a.piloto.a}`); }
        if (a.jugador) this.avisar('vuelta', null, { t: a.ultima, valida: a.valida });
      }
      a.tVuelta = exc; a.valida = true;
      if (!a.fin && a.vuelta > 0 && (a.vuelta >= this.op.vueltas || this.lider)) {
        a.fin = true; a.tFin = this.t - exc; a.vueltasFin = a.vuelta; this.lider ||= a; a.pideBox = false;
        if (this.dosGomas && [...a.usadas].every(esSeco) && a.usadas.size < 2) { a.sancion += 30; if (a.jugador) this.avisar('sancion', 'No usaste dos compuestos: +30 s'); }
        if (a.jugador) { if (!a.riel) this.tomarRiel(a); this.avisar('fin', 'Bandera a cuadros'); }
      }
    } else if (s0 < L * .25 && a.s > L * .75) a.vuelta--;
  }
  ordenar() {
    const p = a => a.abandono ? -1e9 : a.fin ? 1e9 + a.vueltasFin * 1e6 - a.tFin : this.prog(a);
    this.orden = this.autos.slice().sort((a, b) => p(b) - p(a));
  }
  /** Copia de todo lo que cambia en la carrera, para poder volver atrás. */
  foto() { const { P, autos, op, azar, eventos, ...c } = this; return { c: { ...c, orden: [...this.orden] }, A: autos.map(a => ({ ...a, usadas: new Set(a.usadas) })) }; }
  volver(f) {
    Object.assign(this, f.c, { orden: [...f.c.orden], eventos: [] });
    this.autos.forEach((a, i) => { const x = a.x, y = a.y, z = a.z, r = a.r; Object.assign(a, { tToque: undefined, tAviso: undefined }, f.A[i], { usadas: new Set(f.A[i].usadas), hu: null, px: x, py: y, pz: z, pr: r }); });
  }
  /** Completa lo que falta después de que termina el jugador. */
  completar(max = 240) { for (let t = 0; t < max && this.autos.some(a => !a.fin && !a.abandono); t += 1 / 30) this.paso(1 / 30); }
  /** Clasificación final con sanciones aplicadas. */
  resultado() {
    const c = a => a.abandono ? 0 : a.fin ? a.vueltasFin : a.vuelta;
    const l = this.autos.map(a => ({ a, vueltas: c(a), t: (a.fin ? a.tFin : this.t + 1e4 - this.prog(a) / 100) + a.sancion }));
    return l.sort((p, q) => (p.a.abandono - q.a.abandono) || q.vueltas - p.vueltas || p.t - q.t);
  }
}

/** Tiempo de una vuelta lanzada de un auto solo (para la clasificación de los rivales). */
export function vueltaSola(pista, equipo, piloto, op, agua, azar = Math.random) {
  const a = new Auto(equipo, piloto, 0);
  const c = new Carrera(pista, [a], { ...op, modo: 'clasificacion', vueltas: 1, clima: 'seco' }, azar);
  c.agua = agua; a.goma = agua > .3 ? mejorGoma(agua) : 'blando';
  c.lanzada(a);
  for (let t = 0; t < 400 && !a.fin; t += 1 / 30) c.paso(1 / 30);
  return a.mejor * (1 + (azar() - .5) * .006);
}
