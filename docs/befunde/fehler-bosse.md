# Fehlersuche P4: Bosse und Zwischengegner

Bereich: alle 32 Bosse und Zwischengegner außer den elf Hauptleuten (`cap_*`, Session P3), mit 234 Fähigkeiten, je Phase, dazu Auftritt, Phasenwechsel, Taumeln, Tod, Stand und Gang. Die Prüfliste am Ende stammt per Skript aus `BOSS_IDS`, `MIDBOSS_IDS`, `MINI_BOSS_IDS` und den Fähigkeitslisten in `src/data`.

## Kurzfassung

16 Fehler gefunden, 16 behoben. Keine Zeile der Prüfliste ist offen. Was nicht prüfbar war, steht unter „Nicht geprüft“. Nach der gemeinsamen Regel bestätigt nicht der, der behebt: „nachgeprüft“ in der Tabelle heißt hier, dass P4 dasselbe Bild oder dieselbe Messung wiederholt hat. Der Haken einer zweiten Session steht noch aus.

## Womit geprüft wurde

| Zeichen | Prüfung |
|---|---|
| N | Nahansicht aus der Figurenschau: jede Fähigkeit zu fünf Zeitpunkten (0,5 und 0,12 s vor, 0,05, 0,2 und 0,5 s nach dem Auslösen), schräg von vorn links und von hinten in Phase 1, von vorn rechts in der letzten Phase. Szenen (in Phase 1) mit acht Zeitpunkten, Stand, Gehen und Laufen mit sechs, je von vorn und hinten |
| S | Spielbild (`effektbogen.mjs`) in der eigenen Karte: jede Fähigkeit in jeder Phase, sechs Augenblicke von der Warnung bis zum Ausklang; Warnfläche, Effekte, Waffe |
| K | Echter Kampf im Spielbild: 45 s mit der KI des Bosses gegen einen gesteuerten Helden, Leben sinkt gleichmäßig, alle Phasen, mehrfaches Taumeln, Tod; 35 Bilder je Boss. Welche Fähigkeit dabei fällt, entscheidet die KI; nicht jede kommt in jedem Kampf vor. Was hier fehlt, ist unter S einzeln ausgelöst und angesehen |
| M | Messung Kamera: Kopf unter der Bossleiste, Füße im Bild, vier Richtungen (`tests/render.camera.test.ts`) |
| W | Messung Warnfläche gegen Trefferfläche: Probepunkte im Raster um den Boss, jede Fähigkeit, jede Phase (`tests/bosses.warnflaeche.test.ts`) |
| T | Klang: je Fähigkeit ein Klang beim Ausholen und beim Auslösen, je Szene ein Klang (337 Messzeilen) |

Dazu zwei Messungen über alle Fähigkeiten, Phasen und Fassungen: Lage der Waffenspitze beim Treffer (`tests/figures.stoss.test.ts`) und Sprünge von Waffe, Händen und Kopf zwischen zwei Bildern.

## Funde

| Nr. | Wo | Was | Ursache und Behebung | Test |
|---|---|---|---|---|
| F1 | Sturmläufe von 13 Bossen und Gegnern | Wer bis zu 1 m neben der gezeigten Bahn stand, wurde trotzdem getroffen | Der Treffer rechnete mit dem Körper, nicht mit der angesagten Bahn. `promised()` in `src/sim/combat/actions.ts` lässt nur noch Treffer in der gezeigten Fläche zu, auch in `chargeTick` und beim Hirsch | `bosses.warnflaeche`: ohne Behebung 13 Fehler, danach 32 von 32 |
| F2 | `rh_thrust`, `wc_thrust`, `al_thrust` | Speer und Leuchter stachen schräg neben die Bahn | Richtung der Waffe in beiden Bewegungstabellen (moves und clips) geradegezogen | `figures.stoss` |
| F3 | Alle Zwischengegner | Tod ohne Todesschrei | Der Klang hing an `bossDown`, das nur Gebietsbosse melden. `bossClock.ts` hört jetzt auch auf `death`, ohne bei Gebietsbossen zu doppeln | `audio.boss` |
| F4 | `fg_overhead`, `fg_cleave` | Klinge schlug deutlich vor der Warnfläche auf | Schläge enden an der Fläche | `figures.stoss` |
| F5 | Gefallener Wächter: Urteil, Ringe, Risse, Auftritt, Taumeln, Tod | Hörner steckten in der senkrecht gesteckten Klinge (Nachtrag Fassung 78). Anteil der Zeit vorher und nachher: Urteil 17 auf 2 %, Auftritt 40 auf 0 %, Taumeln 73 auf höchstens 2 % | Klinge steht weiter vorn und seitlich, Kopf dreht sich weg | Messung |
| F6 | `at_hammer_chain` | Hammer traf den Rand seines Kreises | Hammerrichtung im Schlag, trifft jetzt die Mitte | Messung |
| F7 | `bo_harpoon` | Geworfene Harpune flog neben ihrer Bahn | Sie läuft auf den ersten 0,45 m in die Bahnmitte | Spielbild |
| F8 | `fc_fogstep` | Stiefel stach durch den Mantel | Schrittweite und Hüfte im Nebelschritt | Nahansicht |
| F9 | Halvar und acht Türwärter | Schlussszene der Effekte erschien nie | Hing ebenfalls an `bossDown`; kommt jetzt mit `death` | `bosses.c`, `bosses.d` |
| F10 | Nesrin und Kasimir, jede Warnfläche im Strahl des Leuchtturms | Warnflächen bleichten zu blassem Rosa aus | Der leuchtende Staub des Strahls lag über den Warnflächen, liegt jetzt darunter (`environment/beam.ts`). Gilt für alle Gegner der Wüste | `render.desert` |
| F11 | Tod des Rußmanns | Schneefahne stand als Vorhang aus weißen Fäden im Bild. Erst durch F9 sichtbar geworden | Sie wehte genau auf die Kamera zu, weht jetzt quer | Spielbild |
| F12 | Kapitänin Runa, fast jede Bewegung | Handgroße dunkle Flecken im Mantel (offener Punkt aus A6) | Das Futter hing mit anderen Anteilen an den Mantelketten als das Segeltuch und lag zu 87 % keine 3 cm darunter. `nachbessern.mjs` gibt ihm die Anteile des Stoffs und 12 cm Abstand (5 cm ließen im Ausfallschritt noch einen Fleck); Innenseiten danach neu gerechnet. Modelldatei 119 statt 130 kB | `figures.mantel`: vorher durchgefallen |
| F13 | `al_thrust` | Serviette stach beim Ausholen durch den Vorhang am Rücken | Linke Hand bleibt vor dem Leib | Nahansicht |
| F14 | Türwärter, Meister, Wüsten- und Meeresbosse, Schmiede (17 Bosse) und die elf Hauptleute | Kopf stand hinter der Bossleiste oder über dem Bildrand | Die Kamera kannte nur Gebietsbosse (`bossId`) und Zwischengegner. Sie zeigt jetzt jeden Boss ganz, den auch die Bossleiste zeigt | `render.camera`: vorher 28 Fehler, danach alle grün |
| F15 | Wiebke, zweite Phase | Eisplatte auf der Schürze steckte in Fetzen im Rock | Sie hing starr an der Hüfte und schwingt jetzt mit den Rockbahnen darunter. `figure.ts` legt Teile, die an einer Kette hängen, erst nach der Kette | Nahansicht |
| F16 | `bo_harpoon` | Schwarzer Punkt schwebte neben Hakon, solange die Harpune flog | Die unsichtbar verkleinerte Harpune behielt draußen ihren Umriss, jetzt liegt sie im Leib versteckt | Nahansicht |

Nebenbei am Werkzeug: `effektbogen.mjs` kennt jetzt `--phase` und die Szenen der Zwischengegner. Truhe und Portal eines gefallenen Bosses standen in den Bildern der nächsten, das ist behoben.

![Mantel der Kapitänin, oben vorher, unten nachher](fehler-bosse-mantel.jpg)

![Echte Kämpfe](fehler-bosse-kampf.jpg)

## Angesehen und bewusst so gelassen

- **Verdrehte Schwünge** `to_swing`, `gu_swing`, `at_sweep`, `bo_swing` (Nachtrag Fassung 78): von vorn, hinten und der Seite in allen Phasen angesehen. Der Rumpf dreht weit, aber nichts ist geknickt oder gestaucht.
- **Wächter:** Beim Schattensturm der späteren Phasen (rund 10 % der Zeit), kurz bei den Ringen (0,2 s) und beim Sterben (rund 15 %) berührt ein Horn noch die Klinge. In den Bildern nicht als Durchstoßen zu erkennen.
- **Schnelle Waffenwechsel:** Zieht eine Waffe dicht hinter oder über dem eigenen Körper auf die andere Seite, springt sie dort bis zu 1 rad je Bild (stärkste Fälle Wächter und Aschefürst, `hv_load`, `bw_smash`). Die Posen selbst laufen glatt; es ist die Ausweichrechnung in `biped.ts` an ihrer eingestellten Höchstgeschwindigkeit. Sie gilt für alle Figuren des Spiels, eine Änderung wäre ein Umbau. `ed_hounds` springt nur im Messpunkt.
- **Kettenlängen:** `sg_whirl` reicht mit der Kette 1,2 m über den Warnkreis; die Kette schleift dort aus, getroffen wird nur im Kreis.
- **Runa:** Im Ausfallschritt von hinten blitzt 0,2 s nach dem Stich für wenige Bilder ein Punkt der Hose durch den Mantel, in der Nahansicht wenige Bildpunkte groß. War vorher schon da, nicht behoben.
- **Fußgleiten:** Restwerte aus A3 und A6 (Schattensturm, `al_blind` bis 14 cm) hängen an der Drehung um die eigene Achse.
- **Gunnar:** Das dunkle Feld vorn am grünen Rock ist eine Falte im Schatten, kein Loch.
- **Frauke:** Knitterstelle am Schürzensaum. Das Rohmodell fehlt, die Datei darf nicht neu umgewandelt werden.
- **Arnulf** (Hammer dicht am Gesicht) und **Oberpriester** (gezeichnete Faust): wie in `figuren-bosse.md` begründet.

## Für andere Bereiche

- **P3:** `promised()` gilt auch für die Sprünge und Stürme gewöhnlicher Gegner (`ih_pounce`, `lm_dive`, `tb_charge`, `ef_dash`). Die Hauptleute hatten denselben stummen Tod (F3) und dieselbe zu enge Kamera (F14), beides ist mit behoben.
- **P5/P6:** Der Staub des Leuchtturmstrahls liegt jetzt unter den Warnflächen, die Karte selbst ist unverändert.

## Für den Lead

- F12 kann bei anderen Figuren mit doppelt modellierten Mänteln stecken. `nachbessern.mjs` kann es jetzt überall beheben (`follow`, `tone`, `gap`); bei den übrigen 31 Bossen war nichts dergleichen zu sehen.
- Soll die Ausweichrechnung der Waffen weicher werden, betrifft das jede Figur und braucht einen eigenen Auftrag.

## Nicht geprüft

- Echte Telefone und echte Grafikkarten: alle Bilder stammen aus dem Prüfbrowser mit Software-Zeichnung.
- Wie die Klänge klingen: geprüft ist nur, dass und wann sie auslösen.
- Kamerabewegung im Bild: Die Prüfseite führt die Kamera selbst. Der Ausschnitt des Spiels ist gerechnet (M), nicht im laufenden Film angesehen.
- Kämpfe zu mehreren im Bild; dafür gibt es nur die Tests `party.boss.*`.

## Tests auf dem Endstand

`npx tsc --noEmit` ohne Fehler. `figures`, `modelle.spannung`, `render.motion`: 2592 bestanden. `ai`, `audio`, `bosses`, `party.boss`, `midboss`, `render`, `combat`, `laden`: 2884 bestanden. Kein Fehler, kein Test abgeschaltet.

## Prüfliste

### Der Hohle Hirsch (`hollow_stag`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hs_gore`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_toss`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_hoof`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_kick`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_bound`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_charge`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja |
| `hs_roots`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_call`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_vanish`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `hs_mistrun`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja |
| `hs_stampede`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Der Gefallene Wächter (`fallen_guardian`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fg_cleave`, Phasen 1 bis 3 | N, S, K, W, T | F4 | c7b97c6 | ja |
| `fg_backswing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `fg_overhead`, Phasen 1 bis 3 | N, S, K, W, T | F4 | c7b97c6 | ja |
| `fg_wave`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `fg_shadowrush`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja |
| `fg_fade`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `fg_pools`, Phasen 1 bis 3 | N, S, K, W, T | F5 | c7b97c6 | ja |
| `fg_rings`, Phasen 1 bis 3 | N, S, K, W, T | F5 | c7b97c6 | ja |
| `fg_crescent`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `fg_judgement`, Phasen 1 bis 3 | N, S, K, W, T | F5 | c7b97c6 | ja |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | F5 | c7b97c6 | ja |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | F5 | c7b97c6 | ja |
| Tod | N, S, K, T | F5 | c7b97c6 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Das Ertrunkene Orakel (`drowned_oracle`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `do_tears`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_lash`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_geysers`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_tide`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_crosstide`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_undertow`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_fade`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_mirrors`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_drown`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `do_gaze`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Karhaz, der Aschefürst (`ash_tyrant`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `at_hammer`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_hammer_chain`, Phasen 1 bis 3 | N, S, K, W, T | F6 | 7a3f14c | ja |
| `at_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_sparks`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_fissures`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_leap`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_ashrain`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_call`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_forge`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_hunt`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `at_flood`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Das Herz der Eclipse (`eclipse_heart`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `eh_lash`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_thorns`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_nova`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_spiral`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_rifts`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_fold`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_echo_stag`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_echo_guardian`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_echo_oracle`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_echo_tyrant`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_dusk`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_beams`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `eh_sealed`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Edda, die Amme (`frost_nurse`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ed_swing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_staff`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_icicles`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_embers`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_gather`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_storm`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_sledge`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_hounds`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ed_lullaby`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Nesrin, die Lichtwärterin (`light_keeper`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `lk_hook`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `lk_slam`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `lk_rays`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `lk_discs`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `lk_spots`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `lk_moths`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `lk_turn`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `lk_dawn`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Kapitänin Runa (`fleet_captain`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fc_saber`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_lunge`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_salvo`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_board`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_tilt`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_crew`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja |
| `fc_fogstep`, Phasen 1 bis 3 | N, S, K, W, T | F8, F12 | 45d9275, c3bea05, 2d7f44a | ja |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | F12 | c3bea05, 2d7f44a | ja |
| Phasenwechsel | N, S, K, T | F12 | c3bea05, 2d7f44a | ja |
| Taumeln | N, K, T | F12 | c3bea05, 2d7f44a | ja |
| Tod | N, S, K, T | F12 | c3bea05, 2d7f44a | ja |
| Stand und Gang | N, K | F12 | c3bea05, 2d7f44a | ja |

### Osric, der Ratsherr (`councilman`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `os_gavel`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_keys`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_decree`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_locks`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_hush`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_crowd`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_witness`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `os_shut`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Albrecht, der Haushofmeister (`house_steward`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `al_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_thrust`, Phasen 1 bis 3 | N, S, K, W, T | F2, F13 | 0ef0b78, c3bea05 | ja |
| `al_slam`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_wax`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_rows`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_close`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_curfew`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_staff`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_keys`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_curtain`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_blind`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `al_grief`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | in Ordnung | – | – |
| Stand und Gang | N, K | in Ordnung | – | – |

### Der Rabenjäger (`raven_hunter`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `rh_thrust`, Phasen 1 und 2 | N, S, K, W, T | F2 | 0ef0b78 | ja |
| `rh_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `rh_rush`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `rh_snares`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `rh_ravens`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `rh_flock`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Die Mauerhauptfrau (`wall_captain`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wc_thrust`, Phasen 1 und 2 | N, S, K, W, T | F2 | 0ef0b78 | ja |
| `wc_bash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wc_plant`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wc_salvo`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wc_hunt`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wc_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Der Oberpriester (`high_priest`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hp_lances`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hp_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hp_basins`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hp_surge`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hp_tide`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hp_guard`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Der Kettenschmied (`chain_smith`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `cs_hammer`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cs_hammer2`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cs_back`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cs_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cs_lay`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cs_mend`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Der Kettenmeister (`chain_master`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `cm_lash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cm_whirl`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cm_shackle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cm_cage`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cm_clock`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `cm_rain`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | in Ordnung | – | – |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Halvar, der Schneeräumer (`snow_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hv_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hv_push`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hv_plow`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `hv_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hv_load`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `hv_avalanche`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Wenzel, der Ausrufer (`town_crier`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wz_bell`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_shout`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_plaster`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_gather`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wz_proclaim`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Gunnar, der Eintreiber (`mill_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `gu_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `gu_chain`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `gu_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `gu_whirl`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `gu_throw`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Ulf, der Fallensteller (`lodge_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ul_jab`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ul_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ul_snare`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ul_traps`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ul_pounce`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ul_back`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Sigmar, der Verdunkler (`archive_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sm_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sm_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sm_snuff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sm_wax`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sm_glide`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sm_blackout`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Torge, der Turmwächter (`belfry_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `to_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `to_shove`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `to_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `to_charge`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `to_weights`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `to_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Wiebke, die Badewächterin (`bath_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bw_ladle`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja |
| `bw_smash`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja |
| `bw_bucket`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja |
| `bw_glaze`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja |
| `bw_slide`, Phasen 1 und 2 | N, S, K, W, T | F1, F15 | add20bd, 168747d | ja |
| `bw_pump`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Hakon, der Harpunier (`boat_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bo_jab`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `bo_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `bo_harpoon`, Phasen 1 und 2 | N, S, K, W, T | F7, F16 | bc4808b, b52f4cc | ja |
| `bo_stomp`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `bo_rush`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `bo_net`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Sigrun, die Aufseherin (`forge_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sg_lash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sg_whirl`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sg_crack`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sg_drive`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `sg_beat`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `sg_links`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Egil, der Rußmann (`kiln_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `kw_poke`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `kw_rake`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `kw_kettle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `kw_embers`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `kw_haul`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `kw_stoke`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3, F9, F11 | 6f8bbe9, 516d3a5 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Kasimir, der Kettenführer (`chain_marshal`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ka_chain`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_thrust`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_grab`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_stomp`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `ka_jar`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_drops`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| `ka_links`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Frauke, die Schmiedin (`chain_daughter`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wk_swing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `wk_strike`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `wk_throw`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `wk_dash`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja |
| `wk_lanes`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `wk_tug`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Arnulf, der alte Schmied (`chain_father`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ar_slam`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ar_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ar_rings`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ar_whirl`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ar_ingots`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| `ar_tug`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Sönke, der Netzmeister (`net_master`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `nm_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `nm_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `nm_net`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `nm_drag`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `nm_rows`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Gesche, die Glöcknerin (`fog_ringer`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fr_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `fr_drop`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `fr_rings`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `fr_notes`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `fr_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `fr_echo`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Harm, der Bootsmann (`wreck_bosun`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wb_chop`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wb_split`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wb_ram`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja |
| `wb_hail`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wb_masts`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `wb_crew`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |

### Mechthild, die Weberin (`cloth_weaver`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `me_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_flap`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_shuttle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_lanes`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_threads`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_shroud`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_mend`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| `me_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | – |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja |
| Auftritt | N, S, K, T | in Ordnung | – | – |
| Phasenwechsel | N, S, K, T | in Ordnung | – | – |
| Taumeln | N, K, T | in Ordnung | – | – |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja |
| Stand und Gang | N, K | in Ordnung | – | – |
