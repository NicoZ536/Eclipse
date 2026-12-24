# Etappe 4: Die Wüste und der Leuchtturm, Prüfung

Zweig `claude/eclipse-l-pruefung`, Grundlage `claude/eclipse-j-inhalte` (gespielt auf `f9899fcf`, danach `9805c1a4` eingemischt). Gespielt mit Kapiteln und `VITE_ETAPPEN=4`, Held Level 22 bis 23 mit erspielter Ausrüstung: fünf Kapitel, Winterburg und alle elf Kettenglieder geschafft. Die Etappe bleibt ausgeschaltet.

## Ergebnis
| Punkt | Ergebnis |
|---|---|
| Gespielt | quer (852 × 393) und hochkant (393 × 660) mit echten Berührungen von Jorids Gespräch bis zum Sieg über Nesrin, 10:19 und 10:58 Minuten. Am PC (1280 × 720) mit Maus und Tasten bis in Nesrins zweite Phase, dann lief die Zeitgrenze meines Prüfers ab; den Sieg am PC habe ich nicht gesehen. Kein Sturz, kein Fehler in der Konsole |
| Zu zweit | über den echten Spieldienst: Astra bricht allein ein Siegel und dreht eine Kurbel, Boreas kommt mitten im Lauf dazu, verliert die Verbindung und kehrt zurück. Danach Kasimir und Nesrin zusammen, beide haben das zwölfte Glied (`e2e/jagd-zuzweit.mjs --wueste`) |
| Simulation | 12 ganze Läufe, acht allein mit allen vier Klassen und vier zu zweit: alle gewonnen, kein Sturz, 3 bis 6 Minuten |
| Wohin und warum | klar, nachdem der Weg zu Jorid behoben ist (1) |
| Vorwarnung | Reesa, Ysolde und der Begleiter erklären Strahl, Schatten und Kurbel vor dem ersten Kampf. Nach etwa 2 s im Licht warnt eine Meldung, erst nach etwa 3,5 s kostet es Leben |

Von den elf Ereignissen habe ich die Spiegelreihe im Browser gespielt und angesehen. Die übrigen zehn habe ich gelesen; ihre Lösungswege prüfen die vorhandenen Tests mit einem bis vier Spielern.

## Behoben
1. **Zur Wüste fehlte der Weg.** Sie öffnet sich erst nach dem elften Glied und einem Gespräch mit Jorid. Das Ziel in der Zuflucht nannte Jorid nicht, man musste sie zufällig ansprechen. Jetzt: „Sprecht mit Jorid, sie weiß etwas Neues“.
2. **Das Spiegelrätsel war kaum zu lösen, ohne zu raten.** Welcher der drei gleichen Spiegel der erste ist, stand nirgends, und wohin einer zeigt, sah man nur, solange die Kurbel das Licht hielt (9 s, danach 20 s Pause). Jetzt heißen sie „Ersten“, „Zweiten“ und „Dritten Spiegel drehen“. Nach jedem Dreh zeigt der Spiegel kurz seine Bahn, auch ohne Turmlicht. Steht er richtig, reicht sie bis zum nächsten, und der leuchtet auf.
3. **Wie man Nesrin blendet, stand nur in einem freiwilligen Gespräch bei Ysolde.** Jetzt sagt es eine Meldung im Kampf, sobald ihr erster großer Strahl vorbei ist: „Dreht zwei Spiegel am Rand zu Nesrin! Trifft sie der große Strahl, sieht sie nichts mehr.“ Ebenso bei Kasimir die Kurbel. Wer schon gewonnen hat, bekommt den Rat nicht mehr.
4. **„Du verbrennst im Licht!“ kam mehrmals kurz hintereinander.** Jetzt höchstens alle 25 s; die Hitze steht weiter unter der Lebensleiste.
5. **Kurbeln fehlten auf der großen Karte.** Jetzt eingetragen, samt Legende.

Zu jedem Punkt gibt es einen Test. Unabhängig davon: Ein Test der Nebelmeer-Figuren (`tests/figures.seabosses.test.ts`) bestand auf der CI mal und mal nicht, weil jede Figur ihren Atem zufällig beginnt. Er atmet jetzt immer gleich, die Grenzen sind unverändert.

## Beobachtet, nicht geändert
- **Nutzen der Spiegel:** Meine Spieler haben Nesrin auch ohne Spiegel besiegt, in 27 bis 80 s. Die Regel lohnt sich (6 s verwundbar, doppelter Schaden), ist aber nicht nötig. Für die erste Begegnung halte ich das für richtig.
- **Warnung und Schaden liegen eng beieinander:** 1,4 s zwischen „Dir wird heiß“ und dem ersten Schaden. Der Strahl ist mit seiner hellen Kante gut zu sehen, bevor er ankommt.
- **Wiederholung:** Der Strahl prägt jeden Raum, aber anders: Kurbel im Kampf, Schatten auf dem Weg, elf eigene Ereignisse. In drei Läufen hat mich nichts gelangweilt; wie es nach zehn Läufen wirkt, habe ich nicht geprüft.

## Vorschlag für die Patchnotes
- Neues Gebiet: die Wüste am Leuchtturm. Dort ist es dunkel, nur ein Turm gibt Licht.
- Der Strahl des Turms verbrennt euch, blendet aber die Verlorenen. Dreht ihn mit Kurbeln!
- Zwei neue Bosse und sieben neue Gegner, die alle auf das Licht reagieren.
- Elf neue Ereignisse, darunter ein Rätsel mit drei Spiegeln.
- Neu: ein Handspiegel, mit dem ihr selbst Gegner blendet.
