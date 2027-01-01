// Baut die JempHub-Website als statische Seiten nach dist/ (ohne zusätzliche Abhängigkeiten).
//   node build.mjs                 Veröffentlichung: ohne Beispielbeiträge
//   node build.mjs --beispiele     Entwicklung: mit gekennzeichneten Beispielbeiträgen
//   --relativ                      Verweise relativ (Vorschau ohne eigenen Webserver-Pfad)
//   --lokale-apps                  Musik-Apps auf die lokalen Entwicklungsserver verlinken
//   --ziel <Ordner>                anderer Ausgabeordner
// Umgebung: JEMPHUB_WP_BASE_URL    öffentliche WordPress-Adresse (https), leer = kein Blog
import { createHash } from 'node:crypto'
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { BEREICHE, esc } from './src/js/ansicht.js'
import { fuss, kopf } from './src/komponenten.mjs'
import { seiten } from './src/seiten.mjs'

const hier = import.meta.dirname
const an = (n) => process.argv.includes(n)
const mitBeispielen = an('--beispiele'), relativ = an('--relativ')
const dist = resolve(hier, an('--ziel') ? process.argv[process.argv.indexOf('--ziel') + 1] : 'dist')
const cms = (process.env.JEMPHUB_WP_BASE_URL ?? '').trim()
if (cms && new URL(cms).protocol !== 'https:') throw new Error('JEMPHUB_WP_BASE_URL muss mit https:// beginnen')
if (cms && new URL(cms).username) throw new Error('JEMPHUB_WP_BASE_URL darf keine Zugangsdaten enthalten')
const json = async (f) => JSON.parse(await readFile(resolve(hier, 'src/daten', f), 'utf8'))

const projekte = await json('projekte.json')
// „nurBackend“: steht im Backend, aber noch nicht auf der Website
const sichtbar = Object.fromEntries(Object.entries(projekte).map(([b, l]) => [b, l.filter((p) => !p.nurBackend)]))
const videos = await json('videos.json')
// Kleine Projekte: jeder Ordner in src/ablage/<bereich>/ mit index.html wird zu einer Unterseite.
// Zuerst Projekte mit „reihe“ in karte.json, danach die übrigen nach dem Namen.
const ablage = {}
for (const [bereich, farbe] of [['informatik', 'informatik'], ['minispiele', 'spiele']]) {
  ablage[bereich] = []
  for (const e of await readdir(resolve(hier, 'src/ablage', bereich), { withFileTypes: true })) {
    if (!e.isDirectory()) continue
    const ordner = resolve(hier, 'src/ablage', bereich, e.name), dateien = await readdir(ordner)
    if (!/^[a-z0-9-]+$/.test(e.name)) throw new Error(`${bereich}/${e.name}: Ordnername nur aus Kleinbuchstaben, Ziffern und Bindestrich`)
    if (!dateien.includes('index.html')) throw new Error(`${bereich}/${e.name}: index.html fehlt`)
    const k = dateien.includes('karte.json') ? JSON.parse(await readFile(resolve(ordner, 'karte.json'), 'utf8')) : {}
    const titel = (await readFile(resolve(ordner, 'index.html'), 'utf8')).match(/<title>([^<]+)/)?.[1].trim()
    ablage[bereich].push({ name: k.name ?? titel ?? e.name, text: k.text ?? '', reihe: k.reihe ?? 1e3, bild: dateien.includes('bild.webp'), pfad: `/${bereich}/${e.name}/`, bereich, farbe, ordner })
  }
  ablage[bereich].sort((a, b) => a.reihe - b.reihe || a.name.localeCompare(b.name, 'de'))
}
const vid = await readdir(resolve(hier, 'src/vid'))
for (const v of videos) for (const f of [`${v.id}.webp`, ...(v.src ? [] : [`${v.id}.mp4`])]) if (!vid.includes(f)) throw new Error(`Video ${v.id}: src/vid/${f} fehlt`)
for (const [area, liste] of Object.entries(projekte)) for (const p of liste) {
  if (an('--lokale-apps') && p.localUrl && p.url) p.url = p.localUrl
  if (p.status !== 'soon' && !p.url) throw new Error(`${area}/${p.id}: aktives Projekt ohne geprüfte Adresse`)
  if (p.status === 'soon' && p.url) throw new Error(`${area}/${p.id}: „Bald“ darf keinen Link haben`)
}
// Startseite „Aus dem Studio“: Adressen kommen immer aus projekte.json oder der Ablage
const neu = (await json('aktuell.json')).map((n) => {
  const q = sichtbar[n.bereich]?.find((p) => p.id === n.id) ?? ablage[n.bereich]?.find((p) => p.pfad === `/${n.bereich}/${n.id}/`)
  const url = q?.url ?? q?.pfad
  if (!url) throw new Error(`aktuell.json: ${n.bereich}/${n.id} gibt es nicht oder ist noch nicht online`)
  return { ...n, url, farbe: q.farbe ?? n.bereich }
})
const beispiele = mitBeispielen && !cms ? (await json('blog-beispiele.json')).map((p) => ({ ...p, href: relativ ? `/blog/artikel/#${p.slug}` : `/blog/${p.slug}/` })) : []

// Farbwelten aus den Design-Tokens
const { themes } = await json('tokens.json')
const tokens = Object.entries(themes).flatMap(([area, modi]) => Object.entries(modi).map(([m, t]) => `[data-theme=${m}] [data-area=${area}]{color-scheme:${m};--bg-top:${t.bgTop};--bg-mid:${t.bgMid};--bg-end:${t.bgEnd};--surface:${t.surface};--accent:${t.accent};--border:${t.border};--text:${t.text};--muted:${t.muted};--shadow:${t.shadow};`
  + (m === 'dark' ? `--karte-oben:color-mix(in srgb,${t.surface} 86%,${t.accent});--karte-unten:${t.surface};--karte-rand:color-mix(in srgb,${t.border} 80%,${t.accent})` : `--karte-oben:color-mix(in srgb,${t.surface} 82%,${t.accent});--karte-unten:color-mix(in srgb,${t.surface} 62%,${t.accent});--karte-rand:color-mix(in srgb,${t.accent} 70%,${t.text})`.replace('62%', area === 'graphit' ? '88%' : '62%')) + '}')).join('\n')
const css = `${tokens}\n${await readFile(resolve(hier, 'src/css/site.css'), 'utf8')}`

await rm(dist, { recursive: true, force: true })
await mkdir(resolve(dist, 'css'), { recursive: true })
for (const d of ['img', 'vid', 'fonts', 'js', 'lib']) await cp(resolve(hier, 'src', d), resolve(dist, d), { recursive: true })
for (const d of ['admin', 'vendor']) await cp(resolve(hier, d), resolve(dist, d), { recursive: true })
await writeFile(resolve(dist, 'css/site.css'), css)
// Backend, Reiter „Projekte“: dieselben Bereiche und Projekte wie auf der Website, dazu die mit „nurBackend“
const klein = (p) => { const i = p.image ?? p.eras?.find((e) => e.id === p.defaultEra)?.image; return i ? `/img/${i.name}-${i.widths[0]}.webp` : null }
const kurz = (p) => ({ id: p.id, name: p.name, text: p.description, status: p.status, url: p.url, bild: klein(p) })
const abgelegt = (b) => ablage[b].map((p) => ({ id: p.pfad.split('/')[2], name: p.name, text: p.text, status: 'active', url: p.pfad, bild: p.bild ? `${p.pfad}bild.webp` : null }))
await writeFile(resolve(dist, 'admin/projekte.json'), JSON.stringify(Object.entries(BEREICHE).map(([id, name]) => ({ id, name, projekte: id === 'informatik' ? abgelegt('informatik') : [...projekte[id].map(kurz), ...(id === 'spiele' ? abgelegt('minispiele') : [])] }))))
if (beispiele.length) { await mkdir(resolve(dist, 'daten')); await cp(resolve(hier, 'src/daten/blog-beispiele.json'), resolve(dist, 'daten/blog-beispiele.json')); await cp(resolve(hier, 'src/daten/beispielbilder'), resolve(dist, 'img'), { recursive: true }) }
const hash = createHash('sha256').update(css)
for (const f of (await readdir(resolve(hier, 'src/js'))).sort()) hash.update(await readFile(resolve(hier, 'src/js', f)))
const v = hash.digest('hex').slice(0, 8)

const thema = await readFile(resolve(hier, 'src/js/thema.js'), 'utf8')
const vorspannBild = (await readFile(resolve(hier, 'src/vorspann.html'), 'utf8')).replace(/<!--.*?-->\s*/s, '').trim()
// Alte Verweise der Apps (jemphub.com/#imprint-modal) und unbekannte Pfade, die der bisherige
// Webserver auf die Startseite leitet, an die richtige Stelle schicken.
const weiche = `(function(){var z={'#imprint-modal':'/impressum/','#privacy-modal':'/datenschutz/'}[location.hash];${relativ ? '' : `if(!z&&!/^\\/(index\\.html)?$/.test(location.pathname)){var m=location.pathname.match(/^\\/blog\\/([^/]+)\\/?$/);z=m?'/blog/artikel/?slug='+m[1]:'/404.html'}`}if(z)location.replace(z)})()`
const vorspann = "try{if(!sessionStorage.getItem('jemp-vorspann')){sessionStorage.setItem('jemp-vorspann','1');if(!matchMedia('(prefers-reduced-motion:reduce)').matches)document.documentElement.classList.add('vorspann')}}catch(e){}"

// Vorschaubild beim Teilen eines Links (WhatsApp, Signal, Facebook …), braucht die volle Adresse
const linkbild = '<meta property="og:image" content="https://jemphub.com/img/linkbild.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="JempHub"><meta name="twitter:card" content="summary_large_image">'
function html(s) {
  const tiefe = s.pfad.split('/').length - 2
  const basis = relativ ? '../'.repeat(tiefe) || './' : '/'
  const start = s.id === 'start'
  let h = `<!doctype html>
<html lang="de-AT" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(s.titel)}</title><meta name="description" content="${s.text}">${s.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="${themes[s.area].dark.bgTop}"><meta property="og:type" content="website"><meta property="og:site_name" content="JempHub"><meta property="og:locale" content="de_AT"><meta property="og:title" content="${esc(s.linkTitel ?? s.titel)}"><meta property="og:description" content="${s.text}">${linkbild}
<script>${start ? weiche.replace("location.replace(z)", relativ ? "location.replace('.'+z+'index.html')" : 'location.replace(z)') : ''}
${thema}${start ? vorspann : ''}</script>
<link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/lora.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${v}"></head>
<body data-area="${s.area}">
${kopf(s.id)}
<main id="inhalt" class="mitte">${s.inhalt}</main>
${fuss()}
${start ? `<button id="vorspann" type="button" tabindex="-1" aria-hidden="true" onclick="this.remove()">${vorspannBild}</button>\n` : ''}<script type="module" src="/js/site.js?v=${v}"></script>${start && videos.length ? `<script type="module" src="/js/videos.js?v=${v}"></script>` : ''}
${s.blog ? `<script type="application/json" id="blog-daten">${JSON.stringify({ seite: s.blog, cms, beispiele: beispiele.length > 0, relativ, basis }).replace(/</g, '\\u003c')}</script>\n${cms || beispiele.length || s.blog === 'artikel' || s.blog === 'blog' ? `<script type="module" src="/js/blog.js?v=${v}"></script>\n` : ''}` : ''}</body></html>
`
  if (relativ) {
    const um = (u) => { const [, p, rest] = u.match(/^\/([^?#]*)(.*)$/); return basis + (p === '' || p.endsWith('/') ? `${p}index.html` : p) + rest.replace(/^\?v=\w+/, '') }
    h = h.replace(/ (href|src|poster|data-src|data-ziel)="(\/[^/"][^"]*|\/)"/g, (_, a, u) => ` ${a}="${um(u)}"`).replace(/ (srcset|data-srcset)="([^"]+)"/g, (_, a, l) => ` ${a}="${l.replace(/(^|, )(\/\S+)/g, (_x, t, u) => t + um(u))}"`)
  }
  return h
}
// Neues GuitarJemp (Testversion): in sich geschlossene Seite, ohne Claude-Eingabe.
// Beim Bauen kommen nur Symbol und Rückweg zu JempHub dazu.
const lab = await readFile(resolve(hier, 'src/apps/guitarjemp/index.html'), 'utf8')
const stelle = '<div class="brand" id="brand"'
if (lab.split(stelle).length !== 2 || lab.split('</title>').length !== 2) throw new Error('GuitarJemp: Kopfzeile nicht gefunden, Rückweg zu JempHub kann nicht eingesetzt werden')
const zurueck = `<a href="${relativ ? '../index.html' : '/'}" title="Zu JempHub" aria-label="Zu JempHub" style="flex:none;display:grid;place-items:center;width:44px;height:44px;color:var(--muted)"><svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="1" y="1" width="6" height="6" rx="1.500"/><rect x="9" y="1" width="6" height="6" rx="1.500"/><rect x="1" y="9" width="6" height="6" rx="1.500"/><rect x="9" y="9" width="6" height="6" rx="1.500"/></svg></a>\n    `
await mkdir(resolve(dist, 'guitarjemp'), { recursive: true })
await writeFile(resolve(dist, 'guitarjemp/index.html'), lab.replace(stelle, () => zurueck + stelle).replace('</title>', () => `</title>\n<link rel="icon" href="${relativ ? '../' : '/'}img/icon.svg" type="image/svg+xml">`))

const alle = seiten({ projekte: sichtbar, ablage, neu, videos, beispiele, cms })
for (const s of alle) {
  const datei = resolve(dist, `.${s.pfad.endsWith('/') ? `${s.pfad}index.html` : s.pfad}`)
  await mkdir(dirname(datei), { recursive: true })
  await writeFile(datei, html(s))
}
// Kleine Projekte: Leiste mit Rückweg, darunter das unveränderte Projekt. Google-Schriften kommen vom eigenen Server.
const eigeneSchriften = async (text, wo) => {
  let css = ''
  for (const [, abfrage] of text.matchAll(/fonts\.googleapis\.com\/css2\?([^"']+)/g)) for (const [, familie, achse] of abfrage.matchAll(/family=([^:&]+)(?::wght@([\d;]+))?/g)) {
    const name = decodeURIComponent(familie.replaceAll('+', ' ')), kurz = name.toLowerCase().replaceAll(' ', '-')
    for (const w of (achse ?? '400').split(';')) {
      if (!schriften.includes(`${kurz}-${w}.woff2`)) throw new Error(`${wo}: Schrift src/fonts/ablage/${kurz}-${w}.woff2 fehlt`)
      css += `@font-face{font-family:"${name}";font-weight:${w};font-display:swap;src:url(../../../fonts/ablage/${kurz}-${w}.woff2) format("woff2")}`
    }
  }
  const ohne = text.replace(/<link\b[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*/g, '')
  return css ? ohne.replace('</title>', () => `</title>\n<style>${css}</style>`) : ohne
}
const schriften = await readdir(resolve(hier, 'src/fonts/ablage'))
const BEREICHSNAME = { informatik: 'Informatik', minispiele: 'Minispiele' }
for (const p of Object.values(ablage).flat()) {
  const ziel = resolve(dist, `.${p.pfad}`)
  await cp(p.ordner, resolve(ziel, 'app'), { recursive: true, filter: (f) => !/[\\/](karte\.json|bild\.webp)$/.test(f) })
  if (p.bild) await cp(resolve(p.ordner, 'bild.webp'), resolve(ziel, 'bild.webp'))
  await writeFile(resolve(ziel, 'app/index.html'), await eigeneSchriften(await readFile(resolve(p.ordner, 'index.html'), 'utf8'), p.pfad))
  const wurzel = relativ ? '../../' : '/', index = relativ ? 'index.html' : ''
  await writeFile(resolve(ziel, 'index.html'), `<!doctype html>
<html lang="de-AT" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(p.name)} – JempHub</title><meta name="description" content="${esc(p.text)}"><meta name="theme-color" content="${themes[p.farbe].dark.bgTop}"><meta property="og:title" content="${esc(p.name)}"><meta property="og:description" content="${esc(p.text)}">${linkbild}
<script>${thema}</script>
<link rel="icon" href="${wurzel}img/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${wurzel}css/site.css${relativ ? '' : `?v=${v}`}"></head>
<body class="projekt" data-area="${p.farbe}">
<header class="leiste"><a href="${wurzel}${index}">JempHub</a><span aria-hidden="true">/</span><a href="${wurzel}${p.bereich}/${index}">${BEREICHSNAME[p.bereich]}</a><span aria-hidden="true">/</span><h1>${esc(p.name)}</h1></header>
<iframe src="app/index.html" title="${esc(p.name)}" allow="autoplay; fullscreen; gamepad" onload="this.contentWindow.focus()"></iframe>
</body></html>
`)
}
console.log(`hub: ${Object.values(ablage).flat().length} kleine Projekte, ${alle.length} Seiten gebaut (${cms ? `Blog von ${new URL(cms).host}` : mitBeispielen ? 'Beispielbeiträge' : 'Blog leer'}) → ${dist}`)
