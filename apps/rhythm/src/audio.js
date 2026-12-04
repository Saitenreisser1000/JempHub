// RhythmJemp – Wiedergabe mit Web Audio: Einzähler, Rhythmuston (Dauer hörbar), optional Metronom.
import { barLength, beatLength, isCompound } from './rhythm.js';

let ac = null;
let nodes = [];
let raf = 0;

function ctx() {
  if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function click(t, accent, soft, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'square';
  o.frequency.value = accent ? 1900 : soft ? 1100 : 1400;
  g.gain.setValueAtTime((accent ? 0.26 : soft ? 0.08 : 0.15) * vol, t);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + 0.06);
  nodes.push(o);
}

function tone(t, dur) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle';
  o.frequency.value = 659;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.55, t + 0.006);
  g.gain.setTargetAtTime(0.22, t + 0.006, 0.07);
  g.gain.setTargetAtTime(0, t + Math.max(0.05, dur * 0.86), 0.012);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.12);
  nodes.push(o);
}

export function stop() {
  nodes.forEach(n => { try { n.stop(); } catch { /* schon beendet */ } });
  nodes = [];
  cancelAnimationFrame(raf);
}

/**
 * Spielt evs ab. Tempo = Schläge pro Minute (Viertel bzw. punktierte Viertel).
 * onStep(index) bei jedem neuen Ereignis (-1 in Pausen zwischen), onEnd() am Schluss.
 */
export function play(evs, { ts, bars, bpm, metronome }, onStep, onEnd) {
  stop();
  const a = ctx();
  const cap = barLength(ts), beat = beatLength(ts), unit = 60 / bpm / beat;
  const t0 = a.currentTime + 0.12;
  const countBars = cap / beat < 2 ? 2 : 1;           // 3/8: zwei Takte Einzähler
  const step = isCompound(ts) ? 2 : beat;             // in 6/8 & Co. Achtel leise mitzählen
  for (let p = 0; p < countBars * cap; p += step) click(t0 + p * unit, p % cap === 0, p % beat !== 0, 1);

  const start = t0 + countBars * cap * unit;
  const sched = [];
  let on = 0;
  evs.forEach((e, i) => {
    if (!e.rest) tone(start + on * unit, e.d * unit);
    sched.push({ i, a: start + on * unit, b: start + (on + e.d) * unit });
    on += e.d;
  });
  const span = Math.max(on, bars * cap);
  if (metronome) for (let p = 0; p < span; p += beat) click(start + p * unit, p % cap === 0, p % cap !== 0, 0.55);

  const end = start + span * unit;
  let last = -2;
  const frame = () => {
    const now = a.currentTime;
    if (now > end + 0.05) { stop(); onEnd?.(); return; }
    const c = sched.find(x => now >= x.a && now < x.b), i = c ? c.i : -1;
    if (i !== last) { last = i; onStep?.(i); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
