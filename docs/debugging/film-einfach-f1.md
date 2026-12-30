# Filmbearbeitung „Einfach“: Rahmen und Bilderleiste (F1)

Vorgabe: [`pakete/F-FILM-EINFACH.md`](pakete/F-FILM-EINFACH.md). Die ausführliche Ansicht beschreibt [`animation.md`](animation.md).

## Bedienung
- **Öffnen:** Fenster „Film“ oder Startseite, „Szene filmen“. Ohne offenen Film stehen dort „Neuer Film“ und alle Filme mit Bild und Suche.
- **Einfach | Genau:** Umschalter in der Leiste. „Einfach“ ist die Vorgabe, die Wahl wird gemerkt. Beide zeigen denselben Film an derselben Stelle.
- **Großes Bild:** Solange ein Film offen ist, weichen Hierarchie, Inspektor, Werkzeugleiste und Kopf des Spielbilds. „Fertig“, „Spielen“ und ein Neuladen bringen die vorherige Anordnung genau zurück. Selbst gezogene Größen merkt sich jede Ansicht für sich.
- **Bilderleiste:** Klick springt hin, Ziehen stellt um, Ziehen am rechten Rand ändert die Dauer (Umschalt feiner, Esc bricht ab). „Teilen“, „Verdoppeln“ und „Löschen“ gelten der Karte mit goldenem Rahmen, Rechtsklick zeigt alles an einer Stelle. „+ Einstellung“ dreht am selben Ort weiter oder holt einen anderen Ort.
- **Übergang:** Knopf zwischen zwei Karten: Schnitt, Überblenden, Schwarz.
- **Tasten:** Leertaste spielt, Pfeile wechseln die Karte, Alt und Pfeil stellt um, Entf löscht, Strg+Z nimmt zurück.
- **Im Spiel ansehen:** zeigt den Film im echten Ablauf; „Zurück zum Film“ oder das Ende führt an dieselbe Stelle zurück.
- **Fehler und Hinweise** stehen über dem Bild, in beiden Ansichten.

## Für F2 und F3
- **Karten:** `simple/cards.ts` findet `camera.ts`, `cast.ts`, `speak.ts`, `sound.ts` und `mood.ts` von selbst, sobald sie `cameraCard`, `castCard`, `speakCard`, `soundCard` und `moodCard` ausführen. Es ist nichts einzutragen. Fehlt eine Datei, fehlt ihre Karte; ohne jede Karte gehört der Platz dem Bild.
- **`mount`** läuft beim Öffnen eines Films, `draw` nach jeder Änderung, nach einer Auswahl im Bild und beim Wechsel der Einstellung, `dispose` beim Schließen. Eine kaputte Karte lässt die übrigen stehen.
- **„Neuer Film“** ruft an allen Stellen `newFilm` in `panel.ts` auf. Dort setzt F3 den Assistenten ein.
- **Rechnen mit Einstellungen:** `keep` in `simple/frame.ts` hält Blenden, Halt und Übergabe an ihrem Platz, wenn sich Einstellungen verschieben.
- **Prüfkarten** legt der Browserlauf unter `window.__filmkarten` ab; das gilt nur beim Entwickeln.

- **„Figur bewegen“ (G2):** `pose/index.ts` führt `poseSeat` aus, beschrieben in `simple/contract.ts`. In „Einfach“ erscheint dann bei gewählter Figur „<Name> bewegen“ und gibt ihr den unteren Bereich mit mehr Höhe. In „Genau“ stehen ihre Spuren (`lanes`) in der Gruppe der Figur. Ohne die Datei gibt es keinen Knopf.
- **Kameraleiste (G3):** Unten rechts im Bild bleibt frei; Hinweise und Fehler stehen oben in der Mitte.

## Entscheidungen
- **Vorschaubilder** entstehen auf der echten Bühne des offenen Films. Während sie im Leerlauf durchgespielt wird, steht das letzte Bild davor; der Abspielkopf bewegt sich nicht, und jede Bedienung geht sofort vor. Neu gemacht wird nur, was anders aussieht: Text, Klang, Übergang oder ein neuer Platz zählen nicht dazu.
- **Filme des Spiels** bringen je ein Bild mit (`simple/bilder`, 21 Bilder, zusammen unter 300 KB, nur im Editor). Nach Änderungen an einem Film: `node e2e/editor-film-bilder.mjs [film]`. Eigene und veränderte Filme zeigen ihr zuletzt gesehenes Bild.
- **Blenden** gehören in „Einfach“ zu ihrem Platz: Ein- und Ausblende bleiben an den Enden des Films, ein Übergang geht mit der späteren Einstellung. Vor der ersten gibt es keinen.
- **Kürzen** hält Sätze und Geräusche in ihrer Einstellung, statt sie in die nächste rutschen zu lassen.
- **Schwebt das Filmfenster**, hat der Benutzer es so gestellt: Dann bleibt die Anordnung, wie sie ist, und die Karten stehen im Fenster selbst.
- **Wechsel zu „Einfach“** stellt Tempo, Schleife, Abspielbereich, freie Kamera und Hochformat zurück, denn dort gibt es dafür keinen Schalter.
- **„Genau“:** Knöpfe tragen Wörter, Ton, Balken und Formate stehen unter „Ansicht“, die Filmliste unter „Filme“. Haltepunkt, Übergabe, Balken und Ausblenden stehen zugeklappt unter „Übergang ins Spiel“. Nichts fiel weg.

## Änderungen außerhalb der eigenen Dateien
- `game.ts`: `stills` und `shooting` für die Vorschaubilder. Behoben: „Land im Morgen“ brach ab, sobald die Teile des Schauplatzes aufgelistet wurden.
- `model.ts`: Figuren hatten in „Genau“ keinen Pfeil zum Aufklappen, ihre Schlüssel waren nur über Umwege zu sehen. Behoben.
- `editor.ts`: eine Zeile, `addCut` hält Übergänge an ihrem Platz. `index.ts`: Fenster für die Karten.
- `core/module.ts`: `Ctx.arrange` für eine Anordnung auf Zeit, umgesetzt in `shell/layouts.ts`.
- `shell/ways.ts`: Die Anleitung „Szene filmen“ führt durch „Einfach“.

## Grenzen
- Ohne F2 und F3 fehlen die fünf Karten. Text, Klang und Kamera lassen sich bis dahin in „Genau“ ändern, und Schritt 5 der Anleitung beschreibt eine noch leere Stelle.
- Ein eigener Film, der auf diesem Rechner noch nie offen war, zeigt in der Startansicht ein Zeichen statt eines Bildes.
- Solange Vorschaubilder entstehen, zeigt das Bild ein Standbild. Bei langen Filmen dauert das ohne Grafikkarte bis zu einer halben Minute.

## Geprüft
- Rechnung: `tests/editor.film-einfach.test.ts` (Übergänge, Umstellen, Dauer, Verdoppeln, welche Bilder neu entstehen, Anordnung auf Zeit); dazu alle `tests/editor.*` und `tests/pack.cutscenes.test.ts`, Typprüfung und Bau.
- Browser mit echter Maus: `npm run dev`, dann `node e2e/editor-film-f1.mjs [start|leiste|karten|bewegen|spiel|genau]`. Die Karten und „Figur bewegen“ sind darin kleine Prüfstücke, die echten folgen mit F2, F3 und G2.
- Vorhandene Läufe: `editor-animation`, `editor-abnahme-gestalten`, `editor-bedienung` und `editor-wege film`. Angepasst ist nur, was sich bewusst geändert hat: Sie öffnen „Genau“, Hochformat steht unter „Ansicht“, die Filmliste unter „Filme“, und „Szene filmen“ führt durch „Einfach“.
- Bilder bei 1180 × 640 und 1440 × 820 angesehen, Mängel behoben.
- Gemessen wurde nur ohne Grafikkarte; wie schnell Vorschaubilder auf einem gewöhnlichen Rechner entstehen, ist offen.
