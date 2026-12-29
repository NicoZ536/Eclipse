# Animationen A1: Wächter, Schattenläufer und die gemeinsamen Bewegungen der Helden

Vorher/nachher: `animationen-A1.jpg` (links Ausgangsstand, rechts neu; Zeilen: Schwert leicht und schwer, Hammer leicht und schwer, Großschwert Rückhand und Schneisenhieb, Dolche leicht und Zwillingsfang, Kurzschwert dritter Schlag, Schattenklingen Mahd). Im laufenden Spiel: `animationen-A1-spiel.jpg`.

## Bewegungsideen

- **Wächter.** Er hat Reisende auf der Straße beschützt: Er steht breit und tief, schlägt aus den Beinen, und der Schild ist immer zuerst da. Der Hammer führt ihn und nicht umgekehrt, das Großschwert ruht auf der Schulter und zieht ihn in runden Bögen von einem Fuß auf den anderen.
- **Schattenläufer.** Er war Kundschafter und steht nie gerade vor jemandem: halb abgewandt, tief, eine Klinge vorn, eine im Rücken. Jeder Schlag ist ein Schritt am Ziel vorbei, die linke Klinge beißt kurz nach der rechten.

## Was neu ist

- **Schlagaufbau** (`anim/swings.ts`, `hew`): Spannung, Berührung und Durchschwung werden als ganze Körperhaltungen geschrieben. Daraus entsteht die Kette: Fuß setzt auf, Hüfte reißt los, dann Bauch, Brust, Hand, Waffe; danach läuft der Leib über, federt zurück und kommt von innen nach außen zur Ruhe. `strike` und `heavy` sind unverändert, alle anderen Figuren bleiben, wie sie waren.
- **Wächter** (`anim/arms_guardian.ts`): alle zwölf Waffenschläge neu, je zwei Fassungen, Rückhände mit Durchtreten; dazu alle zehn Fähigkeiten und Ultimates, mit Schild und mit Zweihandwaffe verschieden. Sie liefen vorher über allgemeine Clips.
- **Schattenläufer** (`anim/arms_shade.ts`): alle vierzehn Waffenschläge und alle zehn Fähigkeiten neu. Todesklingen zeigen jetzt sechs einzelne Schnitte im Takt der Treffer, der Klingenwirbel dreht dreimal statt einmal, der Zwillingsfang sticht zu den beiden Treffern zu (vorher standen beide Dolche beim ersten Treffer noch über dem Kopf).
- **Alle vier Helden** (`anim/heroes.ts`): eigene Treffer, Taumeln, Aufstehen und Jubel. Der Wächter fällt auf ein Knie und stemmt sich am Schild hoch, der Schattenläufer rutscht auf drei Punkten aus, die Arkanistin fängt sich am Stab, der Seelenrufer hängt sich daran. Trinken nimmt den ganzen Leib mit, Dauer und Hand gleich. Anlaufen, Bremsen und Kurven legen den Leib deutlicher.
- **Rückkehr in den Stand:** Nach dem letzten Schlag geben die Knie kurz nach; in einer Kette geschieht das nicht.

Angesehen und unverändert gelassen: Gang, Lauf und Sprint, Atem und Ruhegesten, Ausweichen, Blocken, Parieren, Sturz und Tod. Sie waren stark genug. Verändert hat sich am Lauf nur die Neigung.

## Messwerte

Alle 46 Handlungen beider Helden, mit demselben Werkzeug am Ausgangsstand und jetzt gemessen. Größter Ruck: 134 → 97 rad/s; Handlungen über 100 rad/s: 10 → 0. Der bekannte Ausreißer im Hammer (im ersten Lauf 220) liegt bei 76. Mittlerer Ausholweg 42 → 46 % der Körpergröße. Mittlerer Ruck (65 → 63) und mittlerer Ausklang (0,27 → 0,26) sind praktisch gleich geblieben.

Das Werkzeug misst je Handlung eine zufällig gewählte Fassung, einzelne Werte schwanken darum von Lauf zu Lauf. Es zählt weiterhin viele Handlungen als auffällig. „Kein Ausklang“ trifft vor allem Wirbel, Serien und Sprünge: Gemessen wird das Verhältnis zum Mittel der Bewegung, und das ist dort sehr hoch. „Hüfte führt nicht“ steht oft da, wenn die Waffe schon beim Ausholen am schnellsten ist.

| Handlung | Ausholen % | Hüfte vor Treffer ms | Ruck rad/s | Gleiten cm | Ausklang |
| --- | --- | --- | --- | --- | --- |
| sword_shield_l1 | 34 → 51 | -80 → -80 | 51 → 80 | 2 → 4 | 0.29 → 0.36 |
| sword_shield_l2 | 30 → 27 | -78 → -78 | 48 → 73 | 6 → 4 | 0.34 → 0.33 |
| sword_shield_l3 | 39 → 56 | -88 → -88 | 84 → 55 | 3 → 2 | 0.23 → 0.34 |
| sword_shield_h | 61 → 62 | -203 → -103 | 44 → 87 | 1 → 2 | 0.12 → 0.33 |
| hammer_l1 | 29 → 38 | -90 → -115 | 113 → 67 | 3 → 1 | 0.31 → 0.37 |
| hammer_l2 | 32 → 30 | -87 → -120 | 76 → 54 | 2 → 2 | 0.33 → 0.41 |
| hammer_l3 | 52 → 39 | -50 → -142 | 134 → 71 | 3 → 2 | 0.08 → 0.28 |
| hammer_h | 50 → 47 | -3 → -153 | 104 → 77 | 4 → 3 | 0.09 → 0.25 |
| greatsword_l1 | 37 → 37 | -92 → -108 | 81 → 62 | 3 → 1 | 0.14 → 0.37 |
| greatsword_l2 | 23 → 24 | -88 → -105 | 60 → 68 | 6 → 3 | 0.33 → 0.47 |
| greatsword_l3 | 31 → 39 | -12 → 13 | 43 → 35 | 4 → 2 | 0.04 → 0.17 |
| greatsword_h | 34 → 41 | -85 → -118 | 42 → 84 | 3 → 1 | 0.21 → 0.46 |
| shield_bash | 38 → 21 | -67 → -75 | 53 → 48 | 1 → 2 | 0.29 → 0.36 |
| earthsplitter | 68 → 63 | -55 → -213 | 66 → 84 | 2 → 1 | 0.12 → 0.25 |
| unyielding | 0 → 0 | 50 → 25 | 25 → 14 | 5 → 0 | 0.41 → 0.19 |
| challenge | 42 → 24 | -53 → -70 | 18 → 26 | 1 → 1 | 0.42 → 0.26 |
| iron_charge | 20 → 27 | -12 → -12 | 14 → 51 | 1 → 1 | 0.22 → 0.15 |
| warding_banner | 21 → 37 | -135 → -85 | 38 → 55 | 2 → 1 | 0.19 → 0.26 |
| oath_link | 48 → 43 | -78 → -70 | 63 → 26 | 1 → 2 | 0.37 → 0.51 |
| judgement_leap | 44 → 42 | -32 → 352 | 54 → 46 | 1 → 3 | 0.16 → 0.12 |
| bulwark | 23 → 23 | -8 → -125 | 47 → 17 | 3 → 3 | 0.12 → 0.30 |
| wrath_of_oath | 39 → 22 | -33 → -117 | 18 → 23 | 3 → 4 | 0.50 → 0.26 |
| daggers_l1 | 58 → 69 | -45 → -45 | 109 → 65 | 1 → 0 | 0.31 → 0.34 |
| daggers_l2 | 36 → 24 | -45 → -45 | 73 → 61 | 4 → 0 | 0.33 → 0.34 |
| daggers_l3 | 47 → 78 | -55 → 12 | 111 → 71 | 1 → 3 | 0.35 → 0.12 |
| daggers_l4 | 58 → 58 | -78 → -78 | 60 → 61 | 1 → 2 | 0.33 → 0.32 |
| daggers_h | 62 → 58 | 117 → 67 | 104 → 90 | 0 → 3 | 0.07 → 0.07 |
| shortsword_l1 | 50 → 73 | -67 → -67 | 55 → 68 | 1 → 1 | 0.34 → 0.31 |
| shortsword_l2 | 51 → 31 | -75 → -75 | 98 → 68 | 7 → 3 | 0.38 → 0.37 |
| shortsword_l3 | 57 → 79 | -80 → -80 | 90 → 70 | 2 → 2 | 0.36 → 0.31 |
| shortsword_h | 25 → 51 | 175 → -150 | 10 → 59 | 2 → 5 | 0.16 → 0.08 |
| shadowblades_l1 | 44 → 45 | -57 → -65 | 51 → 48 | 1 → 1 | 0.37 → 0.23 |
| shadowblades_l2 | 42 → 44 | -57 → -57 | 52 → 59 | 8 → 4 | 0.45 → 0.36 |
| shadowblades_l3 | 49 → 72 | -67 → -67 | 64 → 89 | 1 → 1 | 0.29 → 0.32 |
| shadowblades_l4 | 54 → 71 | 60 → 18 | 106 → 39 | 6 → 2 | 0.04 → 0.10 |
| shadowblades_h | 61 → 68 | -190 → -115 | 55 → 97 | 1 → 1 | 0.21 → 0.25 |
| shadowstrike | 63 → 73 | -55 → -47 | 65 → 63 | 1 → 1 | 0.25 → 0.18 |
| deathblades | 53 → 41 | -67 → 0 | 112 → 95 | 1 → 1 | 0.24 → 0.04 |
| miststep | 24 → 61 | 53 → -47 | 32 → 94 | 1 → 1 | 0.10 → 0.06 |
| markprey | 26 → 34 | -43 → -43 | 107 → 95 | 8 → 1 | 0.29 → 0.28 |
| venom_fan | 30 → 32 | -95 → -78 | 53 → 86 | 7 → 4 | 0.42 → 0.33 |
| shadow_snare | 36 → 40 | -98 → -123 | 25 → 48 | 1 → 3 | 0.37 → 0.19 |
| blade_storm | 48 → 36 | -5 → -5 | 73 → 78 | 3 → 1 | 0.16 → 0.04 |
| execution | 60 → 50 | -40 → -23 | 116 → 64 | 0 → 4 | 0.10 → 0.07 |
| dance_of_darkness | 65 → 77 | -58 → 0 | 62 → 74 | 5 → 3 | 0.56 → 0.21 |
| night_of_knives | 43 → 43 | -242 → -125 | 33 → 78 | 3 → 1 | 0.52 → 0.20 |
## Geprüft

- Jede Fassung vergrößert als Bildfolge um den Treffer angesehen, schräg von vorn oder von der Seite. Von hinten, genau von vorn und aus der Spielkamera nur eine Auswahl.
- Griff und Durchdringung für jede Fassung jeder Handlung beider Helden mit jedem Waffenstück: 1873 Kombinationen am Endstand, keine Beanstandung. Unterwegs fand diese Prüfung mehrere Fehler, darunter einen Erdspalter, bei dem die linke Hand das Großschwert losließ; sie sind behoben.
- Im laufenden Spiel (Region Wälder, von Hand getaktet): Schwertschläge, Eidschlag, Eisensturm, Urteilssprung, Schildstoß, Dolche, Zwillingsfang, Klingenwirbel, Vollstreckung, Schattenstoß und Ausweichen. Haltung, Effekt und Treffer fallen zusammen.
- Zeiten, Reichweiten und Treffer der Simulation sind nicht angefasst.

- `tsc` und die volle Prüfliste (`tests/figures`, `render.motion`, `render.fx`, `modelle.spannung`, `laden`, zusammen 2702 Prüfungen) laufen am Endstand durch. Kein Test ist geändert.
- Knapp: Das lange Haar der Arkanistin muss zwei Sekunden nach dem Halt auf 5 cm genau liegen. Es liegt bei 4,85 cm, wie schon im Ausgangsstand.

## Offen

- Hammer, Großschwert, Kurzschwert und Schattenklingen sind im laufenden Spiel nicht aufgenommen, nur in der Vorschau. Ebenso Taumeln, Aufstehen und Jubel.
- „Unerschütterlich“ dauert in der Simulation 0,13 s. Die neue Haltung ist darum nur ein kurzer Ruck.
- Auf einem Telefon ist nichts angesehen, die Rechenkosten sind nicht gemessen.

## Änderungen an gemeinsamen Dateien

`pose.ts`, `clips.ts`, `figure.ts`: neue Angaben `settle` (Nachgeben beim Zurückkehren) und `by` (Fassung je Kampfstil), beide ohne Wirkung, wo sie fehlen. `gaits.ts`: Neigung der vier Helden. `schwung.ts` misst auch Klassenfähigkeiten, die ihre Klasse nicht selbst nennen (vorher fehlten die zehn des Wächters). Vorschau: `&act=hammer_l1>hammer_l2` zeigt Schlagketten, `&act=anlauf,bremsen,wende,rolle_h,taumel_v` Wege.
