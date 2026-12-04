import test from 'node:test';
import assert from 'node:assert/strict';
import { METERS, generateDictation, generateBar, validate, evaluate, paletteValues, describe, barLength, total } from './rhythm.js';

function seeded(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }

test('jeder erzeugte Takt füllt die Taktart genau und enthält eine Note', () => {
  const rnd = seeded(7);
  for (const ts of Object.keys(METERS)) {
    for (let level = 1; level <= 5; level++) {
      for (let i = 0; i < 40; i++) {
        const bar = generateBar(ts, level, i % 2 === 0, rnd);
        assert.equal(total(bar), barLength(ts), `${ts} Stufe ${level}`);
        assert.ok(bar.some(e => !e.rest));
        if (i % 2 === 0) assert.equal(bar[0].rest, false);
        for (const e of bar) assert.ok(paletteValues(ts, level).includes(e.d), `${ts} L${level}: ${e.d} fehlt in der Auswahl`);
      }
    }
  }
});

test('ein Diktat hat die gewünschte Taktzahl und ist gültig', () => {
  const d = generateDictation('6/8', 3, 4, seeded(3));
  assert.equal(total(d), 48);
  assert.ok(validate(d, '6/8', 4).ok);
});

test('Noten dürfen nicht über den Taktstrich', () => {
  const r = validate([{ d: 8, rest: false }, { d: 12, rest: false }], '4/4', 2);
  assert.equal(r.ok, false);
  assert.match(r.text, /Takt 1/);
  assert.match(r.text, /Halbe/);
  assert.equal(validate([{ d: 16, rest: false }, { d: 16, rest: false }, { d: 4, rest: false }], '4/4', 2).ok, false);
});

test('Stufe 1 bietet keine Sechzehntel an', () => {
  assert.ok(!paletteValues('4/4', 1).includes(1));
  assert.ok(paletteValues('4/4', 4).includes(1));
  assert.ok(!paletteValues('3/8', 5).includes(12));
});

test('describe zerlegt den Restplatz', () => {
  assert.equal(describe(6), 'punktierte Viertel');
  assert.equal(describe(5), 'Viertel + Sechzehntel');
});

test('Auswertung: richtig, Länge falsch, verpasst', () => {
  const n = d => ({ d, rest: false }), p = d => ({ d, rest: true });
  const target = [n(4), n(4), n(8)];
  const perfect = evaluate(target, [n(4), n(4), n(8)]);
  assert.equal(perfect.perfect, true);
  assert.equal(perfect.pct, 100);

  const r = evaluate(target, [n(4), n(2), p(2), n(4), p(4)]);
  // Pausen sind falsch, wo in der Lösung noch eine Note klingt
  assert.deepEqual(r.userMarks, ['ok', 'mid', 'bad', 'mid', 'bad']);
  assert.deepEqual(r.targetMarks, ['ok', 'mid', 'mid']);
  assert.equal(r.perfect, false);
});

test('zwei Achtelpausen gelten wie eine Viertelpause', () => {
  const n = d => ({ d, rest: false }), p = d => ({ d, rest: true });
  const r = evaluate([n(4), p(4), n(8)], [n(4), p(2), p(2), n(8)]);
  assert.equal(r.perfect, true);
});

test('unvollständige Eingabe ist nie perfekt', () => {
  const n = d => ({ d, rest: false });
  const r = evaluate([n(4), n(4)], [n(4)]);
  assert.equal(r.complete, false);
  assert.equal(r.perfect, false);
});

test('ohne Pausen: kein Diktat enthält eine Pause, alle Werte sind wählbar', () => {
  const rnd = seeded(11);
  for (const ts of Object.keys(METERS)) {
    for (let level = 1; level <= 5; level++) {
      const d = generateDictation(ts, level, 4, rnd, { rests: false });
      assert.equal(total(d), 4 * barLength(ts));
      assert.ok(d.every(e => !e.rest), `${ts} L${level}`);
      for (const e of d) assert.ok(paletteValues(ts, level, false).includes(e.d), `${ts} L${level}: ${e.d}`);
    }
  }
});
