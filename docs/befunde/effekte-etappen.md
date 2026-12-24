# Kampfeffekte der Etappen

Durchgesehen: alle Bosse, Hauptleute, Gegner und Fähigkeiten der acht Etappen (`VITE_ETAPPEN=alle`), je Angriff sechs Augenblicke: halbes Ausholen, kurz vor dem Schlag, Schlag, 0,1 s, 0,3 s und 0,7 s danach, dazu Auftritt, Wandlung und Tod. Zufall und Uhr stehen fest, vorher und nachher zeigen denselben Augenblick.

Maßstab: klare Vorwarnung, spürbarer Treffer, passender Nachklang (`docs/GRAFIKSTIL.md`). Rot bleibt der Gefahrenfläche am Boden vorbehalten.

## Befund

| Nr. | Mangel | Betroffen | Stand |
| --- | --- | --- | --- |
| 1 | Auftritt und Wandlung leihen sich die schwarze Sonne mit violetten Ranken von den alten Bossen. Ein Ausrufer, ein Netzmeister und eine Trommel haben damit nichts zu tun | 17 Bosse; bei den zwei Schmieden nur der Auftritt | neu: eigener Handgriff, dann stampft er auf, und sein Stoff läuft durch den Raum |
| 2 | Tod: Licht bricht heraus, schwarze Sonne zerspringt, bei jedem gleich | 19 Bosse | neu: Aufprall, dann bleibt liegen, was zu ihm gehört (Zettel, Hammer, Ketten, Planken) |
| 3 | Angriffe ohne angekündigte Fläche (Würfe, Rufe, Bodenangriffe): Beim Ausholen ist außer der Haltung fast nichts zu sehen | 50 Fähigkeiten der 19 Bosse, viele kleine Gegner | neu: Ringe laufen auf die Figur zu, der eigene Stoff sammelt sich an Hand oder Waffe |
| 4 | Schwung, Stoß und Schlag aus dem allgemeinen Vorrat: gleicher Bogen, gleiche graue Steine | 19 Bosse | neu: je Fähigkeit ein eigenes Rezept in der wahren Trefferfläche |
| 5 | Zauberzeichen und violette oder türkise Lichtsäule beim Auslösen, auch bei Leuten ohne Magie | Osric, Wenzel, Runa, Gesche, Veit, Hanno | neu: Schall, Papier, Nebel, Glas |
| 6 | Der namenlose Bodenschlag nimmt das Element: Runas Nebelschritt sticht als violetter Stachelkranz | Osric, Gesche, Harm, Runa | neu: Pflaster und Akten, Messingklang, Deckplanken, Nebel mit Klingenstrichen |
| 7 | Nachschub, Fahnen und Fläschchen steigen aus violetten Schattenstacheln | alle neuen Gegner und Aufbauten | neu: Wasser, Erde, Sand, Holz, Tuch |
| 8 | Lücken in sonst eigenen Reihen | Mechthild (Weberschiffchen, Fadenbahnen), Albrecht (Ruhe im Haus, Alle in eine Reihe, Blind um sich schlagen) | neu |
| 9 | Kleine Gegner treffen alle gleich | 43 Arten | neu: eine Zeile Stoff je Gegner, gezeichnet an der wahren Trefferfläche |

Schon vorher in Ordnung und unverändert: Edda, Halvar, die acht Türwärter, Kasimir, Nesrin, die Wandlung der Schmiede, dazu die benannten Einschläge (Glockenschlag, Tor, Sprengfass, Ankerzug und die übrigen).

## Was die Bosse jetzt unterscheidet

| Boss | Ausholen und Schlag | Auftritt, Wandlung, Ende |
| --- | --- | --- |
| Osric | Akten und Siegel fliegen, Schlüssel klirren; „Ruhe im Saal!“ mit drei Schlägen, danach steht der Staub still | klopft dreimal; Pflaster und Akten; Hammer und Schlüssel bleiben |
| Wenzel | Glockenringe, Zettel, Putz rieselt schon beim Ausholen | läutet sich ein; Zettel und Putz; Blätter sinken |
| Runa | Nebel kriecht aus dem Mantel, Klinge blitzt, Zeigestrich beim Befehl | Nebel reißt auf; Sterne aus Klingenstrichen; Nebel zieht ab |
| Sönke | Netz kreist tropfend über dem Kopf, Blei fliegt mit | Netzwürfe; Wassersäulen und Tang; Bleigewichte |
| Gesche | Messingringe schwellen an, der Nebel zieht sich beim großen Schlag zusammen | zweimal läuten; Muscheln und Klang; drei Schläge verhallen |
| Harm | reißt Planken aus dem Deck, Splitter und Gischt | Axt ins Deck; Deck platzt auf; Planken |
| Frauke, Arnulf | Hammerkopf glüht, Kette strafft sich in der Faust, Funken | Hammerschläge; (Wandlung wie bisher); Kettenglieder |
| Alma, Bodo, Selma | brennende Lunte; kreisende Rostketten; klickende Winde und Rückstoß | Knallfrösche; Ketten springen; Armbrust und Bolzen |
| Hanno, Ottmar, Rurik | Spiegelblitze; Suppe, Pelz und Käse; schnalzende Leinen | Spiegel um ihn; Pelz platzt; Leinen |
| Tjark, Imke, Gerlind | schlägt sich den Takt; Flusswasser; flatterndes Tuch | Trommelwirbel; Wassersäulen; Fahne bleibt stehen |
| Baldur, Veit | knarrendes Tor; Tropfen und Binden | Schild auf Stein; Bretter; Medizin und Binden |

Hannos Spiegelbilder benutzen dieselben Rezepte und Schritte wie er: Am Effekt lässt er sich nicht erkennen (Test).

## Lesbarkeit

- Der Stoff liegt am Rand der Fläche oder über der Figur, nicht auf ihr. Bögen und Wellen leben 0,3 bis 0,5 s.
- Alles hängt an der laufenden Aktion: Kälte verlangsamt den Effekt mit, ein Abbruch streicht ihn.
- Nur Angriffe ohne eigene Fläche bekommen Ringe. Wo Rot am Boden steht, kommt kein zweites Zeichen dazu.
- Zu viert: Kleine Gegner zeichnen höchstens vier Angriffe je Fünftelsekunde.
- Handy (852 × 393) angesehen: @HANDY@

## Aufwand

@KOSTEN@

Kein neuer Zeichenstapel, keine neue Textur; die festen Vorräte (Körper, Formen, Teilchen) sind unverändert. `tests/bosses.f.test.ts` hält fest, dass kein Angriff mehr Teilchen je Sekunde verlangt als der teuerste der Türwärter, dass kein Körper verloren geht und jede Lage eine Zahl ist.

## Bilder

Je Angriff erst vorher, dann nachher.

@BILDER@

## Offen

- Der violette Ring unter den Bossen ist das Bosszeichen des ganzen Spiels und bleibt.
- Treffer am Helden färben sich weiter nach dem Element der Fähigkeit. Runas Angriffe tragen in der Simulation „Schatten“, ihr Treffer am Helden bleibt deshalb violett.
- Alle Bilder kommen aus dem Softwarerenderer; Bildrate auf echten Geräten ist damit nicht gemessen.
