# Karten neu: die Wüste am Leuchtturm (K8)

Zweig `claude/karten-wueste`. Auftrag: `karten-auftrag.md`. Vorarbeit (Raumformen, `orte_kit.ts`): `karten-feuer.md`.

## Stand

| | fertig |
|---|---|
| Auftragskarten | 14 von 14, 87 Räume von Hand eingerichtet, dazu Stationen an jedem Weg |
| Freie Expeditionskarte | großer Vorrat, je Startwert andere Auswahl, viele Orte auch spiegelverkehrt; über 60 Startwerte 117 verschiedene Orte |
| Arena von Nesrin | Umfeld neu, die Kampffläche selbst ist unverändert |

## Wie gebaut wird

- **Ein Ort ist eine Liste** (`raum` in `lightsands_kit.ts`, auf `orte_kit.ts` aufgebaut). Anders als in den Aschelanden steht erst der ganze Ort. Windsteine, Kurbel, Ziele und Funde suchen sich danach ihren Platz. Vorher verdrängten die Windsteine je nach Startwert das Wahrzeichen.
- **Wahrzeichen bleiben stehen.** Sie höhlen sich ihren Platz genau nach ihrem Umriss in Düne und Mauer. Krüge und Funde, die unerreichbar dahinter landen würden, entfallen oder rücken davor. Früher musste in dem Fall das Wahrzeichen weichen.
- **Der Laufweg ist immer offen.** Einbrüche und Felsen rücken nie hinein, wo immer er bei einem Startwert verläuft.
- **Tore bleiben frei.** An den Mündungen der Räume stehen keine Windsteine mehr.
- **Freie Karte:** `lightsands_vorrat.ts` zieht mit `free_kit.ts` aus den Orten der Aufträge und aus `lightsands_frei.ts` (38 Räume, die es nur dort gibt, darunter die 13 Ereignisräume und das Zelt der Lampenmacher). Zehn Ereignisse und die Lampenmacher behalten ihren eigenen Raum, weil ihre Regel ihn braucht.

## Karten

### Kasimirs Spur (`sands_trail`)

Fünf Lagerplätze an einer versandeten Straße, jeder größer als der davor.

Lichtgedanke: eine Laterne je Lager, und die nächste sieht man schon.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Zelt am Rand der Dünen | Das eigene Zelt steht noch, der Karren ist gepackt | eigenes Zelt |
| Das Suppenlager | Felle am Rand, in der Mitte der Kessel. Der Eintopf ist noch warm | Kochzelt über der Feuerstelle |
| Kamm der verwehten Karren | Hier fiel ihnen das erste Lasttier um. Zwei Wagen gab die Düne nicht mehr her | Gerippe des Lasttiers |
| Der vergessene Rastplatz | Nur wer vom Weg abkam, kennt die zwei Palmen | zwei Palmen um ein Zelt |
| Lager unter dem Segel | Das Segel eines Schiffs, das hier nie gefahren ist. Darunter war Platz für alle Lampen | Mast mit Segel |
| Der Hohlweg der Späher | Zwei Felswände, ein Turm, und jeder, der durchwill, muss darunter vorbei | Wachturm |
| Kasimirs letztes Lager | Sein eigenes Zelt. Auf dem Tisch liegen die Namen aller Lampenmacher | Kasimirs Rundzelt |

![Vorher und nachher](karten-wueste/sands_trail.jpg)

### Die Lampenmacher (`sands_lampers`)

Ein gemauertes Viertel, Hof an Hof, jeder mit einem Schritt der Arbeit: abladen, füllen, blasen, lagern, zählen, verkaufen.

Lichtgedanke: Öfen, dann Glas, dann das offene Tor.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Tor des Viertels | Das erste Regal steht schon vor dem Bogen: Hier wird Glas gemacht | Glasregal am Torweg |
| Hof mit dem Ladekran | Ein Kran hebt keine Kisten mehr, sondern einen Käfig | Ladekran und Räderwerk |
| Gasse der Öllampen | Lampe neben Lampe an der langen Wand, gegenüber das Öl dafür | Riesenfass |
| Der Hof der Glasöfen | Zwei Glasöfen und ein Meiler; der große brennt seit Kasimir Tag und Nacht | großer Glasofen |
| Das Glaslager | Fünf Regale voller Gläser. Am letzten steht: nur für Kasimir | Regalwand voller Kugeln |
| Die Zählstube des Aufsehers | Ein langer Tisch und eine Wand voller Bücher: Der Aufseher zählt jedes Glas zweimal | Bücherwand |
| Der Platz vor dem Osttor | Hinter dem Tor ist wieder Wüste. Davor verkaufte man die Lampen, die man dort braucht | Stadttor |

![Vorher und nachher](karten-wueste/sands_lampers.jpg)

### Die drei großen Spiegel (`sands_mirrors`)

Runde Plattformen, dazwischen alles, was beim Bauen und beim Vergessen liegen blieb.

Lichtgedanke: Jeder Platz sieht den Turm.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die ausgetretene Treppe | Die Treppe führte einmal zu einem Tempel. Oben ist jetzt nur Himmel | Freitreppe ins Leere |
| Platz des ersten Spiegels | Rund um den Spiegel steht noch das Gerüst, von dem hundert Jahre niemand mehr stieg | Gerüst und Obelisk |
| Gasse der zerbrochenen Linsen | Hier zerschlug jemand, was er nicht tragen konnte | Wächterfigur zwischen Spiegeln |
| Platz des zweiten Spiegels | Zwei Säulenreihen führten das Auge genau auf den Spiegel zu | Säulenreihe zum Spiegel |
| Die Werkstatt im Sand | Die Zeichnung für den vierten Spiegel hängt noch am Tisch | Linsenrad |
| Platz des dritten Spiegels | Der Riese hielt den Spiegel einst selbst. Jetzt sitzt er daneben und wartet | sitzender König |

![Vorher und nachher](karten-wueste/sands_mirrors.jpg)

### Der letzte Hauptmann (`sands_marshal`)

Ein Heerlager in einer Felsbucht: Wachposten, Appellplatz, Kettenrampe, und je näher am Feldherrn, desto mehr Fahnen.

Lichtgedanke: Fackeln, zuletzt die Esse.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Hinter der letzten Düne | Von hier zählt man die Fackeln. Jemand hat das schon getan und sein Fernrohr dagelassen | Fernrohr |
| Der Wachposten am Ölkeller | Der Eintopf ist noch warm. Das Öl steht daneben, das ist hier das Problem | Wachturm und Kellertür |
| Der Appellplatz | Hier standen sie jeden Morgen in Reihen. Der Stein-Karhaz zählte mit | Standbild mit Fahnen |
| Der Wachposten am Gitter | Zwei Feuerkörbe, eine Kette, und wer hier Dienst hatte, schlief im Stehen | Mannschaftszelt und Kettenpfeiler |
| Die Kettenrampe | Glied für Glied zogen sie die neue Kette hier hinauf. Zwei Dutzend fehlen noch | übermannshohes Kettenglied |
| Kasimirs Feldlager | Zelt, Esse, Beute: Mehr braucht ein Feldherr nicht, sagt er | Feldherrnzelt und Esse |

![Vorher und nachher](karten-wueste/sands_marshal.jpg)

### Nesrins Lampen (`sands_lamps`)

Eine gemauerte Rinne, in der früher das Turmlicht zu den Dörfern lief: Spiegelplatz, Bruchstelle, Abzweig.

Lichtgedanke: an jedem Halt eine Lampe, am Ende ihre Tür.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Am leeren Vorratslager | Alles ausgeräumt bis auf die Regale. Die Räder führen nach Westen | leeres Zelt |
| Der Palmengarten der Motten | Nesrins Vorgänger pflanzten Palmen, damit die Wärter etwas zum Gießen hatten | drei hohe Palmen |
| Der Umlenkplatz | Ein einziger Spiegel, so hoch wie ein Haus, schickte das Licht um die Ecke | haushoher Spiegel |
| Der Haufen gestohlener Lampen | Ein Berg aus Lampen, achtlos hingeworfen. Kasimirs Leute zählen nur, was brennt | Lampenberg auf dem Wagen |
| Die eingestürzte Rinne | Hier brach die Rinne vor hundert Jahren. Der Bogen trägt noch das letzte Stück | gebrochener Bogen |
| Die Lampe im Strahl | Der alte Wärter aus Stein streckt die Hand aus. Genau dort bleibt der Strahl stehen | Wärter aus Stein |
| Vor Nesrins Tür | Eine Tür ohne Klinke. Wer hier wohnt, macht nur von innen auf | Tor mit Laternen |

![Vorher und nachher](karten-wueste/sands_lamps.jpg)

### Nesrin, die Lichtwärterin (`sands_nesrin`)

Eine offene Ebene, auf der fast jeder umgekehrt ist: Wagen in Gegenrichtung, Gräber, verhängte Spiegel.

Lichtgedanke: nur der Strahl und das, was er übrig lässt.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das letzte Zelt vor dem Turm | Von hier sieht man den Turm schon. Die meisten sahen ihn nur von hier | Obelisk am letzten Zelt |
| Ebene der Umgekehrten | Drei Wagen, alle in Gegenrichtung. Das große Gesicht im Sand hat ihnen nachgesehen | Kopf im Sand |
| Die Gräber der Lichtsucher | Reihe um Reihe, jeder Stein sieht zum Turm. Sie waren fast da | Engel über den Gräbern |
| Nesrins Vorratskammer | Datteln, Öl, Seife. Jeder Krug trägt einen Zettel mit dem Jahr | Regale und Krüge in Reihen |
| Der Hof der zugehängten Spiegel | Sie hat jeden Spiegel zugehängt, in dem sich ein Dieb hätte umsehen können | verhängte Spiegel |
| Im Schatten der alten Treppe | Hinter der Treppe ist es kühl. Hier trank jeder noch einmal, bevor er hinaufging | Freitreppe |
| Am Fuß des Leuchtturms | Platz unter dem Turm, vorn bricht das Land ab | Leuchtturm zwischen zwei Königen |

![Vorher und nachher](karten-wueste/sands_nesrin.jpg)

### Licht für sieben Dörfer (`sands_village`)

Weber, Fischer, Bauern: Jeder Platz zeigt, womit man hier lebte.

Lichtgedanke: Kerzen in den Höfen, dann der große Spiegel.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der letzte Wegweiser zum Dorf | Sieben Namen stehen auf dem Stein, sechs davon hat der Sand gefressen | Wegstein |
| Das Dorf der Weber | Auf dem Webstuhl hängt noch das halbe Tuch, daneben die Wäsche von vor hundert Jahren | Webstühle und Haus |
| Der leere Hühnerhof | Das Gatter ist zu, die Hühner sind weg. Die Schaukel quietscht noch | Schaukel im Pferch |
| Am trockenen Teich | Der Steg ragt über Lehm. Nur das Boot wartet noch | Boot im Lehm |
| Der Dorfplatz | Hier wurde gefeiert. Gedeckt ist für sieben Dörfer | Dorfglocke |
| Platz der drei Brunnen | Drei Brunnen, drei Dörfer, und zwischen ihnen immer derselbe Streit | Haus und Brunnen |

![Vorher und nachher](karten-wueste/sands_village.jpg)

### Tarik putzt Spiegel (`sands_polish`)

Höfe an einer hohen Mauer, in der früher tausend Linsen hingen.

Lichtgedanke: Was Tarik blank reibt, zeigt den nächsten Hof.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Tariks Werkzeugzelt | Lappen, Öl, noch mehr Lappen. Tarik reist mit leichtem Gepäck, sagt er | Zelt mit Wäscheleine |
| Der versunkene Linsenhof | Die größte Linse der Mauer steckt bis zur Nabe im Sand | halb versunkene Linse |
| Treppe zwischen den Mauern | Die Stufen führen auf eine Mauer, die es nicht mehr gibt | Freitreppe zwischen Wächtern |
| Der glühende Hof | Vier Spiegel zeigen auf dieselbe Stelle. Die Platten dort sind schwarz | vier Spiegel im Bogen |
| Nesrins alte Putzkammer | Drei Leinen voller Lappen. Nesrin war hier jeden Dienstag | Leinen voller Lappen |
| Das Zelt der Lampenmacher am Turmweg | Vier Lampen, ein großes Zelt, und der Tee ist fertig | großes Zelt |

![Vorher und nachher](karten-wueste/sands_polish.jpg)

### Wasser für die Reisenden (`sands_well`)

Eine Schnecke aus Fels, die sich in den Kessel hinunterdreht; mit jeder Kehre liegt mehr herum, was Durstige wegwarfen.

Lichtgedanke: nur ganz unten.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Rast der drei Familien | Drei Zelte, drei Familien, ein leerer Schlauch | drei Zelte |
| Der Schakalbau | Der Schädel ist die Haustür. Dahinter beginnt der Bau | Riesenschädel |
| Kehre über dem Abgrund | Hier zogen sie die Eimer hoch, bevor jemand an Stufen dachte | Kran über dem Abgrund |
| Die leere Tränke | Die Tiere kamen noch lange. Einige blieben | Gerippe an der Tränke |
| Lager der Durstigen | Sie haben die Krüge so lange ausgekippt, bis einer weinte | zwei Segelzelte |
| Der tiefe Brunnenhof | Säulen im Halbkreis, ein Rad, ein Seil: Mehr ist von der Stadt am Wasser nicht übrig | Brunnen im Säulenhalbkreis |

![Vorher und nachher](karten-wueste/sands_well.jpg)

### Reste der Kette (`sands_chains`)

Eine Stadt, bis zu den Fenstern im Sand: Tor, Turmhof, Gruft, Marktgasse, Gießerei.

Lichtgedanke: Es fällt nur auf die Plätze, die Gassen bleiben dunkel.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das halbe Stadttor | Vom Stadttor steht die rechte Hälfte. Die linke ist jetzt der Weg | Ruine und Torbogen |
| Platz des ersten Kettenstücks | Der Turm zeigte einmal die Stunde. Jetzt zeigt er, wie hoch der Sand steht | Turm mit Kettenrest |
| Der Hof der drei Särge | Drei Särge für drei Schmiede. Der Engel hat die Augen zu | Engel über dem Altar |
| Die Gasse der Händler | Zwei Stände und eine Wäscheleine quer darüber. Die Preise stehen noch dran | zwei Marktstände |
| Der Platz der glühenden Glieder | Hier gossen sie die Glieder. Das letzte wurde nie abgeholt | Esse und Riesenglied |
| Das Südtor der Stadt | Dieses Tor hat gehalten. Nur wollte irgendwann niemand mehr hinein | Stadttor |

![Vorher und nachher](karten-wueste/sands_chains.jpg)

### Der Lampenfresser (`sands_moth`)

Ein Tal voller Lampenpfähle, und an jedem fehlt das Licht.

Lichtgedanke: ganz vorn eine, ganz hinten seine Beute.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die einzige brennende Lampe | Sie ist so hoch aufgehängt, dass keine Motte herankommt. Bis jetzt | die hohe Lampe |
| Der leer getrunkene Rastplatz | Der Tisch ist gedeckt, die Lampen sind leer. In der Reihenfolge ist es passiert | Zelt mit gedecktem Tisch |
| Allee der Lampenpfähle | Alle zehn Schritte ein Pfahl. In der Mitte die Schale, aus der man sie anzündete | erloschene Feuerschale |
| Der staubige Windbruch | Ein einziger Sturm hat sie alle in dieselbe Richtung gelegt | geworfene Palmen und Stämme |
| Die Spur aus Öl | Ein Fass, ein Leck, und eine Spur, der man mit geschlossenen Augen folgen kann | leckes Fass |
| Das Nest des Lampenfressers | Unter den Rippen liegt alles, was je geleuchtet hat | Rippen über den Lampen |

![Vorher und nachher](karten-wueste/sands_moth.jpg)

### Die Händler ohne Lampe (`sands_traders`)

Ein Hafen, dem das Wasser davonlief: Treppe, Steg, Kiele, Heck, Dock, Mole.

Lichtgedanke: die Hafenlampen, die Kasimirs Leute sich genommen haben.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die Hafentreppe | Hier ging man früher an Bord. Die letzte Stufe hängt in der Luft | Hafentreppe |
| Der Käfigsteg | Käfige am Steg. Verladen wird nur, wer zahlt | Kran |
| Zwischen den Kielen | Man geht durch ein Schiff. Oben war das Deck | Kielspanten und Heck |
| Unter dem umgestürzten Mast | Das Heck steht noch gerade. Der Mast liegt quer über dem Ausgang | Schiffsheck |
| Das Trockendock der Wachen | Ein Boot auf Böcken. Der Rumpf ist fertig geflickt, es fehlt nur das Meer | Boot auf dem Holzboden |
| Die alte Mole | Am Ende der Mole wartet ihr Boot. Rudern müssen sie nicht mehr | Hafenturm und Boot |

![Vorher und nachher](karten-wueste/sands_traders.jpg)

### Dunkler als dunkel (`sands_dark`)

Rund um ein Loch, in das kein Licht fällt; alles, was leuchten sollte, ist aus.

Lichtgedanke: nur der Strahl, der hier nie ganz ankommt.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Tor zur Senke | Jemand hat auf den Stein geschrieben: „Letzte Lampe hier abgeben“ | Runenstein |
| Das Knochenfeld | Was hier umkam, war groß, und es kam trotzdem nicht heraus | Riesenschädel |
| Letztes Lager der Lampenlosen | Eine Hand ragt aus dem Boden. Sie schlugen ihr Lager in ihrem Windschatten auf | steinerne Hand |
| Unter der rutschenden Wand | Die Wand kommt jeden Tag ein Stück näher | Runenstein unter Felsbrocken |
| Der Grat über dem Loch | Rechts geht es hinunter. Man hört nie etwas aufschlagen | gebrochener Obelisk am Abgrund |
| Die vier schwarzen Löcher | Er schaut seit hundert Jahren hinein. Fragt nicht, wer länger durchhält | Kopf im Sand |

![Vorher und nachher](karten-wueste/sands_dark.jpg)

### Drei Farben für Jorid (`sands_colors`)

Ein Tempel, in dem jede Wand eine Leinwand war: Gelb im Hof der Uhren, Türkis im Säulengang, Rot in der Küche.

Lichtgedanke: fällt durch Dächer, die es nicht mehr gibt.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der bemalte Torweg | Links der König, rechts die Königin. Wer wer ist, haben die Maler nie verraten | zwei Standbilder |
| Der Hof der Sonnenuhren | Der Sonnenkönig sitzt so, dass sein Schatten die Stunde anzeigt. Sie ist lange vorbei | Sonnenkönig |
| Der Säulengang der Maler | Zwischen je zwei Säulen stand ein Maler. Der letzte hat nicht aufgeräumt | Säulengang |
| Die Farbküche | Drei Bottiche, ein Ofen. Wer hier rührte, war danach eine Woche rot | Ofen und Bottiche |
| Die Schlafkammer des Malers | Neben dem Bett steht das letzte Bild. Es ist nicht fertig | Bett und Staffelei |
| Der Saal mit dem bemalten Dach | Vom Dach ist noch die Farbe übrig: Sie liegt in Brocken auf dem Boden | Obelisk zwischen Engeln |

![Vorher und nachher](karten-wueste/sands_colors.jpg)

## Freie Expeditionskarte

Zwei Bilderbögen, Startwerte 3 und 11:

![Startwert 3](karten-wueste/frei_3.jpg)
![Startwert 11](karten-wueste/frei_11.jpg)

Orte, die es nur hier gibt:

| Art | Orte |
|---|---|
| Kampf | Der versunkene Koloss · Das Rippental · Tempel ohne Dach · Markt unter den Leinendächern · Karawanserei an der alten Straße · Kreis der Schattensteine · Warte des Sternzählers · Der verglaste Einschlag |
| Siegel | Gruft der hundert Lampen · Das versunkene Archiv · Brunnenplatz der sieben Dörfer · Halle der großen Linsen |
| Rast | Unter der Zeltplane · Teestube der Karawane |
| Geheim | Vergessene Lampenkammer · Kammer der ungelesenen Briefe |
| Truhe, Schrein, Händler, Rätsel | Verschüttete Vorratskammer · Grabkammer eines Händlers · Boot unter der Düne · Gebetsstein der Reisenden · Andacht der Lichtwärter · Stand am Straßenrand · Hof der sieben Lampen · Platz der Sonnenuhr |
| Ereignis | 13 Räume, zehn davon fest an ihr Ereignis gebunden, dazu das Zelt der Lampenmacher |

## Arena von Nesrin

Der Turm steht jetzt am Ende einer Achse: Freitreppe, zwei Laternen, zwei sitzende Könige, davor eine Säulenreihe. Links lehnen die blinden Spiegel, die Nesrin aussortiert hat, rechts ihr Haushalt mit Wäsche, Tisch und Bank. Vorn bricht der Platz ab, nur eine Brüstung ist geblieben. Steine, Drehspiegel und freie Fläche sind wie vorher.

![Arena](karten-wueste/arena.jpg)

## Was geprüft ist

Alles auf dem letzten Stand, sofern nichts anderes dabeisteht.

| Prüfung | Ergebnis |
|---|---|
| `npx tsc --noEmit` | 0 Fehler |
| Pflichttests (core.exact, world.same, overlap, colliders, paths, ways, boxes, spawns, missions.shape, alle Tests zum Licht) und dazu world.lightsands, world.quests, missions.four, world.generator, render.desert, render.kosten | 38 Dateien, 1149 bestanden, 4 übersprungen (waren es vorher schon), 0 Fehler |
| `tests/laden.test.ts` (90 kB je Auftragsteil, 65 kB je freie Expedition, Helfer unter 185 kB, Grenzen unverändert) | 23 von 23 |
| `e2e/karten-gleich.mjs --start 7,11 --nur sands` (Node gegen Chromium) | 34 Karten, 0 verschieden |
| Überschneidungen, 60 Startwerte, je 14 Aufträge und die freie Karte (900 Karten) | 4 Berührungen, alle unter 0,16 m² (siehe unten) |
| Freie Karte, 140 Startwerte | 0 Fehler. Startwerte 1–60: 117 verschiedene Orte, 14,3 % gleicher Ort an gleicher Stelle. Bauzeit im Mittel 0,1 s |
| Jeder Raum erreichbar, 14 Aufträge × 300 Startwerte | 4200 Karten, 0 geschlossene Räume (`tests/karten.viele.ts` hatte den Fehler gezeigt, siehe unten) |
| Laufwege, Weglängen und Ziele, 14 Aufträge × 12 Startwerte | keine Mängel; dieser Lauf war vor den letzten Korrekturen an Krügen, Toren und Sperren, die Wege-Tests danach sind grün |
| Aufwand beim Zeichnen | höchstens 45 Aufrufe und 157.000 Dreiecke (Grenze 150 und 250.000) |

**Bilder.** Alle 87 Räume in 852×393 und in 1600×900 angesehen, dazu die Laufwege aller 14 Karten alle 14 m (852×393). Freie Karte: Startwerte 3 und 11 in 852×393. Arena: Umfeld in 852×393, Mitte auch in 1600×900. Alles im gerechneten Bild des Browsers mit Startwert 7, nicht auf einem echten iPhone.

**Spielroboter** (Wächter, allein mit Begleiterin; gleiche Startwerte alt und neu):

| | vorher | jetzt |
|---|---|---|
| `sands_trail`, Startwerte 1–80 | 80 von 80 Siegen, 6,5 min | 77 von 80, 6,5 min |
| die anderen 13 Aufträge, Startwerte 1–12 | 155 von 156, 5,9 min | 154 von 156, 5,8 min |
| freie Karte, Startwerte 1–3 | 3 von 3, 9,2 min | 3 von 3, 8,0 min |

Niemand hängt fest, und die Aufträge dauern gleich lang.

## Beim Durchsehen gefunden und behoben

- Windsteine verdrängten Wahrzeichen; Kurbeln standen in Dingen der Aufträge.
- Ein Felsabbruch schnitt bei einzelnen Startwerten einen Weg ab.
- Fallenkrüge standen hinter Windsteinen und waren kaum zu sehen.
- Lose Kisten steckten in Ankern.
- **Weg zu:** In 2 von 2100 Karten schloss ein Ding des Auftrags eine Raummündung (`sands_trail` 75, `sands_village` 13), der Auftrag war nicht zu schaffen. Die Pflichttests sehen das nicht, weil sie zu wenige Startwerte bauen. Solche Dinge rücken jetzt im selben Raum weiter.
- Windsteine ragten bei seltenen Startwerten in Fallgatter der freien Karte.

## Offen

- `sands_trail` geht für den Spielroboter etwas öfter verloren als vorher (3 von 80 statt 0 von 80, Startwerte 3, 64 und 68). Das kann Zufall sein; die Ursache habe ich nicht untersucht.
- Vier kleine Berührungen in 900 Karten: Windstein am Pfosten eines Fallgatters (freie Karte, Startwerte 2626 und 4949), Kurbel an einem Auftragsding (`sands_village`, 54), Staffelei an einer Säule (`sands_colors`, 58).
- In 3 von 900 Kampfräumen steht nur ein Windstein statt zwei (zweimal Dorfplatz, einmal „Die Spur aus Öl“). Der Raum bleibt spielbar, Schatten ist knapper.
- Nicht auf einem echten iPhone gespielt. Freie Karte und Umfeld der Arena sind in 1600×900 nicht vollständig angesehen.
- Der Spielroboter lief nur mit dem Wächter, nicht mit den anderen Klassen und nicht zu zweit.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Tür des Leuchtturms mit Freitreppe** (Nesrins Arena): Der Turm hat keine Tür, die Treppe endet an der Wand. Etwa 5 m breit, 4 m hoch.
- **Großer Schiffsrumpf auf dem Trockenen** (Die verschwundenen Händler): etwa 14 m lang, aufgerissen und begehbar wirkend. Heute aus Rippen, Heck und Mast zusammengesetzt.
- **Verhängter Spiegel** (Nesrins Haus, Putzkammer): großer Standspiegel unter einem Tuch. Heute stehen Wäscheleinen davor.

## Änderungen an gemeinsamen Dateien

- `e2e/fehlt.mjs`: nur ergänzt. Zählt auch Entwürfe und übergeht den verworfenen.
- `free_kit.ts`, `tests/karten.frei.ts`, `tests/karten.viele.ts`: wortgleich aus `claude/karten-frei`.
- `docs/LEUCHTTURM.md`: Verweise auf die neuen Dateien.
- Entfallen, weil ersetzt: `lightsands_story.ts`, `lightsands_free.ts`, `lightsands_formen.ts`.
