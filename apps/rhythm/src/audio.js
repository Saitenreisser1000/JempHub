// RhythmJemp – Wiedergabe mit dem gemeinsamen Klavierklang (packages/sounds):
// Einzähler, Rhythmus auf einem Klavierton (Dauer hörbar), optional Metronom.
// Ereignisse werden kurz vorher eingeplant, damit „Stopp“ sofort wirkt.
import { createPlayer } from '../vendor/sounds/src/player.js';
import { barLength, beatLength } from './rhythm.js';

const NOTE = 72;          // c'' – klar über dem Metronom-Klick
const LOOKAHEAD = 0.15;   // Sekunden im Voraus einplanen

const player = createPlayer();
player.prefetchPiano();   // Dateien schon beim Öffnen holen

let timer = 0;
let raf = 0;
let gen = 0;          // zählt Starts/Stopps: ein überholter Start spielt nicht mehr

export const pianoReady = () => player.pianoReady();

export function stop() {
  gen++;
  clearInterval(timer);
  cancelAnimationFrame(raf);
  timer = 0;
  player.stopAll();
}

/**
 * Spielt evs ab. Tempo = Schläge pro Minute (Viertel bzw. punktierte Viertel).
 * onStep(index) bei jedem neuen Ereignis (-1 dazwischen), onEnd() am Schluss.
 * Wartet beim ersten Mal, bis der Klavierklang geladen ist (sonst Ersatzklang).
 */
export async function play(evs, { ts, bars, bpm, metronome }, onStep, onEnd) {
  stop();
  const my = gen;
  if (!player.ensure()) throw new Error('Kein Audio');
  try { await player.loadPiano(); } catch { /* Player fällt auf Ersatzklang zurück */ }
  if (my !== gen) return false; // inzwischen gestoppt oder neu gestartet

  const cap = barLength(ts), beat = beatLength(ts), unit = 60 / bpm / beat;
  const t0 = player.now() + 0.1;
  const queue = [];
  const countBars = cap / beat < 2 ? 2 : 1;     // 3/8: zwei Takte Einzähler
  const countStep = cap / beat < 2 ? 2 : beat;  // dort in Achteln zählen
  for (let p = 0; p < countBars * cap; p += countStep) queue.push({ t: t0 + p * unit, click: p % cap === 0 });

  const start = t0 + countBars * cap * unit;
  const sched = [];
  let on = 0;
  evs.forEach((e, i) => {
    if (!e.rest) queue.push({ t: start + on * unit, dur: e.d * unit });
    sched.push({ i, a: start + on * unit, b: start + (on + e.d) * unit });
    on += e.d;
  });
  const span = Math.max(on, bars * cap);
  if (metronome) for (let p = 0; p < span; p += beat) queue.push({ t: start + p * unit, click: p % cap === 0 });
  queue.sort((x, y) => x.t - y.t);

  let next = 0;
  const pump = () => {
    const limit = player.now() + LOOKAHEAD;
    while (next < queue.length && queue[next].t < limit) {
      const q = queue[next++];
      if (q.dur) player.note(NOTE, q.t, q.dur, { instrument: 'piano', vel: 0.9 });
      else player.click(q.t, q.click);
    }
  };
  pump();
  timer = setInterval(pump, 25);

  const end = start + span * unit;
  let last = -2;
  const frame = () => {
    const now = player.now();
    if (now > end + 0.05) { stop(); onEnd?.(); return; }
    const c = sched.find(x => now >= x.a && now < x.b), i = c ? c.i : -1;
    if (i !== last) { last = i; onStep?.(i); }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return true;
}
