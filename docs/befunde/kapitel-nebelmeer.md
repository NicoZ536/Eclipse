# Kapitel „Das Nebelmeer“ (Etappe 6)

Stand: gebaut auf `claude/eclipse-y6-nebelmeer`, nur mit Etappe 6 sichtbar (`VITE_ETAPPEN=6`). `RELEASED` und die Neuigkeiten sind unverändert.

## Vorher
- Das Nebelmeer war eine einzige große Seekarte. Zwei Feuer anzünden, Runa besiegen, und die Geschichte war nach einem Lauf vorbei.
- Boot, Ebbe und Flut und Nebel gab es schon, aber kein Auftrag verlangte sie. Auf dem Wasser geschah lange nichts.
- Dass auf den Inseln Menschen leben, wer Swantje ist und warum Runa niemanden heimlässt, erfuhr man erst am Schluss.

## Das Kapitel
15 Läufe: fünf Schritte, neun freie Aufträge, Runa. Verteilung der freien Aufträge vor den Schritten: 0, 2, 2, 3, 2 (`CHAPTER_QUESTS`). Zur Wahl stehen acht freie Aufträge, ein Wunsch und zwei Rückwege.

| Schritt | Was geschieht | Was man über das Meer lernt | Belohnung |
|---|---|---|---|
| Lichter im Nebel | Drei Fischerboote fahren im Kreis. Wir holen sie ans Seil und finden Heringsholm | Rudern, Felsen, Strudel, ein Boot im Schlepp | Onnos Suppenkanne: 1 Trank mehr |
| Der Netzmeister | Sönke fängt jeden ein, der hinaus will, weil seine Söhne ertrunken sind | Ebbe: Im Schlick steckt er im eigenen Netz fest | Sönkes Messer: Fesseln halten halb so lange |
| Die Nebelglocken | Gesches Glocke lockt Schiffe auf die Felsen | Schallringe, hinter Felsen ist es still | Gesches Glöckchen: Der Wechsel von Ebbe und Flut heilt |
| Holz für die Heimfahrt | Harm hat alle Boote zerlegt. Swantje kommt mit und holt Holz | Kippendes Deck, treibende Rümpfe als Deckung | Swantjes neuer Kiel: Boot schneller und fester |
| Das dritte Feuer | Mit Holz auf den Feuerberg, dann sechs Angriffe. Die Inselleute kommen mit Laternen dazu | Kämpfen im Licht der Laternen | Licht der drei Feuer: einmal je Lauf wieder aufstehen |
| Kapitänin Runa | Kanonen und Suchlichter, dann der Kampf an Deck: Einschläge, Kippen, Nebel | Alles zusammen | Hafen in der Zuflucht |

- **Schluss:** Runa kniet auf ihrem Deck und sieht die Sonne, Swantje steht daneben. Danach legen die Boote am Alten Steg an, mit Reesa, Swantje und Corvin. Corvin hat eine Familie.
- **Überleitung:** Mit Etappe 7 gibt Runa den Schlüssel zur Unterstadt heraus. Ohne sie ist von ihm nirgends die Rede.
- **17 eigene Karten, 17 Höhepunkte** (`docs/MISSIONEN.md`). Sechs Aufträge fahren mit dem Boot übers Wasser, und jeder hat eine eigene Gefahr auf dem Wasser.

## Entscheidungen
- Jede Bootsstrecke ist höchstens 40 m lang und führt nur nach vorn. Abgelegt wird erst, wenn die Insel erledigt ist.
- In den Aufträgen wechseln Ebbe und Flut alle 32 Sekunden statt alle 50. Flache Stellen sperren nie den Weg, sie machen nur langsam.
- Zwei neue Abläufe, `fog` und `tilt`, haben dieselben Regeln wie Runas letzte beiden Kampfphasen. Wer die Aufträge gespielt hat, kennt sie schon.
- Die große Seekarte mit freier Fahrt bleibt. Es gibt sie nach dem Kapitel und auf höheren Graden.
- `QUEST_GRIT` für das Nebelmeer: Leben 1,35, auf den Rückwegen 2,3, Erfahrung 0,03. Man beginnt mit Level 29 oder 30 und endet mit 30, der Höchststufe. Der Fortschritt steckt darum in den Belohnungen und im Hafen.
- Hinterhalte im Nebelmeer beginnen beim Betreten eines Zwischenraums. Vorher lief man am Rand vorbei und hatte bis zu 100 m ohne Ereignis, jetzt höchstens 50 bis 60 m auf dem Weg zum nächsten Kampf.

## Gemessen
Menschenzeit aus Botminuten nach `tests/human.ts`, mit Helden, die bis Etappe 5 gespielt haben (Übung eines durchschnittlichen Menschen).

| Auftrag | allein, vier Klassen (min bis max) | zu zweit | zu viert |
|---|---|---|---|
| Lichter im Nebel | 8,1 bis 10 | 9,2 | 11,7 |
| Der Netzmeister | 7,5 bis 11,8 | 9,8 | 9,9 |
| Die Nebelglocken | 7,9 bis 10,2 | 8,2 | 10 |
| Holz für die Heimfahrt | 7,7 bis 11,2 | 10,6 | 11,8 |
| Das dritte Feuer | 7,7 bis 11,9 | 8,7 | 11,6 |
| Kapitänin Runa | 6,6 bis 9 | 10,7 | 10,8 |
| Onnos Neffen | 7,1 bis 9,3 | 8,9 | 10,7 |
| Flaschenpost | 5,9 bis 8,5 | 7,8 | 8,7 |
| Einmal nicht nur Hering | 6,8 bis 8,5 | 7,7 | 9,9 |
| Der alte Zwicker | 5,8 bis 8,7 | 7,4 | 8 |
| Umzug mit Hühnern | 5,4 bis 6,4 | 7,8 | 10,5 |
| Falsche Laternen | 7,2 bis 9,6 | 7 | 8,9 |
| Schon ausgepreist | 7,4 bis 11,4 | 11,8 | 10,9 |
| Nacht über dem Riff (alle drei Risse) | 7,2 bis 12,4 | 7,8 | 9,3 |
| Elskes Herzen | 6,8 bis 10,5 | 8,2 | 9,5 |
| Stoff für neue Segel | 6,9 bis 8,3 | 8,2 | 10 |
| Wohin das Wasser fließt | 5,5 bis 6,7 | 6 | 8,5 |

- **Kapitel gesamt:** 15 Läufe dauern je nach Klasse 1 Stunde 45 bis 2 Stunden 20. Mit 4 Minuten Zuflucht je Lauf sind es rund 2 Stunden 45 bis 3 Stunden 20.
- **Niederlagen:** In 68 Läufen allein ging einer verloren, beim dritten Feuer mit dem Seelenrufer. Schuld war ein doppelt gestärkter Ankerträger in der letzten Welle. Seitdem schützt und heilt der Laternenkreis der Inselleute. Danach verlor der Seelenrufer dort noch einen von acht Läufen, und zwar außerhalb des Kreises, denn der Bot nutzt ihn nicht. Zu zweit und zu viert gab es keine Niederlage.
- **Darstellung:** höchstens 80 Zeichenaufrufe und 156.000 Dreiecke im ganzen Kapitel, bei niedriger Qualität im Handyformat. Die Grenzen sind 150 und 250.000.
- **Kartenhelfer:** 413,8 kB statt 441,7 kB (erlaubt: 430). Er enthält jetzt auch die Regeln der Aufträge nicht mehr, die er nie braucht (`tools/bau.ts`, `withoutRules`).

## Geprüft
- Kapitel im Browser ganz durchgespielt: hochkant mit Wächter und Schattenläufer, quer mit Arkanist und Seelenrufer. Je 15 Läufe, insgesamt eine Niederlage (Seelenrufer, drittes Feuer), Neuladen mitten im Kapitel und mitten im Lauf (`e2e/kapitellauf.mjs --kapitel mistsea`).
- Von allen 17 Aufträgen den Höhepunkt als Bild angesehen, hoch und quer (`e2e/hoehepunkte.mjs`), dazu jede Gefahr auf dem Wasser (`--fahrt`), Runas Deck und die Heimkehr am Steg (`e2e/runa.mjs`).
- Eine Mitschrift ganz gelesen, dabei die Widersprüche unten gefunden.
- Über den echten Dienst: `sea_pilot`, `sea_bells` und `sea_runa`, jeweils mit Beitritt mitten im Lauf und Neuladen, mit einem Gastgeber, der geht, und zu viert mit abgerissener Leitung. Keine Befunde (`e2e/kapitel-gemeinsam.mjs`).
- Runas Schluss auf zwei echten Geräten angesehen (`--nur sea_runa --fall bild`).
- Mit `VITE_ETAPPEN=5` ist vom Kapitel nichts zu sehen, und ein Spielstand, der es schon kennt, behält seinen Fortschritt (`tests/stages.sea.off.test.ts`, `tests/stages.positions.test.ts`). Alle 484 Karten der freigegebenen Etappen sind bitgleich zur Grundlage.
- Neue Tests: `tests/chapter.sea.test.ts`, `tests/chapter.sea.legs.test.ts`, `tests/sea.finale.test.ts`. Die ganze Testreihe läuft in der CI des Zweigs.

## Funde
- **Gefahren auf dem Wasser waren unsichtbar.** Sie wurden in der Höhe des Meeresgrunds gezeichnet. Jetzt liegen sie auf dem Wasser.
- **Runas Schlussgespräch lief ohne Runa:** Sie löste sich drei Sekunden nach dem Kampf auf. Jetzt bleibt sie knien, bis alle gehen. In der Gruppe zählt jedes Gerät diese Zeit selbst, dort fehlte sie deshalb noch. Auch das ist behoben und auf zwei Geräten angesehen.
- **Der Wegweiser sprang** im Nebel zwischen Laterne und Gegner hin und her. Er bleibt jetzt bei einer Laterne.
- **Ein Höhepunkt fiel manchmal aus:** In „Einmal nicht nur Hering“ gab es auf dem Heimweg nicht immer einen letzten Kampf, und dann blieb Onnos Bratpfanne in der Tasche. Jetzt hängt sie am ganzen Heimweg. Die übrigen Höhepunkte kamen in allen gewonnenen von je sechs Läufen.
- **Texte, die sich widersprachen:** Runas letzter Kampfsatz nahm das Schlussgespräch vorweg, Sönke sagte, seine Söhne kämen nie wieder, obwohl ihre Lichter ihn am Ende abholen, und Swantje stellte sich nach dem Kapitel noch einmal vor.
- **Karte „mistsea 23“:** Hier fehlten im Browser manchmal drei Kisten, und eine vierte stand 12 cm daneben. Es ist ein Fehler von Chromium 153, der Version in der CI: In den Versuchen traf er etwa jeden zwölften frischen Browser, ohne dessen Übersetzer Maglev in 16 Läufen keinen. Mitschriften an jeder Stelle, die etwas entfernt, führten zur Schutzzone der Sandbänke (`gen/sea/index.ts`, `bar`). Eine verschachtelte Abfrage hielt dort Kisten für zu nah am Weg, die 13 bis 98 m entfernt standen. Sie ist jetzt eine schlichte Schleife mit demselben Ergebnis. Die Gegenprobe in der CI läuft noch. Zwei Umbauten an anderen Stellen halfen nicht und sind zurückgenommen.

## Offen
- **Klänge:** Das Kapitel nutzt vorhandene Klänge, die Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6.
- **Gemessen hat ein Bot.** Ob sich drei Stunden auch so anfühlen, muss ein Mensch sagen.
- **Einzelne kurze Läufe:** Mit dem Schattenläufer dauern vier freie Aufträge knapp unter sechs Minuten (5,4 bis 5,9).
- `e2e/etappen.mjs` meldet je Stellung einige Zeilen. Sie stammen alle aus den schon veröffentlichten Neuigkeiten, nicht aus dieser Etappe.
- `e2e/kapitellauf.mjs` meldet beim Neuladen mitten im Lauf, dass das Titelbild unter dem Fenster „Expedition unterbrochen“ liegt. Das ist so gewollt und war schon so.

## Vorschlag für die Neuigkeiten
1. Neues Kapitel: Das Nebelmeer. Im Nebel leuchten Lichter, und dort leben noch Menschen!
2. Rudert von Insel zu Insel, nutzt Ebbe und Flut und zündet drei Signalfeuer an.
3. Kapitänin Runa lässt seit hundert Jahren niemanden heim. Zeigt ihr, dass die Sonne scheint.
4. Danach öffnet der Hafen: Swantje verbessert euer Boot, und Onno kocht für euch.
