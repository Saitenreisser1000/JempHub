// RhythmJemp – Oberfläche: Diktat anhören, auf dem Rhythmus-System notieren, prüfen.
import { METERS, NAME, LEVELS, LEVEL_INFO, barLength, isCompound, total, paletteValues, generateDictation, validate, evaluate, describe } from './rhythm.js';
import { renderStaff, icon } from './notation.js';
import * as audio from './audio.js';

const KEY = 'rhythmjemp-v1';
const S = { ts: '4/4', lvl: 1, bars: 2, bpm: 72, metro: true, rests: false };
let ST = { done: 0, perfect: 0, streak: 0 };
try {
  const j = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (j.S && METERS[j.S.ts]) Object.assign(S, j.S);
  if (j.ST) ST = j.ST;
} catch { /* ohne Speicher weiter */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, ST })); } catch { /* egal */ } };

let target = [], user = [], sel = -1, restMode = false, checked = false, plays = 0, res = null;
let cmpView = 'u';
let playing = null, hl = { w: null, i: -1 }, fb = { text: '', kind: 'hint' };
const $ = id => document.getElementById(id);
const IC_PLAY = '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const IC_EAR = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const IC_STOP = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';

function newDictation() {
  stopPlay();
  target = generateDictation(S.ts, S.lvl, S.bars, Math.random, { rests: S.rests });
  if (!S.rests) restMode = false;
  user = []; sel = -1; checked = false; plays = 0; res = null; cmpView = 'u';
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
  if (w) cmpView = w;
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
  tapFeedback(d);
  renderStaffs();
  renderCheck();
}
function tapFeedback(d) {
  try { navigator.vibrate?.(8); } catch { /* egal */ }
  const b = $('pal').querySelector(`[data-d="${d}"]`);
  if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 140); }
}
function remove() {
  if (checked || !user.length) return;
  if (sel >= 0) { user.splice(sel, 1); if (sel >= user.length) sel = -1; } else user.pop();
  say(fillInfo());
  renderStaffs();
  renderCheck();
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
  $('pal').innerHTML = paletteValues(S.ts, S.lvl, S.rests).map((d, k) =>
    `<button class="abtn" data-d="${d}" title="${NAME[d]}${restMode ? '-Pause' : ''}" aria-label="${NAME[d]}${restMode ? ' Pause' : ''}"><span class="k">${k + 1}</span>${icon(d, restMode)}</button>`).join('');
  $('mN').setAttribute('aria-pressed', String(!restMode));
  $('mR').setAttribute('aria-pressed', String(restMode));
}
function sheetSpace() {
  const sh = document.querySelector('.sheet');
  return Math.max(60, sh.clientHeight - 30);
}
function renderStaffs() {
  const avail = sheetSpace();
  renderStaff($('us'), user, { maxH: checked ? (avail - 24) / 2 : avail, ts: S.ts, bars: S.bars, marks: res?.userMarks, sel: checked ? -1 : sel, hl: hl.w === 'u' ? hl.i : -1, cursor: !checked && sel < 0, tap: !checked });
  $('us').classList.toggle('ro', checked);
  $('solbox').hidden = !checked;
  $('us').hidden = false;
  $('cmp').hidden = true;
  $('usLbl').hidden = false;
  $('solbox').querySelector('.lblrow').hidden = false;
  if (!checked) return;
  renderStaff($('sol'), target, { maxH: (avail - 24) / 2, ts: S.ts, bars: S.bars, marks: res.targetMarks, hl: hl.w === 's' ? hl.i : -1 });
  // Passen Eingabe und Lösung nicht beide ins Feld: umschalten statt scrollen
  const sh = document.querySelector('.sheet');
  if (sh.scrollHeight > sh.clientHeight + 1) {
    $('cmp').hidden = false;
    $('usLbl').hidden = true;
    $('solbox').querySelector('.lblrow').hidden = true;
    $('us').hidden = cmpView !== 'u';
    $('solbox').hidden = cmpView !== 's';
    // im Umschalt-Modus darf eine Zeile die ganze Höhe nutzen
    if (cmpView === 'u') renderStaff($('us'), user, { maxH: avail, ts: S.ts, bars: S.bars, marks: res.userMarks, hl: hl.w === 'u' ? hl.i : -1 });
    else renderStaff($('sol'), target, { maxH: avail, ts: S.ts, bars: S.bars, marks: res.targetMarks, hl: hl.w === 's' ? hl.i : -1 });
    $('cmp').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === cmpView)));
  }
}
function renderCheck() {
  const t = total(user), max = barLength(S.ts) * S.bars, b = $('check');
  b.classList.toggle('wait', t < max);
  b.innerHTML = t < max ? `Prüfen <small>${Math.floor(t / barLength(S.ts))}/${S.bars} ${S.bars > 1 ? 'Takte' : 'Takt'}</small>` : 'Prüfen';
  $('del').disabled = !user.length;
  $('clr').disabled = !user.length;
}
function renderAll() {
  const beat = isCompound(S.ts) ? '♩.' : '♩';
  seg('tsSeg', Object.keys(METERS).map(k => [k, k]), S.ts);
  seg('lvSeg', LEVELS.map((n, i) => [i + 1, n]), S.lvl);
  seg('nbSeg', [[1, '1'], [2, '2'], [4, '4']], S.bars);
  $('lvDesc').textContent = '· ' + LEVEL_INFO[S.lvl - 1];
  $('bpm').value = S.bpm;
  $('bpmv').textContent = `${beat} = ${S.bpm}`;
  $('metro').setAttribute('aria-pressed', String(S.metro));
  $('rests').setAttribute('aria-pressed', String(S.rests));
  $('modeSeg').hidden = !S.rests;
  $('chipTxt').textContent = `${S.ts} · Stufe ${S.lvl} · ${S.bars} ${S.bars > 1 ? 'Takte' : 'Takt'}`;
  $('stats').innerHTML = ST.done ? `Serie <b>${ST.streak}</b> · fehlerfrei <b>${ST.perfect}/${ST.done}</b>` : '';
  const pb = $('play');
  pb.innerHTML = playing === 'target' ? IC_STOP : IC_PLAY;
  pb.classList.toggle('playing', playing === 'target');
  pb.setAttribute('aria-label', playing === 'target' ? 'Stopp' : 'Diktat anhören');
  $('plays').textContent = playing === 'target' ? 'spielt …' : `${beat} = ${S.bpm}` + (plays ? ` · ${plays}× gehört` : '');
  $('playU').innerHTML = playing === 'user' ? '■ Stopp' : `${IC_EAR}Meine`;
  $('playU').disabled = !user.length;
  $('playS').textContent = playing === 'sol' ? '■ Stopp' : 'Lösung anhören';
  $('editor').hidden = checked;
  $('after').hidden = !checked;
  renderPalette();
  renderStaffs();
  renderFb();
  renderCheck();
}

function openOpts(open) {
  $('opts').hidden = !open;
  $('optBack').hidden = !open;
  $('optBtn').setAttribute('aria-expanded', String(open));
  if (open) $('optDone').focus(); else $('optBtn').focus();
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
$('rests').onclick = () => { S.rests = !S.rests; save(); newDictation(); };
$('optBtn').onclick = () => openOpts($('opts').hidden);
$('optDone').onclick = $('optBack').onclick = () => openOpts(false);
$('helpBtn').onclick = e => { e.stopPropagation(); const h = $('help'); h.hidden = !h.hidden; $('helpBtn').setAttribute('aria-expanded', String(!h.hidden)); };
document.addEventListener('click', e => {
  if (!$('help').hidden && !e.target.closest('#help,#helpBtn')) { $('help').hidden = true; $('helpBtn').setAttribute('aria-expanded', 'false'); }
});
$('play').onclick = () => play('target');
$('playU').onclick = () => play('user');
$('playS').onclick = () => play('sol');
$('next').onclick = newDictation;
$('mN').onclick = () => setMode(false);
$('mR').onclick = () => setMode(true);
$('pal').onclick = e => { const b = e.target.closest('[data-d]'); if (b) addValue(+b.dataset.d); };
$('del').onclick = remove;
$('clr').onclick = () => { if (checked) return; user = []; sel = -1; say(fillInfo()); renderStaffs(); renderCheck(); };
$('check').onclick = check;
$('cmp').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { cmpView = b.dataset.v; renderStaffs(); } };
$('us').onclick = e => {
  if (checked) return;
  const t = e.target.closest('[data-i]'), i = t ? +t.dataset.i : -1;
  sel = i === sel ? -1 : i;
  if (sel >= 0) { restMode = user[sel].rest; renderPalette(); say('Ausgewählt: Notenwert tippen zum Ersetzen, ⌫ zum Entfernen.'); }
  else say(fillInfo());
  renderStaffs();
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('opts').hidden) { openOpts(false); return; }
  if (!$('opts').hidden || e.target.closest('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  const v = paletteValues(S.ts, S.lvl, S.rests);
  if (/^[1-9]$/.test(e.key) && v[+e.key - 1]) { addValue(v[+e.key - 1]); e.preventDefault(); }
  else if ((e.key === 'p' || e.key === 'P') && S.rests) setMode(!restMode);
  else if (e.key === 'Backspace' || e.key === 'Delete') { remove(); e.preventDefault(); }
  else if (e.key === ' ' && !e.target.closest('button')) { play(checked ? 'sol' : 'target'); e.preventDefault(); }
  else if (e.key === 'Enter' && !e.target.closest('button')) { if (checked) newDictation(); else check(); }
  else if (e.key === 'Escape') { sel = -1; $('help').hidden = true; renderStaffs(); }
});
new ResizeObserver(() => renderStaffs()).observe($('us'));
newDictation();
