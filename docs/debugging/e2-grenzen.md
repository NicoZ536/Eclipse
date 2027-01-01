# E2: Grenzen schließen

Grenzen, die man beim Arbeiten im Editor spürt. Alles wirkt nur im Editor oder in eigenen Inhalten; die Ladegrenzen des Spiels sind unverändert.

## Geändert

| Bereich | Vorher | Jetzt |
|---|---|---|
| Umzug auf den Spielserver | Verweise auf Gegner in Blaupausen gingen verloren | Figuren, gerufene Begleiter, hingestellte Dinge, Tore, Gedächtnis der Bausteine und wartende Ereignisse bleiben dieselben; dazu Auslöser, Schlösser und Tore eigener Karten, Auftragsfortschritt und Ladenbestand (`engine-h1.md`) |
| Aufziehen von Zonen und Toren | rastete anders ein, als die Maus zeigte; `editor-einspielen` stand deshalb bei 26 von 27 | folgt genau der Maus |
| Räume als Drehort | ohne Bild; gewürfelte Gebiete immer dieselbe Karte | jeder Raum mit Bild; Zahl der Karte wählbar, im Assistenten und in „Genau“. Die Leiste nennt das Gebiet statt „Leere Bühne“ |
| Mimik eingebauter Darsteller | nur überlagerbar | abgelesen, als Zeile „Mimik“ sichtbar und änderbar (`werkstatt-g2.md`) |
| Clips und Fassungen | ein Clip traf alle Fassungen, ohne dass man es trennen konnte | „Nur Fassung N ändern“; der genauere Clip geht vor |
| Stand langer Schleifen | Abweichung am Fuß bis 134 mm | Wächter 9 → 5, Gefallener Wächter 89 → 30, Aschetyrann 96 → 28, Hirsch 134 → 67 mm |
| Übersetzen | nur Zeile für Zeile | „Ersetzen …“: ein Wort in vielen Zeilen, mit Vorschau, Häkchen je Zeile und einem einzigen Schritt zurück. Zeilen, die Platzhalter verlören, leer oder zu lang würden, sind ausgenommen und begründet. Filter „Fehlt noch“ |

**Beim Bedienen aufgefallen und behoben**

- „Englisch“ fand in der Sprachwahl nichts, weil dort nur „English“ stand.
- Strg+Z nach Tab oder in einer Auswahl landete beim Textfeld statt im Verlauf.
- Rückgängig, während der zurückgenommene Partikel-Eintrag gewählt war, warf einen Fehler im Seitenfeld des Films.
- Namen auf der Karte des Spiels waren in schmalen Fenstern 9 bis 10 Punkte klein.

**„Hand folgt“ für Vierbeiner** ist geprüft und bleibt aus (Grund in `werkstatt-g6.md`).

## Geprüft

- `npm run typecheck`, `npm run build`, Serverpaket: ohne Fehler.
- Tests: `editor`, `handover`, `laden`, `stages`, `game`, `net`, `hunts` 1109 in 84 Dateien; `pack` und `film` 495 in 33 Dateien; `pack.parts.alle` 195 in 8 Dateien. Neu: `pack.umzug`, `editor.texte-ersetzen`, dazu Ergänzungen in `pack.quests`, `film.drehort`, `pack.clips`, `editor.werkstatt-g2`, `editor.animation.werk`, `editor.bedienung`.
- `e2e/editor-e2.mjs` (neu, echte Maus): `raeume` 12, `mimik` 11, `fassung` 5, `texte` 5 Prüfungen, alle bestanden.
- `editor-einspielen` besteht alle Prüfungen. Ebenso `editor-trennung`, `editor-freischaltung` (19 von 19, von Fassung 82 aus), `editor-bedienung` in allen Teilen, `engine-h5 texte`, `animation` (`film`, `runde`), `abnahme-gestalten probe`, `werkstatt-g1 umfang`, `werkstatt-g2 kette`, `film-f1 leiste`.
- Bilder der neuen Bedienung vergrößert angesehen.

Veraltete Aussagen in `docs/debugging` sind an diese Ergebnisse angepasst.

## Offen oder ungeprüft

- Der Umzug ist in Tests mit echter Übergabe geprüft, nicht mit zwei Browsern an einem Spielserver.
- Lange Schleifen schließen sich nicht ganz; beim Hirsch bleiben bis zu 67 mm.
- „Ersetzen …“ ändert in Übersetzungen nur vorhandene Texte. Es übersetzt nichts.
- Der Film nennt beim Verschieben einer Figur weiter keine eigenen Achsen (`werkstatt-g3.md`).
- Alles ohne echte Grafikkarte und nur in Chromium. Die volle Testreihe läuft in der CI.
