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

# Abschluss: Waffen der Helden, Bosse, Zuflucht

## Helden und Waffen (`bewegung-k-waffen.jpg`)

Geprüft: alle zwölf Waffenarten mit jedem Angriff als Bildfolge, dazu alle Waffen der Beute in der Hand. Der Griff sitzt überall.

- Fünf Waffenarten schlugen wie eine andere und haben jetzt eigene Bewegungen: Schattensicheln reißen auf, scheren zu, mähen und fliegen kreuzweise; der Seelenstab schöpft und stemmt; die Runenscheibe wird gerissen, gestoßen, als Diskus gezogen und im Kreis gedreht; der Kristall wird gekegelt, gestoßen und geschleudert; aus dem Fluchbuch reißt er Seiten.
- Durchdringung, gemessen am Waffennetz jedes Beutestücks gegen Rumpf und Kopf über alle Angriffe, Stand und Lauf: im Mittel 0,62 → 0,38 % der Bilder, kein Angriff mehr über 5 % (vorher zwei). Übrig bleibt ein Rest beim Großschwert: In den ersten zwei bis drei Hundertstel der Rückhand streift die Klinge den Helm. Umhänge hat diese Messung nicht erfasst, sie sind nur nach Augenschein geprüft.

## Bosse (`bewegung-k-bosse.jpg`)

Alle fünf ganz angesehen: Auftritt, jede Attacke, Phasenwechsel, Taumeln, Tod. Schläge, Auftritte, Phasenwechsel und Tode waren stark und bleiben. Steif waren die langen Haltungen:

- Taumeln aller fünf: ringen nach Luft, stemmen sich mehrmals hoch und brechen wieder ein
- Orakel: Blick stemmt sich gegen den Strahl, Tropfen mit ganzem Leib geworfen
- Herz: Spirale kreiselt, die Versiegelung wird in immer kürzeren Stößen bekämpft, die Flutwand wogt
- Aschefürst: Ruf zieht die Leiber ruckweise aus der Glut, Jagd und Esse mit Rückstoß; Hirsch: schüttelt vor dem Sturmlauf das Geweih

Vorwarnzeiten und Treffer sind unverändert.

## Zuflucht (`bewegung-k-zuflucht.jpg`)

Vorher standen alle und machten alle paar Sekunden eine kurze Geste. Jetzt hat jeder ein Tagwerk in Schichten: Brannoc schmiedet (mit Klang), Ysolde liest, blättert und schreibt, Maera hält kniend Andacht, Corvin zählt und prüft Ware, Talla übt ihre Hiebfolge, Reesa hält mit der Laterne Ausschau. Begleiter beim Rasten: Aldric wacht auf dem Knie, Ilvara zeichnet Glyphen, Renn richtet Pfeile, Seraphe birgt verirrte Lichter. Tritt ein Held heran, ruht die Arbeit und er bekommt einen Gruß.

## Kosten

30 gleiche Figuren je Bild, bester Lauf von vier, vorher → nachher in ms: gemischt 0,388 → 0,388; Schattenläufer 0,441 → 0,445; Arkanist 1,098 → 1,120; Seelenrufer 0,705 → 0,707; Hirsch 0,395 → 0,397; Aschefürst 0,479 → 0,485; Herz 0,677 → 0,669. Das Tagwerk kostet unter 0,001 ms je Person. Gemessen am Rechner, nicht am Telefon.

# Inhaltserweiterung, Etappen 1 bis 3

Alle 36 neuen Figuren als Bildfolgen angesehen: sieben Gegner der Frostkrone, Halvar, Edda in drei Phasen, acht Türwärter, elf Hauptleute, acht Soldaten. Silhouetten, Auftritte und die meisten Schläge waren stark und bleiben. Schwach war das Halten: Wer ausholte, stand still, und wer taumelte, erstarrte nach einer halben Sekunde. (Ganz so starr, wie die ersten Bögen zeigten, war es nicht: Die Vorschau spielte beim Taumeln den falschen Clip. Das ist behoben, „vorher“ und „nachher“ hier sind beide richtig aufgenommen.)

Die Bewegungen liegen als Schicht in `models/life_*.ts` über den Modellen; deren Dateien bleiben die ihrer Verfasser.

- Ausholen: jeder nimmt anders Anlauf – heben, zielen, weben, scharren, pendeln, lauern, fechten, trommeln. Kurz vor der Berührung ist die Überlagerung null; Vorwarnzeiten und Treffer sind unverändert.
- Taumeln der 21 großen Gegner: stemmen sich zwei- bis dreimal hoch und brechen ein, dabei schwindlig, tastend, wütend oder kopfschüttelnd, je nach Figur
- Tod: der Leib federt bei jedem Aufschlag nach

Eigens neu:

- Frostkrone (`bewegung-k-frostkrone.jpg`): Zinnenwache kniet zum Bolzen, dreht den Fächer mit dem Oberkörper und schießt steil ins Vordach (vorher dreimal dieselbe Bewegung), stirbt auf die Waffe gestützt; Weberin wirft die Nadel mit ganzem Leib, schlägt das Feuer mit beiden Händen zu, ihr Tod ist ein gerissener Faden; Schneegänger erstarrt und kippt wie ein Brett; Wärmedieb rollt sich um den letzten Funken; Hund heult aufgerichtet und täuscht beim Beißen an; Halvar haut die Schaufel ein, ehe er schiebt
- Türwärter (`bewegung-k-waerter.jpg`): Stein, Kette und Glockenklöppel pendeln nach dem Schwung aus
- Hauptleute (`bewegung-k-hauptleute.jpg`): Zwillinge täuschen in der Finte wirklich an (vorher gleich dem Ausfall), der Turmwart schießt die Salve im Stehen und späht dem Schuss nach
- Soldaten (`bewegung-k-soldaten.jpg`): Schütze kniet, Trommlerin marschiert auf der Stelle, Feldhelfer wirft den Verband in hohem Bogen

Behobene Sprünge: Kopf beim Aufprall mehrerer Bosse, Müller im Taumeln, Haken beim Loslassen, Schlegel des Trommlers. Kosten für 30 gleiche Figuren je Bild, vorher → nachher in ms: gemischt 0,394 → 0,397; Zinnenwache 0,416 → 0,413; Weberin 0,431 → 0,436; Halvar 0,471 → 0,476; Edda 0,727 → 0,723; Schildträger 0,396 → 0,410; Turmwart 0,687 → 0,701; Feldhelfer 0,318 → 0,317. Gemessen am Rechner, nicht am Telefon.

# Inhaltserweiterung, Etappen 4 bis 8

Alle Gegner und Bosse der fünf Etappen als Bildfolgen angesehen, die großen auch in ihren späteren Phasen, soweit sie dort anders aussehen. Die Bewegungen stehen in `models/life_desert.ts`, `life_chain.ts`, `life_mist.ts`, `life_under.ts` und `life_morning.ts`. `life_all.ts` nennt alle Tafeln; eine Tafel ohne ihre Figuren bleibt wirkungslos. So lassen sich die Dateien in jeden Zweig übernehmen, angeschlossen wird nur eine Zeile in `models/index.ts`.

- **Kette (`bewegung-k-kette.jpg`)**, am schwächsten: Die Schmiede hatten weder Auftritt noch Wendung, Taumeln oder Tod. Arnulf hämmert zu Ende, bevor er kämpft, wird von der Kette auf die Knie gezerrt und stemmt sich mit ihr hoch, zieht sie über den Arm heran und setzt sich am Ende am Stiel seines Hammers zur Ruhe. Frauke klopft drei schnelle Takte und lässt den Hammer auf die Schulter springen, wirbelt mit der Fessel herum, zieht glühende Bahnen durch den Boden. Der Flickgeselle schweißt mit abgewandtem Kopf.
- **Unterstadt (`bewegung-k-unterstadt.jpg`)**: Osric prüft mit dem Rücken zu euch Schloss um Schloss, fährt erschrocken herum, zuckt bei jedem Schlag gegen die Tür zusammen und hält zuletzt den Schlüsselbund hin. Wenzel verneigt sich vor einem Publikum, das keiner sieht, läutet gegen die Stille an, klopft den Putz von der Decke und wird am Ende still. Der Lauscher erstarrt mit dem Ohr an der Wand, bevor er schreit; die Bewohner tasten und klammern sich fest; die Glocken schaukeln sich auf.
- **Wüste (`bewegung-k-wueste.jpg`)**: Kasimir stampft mit gehobenem Bein, das Licht aus dem Gefäß drückt ihn zurück; Nesrin ruft die Motten mit erhobener Hand, das Licht der Linse zieht ihr die Arme auf; Krüge am Joch, Stein und Panzer haben Gewicht.
- **Nebelmeer (`bewegung-k-nebelmeer.jpg`)**: Runa hat für Entern und Mannschaft zwei verschiedene Gesten; alle stehen, als schwankte ein Deck; die Sängerin singt in langen Bögen.
- **Morgen (`bewegung-k-morgen.jpg`)**: Albrecht weist auf jedes Fenster, ehe er alle Läden schließt, und zieht das Licht wie einen Vorhang zu; die Scheuche fällt in sich zusammen, der Diener stirbt in der Verbeugung.
- Alle zwölf Bosse ringen im Taumeln.

Wo die Bewegung einer Figur schon knapp an ihrer Prüfgrenze lag (Klöppel und Ausfall im Nebelmeer), bleibt das Ausholen, wie es war. Kosten für 30 gleiche Figuren je Bild, ohne → mit in ms: Arnulf 0,366 → 0,349; Frauke 0,360 → 0,352; Osric 0,389 → 0,387; Wenzel 0,426 → 0,448; Runa 0,813 → 0,846; Albrecht 0,667 → 0,684. Gemessen am Rechner, nicht am Telefon.
