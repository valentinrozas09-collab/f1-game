// Sonido sintetizado: motor, viento, derrape, golpes. Se inicia con el primer clic.
export const AVISO = .6; // fracción del límite de agarre a partir de la cual el juego avisa
let ctx, m = {}, mudo = false, mar = 1, corte = 0;
export function iniciarAudio() {
  if (ctx) { ctx.resume?.(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); const out = m.out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    const f = m.f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2; const g = m.g = ctx.createGain(); g.gain.value = 0; f.connect(g).connect(out);
    m.o = [['sawtooth', 1, .5], ['square', .5, .28], ['sawtooth', 1.503, .22]].map(([t, k, v]) => { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = t; q.gain.value = v; o.connect(q).connect(f); o.start(); return [o, k]; });
    const b = m.b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ruido = (tipo, fr, q) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = b; s.loop = true; fl.type = tipo; fl.frequency.value = fr; fl.Q.value = q; a.gain.value = 0; s.connect(fl).connect(a).connect(out); s.start(); return a; };
    m.viento = ruido('lowpass', 700, .5); m.der = ruido('bandpass', 1900, 3); m.pia = ruido('lowpass', 130, 6);
    { const o = ctx.createOscillator(), n = ctx.createBufferSource(), mez = ctx.createGain(), k = ctx.createGain(), fl = m.chiF = ctx.createBiquadFilter(), a = m.chi = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 780; m.chiO = o; n.buffer = b; n.loop = true; k.gain.value = 240; n.connect(k).connect(o.frequency); mez.gain.value = .5; fl.type = 'bandpass'; fl.frequency.value = 1000; fl.Q.value = 5; a.gain.value = 0; o.connect(mez).connect(fl).connect(a).connect(out); o.start(); n.start(); } // chirrido de las gomas cerca del límite
  } catch { ctx = null; }
}
export function motor(rpm, acel, v, derrape, agua, marcha = 1, vib = 0, limD = 0, limT = 0) {
  if (!ctx) return; const t = ctx.currentTime; if (marcha !== mar) { corte = t + (marcha > mar ? .05 : .09); if (marcha < mar) rpm = Math.min(1, rpm + .25); mar = marcha; } const s = (p, x) => p.setTargetAtTime(x, t, .03);
  s(m.out.gain, mudo ? 0 : .32); for (const [o, k] of m.o) s(o.frequency, (90 + rpm * 330) * k); s(m.f.frequency, 500 + rpm * 1800 + acel * 1500); s(m.g.gain, t < corte ? .03 : .16 + .2 * acel); s(m.pia.gain, vib ? Math.min(1.4, v / 40) * vib : 0);
  s(m.viento.gain, Math.min(.35, v / 260) + agua * .08); s(m.der.gain, Math.min(.3, Math.max(0, derrape - .05) * 3));
  // Chirrido: arranca antes de perder agarre. Más grave si se va de trompa, más agudo si se va de cola.
  const L = Math.max(limD, limT), ch = Math.max(0, Math.min(1, (L - AVISO) / (1.1 - AVISO))) * (1 - .75 * agua); s(m.chi.gain, .34 * ch ** 1.3 * Math.min(1, v / 18)); const fr = limT > limD ? 980 : 720; s(m.chiO.frequency, fr + 160 * ch); s(m.chiF.frequency, fr * 1.25 + 200 * ch);
}
export function silencio() { if (ctx) m.out.gain.setTargetAtTime(0, ctx.currentTime, .08); }
export function golpe(f) { if (!ctx || mudo) return; const s = ctx.createBufferSource(), a = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = m.b; l.type = 'lowpass'; l.frequency.value = 500; a.gain.setValueAtTime(Math.min(1.6, f * .12), ctx.currentTime); a.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .3); s.connect(l).connect(a).connect(m.out); s.start(0, Math.random(), .35); }
export function pip(fr = 660, d = .12) { if (!ctx || mudo) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = fr; a.gain.setValueAtTime(.3, ctx.currentTime); a.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d); o.connect(a).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d); }
export function alternarMudo() { mudo = !mudo; return mudo; }
