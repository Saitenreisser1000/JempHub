// Startseite (Aus dem Studio), Blogübersicht und einzelner Beitrag.
import { BEREICHE, datum, esc, karten, leer, magazin, seiten } from './ansicht.js'
import { quelle } from './quelle.js'

const cfg = JSON.parse(document.getElementById('blog-daten').textContent)
const text = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.trim()
const pfad = (u) => (u?.startsWith('/') ? cfg.basis + u.slice(1) : u)
const link = (slug) => (cfg.relativ ? `${cfg.basis}blog/artikel/index.html#${encodeURIComponent(slug)}` : `/blog/${encodeURIComponent(slug)}/`)
const q = quelle({ cms: cfg.cms, beispiele: cfg.beispiele ? `${cfg.basis}daten/blog-beispiele.json` : '', text, link })
const mitPfad = (p) => p && { ...p, imageUrl: pfad(p.imageUrl) }
const nochmal = '<button type="button" class="knopf" data-nochmal>Noch einmal versuchen</button>'
const ziel = document.getElementById('beitraege')
let abbruch
const neuerAufruf = () => { abbruch?.abort(); abbruch = new AbortController(); return abbruch.signal }

// Fehlt ein Beitragsbild auf dem Server, erscheint der neutrale Platzhalter
document.addEventListener('error', (e) => {
  if (e.target.tagName !== 'IMG' || !e.target.closest('#beitraege, #artikel')) return
  const s = document.createElement('span'); s.className = 'platzhalter'; e.target.replaceWith(s)
}, true)

async function start() {
  const signal = neuerAufruf()
  try {
    const { posts } = await q.liste({ anzahl: 3, signal })
    ziel.innerHTML = posts.length ? magazin(posts.map(mitPfad)) : leer('Noch keine Beiträge')
  } catch (e) {
    if (signal.aborted) return
    ziel.innerHTML = leer('Die Beiträge sind gerade nicht erreichbar', '', nochmal)
  }
}

function uebersicht() {
  const knoepfe = [...document.querySelectorAll('[data-filter]')]
  let stand
  const lesen = () => {
    const p = new URLSearchParams(location.search)
    stand = { bereich: p.get('bereich') in BEREICHE ? p.get('bereich') : '', seite: Math.max(1, parseInt(p.get('seite'), 10) || 1) }
  }
  async function zeigen() {
    const signal = neuerAufruf()
    for (const k of knoepfe) k.setAttribute('aria-pressed', String(k.dataset.filter === stand.bereich))
    ziel.setAttribute('aria-busy', 'true')
    const warten = setTimeout(() => { ziel.innerHTML = '<p class="leise" role="status">Beiträge werden geladen …</p>' }, 250)
    try {
      const { posts, gesamt } = await q.liste({ ...stand, signal })
      if (signal.aborted) return
      ziel.innerHTML = posts.length ? karten(posts.map(mitPfad)) + seiten(stand.seite, gesamt)
        : leer(stand.bereich ? `Noch keine Beiträge zu ${BEREICHE[stand.bereich]}` : 'Noch keine Beiträge')
    } catch (e) {
      if (signal.aborted) return
      ziel.innerHTML = leer('Die Beiträge sind gerade nicht erreichbar', 'Musik, Maps und Spiele funktionieren weiterhin.', nochmal)
    } finally {
      clearTimeout(warten)
      if (!signal.aborted) ziel.removeAttribute('aria-busy')
    }
  }
  function gehe(neu) {
    stand = { ...stand, ...neu }
    const p = new URLSearchParams()
    if (stand.bereich) p.set('bereich', stand.bereich)
    if (stand.seite > 1) p.set('seite', stand.seite)
    try { history.pushState(null, '', location.pathname + (p.size ? `?${p}` : '')) } catch { /* eingebettete Vorschau */ }
    return zeigen()
  }
  for (const k of knoepfe) k.addEventListener('click', () => gehe({ bereich: k.dataset.filter, seite: 1 }))
  ziel.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-seite]')
    if (b) { await gehe({ seite: Number(b.dataset.seite) }); document.querySelector('h1').scrollIntoView() }
    if (e.target.closest('[data-nochmal]')) zeigen()
  })
  addEventListener('popstate', () => { lesen(); zeigen() })
  lesen(); zeigen()
}

async function artikel() {
  const el = document.getElementById('artikel')
  const roh = new URLSearchParams(location.search).get('slug') ?? location.pathname.match(/\/blog\/([^/]+)\/?$/)?.[1] ?? location.hash.slice(1)
  let slug = roh
  try { slug = decodeURIComponent(roh) } catch { /* so lassen */ }
  const zurueck = `<p><a class="knopf" href="${cfg.relativ ? `${cfg.basis}blog/index.html` : '/blog/'}">Alle Beiträge</a></p>`
  const signal = neuerAufruf()
  try {
    const p = mitPfad(slug && slug !== 'artikel' ? await q.beitrag(slug, signal) : null)
    if (signal.aborted) return
    if (!p) {
      document.title = 'Beitrag nicht gefunden – JempHub'
      document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">')
      el.innerHTML = `<h1>Beitrag nicht gefunden</h1><p class="leise">Diesen Beitrag gibt es nicht oder nicht mehr.</p>${zurueck}`
      return
    }
    const { sauber } = await import('./sauber.js')
    document.title = `${p.title} – JempHub`
    document.querySelector('meta[name=description]')?.setAttribute('content', p.excerpt)
    const bereich = BEREICHE[p.categorySlug]
    const krume = document.getElementById('krume')
    if (bereich) { krume.textContent = bereich; krume.previousElementSibling.hidden = krume.hidden = false }
    el.innerHTML = `${p.example ? '<p class="status">Beispielartikel</p>' : ''}<h1>${esc(p.title)}</h1><p class="leise">${[esc(p.author), p.example ? 'Entwurf' : datum(p.date)].filter(Boolean).join(' · ')}</p>`
      + (p.imageUrl ? `<div class="rahmen breit"><img src="${esc(p.imageUrl)}" alt="${esc(p.imageAlt)}"></div>` : '') + '<div class="text"></div>' + zurueck
    el.querySelector('.text').append(sauber(p.bodyHtml))
  } catch (e) {
    if (signal.aborted) return
    el.innerHTML = `<h1>Beitrag nicht erreichbar</h1><p class="leise">Bitte versuch es später noch einmal.</p><p>${nochmal}</p>${zurueck}`
  }
}

if (cfg.seite === 'artikel') {
  artikel()
  addEventListener('hashchange', artikel)
  document.getElementById('artikel').addEventListener('click', (e) => { if (e.target.closest('[data-nochmal]')) artikel() })
} else if (cfg.seite === 'blog') uebersicht()
else { start(); ziel.addEventListener('click', (e) => { if (e.target.closest('[data-nochmal]')) start() }) }
