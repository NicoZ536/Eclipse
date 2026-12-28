# Umsetzung der Stilvorgabe

`docs/GRAFIKSTIL.md` ist die Vorgabe des Auftraggebers und wird nicht verändert. Sie geht bei Widersprüchen älteren Stilhinweisen
in `ARCHITECTURE.md` und `WORKPACKAGES.md` vor. Diese Datei hält nur fest, wie sie auf den Spielumfang angewendet wird.

## Zuordnung
Die Stilvorgabe beschreibt sechs Klassen und sieben Gebiete, der Spielumfang (Masterprompt) hat vier Klassen und fünf Regionen.
Der Umfang bleibt; das Aussehen wird übernommen. Namen im Spiel ändern sich nicht.

| Im Spiel | Aussehen nach Stilvorgabe |
|---|---|
| Wächter (`guardian`) | Paladin: Turm mit der Sonne im Rücken, Flügelhelm, Strahlenkranz; Elfenbein, Lapisblau, Gold |
| Schattenläufer (`shade`) | Schatten: gespannte Feder, Kapuze, zwei Klingen, lange Schalenden; fast schwarzes Leder, grelles Violett |
| Arkanist (`arcanist`) | Arkanistin: schlanke Säule, hoher Flügelkragen, schwebende Runen; Mitternachtsblau, Violett, Gold |
| Seelenrufer (`soulcaller`) | Nekromant: hängende Gestalt, Knochenmaske, zerfetzter Mantel, drei Seelenlichter; Grauschwarz, Knochen, Türkis |
| Heimatbasis (`hub`) | Zuflucht „Letztes Licht“ |
| Die Verlorenen Wälder (`woods`) | Der flüsternde Wald |
| Die Ruinen von Valtheris (`valtheris`) | Reich der Finsternis (Gassen, Gericht, Thronhof; Knochen, Schiefer, Altgold; Stoffe Schieferindigo statt Weinrot, weil Rot allein Angriffen gehört) |
| Das Versunkene Heiligtum (`sanctum`) | Das versunkene Königreich |
| Die Aschelande (`ashlands`) | Aschelande |
| Die Zitadelle der Eclipse (`citadel`) | Der Abgrund |
| Die Frostkrone (`frostcrown`) | Die Frostkrone |
| Die Wüste am Leuchtturm (`lightsands`) | Die vergessene Wüste, bei Nacht |
| Die Unterstadt (`undercity`) | keine eigene Vorlage; gebaut aus „Reich der Finsternis“: gemauerte Keller in Ziegel und Erde, Kerzenwachs und Messing als Licht, darüber Erdreich mit Wurzeln (`borders/cellarModels.ts`, `props/undercity.ts`). Requisiten der Frostkrone stehen hier verstaubt statt verschneit (`season` in `props/frost.ts`) |

Vernichter und Druidin haben keine Entsprechung; einzelne Motive dürfen bei Gegnern, Begleitern und Bossen einfließen
(z. B. Geweihkrone beim Hohlen Hirsch, Stahlkeil beim Gefallenen Wächter).

## Figuren bauen
Bausteine in `src/render/figures/parts`; neue Modelle setzen daraus zusammen, was zu ihnen passt, statt eigene Grundformen zu bauen.
- **Körper** (`body.ts`): `torso`, `arm`, `leg` mit Muskeln über `muscle`, unter Roben `leg({ from })`; `fist` umgreift die Waffe mit Fingern und Daumen, `open` streckt sie; `lock` für Haarsträhnen.
- **Gesicht** (`face.ts`): `head` mit `FaceOpt` (Höhlen, Lider, Nase, Lippen, Kiefer, Ohren). Charakter entsteht über die Werte, nicht über neue Netze.
- **Eigene Köpfe** (`character.ts`, `fineface.ts`): Begleiter und Bewohner tragen das feine Gesicht mit Mimikknochen (`faceBones` vor dem Zeichnen, `live` in `extra`). Charakter entsteht über `FaceBuild` (Kiefer, Kinn, Nase, Brauen, Wangen) und `age`; Haar über `hairShell` + `tress`, Bart über `fullBeard`, `moustache`, `plait`. Fell: `pelt.ts`.
- **Farbsätze** (`data/tints.ts`, `core/dye.ts`): Spielen mehrere dieselbe Klasse, trägt jeder `Actor.tint` 0–3. Satz 0 ist das gewohnte Aussehen, 1 Bernstein, 2 Tannengrün, 3 Schneeweiß (Seelenrufer: 2 Brombeere, 3 Nachtblau). Der Shader färbt nur Farbfamilien um (Gewand, Futter, Gold), erkannt an Buntrichtung und Buntheit; Haut, Haar, Knochen, Stahl und Leuchten bleiben. Es wechseln nur Uniforms: kein weiteres Netz, kein Programm, kein Zeichenaufruf. Neue Gewandfarben einer Klasse müssen in ihrer Familie bleiben (Arkanistin Blau und Flieder, Schatten Violett), sonst greift der Satz nicht. Ring, Zeichen und Karte nehmen `badge`. Ansehen: `figures.html?lineup=shade,shade,shade,shade&dye=0,1,2,3`. Bilderbogen aus allen Gebieten: `docs/farbsaetze.jpg`.
- **Begleiter und Bewohner:** Jede Figur hat eine große Fläche in eigener Farbe und ein Zeichen, das von oben trägt: Aldric Bärenfell und Tatzenschild (Ocker), Ilvara eisweißer Mantel und Armillarstab, Renn Spitzhut und Fuchsschwanz (Moosgrün), Seraphe Flügelhaube mit Lichtbogen, Brannoc Eisenarm und Hammer, Ysolde Blätterkragen und Buch (Tintenblau), Maera Kerzenkrone (Aschviolett), Corvin Rabenhut (Flaschengrün), Talla Schulterplatte und Halbmantel (Rostbraun), Wanderhändler Turmrucksack und rostroter Hut. Farben über `dye`/`plateOf` unverändert übernehmen.
- **Land im Morgen** (`morning_kit.ts`): Leinen, Wachs, altes Holz, Stroh und taubenblaue Livree; jede Figur trägt die helle Maske aus `mask`. Tuch, das abgerissen werden kann, hängt an `panelBones` statt an Ketten. `cover` am Modell heißt: Der Schild ist ein Teil der Figur, keine Schutzhülle. `lit` in `ExtraCtx` meldet das Tageslicht (`sunstruck`).
- **Rüstung** (`gear.ts`, `helms.ts`): `cuirass`, `pauldron`, `tassets`, `vambrace`, `greave`, `strap`, `belt`; Platten haben Dicke, Kante und Nieten (`studs`). Zeichen auf Stoff: `sunMark`, `starMark`; große Zeichen als gefüllter Aufnäher (`s.patch`, `sunMark({ star: true })`), er folgt den Falten und bleibt im groben Netz lesbar.
- **Klassen:** Wächter breit, Platte über Waffenrock, Sonne. Arkanist schmale Taille, Faltenrobe, Sternstickerei. Schatten drei Ledertöne, Lamellen, Messergurt. Seelenrufer offener Rippenkorb, Knochenanhänger, zwei zerrissene Stofflagen. Höhere Stufen fügen Formen hinzu, nicht nur Gold.
- **Stich:** Die Linien schwellen mit dem Schatten an und folgen der Form; an der Lichtkante bleibt die Fläche ruhig. Metall ist feiner gestochen als Tuch, damit helle Platten nicht streifig wirken.
- **Spielgröße zuerst:** Auf dem Telefon sind es hoch wie quer rund 30 Punkte je Meter, die Kontur ist auf Mittel einen Bildpunkt fein. Eine Figur wird darum zuerst dort beurteilt, über dem Boden ihres Gebiets. Zwei bis drei getrennte Flächen in hellem Mittelton (`raw`), Kopf oder Maske 1,2- bis 1,5-fach, ein großes Merkmal. Was schmaler als 5 cm ist, wird reine Tusche; Farbe zeigt ein Teil erst ab etwa 10 cm. Kleinteile gehören in `s.fine`.
- **Waffenstufen** (`weapons.ts`): Jede Stufe hat einen eigenen Umriss (schlicht, breit, Fehlschärfe, Fanghaken, Doppelhaken, Flamme; Hammer: wachsender Kopf, ab 2 Schnabel, ab 4 Zackenkranz). Breite wächst, Länge nie: Die Reichweite gehört der Simulation.
- **Bosse:** Der Zustand je Phase steht in großen Formen (breite Glutspalten, abgeplatzte Teile, hellerer Kern), nicht in feinen Rissen. Rot `#ff2f14` bleibt Angriffen vorbehalten, auch bei Umhängen.

## Feste Werte
- Kamera: Neigung 55°, Bildwinkel 35°, **keine Drehung** (auch keine Einstellung und keine Taste dafür). Zoom bleibt.
- **Hoch wie quer:** Auf dem Telefon zeigt die kurze Bildseite in beiden Lagen gleich viele Meter (`standOff` in `core/size.ts`), der Held ist also gleich groß. Kontur, Schraffur, Schattenkante, Vignette und die gespiegelte Sonne stehen im selben Verhältnis zur Figur. Was am Abstand der Kamera hängt, rechnet mit `standNow` oder `depthShift`; Strichstärken richten sich nach der kurzen Seite, nie nach der Bildhöhe.
- Sonne: links oben im Bild, 50° hoch; Schatten fallen nach rechts unten. Da die Kamera sich nie dreht, ist die Richtung in Weltkoordinaten fest.
- Ausgelegt und abgenommen wird auf 852 × 393 Punkten mit dreifacher Pixeldichte.
- Tusche `#160f24`; Umgebung unter 25 %, Figuren unter 65 % Sättigung; höchstens zwei Leuchtfarben je Raum (eine kühle, eine warme).
- Rot `#ff2f14` ausschließlich für gegnerische Angriffe. Keine rote Dekoration, keine roten Knöpfe am Boden, keine roten Eigenfähigkeiten.
- Bodenringe: eigener Held Koronagold gezackt, Partner und Begleiter Seelentürkis, Gegner dünn rot, Elite und Bosse Runenkreis. Zu dritt und zu viert tragen die Mitspieler Seelentürkis `#44e6cf`, Saphir `#5c92ff` und Rosenlicht `#f06ab8` (einzige Quelle: `src/data/mates.ts`), dieselben Farben wie in Gruppenanzeige, Namen, Sprechblasen und Unterhaltung, nach dem Platz in der Gruppe. Sie bleiben auch bei Farbfehlsichtigkeit unterscheidbar (geprüft in `tests/ui.party.test.ts`); ein Name oder Zeichen steht immer dabei. Die Ringe der Spieler liegen über Zonen und Kuppeln.
- Kamera, allein wie zu mehreren: Der eigene Held steht beim Spielen immer in der Bildmitte (Wunsch des Auftraggebers). Gefährten, Boss und Leuchtturm ziehen nicht am Ausschnitt, sie öffnen ihn nur; wer draußen steht, hat eine Randmarke.
- **Abweichung von „Sichtfreiheit“ (Wunsch des Auftraggebers nach dem Spielen):** Nichts schrumpft oder rückt mehr. Bäume, Säulen, Bögen, Mauern, Häuser und Tore behalten immer Form, Größe und Platz. Nur wo sie Held, Mitspieler oder nahe Gegner verdecken, öffnet sich weich ein Sichtfenster: Die Fläche dünnt zur Mitte auf Stichlinien in Schraffurrichtung aus, Fuß, Tuschekontur und Schatten bleiben stehen. Keine Transparenz.
- Schriften: Cinzel (Überschriften), Alegreya Sans (Text), Caveat Brush (nur Handschrift unter den Schildbildern), lokal gebündelt, Lizenzdatei beilegen.

## Bewegung der Umgebung
- Was lebt, bewegt sich: Feuer, Stoff, Ketten, Laternen, Rauch, Kristalle, Runen, Glut, Wasser, Pflanzen. Totes Material (Fels, Mauer, Kiste, Knochen) steht still, damit jede andere Regung am Boden Gegner oder Gefahr bedeutet.
- Eine Quelle: Der Anstrich eines Teils trägt `move` (`src/render/core/move.ts`), der Vertexschritt rechnet daraus die Lage. Keine zusätzlichen Zeichenaufrufe, Lichter oder Rechenarbeit je Bild auf dem Hauptfaden.
- Fest bleibt, was befestigt ist: Flammen am Fuß, Tuch an der Stange, Laternen am Haken. Zusammenstoßende Teile bekommen dieselbe Funktion, sonst reißt die Naht.
- Die Phase kommt aus dem Ort und dem Teil, Nachbarn laufen nie im Gleichtakt. Feuer und sein Licht atmen mit demselben Takt.
- Ausschlag höchstens 17 cm, weil der gespeicherte Schatten stehen bleibt. Rauch, Funken und Sporen werfen keinen Schatten.
- Rauch steigt als einzelne geschwungene Striche mit Licht- und Schattenseite aus einer sichtbaren Öffnung oder Glut. Rauch, Funken und Sporen tragen `SURF.air`: keine Schraffur und keine Tuschekontur, denn auf dem Telefon deckte die Linie die wenigen Bildpunkte zu.
- Stichlinien wandern nicht: Helligkeit ändert sich nur auf leuchtenden Flächen, bei Metall und Wasser über den Glanz.
- „Weniger Bewegung“ dämpft alles gemeinsam (`motion` in `core/world.ts`). `tests/render.motion.test.ts` hält je Art fest, was sich bewegen muss.

## Turmlicht der Wüste
- Der Strahl ist Teil des Weltmaterials (`BEAM_GLSL` in `core/world.ts`, Werte aus `environment/beam.ts`), kein aufgelegtes Bild: außen kühles Papier, innen warmes. Goldener Saum an seinen Kanten, **türkiser Saum = Schatten, hier ist es sicher**, drei Strichlinien laufen der wandernden Kante voraus (0,4 / 0,8 / 1,2 s).
- Schatten liegen als Abstandskarte vor (dieselbe Rechnung wie `isShaded`); zerbrechliche Steine trägt sie nach. Ein Test vergleicht beide.
- Baustoffe stehen in `props/desertKit.ts` (Dünensand, Sandstein, Messing, Leinen, Kacheln). `moss` ist im Farbsatz der angewehte Sand; Schnee aus den Winterrequisiten wird dort zu Sand, Eis entfällt (`Kit.add`).
- Kräftige Farben: `rich` im Farbsatz mischt die Bodenfarben zu satteren, `dusk` färbt Schatten blauviolett und senkt Unbegehbares ins Nachtblau. Beides gilt nur in der Wüste.
- Der Turm ist gedrungen, weil die Kamera steil blickt; nahe seinem Fuß weicht sie etwas zurück und schaut zu ihm hinauf.

## Land im Morgen
- **Ein Wert führt das Bild:** `run.sun` (0..1) schiebt in `environment/sunrise.ts` Sonne, Himmelslicht, Dunst, Schattenlänge und Farbkorrektur vom Zustand vor Sonnenaufgang (Taubenblau, Pflaume, warmer Dunst im Osten) zum vollen Morgen. Alte Gebiete mit `spec.early` gehen nur den halben Weg. Die Sonne bleibt auf ihrer Seite, sie steigt nur von 31° auf 50°.
- **Helle Plätze** (`fx/zonesMorning.ts`) sind Papierweiß mit Goldrand: Kreis mit Strahlenkranz, Streifen mit dem Schatten der Fenstersprossen. Sie liegen unter jeder Gefahrenfläche.
- **Bedienbares trägt Gold:** Tuch und Laden zeigen eine goldene Sonne, und durch ihre Ritzen drückt Licht. Äpfel, Blumen und Ähren sind golden, weiß oder lavendelblau, nie rot. Blüten und Ähren tragen `SURF.air`, damit die Tuschekontur sie nicht zudeckt.
- **Rand:** Obstbäume, Hecken und Feldmauern (`borders/morning.ts`), keine Ruinen.
- **Gegner und Bosse** (`fx/zonesMorningFoes.ts`, `zonesMorningFoesGround.ts`, `morningFoeModels.ts`, `recipes/morningFoes.ts`): Jede Fläche zeigt ihren Stoff als Körper: Rollen, Tücher, Fäden, Teppiche, schwarzes Wachs, Stroh, Messing. Was nur anzeigt (`still`), trägt Pflaume, Leinen oder Messing. Folgen mehrere Flächen aufeinander, bleiben die späteren blasse Schraffur, bis sie an der Reihe sind (`late` in `zonesLooks.ts`: Teppiche, blinde Hiebe). Auf hellen Plätzen verschwinden Körper unter 0,4 m Höhe im Bodenbild, darum hängen Fäden dort höher und sind bernsteinfarben.

## Miteinander (Oberfläche)
- Alles Gemeinsame liegt in `src/ui/social`; einziger Zugang zum Dienst ist `SocialApi`. Fremde Texte und Namen werden nur als Text eingesetzt.
- Türkiser Rand = jemand möchte etwas von dir (Einladung, „Kommst du mit?“, Taste an einer Figur). Koronagold bleibt die eine Haupthandlung.
- Auf dem Smartphone gibt es das Spiel nur quer; hochkant steht allein der Hinweis zum Drehen (`src/ui/turn.ts`).
- Hinweise liegen in schmalen Fenstern oben unter den Menütasten, nie im Bereich der Daumen; Fristen zeigt der Ladering aus `core/ring.ts`.
- Sprechblasen sind helles Papier mit Tusche und einem Rand in der Farbe des Sprechers. Fremde Namen sind klein und gedämpft; Freunde tragen einen Punkt, die Gruppe Farbe und Raute. Sich deckende Namen weichen aus; findet einer keinen Platz, entfällt er, Fremde zuerst.
- Schnellchat: am PC und Gamepad ein Rad, am Telefon eine Leiste über den Kampftasten. Felder mindestens 44 Punkte hoch und breit.
- Ansehen ohne Dienst: `node src/ui/dev/social.mjs`, Bilder über `src/ui/dev/shots.mjs` (Szenen `soc_…`). Der Nachbau gelangt nicht in den Bau.

## Effekte und Bossbewegung
- **Stoff statt Leuchten:** Effekte sind gezeichnete Körper mit Tuschekontur und zwei Lichtstufen (Brocken, Splitter, Wellenkämme, Staubschwaden, Bodenrisse, Schnittbögen). Leuchten bleibt dem Kern vorbehalten. Ein Treffer ist nach Bruchteilen einer Sekunde vorbei, liegen bleiben nur Spuren am Boden.
- **Zeichen des Kampfes:** Jedes Ereignis hat genau eine eigene Zeichnung, damit man es ohne Farbe erkennt. Hieb = Sichelschnitt, Klauen = drei Risse, schwerer oder kritischer Treffer = Zackenstern, Block = goldener Wappenschild (blau: Schutzschild hält), Ausweichen = Windwirbel, Heilung = Blätterkreuz, Stufenaufstieg = aufgehende Sonne, Tod = aufsteigende Seele. Wunden eines Helden sind rot, aber nur an der Figur. Bei verringerter Bewegung stehen die Zeichen still.
- **Dreiklang:** Ansatz, Schlag, Nachklang. Der Schnittbogen läuft mit der Klinge und steht danach noch kurz als Schraffur in der Luft; Zauber schwingen, reißen vor der Stabspitze auf und lassen einen Wirbel zurück.
- **Gefahr zuerst:** Rot und Orange auf dem Boden nur als Gefahrenfläche. Solange eine Fläche lädt, wächst und liegt auf ihr nichts Aufrechtes; rettende Kreise sind hell und liegen über jeder Gefahr. Risse haben geknickte Arme, Bodenwellen im Auftakt sind flach.
- **Bosse:** Jede Fähigkeit hat eine eigene Bewegung aus Ausholen, Schlag und Erholung. Die Waffenspitze ist spätestens 0,02 s nach dem Treffer der Simulation am Ziel. Dazu kommen eigene Bewegungen für Auftritt, Phasenwechsel, Taumeln, Tod und kleine Gesten im Stehen.
- **Zustände:** je Figur ein ruhiges Zeichen über dem Kopf, das wichtigste gewinnt; Bosse tragen keins. Schutz und Unverwundbarkeit stehen am Boden oder am Umriss, die Figur behält ihre Farben.

## Ziele der Aufträge
- **Ein Blick genügt:** Um jedes Ziel steht eine Szene aus vorhandenen Requisiten, hinter und neben dem Ziel. Der Platz davor bleibt frei, und kein Baum steht zwischen Kamera und Ziel.
- **Ring:** Gold heißt benutzbar, Violett heißt versiegelt (erst kämpfen). Rot bleibt den Angriffen.
- **Käfige** sind für den Blick von oben gebaut: tiefer Reifen, hohe Haube, breite Lücke zur Kamera. Die Gefangenen wenden sich dem Betrachter zu und tragen die Kleidung ihres Gewerbes.
- Seitlich stehende Ziele drehen sich halb zur Kamera, damit Bücher und Altäre nicht von der Kante zu sehen sind.

## Zuflucht im Lauf der Geschichte
- Vor Brannoc steht auf jeder Ausbaustufe derselbe Amboss (`anvil`, Platz: `ANVIL` in `src/sim/world/gen/hub_sites.ts`); seine Schläge sind darauf eingemessen (`tests/world.hub.anvil.test.ts`).
- Der Hof besteht aus benannten Orten (Küche, Sitzrunde, Brunnen, Standbild, Holzplatz, Schaukel an der Linde …), je Ort ein Satz in `docs/befunde/karten-zuflucht.md`. Mit jeder Ausbaustufe wird jeder Ort wohnlicher; vorher liegt dort ein ärmlicher Vorläufer im selben Maß (`POOR` in `hub_body.ts`).
- Was in `hub_dress.ts` keinen Platz findet, fällt ohne Meldung weg. Neue Wahrzeichen deshalb in `tests/world.hub.test.ts` („stehen wirklich da“) eintragen. Plätze der Geretteten: `GUEST_SPOTS` in `hub_sites.ts`.
- Bilder je Ort, Ausbau und Kapitel: `node e2e/zuflucht.mjs <ordner>`.
- Nach jedem Kapitel zieht ein, wen und was es gebracht hat (`src/sim/world/gen/hub_life.ts`): Leute, Vorräte, Werkplätze, Leinen. Bogen: `docs/befunde/zuflucht-kapitel.jpg`.
- Bis zum Herz der Eclipse bleibt es Abend mit der schwarzen Sonne im See. Danach gilt `DAY` (`environment/theme.ts`, `MapSpec.dawn`): Tageslicht, grüne Wiesen, helle Sonne im Wasser, dazu Festtafel, Garten und Jorens Grab (`hub_dress.ts`, `furnishDay`). Die Baustoffe bleiben dieselben.
- **Jeder sieht seinen eigenen Stand, alle laufen über denselben Hof.** Körper und Objekte sind in jedem Ausbau und nach jedem Kapitel gleich (`hub_body.ts`). Neues steht nur dort, wo ohnehin niemand laufen kann. Wo später Festes hinkommt, liegt vorher gleich großes Gerümpel. Geprüft in `tests/world.hub.life.test.ts` und `tests/world.colliders.test.ts`.
- Leute im Hintergrund haben gröbere Netze (`environment/folk.ts`) und verschwinden außerhalb des Bildes. Kinder laufen am Rand des Platzes und halten nur den eigenen Helden Abstand.

## Abnahme
Je Gebiet, Klasse, Gegner und Boss ein Bild bei 852 × 393 gegen die Abschnitte 2 bis 12 der Vorgabe prüfen. Die Leistungsziele für Safari auf dem iPhone gelten weiter:
Bei „Niedrig“ darf die Schraffur vereinfacht werden, Kontur, zwei Lichtstufen, Farben und Gefahrenflächen bleiben.
