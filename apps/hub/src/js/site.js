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

// Zeitauswahl: Bild, Beschriftung und Ziel der gewählten Epoche
for (const ort of $$('[data-ort]')) {
  const bild = $('img', ort), link = $('a.knopf', ort), text = $('.gewaehlt', ort)
  let lauf = 0
  async function waehlen(r) {
    const n = ++lauf, neu = new Image()
    text.textContent = r.dataset.text
    link.href = r.dataset.ziel
    neu.sizes = bild.sizes; neu.srcset = r.dataset.srcset; neu.src = r.dataset.src
    try { await neu.decode() } catch { /* altes Bild bleibt, bis das neue ladbar ist */ }
    if (n !== lauf) return
    bild.srcset = r.dataset.srcset; bild.src = r.dataset.src; bild.alt = r.dataset.alt
  }
  ort.addEventListener('change', (e) => waehlen(e.target))
  const r = $('input:checked', ort) // vom Browser wiederhergestellte Auswahl
  if (r && !r.defaultChecked) waehlen(r)
}
