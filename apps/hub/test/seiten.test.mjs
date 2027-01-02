// Prüft den fertigen Build: Datensatz, Links, Bilder und Schutzregeln.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'

const hub = resolve(import.meta.dirname, '..')
const aus = mkdtempSync(join(tmpdir(), 'hub-'))
after(() => rmSync(aus, { recursive: true, force: true }))
const bauen = (name, args = [], env = {}) => { execFileSync('node', ['build.mjs', '--ziel', join(aus, name), ...args], { cwd: hub, env: { ...process.env, JEMPHUB_WP_BASE_URL: '', ...env }, stdio: 'pipe' }); return join(aus, name) }
const prod = bauen('prod'), dev = bauen('dev', ['--beispiele']), rel = bauen('rel', ['--beispiele', '--relativ'])
const lies = (d, f) => readFileSync(join(d, f), 'utf8')
const seiten = (d) => readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('admin') && !f.startsWith('vendor') && !f.startsWith('guitarjemp') && !/^(informatik|minispiele)[\\/]./.test(f.replace(/^(informatik|minispiele)[\\/]index\.html$/, '')))
const alleProjekte = JSON.parse(lies(hub, 'src/daten/projekte.json'))
const projekte = Object.fromEntries(Object.entries(alleProjekte).map(([b, l]) => [b, l.filter((p) => !p.nurBackend)]))

test('Datensatz: 6 Musik, 7 Maps, 4 Spiele mit richtigem Status', () => {
  const st = (a) => projekte[a].map((p) => p.status).sort().join()
  assert.equal(st('musik'), 'active,active,beta,beta,beta,soon')
  assert.equal(st('maps'), 'active,active,active,active,active,active,active')
  assert.equal(st('spiele'), 'active,active,active,soon')
})
test('Jedes aktive Projekt hat genau einen Link, „Bald“ keinen', () => {
  for (const [a, liste] of Object.entries(projekte)) {
    const h = lies(prod, `${a}/index.html`)
    for (const p of liste) {
      assert.ok(h.includes(p.name.replace("'", '&#39;')), p.name)
      if (p.url) assert.equal(h.split(`<a class="knopf flaeche" href="${p.url}"`).length + h.split(`<a class="knopf" href="${p.url}"`).length - 2, 1, p.name)
    }
    assert.equal((h.match(/data-status="soon"/g) ?? []).length, liste.filter((p) => p.status === 'soon').length)
  }
})
test('Alle internen Verweise und Bilder existieren', () => {
  for (const d of [prod, dev, rel]) for (const s of seiten(d)) {
    const h = lies(d, s)
    const urls = [...h.matchAll(/ (?:href|src|data-src)="([^"]+)"/g)].map((m) => m[1]).concat([...h.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(', ').map((x) => x.split(' ')[0])))
    for (const u of urls) {
      if (/^(https:|data:|mailto:|#)/.test(u)) continue
      const p = u.replace(/[?#].*/, '')
      let f = p.startsWith('/') ? join(d, p) : resolve(d, s, '..', p)
      if (p.endsWith('/')) f = join(f, 'index.html')
      assert.ok(existsSync(f) || /\/blog\/[^/]+\/index\.html$/.test(f), `${s}: ${u}`)
    }
  }
})
test('Veröffentlichung enthält keine Beispielbeiträge', () => {
  assert.ok(!existsSync(join(prod, 'daten')))
  for (const s of seiten(prod)) assert.doesNotMatch(lies(prod, s), /Beispiel(beitr|art|text)|"beispiele":true|zeitreise/i, s)
  assert.match(lies(prod, 'blog/index.html'), /Noch keine Beiträge/)
  assert.match(lies(dev, 'index.html'), /Beispielbeiträge/)
})
test('Alte Verweise der Apps führen zu den Rechtstexten', () => {
  assert.match(lies(prod, 'index.html'), /'#imprint-modal':'\/impressum\/','#privacy-modal':'\/datenschutz\/'/)
})
test('Jede Seite: eine h1, Sprache, Titel, Fußzeile', () => {
  for (const s of seiten(prod)) {
    const h = lies(prod, s)
    assert.ok((h.match(/<h1/g) ?? []).length === (s.includes('artikel') ? 0 : 1), s)
    for (const t of ['lang="de-AT"', 'on praehortus studios', '/impressum/', '/datenschutz/', '<title>']) assert.ok(h.includes(t), `${s}: ${t}`)
  }
})
test('CMS-Adresse nur mit https und ohne Zugangsdaten', () => {
  assert.throws(() => bauen('x', [], { JEMPHUB_WP_BASE_URL: 'http://a.at' }))
  assert.throws(() => bauen('x', [], { JEMPHUB_WP_BASE_URL: 'https://u:p@a.at' }))
})
test('GuitarJemp: Testversion auf der Website, mit Rückweg, ohne fremde Server', () => {
  assert.match(lies(prod, 'musik/index.html'), /href="\/guitarjemp\/"/)
  const h = lies(prod, 'guitarjemp/index.html')
  assert.equal(h.split('<a href="/" title="Zu JempHub"').length, 2)
  assert.doesNotMatch(h, /claude|id="prompt"/i)
  assert.doesNotMatch(h, /<(script|link|img|iframe)[^>]+(src|href)="https?:/)
})
test('Kleine Projekte: jeder Ordner hat Karte, Rückweg und keine fremden Server', () => {
  for (const b of ['informatik', 'minispiele']) {
    const ordner = readdirSync(join(hub, 'src/ablage', b)), h = lies(prod, `${b}/index.html`)
    assert.ok(ordner.length)
    for (const o of ordner) {
      assert.equal(h.split(`<a class="knopf flaeche" href="/${b}/${o}/"`).length, 2, o)
      const r = lies(prod, `${b}/${o}/index.html`), app = lies(prod, `${b}/${o}/app/index.html`)
      assert.ok(r.includes(`<a href="/${b}/">`) && r.includes('<a href="/">JempHub</a>') && r.includes('src="app/index.html"'), o)
      assert.doesNotMatch(app, /<(script|link|img|iframe)[^>]+(src|href)="https?:|claude:/, o)
      for (const [, f] of app.matchAll(/url\(\.\.\/\.\.\/\.\.\/(fonts\/ablage\/[^)]+)\)/g)) assert.ok(existsSync(join(prod, f)), f)
      assert.ok(!existsSync(join(prod, b, o, 'app/karte.json')))
    }
  }
})
test('Maps: Zeiten sind nur Anzeige', () => {
  const h = lies(prod, 'maps/index.html')
  assert.doesNotMatch(h, /type="radio"|ausgewählt|Zeit im Modell/)
  assert.equal(h.split('<li class="an" data-src=').length - 1, projekte.maps.length)
})
test('Landkarte: jeder Ort hat einen Platz und gehört zu einer Karte', () => {
  const h = lies(prod, 'maps/index.html'), da = projekte.maps.filter((p) => p.status !== 'soon')
  for (const { id, karte: k } of da) {
    assert.ok(k && k.x > 0 && k.x < 1440 && k.y > 0 && k.y < 810 && k.bx >= k.r && k.by >= k.r && k.bx <= 1440 - k.r && k.by <= 810 - k.r, id)
    assert.ok(h.includes(`data-pin="${id}"`) && h.includes(`data-ort="${id}"`), id)
  }
  assert.equal(h.split('gewaehlt"').length - 1, 1)
})
test('Startseite: Bereiche, aktuelle Projekte, Person unten', () => {
  const h = lies(prod, 'index.html')
  const stelle = ['Willkommen bei JempHub', 'class="bereiche"', 'Aktuelles Projekt', 'class="person"', '<footer'].map((t) => h.indexOf(t))
  assert.ok(stelle[0] > 0); assert.deepEqual(stelle, [...stelle].sort((x, y) => x - y))
  for (const a of JSON.parse(lies(hub, 'src/daten/aktuell.json'))) {
    const p = projekte[a.bereich]?.find((x) => x.id === a.id)
    assert.ok(h.includes(`<h3><a href="${p?.url ?? `/${a.bereich}/${a.id}/`}">${a.name}</a></h3>`), a.id)
  }
})
test('Videos: Startseite zeigt sie, Dateien vorhanden, nur eigene Server', () => {
  const videos = JSON.parse(lies(hub, 'src/daten/videos.json')), h = lies(prod, 'index.html')
  assert.equal(h.split('<video ').length - 1, videos.length)
  for (const v of videos) {
    assert.ok(existsSync(join(prod, 'vid', `${v.id}.webp`)), v.id)
    if (v.src) assert.match(v.src, /^https:\/\/[a-z]+\.jemphub\.com\//)
    else assert.ok(existsSync(join(prod, 'vid', `${v.id}.mp4`)), v.id)
  }
})
test('Videos: Mischen behält jedes Video genau einmal', async () => {
  const { mischen } = await import('../src/js/videos.js')
  const l = [1, 2, 3, 4, 5, 6, 7]
  for (let i = 0; i < 50; i++) assert.deepEqual(mischen(l).sort(), l)
})
test('Backend: gleiche Bereiche wie auf der Website, Bilder vorhanden', () => {
  const b = JSON.parse(lies(prod, 'admin/projekte.json'))
  assert.deepEqual(b.map((x) => x.id), ['musik', 'maps', 'spiele', 'informatik'])
  assert.deepEqual(b[1].projekte.map((p) => p.id), alleProjekte.maps.map((p) => p.id))
  const h = lies(prod, 'maps/index.html')
  for (const p of alleProjekte.maps) assert.equal(h.includes(p.url), !p.nurBackend, p.id)
  for (const p of b.flatMap((x) => x.projekte)) if (p.bild) assert.ok(existsSync(join(prod, p.bild)), p.bild)
})
