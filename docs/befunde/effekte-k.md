# Sichtbare Effekte, Runde 2

Angesehen im laufenden Spiel als Bildfolgen: 48 Fähigkeiten der vier Helden, 44 Angriffe der gewöhnlichen Gegner, 55 der fünf Bosse und 22 Ereignisse. Quer 1280 × 720, nach dem Umbau eine Auswahl auch hoch 390 × 844. Die Zwischengegner gehören einer anderen Sitzung und fehlen hier.

## Mängel, nach Wirkung geordnet

Oben steht, was man am häufigsten sieht. Die Bosse waren schon stark, schwach war der Alltag des Kampfes.

| Nr. | Mangel | Stand |
| --- | --- | --- |
| 1 | Treffer: winziger Funke, für alle Waffen gleich, nach 0,1 s vorbei | neu: Hieb, Krallen oder Zackenstern in Schlagrichtung und Elementfarbe |
| 2 | Held getroffen: goldener Funke im goldenen Heldenring, kaum zu sehen | neu: rote Wunde an der Figur |
| 3 | Block: gleicher Funke wie ein Treffer | neu: Wappenschild zwischen Schlag und Figur, Funken gleiten seitlich ab |
| 4 | Schutzschild: helle Blase bleicht die Figur aus | neu: blauer Wappenschild, Blase nur noch angedeutet |
| 5 | Schwerthieb: breiter weißer Keil, zwei Bilder lang, kein Nachklang | neu: spitze Sichel, die als Schraffur verklingt |
| 6 | Einfache Zauber (Stab, Seelenstab, Geschosse, Seelenfunke, Beutemal): kein Schwung, Stern löst sich vom Stab | neu: Schwung, Aufreißen, Wirbel; der Wurf sitzt dort, wo das Geschoss losfliegt |
| 7 | Ausweichen: zwei dünne Striche | neu: Windwirbel am Ort, den die Figur verlässt |
| 8 | Heilung: dünner Ring und Linien | neu: Blätterkreuz steigt über den Kopf, Blätter winden sich um den Leib |
| 9 | Schildstoß: nur Tempostriche | neu: Schild schießt nach vorn und birst |
| 10 | Kettenblitz: weißes Knäuel, blendet | neu: ein Faden, Zackenstern je Ziel, weniger Licht |
| 11 | Eclipse: zwischen Auslösung und Einschlag 0,5 s nichts | neu: schwarze Sonne wächst über dem Kopf |
| 12 | Kritischer Treffer: gelber Stern verdeckt die ganze Figur | neu: kleiner, mit Kontur |
| 13 | Unerschütterlich, Herausforderung: blasse Scheibe, dünner Ring | neu: Schilde klappen hoch, Zeichen über dem Kopf |
| 14 | Tod: Flämmchen, einem Geistertreffer ähnlich | neu: Seele mit hohlen Augen steigt auf |
| 15 | Stufenaufstieg: greller Stern | neu: Sonne mit Sparren geht auf, goldene Blätter rieseln |
| 16 | Flächenzauber: Held und Zielfläche ohne sichtbare Verbindung | neu: Kraft schießt aus dem Stab nach oben und fällt am Ziel herab |
| 17 | Himmelsriss, Sternenfall: 0,6 bis 0,9 s bis zum ersten Einschlag | nur der Ansatz (Nr. 16); die Wartezeit ist Spielregel |
| 18 | Sammlung der Aschenschamanen ohne Verbündete: fast unsichtbar | offen, kommt im Spiel kaum allein vor |
| 19 | Hohlhirsch, Geweih und Huf: Bogen teils vom Körper verdeckt | offen, die Warnfläche trägt den Angriff |

## Bilder

- `effekte-k-ereignisse.jpg`: Ereignisse vorher und nachher
- `effekte-k-helden.jpg`: Fähigkeiten vorher und nachher

## Aufwand

| Messung | vorher | nachher |
| --- | --- | --- |
| Gerechnete Effektfläche, Gedränge zu viert (`deckung.mjs`, 16 Bilder) | 2,09 und 2,10 Bildflächen | 2,09 |
| Gerechnete Effektfläche, Boss | 1,34 | 1,34 |
| Rechenzeit je Bild samt Simulation, Gedränge (`profil.mjs`, zwei Läufe) | 3,26 und 3,56 ms | 3,50 und 3,41 ms |
| Rechenzeit je Bild samt Simulation, Boss | 2,74 und 3,08 ms | 3,03 und 3,17 ms |
| Zeichenaufrufe je Bild in drei Bildfolgen, hoch | 34,5 · 33,9 · 31,6 | 33,5 · 35,3 · 28,4 |

Die Unterschiede bei Rechenzeit und Aufrufen liegen in der Streuung zwischen zwei Läufen. Es gibt keinen neuen Zeichenstapel. Die Mehrfläche der neuen Zeichen ist ausgeglichen: Teilchen, die über Figuren ganz verblasst sind, fallen jetzt schon im Eckpunkt weg. Der Sprite-Atlas wächst von 1024 × 1024 auf 1024 × 1536 Punkte (rund 2,7 MB mehr Grafikspeicher).
Gemessen im Softwarerenderer, nicht auf einem iPhone.
