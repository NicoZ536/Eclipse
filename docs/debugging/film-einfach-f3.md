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
| Assistent | `newFilm(ed)` liefert `{ id, plans }` oder null und öffnet den Film selbst. Ersetzt `newFilm` in `panel.ts` |
| Karten | `speakCard`, `soundCard`, `moodCard` nach `contract.ts` |
| Einsatz | `mountWhen(ed, host, { go })` |
| Kamera | `plans` nennt je Einstellung einen `ShotPlan` (`who` = Kennung der Rolle). Bis F2 rechnet, erzeugt `simple/shoot.ts` die Fahrten; danach lässt sich `shoot` dort ersetzen |
| Dauer | `grow(r, cutId, dur)` in `simple/lines.ts` ändert die Dauer so, dass Abblende, Halt und Ende mitgehen. `M.trimCut` allein lässt sie bei der letzten Einstellung stehen |

## Änderungen außerhalb der eigenen Dateien
- `src/pack/shape/cutscenes.ts`, nur ergänzt und geprüft: `CutDoc.bare` (leere Kulisse), `CaptionDoc.id` und `role`, `VoiceDoc.line`, dazu `readTime`, `saying`, `isUtter`.
- `src/pack/motion/troupe.ts`, `reels.ts`: leere Kulisse blendet die Darsteller des Schauplatzes aus, die Kater nie. Neu `speech.ts`: Der Mund bewegt sich zum Satz oder zur Aufnahme, über der eigenen Miene der Figur.
- `editor.ts`: `put` ist nicht mehr privat. `panel.ts`, `model.ts`, `game.ts` sind unverändert.

## Entscheidungen
- „Leer“ hat absichtlich nur eine Einstellung mit Ort, Figuren und Umgebung, ohne Text und Musik.
- Der Schauplatz „Himmel“ fehlt im Assistenten: Dort gibt es keinen Boden, alle schwebten. Als Einstellung bleibt er in „Genau“ wählbar.
- Die Kulisse steht im gewählten Augenblick still, Wind, Feuer und Wolken laufen weiter.
- Kuschel und Gizmo miauen, statt zu reden, brüllen nicht und springen nicht zwischen Einstellungen. Im „Hof bei Nacht“ sitzt Gizmo auf dem Tisch; er bleibt.
- Held und Begleiter haben keine Laute, denn wer sie sind, hängt von der Gruppe ab.
- Dinge, die nur als Figur gebaut sind, und Figuren, die ohne Stuhl säßen, stehen nicht im Assistenten.
- Vorschläge für Musik heißen wie im Spiel, ohne erdachte Stimmungsworte.

## Grenzen
- Gesichter ohne beweglichen Mund (Helme, viele Gegner) bleiben beim Sprechen, wie sie sind.
- `simple/places.ts` und `sizes.ts` enthalten gemessene Werte. Ändert sich eine Kulisse, zeigt `bogen` die Mängel; `boden` und `orte` liefern neue Werte und Bilder.
- `parts()` in `game.ts` bricht bei Schauplätzen mit Menschenmengen ab (`Box3.setFromObject` auf einem Netz ohne Knochen), schon vor diesem Paket. Die Karte „Text“ fängt das ab; Paket F2 sollte es dort beheben.

## Geprüft
- `npx vitest run tests/editor.film-einfach-f3.test.ts`: Rechnung hinter Vorlagen, Text, Zeiträumen und Orten.
- `node e2e/editor-film-f3.mjs bedienung [text,stimme,klang,stimmung,ablage]`: jede Bedienung mit echter Maus, samt Rückgängig, Speichern und Neuladen.
- Bei 1180 × 640 bisher nur die Karte „Stimmung“.
- Offen: `node e2e/editor-film-f3.mjs bogen` (jede Vorlage an jedem Ort) läuft noch, Funde stehen noch nicht hier.
