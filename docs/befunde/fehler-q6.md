# Fehlersuche im Bild: Bosse, Hauptleute, freie Wege, Filme (Paket Q6)

Zweig `claude/fehler-q6`, Grundlage Fassung 96. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| 1 | Jeder Kampf, am deutlichsten an Bossen | **Schadenszahlen lagen übereinander und waren nicht zu lesen** („1.714“ auf „616“) | sechs feste Plätze reihum, ohne zu fragen, ob dort schon eine Zahl steht | Jede Zahl sucht einen freien Platz neben der Figur, auch wenn diese wandert; ist alles belegt, weicht die älteste (`hud/numbers.ts`) | `tests/ui.numbers.test.ts` |
| 2 | Bossauftritt und Phasenwechsel | „Immun“ stand vielfach übereinander („Immunnn“) | nur Treffer ohne Schaden waren zusammengefasst, abgewehrte nicht | ein Wort je Figur | `tests/ui.numbers.test.ts` |
| 3 | Zustände an Boss, Gefährten und Gegnern, am Telefon auch am Helden | **Die Stapelzahl verdeckte das Zeichen**, vom Bluttropfen blieb ein Zipfel | Zahl in der Ecke, aber halb so groß wie das ganze Zeichen | Die Zahl steht daneben (`hud.css`, `chips.ts`) | Bild vorher und nachher |
| 4 | Bossansage am unteren Rand, Telefon | Die Taste zum Ansprechen („Zwinger zuschlagen“) lag mitten auf dem Namen | Die Tafel wich nur Boss und Held aus | Sie weicht auch der Taste aus (`moments.ts`) | `tests/ui.intro.test.ts` |
| 5 | Wanderhändler | Man fragte „Warum versteckst du dein Gesicht?“, er zeigt es aber offen | Text aus der Zeit der alten Figur | Frage und Antwort gelten jetzt seinem Rucksack | Bild |
| 6 | Wanderhändler, erstes Gespräch | **„Zeig uns deine Ware.“ schloss nur das Fenster**, man musste ihn noch einmal ansprechen | Das Gespräch wusste nichts vom Angebot dahinter | Die letzte Antwort öffnet die Ware (`sim/world/talk.ts`) | `tests/world.events.test.ts` |
| 7 | Rast der Karawane, Überfall | Erst „Schattenjäger haben euer Lager gefunden!“, danach „Du hast gut geschlafen“ | zwei Meldungen, und Warnungen gehen vor | ein Satz für beides | `tests/world.events.test.ts` |
| 8 | Seelenrufer | fiel mit knapper Ausrüstung deutlich öfter als die anderen | Werte, siehe unten | 3 % Heilung je eigenem Treffer | Messreihe unten |
| 9 | Ende jeder Mission | **Das Heimkehrportal war oft nur von der Kante zu sehen** | Es richtete sich beim Entstehen nach dem Ort der Kamera; wer erst hinlief, sah es von der Seite | Es steht immer mit der Front zur Kamera, die sich nie dreht (`objects/kinds.ts`) | `tests/render.hunts.test.ts` |
| 10 | 65 Briefe und Wachbuchseiten | Die Unterschrift stand im Satz: „… er hält immer sein Wort. Mira, Stadtwache“ | fehlender Umbruch, anders als bei den übrigen Fundstücken | eigene Zeile | `tests/lore.sign.test.ts` |
| 11 | Zwischengegner | **„Alle Gegner besiegt“ mitten im Kampf** (Rabenjäger, Mauerhauptfrau) | Die Ansage galt den Gegnern davor und fragte nicht nach ihm | Sie entfällt, solange er steht oder gerade antritt (`moments.ts`) | `tests/ui.intro.test.ts` |
| 12 | Tod eines Zwischengegners | Sein Name lag kurz auf seinen letzten Worten | Beides kommt im selben Augenblick, der Titel wich nur festen Tafeln aus | Er weicht auch dem Ruf aus; ist dafür kein Platz, blendet der Ruf sofort daneben neu ein (`moments.ts`, `barks.ts`) | `tests/ui.intro.test.ts` |
| 13 | Funde bei 283 Punkten Höhe | Eine Fundkarte lag halb unter der Meldung | Sie rückte neben den Joystick, der Abstand zur Meldung galt aber noch dem alten Platz | gerechnet wird mit dem neuen Platz (`feed.ts`) | `tests/ui.intro.test.ts` |
| 14 | Segen mit einem Rang mehr | stand doppelt bei den Funden | Jeder Rang kommt als eigenes Ereignis | Gleicher Segen zählt auf derselben Zeile weiter | `tests/ui.intro.test.ts` |
| 15 | Wanderhändler, Segen gekauft | „Getauscht: wähle einen Segen.“ über der Wahl, bei Schrift 1,3 dicht am Titel | Die Meldung galt allen Waren | Sie entfällt bei Segen, denn die Wahl steht schon da | `tests/world.events.test.ts` |
| 16 | Einsteigerhinweise am Telefon, Schrift 1,3 | **Der Hinweis „Halte unten …“ steckte halb unter der Aktionstaste** | Er stand fest 70 Punkte hoch, die Taste ist bei zweizeiliger Aufschrift höher | Er richtet sich nach ihrer Höhe (`hud.ts`, `hud.css`) | `tests/ui.intro.test.ts`, Bild vorher |
| 17 | Anfangsfilm, 28,5 bis 31,3 s | **Die Kette um die Hüter war ein Klumpen**: Glieder und Windungen steckten ineinander | Rund 100 Glieder lagen auf 43 m Bahn, alle 0,4 statt 1,15 m eins | Die Bahn zählt jetzt nach Metern, die Windungen liegen nebeneinander (`film/sets/heaven.ts`, `film/sun.ts`) | `tests/film.chain.test.ts`, Bild |
| 18 | Anfangsfilm, 30 bis 31,3 s | **Den beiden Hütern fehlten Köpfe und Kronen** | Beim Zuziehen der Kette warf es sie nach hinten, die Köpfe steckten in der Sonnenkugel | Der Ruck reißt sie samt Kette nach vorn (`sets/heaven.ts`) | `tests/film.scenes.test.ts` |
| 19 | Film vor dem Aschetyrannen, Linns Zimmer | **Im Türrahmen stand ein Stück Wandtäfelung**, das Türblatt flimmerte und verschwand schräg in der Wand, Karhaz steckte anfangs in der geschlossenen Tür | Der Flur war eine flache Platte auf durchgehender Wand, gleichauf mit dem Türblatt | Echte Öffnung mit dunklem Flur, die Tür schwingt ins Zimmer, Karhaz wartet dahinter (`sets/b_ashlands.ts`) | Bild |
| 20 | Katerfilm, ab 29 s | Corvins linke Hand versank im Wams | Ihr Ziel lag unter dem vorgebeugten Oberkörper | Sie liegt vorn auf dem Oberschenkel (`sets/h_kater.ts`) | Bild |
| 21 | Ende der Kette, Hand in Hand | In der Großaufnahme stachen Arnulfs Finger durch Fraukes Handschuh | Beide Hände schlossen sich fast zur Faust | Die Finger liegen locker umeinander (`sets/c_close.ts`) | Bild |
| 22 | Aufträge mit einem Dieb | „Der Schlüsseldieb hat es gestohlen!“, gemeint war der Schlüssel | fester Satz für jede Beute | „… rennt mit der Beute davon!“ (`data/quests/beats/runner.ts`) | – |
| 23 | Meldungen im Lauf, gesehen auf der Kette | **Überholte Anleitungen kamen zurück**: „Zerschlagt die Öfen, sonst kommen immer mehr!“ und „Das war Nummer 1 von 2!“ nach dem gelösten Glied | Eine unterbrochene Meldung wurde immer noch einmal ganz gezeigt | Ein geschaffter Schritt erledigt ältere Hinweise; Warnungen und Neues bleiben , ein besiegter Boss die Hinweise zu seinem Kampf (`herald.ts`, `UI.ts`, `moments.ts`) | `tests/ui.herald.test.ts`, `tests/ui.intro.test.ts` |
| 24 | Wechsel zweier Titel | „Kein Weg zurück“ lag kurz auf „Der untere Windstand“ | Der alte verblasste, während der neue schon erschien | Der alte geht zuerst (`hud.css`, `moments.ts`) | `tests/ui.herald.test.ts` |
| 25 | Meldung, die vor einem Fenster begann | Zurück im Spiel lief ihr dunkler Grund an den Rändern aus, die äußeren Wörter standen blank auf der Landschaft | Der Verlauf ist für breite Kästen gedacht, am Telefon ist die Meldung so breit wie ihr Platz | Gleichmäßig dunkel wie jede Ansage (`hud.css`) | `tests/ui.herald.test.ts` |
| 26 | Auftrag „Der alte Sauerteig“ | Bertil hieß über dem Kopf und im Ziel „Euer Schützling“ | Sein Name fehlte in der Liste | ergänzt (`data/quests/escort.ts`) | `tests/quests.escort.stop.test.ts` |
| 27 | Bergungsaufträge | „Haltet sie von dem Karren fern!“ | zusammengesetzter Satz | „vom Karren“, „vom Boot“, „vom Schlitten“ (`data/quests/salvage.ts`) | – |

## Seelenrufer

Gleiche Aufträge, Karten und Startwerte für alle vier Klassen, gestellte Ausrüstung, ein Level über dem Auftrag, allein mit Begleiter. Aschelande, Zitadelle, Frostkrone und Türen, je Klasse 198 Läufe (`tests/klassen.messung.ts`):

| | Niederlagen | Anteil | Dauer eines Siegs |
|---|---|---|---|
| Wächter | 48 | 24 % | 8,9 min |
| Schattenläufer | 39 | 20 % | 6,0 min |
| Arkanist | 24 | 12 % | 5,9 min |
| **Seelenrufer vorher** | **69** | **35 %** | 8,2 min |
| Seelenrufer, Bot spart die Heilung auf, bis jemand verletzt ist | 59 von 179 (vorher 60) | 33 % | wie vorher |
| Seelenrufer, Geleit 4,5 statt 2,5 % je besiegtem Gegner | 58 | 29 % | 8,4 min |
| **Seelenrufer nachher, 3 % Heilung je eigenem Treffer** | **41** | **21 %** | 8,5 min |

- **Am Bot liegt es nicht:** Auch mit sinnvoll eingesetzter Heilung fällt er gleich oft.
- **Am Begleiter auch nicht:** Alle vier spielen mit demselben.
- **Es liegt an den Werten.** Sein Kampf dauert lange, und Geleit heilt erst, wenn jemand fällt. Schattenläufer und Arkanist bekamen aus demselben Grund früher je 4 % Heilung je Treffer und mehr Leben; er war als Letzter ohne. Schaden und Leben bleiben, also auch das Tempo. Mit erspielter Ausrüstung war schon vorher nichts davon zu sehen.
- **Die Spielzeit bleibt.** Ein ganzer Spielstand des Seelenrufers von Null bis zum Herz der Eclipse (`tests/quests.career.ts`, Startwert 1, 147 Aufträge) dauert 28,3 Stunden, vorher 28,6. Beide Male keine Niederlage.
- In Wüste, Kette, Nebelmeer, Unterstadt und Morgenland fällt er auch nachher selten (10 von 156 Läufen), ebenso in den ersten drei Gebieten (1 von 82).

## Änderungen an der Simulation

| Datei | Was | Wirkung |
|---|---|---|
| `src/sim/world/talk.ts` | `openTalk` nimmt zusätzlich ein Ereignis entgegen, das nach der letzten Antwort aufgeht | nur wenn ein Ereignis das verlangt; `TalkData.then` ist ein neues, freiwilliges Feld |
| `src/data/pace.ts`, `src/data/classes.ts` | Seelenrufer heilt sich um 3 % seines Trefferschadens | Werte, siehe Messreihe |
| `src/data/events/*` | Ware geht nach dem ersten Gespräch sofort auf, zwei Meldungen entfallen oder sind vereint | Ablauf und Text |

Alles andere ist Darstellung oder Text. Keine neue Zufallsquelle, keine neue Rechnung mit Gleitkommafunktionen.

## Im Bild geprüft

| Was | Wie | Ergebnis |
|---|---|---|
| Sieben Türwärter (Mühle, Archiv, Glockenstuhl, Bad, Bootshaus, Kettenschmiede, Ofen) | Ansage bis Abrechnung, drei Bilder je Angriff; 852 × 283 und 1600 × 900 | Funde 1 bis 4, 9 |
| Elf Hauptleute, fünf Zwischengegner | wechselnde Klassen und Größen | Funde 4, 11, 12; vereinzelte Angriffsbögen nicht geöffnet |
| Ereignis-, Händler- und Rätselräume aller Gebiete | mit echten Knöpfen, teils 852 × 283 und Schrift 1,3 | Funde 5 bis 7, 13 bis 16 |
| Alle Filme, dicht von Anfang bis Ende | 852 × 393; Linns Tür auch 1600 × 900 | Funde 17 bis 21 |
| Anfang samt erster Mission, Übergänge Film und Spiel | `prolog.mjs` ganz gespielt, `uebergang.mjs` | ohne Fund |
| Freier Aufstieg | neun Glieder, Frauke und Arnulf; 73 von 230 Bildern angesehen | Funde 23, 24 |
| Freie Seefahrt | `augen.mjs frei_mistsea`, alle 78 Bilder bis zum Sieg über Runa | Nachtrag zu Fund 23 |
| Safari-Kern | Boss in zehn Gebieten (`WORLD=1 KERN=webkit node e2e/bossanzeige.mjs`), Ankunft auf der Kette | ohne Fund |
| Freie Aufträge | 57 aus allen Gebieten und hinter den Türen, von der Ankunft bis zur Abrechnung, je nach Gebiet 852 × 393, 852 × 283, 1600 × 900 oder Schrift 1,3; alle gewonnen | Funde 22, 25 bis 27 |

Im Zeitraffer von `augen.mjs` läuft nur die Simulation schnell, die Anzeige kaum. Dort stehen Meldungen viel zu lange, und ein Ruf kann für ein Bild unter einer Fundkarte oder Taste liegen; im Spiel blendet er sofort aus. Das ist kein Fund.

## Ohne Bild geprüft

- Seelenrufer: Messreihen und ganzer Spielstand, siehe oben.
- `npm run typecheck` und `npm run build` ohne Fehler.
- Tests zu Anzeige, Filmen, Übergaben, Ereignissen, Fundstücken, Kampf, Aufträgen und Kapiteln (2.535) und `tests/laden.test.ts` (26) bestanden, keine Grenze angehoben. Die volle Reihe läuft in der CI.
- Die Heilung des Seelenrufers ließ zuerst drei Tests fallen (`combat.soulcaller`, `world.quests.kinds`). Zwei rechnen jetzt ohne sie, der dritte hing am Ausgang eines einzelnen Kampfs und prüft nun jede angezeigte Welle; dazu kam ein eigener Test für die Heilung. Die Berichtigung stammt aus dem Arbeitszweig.

## Offen und ungeprüft

- Echte Geräte: nichts. Der Safari-Kern lief mit Softwaregrafik und nur an Bossansage, Lebensleiste und Ankunft.
- Filme nur in 852 × 393 ganz durchgesehen, nicht in 852 × 283, 1600 × 900 oder mit Schrift 1,3.
- Freier Aufstieg nur bis zum neunten Glied, davon gut zwei Drittel der Bilder nicht geöffnet.
- Bei Hauptleuten und Zwischengegnern blieben einzelne Angriffsbögen ungeöffnet. Nicht jede Figur lief in jeder Bildgröße.
- Die Funde 23, 24, 26 und 27 sind durch Tests oder am Text belegt, ein Kontrollbild danach gibt es nicht.
- Zu zweit gespielt wurde nichts.

## Werkzeuge

| Lauf | Neu |
|---|---|
| `e2e/augen.mjs` | drei Bilder je Angriff, `--schrift`, Gebiete ohne Auftrag (`frei_mistsea`), rudert selbst |
| `e2e/ereignisse.mjs` | Ereignisräume mit echten Knöpfen |
| `e2e/film.mjs` | `--dicht`, `--einzeln` |
| `tests/klassen.messung.ts` | Messreihe der Klassen mit gleichen Karten und Startwerten |
