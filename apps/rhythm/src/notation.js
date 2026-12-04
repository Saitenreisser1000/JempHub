// RhythmJemp – Rhythmus-System (eine Notenlinie) als SVG.
// Balken nach Schlaggruppen (Viertel bzw. punktierte Viertel), Takte brechen in Zeilen um.
import { barLength, isCompound } from './rhythm.js';

const COLORS = { ok: 'var(--ok)', mid: 'var(--mid)', bad: 'var(--bad)', rest: 'var(--muted)' };

/** Eine Note oder Pause, linke Kante bei x, Notenlinie bei Y. */
export function drawEvent(x, Y, d, rest, col, beamed) {
  const cx = x + 8;
  let s = '';
  const dot = (dx, dy) => `<circle cx="${cx + dx}" cy="${Y + dy}" r="2.2" fill="${col}"/>`;
  if (!rest) {
    const hollow = d >= 8;
    if (d === 16) s += `<ellipse cx="${cx}" cy="${Y}" rx="7.2" ry="4.9" fill="var(--surface)" stroke="${col}" stroke-width="2.6"/>`;
    else s += `<ellipse cx="${cx}" cy="${Y}" rx="6.3" ry="4.5" transform="rotate(-22 ${cx} ${Y})" fill="${hollow ? 'var(--surface)' : col}" stroke="${col}" stroke-width="${hollow ? 2 : 1}"/>`;
    if (d < 16) {
      const sx = cx + 5.4;
      s += `<line x1="${sx}" y1="${Y - 1}" x2="${sx}" y2="${Y - 36}" stroke="${col}" stroke-width="1.7"/>`;
      const flags = d === 1 ? 2 : (d === 2 || d === 3) ? 1 : 0;
      if (!beamed) for (let k = 0; k < flags; k++) s += `<path d="M${sx} ${Y - 36 + k * 7} q1.5 7 8 10.5 q3.5 3.5 .5 11" fill="none" stroke="${col}" stroke-width="2.1" stroke-linecap="round"/>`;
    }
    if (d === 12 || d === 6 || d === 3) s += dot(12, -4);
  } else if (d === 16) {
    s += `<rect x="${cx - 6}" y="${Y}" width="12" height="5" fill="${col}"/>`;
  } else if (d === 8 || d === 12) {
    s += `<rect x="${cx - 6}" y="${Y - 5}" width="12" height="5" fill="${col}"/>`;
    if (d === 12) s += dot(11, -8);
  } else if (d === 4 || d === 6) {
    s += `<path d="M${cx - 2} ${Y - 15} l5.5 7 l-4.5 6 l5.5 7 c-5 -2.5 -8.5 .5 -4.5 6.5" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (d === 6) s += dot(11, -4);
  } else if (d === 2 || d === 3) {
    s += `<circle cx="${cx - 3}" cy="${Y - 7}" r="2.6" fill="${col}"/><path d="M${cx - 3.5} ${Y - 5} q4.5 1.5 7.5 -4.5 L${cx - 1} ${Y + 10}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>`;
    if (d === 3) s += dot(10, -4);
  } else {
    s += `<circle cx="${cx - 2}" cy="${Y - 7}" r="2.5" fill="${col}"/><circle cx="${cx - 4}" cy="${Y}" r="2.5" fill="${col}"/><path d="M${cx - 2.5} ${Y - 5} q4.5 1.5 7.5 -4.5 L${cx - 2} ${Y + 13} M${cx - 4.5} ${Y + 2} q4.5 1.5 7 -4" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  return s;
}

/** Kleines Symbol für die Auswahl-Kacheln. */
export function icon(d, rest) {
  return `<svg viewBox="0 0 40 54" aria-hidden="true">${drawEvent(d >= 8 && rest ? 12 : 10, 36, d, rest, 'currentColor', false)}</svg>`;
}

/**
 * Zeichnet das System in el.
 * o: { ts, bars, marks?: string[], sel?: number, hl?: number, cursor?: boolean, tap?: boolean }
 */
export function renderStaff(el, evs, o) {
  const cap = barLength(o.ts), nb = o.bars, W = Math.max(260, el.clientWidth || el.parentElement?.clientWidth || 320);
  const H = 76, Y = 52, G = isCompound(o.ts) ? 6 : 4, ink = 'currentColor';
  const MAX_SCALE = W > 600 ? 1.6 : 1.3;
  const ew = d => 14 + d * 3.6;
  const bars = Array.from({ length: nb }, (_, bi) => ({ e: [], used: 0, bi }));
  let pos = 0;
  evs.forEach((e, i) => {
    const b = Math.floor(pos / cap);
    if (b < nb) { bars[b].e.push({ ...e, i, rel: pos - b * cap }); bars[b].used += e.d; }
    pos += e.d;
  });
  bars.forEach(b => { b.w = Math.max(64, 20 + b.e.reduce((a, e) => a + ew(e.d), 0) + (cap - b.used) * 6 + (b.bi === 0 ? 28 : 0)); });

  // Takte in Zeilen packen; alle Zeilen im selben Maßstab. Lieber etwas verkleinern als umbrechen;
  // ist das Feld zu niedrig (o.maxH), kommen weitere Takte in eine Zeile.
  const pack = minScale => {
    const maxRow = W / minScale, rows = [];
    let cur = null;
    bars.forEach(b => { if (!cur || cur.w + b.w > maxRow) { cur = { b: [], w: 0 }; rows.push(cur); } cur.b.push(b); cur.w += b.w; });
    const vw = Math.max(...rows.map(r => r.w + 4));
    // Maßstab: durch Breite, Höchstmaß und, falls angegeben, durch Höhe begrenzt
    const scale = Math.min(W / vw, MAX_SCALE, o.maxH ? o.maxH / (rows.length * H) : Infinity);
    return { rows, vw, scale };
  };
  let layout = pack(0.74);
  if (o.maxH) for (let m = 0.7; m >= 0.4; m -= 0.04) { const next = pack(m); if (next.scale > layout.scale + 0.01) layout = next; }
  const { rows, vw, scale } = layout;
  const pxW = Math.round(vw * scale);

  let out = '';
  for (const r of rows) {
    let s = `<line x1="0" y1="${Y}" x2="${r.w}" y2="${Y}" stroke="${ink}" stroke-width="1.2" opacity=".8"/>`, bg = '', fg = '', taps = '', x = 0;
    for (const b of r.b) {
      let ex = x + 12;
      if (b.bi === 0) {
        const [t1, t2] = o.ts.split('/');
        s += `<text x="16" y="${Y - 3}" class="ts">${t1}</text><text x="16" y="${Y + 21}" class="ts">${t2}</text>`;
        ex += 28;
      }
      // Balkengruppen: aufeinanderfolgende Achtel/Sechzehntel innerhalb eines Schlags
      const groups = [];
      let g = null;
      b.e.forEach((e, k) => {
        const beamable = !e.rest && e.d < 4, key = Math.floor(e.rel / G);
        if (beamable && g && g.key === key && g.last === k - 1) { g.m.push(k); g.last = k; }
        else if (beamable) { g = { key, m: [k], last: k }; groups.push(g); }
        else g = null;
      });
      const beamed = new Set();
      groups.forEach(gr => { if (gr.m.length > 1) gr.m.forEach(k => beamed.add(k)); });
      const stems = {};
      b.e.forEach((e, k) => {
        const w = ew(e.d), col = (o.marks && COLORS[o.marks[e.i]]) || ink;
        if (o.sel === e.i) bg += `<rect x="${ex - 3}" y="4" width="${w}" height="${H - 8}" rx="9" fill="color-mix(in srgb,var(--brass) 12%,transparent)" stroke="var(--brass)" stroke-width="1.5"/>`;
        if (o.hl === e.i) bg += `<rect x="${ex - 3}" y="4" width="${w}" height="${H - 8}" rx="9" fill="color-mix(in srgb,var(--brass) 22%,transparent)"/>`;
        fg += drawEvent(ex, Y, e.d, e.rest, col, beamed.has(k));
        stems[k] = { x: ex + 13.4, col };
        if (o.tap) taps += `<rect x="${ex - 3}" y="0" width="${w}" height="${H}" fill="transparent" data-i="${e.i}"/>`;
        ex += w;
      });
      for (const gr of groups) {
        const ks = gr.m;
        if (ks.length < 2) continue;
        const col = ks.every(k => stems[k].col === stems[ks[0]].col) ? stems[ks[0]].col : ink;
        const R = (a, b2, y) => `<rect x="${a}" y="${y}" width="${b2 - a}" height="5" fill="${col}"/>`;
        fg += R(stems[ks[0]].x - 0.85, stems[ks[ks.length - 1]].x + 0.85, Y - 36);
        ks.forEach((k, j) => {
          if (b.e[k].d !== 1) return;
          const nx = ks[j + 1], pv = ks[j - 1];
          if (nx !== undefined && b.e[nx].d === 1) fg += R(stems[k].x - 0.85, stems[nx].x + 0.85, Y - 28);
          else if (!(pv !== undefined && b.e[pv].d === 1)) {
            const sx = stems[k].x;
            fg += j === 0 ? R(sx - 0.85, sx + 9, Y - 28) : R(sx - 9, sx + 0.85, Y - 28);
          }
        });
      }
      if (o.cursor && pos < cap * nb && Math.floor(pos / cap) === b.bi) {
        fg += `<line class="cur" x1="${ex + 2}" y1="${Y - 30}" x2="${ex + 2}" y2="${Y + 18}" stroke="var(--brass)" stroke-width="2.5" stroke-linecap="round"/>`;
      }
      x += b.w;
      s += b.bi === nb - 1
        ? `<line x1="${x - 7}" y1="${Y - 14}" x2="${x - 7}" y2="${Y + 14}" stroke="${ink}" stroke-width="1.3"/><rect x="${x - 4}" y="${Y - 14}" width="4" height="28" fill="${ink}"/>`
        : `<line x1="${x}" y1="${Y - 14}" x2="${x}" y2="${Y + 14}" stroke="${ink}" stroke-width="1.4"/>`;
    }
    out += `<svg viewBox="0 0 ${vw} ${H}" role="img" style="width:${pxW}px">${bg}${s}${fg}${taps}</svg>`;
  }
  el.innerHTML = out;
}
