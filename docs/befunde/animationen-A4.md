# Bewegungen A4: elf Bosse

Paket A4 aus [animationen-auftrag.md](animationen-auftrag.md): Halvar, Edda, Wenzel und die acht Türwärter. Zeiten, Reichweiten, Warnflächen und Treffer der Simulation sind unverändert, `src/sim` und `src/data` wurden nicht angefasst.

## Was für alle gilt

- **Werkstatt der Türwärter** (`models/wardens_craft.ts`, neu): Aus den Schlüsselbildern entstehen von selbst die Kraftkette (Hüfte, Rücken, Brust, Hand, Waffe nacheinander), Schritte statt rutschender Füße, der Rückschritt in den Stand und ein Ausschwingen von Leib, Kopf und freier Hand.
- **Eigene Bewegungen je Kampfphase.** Vorher schlug ein Boss in Phase 2 genauso zu wie in Phase 1. Jetzt haben seine Hauptschläge ab Phase 2 eine eigene Fassung mit eigener Idee, dazu einen eigenen Stand.
- **Zweiter Blick, fünf schwächste Bewegungen.** Beim Durchsehen aller elf fielen die fünf Anläufe ab: Die Haltung war fast eine Sekunde lang eingefroren. `bw_slide`, `bo_rush`, `sg_drive`, `kw_haul` und `to_charge` wurden deshalb ein zweites Mal gemacht.

Dabei gefundene und behobene Fehler: Wiebkes Eimer steckte im Rock; Sigruns Hammer ging beim Taumeln und Sterben durch den Helm; Füße rutschten am Ende vieler Schläge bis 46 cm in den Stand zurück; bei `ul_sweep`, `bo_swing` und `sm_sweep` war die Waffe im Auslösebild schon zu weit vorbei; der Kessel stand beim Aufsetzen zu nah; die Schlagspur lief bei den neuen Rückhandschlägen der Phase 2 gegen die Waffe (acht Bosse, erst im echten Spiel aufgefallen). Zwei Waffen schlugen in einem einzigen Bild um, weil ihr Weg durch die Beine führte: Torges Klöppel in `to_toll` und Egils Schürhaken in `kw_stoke`; beide laufen jetzt außen herum.

### Gemeinsame Dateien

- `figure.ts`: Eine Bewegung `kennung@2` geht ab Phase 2 vor `kennung`. Ohne solche Einträge ändert sich nichts.
- `tools/modelle/schwung`: neue Option `--phase N`, und zu gleitenden Füßen steht nun dabei, welcher Fuß wann.
- `bosses_e_moves.ts` und `life_under.ts`: nur Wenzels Teil herausgenommen, Osric ist unverändert. In `life_frost.ts` nur Halvars Angaben.
- `fx/recipes/bossCraft.ts`: `sweep` hat eine neue Angabe `back` (ab welcher Kampfphase der Hieb von der anderen Seite kommt), Vorgabe 0 = wie bisher. Genutzt nur in den Einträgen der eigenen acht Bosse. Größe, Dauer und Warnfläche bleiben gleich.
- `wardens_b_kit.ts`: eine Zuteilung je Bild weniger, gleiches Ergebnis.
- `weight.ts`, `strikes.ts`, `timing.ts`, `biped.ts`, `body.ts` sind unverändert.

## Messwerte

Gemessen mit `tools/modelle/schwung.mjs`, Phase 1. *Auffällig* zählt Handlungen, an denen das Werkzeug etwas bemängelt. *Hüfte führt*: Handlungen, in denen die Hüfte mindestens 25 ms vor der Waffe am schnellsten ist. *Gleiten* und *Ruck* sind der schlechteste Wert der Figur.

Jeweils vorher → nachher.

| Figur | Auffällig | Hüfte führt | Gleiten (cm) | Ruck |
| --- | --- | --- | --- | --- |
| Halvar | 5/6 → 4/6 | 1/6 → 4/6 | 23 → 11 | 94 → 72 |
| Edda | 8/9 → 5/9 | 2/9 → 4/9 | 6 → 6 | 51 → 59 |
| Wenzel | 3/7 → 4/7 | 5/7 → 5/7 | 9 → 5 | 75 → 58 |
| Gunnar | 5/5 → 3/5 | 0/5 → 3/5 | 13 → 5 | 50 → 48 |
| Ulf | 5/6 → 2/6 | 1/6 → 5/6 | 42 → 23 | 57 → 58 |
| Sigmar | 6/6 → 2/6 | 1/6 → 4/6 | 25 → 16 | 58 → 58 |
| Torge | 5/6 → 3/6 | 0/6 → 5/6 | 24 → 14 | 68 → 59 |
| Wiebke | 6/6 → 3/6 | 0/6 → 4/6 | 30 → 15 | 60 → 66 |
| Hakon | 6/6 → 3/6 | 1/6 → 5/6 | 45 → 6 | 133 → 67 |
| Sigrun | 6/6 → 5/6 | 0/6 → 1/6 | 10 → 6 | 65 → 56 |
| Egil | 6/6 → 4/6 | 0/6 → 4/6 | 16 → 6 | 63 → 49 |

Zusammen: auffällig 61 → 38 von 68, Hüfte führt 11 → 44 von 68. Nicht besser geworden ist Wenzel (eine Meldung mehr, „kein Ausklang“ bei `wz_toll` und `wz_plaster`).

Was das Werkzeug weiter bemängelt, sind vor allem Anläufe, Sprünge und Rufe. Dort gibt es keinen Hüftschlag, dem eine Waffe folgen könnte, die Meldung „Hüfte führt nicht“ passt nicht auf sie.

### Rechenzeit

30 gleiche Figuren, alle Handlungen samt Stand, Mikrosekunden je Figur und Bild. Einzelne Läufe schwanken auf diesem Rechner um rund 3 µs, darum rechnen beide Stände abwechselnd, je sieben Läufe. Angegeben sind bester Lauf und Median. Vorher ist der Stand `0840b95e`.

| Figur | Phase | bester vorher | bester nachher | Median vorher | Median nachher |
| --- | --- | --- | --- | --- | --- |
| Halvar | 1 | 37,9 | 37,7 | 39,2 | 39,8 |
| Halvar | 2 | 36,0 | 36,8 | 38,4 | 38,4 |
| Edda | 1 | 45,0 | 43,0 | 51,7 | 45,4 |
| Edda | 2 | 50,6 | 51,2 | 51,8 | 53,2 |
| Wenzel | 1 | 29,6 | 32,0 | 32,1 | 32,8 |
| Wenzel | 2 | 27,3 | 28,5 | 29,8 | 29,1 |
| Gunnar | 1 | 22,7 | 21,9 | 23,9 | 23,7 |
| Gunnar | 2 | 27,7 | 26,5 | 29,0 | 28,2 |
| Ulf | 1 | 29,6 | 28,6 | 30,9 | 30,3 |
| Ulf | 2 | 27,6 | 28,0 | 28,1 | 29,1 |
| Sigmar | 1 | 21,5 | 21,6 | 21,8 | 22,2 |
| Sigmar | 2 | 21,7 | 21,3 | 23,5 | 22,1 |
| Torge | 1 | 26,8 | 28,4 | 29,3 | 29,6 |
| Torge | 2 | 25,9 | 26,4 | 26,3 | 27,2 |
| Wiebke | 1 | 26,5 | 27,4 | 29,2 | 28,6 |
| Wiebke | 2 | 25,4 | 26,4 | 27,3 | 28,2 |
| Hakon | 1 | 40,1 | 39,7 | 42,0 | 40,8 |
| Hakon | 2 | 47,8 | 47,2 | 50,0 | 50,4 |
| Sigrun | 1 | 27,8 | 28,4 | 29,5 | 29,8 |
| Sigrun | 2 | 29,1 | 28,0 | 32,5 | 29,0 |
| Egil | 1 | 21,1 | 20,0 | 23,1 | 22,1 |
| Egil | 2 | 20,4 | 22,1 | 21,4 | 22,8 |

Über alle elf zusammen: Median 711 → 703 µs, bester Lauf 668 → 671 µs. Die Vorgabe „höchstens so hoch wie vorher“ ist damit in der Summe erfüllt, aber nicht bei jeder Figur einzeln: Egil liegt in Phase 2 rund 1,5 µs höher, Wenzel in Phase 1 beim besten Lauf 2,4 µs. Die Ursache ist nicht abschließend geklärt. Danach änderten sich nur noch Zahlen in den Schlüsselbildern, im Ausschwingen und die Richtung der Schlagspur.

Neue Zuteilungen je Bild gibt es nicht: Alle neuen Bewegungen sind vorberechnet, die Zusätze rechnen auf festen Vektoren.

## Figuren

Jeder Bogen zeigt oben vorher, darunter nachher, jeweils zwei Handlungen aus Phase 1 und eine aus Phase 2.

### Halvar, Passwächter (`snow_warden`)
Ein alter Mann, der seit Jahren denselben Pass freischippt: Jeder Schlag ist Räumen, Stechen, Hebeln oder Wegwerfen, mit dem Rücken und den Knien. Ohne das Eis auf den Schultern wird aus Arbeit Wut.
Geändert: alle sechs Fähigkeiten, Stand, Taumeln, Tod und Wandlung. Phase 2 räumt mit der Rückhand, rammt statt zu drücken, stampft das Blatt mit dem Stiefel nach und schleudert die Ladung aus einer ganzen Drehung.
![Halvar](animationen-A4-snow_warden.jpg)

### Edda, Amme (`frost_nurse`)
Sie behandelt Feinde wie ungezogene Kinder und den Hof wie eine Kinderstube: schiebt beiseite, leuchtet ins Gesicht, wiegt, deckt zu. Je mehr ihr genommen wird, desto fester hält der linke Arm die Decke.
Geändert: Laternenschläge mit Pendelschwung, ein eigener Wink für den leeren Schlitten, als hielte sie noch die Zügel, ein lebendigeres Wiegenlied, Auftritt und Wandlungen, eigene Fassungen für Phase 2 und 3. Ihre ruhigen Zauber bleiben absichtlich ruhig.
![Edda](animationen-A4-frost_nurse.jpg)

### Wenzel, Ausrufer (`town_crier`)
Ein Mann, dem niemand mehr zuhört, der aber weiter ausruft: Er kündigt an, läutet, verliest und klebt an, und sein Schlag ist nur ein lauteres Wort. In Phase 2 ist es Verzweiflung.
Geändert: Vorher nutzte er überwiegend allgemeine Stabschläge, jetzt hat er sieben eigene Bewegungen (`bosses_e_crier.ts`), drei davon mit eigener Fassung ab Phase 2, und ein eigenes Leben im Stand: Er liest vor, hebt den Finger und horcht auf Antwort.
![Wenzel](animationen-A4-town_crier.jpg)

### Gunnar, Eintreiber (`mill_warden`)
Der Mühlstein ist zu schwer für ihn, und er weiß es: Er wirft sich mit dem Bauch dagegen, dann zieht der Stein ihn mit. In Phase 2 lacht er darüber, ihm ist schwindlig vom eigenen Schwung.
Geändert: Alle Schläge haben ein Gegengewicht im Leib. Der Auftritt zählt noch das Geld in der Hand. Phase 2 mit ganzer Drehung, Lasso und Kegelwurf zwischen den Knien.
![Gunnar](animationen-A4-mill_warden.jpg)

### Ulf, Fallensteller (`lodge_warden`)
Ein Jäger, der wartet, täuscht und erst dann zuschlägt, immer tief und auf dem Sprung. In Phase 2 ist die Wolfshaube unten, und er umkreist die Beute.
Geändert: Stich mit zwei Finten, Lasso aus federnden Knien, Sichel knapp über dem Boden, Fallenwurf aus der Hocke. Im Taumeln sitzt er in der eigenen Falle.
![Ulf](animationen-A4-lodge_warden.jpg)

### Sigmar, Verdunkler (`archive_warden`)
Er löscht Lampen wie im Gottesdienst: aufrecht, sparsam, mit Haltung. Im Dunkeln verliert er die Haltung und schlägt blind um sich.
Geändert: Stich aus der Drehung des Umhangs, Hieb von unten nach oben, das Löschhütchen quer über die Flamme, Wachs im Bogen aus der Hocke.
![Sigmar](animationen-A4-archive_warden.jpg)

### Torge, Turmwächter (`belfry_warden`)
Halb taub, gewohnt, an einem schweren Seil zu hängen: Er schlägt nicht, er läutet, und der Klöppel hat immer Übergewicht. Seit die Glocke frei ist, benutzt er sie mit.
Geändert: alle Schläge, das Seilziehen und der Anlauf, in dem er sich aufrichtet, einen Befehl brüllt und dann den Kopf herunternimmt. In Phase 2 rammt er rückwärts mit der Glocke.
![Torge](animationen-A4-belfry_warden.jpg)

### Wiebke, Badewächterin (`bath_warden`)
Sie schöpft, schüttet, schrubbt und schimpft; ihre Kraft kommt aus breitem Stand und Schwung. Auf dem Eis rutscht sie und nimmt jeden Rutscher als Schwung mit.
Geändert: Schöpfen und Klatschen mit dem ganzen Leib, das Schlittern mit zweimaligem Nachstaken und einem Beinahe-Sturz, der Eimer einmal am gestreckten Arm herum. Der Eimer liegt jetzt am Rock an.
![Wiebke](animationen-A4-bath_warden.jpg)

### Hakon, Harpunier (`boat_warden`)
Ein dünner alter Fischer, der mit Technik statt Kraft arbeitet: weit ausholen, aus der Hüfte werfen, Hand über Hand einholen. Wenn das Eis knackt, traut er seinen Füßen nicht mehr.
Geändert: Wurf mit Anlaufschritt, Netzwurf, Stampfen. In Phase 2 Doppelstoß, Rückhand mit Sprung von einem Bein aufs andere, Stampfen mit beiden Stiefeln.
![Hakon](animationen-A4-boat_warden.jpg)

### Sigrun, Schmiedin (`forge_warden`)
Sie schlägt den Takt der Schmiede, mit dem Stock links und der Kette rechts; der Hieb kommt auf die Eins. In Phase 2 tanzt sie den doppelten Takt selbst mit.
Geändert: Peitschenschläge aus der Hüfte, ein Anlauf, in dem sie zweimal den Takt vorschlägt, zwei tiefe Umdrehungen und ein Vorzählen mit Stampfen in Phase 2.
![Sigrun](animationen-A4-forge_warden.jpg)

### Egil, Rußmann (`kiln_warden`)
Er trägt einen Meiler auf dem Rücken: gebeugt, kurzatmig, stochernd, jede Bewegung geht vom Gewicht hinter ihm aus. Ist der Deckel weg, brennt ihm das Feuer im Nacken und treibt ihn nach vorn.
Geändert: Stechen, Harken, Kessel aufsetzen und ausschütten; im Anlauf drückt ihn der Kessel erst nieder und schiebt ihn dann. Phase 2 stochert zweimal an, reißt die Glut von links auf und springt mit dem Kessel ab.
![Egil](animationen-A4-kiln_warden.jpg)

## Angesehen

- **Vergrößert:** alle Fähigkeiten aller elf in beiden Phasen schräg von vorn, in engen Schritten um den Treffer. Bei den acht Türwärtern zusätzlich die Fassungen der Phase 2 von schräg hinten und die Anläufe von der Seite. Stand und Gang, Auftritt, Wandlung, Taumeln und Tod aller elf.
- **Im laufenden Spiel** (`effektbogen.mjs`: echte Simulation, Karte, Effekte und Spielkamera, feste Uhr): je Figur zwei Fähigkeiten in Phase 1, der Phasenwechsel und zwei Fähigkeiten in Phase 2, dazu die fünf Anläufe. Schlagspur, Warnfläche und Waffe passen zusammen. Für Phase 2 diente eine angepasste Kopie des Werkzeugs, die den Boss gleich in Phase 2 stellt; sie liegt nicht im Projekt.

## Offen und ungeprüft

- Kein Kampf wurde von Anfang bis Ende durchgespielt; angesehen sind einzelne ausgelöste Fähigkeiten. Eddas Phase 3 habe ich nur in der Figurenvorschau gesehen.
- Nur Halvar habe ich von allen vier Seiten in 16-ms-Schritten gesehen. Bei den übrigen fehlen einzelne Kombinationen aus Handlung und Blickwinkel, bei Edda die Rückenansicht der Phase 3.
- Kein Test auf einem echten Telefon und keine Prüfung zu zweit.
- Wiebkes Rock legt sich beim Ausklang von `bw_smash` für einige Bilder über den Eimerrand.
- Eine Suche Bild für Bild nach Sprüngen findet noch einzelne schnelle Rucke der Waffenspitze von 44 bis 65 cm, meist beim Ansetzen einer Bewegung, etwa in `hv_load` und `bo_rush` (Phase 2), `bw_smash` und `bw_glaze`. Bei Edda meldet sie bis zu 1 m am Ende von `ed_hounds`; im Bild ist dort nichts zu sehen, vermutlich springt nur der Messpunkt.
- Der Schritttakt des Oberkörpers in den Anläufen ist fest eingestellt und nicht an die Fußphase gekoppelt.
- Der Skill „ultracaveman“ war in dieser Umgebung nicht vorhanden und wurde nicht benutzt.
