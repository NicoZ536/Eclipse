# Kapitel Vereiste Türen (Etappe 2)

Gebaut und gemessen auf `claude/eclipse-y2-tueren`, nur mit Etappe 2 sichtbar. Freigegeben ist damit nichts, `RELEASED` bleibt unverändert. Form und Vorbild: `kapitel-frostkrone.md`.

## Befund: so war es vorher
- **Wo:** Nach der Frostkrone stand auf jeder freien Expedition der vier alten Gebiete irgendwo eine vereiste Tür. Davor sah man auf jeder zweiten Auftragskarte eine zum Ansehen.
- **Wie man davon erfuhr:** ein Satz von Reesa, einer von Ysolde und eine Zeile am Portal. Welche Tür kam, bestimmte der Zufall.
- **Wie lang:** je Tür ein Wärterkampf von rund einer Minute, dazu ein Weg, der nichts mit der Tür zu tun hatte. Alles zusammen acht Abstecher ohne Reihenfolge, Vorfreude oder Ende.
- **Was fehlte:** eigene Orte, Gründe, Zwischenziele, eine Belohnung, die man beim nächsten Lauf spürt, und ein Schluss, der zu Jorid führt.

Die acht Räume, ihre Regeln und ihre Wärter waren schon gut. Sie sind geblieben, alles davor und danach ist neu.

## Die Geschichte in fünf Sätzen
1. In der Mühle am Bach brennt Licht, und Linns Laterne taut die Tür auf: Dahinter schläft Bertils Familie, bewacht vom Eintreiber Gunnar.
2. Gunnar hat Buch geführt: acht Häuser, denen er das Holz genommen hat, und die letzte Zeile ist geschwärzt.
3. Ihr sucht euch aus, wen ihr als Nächstes herausholt, und mit jeder Familie wird es am Feuer voller.
4. Vor Linns Laterne lässt sich die letzte Zeile lesen: „Jägerhaus. Die Zeugin.“
5. Dort wartet Jorid, und sie hat gesehen, wer damals die Befehle gab. Damit beginnt Etappe 3.

## Aufbau
16 Läufe: acht Türen, dazwischen acht freie Aufträge. Zuerst die Mühle, zuletzt das Jägerhaus. Dazwischen stehen immer bis zu drei Türen zur Wahl, je Gebiet eine.

| Tür | Auftrag, Level | Drei Ziele davor | Höhepunkt vor der Tür (zeigt die Regel im Kleinen) | Belohnung |
|---|---|---|---|---|
| Mühle | Licht in der Mühle, 28 | Mehlspur, flüchtiger Geldzähler, Kurbel am Teich | Der Dreschplatz dreht sich mit allen darauf | **Bertils Brot:** Jedes Ziel heilt 15 %. |
| Archiv | Wer löscht hier das Licht?, 28 bis 29 | Schattennester, Hebel in Folge, Verbündeter | Im Licht sind die Verlorenen verwundbar, im Dunkeln zäh | **Henrikes Notizen:** Wärter bleiben 1,5 s länger verwundbar. |
| Glockenturm | Wo jemand zurückklopft | fallende Steine, Zweikampf, Seilwinde | Die große Glocke lässt alle erstarren, die nicht auf Stroh stehen | **Anselms Weckruf:** Einmal je Lauf steht ihr selbst wieder auf. |
| Badehaus | Der gestohlene Ofen | Flut mit Podesten, Spuren, Zweikampf | Eine Leitung platzt und reißt den Verlorenen die Beine weg | **Mirjas Wärmflasche:** ein Trank mehr. |
| Bootshaus | Kein Boot verlässt den Steg | Strudel, Leinenläufer, Zugbrücke | Unter Gruppen von Verlorenen bricht das Eis | **Peers Eissporen:** 7 % schneller. |
| Kettenschmiede | Kein Feierabend | Loren, glühendes Schloss, Köder | Die Fallhämmer schlagen im Takt auf alles darunter | **Ragnas Nieten:** 10 % mehr Schaden an Wärtern. |
| Köhlerhütte | Wo Rauch ist | Glutnester, Kohlenregen, Hebel | Im Rauch husten die Verlorenen und können nicht zuschlagen | **Brunas Holzkohle:** Jeder Lauf beginnt mit einem Segen. |
| Jägerhaus | Die geschwärzte Zeile, 29 | Fässer als Köder, Schleichen, Zweikampf mit Ulfs Leitbestie | Ulfs Bärenfallen schnappen bei seinen eigenen Leuten zu | Jorid, ein legendärer Fund und der Weg zu Etappe 3 |

- Die Belohnungen gelten nur auf Aufträgen zu Türen, auch in Gruppen nur für den, der sie hat. Andere Etappen bleiben dadurch gleich schwer.
- **In der Zuflucht:** Jede Familie zieht ein und stellt etwas auf: Mehlsäcke, Bücherstapel, Badewanne, Boot, Amboss, Brennholz. Fünf der freien Aufträge kommen von ihnen und erscheinen erst, wenn sie befreit sind.
- **Freie Aufträge:** Sauerteig, Brennholzeintreiber, Bücherumzug, Färberviertel, Badeofen, Boten, Ragnas Glieder, Finns Holztiere. Acht verschiedene Arten, jeder mit eigener Karte, keiner kommt zweimal.
- Alle 16 Karten sind eigene Abschnitte (`gen/sections/doors.ts`). Ihre Umrisse ähneln sich höchstens zu 0,50, erlaubt sind 0,60.

## Entscheidungen
- **Auftrag statt Zufall:** Solange in einem Gebiet noch jemand schläft, zeigen freie Expeditionen die Tür nur zum Ansehen. Danach steht der Wärter dort nachts wieder und lässt sich wiederholen.
- **Der Auftrag endet hinter der Tür.** Nach dem Sieg erscheint das Portal im Raum, ein Rückweg durch leere Räume entfällt.
- **Gemeinsam geöffnet gilt für alle.** Nur das Jägerhaus zählt wie ein Boss: Wer dort bloß mitreist, behält seinen eigenen Schluss.
- **Halb Geschafftes** und Niederlagen gehören zur Tür, an der man war, auch wenn man danach eine andere wählt.
- **Ulf** hält im Kapitel 45 % mehr aus, damit die letzte Tür nicht die kürzeste ist.
- **Ladegrößen:** Die Grenzen sind gleich geblieben. Die Helfer für Karten und Modelle laden die Texte der Aufträge nicht mehr mit, und der Start lädt die Kulissen der Aufträge nicht mehr.

## Gemessen
Vier Helden (je Klasse einer), die alle fünf Kapitel gespielt haben und mit der Ausrüstung nach der Frostkrone antreten. Gespielt vom Laufbot mit Begleiter, umgerechnet in Minuten eines Menschen (`tests/human.ts`), ein Startwert je Klasse:

| Auftrag | Mittel | von bis | | Auftrag | Mittel | von bis |
|---|---:|---|---|---|---:|---|
| Mühle | 10,1 | 8,6 bis 12,7 | | Der alte Sauerteig | 6,8 | 5,7 bis 8,2 |
| Archiv | 11,2 | 9,4 bis 14,9 | | Der Brennholzeintreiber | 6,8 | 6,2 bis 7,8 |
| Glockenturm | 10,7 | 9,1 bis 14,1 | | Umzug mit Büchern | 9,5 | 8,1 bis 11,8 |
| Badehaus | 9,6 | 8,3 bis 12,1 | | Die Nacht im Färberviertel | 9,0 | 7,4 bis 12,8 |
| Bootshaus | 9,5 | 8,5 bis 10,7 | | Heißes Wasser für alle | 9,3 | 7,0 bis 14,6 |
| Kettenschmiede | 10,4 | 8,2 bis 12,9 | | Zum vierten Mal dieselben drei | 8,2 | 6,9 bis 10,6 |
| Köhlerhütte | 10,5 | 8,8 bis 12,4 | | Ragnas elf Glieder | 7,1 | 6,1 bis 8,7 |
| Jägerhaus | 8,5 | 7,5 bis 10,5 | | Finns Holztiere | 7,5 | 6,2 bis 10,5 |

- **Gesamt:** 145 Minuten im Lauf und 4 Minuten Zuflucht je Lauf, zusammen **3,5 Stunden**. Der Schattenläufer braucht 3,1, der Wächter 4,2.
- **Gewonnen:** 64 von 64 Läufen, ein Sturz.
- **Im Mittel** liegt jeder Auftrag zwischen 6 und 12 Minuten. Der Wächter kommt bei acht Aufträgen darüber, am weitesten im Archiv mit 14,9, der Schattenläufer beim Sauerteig knapp darunter.
- **In Gruppen** (Bot, gleiche Helden, ohne Begleiter): alle 16 Aufträge zu zweit und zu viert gewonnen, Archiv und Köhlerhütte auch zu dritt, 2 bis 4 Botminuten. Dafür musste der Bot lernen, Lampen und Blasebälge selbst zu bedienen; vorher tat das nur der Begleiter.
- **Zeichenkosten** (iPhone, `kosten.mjs --orte auftrag:…`): höchstens 115 Zeichenaufrufe und 213.000 Dreiecke, zu viert im dichtesten Kampf (Sauerteig). Erlaubt sind 150 und 250.000. In den acht Räumen hinter den Türen sind es allein höchstens 52 und 79.000.

## Geprüft
- **Im Browser ganz durchgespielt** mit `e2e/kapitellauf.mjs --kapitel doors`: hoch (393x852, Schattenläufer) und quer (852x393, Wächter), jeweils von Reesas Bitte bis zu Jorids Gespräch, samt Neuladen in der Zuflucht und mitten im Lauf. Die Helden tragen dort zufällige seltene Ausrüstung statt erspielter und verloren drei beziehungsweise einen Lauf. Nach einer Niederlage hilft das Werkzeug mit Unverwundbarkeit, über die Schwierigkeit sagen diese Läufe also nichts.
- **Dabei gefunden und behoben:** Begleiter kündigten beim Betreten den alten Gebietsboss an, jetzt hat jeder Auftrag seinen eigenen ersten Satz. Die Liste erfüllter freier Aufträge stand nach dem Laden in anderer Reihenfolge. Wer als Gast das Jägerhaus sah, hätte sein eigenes Kapitel sofort abgeschlossen.
- **Meldungen des Prüflaufs, die keine Fehler sind:** „liegt übereinander“ und „ragt hinaus“ betreffen Gunnars Buch, wenn seine Liste unter Kopfzeile oder Angebot gescrollt ist.
- **Gemeinsam über den echten Dienst** (`VITE_ETAPPEN=2 node e2e/kapitel-gemeinsam.mjs --nur doors_mill,doors_bath,doors_lodge`): Dazukommen mitten im Lauf mit späterem Neuladen (Mühle, Badehaus), Gastgeber geht (Mühle, Badehaus, Jägerhaus), zu viert mit vier verschiedenen Ständen und abgerissener Leitung (Jägerhaus). Keine Befunde.
- **Alle acht Türen zu zweit auf freien Expeditionen** (`e2e/tueren_koop.mjs`, ohne Kapitel): gleiche Regel bei beiden, Neuladen mitten im Kampf, gemeinsam hinaus. So bleibt auch der alte Weg geprüft.
- **Jede Tür einzeln über die Touch-Oberfläche** (`e2e/tueren.mjs`, hochkant): auftauen, Regel, beide Phasen, Falle, Portal im Raum. Alle acht bestanden.
- **Bilder:** alle Räume der 16 Karten, alle acht Wärterkämpfe hoch und quer, Gunnars Buch und die acht Ecken in der Zuflucht.
- **Ausgeschaltet und spätere Etappen:** `tests/stages.positions.test.ts` in allen neun Stellungen, `tests/stages.doors.off.test.ts` und `e2e/etappen.mjs`.
- **Karten:** Browser und Server bauen dieselben (`e2e/karten-gleich.mjs` in der CI); der gebaute Kartenhelfer liefert bei allen 149 Aufträgen dieselbe Karte wie der Server.
- **Eigene Tests:** `tests/stages.doorschapter.test.ts`.

## Offen
- Gemessen wurde mit Bots, noch kein Mensch hat das Kapitel gespielt. Die Zeiten sind Schätzungen, je Klasse nur ein Startwert.
- Manche Ansagen eines Ablaufs („… rennt davon!“) meldet das Spiel zweimal hintereinander. Das ist in allen Kapiteln so und hier nicht geändert, weil sich außerhalb der Etappe nichts ändern darf.
- Eigene Klänge fehlen noch, die Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6.

## Vorschlag für die Patchnotes (erst mit Etappe 2)
- Neues Kapitel: Acht vereiste Türen, 14 Menschen dahinter und 16 Aufträge auf eigenen Karten.
- Gunnars Buch hängt am Portal: Nach der Mühle sucht ihr euch aus, wen ihr als Nächstes rettet.
- Hinter jeder Tür gilt eine eigene Regel, und schon auf dem Weg seht ihr sie zum ersten Mal.
- Wer gerettet ist, zieht in die Zuflucht und hilft euch bei den nächsten Türen.
- Die letzte Zeile im Buch ist geschwärzt. Lesbar wird sie nur mit Linns Laterne.
