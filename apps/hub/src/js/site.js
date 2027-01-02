// Menü, Farbschema-Schalter und Zeitauswahl der Orte.
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]

// Aufklappmenüs: Knopf mit aria-controls. Escape und Klick daneben schließen.
const knoepfe = $$('.kopf button[aria-controls]')
const klappen = (b, auf) => b.setAttribute('aria-expanded', String(auf))
const offen = (b) => b.getAttribute('aria-expanded') === 'true'
for (const b of knoepfe) b.addEventListener('click', () => klappen(b, !offen(b)))
document.addEventListener('click', (e) => {
  for (const b of knoepfe) if (offen(b) && !b.parentElement.contains(e.target)) klappen(b, false)
})
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  const b = [...knoepfe].reverse().find((x) => offen(x) && x.offsetParent)
  if (b) { klappen(b, false); b.focus() }
})
$('.projekte')?.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) klappen($('button', e.currentTarget), false)
})
$('#nav')?.addEventListener('click', (e) => { if (e.target.closest('a')) knoepfe.forEach((b) => klappen(b, false)) })

// Farbschema
function thema() {
  for (const b of $$('[data-thema]')) b.setAttribute('aria-pressed', String(b.dataset.thema === document.documentElement.dataset.wahl))
  $('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--bg-top').trim())
}
addEventListener('jemp-thema', thema)
for (const b of $$('[data-thema]')) b.addEventListener('click', () => window.jempThema.setzen(b.dataset.thema))
thema()

// Maps am PC: Landkarte (css/site.css ab 1024 px). Ein Klick auf einen Ort zeigt seine Karte rechts unten.
const gross = matchMedia('(min-width:1024px)')
for (const p of $$('[data-pin]')) p.addEventListener('click', () => {
  for (const q of $$('[data-pin]')) q.setAttribute('aria-pressed', String(q === p))
  for (const o of $$('[data-ort]')) o.classList.toggle('gewaehlt', o.dataset.ort === p.dataset.pin)
})

// Maps: Die Zeiten laufen von selbst durch, Ort für Ort leicht versetzt. Den Wechsel zeichnet morph.js, ohne WebGL blendet das Bild über.
// Pause außerhalb des Bildschirms, unter der Maus und bei Tastaturfokus; bei „Bewegung reduzieren“ bleibt das Startbild.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)'), maus = matchMedia('(hover: hover)')
const sichtbar = new Set(), blick = new IntersectionObserver((e) => { for (const x of e) sichtbar[x.isIntersecting ? 'add' : 'delete'](x.target) }, { threshold: .35 })
$$('[data-ort]').forEach((ort, nr) => {
  const rahmen = $('.rahmen', ort), zeiten = $$('.zeiten li', ort)
  if (zeiten.length < 2) return
  let morph, laeuft = false, fest = false, jetzt = zeiten.findIndex((z) => z.classList.contains('an'))
  async function weiter() {
    if (fest || ruhig.matches || document.hidden || !sichtbar.has(ort) || (maus.matches && ort.matches(':hover')) || $(':focus-visible', ort)) return
    await zu((jetzt + 1) % zeiten.length, 2400)
  }
  async function zu(n, dauer) {
    if (laeuft || n === jetzt) return
    laeuft = true
    try { await wechsle(n, dauer) } finally { laeuft = false }
  }
  async function wechsle(n, dauer) {
    const z = zeiten[n], alt = $('img', rahmen), neu = alt.cloneNode()
    neu.loading = 'eager'; neu.className = 'blende'; neu.srcset = z.dataset.srcset; neu.src = z.dataset.src; neu.alt = z.dataset.alt
    try { await neu.decode() } catch { return } // nicht ladbar: später noch einmal
    morph ??= await import('./morph.js').then((m) => m.morpher()).catch(() => null) ?? false
    const vorher = zeiten[jetzt]; jetzt = n
    setTimeout(() => { vorher.classList.remove('an'); z.classList.add('an') }, fest ? 0 : 500)
    if (morph && !ruhig.matches && await morph(rahmen, alt, neu, dauer, () => { neu.className = ''; alt.replaceWith(neu) })) return
    rahmen.append(neu)
    await neu.animate({ opacity: [0, 1] }, { duration: ruhig.matches ? 0 : 700, easing: 'ease' }).finished.catch(() => {})
    alt.remove(); neu.className = ''
  }
  // Auf der Landkarte wird jede Zeit ein Knopf; wer selbst wählt, hält den Durchlauf an
  const knoepfe = () => {
    if (!gross.matches || $('button', zeiten[0])) return
    zeiten.forEach((z, n) => { const b = document.createElement('button'); b.type = 'button'; b.append(...z.childNodes); z.append(b); b.addEventListener('click', () => { if (gross.matches) { fest = true; zu(n, 900) } }) })
  }
  knoepfe(); gross.addEventListener('change', knoepfe)
  blick.observe(ort)
  const runde = () => weiter().finally(() => setTimeout(runde, 2600))
  setTimeout(runde, 2500 + nr * 600)
})
