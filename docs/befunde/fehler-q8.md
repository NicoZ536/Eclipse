@OFFEN@

# Fehlersuche in Bewegung (Paket Q8)

Zweig `claude/fehlersuche-q8`, Ausgangsstand `7463d3ce` (Fassung 101). Auf echten Geräten ist nichts geprüft: alle Bilder stammen aus Chromium (Software-Grafik SwiftShader) und WebKitGTK, dem Kern von Safari (ebenfalls ohne Grafikchip).

## Funde, alle behoben

Außer Nr. 11 (erst im Lauf dieser Arbeit vergrößert) betreffen alle Funde Fassung 101.

| Nr. | Wo | Was man sah | Ursache | Korrektur | Nachweis |
|---|---|---|---|---|---|
| 1 | Überall beim Gehen | Dunkle Kreuze und kurze Striche blitzten für ein Bild auf: Platten, Pilze, Halmspitzen | Was schmaler ist als ein Bildpunkt, trifft er mal und mal nicht. Die Tuschekontur machte aus einem einzelnen Treffer drei bis fünf dunkle Punkte | Ein vereinzelter Treffer trägt keine Linie mehr. Fugen, Kanten und Halme behalten ihre genau (`post.ts`) | `render.rechenarbeit.test.ts` |
| 2 | Alle Gebiete mit Wetter oder Nebel, zu Beginn und Ende jedes Kampfes | Laub, Regen, Asche, Glut und Schleier wurden quer durchs Bild gerissen | Weg im Wind = Laufzeit × Windstärke. Ändert sich die Stärke, springt der Weg nach zehn Minuten um Hunderte Meter | Der Weg wird aufsummiert (`weather.ts`) | `render.wetter.test.ts` |
| 3 | Schrein, verfluchter Schrein beim Benutzen | Die Kugel wirbelte: nach zehn Minuten rund 46 und 72 Umdrehungen in gut einer Sekunde | derselbe Rechenfehler beim Winkel | aufsummiert (`objects/kinds.ts`) | `figures.turning.test.ts` |
| 4 | Nebelsängerin, Ertrunkenes Orakel, Rabenjäger, Mechthild, Edda, Albrecht, Herz der Eclipse, Glaskäfer, Hakon, Glockenträger | Schwaden, Scherben, Rabe, Netz, Glocken sprangen beim Wechsel von Phase oder Bewegung | dasselbe | Helfer `figures/anim/turning.ts` | derselbe Test |
| 5 | Unterstadt, Valtheris, Nebelsee | Dunkle senkrechte Striche im Gelände, die beim Gehen aufblitzten | Feine und grobe Geländekacheln (1,25 m neben 2 m) hatten keine gemeinsamen Eckpunkte, zwischen ihnen klafften Spalten | Ineinanderliegende Raster 1,25 / 2,5 / 5 m, Randpunkte auf der groben Kante, Schürze (`ground.ts`) | `render.gelaende.test.ts` |
| 6 | Obere Bildecken in allen Gebieten | Schatten fehlten dort und sprangen beim Gehen ins Bild | Der Ausschnitt der Schattenkarte lag um den Helden statt um das Bild | `sunFrame.ts` misst den sichtbaren Boden. Damit die Last nicht steigt, entscheidet die Auswahl je Ding genauer, ob sein Schatten ins Bild reicht (`gate.ts`, `sieve.ts`, `propField.ts`, `shadowPass.ts`) | `render.sonnenausschnitt.test.ts`, `render.netzlast.test.ts` |
| 7 | Seelenrufer, Arkanist in jedem Kampf | Seelenlichter und Runentafeln sprangen in einem Bild bis 1,9 m auf die andere Seite, sobald ein Zauber begann; bei Zauber auf Zauber bis 0,5 m | Ihre Lage hing an der Blickrichtung, die beim Zielen sofort umspringt. Der Leib dreht sich in etwa fünf Bildern nach | Sie drehen sich mit dem Leib (`ExtraCtx.lag`); der Zauberanteil hat ein Höchsttempo (`gliding`) | `figures.ruckfrei.test.ts` |
| 8 | Alle Zweibeiner und Vierbeiner, die sich im Lauf herumwerfen | Ein Fuß in der Luft sprang in einem Bild bis 1,2 m auf die andere Seite | Der Versatz schwingender Füße wurde beim Drehen nicht mitgedreht (stehende schon) | `feet.ts` dreht alles Gemerkte mit; am Ende der Schwungphase setzt ein Fuß auf, wo er ist, statt den Rest in einem Bild zu holen | derselbe Test |
| 9 | Alle Gegner beim Auftauen | Arme und Beine rissen in einem Bild bis 0,95 m herum | Im Eis stand die Haltung, das gemerkte Tempo fiel aber auf null. Beim Auftauen galt schlagartig der Stand | Im Eis steht auch das Tempo (`figure.ts`) | derselbe Test |
| 10 | Zelte in der Zuflucht, im Prolog und in allen Lagern; Mühlstein und Hammerplatz in Hallen | Der Zeltboden flackerte von Bild zu Bild zwischen dunkel und hell, in rechteckigen Flecken | Dinge stehen 3 cm tief im Boden, der Zeltboden war genau 3 cm hoch: beide Flächen lagen exakt aufeinander | Diese Böden liegen 1,5 cm höher | `render.bodenbuendig.test.ts` prüft alle Dinge (Häuser der Zuflucht ausgenommen, siehe unten) |
| 11 | Baumkronen am unteren Bildrand, vor allem im Nebelsee | Eine Schattenkante wanderte beim Gehen durchs Laub | Kronen ragen ins Bild, obwohl ihr Fuß darunter steht; der Schattenausschnitt maß nur den Boden. Meine Korrektur Nr. 6 hatte ihn dort noch enger gemacht | Der Ausschnitt deckt auch 8 m Höhe | `render.sonnenausschnitt.test.ts` |
| 12 | Priel-Aal | Der Leib rückte beim Hervorbrechen und Kriechen ruckweise nach, bis 0,76 m | Je nach Halslänge setzte der Leib ein ganzes Glied weiter vorn oder hinten an | Er setzt auch mitten in einem Glied an (`enemies_e_eel.ts`) | `figures.ruckfrei.test.ts` |
| 13 | Ankerträger, Irrlichtfischer, Nebelsängerin | Die Ankerkette sprang bis 7 m, die Angelschnur bis 6,5 m, Nebelschwaden fielen sichtbar herunter | Ohne Meldung der Lage galten feste 4 m; lose und gespannte Kette waren zwei Bilder ohne Übergang; Schwaden begannen unten neu, ohne zu vergehen | Kette bleibt am Anker und kommt so schnell zurück, wie er fliegt; Schnur gleitet zum Köder; Schwaden lösen sich oben auf | derselbe Test (Kette), sonst Messung mit `zittern.mjs` |

Alle genannten Tests scheitern auf dem alten Stand, soweit sie das Verhalten prüfen; einzeln gegengeprüft.

## Werkzeuge

- `e2e/bewegung.mjs` geht Karten ab, rechnet aus je drei Bildern die Kamerabewegung heraus (über die echte Entfernung jedes Bildpunkts) und legt einen Bogen mit den auffälligsten Stellen an, vergrößert, je drei Bilder nebeneinander. Gangarten, Zoom, Geräte, Hallen, Aufträge, freie Karten, beide Browserkerne.
- `e2e/zittern.mjs` spielt Kämpfe Bild für Bild und sucht je Knochen Sprünge, die es davor und danach nicht gibt, gegen die Figur und gegen die Welt zugleich.

