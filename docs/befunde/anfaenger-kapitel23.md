# Kapitel 2 und 3 als Anfänger (Session S)
Gespielt mit eingeschalteten Kapiteln (`/?kapitel`) auf dem Stand von `claude/eclipse-l-pruefung` (`e7d05d06`), also mit den Korrekturen zu Kapitel 1. Vorbild ist `anfaenger-kapitel1.md`.

![Vorher und nachher](anfaenger-kapitel23.jpg)

## Wie weit
| Was | Eingabe | Stand | Ergebnis |
|---|---|---|---|
| Kapitel 2 ganz, quer 852x393, Wächter | Menüs und Gespräche mit Berührungen, Laufen und Kämpfen durch den Laufbot | vorher | zu Ende, 1 Auftrag hing fest (Nr. 1) |
| Kapitel 3 ganz, hochkant 393x852, Arkanist | ebenso | vorher | zu Ende, 0 Niederlagen |
| Kapitel 2 ganz, hochkant, Schattenläufer | ebenso | korrigiert | zu Ende, 0 Niederlagen |
| Kapitel 3 ganz, quer, Seelenrufer | ebenso | korrigiert | zu Ende, 1 Niederlage im dritten Auftrag |
| Portal am Marktplatz, Brannocs Werkzeug, Risse (quer, Wächter) | alles mit Berührungen (`e2e/griff.mjs`) | korrigiert | alle erfüllt |
| Stadtchronik, Roter Schal, Corvins Lieferung (hochkant, Arkanist) | alles mit Berührungen | korrigiert | alle erfüllt, Corvins Lieferung beim zweiten Anlauf (Nr. 11) |
| Jeder Auftrag auf jedem Schauplatz, 2 Startwerte, 248 Läufe ohne Bild | Laufbot | erster Teil von Nr. 1 korrigiert | 4 Hänger, alle bei Nr. 1, danach behoben |
| Alle Geleitaufträge aller Kapitel, 120 Karten ohne Bild | Laufbot | korrigiert | 120 erfüllt |

Bei den Läufen mit Berührungen füllt sich das Leben auf, und nach echten Schlägen werden die Kämpfe verkürzt. Sie prüfen Wege, Knöpfe und Texte, nicht die Schwierigkeit.

## Verständlich
- Vor jedem Hauptauftrag nennt jemand aus dem Hof Grund, Ort und Gefahr. Die Etappen bauen aufeinander auf, und die Auswertung sagt, was als Nächstes kommt.
- Aufträge wiederholen sich kaum: Zweimal dieselbe Art hintereinander gab es in keinem Lauf, und in 74 von 77 Angeboten standen drei verschiedene Arten zur Wahl.
- Die Bosse erklären sich im Kampf selbst („Das Wasser steigt! Nur in den Luftblasen könnt ihr noch atmen!“).
- Neu laden, auch nach einem Hauptauftrag, verlor nichts.

## Behoben
1. **Geleit war auf manchen Karten nicht zu schaffen.** Stand das Ziel zwischen Requisiten, suchte sich der Begleitete eine Stelle, die er nie erreichte. Brannoc blieb für immer stehen, der Wegweiser zeigte auf den eigenen Standort, und es half nur Aufgeben. Betroffen war „Brannoc sucht Werkzeug“ auf zwei von drei Schauplätzen. Jetzt merkt er sich vergebliche Stellen und nimmt eine andere, zur Not die, an der er steht.
2. **Geleit im Leerlauf:** Zwischen 11 und 12 m Abstand blieb der Begleitete stehen, ohne dass das Ziel „wartet auf euch“ sagte.
3. **Geleit, Regeln:** Auf der Karte stand nur „Bringt jemanden sicher ans Ziel“. Jetzt stehen dort drei Orte, in der Nähe bleiben und der Rückweg. Beim zweiten Sturz sagt das Spiel, dass der nächste den Auftrag kostet. Bisher kam das Scheitern ohne Warnung.
4. **Portal am Marktplatz:** Karte und Segen sprachen von einem Feuer („Feuer halten“, „Warm für den Weg“). Jetzt „Portal verteidigen“, mit passendem Ablauf. Das gilt auch für das Schloss in Kapitel 5.
5. **Nachlegen:** Dass Feuer und Portal von selbst schwächer werden und man nachlegen kann, stand nirgends. Es steht jetzt auf der Karte, und unter 70 % sagt es eine Meldung einmal.
6. **Dunkle Stunde:** Gleich neben dem Start steht ein Portal mit „Heimkehren“. Wer es benutzte, hatte den Auftrag verloren. Bis zum ersten geschlossenen Riss heißt es jetzt „Auftrag aufgeben“. „Gefahr 2“ sagt beim ersten Mal, dass die Gegner stärker werden.
7. **Ziel im Kampf:** Hinter verschlossenen Toren stand „Überlebt – Welle 1 von 2“ oder „Besiegt alle Gegner“ statt des Auftrags. Jetzt „Brecht die Torsiegel (0/3) · Welle 1 von 2“, bei der Jagd „Bezwingt: Die Mauerhauptfrau“. Das löst auch Vorschlag 3 aus Kapitel 1.
8. **Hinterhalt nach dem Sieg:** Mit „Kehrt durch das Portal heim“ konnte noch „Hinterhalt!“ kommen. Nach dem erfüllten Auftrag lauert niemand mehr. Sichtbare Wachen bleiben.
9. **Meldung auf der Überschrift:** Im Querformat lag sie auf dem Titel der Segenswahl, nun unter den Karten.
10. **Meldung auf der Auswertung:** Eine lange Meldung aus dem Lauf lag noch auf „Auftrag erfüllt!“. Die Auswertung beginnt jetzt leer.
11. **Funde in der Grube:** Heilkugeln und der Lohn eines Auftrags konnten in einer Grube oder im Fels landen, sichtbar, aber unerreichbar. Funde gehen nach dem Sieg zwar von selbst an den Spieler, eine Heilkugel im Kampf war aber verloren. Jetzt rücken sie auf die nächste freie Stelle.
12. **Portal zugestellt (erst ab Fassung 40):** Am Marktplatz steht dort schon vor dem Sieg ein sichtbares Portal. Es konnte hinter Tischen und dem Stein stehen: 4 m entfernt, aber bis zu 20 m Weg. Heimwegportale suchen sich jetzt einen Platz, zu dem der nächste Held ohne großen Umweg kommt. Das ist ein eigener Commit nach dem Einmischen, weil es dieses Portal auf dem Zweig von L noch nicht gibt.

Tests: `tests/chapters.guide23.test.ts` (15). Sie decken Nr. 1 bis 8, 11 und 12 ab. Die 13 zu Nr. 1 bis 8 scheitern alle auf dem alten Stand. Nr. 9 und 10 sind an Bildern und durch die Überlappungsprüfung in `e2e/kapitellauf.mjs` geprüft: vorher zehn Funde dieser Art in Kapitel 2 und drei in Kapitel 3, danach in beiden keiner. Karten sind unverändert.

## Vorschläge, nicht umgesetzt
1. **Kapitel 3 läuft dem Level davon.** Wer nur das Nötige spielt, beginnt mit Level 11 gegen 12 und steht mit Level 14 vor dem Boss auf 17. In Kapitel 2 passt es (10 oder 11 gegen 11). Schaffbar war es jedes Mal, die Karte sagt „gewagt“, aber der Abstand wächst mit jeder Etappe. Vorschlag: etwas mehr Erfahrung in Kapitel 3. Das ändert das Tempo aller späteren Kapitel und gehört deshalb zur Balance.
2. **Schattenläufer in Kapitel 2.** In den 248 Läufen ohne Bild fiel der Laufbot mit ihm viermal, mit Wächter und Arkanist je einmal, mit dem Seelenrufer nie. Drei der vier Niederlagen lagen in Kapitel 2. Im Browser kam er ohne Niederlage durch. Das ist zu wenig für ein Urteil, aber die Balance sollte darauf schauen.
3. **Gleiche Käfige.** Kapitel 2 und 3 haben je drei Befreiungen mit gleichem Ablauf und denselben Meldungen („Zwei sind frei. Einer fehlt noch.“). Sie kommen nie hintereinander, fühlen sich aber beim dritten Mal bekannt an.
4. **Hochkant fehlt der Grund des Auftrags** auf der Karte, wie schon in Kapitel 1 beschrieben.

## Nicht geprüft
Echte Geräte, Ton, ein Mensch ohne Vorwissen, Gemeinschaftsspiel. Ein Seitenfehler aus dem Ton („detached ArrayBuffer“) trat einmal auf; er ist im Hauptzweig schon behoben (`d773549a`), auf diesem Stand noch nicht.
