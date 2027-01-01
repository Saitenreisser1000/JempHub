// Reiter „Projekte“: dieselben Bereiche wie auf der Website. Bei den Maps dazu, welche Funktion welche Map hat.
// projekte.json schreibt der Build (build.mjs). maps/<id>.json schreibt jede Map bei ihrer Veröffentlichung selbst
// (deploy/funktionen.mjs in den Map-Repos); sie liegen nur auf dem Server, nicht im Git.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const STATUS = { active: 'Online', beta: 'Beta', soon: 'Bald' }
const tag = (d) => (d ? new Date(d).toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric', year: '2-digit' }) : '–')
const NEU_TAGE = 14
const frisch = (d) => d && Date.now() - new Date(d) < NEU_TAGE * 864e5
const hole = async (u) => { try { const r = await fetch(u, { cache: 'no-cache' }); return r.ok ? await r.json() : null } catch { return null } }

let daten = null
let bereich = 'maps'
let luecken = false
const offen = new Set()

export async function lade() {
  const bereiche = await hole('projekte.json')
  const maps = bereiche?.find((b) => b.id === 'maps')?.projekte ?? []
  const listen = await Promise.all(maps.map((m) => hole(`maps/${m.id}.json`)))
  daten = { bereiche, maps: maps.map((m, i) => ({ ...m, liste: listen[i] })) }
}

export function zeige(ziel) {
  if (!daten) { ziel.innerHTML = '<p class="muted pad">Lädt …</p>'; lade().then(() => ziel.isConnected && zeige(ziel)); return }
  if (!daten.bereiche) { ziel.innerHTML = '<p class="muted pad">Die Projektliste fehlt auf dem Server.</p>'; return }
  const b = daten.bereiche.find((x) => x.id === bereich) ?? daten.bereiche[0]
  ziel.innerHTML = `<div class="bar"><div class="chips">${daten.bereiche.map((x) => `<button class="chip" aria-pressed="${x === b}" data-bereich="${x.id}">${esc(x.name)} <small>${x.projekte.length}</small></button>`).join('')}</div>
    ${b.id === 'maps' ? `<span class="sp"></span><button class="chip" aria-pressed="${luecken}" data-luecken>Nur Unterschiede</button>` : ''}</div>${b.id === 'maps' ? maps() : projekte(b)}`
}

const projekte = (b) => `<div class="kacheln">${b.projekte.map((p) => `<${p.url ? `a href="${esc(p.url)}" target="_blank" rel="noopener"` : 'div'} class="kachel">${p.bild ? `<img src="${esc(p.bild)}" alt="" loading="lazy">` : '<i class="ohne"></i>'}
  <span><b>${esc(p.name)}</b><small>${esc(p.text)}</small></span><em class="st ${p.status}">${STATUS[p.status] ?? ''}</em></${p.url ? 'a' : 'div'}>`).join('')}</div>`

const ring = (n, von) => `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9"/><circle class="w" cx="18" cy="18" r="15.9" pathLength="100" stroke-dasharray="${(n / von) * 100} 100"/></svg>`
const HAKEN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>'

// Eine Zelle: Haken, Zahl oder Anteil der Zeiten, leer = hat die Map nicht
function zelle(o) {
  if (!o) return '<span class="z unbekannt" title="Noch keine Angabe">?</span>'
  if (!o.ja) return o.weg ? `<span class="z weg" title="Seit ${tag(o.weg)} nicht mehr gefunden">weg</span>` : '<span class="z nein" role="img" aria-label="nicht vorhanden"></span>'
  const neu = frisch(o.seit) ? `<i class="neu" title="Neu seit ${tag(o.seit)}"></i>` : ''
  if (o.von) return `<span class="z ja${o.n < o.von ? ' teil' : ''}" title="in ${o.n} von ${o.von} Zeiten">${o.n}/${o.von}${neu}</span>`
  const zahl = o.s ? o.s.split(' ')[0] : o.l?.length
  return `<span class="z ja"${o.s ? ` title="${esc(o.s)}"` : ''}>${zahl ?? HAKEN + '<span class="vor">vorhanden</span>'}${neu}</span>`
}
const genau = (o) => (!o ? 'Noch keine Angabe' : !o.ja ? (o.weg ? `Seit ${tag(o.weg)} nicht mehr gefunden` : 'Fehlt') : [o.von ? `${o.n} von ${o.von} Zeiten` : o.s, o.l?.join(', ')].filter(Boolean).join(': ') || 'Vorhanden') + (o?.ja && o.seit ? ` (seit ${tag(o.seit)})` : '')

function maps() {
  const M = daten.maps, da = M.filter((m) => m.liste)
  if (!da.length) return '<p class="muted pad">Noch keine Liste da. Sie kommt mit der nächsten Veröffentlichung jeder Map.</p>'
  // Die zuletzt veröffentlichte Map bestimmt Reihenfolge und Namen
  const vorlage = [...da].sort((a, b) => b.liste.stand.localeCompare(a.liste.stand))[0].liste.gruppen
  const alle = vorlage.flatMap((g) => g.f.map(([k]) => k))
  const wert = (m, k) => m.liste?.f[k]
  const ungleich = (k) => da.some((m) => !wert(m, k)?.ja || wert(m, k).n < wert(m, k).von) && da.some((m) => wert(m, k)?.ja || wert(m, k)?.weg)
  const kopf = M.map((m) => {
    const n = alle.filter((k) => wert(m, k)?.ja).length
    return `<th scope="col"><a href="${esc(m.url)}" target="_blank" rel="noopener">${m.bild ? `<img src="${esc(m.bild)}" alt="">` : ''}<b>${esc(m.name)}</b></a>${m.liste ? `<span class="mz">${ring(n, alle.length)}<span>${n}<small>/${alle.length}</small></span></span><small>v${esc(m.liste.versionen[0]?.v ?? '–')} · ${tag(m.liste.stand)}</small>` : '<small>noch keine Liste</small>'}</th>`
  }).join('')
  const zeilen = vorlage.map((g) => {
    const f = g.f.filter(([k]) => !luecken || ungleich(k))
    return f.length ? `<tr class="gr"><th colspan="${M.length + 1}" scope="colgroup"><span>${esc(g.t)}</span></th></tr>` + f.map(([k, name]) => `<tr><th scope="row"><button data-zeile="${k}" aria-expanded="${offen.has(k)}">${esc(name)}</button></th>${M.map((m) => `<td>${zelle(wert(m, k))}</td>`).join('')}</tr>`
      + (offen.has(k) ? `<tr class="mehr"><td colspan="${M.length + 1}"><dl>${M.map((m) => `<div><dt>${esc(m.name)}</dt><dd>${esc(genau(wert(m, k)))}</dd></div>`).join('')}</dl></td></tr>` : '')).join('') : ''
  }).join('')
  const neues = da.flatMap((m) => m.liste.versionen.map((v) => ({ m: m.name, ...v }))).sort((a, b) => b.d.localeCompare(a.d) || a.m.localeCompare(b.m)).slice(0, 8)
  const fremd = da.filter((m) => m.liste.offen.length)
  return `<div class="rolle"><table class="matrix"><thead><tr><td></td>${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>
${fremd.length ? `<p class="hinweis"><b>Nicht eingeordnet:</b> ${fremd.map((m) => `${esc(m.name)} (${m.liste.offen.map(esc).join(', ')})`).join(' · ')}</p>` : ''}
<h2 class="nh">Zuletzt geändert</h2><ol class="neues">${neues.map((v) => `<li><time>${tag(v.d)}</time><b>${esc(v.m)} ${esc(v.v)}</b><span>${esc(v.t)}<small>${[...v.neu, ...v.besser].slice(0, 3).map(esc).join(' · ')}</small></span></li>`).join('')}</ol>`
}

// true = Klick gehörte zu diesem Reiter
export function klick(b, ziel) {
  const d = b.dataset
  if (d.bereich) bereich = d.bereich
  else if ('luecken' in d) luecken = !luecken
  else if (d.zeile) offen.has(d.zeile) ? offen.delete(d.zeile) : offen.add(d.zeile)
  else return false
  const x = ziel.querySelector('.rolle')?.scrollLeft
  zeige(ziel)
  if (x) ziel.querySelector('.rolle')?.scrollTo(x, 0)
  ziel.querySelector(d.zeile ? `[data-zeile="${d.zeile}"]` : d.bereich ? `[data-bereich="${d.bereich}"]` : '[data-luecken]')?.focus({ preventScroll: true })
  return true
}
