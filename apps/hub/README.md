# JempHub-Website

Persönliches Magazin von Stefan Leutgeb: Musik, Maps, Spiele und Blog unter https://jemphub.com.
Statische Seiten, gebaut mit Node ohne zusätzliche Abhängigkeiten (HTML, CSS, ES-Module). Kein Login.

| Befehl (in `apps/hub`) | Wirkung |
| --- | --- |
| `npm run dev` | Vorschau mit Beispielbeiträgen auf http://127.0.0.1:4173 |
| `npm run build` | fertige Website nach `dist/`, danach Tests |
| `node build.mjs --lokale-apps …` | Musik-Apps auf die lokalen Entwicklungsserver verlinken |

| Datei | Inhalt |
| --- | --- |
| `src/daten/projekte.json` | alle Projekte, Status, geprüfte Adressen, Epochen |
| `src/daten/tokens.json` | Farben der fünf Farbwelten, hell und dunkel |
| `src/seiten.mjs`, `src/komponenten.mjs` | Seiten und Bausteine |
| `src/js/` | Farbschema, Menü, Zeitauswahl, Blog |
| `src/css/site.css` | Gestaltung |
| `admin/` | Backend: Projekte und Benutzerverwaltung der Apps |

**Neues Projekt:** Eintrag in `projekte.json`, Bild als `src/img/<id>-<breite>.webp`. **Freischalten:** `status` auf `active` oder `beta` setzen und `url` eintragen. Mit `"nurBackend": true` steht es im Backend, aber nicht auf der Website.

**Kleine Projekte ohne eigene Subdomain:** Ordner in `src/ablage/informatik/` oder `src/ablage/minispiele/` anlegen, `index.html` samt Dateien hinein, fertig. Der Build macht daraus Karte und Unterseite (`/informatik/<ordner>/`) mit Rückweg. Wahlweise `karte.json` (`name`, `text`, `reihe`) und `bild.webp` (960×600). Ohne `karte.json` zählt der `<title>`. Pfade im Projekt relativ halten. Google-Schriften ersetzt der Build durch eigene aus `src/fonts/ablage/` (`<name>-<stärke>.woff2`); fehlt eine, bricht er ab.

**Aktuelle Projekte:** „Aus dem Studio“ auf der Startseite steht in `src/daten/aktuell.json`: das erste groß links, zwei weitere rechts (`bereich`, `id` aus `projekte.json` oder Ordnername der Ablage, `name`, `text`, `bild`). Die Adresse holt der Build selbst. Bild groß 640/960/1440, klein 320/480 (5:4). Der Blog erscheint auf der Startseite erst, wenn es Beiträge gibt.

**Maps am PC:** ab 1024 px Landkarte statt Kacheln, darunter die Liste. Jeder Ort braucht in `projekte.json` `karte`: `x`, `y` = Lage, `bx`, `by`, `r` = rundes Bild (Kartenpunkte 1440 × 810, Umrechnung in `werkstatt/karte/karte.py`). Der Platz rechts unten gehört der Ortskarte. Grundkarte `src/img/karte-hell|dunkel.webp` aus demselben Skript (Natural Earth, gemeinfrei).

**Maps:** Die Zeiten eines Ortes gehen ineinander über (`src/js/morph.js`). Dafür müssen alle Bilder eines Ortes vom selben Standpunkt sein. Wien: Kamera (−640, 450, 260), Blick auf (−90, 180, −190), Öffnung 46°, 9:12 Uhr, 3:2. Liebenau: Standort (22, 150), 52 m über dem Boden, Blick nach (30, 0), Neigung −0,36, 9:12 Uhr, 1170×780, daraus der Ausschnitt 1050×700 oben, 60 px vom linken Rand. Freistadt: die Startbilder des Modells (`site/tex/start<Jahr>_q.webp` im Repo Freistadt), 1440×900.

**Videos:** Die Startseite zeigt zufällig ausgewählte Videos (PC 3, Tablet 2, Handy 1) mit „Andere zeigen“. Neues Video: `src/vid/<id>.mp4` (H.264, 16:9) und Vorschaubild `src/vid/<id>.webp` ablegen, Eintrag in `src/daten/videos.json`. `"fest": true` = beim Öffnen immer zu sehen. Mit `src` lässt sich eine Datei auf einer eigenen Subdomain nutzen.

**GuitarJemp:** `/guitarjemp/` ist die neue Testversion („GuitarJemp Lab“). Quelle ist `src/apps/guitarjemp/index.html`, eine in sich geschlossene Seite. Gegenüber dem Lab fehlt absichtlich die Eingabeleiste mit Claude; bei einem neuen Stand wieder entfernen (ein Test prüft das). Die bisherige App (`apps/guitar`, guitarjemp.jemphub.com, mit Konten) läuft unverändert weiter, ist auf der Website aber nicht mehr verlinkt.

**Epochen:** Die Modelle Freistadt und Liebenau kennen noch keine Direktlinks auf eine Zeit. Deshalb ist `url` je Epoche `null`, der Knopf führt zum Modell und ein Hinweis sagt, dass die Zeit dort eingestellt wird. Gibt es Direktlinks, einfach eintragen.

**Backend, Reiter „Projekte“** (`/admin/#projekte`): Bereiche wie auf der Website, bei den Maps die Liste, welche Map welche Funktion hat. `admin/projekte.json` schreibt der Build. `admin/maps/<id>.json` schreibt jede Map bei ihrer Veröffentlichung auf den Server (`deploy/funktionen.mjs` in den Map-Repos, Quelle Freistadt). Diese Dateien sind nicht im Git, der Deploy des Hubs darf sie nicht löschen. Die Listen selbst liegen offen auf dem Server, nur die Ansicht verlangt die Anmeldung.

**Farbschema:** nutzt denselben Speicher wie `packages/theme`, die Wahl gilt also auch in den Musik-Apps.

## Blog

Beim Bauen `JEMPHUB_WP_BASE_URL=https://…` setzen (öffentliche WordPress-Adresse, keine Zugangsdaten). Ohne Adresse zeigt die Website „Noch keine Beiträge“. Beispielbeiträge erscheinen nur mit `--beispiele`. WordPress braucht die Kategorien `musik`, `maps`, `spiele` und muss für jemphub.com CORS samt Kopfzeile `X-WP-TotalPages` erlauben. HTML aus dem CMS wird mit DOMPurify gesäubert.

## Vor der Veröffentlichung

- Impressum und Datenschutz bestätigen: Übersetzung der bisherigen englischen Fassung. Neu sind Maps, Spiele und Blog im „Gegenstand“ und der Hinweis auf das Farbschema-Cookie. Mit CMS muss die Datenschutzerklärung ergänzt werden.
- Profiltext auf „Über mich“ bestätigen.

## Lizenzen

Lora und Figtree: SIL Open Font License (`src/fonts/`, `packages/fonts/`). Schriften der kleinen Projekte: ebenso (`src/fonts/ablage/`). DOMPurify: `src/lib/LICENSE-DOMPurify.txt`.
