// Alle Seiten der Website: Pfad, Titel, Farbwelt und Inhalt.
import { BEREICHE, esc, leer, magazin } from './js/ansicht.js'
import { ablagekarte, aktuell, bereichklein, bereichskarte, geplant, kopfzeile, krumen, ort, projektkarte, videokarte } from './komponenten.mjs'

const START = ['Startseite', '/']
const mail = '<a href="mailto:office@jemphub.com">office@jemphub.com</a>'

export function seiten({ projekte: P, ablage: A, neu, videos, beispiele, cms }) {
  const laden = '<p class="leise" role="status">Beiträge werden geladen …</p>'
  const vorab = beispiele.length ? magazin(beispiele) : laden
  const probe = beispiele.length ? '<span class="leise">Beispielbeiträge</span>' : ''
  return [
    { pfad: '/', id: 'start', area: 'graphit', titel: 'JempHub – Stefan Leutgeb', text: 'Musik-Apps, historische 3D-Welten, Spiele und Informatikprojekte von Stefan Leutgeb, Musiker, Lehrer und Entwickler.', blog: 'start',
      inhalt: `<div class="willkommen"><h1>Willkommen bei JempHub</h1><p>Der gemeinsame Ort für meine Projekte</p></div>
<ul class="bereiche">${Object.keys(BEREICHE).map((id) => bereichskarte(id, P[id] ?? [])).join('')}</ul>
${aktuell(neu)}
${videos.length ? `<section class="studio linie" aria-labelledby="videos-titel"><div class="zeile"><h2 id="videos-titel">Videos</h2><button type="button" class="knopf" id="videos-neu" hidden>Andere zeigen</button></div><ul class="videos" id="videos">${videos.map(videokarte).join('')}</ul></section>` : ''}
${beispiele.length || cms ? `<section class="studio linie" aria-labelledby="blog"><div class="zeile"><h2 id="blog">Blog</h2>${probe || '<a href="/blog/">Alle Beiträge</a>'}</div><div id="beitraege">${vorab}</div></section>` : ''}
<section class="person" aria-label="Über mich"><div><p class="unterschrift">Stefan Leutgeb</p><p class="leise">Musiker, Lehrer und Entwickler</p><a class="knopf" href="/ueber-mich/">Über mich</a></div><img src="/img/stefan-neon-480.webp" srcset="/img/stefan-neon-480.webp 480w, /img/stefan-neon-960.webp 960w" sizes="(max-width:599px) 44vw, 340px" width="480" height="525" alt="Stefan Leutgeb als Neonzeichnung, Daumen hoch" loading="lazy" decoding="async"></section>` },
    { pfad: '/musik/', id: 'musik', area: 'musik', titel: 'Musik – JempHub', text: 'Lern-Apps für Gitarre, Notenlesen, Gehörbildung, Dirigieren und Rhythmus.',
      inhalt: krumen(START, ['Musik']) + kopfzeile('Musik', 'Lern-Apps für Musik und Unterricht') + `<ul class="raster">${P.musik.map((p) => projektkarte(p, 'musik', { knopf: 'App öffnen', form: 2.177 })).join('')}</ul>` },
    { pfad: '/maps/', id: 'maps', area: 'maps', titel: 'Maps – JempHub', text: 'Freistadt, Liebenau und weitere Orte in früheren Zeiten als begehbare 3D-Welten.',
      inhalt: krumen(START, ['Maps']) + kopfzeile('Maps', 'Historische Orte als begehbare 3D-Welten')
        + `<div class="orte">${P.maps.map((p) => (p.status === 'soon' ? geplant(p) : ort(p, p.id === 'freistadt' ? { klasse: 'gross', sizes: '(max-width:1023px) 94vw, 850px', eilig: true } : { klasse: 'liebenau', sizes: '(max-width:1023px) 94vw, 560px' }))).join('')}</div>` },
    { pfad: '/spiele/', id: 'spiele', area: 'spiele', titel: 'Spiele – JempHub', text: 'Supersam, Gottfrieds 19er-Rufen, Maxis Bierkiste und Tiefschnee.',
      inhalt: krumen(START, ['Spiele']) + kopfzeile('Spiele', 'Eigene Spiele entdecken') + `<ul class="raster zwei">${P.spiele.map((p) => projektkarte(p, 'spiele', { knopf: 'Öffnen', form: 2.5 })).join('')}</ul>
<section class="mehr linie" aria-labelledby="mini"><div class="zeile"><h2 id="mini">Minispiele</h2><a href="/minispiele/">Alle Minispiele</a></div><ul class="raster">${A.minispiele.slice(0, 3).map((p) => ablagekarte(p, 'Spielen')).join('')}</ul></section>` },
    { pfad: '/minispiele/', id: 'minispiele', area: 'spiele', titel: 'Minispiele – JempHub', text: `Kleine Spiele für zwischendurch: ${A.minispiele.map((p) => p.name).join(', ')}.`,
      inhalt: krumen(START, ['Spiele', '/spiele/'], ['Minispiele']) + kopfzeile('Minispiele', 'Kleine Spiele für zwischendurch') + `<ul class="raster">${A.minispiele.map((p) => ablagekarte(p, 'Spielen')).join('')}</ul>` },
    { pfad: '/informatik/', id: 'informatik', area: 'informatik', titel: 'Informatik – JempHub', text: `Technik zum Ausprobieren: ${A.informatik.map((p) => p.name).join(', ')}.`,
      inhalt: krumen(START, ['Informatik']) + kopfzeile('Informatik', 'Technik zum Ausprobieren') + `<ul class="raster">${A.informatik.map((p) => ablagekarte(p, 'Öffnen')).join('')}</ul>` },
    { pfad: '/blog/', id: 'blog', area: 'graphit', titel: 'Blog – JempHub', text: 'Neuigkeiten, Ideen und Einblicke aus dem Studio.', blog: 'blog',
      inhalt: krumen(START, ['Blog']) + kopfzeile('Blog', 'Neuigkeiten, Ideen und Einblicke aus dem Studio')
        + `<div class="filter" role="group" aria-label="Nach Bereich filtern">${[['', 'Alle'], ...Object.entries(BEREICHE)].map(([id, n]) => `<button type="button" data-filter="${id}" aria-pressed="${!id}">${n}</button>`).join('')}</div><div id="beitraege" aria-live="polite">${cms || beispiele.length ? laden : leer('Noch keine Beiträge')}</div>` },
    { pfad: '/blog/artikel/', id: 'blog', area: 'graphit', titel: 'Beitrag – JempHub', text: 'Beitrag aus dem Studio.', blog: 'artikel',
      inhalt: '<div class="schmal"><nav class="krumen" aria-label="Pfad"><a href="/blog/">Blog</a><span aria-hidden="true" hidden>/</span><span id="krume" hidden></span></nav><article id="artikel"><p class="leise" role="status">Beitrag wird geladen …</p></article></div>' },
    { pfad: '/ueber-mich/', id: 'ueber-mich', area: 'graphit', titel: 'Über mich – JempHub', text: 'Stefan Leutgeb, Musiker, Lehrer und Entwickler.',
      inhalt: krumen(START, ['Über mich']) + kopfzeile('Über mich', 'Stefan Leutgeb · Musiker, Lehrer und Entwickler')
        + `<section class="karte profil"><div class="rahmen"><img src="/img/stefan-leutgeb-480.webp" srcset="/img/stefan-leutgeb-480.webp 480w, /img/stefan-leutgeb-960.webp 960w" sizes="(max-width: 700px) 220px, 310px" width="480" height="480" alt="Stefan Leutgeb mit Kappe und Brille, Daumen hoch, als Schwarz-Weiß-Grafik"></div><div class="inhalt"><h2>Stefan Leutgeb</h2><p>Ich unterrichte Musik und Informatik und entwickle digitale Projekte für Unterricht, Geschichte und Unterhaltung.</p><p class="leise">JempHub ist der gemeinsame Ort für meine Projekte – von Musik-Lern-Apps über historische 3D-Welten bis zu eigenen Spielen.</p></div></section>
<h2>Meine Projekte</h2><ul class="raster meine">${Object.keys(BEREICHE).map(bereichklein).join('')}</ul>` },
    // Rechtstexte: Übersetzung der bisher auf jemphub.com veröffentlichten Fassung. Abweichungen: siehe README, „Vor der Veröffentlichung“.
    { pfad: '/impressum/', id: 'impressum', area: 'graphit', titel: 'Impressum – JempHub', text: 'Impressum von jemphub.com.',
      inhalt: krumen(START, ['Impressum']) + `<div class="recht"><h1>Impressum</h1><p>Medieninhaber: Stefan Leutgeb, Freistadt, Österreich<br>Kontakt: ${mail}</p>
<p>Gegenstand: Kostenlose Web-Apps zum Musiklernen, begehbare 3D-Modelle historischer Orte und Spiele, dazu ein Blog über diese Projekte.</p>
<p>Grundlegende Richtung: Musikunterricht, Heimatgeschichte und Unterhaltung, ohne Inhalte, die die öffentliche Meinung beeinflussen sollen.</p>
<p>Offenlegung gemäß § 25 Mediengesetz (MedienG). Gilt für jemphub.com und alle Apps auf den Subdomains.</p></div>` },
    { pfad: '/datenschutz/', id: 'datenschutz', area: 'graphit', titel: 'Datenschutz – JempHub', text: 'Datenschutzerklärung von jemphub.com.',
      inhalt: krumen(START, ['Datenschutz']) + `<div class="recht"><h1>Datenschutz</h1><p>Verantwortlich: Stefan Leutgeb, Freistadt, Österreich, ${mail}. Diese Erklärung gilt für jemphub.com und alle Apps auf den Subdomains, soweit eine App keine eigene hat.</p>
<h2>Server-Protokolle</h2><p>Beim Aufruf einer Seite speichert der Webserver technische Daten (IP-Adresse, Zeitpunkt, abgerufene Datei, Browser), um die Seiten auszuliefern und abzusichern. Rechtsgrundlage ist das berechtigte Interesse (Art. 6 Abs. 1 lit. f DSGVO). Die Protokolle werden nur so lange aufbewahrt, wie es dafür nötig ist.</p>
<h2>Kein Tracking</h2><p>Es gibt keine Statistikdienste und keine Werbung. Schriften und Klänge kommen von diesem Server. Fortschritt und Einstellungen werden nur in deinem Browser gespeichert (lokaler Speicher). Du kannst sie jederzeit löschen, indem du die Websitedaten entfernst.</p>
<p>Wählst du Hell oder Dunkel, merkt sich das ein Cookie auf jemphub.com, damit die Wahl auch in den Apps gilt. Mit „System“ wird es wieder gelöscht.</p>
<h2>Kamera in ConductJemp</h2><p>Nur wenn du die Kamera startest: Das Bild wird auf deinem Gerät ausgewertet und weder übertragen noch gespeichert. Dafür wird die Software zur Handerkennung von cdn.jsdelivr.net und storage.googleapis.com (Google) geladen. Diese Anbieter erhalten deine IP-Adresse.</p>
<h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Widerspruch. Du kannst dich bei der österreichischen Datenschutzbehörde beschweren (<a href="https://www.dsb.gv.at" rel="noreferrer">dsb.gv.at</a>).</p></div>` },
    { pfad: '/404.html', id: '404', area: 'graphit', titel: 'Seite nicht gefunden – JempHub', text: 'Diese Seite gibt es nicht.', noindex: true,
      inhalt: '<div class="verloren"><h1>Seite nicht gefunden</h1><p class="leise">Diese Adresse gibt es hier nicht.</p><a class="knopf" href="/">Zur Startseite</a></div>' },
  ].map((s) => ({ ...s, text: esc(s.text) }))
}
