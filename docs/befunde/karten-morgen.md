# Karten neu: Land im Morgen (K9)

Zweig `claude/karten-morgen`. Auftrag: `karten-auftrag.md`, Vorarbeit: `karten-feuer.md`. `morning_roses` spielt im Wald und gehört nicht hierher.

## Stand

| Teil | Stand |
|---|---|
| 14 Auftragskarten | jeder Raum von Hand als eigener Ort eingerichtet, mit Stationen am Weg |
| freie Expedition | Vorrat von 116 gezeichneten Orten, je Startwert andere Auswahl |
| Arena von Albrecht | Umfeld neu: Glashaus dahinter, Spiegelbecken davor, Standbilder, Brüstung |

Die Raumfiguren aus K4s Vorarbeit (`morningland_formen.ts`) sind in die neuen Orte eingegangen, die Datei gibt es nicht mehr. Vom Baukasten des Gebiets sind die unbenutzten Teile entfernt.

### Behobener Fehler

Im Auftrag „Albrecht, der Haushofmeister“ fehlten in der Arena alle vier Fenster und vier Tücher. Der Kampf lebt davon, dass man damit Licht macht. Jetzt sind alle acht da.

## Bauweise

- **`morningland_platz.ts`**: Ein Ort ist eine Liste (`platz`): Umriss, Rand (Hecke, Mauer, Fels), Beläge, Großes, Kleines, dazu Tücher, Fensterläden und Häuser. Alles steht in Bildrichtung, das Wahrzeichen 5 bis 7 m hinter der Mitte, wo das Telefon es zeigt.
- **Licht ist Teil des Ortes.** Tücher und Läden sind im Land im Morgen Spielzeug, keine Dekoration. Sie halten Abstand zum Laufweg, zum Auftragsziel, zum Wasser und voneinander, und nichts Hohes steht davor. Ein Laden sitzt immer an einer Mauer oder einem Haus. Bricht der Weg die Mauer dort auf, wird er zu einem Tuch.
- **`morningland_orte1–4.ts`**: die 14 Karten. **`morningland_pool.ts`**: Orte nur für die freie Karte und der ganze Vorrat.
- **Gemeinsame Dateien:** `orte_kit.ts` gibt zusätzlich `offWay` heraus, sonst unverändert. `free_kit.ts`, `tests/karten.frei.ts` und `tests/karten.viele.ts` sind wortgleich von `claude/karten-frei` übernommen, damit beide Zweige ohne Streit zusammengehen.

## Die 14 Auftragskarten

Die Bögen zeigen je Raum oben den alten und unten den neuen Stand in der Spielansicht des iPhone quer (852×393).

### Wohin gehen sie alle? (`morning_trail`)

Über die Felder nach Osten, immer den Schlafenden nach. Licht: An jedem Lager brennt noch die Laterne derer, die sich hingelegt haben.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Hohlweg am Talrand | Wendel, der Hirte, hat hier gezählt, wer nachts vorbeigeht | alter Baum, Wagen | Felswände |
| Das Nachtlager im Stoppelfeld | Zwei Reihen Matten, sauber ausgerichtet nach Osten. Der Heuschober hielt den Wind ab | Heuschober | 4 Tücher |
| Die liegen gelassene Ernte | Bis hierher haben sie gemäht. Dann kam die Nacht, und keiner machte weiter | Wagen, Heuschober | 3 Tücher |
| Neun Paar Schuhe | Neun Paar Schuhe standen unter der Eiche, ordentlich nebeneinander | Apfelbaum | 4 Tücher |
| Der Unterstand der Schnitter | Ein Dach auf Pfosten, darunter Tisch und Fass: Hier wurde Pause gemacht, wenn es regnete | Dach auf Pfosten | 3 Tücher |
| Das Lager unter dem großen Tuch | Zwanzig Leute haben sich hierher gelegt. Dann hat jemand den Himmel zugehängt | große Tuchleinen | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_trail.jpg)

### Zweihundertzwölf Tücher (`morning_looms`)

Zweihundertzwölf Tücher: ein Dorf um den Teich, in jedem Haus klappert es. Licht: Es kommt aus den Häusern, draußen ist alles weiß verhängt.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Dorfeingang mit den Leinen | Wer ins Dorf will, muss zwischen den Laken hindurch | große Tuchleinen | offen |
| Die Spinnstube | Ein großes Rad an der Wand, drei Riemen laufen davon zu den kleinen Stühlen | Räderwerk, gemauerter Herd | Mauern ringsum, 2 Läden und 2 Tücher |
| Die Straße der Wollhändler | Zwei Läden nebeneinander, vor jedem ein Berg Wolle | Bauernhaus | 1 Laden und 2 Tücher |
| Der Hof der Färberei | Bottiche in Weiß, Grau und Taubenblau. Der Boden hat von allem etwas abbekommen | große Tuchleinen | Mauern ringsum, 2 Läden und 2 Tücher |
| Die Trockenwiese am Teich | Hier trocknen sie, was am Morgen wieder hängen muss | große Tuchleinen | 3 Tücher |
| Mechthilds großes Webhaus | Hier entsteht jedes Tuch im Tal. Sie sitzt am größten Stuhl und schaut nicht auf | Webstuhl, Säule, Regal | Mauern ringsum, 4 Tücher |
| Die Bleiche hinter dem Webhaus | Reihe hinter Reihe weiße Laken. Man sieht nie, wer dahinter steht | große Tuchleinen | 3 Tücher |

![Vorher und nachher](karten-morgen/morning_looms.jpg)

### Drei, die sich erinnern (`morning_witness`)

Drei, die sich erinnern: die Höfe hinter dem Haus, wohin nie ein Gast kommt. Licht: Herdfeuer und Stalllaternen, alle Läden sind zu.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Die Pforte für Lieferanten | Das Tor am Hinterhof, durch das nur Lieferanten kommen | Torhaus | offen |
| Bertas Küche | Ein Herd mitten im Raum, um den man ganz herumlaufen kann. Zwölf Leute haben hier gekocht | gemauerter Herd, Regal | Mauern ringsum, 2 Läden und 2 Tücher |
| Der Hof mit den Regentonnen | Acht Tonnen unter der Traufe. Bei Regen klingt jede anders | Bauernhaus | 1 Laden und 2 Tücher |
| Der Pferdestall | Vier Boxen, vier Namen an der Tür. Die Pferde sind mit dem Schlitten fort | Dach auf Pfosten | Mauern ringsum, 2 Läden und 2 Tücher |
| Die Remise ohne Schlitten | Drei Wagen unter dem Dach, und in der Mitte ein leerer Platz mit einer Kerze | Dach auf Pfosten, Wagen | 3 Tücher |
| Die Wäschekammer am Speiseaufzug | Wäsche bis unter die Decke, und in der Ecke ein Schacht, aus dem jemand klopft | Kran, Wäscheregal | Mauern ringsum, 2 Läden und 2 Tücher |
| Der Kräutergarten der Köchin | Thymian, Salbei, Minze. Berta kommt jeden Morgen, auch wenn es keinen Morgen gibt | Glaswand | Hecke ringsum, 3 Tücher |

![Vorher und nachher](karten-morgen/morning_witness.jpg)

### Die Morgenglocke (`morning_bell`)

Die Morgenglocke: Der Mühlbach läuft durch das ganze Bild, oben steht die Kapelle. Licht: Kerzen, je näher an der Kapelle, desto mehr.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Die Mühlwiese im Dunst | Vier Säcke warten auf den Müller, seit gestern Abend | Mahlgang | offen |
| Das Wehr mit dem langen Seil | Ein Seil, dick wie ein Arm, läuft vom Kran über das Wehr bis zur alten Zugbrücke | Räderwerk, Säule | 4 Tücher |
| Das Haus des Müllers | Das Rad steht. Der Müller hat die Tür offen gelassen, falls jemand Mehl holen will | Bauernhaus | 1 Laden und 2 Tücher |
| Der Mostkeller unter freiem Himmel | Hundert Jahre Gärung. Aus den Spundlöchern pfeift es schon | Riesenfass | Mauern ringsum, 2 Läden und 2 Tücher |
| Der Friedhof an der Kapellenmauer | Die Mauer der Kapelle, und davor liegen die, die ihr Lied kannten | Standbild, Säule | 3 Tücher |
| Der Kapellenhof | Bänke für das halbe Tal. Vorn, wo der Altar steht, hängt die Glocke | Säule, Standbild | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_bell.jpg)

### Linns Laterne geht nach Hause (`morning_lantern`)

Linns Laterne geht nach Hause: aus der Nacht vor der Kapelle in den hellsten Garten des Tals. Licht: Laternen, von Halt zu Halt eine mehr.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Vor der Kapelle, noch vor Tag | Zwei Reihen Lichter vor der Tür. Hier hat Brannoc auf die anderen gewartet | Torbogen, Standbild | offen |
| Die Haltestelle der Kutschen | Die letzte Kutsche ist längst fort. Die Leute sitzen immer noch da | Dach auf Pfosten, Wagen | 4 Tücher |
| Die Senke der wandernden Schatten | Tief unten, wo die Schatten den Weg kreuzen. Jemand hat Steine gelegt, damit man ihn findet | toter Baum, Fels | Felswände, 3 Tücher |
| Der Holzplatz am Waldrand | Edda wollte hier Holz holen, damals. Es liegt noch da, sauber gestapelt | Holzstapel mit Dach, Tanne | 4 Tücher |
| Der Bildstock der Fuhrleute | Der Fuhrmannsheilige hat ein Dach, sein Pferd nicht | Standbild, Apfelbaum | 3 Tücher |
| Die Terrasse vor dem Gartentor | Gedeckt für vier. Der Oberdiener rückt jeden Stuhl zurecht, bevor er zuschlägt | Sonnentor, Standbild, Säule | Hecke ringsum, 4 Tücher |
| Linns Garten | Ihre Schaukel, ihre Beete, und in der Mitte der Platz, an dem die Laterne stehen bleibt | Apfelbaum, Schaukel | Hecke ringsum, 4 Tücher |

![Vorher und nachher](karten-morgen/morning_lantern.jpg)

### Albrecht, der Haushofmeister (`morning_albrecht`)

Albrecht: durch das Sommerhaus in den Wintergarten. Alles ist gedeckt, geharkt und verhängt. Licht: nur seine sechs Kerzen, bis man die Läden öffnet.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Kiesweg vor dem Haus | Frisch geharkter Kies, und am Ende das Haus | Sonnentor | Hecke ringsum |
| Der Hof der acht Läden | Die Uhr geht nach der Sonne. Darum steht sie | Sonnenuhr, Säule | Mauern ringsum, 3 Läden und 1 Tuch |
| Der Speisesaal ohne Gäste | Zwölf Gedecke, jeden Morgen neu. Gegessen hat hier seit hundert Jahren niemand | gemauerter Herd | Mauern ringsum, 2 Läden und 2 Tücher |
| Linns Spielecke | Bauklötze, ein halber Turm. Jemand staubt ihn ab, aber niemand baut weiter | Schaukel | Hecke ringsum |
| Die Bank, auf der alle warten | Von dieser Bank sieht man die Einfahrt. Halvar, Edda und Berta sitzen schon da | Apfelbaum | 1 Tuch |
| Albrechts Wintergarten | Glashaus am Sommerhaus, vorn das Spiegelbecken | Glaswand vor dem Haus | Becken vorn, 4 Fenster und 4 Tücher |

![Vorher und nachher](karten-morgen/morning_albrecht.jpg)

### Die Vogelscheuche läuft weg (`morning_scarecrow`)

Die Vogelscheuche läuft weg: Korn, so weit man sieht, und mittendrin breite Fußstapfen. Licht: der freie Himmel, sonst nichts.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der leere Pfahl | Hier stand sie dreißig Jahre. Das Seil hängt noch, die Krähen wissen auch nichts | leerer Pfahl, Heuschober | offen |
| Das zertretene Weizenfeld | Der größte Schober des Tals, und jemand ist mitten hindurchgelaufen | Heuschober | 4 Tücher |
| Der Rastplatz der Krähen | Der einzige Baum weit und breit gehört ihnen | toter Baum, Fels | 3 Tücher |
| Der Hof der Drescher | Auf der Tenne liegt noch das Stroh vom letzten Schlag | Bauernhaus | 2 Läden und 2 Tücher |
| Die Hutspur im Korn | Ein Hut, so groß wie ein Wagenrad, lag genau hier | Heuschober | 3 Tücher |
| Das Feld, auf dem sie wohnt | Ihr eigenes Feld. Sie hat es rundherum stehen lassen und in der Mitte getanzt | toter Baum, leerer Pfahl | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_scarecrow.jpg)

### Äpfel für alle (`morning_apples`)

Äpfel für alle: Baumreihe über Baumreihe am Hang, dazwischen Bienen. Licht: was durch die Kronen fällt, dazu das Herdfeuer der Köchin.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Karrenweg unter den Bäumen | Drei Bäume Schatten, dann beginnt der Hang | Apfelbaum | offen |
| Die Wiese der Bienenkörbe | Sie summen lauter, wenn die Verlorenen kommen | Apfelbaum | 3 Tücher |
| Das vergessene Baumhaus | Eine Plattform im Baum, zwei Kisten, ein Fernrohr aus Pappe | alter Baum, Dach auf Pfosten | offen |
| Der gedeckte Erntetisch | Gedeckt für die ganze Mannschaft. Die Wimpel hat Linn genäht | Wimpel, Apfelbaum | 3 Tücher |
| Die alte Apfelpresse | Ein Mahlgang, höher als ein Haus. Was darunterkommt, wird Most | Mahlgang, Riesenfass | 3 Tücher |
| Der Garten der Marmeladenköchin | Vier Töpfe, ein Löffel. Es riecht im halben Tal nach Zimt | gemauerter Herd | Hecke ringsum, 3 Tücher |
| Der Hang mit den ältesten Bäumen | Diese Sorten hat noch der Urgroßvater von Karhaz gepflanzt | alter Baum, Apfelbaum | 3 Tücher |

![Vorher und nachher](karten-morgen/morning_apples.jpg)

### Drei Stellen ohne Morgen (`morning_dark`)

Drei Stellen ohne Morgen: eine kahle Senke um ein schwarzes Loch. Licht: Violett aus den Rissen; jede Laterne hier ist ausgegangen.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Rand der Senke | Bis hierher wächst Gras. Dahinter hört es einfach auf | Fels, toter Baum | offen |
| Die Weide ohne Hahnenschrei | Der Hahn hat dreimal angesetzt und es dann gelassen | verfallenes Haus | 4 Tücher |
| Der Steinbruch im Halbdunkel | Der letzte Block hängt noch am Kran. Dann ging das Licht aus | Kran | 3 Tücher |
| Das Nest der Eulen | In einem Turm ohne Dach sitzen neun Eulen und warten auf die Nacht, die nie aufhört | Turmruine | offen |
| Der Platz der wachen Toten | Acht Särge, alle offen. Die Bewohner sitzen daneben und sagen, sie seien nicht müde | Standbild | 4 Tücher |
| Der dunkelste Garten im Tal | Das Glas ist nach innen gefallen. In den Beeten wachsen nur noch Splitter | Glaswand | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_dark.jpg)

### Drei, die nicht schlafen können (`morning_sleepless`)

Drei, die nicht schlafen können: Wiesen, auf denen schon hundert andere liegen. Licht: Nachtlichter zwischen den Matten.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Die Wiese der frisch Eingeschlafenen | Fünf sind heute dazugekommen. Einer hat seine Mütze an den Ast gehängt | Apfelbaum | offen |
| Bodos Kettenwinde | Die Kette zog einmal die Sonne. Er zieht noch, obwohl das andere Ende lose ist | Kettenpfeiler, Kettenglied | 4 Tücher |
| Der Platz mit der Hängematte | Wer hier liegt, schläft auch nicht, aber er schaukelt | Hängematte, Apfelbaum | 3 Tücher |
| Egils Holzstapel | Ordentlich nach Länge gestapelt. Er zählt jede Nacht nach, für wen es reicht | Meiler, Holzstapel mit Dach | 4 Tücher |
| Die Wiese, auf der man flüstert | Alle liegen im Kreis um den Baum. Nur unter dem einen Tuch raschelt es | alter Baum | 4 Tücher |
| Die große Schlafwiese | So viele, dass man die Wiese kaum noch sieht. Durch das Tor kommt morgens das erste Licht | Sonnentor, Apfelbaum | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_sleepless.jpg)

### Ein Feuer auf dem Hügel (`morning_beacon`)

Ein Feuer auf dem Hügel: in einer Schnecke hinauf, links und rechts geht es hinunter. Licht: unten Laternen, oben das Feuer.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Fuß des Hügels | Die ersten Stufen hat jemand in den Fels gehauen, der sehr früh aufstehen wollte | Felsstufen, Fels | offen |
| Der Holzstapel der Falter | Sie fressen kein Holz, sie mögen nur, wie es riecht | Holzstapel mit Dach, Tanne | 4 Tücher |
| Die Kehre am Bildstock | Wer hier rastet, legt einen Stein dazu. Es sind schon viele | Standbild, Säule | 3 Tücher |
| Der Holzschlag am Steilhang | Unten liegt das Holz, oben steht der Kran. Dazwischen ist Luft | Kran, Tanne | 4 Tücher |
| Die letzte Weide vor dem Gipfel | Von hier geht kein Schaf freiwillig weiter hinauf. Wendels Zelt steht noch | Rundzelt | 3 Tücher |
| Der Gipfel mit der Bank | Eine Bank, eine Schale und der ganze Osten. Hier hat ein Kind den letzten Morgen gesehen | Obelisk, Fernrohr, hoher Stein | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_beacon.jpg)

### Wer läutet da die ganze Nacht? (`morning_bells`)

Wer läutet da die ganze Nacht? Säle Wand an Wand, gedeckt, gebohnert und übermüdet. Licht: Kerzen, überall Kerzen.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Die Garderobe der Diener | Dreißig Haken, dreißig Mäntel. Keiner hat Feierabend | Garderobe, Regal | Mauern ringsum |
| Der Schlafsaal, in dem keiner schläft | Sechs Betten, sechs Paar offene Augen. Die Klingel steht direkt daneben | Bettenreihe | Mauern ringsum, 2 Läden und 2 Tücher |
| Der Gang mit den Klingelschnüren | Für jedes Zimmer eine Schnur. An dreien zieht noch jemand | Klingelschnüre, Säule | Mauern ringsum, 1 Laden und 2 Tücher |
| Der Saal des guten Geschirrs | Zwölf Teller mit Goldrand, zwölf leere Stühle und eine Klingel, die man bis in den Keller hört | gemauerter Herd, Wäscheregal | Mauern ringsum, 2 Läden und 2 Tücher |
| Die Kammer der Wachsreste | Was von den Kerzen übrig bleibt, wird hier zu neuen. Die Luft ist warm und klebt | Kerzenwand, Wachsofen | Mauern ringsum, 2 Läden und 2 Tücher |
| Der stille Hof | Der einzige Ort im Haus, an dem man die Klingeln nicht hört | Brunnen, Apfelbaum | Hecke ringsum, 3 Tücher |

![Vorher und nachher](karten-morgen/morning_bells.jpg)

### Die Namen auf den Steinen (`morning_names`)

Die Namen auf den Steinen: jeder Raum erzählt von dem, der dort liegt. Licht: eine Kerze je Stein.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Weg der letzten Schritte | Ein Tor ohne Zaun. Wer hindurchgeht, wird leiser | Sonnentor, Standbild | offen |
| Der Stein der Bäckerin | Tilda hat bis zuletzt gebacken. Der Ofen ist noch warm | gemauerter Herd | 3 Tücher |
| Der Platz des Steinmetzen | Der nächste Stein ist schon grob behauen. Er wartet nur noch auf den Namen | hoher Stein, Obelisk | 3 Tücher |
| Die Reihe der Familie Brandt | Vater, Mutter und drei kleine. Vor dem kleinsten Stein sitzt ein Hund aus Holz | Apfelbaum, Säule | 3 Tücher |
| Die Bank mit dem Holzhund | Zwei Leute passen darauf, und zwischen ihnen ein sehr kleiner Hund | alter Baum, Standbild | 3 Tücher |
| Der letzte freie Stein | Neun Steine im Halbkreis haben einen Namen, der große in der Mitte noch nicht | hoher Stein, Standbild, Apfelbaum | 4 Tücher |

![Vorher und nachher](karten-morgen/morning_names.jpg)

### Maera schläft aus (`morning_nap`)

Maera schläft aus: ein Park mit Betten in jeder Härte. Licht: weiches Morgengrau, Laternen nur für die, die sich fürchten.

| Raum | Was ist der Ort? | Wahrzeichen | Gelände und Licht |
|---|---|---|---|
| Der Parkeingang im Halbschlaf | Der Pförtner ist im Stehen eingeschlafen. Seither ist das Tor offen | Sonnentor, Standbild | Hecke ringsum |
| Vier Strohbetten im Heckenhof | Frisch aufgeschüttet, sagt der Gärtner. Es piekst trotzdem | Heuschober, Standbild | Hecke ringsum, 3 Tücher |
| Der Weg der Gähnenden | Fünf Bänke, fünf Leute mit offenem Mund | Standbild | 3 Tücher |
| Das weiche Rondell | Moos, dick wie eine Matratze. Leider hat sich das herumgesprochen | Standbild | Hecke ringsum, 4 Tücher |
| Der beste Apfelbaum im Tal | Der Ast ist genau so breit wie Maera. Das kann kein Zufall sein | Apfelbaum | 4 Tücher |
| Das Frühstück auf der Wiese | Honigbrot, Eier, Tee. Alles ist fertig, nur der Gast schläft noch | Wimpel, Apfelbaum | 3 Tücher |

![Vorher und nachher](karten-morgen/morning_nap.jpg)

## Freie Expedition

Vorher bestand die Karte aus Räumen des Baukastens. Jetzt zieht sie aus fertigen Orten, nach derselben Bauweise wie auf `claude/karten-frei`: 59 für Kämpfe, 13 für Siegel, 27 für Nebenräume, 10 Anfänge, 4 Rastplätze, 2 Verstecke, dazu Mechthilds Webhaus für den Zwischenboss. Viele stammen aus den Auftragskarten, rund 35 gibt es nur hier, zum Beispiel Linns Schaukel, die Schule unter freiem Himmel, der Festplatz des Erntefests, der Ententeich, Wendels Schafweide, die Mühle am Bach, Reesas Hügel, die Kapelle der letzten Nacht und der Garten der großen Sonnenuhr.

- Orte können gespiegelt stehen, und verwandte Orte kommen nicht zweimal in dieselbe Karte.
- Gemessen über 200 Startwerte: alle Orte kommen vor, keine Baufehler. In zwei beliebigen Karten steht an 10,2 % der Stellen derselbe Ort. Der Bau dauert im Mittel 95 ms, höchstens 352 ms.
- Kampf- und Siegelräume haben zwei bis vier Lichtplätze, der Rastplatz einen, die Arena acht.
- Truhe, Händler, Schrein und Ereignis haben immer freien Platz und bleiben auch bei geschlossenen Toren erreichbar.

![Startwerte 5 und 23](karten-morgen/frei.jpg)

## Arena von Albrecht

Hinten steht das Glashaus am Sommerhaus, an den Seiten Standbilder und Blumenbeete. Vorn liegt statt der Hecke ein Spiegelbecken mit Schilf und einer Brüstung, damit die Kamera frei bleibt. Kampffläche, Fenster und Tücher sind unverändert. Wildwuchs wächst dort nicht mehr.

## Geprüft

**Tests** am Endstand der Karten: `tsc` ohne Fehler. 33 Testdateien, 1.305 Tests bestanden, 4 übersprungen (schon vorher), keiner fehlgeschlagen. Gelaufen sind core.exact, world.same, world.overlap mit allen Teilen, world.colliders, paths, ways, boxes, parts, spawns mit allen Teilen, laden, missions.shape, missions.four und die Tests zum Land im Morgen. In `world.morningland.test.ts` zählt ein Test jetzt den größeren Vorrat (115 statt 64 Orte), er ist also strenger als vorher.

**Bitgleich:** `e2e/karten-gleich.mjs` mit den Startwerten 7, 11 und 23: 878 Karten, 0 verschieden.

**Größen:**

| | gemessen | Grenze |
|---|---|---|
| Auftragsteil der Karte | 77,0 kB | 90 kB |
| freie Expedition | 51,7 kB | 65 kB |
| Kartenhelfer | 166,5 kB | 185 kB |

**Bilder:** alle 14 Karten Raum für Raum in 852×393 und 1600×900 mit Startwert 7 angesehen, die freie Karte mit den Startwerten 3, 5, 11 und 23 in 852×393, Startwert 5 auch in 1600×900. Bei der Endkontrolle gefunden und behoben: ein Tuch und zwei Fässer im Teich der Färberei, eine Laterne vor einem Laden, die fehlende Hängematte, ein abgeschnittener Torbogen, das Müllerhaus, das bei zwei von acht Startwerten fehlte.

**Zeichenlast** auf `high`: 25 bis 46 Zeichenaufrufe und 70.000 bis 183.000 Dreiecke je Raum.

**Spielroboter**, Wächter allein, alle 14 Auftragskarten mit den Startwerten 1 bis 6; auf der freien Karte Wächter und Schatten mit Stufe 34 und den Startwerten 1 bis 8:

| | Siege vorher | Siege jetzt |
|---|---|---|
| Auftragskarten | 80 von 84 | 80 von 84 |
| freie Expedition | 15 von 16 | 14 von 16 |

Kein Lauf blieb hängen. Ein Auftrag dauert im Mittel 7,0 statt 7,4 Minuten (Startwerte 3 bis 6, nur Karten, die beide Stände gewonnen haben).

## Offen, ehrlich

- **Echte Geräte** habe ich nicht geprüft, nur die nachgestellten Bildgrößen im Browser.
- **Zu viert** ist nur der allgemeine Test `missions.four` gelaufen, nicht jede Karte einzeln.
- **Kleinteile je Startwert:** Der Weg zwischen den Räumen verläuft je Startwert anders. Steht etwas darauf, weicht es oder entfällt, meist Kisten, Fässer, Steine oder ein Tisch. Die Wahrzeichen über 1,2 m Radius habe ich mit den Startwerten 1 bis 8 geprüft: Sie stehen, bis auf einzelne Zweitstücke (ein Mahlgang, ein gedeckter Tisch). Der Apfelbaum über den neun Paar Schuhen fehlt bei einem dieser Startwerte.
- **Schneeweiße Kuppen** trägt das Holzbündel (`firewood`) und in Resten der Glockenstuhl. Das liegt am Modell, nicht an der Karte.
- **Abstrakte Stellvertreter:** Für Vogelscheuche, Hängematte und Holzhund gibt es kein eigenes Modell. Der leere Pfahl ist ein zerrissenes Banner, die Hängematte eine Wäscheleine, der Holzhund nur Text.

### Wünsche für Wahrzeichen (Tripo, nicht bestellt)

1. Vogelscheuchen-Pfahl: Querholz mit hängendem Seil und einer Krähe
2. Windmühle oder Wasserrad, groß, für die Mühlwiese
3. Hängematte zwischen zwei Pfosten
4. Holzhund auf Rädern, kindgroß, und eine Reihe kleiner Schuhe
5. Kapellenfront mit offener Tür
6. Kutsche mit Verdeck für die Haltestelle
