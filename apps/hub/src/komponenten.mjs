// Bausteine der Seiten. Reine Funktionen: Daten hinein, HTML heraus.
import { BEREICHE, esc } from './js/ansicht.js'

const LOGO = '<svg viewBox="0 0 44 22" aria-hidden="true"><path d="M8 11h7M29 11h7" stroke="#d8b46a" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><circle cx="5" cy="11" r="4" fill="#7cc4f2"/><rect x="16" y="3" width="12" height="16" rx="6" fill="#8fd3a9" opacity=".35"/><circle cx="22" cy="7.5" r="3" fill="#8fd3a9"/><circle cx="22" cy="14.5" r="3" fill="#8fd3a9"/><circle cx="39" cy="11" r="4" fill="#f2c46d"/></svg>'
export const PFEIL = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13L13 3M6 3h7v7"/></svg>'
const strich = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const SCHEMA = [
  ['system', 'System', '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.500V20"/>'],
  ['light', 'Hell', '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>'],
  ['dark', 'Dunkel', '<path d="M20 14.500A8 8 0 019.500 4 8 8 0 1020 14.500z"/>'],
]
const STATUS = { beta: 'Beta', soon: 'Bald' }

export function bild(b, { sizes, eilig = false }) {
  const url = (w) => `/img/${b.name}-${w}.webp`
  return `<img src="${url(b.widths[1])}" srcset="${b.widths.map((w) => `${url(w)} ${w}w`).join(', ')}" sizes="${sizes}" width="${b.ratio[0] * 100}" height="${b.ratio[1] * 100}" alt="${esc(b.alt)}"${eilig ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`
}
export const status = (s) => (STATUS[s] ? `<span class="status" data-status="${s}">${STATUS[s]}</span>` : '')
const platzhalter = '<span class="platzhalter" aria-hidden="true"></span>'

export function kopf(aktiv) {
  const hier = (id) => (aktiv === id ? ' aria-current="page"' : '')
  return `<a class="sprung" href="#inhalt">Zum Inhalt</a>
<header class="kopf"><div class="mitte"><a class="logo" href="/">${LOGO}JempHub</a>
<button type="button" class="menue" aria-expanded="false" aria-controls="nav">Menü</button>
<nav id="nav" aria-label="Hauptmenü">
<div class="projekte"><button type="button" aria-expanded="false" aria-controls="projekte">Projekte${strich('<path d="M4 8l8 8 8-8" stroke-width="3"/>')}</button>
<ul id="projekte">${Object.entries(BEREICHE).map(([id, n]) => `<li data-area="${id}"><a href="/${id}/"${hier(id)}>${n}</a></li>`).join('').replace(/(?=<li data-area="informatik")/, `<li data-area="spiele"><a href="/minispiele/"${hier('minispiele')}>Minispiele</a></li>`)}</ul></div>
<a href="/blog/"${hier('blog')}>Blog</a><a href="/ueber-mich/"${hier('ueber-mich')}>Über mich</a>
<div class="schema" role="group" aria-label="Farbschema">${SCHEMA.map(([id, n, d]) => `<button type="button" data-thema="${id}" aria-pressed="false" aria-label="${n}" title="${n}">${strich(d)}<b>${n}</b></button>`).join('')}</div>
</nav></div></header>`
}
export const fuss = () => '<footer><div class="mitte"><span>on praehortus studios</span><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></div></footer>'
export const krumen = (...teile) => `<nav class="krumen" aria-label="Pfad">${teile.map(([n, u]) => (u ? `<a href="${u}">${n}</a>` : `<span aria-current="page">${n}</span>`)).join('<span aria-hidden="true">/</span>')}</nav>`
export const kopfzeile = (titel, unter) => `<div class="kopfzeile"><h1>${titel}</h1><p class="leise">${unter}</p></div>`

// „2 Beta · 1 Bald“, gezählt aus dem Datensatz
export const zaehlung = (liste) => ['beta', 'soon'].map((s) => [liste.filter((p) => p.status === s).length, STATUS[s]]).filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(' · ')

const BEREICH = { musik: ['Musik lernen', 'musik-quadrat', 'guitarjemp', [480, 960], [320, 147]], maps: ['Geschichte begehen', 'maps-quadrat', 'freistadt-1649', [640, 960], [8, 5]], spiele: ['Handyspiele', 'spiele-quadrat', 'supersam', [640, 960], [2, 1]], informatik: ['Technik zum Ausprobieren', 'informatik-quadrat', 'informatik', [640, 960], [2, 1]] }
export const bereichskarte = (id, liste) => `<li><div class="karte" data-area="${id}"><div class="rahmen">${bild({ name: BEREICH[id][1], widths: [320, 480], ratio: [1, 1], alt: '' }, { sizes: '(max-width:599px) 124px, (max-width:1023px) 31vw, 150px', eilig: true })}</div><div class="inhalt"><h2><a href="/${id}/">${BEREICHE[id]}</a></h2><p class="leise">${BEREICH[id][0]}</p><p class="leise klein">${zaehlung(liste)}</p></div><span class="rund" aria-hidden="true">${PFEIL}</span></div></li>`
export const bereichklein = (id) => `<li><div class="karte" data-area="${id}"><div class="rahmen">${bild({ name: BEREICH[id][2], widths: BEREICH[id][3], ratio: BEREICH[id][4], alt: '' }, { sizes: '(max-width:599px) 92vw, (max-width:1023px) 46vw, 440px' })}</div><div class="fuss"><h3><a class="flaeche" href="/${id}/">${BEREICHE[id]}</a></h3><span class="rund" aria-hidden="true">${PFEIL}</span></div></div></li>`

// Genau ein Link je Projekt; „Bald“ hat keinen.
export function projektkarte(p, area, { knopf, form }) {
  const ziel = p.status !== 'soon' && p.url
  return `<li><article class="karte" data-area="${area}"><div class="rahmen" style="--form:${form}">${p.image ? bild(p.image, { sizes: area === 'musik' ? '(max-width:599px) 92vw, (max-width:1023px) 46vw, 450px' : '(max-width:599px) 92vw, 46vw' }) : platzhalter}</div><div class="inhalt"><h2>${esc(p.name)}</h2>${p.description ? `<p class="leise">${esc(p.description)}</p>` : ''}<div class="fuss">${status(p.status)}${ziel ? `<a class="knopf flaeche" href="${esc(p.url)}">${knopf}<span class="nur-vorlesen">: ${esc(p.name)}</span>${PFEIL}</a>` : ''}</div></div></article></li>`
}

// „Aus dem Studio“: links groß das aktuelle Projekt, rechts zwei weitere, gesteuert über daten/aktuell.json.
const neuigkeit = (p, gross) => `<article data-area="${p.farbe}"><div class="rahmen">${bild(p.bild, gross ? { sizes: '(max-width:1023px) 94vw, 860px', eilig: true } : { sizes: '(max-width:599px) 32vw, 200px' })}</div><div><p class="marke">${gross ? 'Aktuelles Projekt' : BEREICHE[p.farbe]}</p><h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3><p class="leise">${esc(p.text)}</p></div></article>`
export const aktuell = ([erstes, ...rest]) => `<section class="studio linie" aria-labelledby="studio"><div class="zeile"><h2 id="studio">Aus dem Studio</h2></div><div class="magazin"><div class="leit">${neuigkeit(erstes, true)}</div>${rest.length ? `<div class="neben">${rest.map((p) => neuigkeit(p)).join('')}</div>` : ''}</div></section>`

// Kleines Projekt aus src/ablage/<bereich>/<name>/ mit eigenem Bild.
export const ablagekarte = (p, knopf) => `<li><article class="karte" data-area="${p.farbe}"><div class="rahmen" style="--form:1.6">${p.bild ? `<img src="${p.pfad}bild.webp" width="960" height="600" alt="" loading="lazy" decoding="async">` : platzhalter}</div><div class="inhalt"><h2>${esc(p.name)}</h2>${p.text ? `<p class="leise">${esc(p.text)}</p>` : ''}<div class="fuss"><a class="knopf flaeche" href="${p.pfad}">${knopf}<span class="nur-vorlesen">: ${esc(p.name)}</span>${PFEIL}</a></div></div></article></li>`

// Landkarte am PC: Punkt, Strich und rundes Bild je Ort. Lage in Kartenpunkten (1440 × 810) aus „karte“ in projekte.json.
export const landkarte = (orte) => `<div class="pins" hidden><svg viewBox="0 0 1440 810" aria-hidden="true"><path d="${orte.map(({ karte: k }) => `M${k.x} ${k.y}L${k.bx} ${k.by}`).join('')}"/>${orte.map(({ karte: k }) => `<circle cx="${k.x}" cy="${k.y}" r="7"/>`).join('')}<text x="1008" y="352">Donau</text><text x="250" y="700" transform="rotate(74 250 700)">Salzach</text></svg>${orte.map((p, i) => `<button type="button" class="pin" data-pin="${p.id}" aria-pressed="${!i}" style="--x:${p.karte.bx};--y:${p.karte.by};--r:${p.karte.r}"><span>${bild({ ...p.eras.find((e) => e.id === p.defaultEra).image, alt: '' }, { sizes: '170px' })}</span><b>${esc(p.name)}</b></button>`).join('')}</div>`

// Ort mit seinen Zeiten. Sie laufen von selbst durch (js/site.js). In der Liste sind sie nur Anzeige, auf der Landkarte kann man sie anklicken.
export function ort(p, { klasse, sizes, eilig }) {
  const std = p.eras.find((e) => e.id === p.defaultEra)
  const src = (e, w) => `/img/${e.image.name}-${w}.webp`
  return `<article class="karte ${klasse}${eilig ? ' gewaehlt' : ''}" data-ort="${p.id}"><div class="rahmen">${bild(std.image, { sizes, eilig })}</div>
<div class="ortszeile"><h2>${esc(p.name)}</h2><a class="knopf" href="${esc(p.url)}">Welt öffnen<span class="nur-vorlesen">: ${esc(p.name)}</span>${PFEIL}</a></div>
<ol class="zeiten" aria-label="Zeiten in ${esc(p.name)}">${p.eras.map((e) => `<li${e === std ? ' class="an"' : ''} data-src="${src(e, e.image.widths[1])}" data-srcset="${e.image.widths.map((w) => `${src(e, w)} ${w}w`).join(', ')}" data-alt="${esc(e.image.alt)}"><i></i><span>${esc(e.label)}</span></li>`).join('')}</ol></article>`
}
// Video: eigenes Bild und eigene Datei in src/vid/, lädt erst beim Abspielen.
export const videokarte = (v) => `<li${v.fest ? ' data-fest' : ''}><article class="karte" data-area="${v.area}"><div class="rahmen"><video controls playsinline preload="none" width="1280" height="720" poster="/vid/${v.id}.webp" src="${esc(v.src ?? `/vid/${v.id}.mp4`)}" aria-label="${esc(v.titel)}"></video></div><h3>${esc(v.titel)}</h3><p class="leise">${BEREICHE[v.area]} · ${v.dauer}</p></article></li>`
export const geplant = (p) => `<article class="karte geplant"><div class="rahmen">${p.eras[0] ? bild(p.eras[0].image, { sizes: '(max-width:599px) 45vw, 180px' }) : platzhalter}</div><div><h2>${esc(p.name)}</h2>${status(p.status)}</div></article>`
