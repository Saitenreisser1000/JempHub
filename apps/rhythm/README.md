# RhythmJemp (Prototyp)

Rhythmusdiktat: Ein Rhythmus wird vorgespielt (mit Einzähler), man notiert ihn auf einem Ein-Linien-Rhythmus-System und sieht die Korrektur.

- **Taktarten** 2/4, 3/4, 4/4, 5/4, 3/8, 6/8, 9/8, 12/8 – Balken nach Schlaggruppen (Viertel bzw. punktierte Viertel).
- **Stufen 1–5**: Einsteiger (Viertel, Halbe, Ganze) · Leicht (+ Achtel, halbe Pause) · Mittel (+ Punktierungen, Achtelpausen) · Fortgeschritten (+ Sechzehntel) · Profi (+ Synkopen, punktierte Achtel).
- 1, 2 oder 4 Takte, Tempo 40–140 (Schlag = Viertel bzw. punktierte Viertel), Metronom zuschaltbar.
- **Korrektur** über die Einsatzzeitpunkte: grün richtig, gelb Einsatz richtig/Länge falsch, rot falsch bzw. verpasst. Pausen gelten als richtig, wenn dort Stille ist (zwei Achtelpausen = Viertelpause).
- Lösung und eigene Version lassen sich mit mitlaufender Markierung anhören. Einstellungen und Statistik bleiben im Browser (localStorage).
- Tastatur: Ziffern = Notenwerte, P = Note/Pause, ⌫ entfernen, Leertaste anhören, Enter prüfen.

## Technik

- `src/rhythm.js`: Diktate erzeugen, Eingabe prüfen, auswerten (ohne DOM, mit Tests in `src/rhythm.test.js`).
- `src/notation.js`: Rhythmus-System als SVG. `src/audio.js`: Wiedergabe mit dem gemeinsamen Klavierklang aus `packages/sounds` (Einzähler, Metronom). `src/app.js`: Oberfläche.
- Farben, Schriften und Klavierklang aus `packages/theme`, `packages/fonts`, `packages/sounds` (beim Bauen nach `vendor/` kopiert).

## Entwicklung und Veröffentlichung

```bash
npm run dev      # http://localhost:5185
npm test
npm run build    # dist/
```

Veröffentlichung: automatisch bei jedem Merge nach `main` (Workflow `.github/workflows/deploy.yml`, Ziel `/var/www/rhythmjemp`).

Einmalig auf dem Server: DNS-Eintrag `rhythmjemp` → VPS, `deploy/nginx/rhythmjemp.conf` nach `/etc/nginx/sites-available/`, verlinken, `certbot --nginx -d rhythmjemp.jemphub.com`.
