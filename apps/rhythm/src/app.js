// RhythmJemp – Oberfläche: Diktat anhören, auf dem Rhythmus-System notieren, prüfen.
import { METERS, NAME, LEVELS, LEVEL_INFO, barLength, isCompound, total, paletteValues, generateDictation, validate, evaluate, describe } from './rhythm.js';
import { renderStaff, icon } from './notation.js';
import * as audio from './audio.js';

const KEY = 'rhythmjemp-v1';
const S = { ts: '4/4', lvl: 1, bars: 2, bpm: 72, metro: true };
let ST = { done: 0, perfect: 0, streak: 0 };
try {
  const j = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (j.S && METERS[j.S.ts]) Object.assign(S, j.S);
  if (j.ST) ST = j.ST;
} catch { /* ohne Speicher weiter */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, ST })); } catch { /* egal */ } };

let target = [], user = [], sel = -1, restMode = false, checked = false, plays = 0, res = null;
let playing = null, hl = { w: null, i: -1 }, fb = { text: '', kind: 'hint' };
const $ = id => document.getElementById(id);
const IC_PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const IC_STOP = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';

function newDictation() {
  stopPlay();
  target = generateDictation(S.ts, S.lvl, S.bars);
  user = []; sel = -1; checked = false; plays = 0; res = null;
  say('Hör dir das Diktat an und notiere den Rhythmus.');
  renderAll();
}

// ---------- Rückmeldung
function say(text, kind = 'hint') { fb = { text, kind }; renderFb(); }
function renderFb() {
  const el = $('fb');
  el.className = 'feedback ' + fb.kind;
  if (fb.html) el.innerHTML = fb.html; else el.textContent = fb.text;
}
function fillInfo() {
  const t = total(user), cap = barLength(S.ts), max = cap * S.bars;
  if (t >= max) return 'Alle Takte voll – bereit zum Prüfen.';
  const b = Math.floor(t / cap);
  return `Takt ${b + 1} von ${S.bars}: frei ${describe((b + 1) * cap - t)}`;
}

// ---------- Wiedergabe
function stopPlay() { audio.stop(); playing = null; hl = { w: null, i: -1 }; }
function play(kind) {
  if (playing === kind) { stopPlay(); renderAll(); return; }
  const evs = kind === 'user' ? user : target;
  if (!evs.length) { say('Es gibt noch nichts zum Abspielen.', 'bad'); return; }
  const w = kind === 'user' ? 'u' : kind === 'sol' ? 's' : null;
  const before = fb;
  const loading = !audio.pianoReady();
  playing = kind;
  if (kind === 'target') plays++;
  if (loading) say('Klavier wird geladen …');
  renderAll();
  audio.play(evs, { ts: S.ts, bars: S.bars, bpm: S.bpm, metronome: S.metro },
    i => { if (w) { hl = { w, i }; renderStaffs(); } },
    () => { playing = null; hl = { w: null, i: -1 }; renderAll(); })
    .then(() => { if (loading && fb.text === 'Klavier wird geladen …') { fb = before; renderFb(); } })
    .catch(() => { playing = null; say('Audio wird von diesem Browser nicht unterstützt.', 'bad'); renderAll(); });
}

// ---------- Eingabe
function addValue(d) {
  if (checked) return;
  const list = user.slice(), e = { d, rest: restMode };
  if (sel >= 0) list[sel] = e; else list.push(e);
  const v = validate(list, S.ts, S.bars);
  if (!v.ok) { say(v.text, 'bad'); return; }
  user = list;
  say(fillInfo());
  renderStaffs();
}
function remove() {
  if (checked || !user.length) return;
  if (sel >= 0) { user.splice(sel, 1); if (sel >= user.length) sel = -1; } else user.pop();
  say(fillInfo());
  renderStaffs();
}
function setMode(r) {
  restMode = r;
  if (sel >= 0 && !checked) user[sel] = { ...user[sel], rest: r };
  renderPalette();
  renderStaffs();
}

// ---------- Prüfen
function check() {
  if (checked) return;
  if (!user.length) { say('Notiere zuerst den Rhythmus, den du gehört hast.', 'bad'); return; }
  stopPlay();
  res = evaluate(target, user);
  checked = true; sel = -1;
  ST.done++;
  if (res.perfect) { ST.perfect++; ST.streak++; } else ST.streak = 0;
  save();
  const kind = res.perfect ? 'ok' : res.pct >= 50 ? 'mid' : 'bad';
  const ic = res.perfect ? '✓' : res.pct >= 50 ? '~' : '✕';
  const text = res.perfect ? 'Perfekt notiert!' : res.pct >= 80 ? 'Fast alles richtig.' : res.pct >= 50 ? 'Guter Ansatz – vergleiche die markierten Stellen.' : 'Knifflig – hör dir die Lösung an.';
  fb = {
    kind,
    html: `<span class="ic">${ic}</span><span class="count">${res.pct} %</span>${text}${res.complete ? '' : '<small>Deine Eingabe war noch nicht vollständig.</small>'}`
      + '<div class="legend"><span><i style="background:var(--ok)"></i>richtig</span><span><i style="background:var(--mid)"></i>Länge falsch</span><span><i style="background:var(--bad)"></i>falsch / verpasst</span></div>',
  };
  renderAll();
}

// ---------- Darstellung
function seg(id, items, cur) {
  $(id).innerHTML = items.map(([v, l]) => `<button data-v="${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('');
}
function renderPalette() {
  $('pal').innerHTML = paletteValues(S.ts, S.lvl).map((d, k) =>
    `<button class="abtn" data-d="${d}" title="${NAME[d]}${restMode ? '-Pause' : ''}" aria-label="${NAME[d]}${restMode ? ' Pause' : ''}"><span class="k">${k + 1}</span>${icon(d, restMode)}</button>`).join('');
  $('mN').setAttribute('aria-pressed', String(!restMode));
  $('mR').setAttribute('aria-pressed', String(restMode));
}
function renderStaffs() {
  renderStaff($('us'), user, { ts: S.ts, bars: S.bars, marks: res?.userMarks, sel: checked ? -1 : sel, hl: hl.w === 'u' ? hl.i : -1, cursor: !checked && sel < 0, tap: !checked });
  $('us').classList.toggle('ro', checked);
  $('solbox').hidden = !checked;
  if (checked) renderStaff($('sol'), target, { ts: S.ts, bars: S.bars, marks: res.targetMarks, hl: hl.w === 's' ? hl.i : -1 });
}
function renderAll() {
  const beat = isCompound(S.ts) ? '♩.' : '♩';
  seg('tsSeg', Object.keys(METERS).map(k => [k, k]), S.ts);
  seg('lvSeg', LEVELS.map((n, i) => [i + 1, n]), S.lvl);
  seg('nbSeg', [[1, '1'], [2, '2'], [4, '4']], S.bars);
  $('lvDesc').textContent = LEVEL_INFO[S.lvl - 1];
  $('bpm').value = S.bpm;
  $('bpmv').textContent = `${beat} = ${S.bpm}`;
  $('metro').setAttribute('aria-pressed', String(S.metro));
  $('qsub').textContent = `${S.ts} · ${LEVELS[S.lvl - 1]} · ${S.bars} ${S.bars > 1 ? 'Takte' : 'Takt'} · ${beat} = ${S.bpm}`;
  $('qstats').innerHTML = `<span>Diktate <b>${ST.done}</b></span><span>fehlerfrei <b>${ST.perfect}</b></span><span>Serie <b>${ST.streak}</b></span>`;
  const pb = $('play');
  pb.innerHTML = playing === 'target' ? IC_STOP : IC_PLAY;
  pb.classList.toggle('playing', playing === 'target');
  $('plays').textContent = plays ? `${plays}× gehört` : 'anhören';
  $('playU').textContent = playing === 'user' ? '■ Stopp' : 'Meine Version';
  $('playU2').textContent = playing === 'user' ? '■ Stopp' : 'Meine';
  $('playS').textContent = playing === 'sol' ? '■ Stopp' : 'Lösung anhören';
  $('editor').hidden = checked;
  $('after').hidden = !checked;
  renderPalette();
  renderStaffs();
  renderFb();
}

// ---------- Ereignisse
const segPick = (id, fn) => {
  $(id).onclick = e => { const b = e.target.closest('[data-v]'); if (b) { fn(b.dataset.v); save(); newDictation(); } };
};
segPick('tsSeg', v => { S.ts = v; });
segPick('lvSeg', v => { S.lvl = +v; });
segPick('nbSeg', v => { S.bars = +v; });
$('bpm').oninput = e => { S.bpm = +e.target.value; save(); renderAll(); };
$('metro').onclick = () => { S.metro = !S.metro; save(); renderAll(); };
$('optBtn').onclick = () => { const o = $('opts'); o.hidden = !o.hidden; $('optBtn').setAttribute('aria-expanded', String(!o.hidden)); };
$('helpBtn').onclick = e => { e.stopPropagation(); const h = $('help'); h.hidden = !h.hidden; $('helpBtn').setAttribute('aria-expanded', String(!h.hidden)); };
document.addEventListener('click', e => {
  if (!$('help').hidden && !e.target.closest('#help,#helpBtn')) { $('help').hidden = true; $('helpBtn').setAttribute('aria-expanded', 'false'); }
});
$('play').onclick = () => play('target');
$('playU').onclick = $('playU2').onclick = () => play('user');
$('playS').onclick = () => play('sol');
$('next').onclick = () => { newDictation(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
$('mN').onclick = () => setMode(false);
$('mR').onclick = () => setMode(true);
$('pal').onclick = e => { const b = e.target.closest('[data-d]'); if (b) addValue(+b.dataset.d); };
$('del').onclick = remove;
$('clr').onclick = () => { if (checked) return; user = []; sel = -1; say(fillInfo()); renderStaffs(); };
$('check').onclick = check;
$('us').onclick = e => {
  if (checked) return;
  const t = e.target.closest('[data-i]'), i = t ? +t.dataset.i : -1;
  sel = i === sel ? -1 : i;
  if (sel >= 0) { restMode = user[sel].rest; renderPalette(); say('Ausgewählt: Notenwert tippen zum Ersetzen, ⌫ zum Entfernen.'); }
  else say(fillInfo());
  renderStaffs();
};
document.addEventListener('keydown', e => {
  if (e.target.closest('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  const v = paletteValues(S.ts, S.lvl);
  if (/^[1-9]$/.test(e.key) && v[+e.key - 1]) { addValue(v[+e.key - 1]); e.preventDefault(); }
  else if (e.key === 'p' || e.key === 'P') setMode(!restMode);
  else if (e.key === 'Backspace' || e.key === 'Delete') { remove(); e.preventDefault(); }
  else if (e.key === ' ' && !e.target.closest('button')) { play(checked ? 'sol' : 'target'); e.preventDefault(); }
  else if (e.key === 'Enter' && !e.target.closest('button')) { if (checked) newDictation(); else check(); }
  else if (e.key === 'Escape') { sel = -1; $('help').hidden = true; renderStaffs(); }
});
new ResizeObserver(() => renderStaffs()).observe($('us'));
newDictation();
