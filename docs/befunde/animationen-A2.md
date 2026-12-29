# Bewegungen A2: Arkanistin und Seelenrufer

Bogen vorher und nachher: `animationen-A2.jpg` (Arkanistin: Strahl, Frostnova, Flammenkreis, Kettenblitz, Riss der Leere; Seelenrufer: zweiter Stabschlag, Seelenfunke, Seelenbindung, Griff der Gräber, Requiem).

## Ausgangslage

Die Fähigkeiten zogen zufällig aus wenigen gemeinsamen Gesten des Waffenstils. Frostnova und Flammenkreis waren bildgleich, Geschosse, Riss und Kettenblitz teilten sich dieselben drei Würfe, Geisterwächter, Lebensrückgabe, Armee und Requiem dieselbe Beschwörung. Beide Klassen bewegten sich gleich.

## Bewegungsidee

**Arkanistin.** Gelernte, genaue Magie: Sie steht wie eine Fechterin, holt die Kraft gerade aus dem Boden durch die aufrechte Achse und führt sie auf Linien und Kreisen, jede Geste endet in einer klaren Schlusshaltung. Nur dem Feuer traut sie nicht, davon lehnt sie sich weg (laut ihrer Geschichte hat sie zweimal das Dach angezündet).

**Seelenrufer.** Eine Marionette an fremden Fäden: Etwas zieht, der Leib gibt nach, die Arme kommen zu spät und zu weit, der Kopf zuletzt, danach sackt er zusammen. Er befiehlt den Geistern nicht, er schöpft, bietet an, hebt, knotet und verbeugt sich.

## Was sich geändert hat

Neu sind `anim/casting.ts` (Baustein), `anim/casts_arcanist.ts` und `anim/casts_soulcaller.ts`. Haltungen stehen dort im Raum der Figur statt im Brustsystem. Der Baustein löst die Glieder voneinander: Hüfte und Brust fahren voraus, die Hände hängen zurück und schnellen kurz vor dem Auslösen. Die Spannung steht früh und kriecht weiter, danach fährt der Rückstoß durch den Leib.

| Handlung | Geste |
| --- | --- |
| Stab 1 bis 3, schwer | Fächerhieb; Rückschlag aus der Schulter in den tiefen Ausfall; Lanze wie ein Degenausfall; Strahl: senkt den Stab wie ein Geschütz und hält den eigenen Arm fest |
| Runenfokus 1 bis 4, schwer | liegende Acht: flach, von oben, von unten, Stoß mit beiden Händen; Runenring aus einer ganzen Drehung |
| Kristall 1 bis 3, schwer | gekegelt; aus der Hüfte gestoßen; über Kopf gewuchtet; zwischen den Händen zusammengeschlagen und verdreht |
| Arkane Geschosse | seitlicher Stand, fünf Rückstöße im Takt der fünf Geschosse |
| Frostnova / Flammenkreis | Stab senkrecht in den Boden, flache Hand drückt nach / flach über den Boden geschürft, hochgerissen, Arm vors Gesicht |
| Riss der Leere / Kettenblitz | hakt ein und zieht mit dem ganzen Gewicht nach hinten / Stab als Blitzableiter, zwei Finger aufs Ziel |
| Phasenschritt | faltet sich zusammen, schlägt am neuen Ort auf wie ein Fächer |
| Himmelsriss / Sternenfall | reißt den Himmel schräg herunter / stößt hinauf, greift den Stern und zieht ihn herab |
| Eclipse / Stillstand | schwebt, schließt die Hände bebend, lässt bei 0,8 s platzen / eine Drehung, die auf den Punkt abreißt |
| Seelenstab 1 bis 3, schwer | schwingt die Laterne auf; fällt ihr hinterher; stößt den queren Stab wie eine Tür; schüttet eine Woge aus und stolpert mit |
| Totem 1 bis 3, schwer | der Schädel schnappt zu; reißt ihn rückwärts; zieht ihn zu Boden; erst rasseln, dann rammen und verneigen |
| Fluchbuch 1 bis 3, schwer | Strich; Punkt; bläst zwei Seiten fort; nagelt den Namen auf die Seite |
| Seelenfunke / Lebensrückgabe | wirft die Seele auf wie einen Vogel / nimmt etwas vom Herzen und reicht es kniend |
| Geisterwächter / Seelenbindung | reißt etwas Schweres rücklings aus der Erde / kreuzt zwei Fäden und zieht den Knoten fest |
| Klagelied / Seelenbrunnen | wirft Kopf und Brust in den Schrei / gießt aus und rührt im Kreis |
| Griff der Gräber / Seelentausch | Klaue in den Grund, geballt heraufgewunden / reißt sich die Brust auf und bleibt hohl hängen |
| Armee / Requiem | völlig schlaff, dann vom Boden gerissen, zuletzt abgeschnitten / kniet, steht dann zum einzigen Mal aufrecht und singt |

**Schwebende Gegenstände.** Mit Scheibe, Kristall und Buch trägt der andere Arm die Geste, der Gegenstand bleibt aufrecht. Bei Scheibe und Kristall sammelt sich der Zauber jetzt am Gerät selbst statt an der leeren rechten Hand. Heben oder rammen Helden ihr Gerät (Sternenfall, Geisterwächter, Griff der Gräber), sitzt das Auslösen dort statt vor dem Bauch. Die Runentafeln stehen bei Scheibe und Kristall weiter hinten und verdecken Brust und Hand nicht mehr.

**Ruhe und Eigenheiten.** Je zwei neue Ruhegesten und eine Gefechtsregung. Ihr schießt ein Flämmchen aus der Hand, sie wedelt es aus und sieht sich um; sie streicht ihr Haar zurück; im Gefecht misst sie den Abstand. Er verbeugt sich vor jemand Unsichtbarem; ein Faden zieht ihn am Handgelenk hoch; im Gefecht lauscht er pendelnd. Mit dem Kristall hält ihre Hüfte jetzt gegen dessen Gewicht.

## Messwerte

| | vorher | nachher |
| --- | --- | --- |
| Höchsttempo gegen das Auslösen, Hüfte / Brust / Hand / Waffe (Median, ms) | −45 / −22 / −20 / −13 | −77 / −70 / −12 / −12 |
| Hüfte mindestens 15 ms vor der Hand | 22 von 45 | 34 von 45 |
| Übergänge aus Lauf, Rolle und Schlagkette (261): mittlerer größter Ruck | 53 rad/s | 45 rad/s |
| davon über 100 rad/s | 16 | 0 |
| Rechenzeit für 30 Figuren, bester Lauf: Stab / Kristall | 1,36 / 1,15 ms | 1,16 / 1,12 ms |
| Rechenzeit für 30 Figuren, bester Lauf: Seelenstab / Fluchbuch | 0,92 / 0,82 ms | 0,93 / 0,83 ms |

Die ersten beiden Zeilen messen nur den Schwung, von der größten Spannung bis 70 ms nach dem Auslösen. `schwung.mjs` meldet dagegen vorher wie nachher 21 von 45 Handlungen als auffällig, meist mit „Hüfte führt nicht“. Das liegt vor allem an seinem Messfenster: Es reicht 250 ms zurück und erfasst bei kurzen Zaubern das Ausholen mit.

## Angesehen

Alle 45 Handlungen in der Figurenvorschau um das Auslösen, dazu eine Auswahl von der Seite, von hinten, aus der Spielkamera und in Schritten von 1/60 s. Im laufenden Spiel 34 Bildfolgen mit angehaltener Uhr: je sechs Handlungen mit Runenfokus, Kristall, Seelenstab, Totem und Fluchbuch, vier mit dem Stab. Kristall, Seelenstab, Fluchbuch und Stab sah ich dort vor der letzten Nachstellung der Kraftkette an, danach nur noch in der Vorschau. Der volle Prüflauf besteht am Endstand: 2702 Prüfungen in 68 Dateien.

## Gemeinsame Dateien

- `figure.ts`, `dev.ts`, `people.ts`: Eigene Bewegungen werden je Klasse und Waffe geholt (`signatureOf`); für alle anderen Figuren bleibt es wie vorher.
- `model.ts`: neue freiwillige Angabe `core` für ein schwebendes Gerät.
- `arms.ts`: enthält nur noch die Schattensicheln, der Rest steht in den neuen Dateien.
- `stir.ts`: neue Regungen der zwei Klassen. `fx/recipes/casts.ts`: Auslösen am gehobenen Gerät, nur für Helden.
- `arcanist_head.ts`: Das Haar fällt schneller. Es stand nach schnellen Senkbewegungen als Platte hinter dem Kopf.

## Offen und ungeprüft

- Bei 11 von 45 Handlungen führt die Hüfte der Hand nicht um 15 ms voraus, vor allem bei sehr kurzen Zaubern (0,08 bis 0,14 s) und dort, wo beides absichtlich zusammenfällt.
- Hüfte und Brust fahren fast gleichzeitig; ein eigener Schritt für die Brust ist kaum messbar.
- Vorwarnzeiten von 0,09 bis 0,14 s sind fünf bis acht Bilder. Dort trägt die Haltung nach dem Auslösen die Erkennbarkeit, nicht das Ausholen.
- Das Haar der Arkanistin steht nach sehr schnellen Senkbewegungen (Kristall 3 und schwer) noch rund 0,1 s ab.
- Seelenstab und Fluchbuch maßen 1 bis 2 % über dem alten Stand. Die Läufe streuen stärker als das; belegt ist weder ein Mehraufwand noch sein Fehlen.
- Deckung, Parieren, Treffer, Sturz und Ausweichen dieser zwei Klassen sind unverändert (Paket A1). Beutewaffen sind mit den ersten vier Handlungen je Waffe geprüft, nicht mit allen Fähigkeiten.
- Nicht auf einem Telefon gesehen und nicht im Mehrspielermodus.
