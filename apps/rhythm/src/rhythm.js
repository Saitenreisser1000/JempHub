// RhythmJemp – Rhythmus-Logik ohne DOM: Diktate erzeugen, Eingaben prüfen, auswerten.
// Dauern in Sechzehnteln (1 = Sechzehntel, 4 = Viertel, 16 = Ganze).
// Ein Ereignis ist { d, rest }.

// Taktart → [Taktlänge, Schlaglänge]; Schlag 6 = punktierte Viertel (zusammengesetzte Taktarten)
export const METERS = {
  '2/4': [8, 4], '3/4': [12, 4], '4/4': [16, 4], '5/4': [20, 4],
  '3/8': [6, 6], '6/8': [12, 6], '9/8': [18, 6], '12/8': [24, 6],
};

// Bausteine [ab Stufe, Dauern]; negativ = Pause
const SIMPLE = [
  [1, [4]], [1, [8]], [1, [12]], [1, [16]], [1, [-4]],
  [2, [2, 2]], [2, [-8]], [2, [4, 2, 2]],
  [3, [6, 2]], [3, [-2, 2]], [3, [2, -2]],
  [4, [1, 1, 1, 1]], [4, [2, 1, 1]], [4, [1, 1, 2]],
  [5, [3, 1]], [5, [1, 2, 1]], [5, [2, 4, 2]], [5, [-2, 1, 1]], [5, [1, 3]],
];
const COMPOUND = [
  [1, [6]], [1, [4, 2]], [1, [12]], [1, [-6]],
  [2, [2, 2, 2]],
  [3, [2, 4]], [3, [-2, 2, 2]], [3, [4, -2]], [3, [2, -2, 2]],
  [4, [1, 1, 2, 2]], [4, [2, 1, 1, 2]], [4, [2, 2, 1, 1]], [4, [3, 1, 2]],
  [5, [1, 1, 1, 1, 2]], [5, [1, 1, 1, 1, 1, 1]], [5, [-2, 4]], [5, [2, 1, 1, 1, 1]],
];

export const NAME = { 16: 'Ganze', 12: 'punktierte Halbe', 8: 'Halbe', 6: 'punktierte Viertel', 4: 'Viertel', 3: 'punktierte Achtel', 2: 'Achtel', 1: 'Sechzehntel' };
export const LEVELS = ['Einsteiger', 'Leicht', 'Mittel', 'Fortgeschr.', 'Profi'];
export const LEVEL_INFO = ['Viertel, Halbe, Ganze', '+ Achtel, halbe Pause', '+ Punktierungen, Achtelpausen', '+ Sechzehntel', '+ Synkopen, punktierte Achtel'];

export const barLength = ts => METERS[ts][0];
export const beatLength = ts => METERS[ts][1];
export const isCompound = ts => METERS[ts][1] === 6;
const len = p => p.reduce((a, v) => a + Math.abs(v), 0);
export const total = list => list.reduce((a, e) => a + e.d, 0);

/** Bausteine bis zu dieser Stufe; mit rests = false nur Bausteine ohne Pausen. */
export function cells(ts, level, rests = true) {
  return (isCompound(ts) ? COMPOUND : SIMPLE).filter(c => c[0] <= level && (rests || c[1].every(v => v > 0)));
}

/** Notenwerte, die auf dieser Stufe in dieser Taktart vorkommen (absteigend). */
export function paletteValues(ts, level, rests = true) {
  const s = new Set();
  cells(ts, level, rests).forEach(([, p]) => p.forEach(v => s.add(Math.abs(v))));
  return [...s].filter(v => v <= barLength(ts)).sort((a, b) => b - a);
}

/** Ein Takt aus Bausteinen; mindestens eine Note, der erste Takt beginnt nicht mit einer Pause. */
export function generateBar(ts, level, first = false, rnd = Math.random, { rests = true } = {}) {
  const cap = barLength(ts);
  for (let k = 0; k < 80; k++) {
    let pos = 0;
    const out = [];
    while (pos < cap) {
      const cand = cells(ts, level, rests)
        .filter(([, p]) => len(p) <= cap - pos && !(len(p) === 16 && pos !== 0))
        .map(([l, p]) => {
          let w = 1;
          if (l === level && level > 1) w = 2.4; // Neues dieser Stufe öfter üben
          if (p.every(v => v < 0)) w *= 0.45;
          if (len(p) >= 8 && level >= 3) w *= 0.4;
          return { p, w };
        });
      if (!cand.length) break;
      let r = rnd() * cand.reduce((a, c) => a + c.w, 0);
      let c = cand[cand.length - 1];
      for (const x of cand) { r -= x.w; if (r <= 0) { c = x; break; } }
      c.p.forEach(v => out.push({ d: Math.abs(v), rest: v < 0 }));
      pos += len(c.p);
    }
    if (pos === cap && out.some(e => !e.rest) && !(first && out[0].rest)) return out;
  }
  const b = beatLength(ts);
  return Array.from({ length: cap / b }, () => ({ d: b, rest: false }));
}

export function generateDictation(ts, level, bars, rnd = Math.random, opts = {}) {
  const out = [];
  for (let b = 0; b < bars; b++) out.push(...generateBar(ts, level, b === 0, rnd, opts));
  return out;
}

/** Restplatz als Notenwerte beschrieben, z. B. „Viertel + Achtel“. */
export function describe(u) {
  const out = [];
  for (const v of [16, 12, 8, 6, 4, 3, 2, 1]) while (u >= v) { out.push(NAME[v]); u -= v; }
  return out.join(' + ');
}

/** Darf diese Eingabe so stehen? Keine Note über den Taktstrich, nicht mehr als die Takte fassen. */
export function validate(list, ts, bars) {
  const cap = barLength(ts), max = cap * bars;
  let pos = 0;
  for (const e of list) {
    if (pos >= max) return { ok: false, text: 'Alle Takte sind schon voll.' };
    const end = (Math.floor(pos / cap) + 1) * cap;
    if (pos + e.d > end) return { ok: false, text: `Passt nicht in Takt ${Math.floor(pos / cap) + 1} – frei: ${describe(end - pos)}` };
    pos += e.d;
  }
  return { ok: true };
}

/**
 * Vergleicht Eingabe und Lösung über die Einsatzzeitpunkte.
 * Je Ereignis: 'ok' | 'mid' (Einsatz richtig, Länge falsch) | 'bad' (falsch bzw. in der Lösung verpasst) | 'rest' (Lösungspause).
 * Eine eingegebene Pause ist richtig, wenn in der Lösung dort nichts klingt (zwei Achtelpausen = Viertelpause).
 */
export function evaluate(target, user) {
  const withOnsets = l => { let p = 0; return l.map(e => { const x = { ...e, on: p }; p += e.d; return x; }); };
  const T = withOnsets(target), U = withOnsets(user);
  const tn = T.filter(e => !e.rest), un = U.filter(e => !e.rest);
  const tm = new Map(tn.map(e => [e.on, e.d])), um = new Map(un.map(e => [e.on, e.d]));
  let points = 0;
  const userMarks = U.map(e => {
    if (e.rest) return tn.some(t => t.on < e.on + e.d && t.on + t.d > e.on) ? 'bad' : 'ok';
    if (tm.get(e.on) === e.d) return 'ok';
    return tm.has(e.on) ? 'mid' : 'bad';
  });
  const targetMarks = T.map(e => {
    if (e.rest) return 'rest';
    if (um.get(e.on) === e.d) { points += 1; return 'ok'; }
    if (um.has(e.on)) { points += 0.5; return 'mid'; }
    return 'bad';
  });
  const complete = total(user) === total(target);
  const perfect = complete && userMarks.every(m => m === 'ok') && points === tn.length;
  const pct = Math.round(100 * points / Math.max(tn.length, un.length, 1));
  return { userMarks, targetMarks, complete, perfect, pct: perfect ? 100 : Math.min(pct, 99) };
}
