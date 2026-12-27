// Beitragsquelle: öffentliche WordPress-REST-Schnittstelle oder (nur im Entwicklungsmodus) Beispiele.
// Kein Login, keine Zugangsdaten. Ohne Quelle liefert sie ehrlich „keine Beiträge“.
import { BEREICHE } from './ansicht.js'

const sichereUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null } catch { return null } }

// WordPress-Beitrag → BlogPost. „text“ macht aus gerendertem HTML reinen Text.
export function normalisieren(w, kategorien, text, link) {
  if (w.status !== 'publish' || w.content?.protected || w.excerpt?.protected) return null
  const medium = w._embedded?.['wp:featuredmedia']?.[0]
  const s = medium?.media_details?.sizes ?? {}
  return {
    id: w.id, slug: w.slug, title: text(w.title?.rendered), excerpt: text(w.excerpt?.rendered), bodyHtml: w.content?.rendered ?? '',
    date: w.date, categorySlug: (w.categories ?? []).map((id) => kategorien.get(id)).find((k) => k in BEREICHE) ?? null,
    author: w._embedded?.author?.[0]?.name ?? '',
    imageUrl: sichereUrl(s.large?.source_url ?? s.medium_large?.source_url ?? medium?.source_url), imageAlt: text(medium?.alt_text), href: link(w.slug),
  }
}

export function quelle({ cms = '', beispiele = '', text, link, holen = (...a) => fetch(...a), frist = 8000 }) {
  let kat
  async function json(pfad, signal) {
    const uhr = AbortSignal.timeout(frist)
    const r = await holen(`${cms.replace(/\/+$/, '')}/wp-json/wp/v2/${pfad}`, { signal: signal ? AbortSignal.any([signal, uhr]) : uhr, credentials: 'omit' })
    if (!r.ok) throw new Error(`CMS antwortet mit ${r.status}`)
    return { daten: await r.json(), seiten: Number(r.headers.get('X-WP-TotalPages')) || 1 }
  }
  async function kategorien(signal) {
    if (!kat) kat = new Map((await json('categories?per_page=100', signal)).daten.map((k) => [k.id, k.slug]))
    return kat
  }
  let proben
  const muster = async () => (proben ??= (await (await holen(beispiele)).json()).map((p) => ({ ...p, href: link(p.slug) })))

  return {
    async liste({ bereich = '', seite = 1, anzahl = 9, signal } = {}) {
      if (cms) {
        const k = await kategorien(signal)
        let filter = ''
        if (bereich) {
          const id = [...k].find(([, slug]) => slug === bereich)?.[0]
          if (!id) return { posts: [], gesamt: 1 }
          filter = `&categories=${id}`
        }
        const r = await json(`posts?status=publish&per_page=${anzahl}&page=${seite}&orderby=date&order=desc&_embed${filter}`, signal)
        return { posts: r.daten.map((w) => normalisieren(w, k, text, link)).filter(Boolean), gesamt: r.seiten }
      }
      const alle = beispiele ? (await muster()).filter((p) => !bereich || p.categorySlug === bereich) : []
      return { posts: alle.slice((seite - 1) * anzahl, seite * anzahl), gesamt: Math.max(1, Math.ceil(alle.length / anzahl)) }
    },
    async beitrag(slug, signal) {
      if (cms) {
        const k = await kategorien(signal)
        const { daten } = await json(`posts?status=publish&slug=${encodeURIComponent(slug)}&_embed`, signal)
        return daten[0] ? normalisieren(daten[0], k, text, link) : null
      }
      return beispiele ? (await muster()).find((p) => p.slug === slug) ?? null : null
    },
  }
}
