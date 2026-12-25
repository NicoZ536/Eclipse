# Missionen: sieben neue Aufträge für Valtheris (X4)

Das Kapitel hat jetzt 21 statt 14 freie Aufträge, den Wunsch und die Rückwege nicht mitgezählt. Entwurf und Prüfung auf Ähnlichkeit: `missionen-x4-entwurf.md`.

## Geliefert
Minuten = umgerechnete Spielzeit eines durchschnittlichen Spielers (`tests/human.ts`), nicht mit Menschen gemessen: Mittel aus acht Läufen, je zwei Startwerte mit allen vier Klassen und Grundausrüstung. In Klammern das Mittel ohne den Paladin, der überall am längsten braucht.

| Auftrag | Person, Art | Ort | Abläufe | Höhepunkt | Weg (m) | Minuten |
|---|---|---|---|---|---|---|
| `valtheris_theatre` Die letzte Vorstellung | Ysolde, Jagd | Im Stadttheater | falling, clues, levers | Der Vorhang fällt, und der Hofschauspieler verbeugt sich mitten im Kampf. | 192 | 7,4 (6,8) |
| `valtheris_printers` Buchstaben aus Blei | Ysolde, Geleit | Im Druckerviertel | runner, lure, winch | Nasse Druckbögen fallen von den Leinen und wickeln die Verlorenen ein. | 224 | 8,9 (8,4) |
| `valtheris_wine` Ein sehr alter Jahrgang | Corvin, Bergung | Am Königlichen Weinkeller | winch, runner, sleepers | Das Riesenfass platzt, und die Angreifer torkeln. | 201 | 9,4 (8,5) |
| `valtheris_gate` Vierzig Leute vor dem Tor | Reesa, Halten | Im Torzwinger | levers, sleepers, guard | Mit jeder Welle laufen mehr Leute durch das offene Tor. | 191 | 9,8 (9,3) |
| `valtheris_aqueduct` Risse im Aquädukt | Brannoc, Dunkle Stunde | Auf dem Aquädukt | ally, levers, lure | Mit jedem geschlossenen Riss spuckt ein weiterer Wasserspeier auf die Gegner. | 169 | 10,4 (9,4) |
| `valtheris_toys` Elf Kinder, ein Holzpferd | Talla, Spuren | In der Spielzeugmachergasse | sleepers, bridge, nest | Drei Riesenkreisel werfen die Verlorenen um. | 215 | 8,8 (8,2) |
| `valtheris_court` Der tote Richter | Maera, Siegel | Im Gerichtshof | falling, ally, duel | Der tote Anwalt ruft „Einspruch!“, und der Richter verliert den Faden. | 222 | 7,5 (7,0) |

Kartenbogen, Räume und laufende Kämpfe (oben links Vorhang, oben rechts Druckbögen):
![Kartenbogen](missionen-x4-bogen.jpg)
![Räume](missionen-x4-spiel.jpg)
![Kämpfe](missionen-x4-hoehepunkte.jpg)

Wo es steht: Texte in `data/chapters/valtheris.ts`, Grundrisse in `gen/sections/valtheris.ts`, Aussehen in `gen/regions/valtheris_looks_d.ts`, Höhepunkte in `data/quests/moments/valtheris.ts`, Szenen am Ziel in `quests/dress.ts`, der Hofschauspieler in `quests/named.ts`, der Name der Siegel in `data/quests/seals.ts`. `pace.ts`, bestehende Kennungen und gespeicherte Stände sind unberührt.

## Geprüft
- Regeln 1 bis 6 (`missions.shape`), Überschneidungen am Modell (`world.overlap.quests.*`, Grenze null), `core.exact`, `world.same`, `missions.saves`, `world.valtheris`.
- Bot, allein mit Begleiter: jeder Auftrag mit allen vier Klassen gewonnen, 56 von 56 Läufen. Dazu 98 Läufe mit weiteren Startwerten: 97 gewonnen, keiner hing fest, einer im Theater verloren.
- Zu zweit und zu viert je ein Lauf mit dem Bot: alle gewonnen, ohne Sturz. Danach hat sich nur der Gang vor der Fasshalle geändert.
- Im Browser: jeder Raum quer angesehen, Räume von Theater und Weinkeller auch hoch; alle sieben Aufträge laufend im Kampf, hoch und quer, keine Fehlermeldungen. Zeichenaufrufe 29 bis 79, höchstens 126 000 Dreiecke (gemessen in vier der sieben Aufträge, Stufe mittel).

## Unterwegs behoben
- Vor der Fasshalle pendelte der Laufbot endlos: Raummitte und Fass lagen links und rechts vom Gang, und genau dort wechselt die Auftragszeile vom Raum zum Ziel. Der Gang kommt jetzt weiter rechts an. **Für andere Gebiete:** Bei `sleepers` sollten Zugang, Raummitte und Ziel nicht so liegen, sonst fällt `world.chapter2` oder `world.chapter3` durch.
- **Reihenfolge im Vorrat:** Die neuen Aufträge stehen gemischt zwischen den alten, nicht als Block am Ende. Mit dem Block riss `meta.passage` seine Grenze: eine von zwölf Laufbahnen ging zehn statt höchstens acht Läufe leer aus. Das war Zufall und keine Verschlechterung. Je 48 Laufbahnen gemessen, gleiche Startwerte (neue Aufträge noch als Block): längste Pause im Mittel 4,0 mit und 4,1 ohne neue Aufträge, über acht 1 und 1 Mal, Läufe mit Freude 71 und 72 %. Die Prüfung ist unverändert. **Wer die Zahl der Aufträge je Etappe ändert, würfelt diese Laufbahnen neu und kann dieselbe Grenze treffen.**
- `stages.positions` verlangt, dass „Kellertür“ vor Etappe 7 nirgends steht. Der Torzwinger kommt jetzt ohne aus.
- `audio.coverage`: Der Einspruch benutzt einen Effekt, der einen Klang hat.

## Offen
- **Dauer:** `valtheris_aqueduct`, `valtheris_gate` und `valtheris_wine` liegen im Mittel über neun Minuten. Das gilt auch für die vorhandenen Aufträge dieser Arten (`valtheris_rifts` 13,2 und `valtheris_beacon` 9,7 in den Laufbahnen von V9). Bei der Dunklen Stunde darf man nach dem ersten Riss heim.
- **Zahl der Aufträge je Etappe:** steht weiter auf vier (`CHAPTER_QUESTS` in `pace.ts`). Ohne die geplante Erhöhung sieht man beim Durchspielen nur einen Teil der neuen Aufträge, und die Spielzeit wächst nicht.
- **Ähnlichkeit zwischen Gebieten:** gegen die parallel entstehenden Aufträge von X2, X3 und X5 noch nicht geprüft. Das zeigt `missions.shape` nach dem Zusammenführen.
- **Patchnotes:** nicht ergänzt, das gehört zur Veröffentlichung.
- **Welle aus dem Riesenfass:** im Ablauf belegt, auf den Bildern aber nicht getroffen; der Held stand gerade außerhalb des Gewölbes.
