# Etappe 7 und 8 aus Spielersicht (Session S)
Gespielt wie jemand, der alles davor geschafft hat: fünf Kapitel, Frostkrone, Türen, Jagd, Leuchtturm, Kette und Nebelmeer, mit allen älteren Gesprächen gelesen. Stand: `claude/eclipse-j-inhalte` (`f9899fcf`) mit meinem Zweig gemischt, `VITE_ETAPPEN=7` und `8`. Alle Etappen bleiben im Spiel ausgeschaltet.

![Neue Hinweise und der Schluss](anfaenger-etappe78.jpg)

## Wie weit
| Was | Wie | Ergebnis |
|---|---|---|
| Unterstadt: Hof, Portal, Lauf, Heimkehr, alle Gespräche, drei Besuche | hochkant, quer (Berührungen), PC (Maus und Tasten) | alle drei geschafft; hochkant mit dem Seelenrufer erst beim zweiten Versuch, beim ersten fiel er vor Osric |
| Land im Morgen, ebenso | hochkant, quer, PC | alle drei geschafft, Schluss gesehen, kein toter Knopf |
| Unterstadt, ganzer Lauf mit dem Daumen gelaufen und gekämpft | hochkant, vor den Korrekturen | geschafft |
| Land im Morgen, ganzer Lauf mit dem Daumen | quer, korrigiert | geschafft, keine Fehler |
| Unterstadt zu zweit, einer kommt mitten hinein, Trennung und Rückkehr | zwei Browser am echten Dienst | alle Schritte grün |
| Land im Morgen zu zweit, ebenso, dazu ein alter Ort am frühen Morgen | zwei Browser am echten Dienst | alle Schritte grün |

In den ersten beiden Zeilen (`e2e/spaet.mjs`) sind Menüs und Gespräche echte Eingaben, gelaufen und gekämpft hat der Laufbot. Mit dem Daumen (`e2e/gebiet.mjs`) und zu zweit sind die Helden unverwundbar, und Kämpfe werden abgekürzt.

## Verständlich
- **Wohin und warum:** Reesa und Ysolde sagen vor beiden Reisen, wer dort Hilfe braucht. Das Ziel oben passt immer dazu.
- **Neue Regeln:** Stille und Licht tragen das ganze Gebiet. Man lernt sie an harmlosen Stellen, und die Begleiter wiederholen sie kurz.
- **Wiederholung:** Beide Gebiete haben denselben Aufbau wie frühere (zwei Riegel oder Tore, Zwischenboss, Boss). Durch die Regeln spielen sie sich trotzdem anders.
- **Zu zweit:** Riegel, Glocken, helle Plätze und Aufträge stimmen nach dem Dazukommen bei beiden überein.

## Behoben
1. **Letzte Worte der Zwischenbosse:** Beim ersten Sieg kam der Satz für Wiederholungen. Mechthild sagte „Heute webe ich nichts mehr“ statt „Albrecht hat mich angelogen!“, Wenzel „Endlich Ruhe“ statt „Im Keller war es gar nicht sicher, oder?“. Die Auflösung der Geschichte fehlte also. Der Sieg stand schon im Spielstand, bevor sie sprachen. Betroffen waren auch der Schneeräumer (Etappe 1) und Kasimir (Etappe 4). Weil alle kleinen Bosse denselben Weg gehen, gilt die Korrektur für alle.
2. **Osric hinter Ketten:** Er ist dann unverwundbar, bis genug Glocken läuten. Das sagte das Spiel erst, wenn man schon eine geläutet hatte. Jetzt steht es sofort da, mit der richtigen Zahl für die Gruppe.
3. **Osric an der Tür:** Dass man die Leute mit einer Glocke durch ihn hindurchlenken kann, stand nirgends.
4. **Wenzels Ausruf:** Dass Stillstehen die Blinden auf ihn hetzt, erfuhr man erst bei Wiederholungen.
5. **Lichtregel im Bosskampf:** Mechthild und Albrecht erklären sie jetzt zu Beginn einmal.
6. **Leise sein:** Wer zum ersten Mal gehört wird, liest jetzt vor dem Angriff, wie man leise ist (Erde, Moos, gehobene Deckung). Bisher wussten das nur Tallas Zufallszeilen und das kleine Zeichen neben dem Leben. Auch Reesa sagt es vor der Reise.
7. **Reihenfolge der Gespräche:** Nach Osric bat Reesa erst um ihren Sonnenaufgang, fragte danach, wer die Kellertür geöffnet hat, und kündigte dann an: „Kommt später noch einmal, ich habe eine Bitte.“ Ysolde und Brannoc hatten denselben Fehler. Jetzt kommt das Ältere zuerst.
8. **Alte Nachricht:** Reesa begann ihre Bitte mit „Alle Hauptleute auf Jorids Brett sind besiegt!“. Das ist an dieser Stelle vier Etappen her und entfällt.
9. **Der Schluss** (siehe unten).
10. **Portal:** „Genau richtig für den Anfang“ stand auch bei einem Gebiet auf Level 33. Jetzt „für den ersten Besuch“.

## Ist Etappe 8 ein würdiger Schluss?
Vorher nur halb. Der Kampf gegen Albrecht und die Gespräche danach sind stark. Der eigentliche Schluss, Reesas Sonnenaufgang, lag aber unangekündigt im Feuer, während das Ziel „besiegt die Bosse noch einmal“ hieß. Er widersprach sich außerdem: Reesa erzählte, sie sei schon allein dort gewesen, und das Feuer zeigte, wie ihr zusammen hingeht.

Jetzt lädt Reesa euch für den nächsten Morgen ein, und das Ziel führt ans Feuer. Dort steigt ihr mit ihr auf den Hügel, und am Ende kommt der ganze Hof nach. Beim nächsten Besuch nennt das Ziel die Aufgaben am frühen Morgen, solange dort noch welche offen sind.

## Tests
`tests/stages78.guide.test.ts` (24) deckt Nr. 1 bis 9 ab, 20 davon scheitern auf dem alten Stand, vier sind Gegenproben für Wiederholungen. Nr. 10 ist eine Textänderung ohne Test. `tests/stages.morning.test.ts` erwartet jetzt, dass Reesa vor dem Sonnenaufgang im Feuer davon erzählt hat. Zwei Prüfskripte für das Spiel zu zweit kannten die neue Reihenfolge der Etappen noch nicht und sind nachgezogen.

## Vorschläge, nicht umgesetzt
1. **Kein sichtbares Ende.** Nach dem letzten Bild steht man wieder im Hof. Ein eigener Abspann mit Namen oder ein Bild vom Hügel wäre ein stärkerer letzter Moment.
2. **Viel Text auf einmal.** Nach Osric haben sechs Bewohner je ein bis zwei Gespräche, Reesa sieben Tafeln am Stück. Das zweite Gespräch könnte bis zum nächsten Besuch warten.
3. **„Überlebt – Welle 1 von 3“** steht in beiden Gebieten bei jedem verschlossenen Tor statt des Ortes.

## Nicht geprüft
Echte Geräte, Ton, ein Mensch ohne Vorwissen, die Schwierigkeit und mehr als zwei Spieler.
