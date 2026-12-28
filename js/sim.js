// Simulación de la carrera: física, rivales, boxes, clima, energía, daños y sanciones. No depende de los gráficos.
import { GOMAS, DIFICULTAD } from './data.js';
import { MU, G, agarreTotal, vCurva } from './track.js';

const lim = (x, a, b) => x < a ? a : x > b ? b : x;
const mod = (a, n) => ((a % n) + n) % n;
const ang = a => Math.atan2(Math.sin(a), Math.cos(a));
const MASA = 800, POT = 610e3, IMPULSO = 140e3, ARRASTRE = .87, V_BOX = 80 / 3.6;
const LARGO = 5.3, ANCHO = 1.95;

/** Agarre relativo de un compuesto según el agua en pista (0 seco, 1 empapado). */
export function agarreGoma(tipo, agua) {
  if (tipo === 'inter') return .885 - .105 * agua;
  if (tipo === 'lluvia') return .775 + .025 * agua;
  return GOMAS[tipo].agarre * (1 - .42 * agua);
}
export const esSeco = t => t === 'blando' || t === 'medio' || t === 'duro';
export const mejorGoma = agua => agua > .84 ? 'lluvia' : agua > .3 ? 'inter' : 'medio';

export class Auto {
  constructor(equipo, piloto, ei) {
    Object.assign(this, {
      equipo, piloto, ei, jugador: false, riel: true, x: 0, y: 0, z: 0, r: 0, vx: 0, vy: 0, giro: 0, v: 0, s: 0, lat: 0, i: 0, vlat: 0,
      vuelta: 0, volante: 0, goma: 'medio', desg: 0, usadas: new Set(), bat: 1, impulso: false, dano: 0, frenando: false, acel: 0,
      pideBox: false, sigGoma: 'medio', box: null, tBox: 0, paradas: 0, fin: false, tFin: 0, vueltasFin: 0, abandono: false,
      tVuelta: 0, ultima: 0, mejor: 0, valida: true, sancion: 0, avisos: 0, ritmo: 1, off: 0, reaccion: .2, plan: null,
      fuera: 0, fueraV: 0, derrape: 0, muroT: 0, rebufo: 0, px: 0, py: 0, pr: 0, pz: 0,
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
    const dif = DIFICULTAD[op.dificultad].ritmo;
    for (const a of autos) {
      if (a.jugador) { a.ritmo = 1; a.usadas.add(a.goma); continue; }
      a.ritmo = dif * a.piloto.nivel;
      a.reaccion = .15 + azar() * .3;
      if (this.agua > .3) a.goma = mejorGoma(this.agua);
      else { a.goma = azar() < .55 ? 'medio' : azar() < .7 ? 'blando' : 'duro'; if (!this.dosGomas && a.goma === 'duro') a.goma = 'medio'; }
      if (op.modo === 'clasificacion' && this.agua < .3) a.goma = 'blando';
      if (this.dosGomas) { a.plan = lim(Math.round(op.vueltas * ({ blando: .36, medio: .5, duro: .62 })[a.goma] + (azar() - .5) * 2), 1, op.vueltas - 2); a.sigGoma = a.goma === 'medio' ? 'duro' : 'medio'; }
      a.usadas.add(a.goma);
    }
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
    Object.assign(a, { s: mod(s, this.P.L), lat, i: p.i, x: p.x, y: p.y, z: p.z, r: p.r, v, vx: Math.cos(p.r) * v, vy: Math.sin(p.r) * v, giro: 0, vlat: 0 });
    a.px = a.x; a.py = a.y; a.pz = a.z; a.pr = a.r;
  }
  mu(a) {
    const g = agarreGoma(a.goma, this.agua), w = a.desg;
    const uso = 1 - .07 * w - (w > .75 ? (w - .75) * .5 : 0);
    return MU * a.equipo.carga * g * Math.max(.55, uso) * (1 - .22 * a.dano);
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
    return Math.min(p / (MASA * v), .62 * agarreTotal(mu, v));
  }
  arrastre(a) { return ARRASTRE * a.v * a.v / MASA * (1 - .28 * a.rebufo) * (1 + .1 * a.dano) + .25; }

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
      if (a.riel) this.pasoRiel(a, dt); else { this.pasoManejo(a, dt / 2, mando); this.pasoManejo(a, dt / 2, mando); }
      this.cruce(a, s0, dt); this.consumo(a, dt);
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
  soltarRiel(a) { a.riel = false; a.vx = Math.cos(a.r) * a.v; a.vy = Math.sin(a.r) * a.v; a.giro = 0; }

  pasoRiel(a, dt) {
    const P = this.P, B = P.boxes, L = P.L;
    if (this.fase === 'carrera' && this.op.modo === 'carrera' && this.tFase < a.reaccion) return;
    let mu = this.mu(a), rit = a.jugador ? .97 : a.ritmo, vm = this.vAdm(a, mu, rit);
    if (a.fin) vm = Math.min(vm * .8, 60);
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
        if (libre && (d < .4 || a.v < .15 && d < 1.5)) { a.box = 'para'; a.v = 0; a.tBox = 2.1 + this.azar() * .8 + (a.dano > .08 ? 2 + a.dano * 5 : 0); a.tParada = a.tBox; }
      } else if (a.box === 'para') {
        a.v = 0; a.tBox -= dt;
        if (a.tBox <= 0) {
          a.goma = a.sigGoma; a.usadas.add(a.goma); a.desg = 0; a.dano = 0; a.paradas++; a.box = 'sale'; a.plan = null;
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
    const F = this.fuerza(a, mu, a.impulso) * (a.jugador ? 1 : lim(rit / .97, .92, 1)), D = this.arrastre(a);
    const v0 = a.v;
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
    a.volante = lim(P.kl[a.i] * 14, -1, 1); a.vx = Math.cos(a.r) * a.v; a.vy = Math.sin(a.r) * a.v; a.derrape = 0;
  }
  decidirBox(a, u) {
    const d = this.P.boxes.ini - u; if (!(d > 250 && d < 290) || a.pideBox) return;
    const v = a.vuelta + 1, quedan = this.op.vueltas - v; // vueltas completas que quedan al salir
    if (quedan < 1) return;
    const mej = this.agua > .3 ? mejorGoma(this.agua) : null, act = agarreGoma(a.goma, this.agua);
    if (mej && agarreGoma(mej, this.agua) - act > .05 || this.agua < .22 && !esSeco(a.goma)) {
      a.sigGoma = mej || (quedan > this.op.vueltas * .5 ? 'medio' : 'blando'); a.pideBox = true;
    } else if (a.dano > .45 || a.desg > .95 && quedan > 1) { a.pideBox = true; if (this.agua > .3) a.sigGoma = mejorGoma(this.agua); }
    else if (a.plan && v >= a.plan && this.agua < .3) a.pideBox = true;
  }

  // ---------- Auto manejado por el jugador ----------
  pasoManejo(a, dt, m) {
    const P = this.P, ay = this.op.ayudas || {}, c = Math.cos(a.r), s = Math.sin(a.r);
    let vf = a.vx * c + a.vy * s, vl = -a.vx * s + a.vy * c; a.v = Math.abs(vf);
    const fuera = Math.abs(a.lat) > P.hw + 1.1, pasto = fuera && !P.cfg.urbano;
    let mu = this.mu(a) * (pasto ? .55 : 1);
    const Gt = agarreTotal(mu, a.v);
    // dirección progresiva
    const dir = lim(m.dir, -1, 1), vel = m.analogico ? 9 : (Math.abs(dir) > Math.abs(a.volante) && dir * a.volante >= 0 ? 3.6 : 7);
    a.volante += lim(dir - a.volante, -vel * dt, vel * dt);
    let acel = ay.acelerador ? 1 : m.acel, freno = m.freno;
    if (freno > .05) acel = 0;
    if (ay.freno && !pasto) { const vm = this.vAdm(a, mu, .96, .52); if (a.v > vm) { freno = Math.max(freno, lim((a.v - vm) * .5, 0, 1)); acel = 0; } else if (a.v > vm - 1.5) acel = Math.min(acel, .4); }
    const kMax = Math.min(.15, 1.1 * Gt / Math.max(a.v * a.v, 1));
    let k = a.volante * kMax;
    if (ay.direccion && vf > 8) {
      const j = (a.i + Math.round(a.v * .12 / P.ds)) % P.n;
      const err = ang(P.rumbo[j] - a.r), quieto = 1 - Math.min(1, Math.abs(a.volante) * 1.5);
      k += .55 * lim(P.kl[j], -kMax, kMax) * (1 - .35 * Math.abs(a.volante));
      k += quieto * lim(err * .035, -.01, .01);
      k = lim(k, -kMax, kMax);
    }
    // longitudinal, repartiendo el agarre con el giro
    const usoL = lim(a.v * a.v * Math.abs(k) / Gt, 0, 1), queda = Math.sqrt(Math.max(.12, 1 - usoL * usoL * .9));
    a.impulso = !!m.impulso && a.bat > .01 && acel > .5 && a.v > 15;
    let ax = 0;
    if (acel > 0) {
      let F = this.fuerza(a, mu, a.impulso);
      if (this.op.modo === 'carrera' && this.tFase < 1.3 && a.vuelta < 0 && this.antes) F *= .5; // patinó por acelerar antes
      ax += Math.min(F, Gt * .62 * queda) * acel;
    }
    if (freno > 0) { if (vf > .6) ax -= freno * Gt * .92 * queda; else ax -= vf > -6 ? 5 * freno : 0; }
    ax -= Math.sign(vf) * (this.arrastre(a) + (pasto ? 5 + a.v * .06 : 0) + (acel + freno < .05 ? 1.6 : 0));
    const v0 = vf; vf += ax * dt; if (v0 > 0 && vf < 0 && freno < .05) vf = 0; if (Math.abs(vf) < .05 && acel + freno < .05) vf = 0;
    a.frenando = freno > .1 && vf > 1; a.acel = acel;
    // guiñada y adherencia lateral
    a.giro += lim(vf * k - a.giro, -14 * dt, 14 * dt);
    const desl = Math.atan2(vl, Math.max(8, Math.abs(vf))); a.derrape = Math.abs(desl);
    if (Math.abs(desl) > .16) a.giro += (desl > 0 ? 1 : -1) * (Math.abs(desl) - .16) * 30 * dt;
    a.r = ang(a.r + a.giro * dt);
    a.vx = c * vf - s * vl; a.vy = s * vf + c * vl;
    const c2 = Math.cos(a.r), s2 = Math.sin(a.r); vf = a.vx * c2 + a.vy * s2; vl = -a.vx * s2 + a.vy * c2;
    const corr = lim(-vl, -Gt * dt, Gt * dt); vl += corr;
    a.vx = c2 * vf - s2 * vl; a.vy = s2 * vf + c2 * vl;
    a.x += a.vx * dt; a.y += a.vy * dt; a.v = Math.abs(vf);
    this.proyectar(a); this.muros(a, dt); this.limites(a, dt, fuera);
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
      a.vx -= nx * vn * 1.25 * q; a.vy -= ny * vn * 1.25 * q;
      const roce = 1 - Math.min(.35, vn * .03); a.vx *= roce; a.vy *= roce;
      if (vn > 2.5) { this.golpe(a, vn * .014); this.avisar('golpe', null, { fuerza: vn }); }
      const err = ang(P.rumbo[a.i] - a.r); if (Math.cos(err) > 0) a.r += err * .25;
      a.giro *= .4;
    } else { a.vx *= 1 - .3 * dt; a.vy *= 1 - .3 * dt; }
  }
  golpe(a, d) {
    if (!this.op.danos || a.box || a.fin) return;
    const antes = a.dano; a.dano = Math.min(1, a.dano + d);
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
  /** Devuelve el auto del jugador a la pista. */
  reponer(a) { if (a.riel || a.abandono) return; const m = this.P.hw - 2; this.ubicar(a, a.s, lim(a.lat, -m, m), 0); a.volante = 0; a.fuera = a.fueraV = 0; }

  choques() {
    const L = this.P.L, A = this.autos;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (a.abandono || b.abandono || a.box || b.box) continue;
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
          this.cambiarV(t, -dv * .62); this.cambiarV(f, dv * .4);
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
    let f = 1 + a.derrape * 4; if (!esSeco(a.goma) && this.agua < .25) f *= 3; if (esSeco(a.goma) && this.agua > .5) f *= .7;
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
