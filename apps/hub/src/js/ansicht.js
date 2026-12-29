// Darstellung der Beiträge. Läuft beim Bauen (Node) und im Browser.
export const BEREICHE = { musik: 'Musik', maps: 'Maps', spiele: 'Spiele', informatik: 'Informatik' }
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export function datum(d) {
  const t = d ? new Date(d) : null
  if (!t || isNaN(t)) return ''
  return `<time datetime="${esc(d)}">${t.toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' })}</time>`
}
const bild = (p, extra = '') => p.imageUrl
  ? `<img src="${esc(p.imageUrl)}" alt="" loading="lazy" decoding="async"${extra}>`
  : '<span class="platzhalter" aria-hidden="true"></span>'
const marke = (p) => (BEREICHE[p.categorySlug] ? `<p class="marke" data-area="${p.categorySlug}">${BEREICHE[p.categorySlug]}</p>` : '')
const gross = (p, h) => `<${h}><a href="${esc(p.href)}">${esc(p.title)}</a></${h}>`

// Startseite: ein großer Beitrag, bis zu zwei weitere
export function magazin(posts) {
  const [a, ...rest] = posts
  return `<div class="magazin"><article class="leit"><div class="rahmen">${bild(a)}</div>${marke(a)}${gross(a, 'h3')}<p class="leise">${esc(a.excerpt)}</p></article>`
    + (rest.length ? `<div class="neben">${rest.slice(0, 2).map((p) => `<article><div class="rahmen">${bild(p)}</div><div>${marke(p)}${gross(p, 'h3')}<p class="leise">${esc(p.excerpt)}</p></div></article>`).join('')}</div>` : '') + '</div>'
}
export const karten = (posts) => `<ul class="raster">${posts.map((p) => `<li><article class="karte" data-area="${BEREICHE[p.categorySlug] ? p.categorySlug : 'graphit'}"><div class="rahmen drei-zwei">${bild(p)}</div><div class="inhalt">${marke(p)}${gross(p, 'h2')}<p class="leise">${esc(p.excerpt)}</p><p class="fuss"><span class="leise klein">${datum(p.date)}</span><span class="knopf" aria-hidden="true">Weiterlesen</span></p></div></article></li>`).join('')}</ul>`

export const leer = (titel, text = '', knopf = '') => `<div class="leer"><p class="titel">${esc(titel)}</p>${text ? `<p class="leise">${esc(text)}</p>` : ''}${knopf}</div>`
export const seiten = (seite, gesamt) => gesamt < 2 ? '' : `<nav class="seiten" aria-label="Seiten"><button type="button" class="knopf" data-seite="${seite - 1}"${seite <= 1 ? ' disabled' : ''}>Neuere</button><span>Seite ${seite} von ${gesamt}</span><button type="button" class="knopf" data-seite="${seite + 1}"${seite >= gesamt ? ' disabled' : ''}>Ältere</button></nav>`
