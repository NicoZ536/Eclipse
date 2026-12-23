# Bewegungen: Aufträge, Zwischengegner, Aschelande und Zitadelle

Angesehen als Bildfolgen im laufenden Spiel (Aufträge) und in der Figurenvorschau aus der Spielkamera (Gegner), je vor und nach dem Umbau. Zeiten, Reichweiten und Warnflächen der Simulation sind unverändert.

## Aufträge (`bewegung-k-auftraege.jpg`)

| Lage | vorher | jetzt |
| --- | --- | --- |
| Gegner kommt näher | steht aufrecht wie in der Stadt | fährt zusammen, hebt die Hände, weicht geduckt zurück |
| Gegner direkt daneben | unverändert | kauert, Arme über dem Kopf, lugt hervor |
| läuft unter Gefahr | gewöhnlicher Gang | geduckt, eilig, sieht sich um |
| getroffen | nur der Funke | zuckt zusammen und schützt den Kopf |
| am Ziel | steht davor | Maera und die verlorene Seele beten, Ysolde liest und notiert, die Übrigen knien und suchen |
| Ziel geschafft, Auftrag fertig | nichts | atmet auf, winkt zum Abschied |
| Held weit weg | steht | hält die Hand über die Augen, winkt ihn heran |
| im Käfig | steht frei | sitzt entmutigt; kommt ein Held, rüttelt er an den Stäben |
| befreit, daheim | geht mit | dankt mit Verbeugung, unterwegs ängstlich, am Lager Aufatmen und Winken |
| Held trägt | Kiste schwebte in Rücken und Beinen, Gang wie sonst | hebt aus den Knien, hält sie mit beiden Händen vor der Brust, kurzer breiter Schritt; setzt sie weich ab |

## Zwischengegner (`bewegung-k-zwischengegner.jpg`)

Alle Schläge: Der Leib zieht sich bis zuletzt weiter auf und zittert unter der Last, danach sackt er in die Knie und atmet schwer. Taumeln lebt (schwankt, versucht aufzustehen), beim Tod federt der Körper bei jedem Aufschlag nach. Eigens neu:

- Rabenjäger: Auftritt mit ruckendem Vogelkopf, Sturm mit scharrendem Fuß, Schwarm mit flatterndem Umhang
- Mauerhauptmann: Schild über den Kopf und in den Boden, Ruf mit gereckter Lanze
- Kettenschmied: Auftritt mit Hammerschlägen, Hakenwurf mit Gegengewicht, Flicken mit echten Schlägen
- Hohepriester: Lanzen aus der ganzen Drehung, Schutz aus der Hocke
- Kettenmeister: Käfig wird aufgerissen und zugeschlagen

## Aschelande und Zitadelle (`bewegung-k-aschelande.jpg`)

Zehn Einträge der Gebietslisten verglichen. Stark genug: Verfluchter Ritter, Eklipsenakolyth, Koloss, Schattenjäger. Der Seelenfresser liegt in der Mitte. Am schwächsten und neu:

1. Dornenbestie: Ansturm und Dornensalve waren fast unbewegt. Jetzt scharrt sie zweimal, sinkt in die Hinterhand und bremst mit eingestemmten Läufen; bei der Salve rollt sie sich ein, bebt, schnellt auf und schüttelt sich.
2. Glutteufel: Die Selbstzündung war ein Stehen. Jetzt schwillt er in immer schnelleren Stößen an, krümmt sich und reißt auf. Klauenhieb mit ganzem Leib, flacher Sprung auf allen vieren, Treffer werfen ihn sichtbar zurück.
3. Aschenschamane: Fächer aus der Tiefe geschöpft und geschleudert, Stab in die Erde gerammt, Tanz im Stampftakt.

## Kosten

Rechenzeit der Bewegung für 30 gleiche Figuren je Bild bei 60 Bildern, bester Lauf von vier, vorher → nachher: gemischt 0,396 → 0,393 ms; Dornenbestie 0,125 → 0,136; Glutteufel 0,175 → 0,181; Aschenschamane 0,383 → 0,385; Rabenjäger 0,516 → 0,502; Kettenschmied 0,229 → 0,233. Die Haltungsebene kostet unter 0,001 ms je begleitete Person oder Träger, alle anderen Figuren haben sie nicht. Gemessen am Rechner, nicht am Telefon.
