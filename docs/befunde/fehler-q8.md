# Fehlersuche in Bewegung (Paket Q8)

Zweig `claude/fehlersuche-q8`, Ausgangsstand `7463d3ce` (Fassung 101). Auf echten Geräten ist nichts geprüft: alle Bilder stammen aus Chromium (Software-Grafik SwiftShader) und WebKitGTK, dem Kern von Safari (ebenfalls ohne Grafikchip).

## Funde, alle behoben

Alle Funde betreffen Fassung 101; Nr. 11 hatte ich unterwegs selbst vergrößert.

| Nr. | Wo | Was man sah | Ursache | Korrektur | Nachweis |
|---|---|---|---|---|---|
| 1 | Überall beim Gehen | Dunkle Kreuze und kurze Striche blitzten für ein Bild auf: Platten, Pilze, Halmspitzen | Was schmaler ist als ein Bildpunkt, trifft er mal und mal nicht. Die Tuschekontur machte aus einem einzelnen Treffer drei bis fünf dunkle Punkte | Ein vereinzelter Treffer trägt keine Linie mehr. Fugen, Kanten und Halme behalten ihre genau (`post.ts`) | `render.rechenarbeit.test.ts` |
| 2 | Alle Gebiete mit Wetter oder Nebel, zu Beginn und Ende jedes Kampfes | Laub, Regen, Asche, Glut und Schleier wurden quer durchs Bild gerissen | Weg im Wind = Laufzeit × Windstärke. Ändert sich die Stärke, springt der Weg nach zehn Minuten um Hunderte Meter | Der Weg wird aufsummiert (`weather.ts`) | `render.wetter.test.ts` |
| 3 | Schrein, verfluchter Schrein beim Benutzen | Die Kugel wirbelte: nach zehn Minuten rund 46 und 72 Umdrehungen in gut einer Sekunde | derselbe Rechenfehler beim Winkel | aufsummiert (`objects/kinds.ts`) | `figures.turning.test.ts` |
| 4 | Nebelsängerin, Ertrunkenes Orakel, Rabenjäger, Mechthild, Edda, Albrecht, Herz der Eclipse, Glaskäfer, Hakon, Glockenträger | Schwaden, Scherben, Rabe, Netz, Glocken sprangen beim Wechsel von Phase oder Bewegung | dasselbe | Helfer `figures/anim/turning.ts` | derselbe Test |
| 5 | Unterstadt, Valtheris, Nebelsee | Dunkle senkrechte Striche im Gelände, die beim Gehen aufblitzten | Feine und grobe Geländekacheln (1,25 m neben 2 m) hatten keine gemeinsamen Eckpunkte, zwischen ihnen klafften Spalten | Ineinanderliegende Raster 1,25 / 2,5 / 5 m, Randpunkte genau auf der groben Kante (`ground.ts`). Den Rest schließt Nr. 15 | `render.gelaende.test.ts` |
| 6 | Obere Bildecken in allen Gebieten | Schatten fehlten dort und sprangen beim Gehen ins Bild | Der Ausschnitt der Schattenkarte lag um den Helden statt um das Bild | `sunFrame.ts` misst den sichtbaren Boden. Damit die Last nicht steigt, entscheidet die Auswahl je Ding genauer, ob sein Schatten ins Bild reicht (`gate.ts`, `sieve.ts`, `propField.ts`, `shadowPass.ts`) | `render.sonnenausschnitt.test.ts`, `render.netzlast.test.ts` |
| 7 | Seelenrufer, Arkanist in jedem Kampf | Seelenlichter und Runentafeln sprangen in einem Bild bis 1,9 m auf die andere Seite, sobald ein Zauber begann; bei Zauber auf Zauber bis 0,5 m | Ihre Lage hing an der Blickrichtung, die beim Zielen sofort umspringt. Der Leib dreht sich in etwa fünf Bildern nach | Sie drehen sich mit dem Leib (`ExtraCtx.lag`); der Zauberanteil hat ein Höchsttempo (`gliding`) | `figures.ruckfrei.test.ts` |
| 8 | Alle Zweibeiner und Vierbeiner, die sich im Lauf herumwerfen | Ein Fuß in der Luft sprang in einem Bild bis 1,2 m auf die andere Seite | Der Versatz schwingender Füße wurde beim Drehen nicht mitgedreht (stehende schon) | `feet.ts` dreht alles Gemerkte mit; am Ende der Schwungphase setzt ein Fuß auf, wo er ist, statt den Rest in einem Bild zu holen | derselbe Test |
| 9 | Alle Gegner beim Auftauen | Arme und Beine rissen in einem Bild bis 0,95 m herum | Im Eis stand die Haltung, das gemerkte Tempo fiel aber auf null. Beim Auftauen galt schlagartig der Stand | Im Eis steht auch das Tempo (`figure.ts`) | derselbe Test |
| 10 | Zelte in der Zuflucht, im Prolog und in allen Lagern; Wüstenzelte, Falltür, Mühlstein und Hammerplatz | Der Zeltboden flackerte von Bild zu Bild zwischen dunkel und hell, in rechteckigen Flecken | Dinge stehen 3 cm tief im Boden, der Zeltboden war genau 3 cm hoch: beide Flächen lagen exakt aufeinander. In den groben Detailstufen sanken auch etwas höhere Platten dorthin | Diese Böden liegen 2 bis 4,5 cm höher, in jeder Detailstufe über dem Gelände | `render.bodenbuendig.test.ts` prüft alle Dinge in allen drei Stufen (Häuser der Zuflucht ausgenommen, siehe unten) |
| 11 | Baumkronen am unteren Bildrand, vor allem im Nebelsee | Eine Schattenkante wanderte beim Gehen durchs Laub | Kronen ragen ins Bild, obwohl ihr Fuß darunter steht; der Schattenausschnitt maß nur den Boden. Meine Korrektur Nr. 6 hatte ihn dort noch enger gemacht | Der Ausschnitt deckt auch 8 m Höhe | `render.sonnenausschnitt.test.ts` |
| 12 | Priel-Aal | Der Leib rückte beim Hervorbrechen und Kriechen ruckweise nach, bis 0,76 m | Je nach Halslänge setzte der Leib ein ganzes Glied weiter vorn oder hinten an | Er setzt auch mitten in einem Glied an (`enemies_e_eel.ts`) | `figures.ruckfrei.test.ts` |
| 13 | Ankerträger, Irrlichtfischer, Nebelsängerin | Die Ankerkette sprang bis 7 m, die Angelschnur bis 6,5 m, Nebelschwaden fielen sichtbar herunter | Ohne Meldung der Lage galten feste 4 m; lose und gespannte Kette waren zwei Bilder ohne Übergang; Schwaden begannen unten neu, ohne zu vergehen | Kette bleibt am Anker und kommt so schnell zurück, wie er fliegt; Schnur gleitet zum Köder; Schwaden lösen sich oben auf | derselbe Test (Kette), sonst Messung mit `zittern.mjs` |
| 14 | Gedeckter Tisch im Wald (beide Kerne), Tafel in Sanctum; dieselbe Bauart haben Segel, Boote, Banner, Regale | Das Tischtuch wechselte beim Ausweichen von Bild zu Bild zwischen hell und schattengrau, oft dreieckig begrenzt | Vorder- und Rückseite dünner Dinge liegen in derselben Ebene, in den groben Stufen auch die eines 1,5 cm dicken Tuchs. Die Rückseite steht im eigenen Schatten; bei gleicher Tiefe gewann mal die eine, mal die andere | Was sich von der Kamera abwendet, rückt im Shader 4 mm nach hinten, ohne seinen Ort im Bild zu ändern (`world.ts`, `BACK_GLSL`) | `render.rueckseite.test.ts`; beide Stellen danach ohne Fund |
| 15 | Zuflucht, Naht bei z = 60 auf gut 10 m Länge (beide Kerne), denkbar an jeder Naht zwischen feinem und grobem Gelände | Beim Gehen blitzten schwarze Flecken von wenigen Bildpunkten im Boden auf | Rest von Nr. 5: Die Punkte der feinen Kante liegen auf der groben, gerundet wird trotzdem verschieden. Meine erste Abhilfe, eine senkrechte Schürze, lag im Bild unter der Kante statt auf der Ritze | Eine flache Lasche greift 30 cm weit knapp unter die Nachbarkachel (`ground.ts`) | `render.gelaende.test.ts`; Lochsuche in der Zuflucht und allen elf Gebieten, siehe unten |
| 16 | Tische, Portal, Leuchtturm, kalte Esse, Badewanne | Helle Flächen lagen ganz oder in Stücken im Schatten, den nichts warf | Das vergröberte Schattennetz mittelt Punkte und ragte damit bis zu einigen Zentimetern über die sichtbare Fläche: Das Ding beschattete sich selbst | Zusammengefasste Punkte nehmen den tiefsten statt den mittleren Wert (`simplify.ts`). Falsch beschattete Fläche über alle Dinge 38,5 → 20,2 m² | `render.schattennetz.test.ts` |
| 17 | Sockel im Badehaus | Das türkise Sternmosaik fehlte von nahem und flackerte in der Ferne auf | Es lag 2 mm unter der Scheibe, die es zieren soll | Scheibe tiefer, Stern darüber (`doors2.ts`) | `render.rueckseite.test.ts`, im Bild geprüft |
| 18 | Alle Gebiete mit Wetter; gesehen in der Zitadelle (Safari-Kern) | Ein farbiger Strahl stand von einem Bild aufs nächste quer über dem Abgrund und wanderte mit | Der Shader entschied je Ecke, ob ein Teilchen ausgeblendet ist, und legte ausgeblendete Ecken 99 m unter die Karte. Am Rand des Wetterbereichs traf das nur einige der vier Ecken: Das Teilchen wurde zum Strahl gezogen | Das ganze Teilchen blendet aus (`weather.ts`) | `render.wetter.test.ts`; Stelle danach ohne Fund |

Alle genannten Tests scheitern auf dem alten Stand, soweit sie das Verhalten prüfen; einzeln gegengeprüft.

## Werkzeuge

- `e2e/bewegung.mjs` geht Karten ab, rechnet aus je drei Bildern die Kamerabewegung heraus (über die echte Entfernung jedes Bildpunkts) und legt einen Bogen mit den auffälligsten Stellen an, vergrößert, je drei Bilder nebeneinander. Gangarten, Zoom, Geräte, Hallen, Aufträge, freie Karten, beide Browserkerne.
- `e2e/zittern.mjs` spielt Kämpfe Bild für Bild und sucht je Knochen Sprünge, die es davor und danach nicht gibt, gegen die Figur und gegen die Welt zugleich.

## Geprüfte Strecken

Je Ort fünf aufeinanderfolgende Bilder, bis zu zehn Orte je Karte. Gezählt ist nur, was ich als Bogen vergrößert angesehen habe.

| Gangart | iPhone, Chromium | iPhone, Safari-Kern | PC 1600 × 900 |
|---|---|---|---|
| Rennen | woods, valtheris, sanctum, ashlands, citadel, frostcrown, lightsands, skychain, undercity, morningland, Zuflucht, Prolog, freie Karte `woods@5` | alle elf Gebiete, Zuflucht, Prolog | Chromium: woods, valtheris, sanctum, citadel, frostcrown, mistsea, Zuflucht. Safari-Kern: woods, ashlands, lightsands, skychain, undercity, morningland, Zuflucht |
| Gehen | woods, sanctum, ashlands, lightsands, morningland | valtheris, citadel, mistsea, undercity, Zuflucht | – |
| Ausweichen | – | woods, ashlands, frostcrown, skychain, Auftragskarte `woods_fog` | – |
| Zoomen | woods, ashlands, lightsands, mistsea, undercity, Zuflucht | valtheris, sanctum, frostcrown, skychain, morningland, Zuflucht | – |
| Hallen, Rennen | Mühle, Archiv, Glockenturm, Bootshaus, Kettenschmiede, Brennofen, Jagdhütte | Mühle, Badehaus | – |

- **Löcher im Boden:** in der Zuflucht 30, sonst 12 bis 18 Bilder je Gebiet, gesucht nach Bildpunkten, deren Entfernung nicht zur Umgebung passt. Zehn Gebiete: 0. Zuflucht: 2 und Skychain: 1 einzelner Bildpunkt, jeweils an einer Kante (nicht weiter verfolgt).
- **Bosskämpfe** (Chromium, iPhone, volle Gruppe): woods, valtheris, sanctum, ashlands, citadel, frostcrown, je vier Zeitpunkte mit acht Bildern im Abstand von 4 Simulationsschritten, im Ausschnitt vergrößert. Keine Sprünge außer den gewollten Ortswechseln. Dazu `zittern.mjs` für alle elf Bosse und die Gegner aus sechs Gebieten.
- **Filme** (`laterne`, `k_woods`, `k_valtheris`): je vier Zeitpunkte mit vier Standbildern im Abstand von 33 ms. Kein Flackern der Kulissen oder Figuren.

## Bewusst so, kein Fehler

- Spiegelung der Sonne im Wasser und ihre goldenen Strahlen im Abgrund wandern mit dem Blick.
- Regen, Schnee, Laub, Asche und Glut verschieben sich gegen den Boden, weil sie in der Höhe schweben.
- Striche und Lücken im Sichtfenster vor Figuren bewegen sich mit ihm.
- Ortswechsel von Bossen (Herz der Eclipse, Orakel) und schnelle Hiebe.
- Auf SwiftShader, der Software-Grafik der Prüfumgebung, erscheinen in der Mühle dunkle Nadelstiche an verdeckten Kanten: 494 Stellen gegen 10 im Safari-Kern. Daran habe ich nichts geändert.
- Im Standbild-Werkzeug der Filme steht der Reif über dem Helm jedes Mal anders, auch viermal zum selben Zeitpunkt. Es spult jedes Bild neu vor; im laufenden Film habe ich das nicht geprüft.

## Kleine Reste, nicht behoben

- Linien von einem Bildpunkt Breite (Kontur, Lichtkante) rasten beim Gehen auf das nächste Pixel ein und laufen dabei kurz entlang der Kante. An manchen Kanten an der Schwelle fehlt ein Stück für ein Bild, gesehen etwa bei Plankenstegen in Mistsea und an einer Kante in Morningland (172/149).
- Frostcrown, im Schnee unterhalb von 95/75,5 (Safari-Kern): Ein fast im Boden versunkenes Ding blitzt für ein Bild als dunkler Strich von etwa 7 × 2 Bildpunkten auf. Dieselbe Ursache: Seine waagerechte Kante trifft genau eine Pixelzeile.
- Beim Zoomen in der Zuflucht verschwinden auf einer Kiste einmalig zwei kleine dunkle Flecken, vermutlich beim Wechsel der Detailstufe.
- Alle 3600 s Laufzeit beginnt die Uhr der Shader neu: Dann springt alles, was nur an ihr hängt, einmal.
- Einige Häuser der Zuflucht haben Platten fast auf Bodenhöhe. Im Bild war kein Flackern zu finden; wegen P25 habe ich dort nichts geändert.

Kuschel, Gizmo und das Holzschild sind unverändert; an ihnen ist mir nichts aufgefallen, gezielt untersucht habe ich sie nicht.

## Leistung

`e2e/bildlast.mjs`, iPhone, mittlere Stufe, Dreiecke je Bild vorher und nachher. `kopie` und `listeWartet` sind überall 0, gerechnete Bildpunkte und Speicherverkehr gleich.

| Szene | vorher | nachher | Aufrufe |
|---|---|---|---|
| woods | 72 368 | 73 096 | 31 → 31 |
| lauf | 78 164 | 78 207 | 38 → 38 |
| feuer | 86 534 | 87 720 | 44 → 45 |
| hub | 126 323 | 127 489 | 63 → 64 |
| gefecht | 175 895 | 177 268 | 88 → 88 |
| boss:woods | 175 077 | 177 336 | 77 → 77 |
| boss:valtheris | 175 095 | 176 987 | 79 → 79 |
| gebiet:mistsea | 47 587 | 48 918 | 37 → 37 |

Das sind 0,1 bis 2,8 % mehr Dreiecke, fast alle im Schattendurchgang: Es sind die Schatten, die vorher in den oberen Ecken und unter Baumkronen fehlten (Nr. 6 und 11). Zeiten auf echten Geräten sind nicht gemessen.

Die Tabelle gilt für meinen Zweig vor dem Zusammenführen mit Fassung 102.

Die Prüfung auf einzelne Treffer (Nr. 1, `solo` und `prick` in `post.ts`) kostet Rechenarbeit im Schlussbild. Gemessen hat das die leitende Sitzung mit `bildlast.mjs --laufend`, Wald laufend, Befehle je Vierergruppe: Fassung 101 242, meine erste Fassung 314, nach ihrer Vereinfachung 273. Das sind noch rund 13 % mehr als in Fassung 101. Ich habe die Zahlen übernommen, nicht nachgemessen.

Die Korrekturen 14 und 18 rechnen nur je Eckpunkt, nicht je Bildpunkt. Wie viele Zentimeter ein Schattenpunkt vorher und nachher misst, ist nicht erhoben.

## Tests und Simulation

- `src/sim` ist unverändert. Die Umrisstabelle, mit der die Karten rechnen, ist gleich geblieben.
- Vollständiger Lauf mit dem Stand vor den letzten beiden Korrekturen: 14 661 bestanden, 2 gescheitert. Der erste (Umrisstabelle, Schrein) ist behoben und besteht. Mit dem Endstand liefen Darstellung, Figuren, Welt, Filme, Laden, App, Prolog und Modelle: 7025 bestanden, 2 gescheitert. Neben dem Ladetest war das `render.steps.test.ts` („warten nur, wenn zwischendurch jemand drankommt“), eine Zeitmessung, während daneben Browser liefen; allein besteht die Datei dreimal hintereinander. Danach ist Fassung 102 eingemischt; Typprüfung und Build laufen damit durch, der vollständige Testlauf ebenso: 14 674 bestanden, 9 übersprungen (so vorgesehen), keiner gescheitert.
- Der zweite scheitert schon in Fassung 101: `laden.test.ts`, „der Titel lädt nie mehr als Fassung 41“, Grenze 1500 kB. Fassung 101 lag bei 1503,2 kB, dieser Zweig bei 1503,9 kB. Ich habe die Grenze nicht angehoben. Mit Fassung 102 besteht er.
- Typprüfung und Build laufen durch.

## Nicht geprüft

- Echte Geräte, echte Grafikchips, Bildraten.
- Verspätet erscheinende Namen und Lebensanzeigen über Figuren: nur in den Bosskämpfen mitgesehen, nicht gemessen.
- Umhänge und Haare durch Körper: nur durch die vorhandenen Tests und die Sichtprüfung der Kämpfe abgedeckt.
- Ausweichen und Zoomen auf dem PC, Gehen auf dem PC, Ausweichen in den übrigen Gebieten.
- Kampfräume außerhalb der Bossarenen, die übrigen Filme, die übrigen Auftragskarten.
