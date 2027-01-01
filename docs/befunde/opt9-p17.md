# Optimierung, Runde 9, P17: Zuflucht, Hall, Boss und Heimkehr, lange Läufe

@OFFEN@

Zweig `claude/leistung-p17`, Ausgangsstand für alle Vergleiche: `e4ac563c` (Fassung 95). Gemessen in WebKitGTK 2.52 und Chromium auf einem Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.** Alle Zahlen sind Rechenzeit dieses Rechners, keine Bildraten eines Telefons.

## 1. Kurzfassung
1. **Die bisherigen Messungen kannten nur die leere Zuflucht.** Nach der Geschichte wohnen dort 18 Leute zum Ansprechen und 14 im Hintergrund. Ein Bild kostete dauerhaft doppelt so viel wie am Anfang, und beim Betreten stand das Spiel einmal 140 bis 400 ms still. Jetzt: längstes Bild 30 bis 45 ms, bei gleich langem Laden.
2. **Zuflucht mit 16 Personen:** 8,5 → 6,3 ms je Bild, zu viert 7,3 → 5,6 ms.
3. **Heimkehr nach dem ersten Boss:** längstes sichtbares Bild @HEIM@
4. **Hall:** Das Einsetzen kostet in WebKit 7 bis 21 ms je Raum, zwei- bis dreimal je Ort, also mehr als angenommen. Es liegt jetzt vollständig hinter dem Ladebild. Der Klang ist unverändert.
5. **Nicht besser geworden:** die ersten Sekunden der leeren Zuflucht (neuer Spielstand), der Ruck von 30 bis 40 ms beim Tod des Bosses und der Auftritt des Bosses.

## 2. Ursachen
**Zugezogene.** Gerettete, Tarik, Swantje und Onno, dazu Ecken, Jagdbrett und Hafen stellt die Simulation erst mit ihrem ersten Schritt hin. Figuren und Gegenstände entstanden deshalb alle im ersten Bild. Dasselbe galt für die Leute im Hintergrund, sobald ihre Dateien noch unterwegs waren.

**Hinter einem Film fiel die Generalprobe aus.** Nach dem ersten Boss baut sich die Zuflucht hinter dem Kapitelfilm auf. Dort übersprang das Spiel die Probe des ersten Bildes. Außerdem galt beim ersten Bild noch die nahe Kamera des Films, also trugen Held und Begleiter ihr feinstes Netz.

**Vorbau für alle Gebiete.** Mit allen elf Gebieten rechnete er rund 40 s lang in jedes Bild hinein, zusammen 4,1 s Rechenzeit, auch für Gebiete, in die an diesem Abend niemand geht.

**Blick voraus.** Die Frage „Welcher Auftrag käme in jedem Gebiet?“ las je Gebiet die Stände aller Kapitel, bei elf Gebieten über hundertmal in einem Bild.

**Nahmodelle.** Geht man auf jemanden zu, entsteht sein feines Modell in Schritten. Lag die Datei inzwischen wieder gepackt, entpackte der nächste Schritt sie am Stück (bis 60 ms).

## 3. Änderungen
| | Änderung | Wo |
|---|---|---|
| 1 | Zugezogene entstehen in Schritten hinter dem Ladebild | `render/stage.ts` (`settlers`) |
| 2 | Eine Probewelt sagt vorher, was der erste Schritt hinstellt; es wird vorab gebaut. Die echte Welt bleibt unberührt | `LocalSession.foresee`, `GameSession.soon`, `environment/interactables.ts` |
| 3 | Leute im Hintergrund entstehen in Schritten und immer in der dafür vorgesehenen Feinheit (siehe Abschnitt 5) | `environment/folk.ts`, `figures/index.ts` |
| 4 | Generalprobe auch hinter einem Film, mit der Kamera der Welt statt der des Films | `Renderer.dressing` |
| 5 | Vorbau: 1 statt 2 ms je Bild, auf Mittel und Niedrig ungefragt nur die zwei wahrscheinlichsten Gebiete. Die übrigen hinter einem bildfüllenden Fenster (6 ms, dort zeichnet niemand) oder auf Wahl am Portal | `render/stage.ts`, `App.likely` |
| 6 | Kapitelstände je Blick voraus nur einmal lesen | `meta/chapters.ts` (`atOnce`) |
| 7 | Nahmodelle vor dem Bau in Schritten entpacken | `figures/index.ts` (`closeShape`) |
| 8 | Hall rechnet und sitzt hinter dem Ladebild | `audio/reverb.ts` (`ahead`) |
| 9 | Standbild des Helden und Film „Die Kater“: ruhende Netze nebenher statt am Stück entpacken | `render/still.ts`, `film/sets/h_kater.ts` |

`src/sim` ist unverändert. `src/contracts` hat nur zwei freiwillige Ergänzungen (`GameSession.soon`, `AudioApi.surround`).
