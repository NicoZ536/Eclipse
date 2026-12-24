# Etappe 3: Das Jagdbrett, Prüfung

Zweig `claude/eclipse-l-pruefung`, Grundlage `claude/eclipse-j-inhalte` (gespielt auf `f9899fcf`, danach `9805c1a4` eingemischt). Gespielt mit Kapiteln und `VITE_ETAPPEN=3`, Held Level 22 bis 23 mit erspielter Ausrüstung: fünf Kapitel und Winterburg geschafft, Jorid gerade befreit. Die Etappe bleibt ausgeschaltet.

## Ergebnis
| Punkt | Ergebnis |
|---|---|
| Gespielt | hochkant (393 × 660), quer (852 × 393) und am PC (1280 × 720) mit echten Berührungen, Maus und Tasten: Rurik, Hanno und Doktor Veit bis zum Glied, Tjark und Alma teilweise. Kein Sturz, kein Fehler in der Konsole |
| Zu zweit | über den echten Spieldienst: Astra liest allein die erste Spur, Boreas kommt mitten in der Jagd dazu, verliert die Verbindung und kehrt zurück. Beide sehen denselben Stand und bekommen das Kettenglied (`e2e/jagd-zuzweit.mjs`) |
| Alle elf | 22 ganze Läufe in der Simulation, jeder Hauptmann allein und zu zweit: alle gewonnen, kein Sturz, kein Hänger |
| Wohin und warum | war die größte Schwäche, behoben (1 bis 5) |
| Vorwarnung | Jorids Rat steht am Brett, nach der zweiten Spur und spätestens kurz nach dem Auftritt des Hauptmanns |

Nicht gespielt, nur simuliert: Gerlind, Baldur, Imke, Bodo, Selma und Ottmar. Von den 24 Aufträgen habe ich „Kräuter gegen das Fieber“ und „Gutes Eisen“ gespielt; die übrigen prüfen die vorhandenen Tests je Regel.

## Behoben
1. **Nach Jorids Rettung schickte das Ziel in die falsche Richtung:** „Geht durch das Portal und besiegt die Bosse noch einmal.“ Von Jorid und dem Brett kein Wort. Jetzt nacheinander: „Sprecht mit Jorid, sie weiß etwas Neues“, „Wählt am Jagdbrett einen Hauptmann aus“, „Geht durch das Portal in die Verlorenen Wälder und jagt Rurik“.
2. **Der Wegweiser nannte verschlossene Gebiete.** Mit allen Etappen schickte er nach der Winterburg in die Unterstadt oder die Kette hinauf, obwohl beide noch zu waren. Betrifft auch Etappe 5 bis 8.
3. **Das Portal kannte die Jagd nicht** und schlug immer das neueste Gebiet vor. Jetzt ist das Gebiet der Jagd vorgewählt, trägt auf der Karte „Eure Jagd“ (oder „Euer Auftrag“) und nennt beides im Blatt daneben.
4. **Die Auftragsliste am Brett hatte keine Gestaltung mehr.** Beim Umbau der Gebäude waren ihre Stilregeln weggefallen, Titel und Namen klebten aneinander. Inzwischen hat Zweig `q-stationen` das Brett neu gebaut; dessen Fassung gilt, samt einem Test, der fehlende Stilregeln in allen Fenstern findet.
5. **Auf der großen Karte fehlte das Jagdziel.** Jetzt stehen dort Ziel, Stand von Jagd und Auftrag, gesehene Spuren und Fundstücke, samt Legende.
6. **„Das Lager ist ganz in der Nähe“ stimmte nicht:** Es lag im Test 40 bis 180 m entfernt, oft am anderen Ende. Die zweite Spur liegt jetzt im nächsten Raum vor dem Lager, und der Weg dorthin führt nie durchs Lager. Vorher standen in 5 von 22 Läufen Helden mitten im Kampf, bevor sie die Spur kannten.
7. **Jorids Rat erschien zugleich mit der Spur** und war kaum zu lesen. Jetzt kommt er 4,5 s später. Wer keine Spuren liest, hört ihn kurz nach dem Auftritt.
8. **„Der Kampf wird härter“ stand auf dem Bild, während der Hauptmann floh.** Die Zeile entfällt im Lager.
9. **Hauptleute fielen zu schnell** gegen erspielte Helden, im Versteck teils nach 4 s. Sie haben jetzt 60 % mehr Leben und das Level der Helden statt eines darunter. Mehr Level statt mehr Leben hatte Helden mit schwacher Ausrüstung überfordert.
10. Kleinigkeiten: Baldurs Fluchttext („kann man nicht übersehen“ statt „entgehen“); der Zettel sagt, dass ein ortsgebundener Auftrag nur in seinem Gebiet gilt; doppelter Block in `e2e/dienst.ts` entfernt.

## Kämpfe nach der Änderung
Sekunden im Lager und im Versteck, Laufbot, erspielte Ausrüstung. Ein Mensch braucht länger; Helden mit einfacher Ausrüstung brauchten 20 bis 110 s je Kampf und gewannen ebenfalls alle.

| Hauptmann | allein | zu zweit | | Hauptmann | allein | zu zweit |
|---|---:|---:|---|---|---:|---:|
| Rurik | 15 + 9 | 14 + 8 | | Alma | 26 + 23 | 25 + 22 |
| Gerlind | 14 + 6 | 18 + 10 | | Bodo | 19 + 21 | 24 + 21 |
| Baldur | 25 + 28 | 15 + 10 | | Selma | 27 + 25 | 20 + 20 |
| Tjark | 13 + 7 | 14 + 12 | | Hanno | 17 + 9 | 28 + 24 |
| Imke | 16 + 16 | 17 + 13 | | Ottmar | 23 + 14 | 17 + 16 |
| Veit | 10 + 6 | 12 + 13 | | | | |

## Abgleich mit dem Plan
Aus `docs/INHALTE.md` und `docs/JAGDBRETT.md` ist alles da: elf Hauptleute, acht Soldaten, 24 Aufträge aus acht Regeln, Spuren, Lager, Flucht, Versteck, Barren am Brett, Gespräche mit Jorid und Brannoc, acht Ziele, wählbare Jagd und wählbarer Auftrag je Expedition. Der zwölfte Hauptmann kommt wie geplant in Etappe 4. Gefehlt haben nur die Wege dorthin (1 bis 5).

## Wiederholung
Jeder Hauptmann hat eigene Regel, eigene Sätze und eigene Spuren, das trägt. Wiederholt wird der Rahmen: Elf Jagden heißen elf Läufe, und jeder endet erst mit dem Gebietsboss. Bei der Prüfung galt eine Heimkehr mit dem Glied noch als aufgegeben.

**Danach gebaut (Entscheidung der Leitung):** Mit dem Kettenglied öffnet sich im Versteck ein Portal. Es fragt „Heim mit dem Kettenglied“ oder „Weiter zum Boss“. Heim heißt: volle Beute, die Jagd zählt als Sieg, das Gebiet nicht, und ein offener Auftrag bleibt offen; das sagt das Portal vorher. Wer weitergeht und fällt, verliert wie bei jeder Niederlage. Zu mehreren gilt die Wahl für alle, wie an jedem Heimweg. Dazukommen darf man bis zum Boss. In Aufträgen eines Kapitels öffnet sich kein Portal (`src/sim/world/hunts/home.ts`, `tests/hunts.home.test.ts`).

## Vorschlag für die Patchnotes
- Neu: das Jagdbrett in der Zuflucht. Jorid zeichnet Hauptleute, ihr spürt sie auf.
- Elf Hauptleute in sechs Gebieten, jeder kämpft anders und flieht, wenn es eng wird.
- 24 Aufträge der Bewohner verändern euren ganzen Lauf, etwa ohne Tränke oder auf Zeit.
- Acht neue Gegner: Soldaten mit Schild, Armbrust, Trommel und Hunden.
- Portal und Karte zeigen, wohin Jagd und Auftrag führen.
