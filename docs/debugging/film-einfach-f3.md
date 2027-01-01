# Filmbearbeitung „Einfach“, Paket F3: Anfang, Text, Klang, Stimmung

## Bedienung
- **Neuer Film** (`simple/start.ts`, `newFilm(ed)`): ein Fenster, drei Fragen nebeneinander. *Was passiert?* Gespräch, Auftritt eines Bosses, Ankunft, Reise, Abschied, leer oder Kopie eines Films. *Wo?* 26 Schauplätze und 7 leere Bühnen, jeder mit Bild. *Wer spielt mit?* bis zu vier Figuren mit Suche. Alles ist vorbelegt, „Film anlegen“ genügt. Der Film ist ein Schritt im Verlauf.
- **Text** (`speakCard`): je Satz Sprecher, Text und Stimme. Dauer und Lage ergeben sich aus der Textlänge (15 Zeichen je Sekunde) oder der Aufnahme. „Einstellung wird passend länger“ ist an; ausgeschaltet nennt ein Hinweis, wie viel fehlt. Stimme: nur Untertitel, kurzer Laut der Figur in zehn Stimmungen, Aufnahme aus dem Spiel oder eigene Datei.
- **Klang** (`soundCard`): Musik, Umgebung, Geräusche; Vorschläge zuerst, die ganze Suche dahinter. Lautstärke, „Ab … bis …“ mit „hier“, Anfang und Ende von Einstellung oder Film.
- **Stimmung** (`moodCard`): für diese Einstellung oder den ganzen Film. Tageszeit und Farbstimmung als Farbfeld, dunkler/heller, Wetter mit Stärke.
- **Wann läuft der Film?** (`mountWhen` in `simple/when.ts`, als Text `whenText`): ein Satz mit Auswahlfeldern.

## Einbinden (F1, F2)
| Was | Wie |
| --- | --- |
| Assistent | eingebaut: `newFilm` in `panel.ts` ruft `newFilm(ed)`; liefert `{ id, plans }` oder null |
| Karten | `speakCard`, `soundCard`, `moodCard` nach `contract.ts` |
| Einsatz | eingebaut: Knopf „Wann läuft er?“ neben dem Titel und im Menü „…“ (`askWhen`) |
| Kamera | `plans` nennt je Einstellung einen `ShotPlan` (`who` = Kennung der Rolle). Bis F2 rechnet, erzeugt `simple/shoot.ts` die Fahrten; danach lässt sich `shoot` dort ersetzen |
| Dauer | `grow(r, cutId, dur)` in `simple/lines.ts`: `setLength` aus F1, dazu dehnt sich die Kamerafahrt mit |

## Änderungen außerhalb der eigenen Dateien
- `src/pack/shape/cutscenes.ts`, nur ergänzt und geprüft: `CutDoc.bare` (leere Kulisse), `CaptionDoc.id` und `role`, `VoiceDoc.line`, dazu `readTime`, `saying`, `isUtter`.
- `src/pack/motion/troupe.ts`, `reels.ts`: leere Kulisse blendet die Darsteller des Schauplatzes aus, die Kater nie. Neu `speech.ts`: Der Mund bewegt sich zum Satz oder zur Aufnahme, über der eigenen Miene der Figur.
- `editor.ts`: `put` ist nicht mehr privat. `panel.ts`: Assistent und Menüpunkt. `view.ts`: Knopf „Wann läuft er?“. `game.ts`: Farben der Stimmungen und geliehene Stimmen kommen aus dem Spielteil. `model.ts` ist unverändert.
- `e2e/editor-film-f1.mjs`: legt seinen Film über den Assistenten an (Vorlage „Leer“), die Prüfungen sind dieselben.

## Entscheidungen
- Wege haben wenige Schlüssel: einen je Aufbruch, Halt und Wendung. Nur auf unebenem Boden liegen sie dichter, damit niemand schwebt.
- „Leer“ hat absichtlich nur eine Einstellung mit Ort, Figuren und Umgebung, ohne Text und Musik.
- Der Schauplatz „Himmel“ fehlt im Assistenten: Dort gibt es keinen Boden, alle schwebten. Als Einstellung bleibt er in „Genau“ wählbar.
- Die Kulisse steht im gewählten Augenblick still, Wind, Feuer und Wolken laufen weiter.
- Kuschel und Gizmo miauen, statt zu reden, brüllen nicht und springen nicht zwischen Einstellungen. Im „Hof bei Nacht“ sitzt Gizmo auf dem Tisch; er bleibt.
- Held und Begleiter haben keine Laute, denn wer sie sind, hängt von der Gruppe ab.
- Dinge, die nur als Figur gebaut sind, und Figuren, die ohne Stuhl säßen, stehen nicht im Assistenten.
- Vorschläge für Musik heißen wie im Spiel, ohne erdachte Stimmungsworte.

## Eigene Gebiete als Ort

Die Ortswahl zeigt jeden Raum eigener Gebiete mit Bild; die Bilder entstehen im Leerlauf. Gewürfelte Gebiete haben daneben das Feld „Karte“: Jede Zahl ergibt eine andere Karte, dieselbe immer dieselbe. In „Genau“ steht es an der Einstellung als „Karte des Gebiets“.

## Grenzen
- Gesichter ohne beweglichen Mund (Helme, viele Gegner) bleiben beim Sprechen, wie sie sind.
- `simple/places.ts` und `sizes.ts` enthalten gemessene Werte. Ändert sich eine Kulisse, zeigt `bogen` die Mängel; `boden` und `orte` liefern neue Werte und Bilder.
- Auf der Lichtung streift, wer von links hereinkommt, kurz einen Farn.

## Geprüft
- **Rechnung:** `npx vitest run tests/editor.film-einfach-f3.test.ts` (17 Tests): jede Vorlage an jedem Ort, null bis vier Figuren, Schutz der Kater, Lage der Sätze, Zeiträume. Alle Editor- und Filmtests (`editor.*`, `pack.*`) sind grün, Typprüfung und Bau ebenso.
- **Bedienung mit echter Maus im gemeinsamen Rahmen:** `node e2e/editor-film-f3.mjs bedienung [text,stimme,klang,stimmung,ablage]`, samt Rückgängig, Speichern und Neuladen, bei 1440 × 820 und 1180 × 640.
- **Bildbogen:** `node e2e/editor-film-f3.mjs bogen` hat die fünf erzählenden Vorlagen an allen 33 Orten aufgenommen, 891 Bilder, alle in Bögen durchgesehen, auffällige vergrößert. „Leer“ wurde je Ort einzeln geprüft. Behoben: Boss vor seinem Auftritt im Bild, Kamera in Baum, Zelt oder Wand, Figuren in Amboss, Knochen und Wurzel. Der Lauf prüft je Bild selbst, wer schwebt, steckt, verdeckt ist oder fehlt. Die vier nachgestellten Orte liefen danach einzeln.
- **Nachbarn:** `editor-film-f1.mjs` und `editor-animation.mjs film einsatz`.
- **Nicht geprüft:** Klang wurde an der laufenden Vorschau gemessen, nicht mit Ohren gehört. Der Bildbogen nutzt je Vorlage die Vorgabefiguren; andere Zusammenstellungen deckt nur die Rechnung ab. Die Mundbewegung ist gerechnet und getestet, aber nicht als Film angesehen.
