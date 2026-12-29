# Karten neu: Aschelande fertig (K10)

Zweig `claude/karten-asche`. Auftrag: `karten-auftrag.md`, Vorarbeit und Bauweise: `karten-feuer.md` (K4).

## Stand

| Teil | Stand |
|---|---|
| 39 Auftragskarten | alle Raum für Raum eingerichtet: 20 von K4, die übrigen 19 (119 Räume) hier |
| Freie Expedition | zieht je Startwert aus einem Vorrat von 115 gezeichneten Orten, spiegelt sie bei Bedarf und setzt nie zwei derselben Bauart hintereinander |
| Arena von Karhaz | Kampffläche und Bodenbild unverändert, der Rand erzählt jetzt: die Sonnenkette liegt in der Lava, dazwischen Linns Schlitten, das gefallene Heer, eine Bank mit Blick in die Glut |

## Wie es gebaut ist

- **Auftragskarten:** `gen/regions/ashlands_orte5.ts` bis `ashlands_orte8.ts` und `gen/regions/hunts/ashlands.ts`. `ashlands_formen.ts` ist entfallen, kein Auftrag der Aschelande nutzt noch den Baukasten.
- **Freie Expedition:** `ashlands_pool.ts` nennt die Orte: 105 aus den Aufträgen, zehn nur hier (`ALONE`). `free_kit.ts` ist wortgleich aus `claude/karten-frei`. Welche Wege durch einen Raum führen, entscheidet hier der Grundriss: Becken, die ein Weg zerschneiden würde, entfallen, und wo ein Wahrzeichen im Ausgang stünde, kommt ein anderes an die nächste gute Stelle.
- **Wahrzeichen rücken nicht mehr:** Beim Aufräumen wich bisher auch das große Stück eines Raums. Jetzt weichen die kleinen Dinge (`held`, wie im Wald). Das gilt auch für die 20 Karten von K4.
- **Startraum:** Im Umkreis von 5,6 m räumt der Kartenbau alles fort. Wahrzeichen stehen dort deshalb seitlich, 9 m neben der Mitte.
- **Gemeinsame Dateien**, nur ergänzt: `orte_kit.ts` (Bogen gleicher Dinge, Spiegeln, freie Karte). Neu und wortgleich aus `claude/karten-frei`: `free_kit.ts`, `tests/karten.frei.ts`, `tests/karten.viele.ts`.

## Prüfungen

| Was | Ergebnis |
|---|---|
| `tsc --noEmit` | ohne Fehler |
| Pflichttests (core.exact, world.same/overlap/colliders/paths/ways/boxes, missions.shape, ash.missions) | 355 bestanden, 3 übersprungen (wie vorher) |
| world.spawns, laden, Jagden, Türen, Auftragsarten, missions.four und weitere | 785 bestanden, 1 übersprungen |
| `karten-gleich`, Startwerte 7 und 11 | 596 Karten, 0 verschieden |
| Freie Karte, Startwerte 1 bis 80 | alles erreichbar, kein Ort doppelt; an gleicher Stelle des Wegs steht bei zwei Startwerten in 7 bis 11 % der Fälle derselbe Ort |
| Bilder | jeder Raum der 19 Karten bei 852×393 und 1600×900, die Wege von acht Karten alle 24 m bei 852×393, freie Karte mit den Startwerten 3, 7 und 12 bei 852×393, Arena aus sechs Blickpunkten |
| Zeichenlast, `high`, alle 119 Räume | höchstens 40 Aufrufe und 177.000 Dreiecke (Grenze 150 und 250.000) |

**Größen, gepackt:** freie Expedition 59,0 kB (Grenze 65), Auftrag 81,3 kB (Grenze 90), Jagd dazu 22 kB (Grenze 40), Kartenhelfer 166,5 kB (Grenze 185).

### Spielroboter

Wächter allein, 19 Karten, zwei bis drei Startwerte, 43 Paare. „Vorher“ ist der Stand von K4. Minuten auf Menschen umgerechnet. Gemessen vor den letzten kleinen Korrekturen (Nagelschmiede, zwei Räume am Salzsee, Pflanzen im Garten der Köhlerkinder); der Salzsee wurde danach einmal nachgespielt und gewonnen. Auch die PC-Bilder dieser drei Räume sind älter als die Korrektur.

| | Siege von 43 | Minuten im Mittel (25 Paare, die beide gewannen) |
|---|---|---|
| vorher | 30 | 10,9 |
| jetzt | 29 | 11,4 |

Einzelne Karten schwanken mit dem Startwert stark, in beide Richtungen: Corvins Karawane verlor einen von drei Läufen (vorher keinen), das Glas für Linns Zimmer gewann einen von zwei (vorher keinen). Finns Holztiere verliert der Roboter allein auf beiden Ständen immer.

Zu viert, ein Lauf je Karte: 17 von 19 gewonnen. Verloren gingen Ragnas elf Glieder und Almas Jagd. Nachgespielt mit mehr Startwerten: Glieder 10 von 12 (vorher ebenfalls 10), Alma 2 von 4 (vorher 1). Freie Expedition mit zwei Klassen und drei Startwerten: sechs Siege in 2,7 bis 5,9 Minuten Roboterzeit, vorher ebenfalls sechs in 3,2 bis 6,0.

## Karten

Bögen: links vorher (Stand K4), rechts jetzt, vier Räume je Karte bei 852×393.

### Der Hammer des Urgroßvaters (`ash_hammer`)

Lichtgedanke: Schmiedefeuer in den Höfen, Laternen in der Gasse.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Gassenanfang | Hier warteten die Fuhrleute, bis ihre Hufeisen fertig waren. | Hausruine und Torbogen |
| Werkhof der Nagelschmiede | Tausend Nägel am Tag: ein Feuer, vier Ambosse im Kreis, und jeder hatte seinen Eimer. | Schmiedeofen |
| Das Zunftzeichen | Hier schworen die Lehrlinge. Die Tafeln der sechs Zünfte stehen noch im Kreis um den Gründer. | Standbild |
| Hof der drei Hämmer | Ein Zahnrad treibt alle drei. Sie schlagen noch immer im Takt. | drei Schwanzhämmer am Zahnrad |
| Die Kohlenluke | Eine Klappe im Boden, ein Kran, ein Haufen: So kam die Kohle in die Gasse. | Kran |
| Werkstatt des Urgroßvaters | Unter dem größten Hammer der Gasse liegt noch das erste Glied der Sonnenkette, halb fertig. Danach ging er fort. | Fallhammer |

![Vorher und jetzt](karten-asche/ash_hammer.jpg)

### Verbände für Maera (`ash_bandages`)

Lichtgedanke: warme Lampen in den Zelten, draußen grau.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Krankenweg | Die Tragen stehen Schlange. Der letzte Karren wurde nie ausgeladen. | Zelt |
| Der Schlafsaal | Zwei Reihen Betten unter einer Plane. Wer hier liegt, schläft nur. | große Plane |
| Die Wäscherei | Das Wasser ist noch trüb, die Laken hängen seit hundert Jahren zum Trocknen. | Wäscheleinen am Waschteich |
| Die Apotheke | Schublade um Schublade mit Kräutern; ein Rezept liegt noch auf dem Tisch. | Regalwand |
| Zeltgasse der Verwundeten | Die Gasse führt zwischen zwei Zeltreihen hindurch. | Zelt |
| Der stille Hof | Wer es nicht schaffte, bekam hier einen Stein. Einer läutete für jeden. | toter Baum |
| Das große Zelt | Unter der größten Plane wurde operiert. Der Feldarzt hat seinen Tisch nie verlassen. | die größte Plane über dem Tisch |

![Vorher und jetzt](karten-asche/ash_bandages.jpg)

### Der Hofnarr (`ash_jester`)

Lichtgedanke: Rampenlicht; je näher an der Bühne, desto heller.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Vorplatz | Die Kasse ist besetzt: Der Eintritt ist frei, der Ausgang nicht. | Torbogen |
| Die Kostümkammer | Spiegel und Puppen, die noch seine Kleider tragen. Außen herum bleibt die Runde für den Flüchtenden frei. | Spiegel |
| Der linke Rang | Von hier sah man am besten, und am tiefsten fiel man auch. | Standbild |
| Die leeren Ränge | Reihe um Reihe Zuschauer. Keiner ist gegangen, bevor der Vorhang fiel. | zwei volle Bankreihen |
| Hinter der Bühne | Aus der Nähe ist der Wald aus Holz, der Mond eine Scheibe und das Meer ein Rad. | Zahnrad der Kulissen |
| Die große Bühne | Links der Wald, rechts das Schloss, vorn das Rampenlicht. Hier will er seinen letzten Applaus. | Kulissen: Wald links, Schloss rechts |

![Vorher und jetzt](karten-asche/ash_jester.jpg)

### Wein für die Wunden (`ash_cellar`)

Lichtgedanke: Kerzen vor den Fässern.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die Kellertreppe | Die Tür steht offen, die Treppe herunter kam zuletzt der Kellermeister. | Kellertor |
| Gewölbe der jungen Weine | Drei Fässer im Dienst, zwei undicht. In der Lache wächst etwas. | Riesenfass |
| Der Presskeller | Man trat die Trauben mit den Füßen, das Rad besorgte den Rest. | Zahnrad |
| Der Fassaufzug | Ein Schacht, ein Haken, und in der Schlange warten drei Fässer auf die Fahrt nach oben. | Kran |
| Die Schatzkammer des Kellermeisters | Der gute Jahrgang hinter Regalen, davor ein Tisch für genau einen Gast. | Regalwand |
| Der Saal der Riesenfässer | Der Gang zwischen den Riesen. Jedes Fass hat einen Namen, und eines ist undicht. | Riesenfass |

![Vorher und jetzt](karten-asche/ash_cellar.jpg)

### Corvins Schatzkarte (`ash_treasure`)

Lichtgedanke: Laternen und Kerzen, sonst Dämmerung.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Parktor | Im Pförtnerhaus hängt noch die Gästeliste. | Hausruine |
| Platz der drei Truhen | Unter der Girlande stehen drei gleiche Kisten. Ein Vater hat sich Mühe gegeben. | Standbild |
| Die Sackgasse | Zwei haben hier das Ende gefunden und sich einfach hingesetzt. | Schaukel |
| Der Springbrunnen | Der Weg kreist um das Becken, in dem die Steinerne noch immer auf Wasser wartet. | Engelsstandbild im Becken |
| Die Laube des Gärtners | Beete, ein Gewächshaus ohne Dach, Gartengerät. Der Gärtner ist noch im Dienst. | große Plane |
| Der Ausgang am Teich | Auf dem Teich liegt das Boot, in dem sie Pirat spielen wollte. | Teich mit Boot, Riesenstandbild |

![Vorher und jetzt](karten-asche/ash_treasure.jpg)

### Das große Fernrohr (`ash_telescope`)

Lichtgedanke: kaltes Glas und Kerzen, oben der Himmel.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Bergweg | Ein Turm, der keiner mehr ist, und eine Sonnenuhr, die immer noch recht hat. | Turmruine |
| Haus der Linsenschleifer | Hier wurde jede Linse drei Jahre lang geschliffen. Drei haben die Meister behalten. | Glasofen |
| Der Aussichtsplatz | Ein kleines Fernrohr für alle, die es nicht mehr bis oben schafften. | Fernrohr |
| Der eingestürzte Hörsaal | Die Tafel steht noch, die Rechnung darauf geht nicht auf, und die Decke kommt herunter. | Rechentafel |
| Unter der offenen Kuppel | Von der Kuppel stehen nur noch die Bögen. Darunter liegt der Sternenkreis im Pflaster. | Torbogen |

![Vorher und jetzt](karten-asche/ash_telescope.jpg)

### Die Salzsieder (`ash_salt`)

Lichtgedanke: blasse Weite, warm nur an den Siedepfannen.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Ufer der Salzsieder | Drei Boote kamen, eines liegt noch hier. | Hütte auf Stelzen |
| Die Siedehütten | Unter jeder Pfanne ein Feuer, über jeder Hütte Dampf, dazwischen Hügel aus Salz. | Siedehütten |
| Die flachen Becken | Becken neben Becken, dazwischen schmale Stege. Das Schöpfrad hat zuletzt der Wind gedreht. | Zahnrad |
| Der Trockenboden | Auf Bohlen liegt es zum Trocknen, in Reihen, wie gekämmt. | große Plane |
| Die heißen Quellen | Es blubbert in jeder Mulde. Über den Rand wächst das Salz wie Eis. | Salzfels |
| Zwischen den Salzbergen | Berge, zwischen denen man sich verläuft. Die Wachen schlafen, wo sie standen. | Salzberg |
| Die dünne Kruste | Ein Schiff fuhr einst zu weit hinaus und fror im Salz fest. Unter den Platten ist Wasser. | Schiffsheck im Salz |

![Vorher und jetzt](karten-asche/ash_salt.jpg)

### Eine Mauer zu viel (`ash_bricks`)

Lichtgedanke: die drei Öfen, jeder heller als der vorige.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die Lehmkuhle | Hier stachen sie den Lehm. Die Grube ist voll Regen, der Kran hängt noch darüber. | Lehmgrube unter dem Kran |
| Die Verladehalle | Der erste Ofen. Davor stehen die Stapel in Reih und Glied, fertig zum Verladen. | Ziegelofen vor den Stapeln |
| Der Formplatz | Auf langen Tischen liegen frische Ziegel, weich wie Brot. | Reihe der Formtische |
| Der alte Brennofen | Der größte der drei, so alt wie die Straße. Von allen Seiten wird Kohle nachgeworfen. | Ziegelofen zwischen Schlot und Kohle |
| Die Trockenhalle | Zwischen Pfeilern stehen die Ziegel mannshoch. In der warmen Luft hat sich etwas eingenistet. | Ziegelofen zwischen vier Pfeilern |
| Die halbe Mauer | Quer über den Weg, halb hoch, halb fertig. Der Mörtel in der Wanne ist noch nass. | halbe Mauer |

![Vorher und jetzt](karten-asche/ash_bricks.jpg)

### Corvins Karawane (`ash_caravan`)

Lichtgedanke: Laternen unter den Arkaden, in der Mitte die Feuerschale.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Karawanenweg | Die Esel sind abgeladen und weigern sich, auch nur einen Huf weiterzugehen. | Karawanenzelt |
| Der Hof der Ballen | Ballen bis unter die Bögen. Zwischen ihnen lagert Öl für hundert Nächte. | große Plane |
| Der Brunnenhof | Alle Wege führen zum Brunnen. Im Sand stehen die Hufspuren, die umkehren. | Brunnen |
| Die Teestube | Der Tee ist kalt, die Kissen liegen noch im Kreis. | Kamin |
| Der Hof der Feuerschalen | Drei Schalen für drei Nächte. Solange eine brennt, bleibt die Finsternis draußen. | Feuerschale in der Mitte |
| Die Ställe | Box an Box unter einem langen Dach. Drei Esel standen hier, drei sind lieber draußen. | Stallgebäude |
| Das Morgentor | Morgen früh geht es hier hinaus. Heute Nacht bleibt das Tor zu. | Torhaus |

![Vorher und jetzt](karten-asche/ash_caravan.jpg)

### Die Aschebestie (`cit_beast`)

Lichtgedanke: Glut unter den Knochen und die Laternen der Knochensucher.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Schwanzende | Man hält es für Zaunpfähle. Dann sieht man, wie gerade sie stehen. | Riesenrippen |
| Die Schwanzwirbel | Wirbel, groß wie Fässer. Dazwischen haben Leute geschlafen, die es nicht besser wussten. | Riesenrippen |
| Der Brustkorb | Rippen wie die Pfeiler einer Kirche. Unter ihnen lagern Öl und Werkzeug der Knochensucher. | Riesenrippen |
| Der Hals | Hier wird es eng. Rechts Wirbel, links Glut. | Riesenrippen |
| Der Schädel | Zwei leere Augen, jedes groß genug für einen Menschen. Drum herum liegen die, die zu nah kamen. | Riesenschädel |

![Vorher und jetzt](karten-asche/cit_beast.jpg)

### Die heißeste Kohle (`cit_coal`)

Lichtgedanke: Glut in den Haufen, Laternen am Gleis.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Haldentor | Wer hier durchging, kam schwarz wieder heraus. | Kohlehaufen |
| Rutschende Halde | Drei Halden übereinander, und jede wartet nur darauf, dass jemand hustet. | Kohlehaufen |
| Die Kohlenwaage | Karhaz ließ jeden Korb zweimal wiegen: einmal für sich, einmal für die Strafe. | Kran |
| Karrenplatz | Die Karren fuhren immer im Kreis um die große Halde. Außen bleibt die Bahn frei für den Dieb. | glühende Halde in der Mitte |
| Schwelende Meiler | Zugedeckt schläft das Feuer drei Wochen. Dieses hier ist seit hundert Jahren wach. | Meiler |
| Der Kohleturm | Der Turm, an dem jede Kohle endet. Er steht schief, und jeder weiß es. | der schiefe Schlot |

![Vorher und jetzt](karten-asche/cit_coal.jpg)

### Warme Füße (`frost_stones`)

Lichtgedanke: Glut in den Ritzen, von Stufe zu Stufe mehr.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Rand des Steinbruchs | Ein Schlitten wartet, wo sonst nie einer steht: Seine Kufen sind schon warm. | Kran |
| Das glühende Lager | Die Steine liegen zum Abkühlen aus. Seit hundert Jahren tun sie es nicht. | Felsblöcke |
| Bank der Steinmetze | Halb Fels, halb König: Der Auftraggeber war vor der Statue fertig. | Standbild |
| Die warme Grotte | Der wärmste Platz im ganzen Land. Jemand hat Felle mitgebracht. | Felsblöcke |
| Am alten Förderschacht | Der Korb hängt noch im Schacht, und unten liegt die zweite Kiste. | Kran |
| Der Verladeplatz | Rampe, Gleis, volle Loren: Hier ging früher jede Stunde ein Zug ab. | Balkengerüst |
| Die Rampe zur Fahrstraße | Hinter dem Schlagbaum beginnt die Straße nach Norden, und mit ihr der Schnee. | Hausruine |

![Vorher und jetzt](karten-asche/frost_stones.jpg)

### Das Glas für Linns Zimmer (`morning_glass`)

Lichtgedanke: Glasscheiben, in denen sich die Glut spiegelt.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Schlagbaum der Glasstraße | Drei Tage stand der Fuhrmann hier und stritt um den Zoll. Drei Tage zu lang. | Hausruine |
| Der Hof der Glasgießer | Auf den Tischen wurde Glas zu Scheiben gewalzt. Eine Kiste kippte in die Schlacke. | Glasofen |
| Der erste liegen gebliebene Wagen | Die Achse brach. Der Fuhrmann lud ab, setzte sich und wartete auf Hilfe. | Wagen |
| Die Kurve unter dem Steilhang | Oben bröckelt es. Der zweite Wagen liegt schon halb darunter. | Felsblöcke |
| Das Lager am Seilzug | Kisten bis zum Kran, jede mit Stroh gefüllt. Die letzte schwebt seit hundert Jahren. | Kran |
| Die Verladerampe nach Osten | Hier wartet der Rest der Lieferung: ein Bett, ein Regal, eine Schaukel. Alles für ein Zimmer. | Torhaus |

![Vorher und jetzt](karten-asche/morning_glass.jpg)

### Kein Feierabend (`doors_chainforge`)

Lichtgedanke: Fackeln am Gleis, Glut in den Höfen.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Vor dem Werktor | Am Tor hängt noch der Dienstplan. Unter Feierabend steht nichts. | Schlot |
| Der Gleishof | Volle Loren, leeres Führerhaus. Das Gleis führt schnurgerade durch das Tor zur Schmiede. | Kran |
| Die Kettenhalle | Die Glieder hängen von der Decke, die es nicht mehr gibt. Jedes wiegt so viel wie ein Ochse. | Kettenpfeiler |
| Das glühende Lager | Zwei Sonnenglieder, noch rot. Man hat sie einfach liegen lassen, als die Türen zufielen. | glühende Sonnenglieder |
| Der Ölkeller | Schwarz und glatt. Wer hier eine Fackel trägt, trägt sie nicht lange. | Riesenfass |
| Der Hammerhof | Fallhämmer nebeneinander. Sie warten nur darauf, dass jemand das letzte Schloss öffnet. | Fallhammer |
| Vor der Schmiede | Auf dem Tisch steht das Essen für die Schicht. Seit hundert Jahren kommt niemand heraus. | Kettenpfeiler |

![Vorher und jetzt](karten-asche/doors_chainforge.jpg)

### Wo Rauch ist (`doors_kiln`)

Lichtgedanke: die Glutlöcher der Meiler.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Der Rußpfad | Gegen diesen Baum ist sie gelaufen. Die Beule sieht man noch, an beiden. | verkohlter Baum |
| Der erste Meiler | Rund um den Meiler liegt das Holz schon im Kreis, für den nächsten. | der Meiler |
| Der Holzplatz | Gestapelt nach Länge, Dicke und Laune des Köhlers. | Holzstapel |
| Der spuckende Meiler | Zu viel Luft, zu heiß, zu alt. Er spuckt, was er nicht mehr halten kann. | Meiler neben dem Schlot |
| Der verkohlte Hain | Der Wald, aus dem das Holz kam. Es ist nicht viel übrig. | verkohlter Baum |
| Der letzte Meiler | Drei Blasebälge für einen Meiler. Irgendwer wollte, dass er nie ausgeht. | Meiler im Glutkreis |
| Vor der Köhlerhütte | Die Bank vor der Hütte hat zwei Plätze, einen großen und einen kleinen. | Holzstapel |

![Vorher und jetzt](karten-asche/doors_kiln.jpg)

### Ragnas elf Glieder (`doors_links`)

Lichtgedanke: der See selbst.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Die Hafenmauer | Die Poller sind geschwärzt. Hier legte an, was nicht schwimmen konnte, sondern glühen. | Schiffsmast |
| Der Verladekai | Der Kran hob ein Glied nach dem anderen vom Kahn. Das letzte hängt nicht mehr. | Kran |
| Unter der Glutrinne | Die Rinne goss das Eisen direkt in die Formen. Sie tropft noch. | Schlot und Lavarinne |
| Der Kohlenspeicher | Zwei Halden, sauber getrennt: gute Kohle hinten, Karhaz’ Kohle an der Seite. | Kohlehaufen |
| Am Hafengleis | Die letzten Glieder liegen am Gleis. Der letzte Zug hat dahinter gewartet, bis der Heizer ging. | Sonnenglied am Gleis |
| Das Hafentor | Zwei Feuer, ein Tor, dahinter die offene Straße. | Torhaus |

![Vorher und jetzt](karten-asche/doors_links.jpg)

### Finns Holztiere (`doors_toys`)

Lichtgedanke: Pilze, Laternen, die Glut des Kobolds.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Das Gartentor | Am Zaun sind Striche: So groß war Finn mit vier, mit fünf und mit sechs. | Schaukel |
| Die Bärenmulde | Eine Mulde, weich ausgelegt. Leider fanden das auch andere. | Felsblöcke |
| Der Ascheacker | Eine Vogelscheuche ohne Vögel, vier Reihen ohne Rüben. | Vogelscheuche und Heuhaufen |
| Der Dachsbau | Ein Hügel voller Löcher, daneben ein alter Baum. Nur in einem wohnt jemand aus Holz. | Felshügel mit Wurzeln und Löchern |
| Das Baumhaus | Das Schild sagt: Zutritt nur für Köhler unter zehn. | Hütte auf Stelzen |
| Der Entenpfuhl | Das Boot ist gerade groß genug für zwei Kinder und eine Ente. | der Teich mit dem Boot |
| Der Koboldhügel | Er hat sich einen Thron gebaut, aus dem größten Schädel, den er tragen konnte. Darum herum rennt er. | Riesenschädel in der Mitte |

![Vorher und jetzt](karten-asche/doors_toys.jpg)

### Vorsicht. Wirklich. (`hunt_powder`)

Lichtgedanke: frische Glut in den Kratern, zuletzt eine einzige Laterne im Dorf.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| An der Bruchkante | Bis hier durften die Arbeiter mit. Danach nur noch sie. | Felsblöcke |
| Unter dem Überhang | Was oben hängt, hängt nur, weil es noch nicht gemerkt hat, dass unten nichts mehr ist. | Felsblöcke |
| Der erste Krater | Ein Übungsschuss. So tief war er nicht geplant. | der Krater in der Mitte |
| Almas Pulverlager | Ordentlich beschriftet: Morgen, Übermorgen, Vorsicht. | Zelt |
| Die Sprengrinne | Eine Rinne, in der die Lunte lief. Man riecht sie noch. | Felsblöcke |
| Das verschüttete Dorf | Drei Dächer, ein Glockenturm. An einem Fenster steht noch ein Blumenkasten. | Glockenturm |

![Vorher und jetzt](karten-asche/hunt_powder.jpg)

### Der Stärkste von allen (`hunt_chainer`)

Lichtgedanke: Lava unter dem Damm, Fackeln an der Winde.

| Raum | Was ist der Ort? | Wahrzeichen |
|---|---|---|
| Endstation der Loren | Hier stiegen sie aus. Jeder bekam eine Nummer und ein Stück Kette. | Kran |
| Das volle Gleis | Lore an Lore, alle voll, alle für die Schmiede. Keine wurde je ausgeladen. | Schlot |
| Graben der Müden | Wer nicht mehr konnte, durfte sich hier hinlegen. Es war als Pause gemeint. | Kettenpfeiler |
| Die große Winde | Das größte Rad des Landes. Vierzig Leute drehten es, und es drehte sich trotzdem nicht schnell genug. | Zahnrad, doppelt so hoch wie die Helden |
| Der Ziehdamm | Links und rechts die Pfähle, dazwischen die Kette, dazwischen die Leute. | Kettenpfeiler |
| Wo die Kette abhob | Ein Ruck, und sie hob ab, mit der Sonne am anderen Ende. Der Boden trägt den Abdruck noch. | glühende Sonnenglieder |

![Vorher und jetzt](karten-asche/hunt_chainer.jpg)

## Freie Expedition

Drei Startwerte, jeweils alle Räume in der Reihenfolge des Kartenplans. Zehn Orte gibt es nur hier: Friedhof der Klingen, Bruch der Sonnenkette, Thron der Schlacke, Furt der Verbrannten, Die Glasorgel, Der große Zusammenstoß, Rat der Schlote, Das vergessene Fass, Versteck der Kettenknechte, Kammer der letzten Glut.

![Startwert 3](karten-asche/frei-3.jpg)
![Startwert 7](karten-asche/frei-7.jpg)
![Startwert 12](karten-asche/frei-12.jpg)

## Arena von Karhaz

![Rand der Arena](karten-asche/arena.jpg)

## Offen

- **Nicht geprüft:** echte Geräte, die freie Karte am PC-Format und die Wege der übrigen elf Karten im Bild.
- **Nah am Limit:** Die freie Expedition liegt 6 kB unter ihrer Grenze. Die alten Zufallsräume in `ashlands.ts` (`fights`, `keys`, `sides`) zieht keine freie Karte mehr. Sie sind noch Rückfall für Orte ohne eigenen Abschnitt. Ob es solche in den Aschelanden noch gibt, wäre zu klären; sonst können sie samt Szenen entfallen.
- **Kran, Fassung 0:** In `data/colliders` hat er unter dem Haken einen Körper, neben dem am Boden nichts zu sehen ist. `world.colliders` schlug darauf an. In den neuen Karten steht deshalb überall Fassung 1; die Karten von K4 nutzen Fassung 0 noch.
- **Fundstellen und Truhen** verteilt der Kartenbau nach den Räumen. Eine Fundstelle kann daher dicht an einem Teich oder einer Kiste liegen.
- Die Karten von K4 sind durch die feststehenden Wahrzeichen stellenweise um ein paar Kleinteile anders. Sie bestehen alle Tests, neue Bilder davon gibt es nicht.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Bühnenrahmen mit Vorhang** für die große Bühne im Felsentheater, etwa 12 m breit, 6 m hoch, offen in der Mitte.
- **Kuppelgerippe** für die Sternwarte: drei bis vier Bögen, die sich oben treffen, 14 m weit, gut zu durchblicken.
- **Esel** für die Karawanserei, stehend und liegend. Die Geschichte erzählt von ihnen, zu sehen ist keiner.
- **Salzberg** mit kristalliner Kante. Heute sind es große Schneewehen.
- **Kohleturm** aus Balken mit Schütte statt des Fabrikschlots.
