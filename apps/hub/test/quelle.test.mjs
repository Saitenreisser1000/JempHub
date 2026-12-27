import assert from 'node:assert/strict'
import { test } from 'node:test'
import { esc, karten, magazin } from '../src/js/ansicht.js'
import { quelle } from '../src/js/quelle.js'

const wp = (id, x = {}) => ({ id, slug: `b${id}`, status: 'publish', date: '2026-12-01T10:00:00', title: { rendered: `T${id}` }, excerpt: { rendered: 'e' }, content: { rendered: '<p>x</p>', protected: false }, categories: [7], ...x })
function cms(posts, { seiten = 1, status = 200 } = {}) {
  const rufe = []
  const holen = async (u) => { rufe.push(u); return new Response(JSON.stringify(u.includes('/categories') ? [{ id: 7, slug: 'maps' }, { id: 8, slug: 'musik' }, { id: 9, slug: 'intern' }] : posts), { status, headers: { 'X-WP-TotalPages': String(seiten) } }) }
  return { rufe, q: quelle({ cms: 'https://blog.example/', holen, text: (s) => String(s ?? ''), link: (s) => `/blog/${s}/` }) }
}
test('Liste: nur veröffentlicht, Kategorie über Slug, Seitenzahl aus Header', async () => {
  const { q, rufe } = cms([wp(1), wp(2, { status: 'draft' }), wp(3, { content: { rendered: '', protected: true } })], { seiten: 4 })
  const r = await q.liste({ bereich: 'maps', seite: 2 })
  assert.deepEqual([r.posts.map((p) => p.id), r.gesamt, r.posts[0].categorySlug], [[1], 4, 'maps'])
  assert.match(rufe[1], /^https:\/\/blog\.example\/wp-json\/wp\/v2\/posts\?status=publish&per_page=9&page=2&.*&categories=7$/)
})
test('Unbekannte Kategorie: leer statt ungefiltert', async () => { const { q, rufe } = cms([wp(1)]); assert.equal((await q.liste({ bereich: 'spiele' })).posts.length, 0); assert.equal(rufe.length, 1) })
test('Slug wird kodiert, unbekannter Slug ergibt null', async () => { const { q, rufe } = cms([]); assert.equal(await q.beitrag('a&b/ä'), null); assert.match(rufe[1], /slug=a%26b%2F%C3%A4&/) })
test('Netz- und Serverfehler werden gemeldet', async () => {
  await assert.rejects(cms([], { status: 500 }).q.liste())
  await assert.rejects(quelle({ cms: 'https://x.example', holen: async () => { throw new TypeError('netz') }, text: String, link: String }).liste())
})
test('Fehlendes oder unsicheres Beitragsbild', async () => {
  const { q } = cms([wp(1), wp(2, { _embedded: { 'wp:featuredmedia': [{ source_url: 'javascript:alert(1)' }] } })])
  const { posts } = await q.liste()
  assert.deepEqual(posts.map((p) => p.imageUrl), [null, null]); assert.match(karten(posts), /platzhalter/)
})
test('Ohne Quelle: ehrlich leer', async () => { const q = quelle({ text: String, link: String }); assert.deepEqual(await q.liste(), { posts: [], gesamt: 1 }); assert.equal(await q.beitrag('x'), null) })
test('Texte werden maskiert', () => { assert.equal(esc('<a b="1">&'), '&lt;a b=&quot;1&quot;&gt;&amp;'); assert.doesNotMatch(magazin([{ title: '<script>', excerpt: '', href: '/' }]), /<script>/) })
