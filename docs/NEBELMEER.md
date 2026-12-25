# Das Nebelmeer – Arbeitsblatt für Etappe 6

Verbindlich für alles, was an E6 gebaut wird. Geschichte: `INHALTE.md`, Abschnitt 3, E6. Texte: `SCHREIBSTIL.md`. Stil: `GRAFIKSTIL.md`; hier Schiefergrün, nasses
Holz, Salz und Tang, dazu warme Signalfeuer. Kein Rot außer an Angriffen, keine Umfärbungen, keine Platzhalter. Schalter: `SEA_READY` in `data/stages.ts` (Etappe 6), bleibt aus. Der Weg öffnet sich nach Arnulf und Frauke (Etappe 5), Level 31 mit Kapiteln, 26 ohne.

## Geschichte in einfachen Sätzen
- **Was ist hier?** Als es dunkel wurde, sind Hunderte mit Schiffen aufs Meer geflohen. Dann kam der Nebel, und keiner fand zurück. Ihre Urenkel leben noch auf den Inseln.
- **Warum jetzt?** Seit die Sonne wieder scheint, reißt der Nebel auf. Reesa sieht nachts Lichter auf dem Wasser. Auf den Inseln weiß niemand, dass es wieder Tage gibt.
- **Wer lässt sie nicht heim?** Kapitänin Runa. Sie hat die Flotte angeführt und allen versprochen, sie nie zurück zu den Toten zu bringen. Sie ist gestorben und hält ihr Wort noch immer.
- **Was tun wir?** Auf drei Inseln steht ein altes Signalfeuer. Früher hieß es: „Die Küste ist sicher.“ Brennen zwei davon, hebt sich der Nebel vor Runas Insel, und sie muss uns anhören.
- **Wie endet es?** Runa sieht vom Deck aus den Morgen. Ihr Versprechen ist erfüllt, denn die Küste ist wieder sicher. Sie gibt den Schlüssel heraus, den ihr der Rat von Valtheris
  mitgegeben hat: Er gehört zur Unterstadt (führt zu E7).
- **Corvin:** Seine Großeltern erzählten von einer Schwester, die auf das letzte Schiff gestiegen ist. Ihre Enkelin Swantje lebt auf Heringsholm. Corvin hat also Familie und damit ein Zuhause.

| Insel | Kennung | Was man sieht | Wer kämpft und warum |
|---|---|---|---|
| Heringsholm | `holm` | bewohntes Fischerdorf auf Pfählen, Netze, Räucherhütten | `net_master` **Sönke, der Netzmeister**: Seine zwei Söhne sind hinausgefahren und nie wiedergekommen. Er spannt Netze um den Hafen, damit niemand mehr ertrinkt. |
| Glockenriff | `reef` | Felsen, Seehöhlen, ein Turm mit Nebelglocke | `fog_ringer` **Gesche, die Glöcknerin**: Ihre Glocke hat Schiffe am Riff vorbeigeführt. Das Riff ist gewachsen, sie läutet weiter, und jetzt lockt der Klang die Schiffe auf die Felsen. |
| Wrackstrand | `wrecks` | Schiffsrippen, Masten, Strandgut | `wreck_bosun` **Harm, der Bootsmann**: Runa hat ihm befohlen, jedes Boot zu zerlegen, damit keiner heimfährt. Niemand hat den Befehl aufgehoben. |
| Runas Wacht | `watch` | gestrandetes Flaggschiff „Morgenstern“ | `fleet_captain` **Kapitänin Runa** (Boss) |

## Kapitel
Fünf Schritte führen zu Runa: Boote heimlotsen, Sönke, Gesches Glocken, Harms Holz, das dritte Feuer. Dazu neun freie Aufträge, ein Wunsch und zwei Rückwege nach Valtheris und ins Heiligtum. Jeder spielt auf einer eigenen Karte (`gen/sections/mistsea`), nie auf der großen Seekarte. Die Seekarte mit freier Fahrt und zwei nötigen Feuern gibt es nach dem Kapitel und auf höheren Graden.

**Was in den Abschnitten anders ist als auf der Seekarte:**
- **Bootsstrecken** (`A=B` im Grundriss) sind höchstens 40 m lang und führen immer zur nächsten Insel, nie zurück. Abgelegt wird erst, wenn an Land alles erledigt ist (`world/sea/legs`).
- **Watt statt Sandbänke:** Flache Stellen sperren nie den Weg. Bei Flut watet man langsamer, und die Ertrunkenen stecken fest und erleiden mehr Schaden. Aale, Krabben, Möwen und Sängerinnen nicht. Ebbe und Flut wechseln alle 32 s.
- **Jede Fahrt bringt eine eigene Gefahr** (`data/quests/moments/mistsea_boat`): Strudel, Riff und Rücken · Schallringe, hinter Felsen ist es still · Strömungen quer und längs · Wachboote mit Laternen · falsche Lichter, die das Boot anziehen · Kanonen und Suchlichter.
- **Runas Kampf prüft genau das:** Breitseite (Einschläge auf dem Wasser), kippendes Deck (Ablauf `tilt`), Nebel mit Laternen (Ablauf `fog`).

Texte: `src/data/chapters/mistsea.ts`, `src/data/story/chapters/mistsea.ts`, `src/data/story/sea.ts`. Bericht: `befunde/kapitel-nebelmeer.md`.

## Seefahrt
- Start am Steg. Das Boot liegt an einem Anleger (`landing`). Einsteigen holt die ganze Gruppe an Bord, Aussteigen bringt alle an Land: Niemand bleibt allein zurück.
- **Rudern:** Jeder Mensch an Bord rudert mit der gewohnten Bewegung. Die Richtungen werden gemittelt; ziehen alle in dieselbe, fährt das Boot schneller (bis +25 % zu viert). Begleiter rudern mit.
- **Boot:** hält 100 Punkte. Felsen, Strudel und auftauchende Rücken kosten Planken. Bei 0 kentert es: Die Gruppe wird an den letzten Anleger gespült, verliert ein Viertel ihres Lebens, und das
  Boot liegt geflickt daneben. Kein Lauf endet auf dem Wasser.
- **Wege mit Wahl:** Zwischen den Inseln gibt es je eine ruhige, lange und eine kurze, gefährliche Fahrrinne. Am kurzen Weg treibt Strandgut (Beute). Kein Auftrag zwingt auf den kurzen.
- **Reihenfolge:** frei. Mit jedem entzündeten Feuer werden die übrigen Inseln stärker (zählt als Tiefe). Zwei Feuer öffnen Runas Wacht; wer das dritte auch entzündet, kämpft gegen Runa mit
  Licht an Deck (drei Lichtinseln statt zwei) und bekommt eine bessere Truhe.
- Kämpfe finden an Land statt. An Bord sind Angriffe, Ausweichen und Fähigkeiten gesperrt, die Gefahr liegt im Steuern.

## Ebbe und Flut
- Ein Umlauf dauert 100 s: 50 s Ebbe, 50 s Flut. 8 s vorher kündigt ein Horn den Wechsel an, das Wasser steigt sichtbar. Der Text dazu kommt nur bei der ersten Ebbe und der ersten Flut, danach nur noch für den, der bei kommender Flut auf einer Sandbank steht.
- **Ebbe:** Sandbänke fallen trocken. Zu Fuß erreicht man Watten mit Truhen, Abkürzungen und die Nachbarinsel. Das Boot muss außen herum.
- **Flut:** Das Boot fährt über die Bänke. Wer noch darauf steht, wird sanft an den nächsten Rand gespült (kein Schaden).
- Prielaale sind bei Flut stark und liegen bei Ebbe auf dem Trockenen. Jeder Zwischenboss und Runa nutzen die Gezeiten, siehe unten.

## Gegner (Material: nasses Holz, Seil, Tang, Muschel, Salz)
| ID | Name | Gestalt und Kampf | Bewegungen |
|---|---|---|---|
| `wreck_sailor` | Ertrunkener Matrose | Ringelhemd, Ölzeug, ein Arm ein Enterhaken; zieht heran | attack1, throw |
| `shell_crab` | Panzerkrabbe | breit, Muschelpanzer aus Bootsplanken, eine große Schere; vorn gepanzert, von hinten verwundbar | attack1, slam, guard |
| `storm_gull` | Sturmmöwe | groß, zerzaust, Tau um den Hals; kreist und stößt herab | dash, roar |
| `anchor_hauler` | Ankerträger | Hüne mit Anker an der Kette; der Anker steckt nach dem Wurf fest | throw, sweep, slam |
| `fog_singer` | Nebelsängerin | schmal, Schleier aus Nebel; ihr Lied zieht langsam zu ihr, Unterbrechen bricht es | channel, cast |
| `lure_fisher` | Irrlichtfischer | gebückt, Angel mit leuchtendem Köder; der Köder sieht aus wie eine Laterne | throw, attack1, dash |
| `creek_eel` | Prielaal | lang, taucht aus Watt und Wasser auf (`actor.y`); bei Ebbe träge | attack1, leap, spawn |

## Bosse
- `net_master` **Sönke** (scale 1.8): wirft Netze. Liegt er bei Ebbe im Schlick, klebt sein eigenes Netz fest. Zwei Phasen.
- `fog_ringer` **Gesche** (scale 1.7): läutet Schallringe; bei Flut wandern sie schneller, hinter Felsen ist man sicher. Zwei Phasen.
- `wreck_bosun` **Harm** (scale 1.9): zerlegt die Deckung (Bootsrümpfe) mit der Axt; die Flut schwemmt neue an. Zwei Phasen.
- `fleet_captain` **Runa** (scale 2.2): Säbel, Fernrohr, Mantel aus Segeltuch. 1 Säbel und Befehle, 2 das Deck neigt sich mit der Flut, 3 Nebel verschluckt alles außer den Lichtinseln.
  Schatten: Nur wer im Licht eines Signals steht, sieht ihre Angriffe früh genug. Alle Angriffe bleiben mindestens 0,8 s angekündigt.

## Umfang
Vier Orte, sieben Gegner, vier Bosse, zehn Ereignisse, achtzig Raumbausteine, zehn Aufträge und Ziele, zwei Bewohner (`swantje`, Bootsbauerin; `onno`, Fischer und Koch), Rohstoff
`seaamber` „Nebelbernstein“. **Öffnet:** den Hafen in der Zuflucht: Swantje baut Boote (schneller, stärker, mehr Laderaum), Onno kocht vor der Abfahrt.

## Technik
- Gebiet `mistsea`, eigener Kartenbau (`gen/sea`), denn Inseln sind nicht zu Fuß verbunden. `REGION_GATE.mistsea = 'eclipse_heart'`.
- Sandbänke sind immer begehbarer Boden; die Flut schließt sie mit Toren (`Gate.look = 'tide'`). So stimmen Wegfindung, Netz und Vorhersage ohne Sonderfall.
- Boot: Objekt `boat` (Ort und Richtung werden übertragen), an Bord trägt man den Zustand `aboard`; die Vorhersage hält die eigene Figur dann still.
- Nichts Sichtbares in `mem`. Laufdaten zusätzlich und freiwillig in `RunState.sea`.

## Stand
- [x] Schalter, Kennungen, Kartenbau · [x] Boot und Gezeiten · [x] Gegner · [x] Bosse · [x] Ereignisse, Aufträge, Ziele · [x] Geschichte · [x] Figuren
- [x] Umgebung · [x] Seekarte und Anzeige · [x] Hafen · [x] Klänge (Stellvertreter, Liste in `INHALTE.md`, Abschnitt 6) · [x] Funde · [x] Abnahme nach `INHALTE.md` Abschnitt 4, Bericht `befunde/etappe6.md`

## Wo was liegt
| Was | Datei |
|---|---|
| Kartenbau: vier Inseln, Anleger, Fahrrinnen, Sandbänke | `sim/world/gen/sea/` |
| Boot, Gezeiten, Signalfeuer, Hafen | `sim/world/sea/` |
| Gegner und Bosse | `data/enemies/mistsea.ts`, `data/bosses/{net_master,fog_ringer,wreck_bosun,fleet_captain}.ts`, Hirne in `sim/ai/` |
| Seekarte, Gezeitenleiste | `ui/hud/seachart.ts`, `ui/hud/sea.ts`, Kartenfenster `ui/panels/map.ts` |
| Hafen in der Zuflucht | `data/harbor.ts`, `meta/harbor.ts`, `ui/panels/harbor.ts` |
| Klang | `audio/sea.ts` |
| Browserlauf | `node e2e/gebiet.mjs <ordner> --region mistsea` (Steuermann in `e2e/solo/sail.mjs`) |
| Ansichten | `node src/ui/dev/shots.mjs <ordner> seaPier,seaBoat,seaSoon,seaMap,seaMapLate pc,ip,hoch` |
