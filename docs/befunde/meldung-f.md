# Meldung F an Lead: Leistung, Etappe 2 (22.12., 16:50 UTC)

Stand: Zweig `claude/eclipse-f-environment`, dein 79c98a8 ist eingemergt. Typprüfung und Bau sauber. Tests: 2533 grün, 4 übersprungen; `tests/meta.save.test.ts` scheiterte einmal im Gesamtlauf und war allein grün (37 von 37).
Die Umsetzer von Figurenbau, CPU, Shadern und Stockersuche wurden vor ihrem Bericht angehalten (Wochenlimit). Eine unabhängige Gegenprüfung gab es nur für die Kontokorrektur. Das Übrige habe ich nach dem Zusammenführen selbst nachgemessen, wie unten angegeben.

## Vollbremsungen
`src/render/dev/stocker.mjs` führt je Region alles vor, was die Registries kennen, und meldet jedes neue Programm, Netz, jede Textur und jedes langsame Bild mit Auslöser. Lauf am Endstand: **nur woods**, medium und high, je zwei Läufe mit rund 43 500 Bildern.

| | Ergebnis |
|---|---|
| Neue Shaderprogramme nach dem Laden | 0 auf beiden Stufen |
| Längstes Bild auf dem Weg durch die Räume, Rechenzeit in JS | 14 ms (medium), 13 ms (high); Mitte 1,4 bis 1,6 ms |
| Kartenwechsel durch alle Regionen und zurück (medium) | höchstens 1 bis 2 neue Programme je Karte, beim Laden; Rückkehr 0 |

- Es entstehen im Spiel weiterhin Netze auf der Grafikkarte (medium 20 Arten, high 14), vor allem Einzelnetze und Konturen beim ersten Öffnen eines Sichtfensters (je rund 3 MB über den ganzen Lauf verteilt). Das Kriterium „keine neuen Geometrien“ ist also **nicht** erfüllt.
- Bilder von 20 bis 97 ms kamen nur bei Dingen vor, die das Skript ohne Vorbau hinstellt: Begleiter anderer Wahl, Hebel und Schreine, die auf dieser Karte fehlen, alle Segen auf einmal.
- Figurenbau: Summe über die gemessenen Modelle kalt 2540 → 1149 ms, warm 1087 → 586 ms; Netze bitgleich (1537 Prüfsummen). Gruppennetze ab drei Helden entstehen in Schritten von 3 ms je Bild statt am Stück.

## Last je Bild
- Knochen aller Figuren liegen in einer Textur: 26 → 4 Textur-Uploads je Bild; Suche nach dem Tiefenprogramm 1,5 → 0,02 je Bild (vier Helden, 18 Gegner, woods, medium).
- `discard` bei Figuren und bewegten hohen Dingen nur noch beim Auflösen, Verblassen oder offenen Sichtfenster.
- Eigenzeit samt Simulation 11,8 → 10,8 ms je Bild, unter wechselnder Rechnerlast gemessen, also nur ein Anhalt. Ob der Speichermüll gesunken ist, habe ich am Endstand nicht nachgemessen.

## Bild
Vor dem Zusammenführen: CPU-Teil in allen 28 Szenen höchstens 1 von 255 Abweichung, Figurenbau in vier Kampfszenen 0. Endstand gegen 84b9c91 in woods, hub, sanctum: ruhige Szenen 0 bis 0,06 im Mittel (hub: Atemphase einer Figur), Kämpfe bis 2,3. In den angesehenen Bildern (hub-ruhe, woods-kampf, vor dem letzten Einmergen) waren es nur andere Zufallsteilchen und Posen. valtheris, ashlands, citadel und high sind am Endstand nicht verglichen.

## Dein und mein Stand zusammengeführt
Behalten: dein `core/warm.ts` (warmDraw, ProgramKeeper), Modellbau beim Laden, Muster für Tore und Objekte. Entfernt: mein ProgramAnchor. Objektmuster bekommen jetzt die Kennung der Welt, weil sie die Spielart bestimmt. `warm.ts` (Warmup) läuft zusätzlich im ersten Bild und ist vermutlich weitgehend doppelt.

## Zurückgestellt
Boden- und Weltshader (Commit 826b990, Dateien world, engraving, ground, liquids): im Softwarerenderer nur 2 bis 4 % beim Boden, einzelne Bildpunkte weichen bis 82 ab, nicht gegengeprüft. Übernommen sind Zonenboden (rund −30 %) und Schlussdurchgang (rund −11 %).

## Ganze App, Hochformat 393x801, medium, 4-fach gedrosselt (`e2e/ruckler.mjs`, ein Lauf)
In Klammern die Zeit geteilt durch 4. Im Bosskampf 20 Aufgaben über 50 ms, die längste 167 ms (42).
- **Laden der Expedition: 13,6 s (3,4 s) am Stück**, Lager 8,2 s (2,1 s). Der Modellbau liegt jetzt darin. Wirkt ohne Ladebild wie ein Hänger.
- Oberfläche (G): `measureSpace` (space.ts), `settle` (moments.ts), `trim` (feed.ts) und `slow` (minimap.ts) erzwingen Layout über getBoundingClientRect; Ergebnisfenster 126 ms (32), dabei `hints.dispose` und `controls.measure`.
- Ton (H): Ersatzklang `renderRecipe` und `buffer` (player.ts) rechnen beim ersten Abspielen, 25 ms (6) in einer Aufgabe.
- Das Testkind blieb auf dem Weg durch die Expedition hängen (woods, Startwert 234306951, von 24,158 nach 57,142; hub von 52,54 nach 57,30). Ob Karte oder Testweg schuld ist, ist offen. Die drei Expeditionsabschnitte sagen deshalb nichts aus.
- Stufenwechsel des Reglers im laufenden Spiel kostet hier 0,7 bis 1,8 s am Stück. `relieve` in quality.ts kann ihn bei großer Überlast noch mitten im Spiel auslösen.

## Konto
Kein Verlust mehr beim Abmelden nach unklarem Löschen, Löschvermerk verfällt; gegengeprüft, danach mit deiner Datenbank-Kennung zusammengeführt. Vier seltene Randfälle (niedrig) bleiben, der wichtigste: ein zweiter Löschversuch, während eine alte Speicherantwort noch aussteht. `docs/SERVER.md` 2.4 beschreibt das neue Abmelden noch nicht. Für G: Bei `expired` fehlt der Knopf „Ohne Konto weiterspielen“ (`account.playAsGuest?.()`).

## Nicht geprüft
Echtes iPhone und Safari, Stockersuche in den fünf anderen Regionen am Endstand, ganze App auf high und im Querformat.
