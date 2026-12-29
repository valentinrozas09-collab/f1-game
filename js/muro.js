// Muro de boxes: órdenes en vivo para los dos autos del equipo durante la carrera del modo carrera.
import { GOMAS } from './data.js';
import { RITMOS, esSeco, mejorGoma } from './sim.js';

export const CAMARAS = [['tv', 'TV'], ['cerca', 'Seguir'], ['bordo', 'A bordo'], ['aire', 'Aérea']], VELS = [1, 2, 4, 8, 16];
/** ctx: { ses(), enfocar(auto), pausa(), saltear(), avisar(texto) } */
export function crearMuro(el, ctx) {
  let R = [];
  function armar() {
    const s = ctx.ses(), mios = s.car.autos.filter(a => a.mio);
    el.innerHTML = `<div id="mvel"><div>${VELS.map(v => `<button type="button" data-vel="${v}" aria-label="Velocidad ${v}">${v}×</button>`).join('')}</div><div><button type="button" data-k="cam"></button><button type="button" data-k="pausa">Pausa</button><button type="button" data-k="saltear">Saltear</button></div></div>
      <div id="mautos">${mios.map((a, j) => `<section data-j="${j}"><header><button type="button" data-k="foco"><b class="mp"></b> ${a.piloto.a}</button><span class="mg"></span><span class="mt"></span></header>
        <div class="mr" role="group" aria-label="Ritmo">${Object.entries(RITMOS).map(([k, r]) => `<button type="button" data-r="${k}">${r.n}</button>`).join('')}<button type="button" data-k="auto" class="ma"></button></div>
        <div class="mb"><button type="button" data-k="box">Boxes</button>${Object.entries(GOMAS).map(([k, g]) => `<button type="button" data-g="${k}" class="mgo" style="--c:${g.color}" aria-label="Próxima goma: ${g.nombre}">${g.letra}</button>`).join('')}</div><p class="mn"></p></section>`).join('')}</div>`;
    R = mios.map((a, j) => { const q = el.querySelector(`[data-j="${j}"]`), f = c => q.querySelector(c); return { a, q, pos: f('.mp'), gap: f('.mg'), gom: f('.mt'), nota: f('.mn'), au: f('.ma'), box: f('[data-k=box]'), rit: [...q.querySelectorAll('[data-r]')], go: [...q.querySelectorAll('[data-g]')] }; });
    pintar();
  }
  function pintar() {
    const s = ctx.ses(), c = s.car, o = c.orden, on = (b, v) => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); }, txt = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    el.querySelectorAll('[data-vel]').forEach(b => on(b, +b.dataset.vel === s.vel)); txt(el.querySelector('[data-k=cam]'), `Cámara: ${CAMARAS.find(x => x[0] === s.cam)[1]}`);
    for (const { a, q, pos, gap, gom, nota, au, box, rit, go } of R) {
      const k = o.indexOf(a), dif = b => { const d = Math.abs(c.prog(b) - c.prog(a)); return d > s.P.L ? `${Math.floor(d / s.P.L)} v.` : `${(d / Math.max(30, Math.min(a.v, b.v) || 30, 45)).toFixed(1)} s`; }, ad = o[k - 1], at = o[k + 1], g = GOMAS[a.goma]; q.classList.toggle('foco', s.foco === a); q.classList.toggle('fuera', a.abandono);
      txt(pos, a.abandono ? 'AB' : `${k + 1}.º`); txt(gap, a.abandono ? `Abandono: ${a.motivo || 'daños'}` : a.fin ? 'Llegó' : a.box ? 'En boxes' : [ad && !ad.abandono && !ad.fin ? `${ad.piloto.a} a ${dif(ad)}` : 'Primero', at && !at.abandono ? `${at.piloto.a} atrás a ${dif(at)}` : ''].filter(Boolean).join(', '));
      gom.innerHTML = `<i style="--c:${g.color}">${g.letra}</i><u><s style="width:${Math.round((1 - a.desg) * 100)}%;background:${a.desg > .8 ? '#ff4a36' : a.desg > .6 ? '#ffc928' : '#31c45a'}"></s></u>`; gom.title = `${g.nombre}: queda ${Math.round((1 - a.desg) * 100)} %`;
      for (const b of rit) on(b, b.dataset.r === a.orden); for (const b of go) on(b, b.dataset.g === a.sigGoma); on(box, a.pideBox || !!a.box); on(au, a.auto); txt(au, a.auto ? 'Paradas: auto' : 'Paradas: manual');
      const v = a.vuelta + 1, mej = mejorGoma(c.agua), mala = c.agua > .3 ? a.goma !== mej && (esSeco(a.goma) || c.agua > .6) : c.agua < .22 && !esSeco(a.goma), falta = c.dosGomas && a.usadas.size < 2 && [...a.usadas].every(esSeco);
      txt(nota, a.abandono || a.fin ? '' : a.pideBox ? `Entra en esta vuelta: ${GOMAS[a.sigGoma].nombre.toLowerCase()}` : mala ? `Goma equivocada: conviene ${GOMAS[c.agua > .3 ? mej : 'medio'].nombre.toLowerCase()}` : a.dano > .3 ? `Alerón dañado (${Math.round(a.dano * 100)} %): conviene parar` : a.desg > .85 ? 'Gomas al límite' : a.plan && v <= a.plan ? `Plan: parar en la vuelta ${a.plan} y poner ${GOMAS[a.sigGoma].nombre.toLowerCase()}` : falta ? 'Falta usar otro compuesto: si no, 30 s de sanción' : `Sin paradas previstas. Vuelta anterior: ${a.ultima ? a.ultima.toFixed(1) + ' s' : '–'}`);
      nota.classList.toggle('malo', mala || a.desg > .85 || a.dano > .3);
    }
  }
  el.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; const s = ctx.ses(), d = b.dataset, a = R[b.closest('[data-j]')?.dataset.j]?.a; b.blur();
    if (d.vel) s.vel = +d.vel; else if (d.k === 'cam') camara(); else if (d.k === 'pausa') return ctx.pausa(); else if (d.k === 'saltear') return ctx.saltear();
    else if (a && !a.abandono) {
      if (d.r) a.orden = d.r; else if (d.g) { a.sigGoma = d.g; a.auto = false; } else if (d.k === 'auto') a.auto = !a.auto; else if (d.k === 'foco') ctx.enfocar(a);
      else if (d.k === 'box' && !a.box && !a.fin && s.car.fase === 'carrera') { a.pideBox = !a.pideBox; a.auto = false; if (!a.pideBox && a.plan && a.vuelta + 1 >= a.plan) a.plan = null; }
    } pintar();
  });
  function camara() { const s = ctx.ses(); s.cam = CAMARAS[(CAMARAS.findIndex(x => x[0] === s.cam) + 1) % CAMARAS.length][0]; }
  return { armar, pintar, camara };
}
