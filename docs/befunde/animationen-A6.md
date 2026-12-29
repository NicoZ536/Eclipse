# Bewegungen Paket A6: elf Bosse

Ausgangsstand 0840b95e, Zweig `claude/figuren-bewegung-6`. Überarbeitet: Ratsherr, Kettenführer, Schmiedetochter, Schmiedevater, Weberin, Haushofmeister, Lichtwärterin, Netzmeister, Nebelläuterin, Bootsmann, Kapitänin. `src/sim` und `src/data` sind unverändert: Zeiten, Reichweiten, Warnflächen und Treffer bleiben. Bei Tripo, ElevenLabs und Suno wurde nichts erzeugt.

## Wie die Schläge jetzt entstehen

Neu ist `models/force_kit.ts`. Eine Handlung wird weiter aus wenigen ganzen Haltungen geschrieben, der Baukasten löst die Glieder zeitlich voneinander:

- **Kraftkette:** Fuß, Hüfte, Bauch, Brust, Hand, Waffe, freie Hand. Bei der Auslösung steht die geschriebene Haltung, deshalb passt sie zur Warnfläche.
- **Schritte statt Gleiten:** Ein Fuß, der am Boden den Ort wechselt, hebt ab, schwingt durch und setzt auf. Das gilt auch für Auftritt, Wandlung, Taumeln und Tod.
- **Ausholen:** kriecht bis zur größten Spannung weiter.
- **Ausklang:** Hüfte, Brust, Kopf und freie Hand schwingen nacheinander aus.
- **Spätere Phasen:** 43 Fähigkeiten haben ab einer späteren Phase eine eigene Fassung (`id@2`). Die übrigen spielen in jeder Phase dieselbe Bewegung.

### Gemeinsame Dateien

- `figure.ts`: sucht in `moves` zuerst `id@Phase`. Ohne solchen Eintrag bleibt alles wie zuvor.
- `anim/gaits.ts`: nur die Zeile der Kapitänin.
- `life_chain`, `life_under`, `life_desert`, `life_mist`, `life_morning`: nur Einträge der elf Figuren. Die Bewohner Frauke, Arnulf, Osric und Albrecht behalten ihre Bewegungen.
- `fleet_captain.bin`: mit `rueckseiten.mjs` nachgezogen, weil die neue Haltung ihres Mantels Innenseiten zeigte. chain_daughter wurde nicht neu umgewandelt.

## Messwerte

`tools/modelle/schwung.mjs`, Phase 1, vorher → nachher. „Auffällig“ zählt Handlungen mit mindestens einem Hinweis des Werkzeugs; die Schwellen sind Hinweise, keine Fehlergrenzen.

| Figur | auffällig | größtes Gleiten (cm) | schnellste Waffenspitze (m/s) |
|---|---|---|---|
| chain_marshal | 8 → 2 von 8 | 28 → 4 | 84 → 42 |
| chain_daughter | 6 → 4 von 6 | 35 → 5 | 102 → 89 |
| chain_father | 6 → 5 von 6 | 28 → 4 | 103 → 79 |
| councilman | 7 → 5 von 8 | 37 → 5 | 107 → 67 |
| light_keeper | 8 → 4 von 8 | 11 → 8 | 121 → 70 |
| net_master | 5 → 2 von 5 | 24 → 5 | 89 → 24 |
| fog_ringer | 5 → 3 von 6 | 28 → 6 | 116 → 95 |
| wreck_bosun | 5 → 4 von 6 | 7 → 4 | 139 → 106 |
| fleet_captain | 7 → 7 von 7 | 36 → 6 | 134 → 97 |
| cloth_weaver | 7 → 6 von 8 | 9 → 9 | 78 → 33 |
| house_steward | 12 → 5 von 12 | 33 → 14 | 122 → 92 |
| **zusammen** | **76 → 47 von 80** | | |

47 Handlungen behalten Hinweise. Bei Schlägen von oben meldet das Werkzeug „Hüfte führt nicht“, weil dort gebeugt und nicht gedreht wird. Bei der Kapitänin stammen fünf Hinweise vom Ruck der leeren linken Hand beim Zurücknehmen vom Rücken; im Bild fiel er nicht auf.

### Rechenzeit

`tests/figures.bench.ts` mit 30 gleichen Figuren, bester Lauf von vier, Millisekunden je Bild. Die ersten fünf wurden einzeln und abwechselnd gemessen, die übrigen mit beiden Fassungen gleichzeitig.

| Figur | vorher | nachher |
|---|---|---|
| chain_marshal | 1,20 | 1,19 |
| fog_ringer | 1,65 | 1,64 |
| fleet_captain | 1,40 | 1,43 |
| net_master | 1,29 | 1,22 |
| wreck_bosun | 0,92 | 0,91 |
| chain_daughter | 0,84 | 0,74 |
| chain_father | 0,87 | 0,89 |
| councilman | 0,78 | 0,70 |
| light_keeper | 0,74 | 0,72 |
| cloth_weaver | 1,04 | 1,07 |
| house_steward | 1,24 | 1,22 |

Einzelne Läufe schwanken um 5 bis 10 %. Die Vorgabe „höchstens wie vorher“ ist bei Kapitänin, Schmiedevater und Weberin um 2 bis 3 % verfehlt, das liegt innerhalb dieser Schwankung. Die Kapitänin wurde vor der letzten Änderung ihrer Mantelkapseln gemessen (gleiche Anzahl, andere Radien). Der Messstand spielt die allgemeinen Schläge, nicht die eigenen Fassungen je Fähigkeit und Phase.

## Die Figuren

### chain_marshal – Kasimir, der Kettenführer
Ein alter Offizier, der eine Kette führt wie andere ein Pferd: Der Leib dreht sich aus der Hüfte ein, die Kette kommt später an als er. Er befiehlt mit kleinen Zeichen und stampft nur, wenn Ordnung fehlt.
Alles neu: Kettenhieb, Lanzenstoß, Fangwurf, Stampfen, Guss, Binden, Befehl, dazu Auftritt, Wandlung, Taumeln und Tod. Die Hüfte führt jetzt bei der mittleren Handlung 150 ms vor der Waffe, vorher 0.
![Bogen](animationen-A6/chain_marshal.jpg)

### chain_daughter – Frauke
Jung, kräftig und ungeduldig: Sie holt weit aus und springt dem Hammer hinterher. Nach dem Schlag ist sie schon beim nächsten.
Alle Fähigkeiten, Auftritt, Wandlung, Taumeln und Tod neu geführt. Der Hammer ruht jetzt außen und verdeckt das Gesicht nicht mehr.
![Bogen](animationen-A6/chain_daughter.jpg)

### chain_father – Arnulf
Er hebt den Hammer nicht, er lässt ihn schwingen: Knie und Rücken machen die Arbeit, die Arme halten nur. Nach jedem Schlag braucht er einen Atemzug.
Alle Fähigkeiten und Szenen neu geführt; der Hammer geht nicht mehr vor dem Gesicht vorbei. Aus der Seite gesehen verdeckt der große Kopf des Hammers im Stand weiter das Gesicht.
![Bogen](animationen-A6/chain_father.jpg)

### councilman – Osric
Ein Beamter, der nie kämpfen musste: Er schlägt mit dem Hammer Urteile, steif und von oben herab. Wenn die Ordnung bricht, duckt er sich.
Hammer, Schlüssel, Beschluss, Schlösser, Lauschen, Menge, Zeugen und das Zusperren haben eigene Haltungen. Während der 17 Sekunden des Zusperrens atmet, horcht und zuckt er, statt starr zu stehen (12,2 s starr → 0,13 s).
![Bogen](animationen-A6/councilman.jpg)

### light_keeper – Nesrin
Hundert Jahre allein im Turm: Sie geht sparsam mit ihrer Kraft um und richtet Licht mehr, als dass sie schlägt. Nur wenn der Haken trifft, geht alles hinein.
Ausschläge um rund 30 % größer, eigene Bewegung für das Rufen der Motten, Haken beim Mitdrehen neben statt vor dem Gesicht.
![Bogen](animationen-A6/light_keeper.jpg)

### net_master – Sönke
Ein alter Fischer, der Lasten mit dem Rücken zieht: breiter Stand, Hand über Hand, nie schneller als nötig. Das Bleinetz schwingt er aus der Hüfte.
Haken, Bleinetz, Wurf, Einholen und Reihen neu. Beim Schleppen reißt er die Leine jetzt Schritt für Schritt nach.
![Bogen](animationen-A6/net_master.jpg)

### fog_ringer – Gesche
Sie führt den Klöppel, als hinge daran noch die Glocke: Er pendelt, und sie geht mit. Beim Läuten wiegt sich der ganze Körper.
Schwung mit Kreuzschritt, Läuten in drei Schlägen mit Tief und Hoch, großer Schlag mit dreimaligem Anpendeln.
![Bogen](animationen-A6/fog_ringer.jpg)

### wreck_bosun – Harm
Ein Schiffszimmermann, der sein Leben lang Holz gespalten hat: Er stellt sich hin, holt aus und lässt das Beil arbeiten. Befehle gibt er mit dem Pfiff, nicht mit Worten.
Hieb mit Schritt, Spalten, Splitterhagel, Masten (erst Gebrüll, dann Hieb) und Pfiff neu.
![Bogen](animationen-A6/wreck_bosun.jpg)

### fleet_captain – Runa
Fechterin und Befehlshaberin: gerader Rücken, freie Hand auf dem Kreuz, kein Schritt zu viel. In den späteren Phasen wird sie nicht wilder, nur schneller.
Alle Hiebe neu, Gruß nach dem Säbelhieb, eigene Befehle für Entern und Mannschaft. Der Mantel weicht dem hinteren Bein aus; im Lauf sticht der Stiefel nicht mehr durch den Rücken des Mantels.
![Bogen](animationen-A6/fleet_captain.jpg)

### cloth_weaver – Mechthild
Eine schwere, geduldige Frau mit einem Webstuhl auf dem Rücken: Erst wiegt sich ihr Leib, dann folgt das Gestell. Das Schiffchen wirft sie beiläufig, seit Jahrzehnten geübt.
Alle Fähigkeiten so geführt, dass der Körper dem Gestell vorausgeht; Rufen und Brüllen holen tiefer aus.
![Bogen](animationen-A6/cloth_weaver.jpg)

### house_steward – Albrecht
Haltung ist sein Beruf: Er schlägt mit dem Leuchter, als decke er einen Tisch. Geblendet bleibt davon nur das Tasten.
Neu sind Wachs, Reihen, Klingel, Vorhang und der blinde Rundumschlag: vier einzelne Hiebe, jeder eine Vierteldrehung weiter, passend zu den vier Treffern der Simulation.
![Bogen](animationen-A6/house_steward.jpg)

## Zweiter Durchgang

Nach der Durchsicht aller Figuren schienen mir diese fünf am schwächsten und wurden noch einmal überarbeitet:

1. **fc_salvo:** stand nur da und senkte den Säbel. Jetzt Schritt nach vorn, dann stößt das Deck zurück und sie federt es ab.
2. **fr_rings / fr_echo:** Die Glocke verdeckte das Gesicht, der Körper blieb fast ruhig. Jetzt schwingt die Glocke seitlich, der Leib geht bei jedem Schlag tief.
3. **lk_turn:** Der Haken stand vor dem Gesicht. Jetzt seitlich, tiefere Knie, Hüfte kreist mit.
4. **nm_drag:** Der Oberkörper war im Lauf starr. Jetzt Zug an der Leine bei jedem Schritt.
5. **wb_crew:** ein Pfiff ohne Körper. Jetzt zwei Pfiffe mit Luftholen und Abknicken, dann ein weiter Wink.

Daneben behoben: Griff vor dem Auge beim Ausholen von `fc_fogstep`, Leuchter vor dem Gesicht bei `al_close`, Schlagrichtung von `fr_toll`.

## Angesehen

- **Vorschau, vergrößert, in engen Zeitschritten:** jede Fähigkeit in Phase 1 von schräg vorn; Auftritt, Wandlung, Taumeln und Tod aller elf; Stand und Gang von vorn bis zur Seite.
- **Rein seitlich:** alle elf, die Hauptschläge.
- **Spätere Phasen:** alle elf in Phase 2 von hinten mit je einer Fähigkeit, acht zusätzlich von vorn mit je drei.
- **Laufendes Spiel, Bild für Bild:** je Boss mindestens zwei Fähigkeiten von 0,3 s vor bis 0,5 s nach der Auslösung. Waffe und Warnfläche stimmen bei der Auslösung überein. Bei `wb_split` traf Harm jedes Mal einen Rumpf; dort verkeilt sich das Beil, wie es die Simulation vorsieht. Den freien Schlag auf den Boden habe ich deshalb nur in der Vorschau gesehen.

## Offen

- **al_blind:** Der tragende Fuß rutscht bei den Vierteldrehungen noch bis 14 cm. `me_lanes` bleibt bei 9 cm, unter dem Rock kaum zu sehen.
- **Kurzer Ausklang:** Bei 13 Handlungen bemängelt das Werkzeug weiter den Ausklang, vor allem bei Schlägen, nach denen die Waffe am Boden liegen bleibt (`ar_slam`, `os_gavel`, `fr_drop`, `wb_split`).
- **Ruck:** `wb_split` (79) und `al_slam` (74) liegen an der Hand, wenn der Schlag den Boden trifft.
- **Kapitänin:** Bei `fc_fogstep` blitzt seitlich am Mantel ein handgroßer dunkler Fleck des Futters auf. Er entsteht, wenn das Knie die Mantelketten auseinanderdrückt; im Ausgangsstand gab es ihn seltener (dort bei `fc_saber`), dafür stach der Stiefel durch. Kleinere Stoßkörper lassen den Stiefel wieder durch, größere den Fleck wachsen.
- **Nicht in jeder Ansicht geprüft:** Nicht jede Fähigkeit wurde aus allen vier Richtungen angesehen, von hinten und in späteren Phasen nur die oben genannten Stichproben. Echte Geräte und Zuspiel über das Netz wurden nicht geprüft.

## Prüfungen

Auf dem Endstand (5718a310, danach nur noch dieser Bericht): `npx tsc --noEmit` ohne Fehler; `npx vitest run tests/figures tests/render.motion tests/modelle.spannung tests/laden` 2594 von 2594 bestanden, darunter die Paketgrößen. Kein Test wurde geändert. Zwischenläufe schlugen an drei Stellen an (Schlagrichtung von `fr_toll`, Innenseiten der Kapitänin, harter Einsatz im Schleppen des Netzmeisters); alle drei sind in der Bewegung oder im Modell behoben.
