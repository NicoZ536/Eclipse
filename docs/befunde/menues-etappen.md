# Menüs mit allen acht Etappen

Geprüft auf `claude/eclipse-q-stationen` mit `VITE_ETAPPEN=alle`, einem weit gespielten Wächter (Level 34, elf Gebiete, alle Rohstoffe, elf Kettenglieder) und Zwischenständen (sechs Gebiete, fünf Glieder, leere Kasse). Im Spiel bleiben die Etappen aus (`RELEASED = 0`).

## Umfang
41 Ansichten (`src/ui/dev/scenes/late.mjs`):
- Reisekarte mit elf Gebieten und zwei Zwischenständen, jedes neue Gebiet gewählt, verschlossene Gebiete, Kette des Tages, früher Morgen
- Gebietskarte in den sechs neuen Gebieten, ganz entdeckt
- Archiv: Lehren, Schriften, Geschichte, Bestien (91 Wesen, auch das Ende der Liste)
- Heiligtum und Tausch mit dreizehn Rohstoffen, Händler und Waage, Schmiede und Herstellen, Trainingsplatz
- Hafen: Boot, Mahlzeit, ohne Gold. Jagdbrett: Hauptleute, leere Plätze, Aufträge, angenommen
- Ziele und Gepäck

| Gerät | Größe | normale Schrift | große Schrift (1,3) |
|---|---|---|---|
| Telefon quer | 852 × 393 | ja | ja |
| Telefon hochkant, kurz | 393 × 660 | ja | ja |
| Telefon hochkant | 393 × 852 | ja | nein, siehe unten |
| Tablet hochkant | 820 × 1180 | ja | ja |
| PC | 1280 × 720 | ja | ja |

Jede Ansicht wurde fotografiert und angesehen. Dazu misst `MORE=1 node src/ui/dev/shots.mjs` überlagerte und hinausragende Teile, abgeschnittene Schrift und Tippflächen unter 44 Punkten.

## Umgestellt
**Jagdbrett** und **Hafen** hatten noch den alten Fensterrahmen. Sie stehen jetzt auf derselben Bühne wie Archiv, Heiligtum, Händler, Schmiede und Trainingsplatz: Bild und Person, Liste, Blatt mit fester Taste.
- Jorid steht neben ihrem Brett und spricht über das, was gerade hängt. Ihr Bildnis stammt aus der Figur des Spiels, das Brett ist neu gezeichnet.
- Im Hafen bleibt das Bild vom Alten Steg, dazu Swantje und Onno. Boot und Küche sind eine Liste; die Taste steht immer im Bild. Vorher lag sie quer auf dem Telefon unter dem Rand.

## Fehler und Behebung
Je Zeile steht ein Test in `tests/ui.stations.test.ts`.

| Wo | Fehler | Behebung |
|---|---|---|
| Jagdbrett, Aufträge | Liste ganz ohne Gestaltung, die Regeln waren beim Umbau der Stationen gelöscht worden | gemeinsame Listenzeile; der Test meldet künftig jede Klasse ohne Regel |
| Reisekarte, PC und Tablet | „Als Nächstes“ schob den Namen auf das Gebiet darunter | Fähnchen steht über dem Namen |
| Reisekarte, PC und Tablet | Stufe unter „Die Wüste am Leuchtturm“ abgeschnitten | mehr Wasser am unteren Rand |
| Reisekarte, Telefon | Schild des gewählten Orts am Rand abgeschnitten | Ort rollt samt Schild ins Bild |
| Reisekarte, große Schrift | Stufen und „Die Letzte Glut“ lagen auf Nachbarn | Schrift wächst höchstens mit der Karte |
| Portal, Tablet | Schwierigkeit nur 41 Punkte hoch | 44 Punkte |
| Portal, Telefon | „Morgenbernstein“ und „Glockenmessing“ liefen über den Rand | Spalten richten sich nach dem Wort, bei großer Schrift wird getrennt |
| Gebietskarte, quer | Namen am oberen und unteren Rand abgeschnitten | Karte zoomt weit genug heraus |
| Gebietskarte | lange Bossnamen ragten hinaus, Namen lagen unter Auftragszeichen, Zettel oder Tasten | Schilder werden gemessen und weichen aus |
| Gebietskarte, Nebelmeer, PC | Legende lag auf dem Auftragszettel | Legende bekommt nur den freien Platz und rollt |
| Gebietskarte, Tablet | Karte quadratisch in der Mitte, zur Hälfte von Zetteln verdeckt; Klapptaste 38 Punkte | ganze Höhe, Legende zu, Taste 44 Punkte |
| Gebietskarte hochkant, große Schrift | „Die Unterstadt von Valtheris“ abgeschnitten | Titel passt sich der Breite an |
| Hafen hochkant | nur ein Kreuz in der Leiste | „Schließen“ wie bei der Karte |
| Hafen, PC mit großer Schrift | „Bootsbauerin“ ragte in die Liste | Beruf steht unter dem Namen |
| Tausch quer, große Schrift | „Tauschen“ lag auf der Liste | Tasten brechen um |
| Bestiarium quer, große Schrift | „Vogelscheuche“ unter „Schließen“ | Name wird getrennt |
| Archiv, Schmiede quer, große Schrift | „Ausbau“ nicht zu sehen | Vorrat weicht, er steht bei den Kosten |
| Archiv, Schmiede, Trainingsplatz, Jagdbrett, Gepäck, Tablet | Reiter abgeschnitten | Zeichen, Vorrat und Zählmarken weichen |
| Trainingsplatz hochkant, große Schrift | Vorrat ragte hinaus | Titel passt sich an |
| Herstellen, Tablet mit großer Schrift | „noch ein glühender Rohling“ abgeschnitten | Zeile bricht um |
| Ziele, Tablet mit großer Schrift | rechte Spalte lief aus dem Fenster, Arten nur 38 Punkte hoch | Spalte hält ihre Breite, 44 Punkte |

## Bewusst so
- Die Gebietskarte zeigt nur Namen, die Platz haben, wichtige zuerst. Mit großer Schrift auf dem Telefon sind das beim ersten Blick wenige; beim Vergrößern kommen die übrigen dazu.
- Das Bestiarium führt 56 gewöhnliche Gegner in einer Gruppe. Das ist lang, aber lesbar; eine Teilung nach Gebiet wäre ein eigener Wunsch.
- Die Messung meldet auf der Reisekarte des Telefons weiter Orte „außerhalb“ und „übereinander“. Die Karte rollt dort unter Kopf und Blatt; auf den Bildern liegt nichts übereinander.

## Nicht geprüft
- Echte Geräte: Alles lief in Chromium mit nachgestellten Größen und sicherem Bereich, nicht in Safari auf einem iPhone.
- 393 × 852 mit großer Schrift: nicht fotografiert. Es ist gleich breit wie 393 × 660 und höher.
- Tablet quer.
