# Umbrüche an der Wortfuge (Paket U1)

Lange Wörter brechen in der Oberfläche nur noch an der Fuge, in Chromium und WebKit gleich, mit und ohne Trennwörterbuch. **Auf echten Geräten und in Firefox ist nichts geprüft.**

## Lösung

`fold` in `src/ui/core/fold.ts` setzt weiche Trennstriche (U+00AD): „Händler|kaftan“, „Nacht|wächter|laterne“.

- **Regel mit Wortteilen statt Liste aller Namen.** Erwürfelte Namen sind so mit abgedeckt. Gelesen wird von links, darum trennt „Schattenklingen“ vor „klingen“ und nicht vor „lingen“.
- **Vorsilben** („Ver|fluchter“, „Heraus|forderung“) trennen nur bei Wörtern ab elf Buchstaben. Dort ist der Umbruch eine Sprechsilbe, keine Fuge im engen Sinn. Dasselbe gilt für wenige Wörter ohne Fuge, etwa „Regene|ration“.
- **Die drei Sonderwege sind weg:** `folded` (Schmiede) und `FOLD` (Werte) sind ersetzt, `classWord` ruft `fold`.
- **`hyphens: auto` gibt es in `src/ui` nicht mehr.** Es gilt der Ausgangswert `manual`. Ein Test wacht darüber.
- Spielernamen gehen nicht durch `fold`; sehr lange brechen weiter, wo der Platz endet.

Eingebaut in Missionskarte, Händler, Archiv, Ziele, Heiligtum, Schmiede, Gepäck samt Vergleich, Werte, Fähigkeiten, Talente, Türen, Altar, Pause, Segenswahl, Fundstücke und Klassenwahl.

## Behoben

| Fund | Behebung |
|---|---|
| Umbrüche mitten im Wort, 82 verschiedene allein am Telefon quer in Chromium („Sturmmö\|we“, „Wärmedie\|b“, „Söldnerh\|elm“). Darin stecken auch richtige Fugen, die nur das Wörterbuch traf | `fold` |
| Vergleich „angelegt / ausgewählt“, Schrift 1,3: Neben dem Bild war kein Platz für ein Wortstück | Der Name rückt dann unter das Bild |
| Fähigkeitsblatt, Schrift 1,3: Der Titel war zu schmal | Kleineres Zeichen, Schrift nach Breite, nie unter 12 px |
| Hafen, Schrift 1,3: „Bootsbauerin“ ragte aus der Spalte | Der Beruf rückt in die nächste Zeile |
| Schmiede und Prägungen: „Schaden“ und „Angriff“ ragten hinaus | dürfen umbrechen |
| Reiter „Ziele“ bei 667 Punkten Breite nur 42 Punkte breit (älterer Fehler) | Reiter am Telefon mindestens 44 |

## Geprüft

| Was | Womit | Ergebnis |
|---|---|---|
| Alle Namen in `src/data`, den Registern und der Erzeugung (alle Beugungen, alle 256 epischen Namen) | `tests/ui.fold.test.ts` | kein Stück über elf Buchstaben |
| Trennstriche nur in der Anzeige | derselbe Test: nicht in Daten, Spielstand, Netz, Simulation, App, `aria-*`, `data-*`, Feldwerten | keine |
| Alle 90 Menüansichten in leiste, quer, flach, Schrift 1 und 1,3, Chromium | `e2e/umbruch.mjs` | 540 Bilder, 0 Funde |
| WebKit ohne `hyphen-de`: alle Ansichten quer; 24 Ansichten in leiste und flach | `KERN=webkit` | 0 echte Funde, siehe unten |
| WebKit mit `hyphen-de`: 24 Ansichten in leiste, quer, flach | `KERN=webkit` | 0 Funde |
| Jeder Name in jeder Art schmaler Kachel | Teil desselben Laufs | 0 Funde |
| Kampfanzeige, Gespräche, Segenswahl, Abrechnung, Karte, Aufträge: 43 Szenen in zwei Größen und Schriften, Chromium | `SZENEN=1` | 172 Bilder, 0 Funde |
| Gegenprobe: alter Stand in WebKit mit `hyphen-de` | derselbe Lauf | schlägt an |
| Bilder vergrößert angesehen | Auswahl aus allen Bereichen, beide Kerne | keine falsche Trennung |
| Typprüfung und Bau | `npm run build` | ohne Fehler |
| Volle Testreihe | `npx vitest run` | 14.385 bestanden, 8 übersprungen, 1 gescheitert |
| Danach alle Tests, die Oberfläche oder Stile berühren, und die Titelgröße | `vitest run` auf dem Endstand | 1.523 bestanden, 3 übersprungen |

- Der eine gescheiterte Test verlangt `overflow-wrap:anywhere` im Bestiarium. Ich habe den Stil wiederhergestellt, den Test nicht geändert. Die volle Reihe (58 Minuten) lief danach nicht noch einmal. Nachgemessen mit allen 105 Gegnernamen in leiste, quer, flach und am Tablet, Schrift 1 und 1,3, beide Kerne: Der Titel liegt nie auf der Höhe von „Schließen“.
- Im Lauf ohne Wörterbuch meldete die Probe 21 Namen im Archiv. Sie hatte die Kachel „?“ unbekannter Gegner mit viel größerer Schrift genommen, in der nie ein Name steht. Seit sie diese auslässt, meldet sie nichts; nachgeprüft ist das mit installiertem `hyphen-de`.
- Nach den vollen Bildläufen kamen zwei kleine Änderungen: Mindestbreite im Vergleich und „gefallen“ ohne Trennung. Dafür liefen sieben betroffene Ansichten in beiden Kernen erneut, ohne Fund.

## Nicht geprüft

- Echte Geräte, Firefox, Safari selbst (WebKit lief unter Linux).
- Die übrigen Szenen aus `shots.mjs` und alle Szenen in WebKit.
- Wie Vorleseprogramme mit weichen Trennstrichen in sichtbarem Text umgehen. Wo es ein `aria-label` gibt, ist es frei davon.

## Hinweise

- Ein neues langes Wort meldet der Test; sein hinterer Teil gehört dann in die Liste in `fold.ts`.
- `panels.mjs` kennt jetzt `TEIL=2/4` und `UMBRUCH=1`. Manche Ansichten (`portal-alt`, `smithy-zerlegen`) hängen davon ab, was vorher lief, und scheitern in selbst gewählten Auswahlen.
