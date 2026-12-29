# Fehlersuche P4: Bosse und Zwischengegner

Bereich: alle 32 Bosse und Zwischengegner außer den elf Hauptleuten (`cap_*`, Session P3), mit 234 Fähigkeiten, je Phase, dazu Auftritt, Phasenwechsel, Taumeln, Tod, Stand und Gang. Die Prüfliste am Ende stammt per Skript aus `BOSS_IDS`, `MIDBOSS_IDS`, `MINI_BOSS_IDS` und den Fähigkeitslisten in `src/data`.

## Kurzfassung

16 Fehler in der ersten Runde, 11 weitere in der Nachbesserung (F17 bis F27), alle behoben. Keine Zeile der Prüfliste ist offen. Was nicht prüfbar war, steht unter „Nicht geprüft“. Nach der gemeinsamen Regel bestätigt nicht der, der behebt: „nachgeprüft“ in der Tabelle heißt hier, dass P4 dasselbe Bild oder dieselbe Messung wiederholt hat. Session N4 hat alles unabhängig nachgeprüft; die Spalte „nachgeprüft“ in der Prüfliste zeigt seitdem ihre Prüfung, Zeichen und Funde stehen unter „Nachprüfung“.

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

### Nachbesserung

Auftrag des Leads: die zuvor bewusst gelassenen Reste beheben.

| Nr. | Wo | Was | Ursache und Behebung | Test |
|---|---|---|---|---|
| F17 | Alle Figuren | Waffen sprangen beim Ausweichen vor dem eigenen Leib | `weaponOut` folgte dem Ziel mit einem harten ersten Schritt. Jetzt eine gedämpfte Feder (`glide` in `biped.ts`), der Boden gibt ihr höchstens eine Handbreit nach. Über 4267 Abläufe aller Gegner: höchstes Tempo 87 auf 50 rad/s, Abläufe über 45 rad/s 112 auf 1, über 30 rad/s 293 auf 63. Mittlere Eindringtiefe unverändert (1,4 und 0,5 cm) | `figures.ruck`, `figures.alle.*` |
| F18 | Alle Figuren mit langer Waffe | Spitze klappte am Boden in einem Bild von hinten nach vorn | Sie wandert jetzt im Bogen über den Boden (`liftTip`) | `figures.ruck` |
| F19 | Aschefürst, Glockenwächter, Ringer, Schmied, Bootsmann | Hammer riss in einem Bild um bis zu 54° herum | `restHead` drückte auch den erhobenen Hammer nach unten; über Kopf schlägt die Drehachse um. Wirkt jetzt nur in Bodennähe und federnd | `figures.ruck` |
| F20 | Bewegungen mit mehreren Fassungen | Ruck in der Pose, etwa am Ende von `fg_cleave` | 63 Schlüssel lagen dicht neben denen des Originals, statt sie zu ersetzen. `lay` in `strikes.ts` ersetzt sie | `figures.ruck` |
| F21 | Amme Edda | Laternenstab sprang nach `ed_hounds`, `ed_sledge`, `ed_lullaby` in einem Bild rund 1,7 m durch die Faust und steckte beim Aufstoßen im Rock | Harter Schalter je Bewegung; gleitet jetzt, und der Fuß des Stabs setzt neben dem Saum auf | `figures.ruck`, Nahansicht |
| F22 | Zweihändige Gegner, sichtbar bei Frauke | Zweite Hand drehte sich beim Greifen in einem Bild halb herum (`wk_tug`) | Sie bleibt auf dem einmal eingeschlagenen Weg | `figures.ruck` |
| F23 | Wächter: Ringe, Risse, Urteil, Schattensturm, Taumeln, Tod | Klinge stach beim Aufschlag schräg durch den eigenen Leib; Hörner berührten sie | Die Hand rechnet den Griff aus der wirklichen Haltung nach. Hornberührung: Ringe 9 bis 22 auf 0 %, Schattensturm bis 11 auf 0 %, Tod 15 auf 0 %, Urteil bis 5 auf 0 %, Taumeln 2 % | `figures.hoerner` |
| F24 | `sg_whirl`, `fc_fogstep` | Kette 1,2 m, Säbel 1,1 m über den Warnkreis hinaus | Die Kette läuft im Bogen nach und bleibt im Kreis. Der Säbel schlägt steiler auf die Planken und reicht noch 0,6 m darüber; der Kreis zählt den halben Leib des Getroffenen (0,45 m) mit | `figures.stoss` |
| F25 | Runa, `fc_lunge` | Hose blitzte von hinten durch den Mantel | Stoßkörper der Waden und Stiefel größer | Nahansicht aus drei Richtungen von hinten |
| F26 | `fg_shadowrush`, `al_blind` | Füße glitten | Der Wächter schwebt im Sturm und landet mit Schritten; der Haushofmeister dreht genau auf dem Ballen (Kreis von 31 auf 3 cm) | Messung |
| F27 | Frauke, Schmiedin und Bewohnerin | Knitterstelle am Schürzensaum | Falte und Stufe in der fertigen Datei geglättet (`nachbesserungen.mjs`) | Nahansicht, `figures.durchblick` |

Dazu kleinere Einzelbildsprünge in Zusatzteilen: Splitter der Finsternis, Schlüsselbund des Ratsherrn, Kettenrest Gunnars, Raben, Spiegel des Leuchtturms, Kettenbahn Kasimirs.

Nebenbei am Werkzeug: `effektbogen.mjs` kennt jetzt `--phase` und die Szenen der Zwischengegner. Truhe und Portal eines gefallenen Bosses standen in den Bildern der nächsten, das ist behoben.

![Mantel der Kapitänin, oben vorher, unten nachher](fehler-bosse-mantel.jpg)

![Echte Kämpfe](fehler-bosse-kampf.jpg)

## Angesehen und bewusst so gelassen

- **Verdrehte Schwünge** `to_swing`, `gu_swing`, `at_sweep`, `bo_swing` (Nachtrag Fassung 78): von vorn, hinten und der Seite in allen Phasen angesehen. Der Rumpf dreht weit, aber nichts ist geknickt oder gestaucht.
- **Schnelle Schläge:** `fg_wave` in der dritten Fassung bewegt die Klingenspitze im Schlag 4 m in einem Bild, der Hammer von `at_forge` fällt nach dem Rückprall in einem Bild. Das ist der Schlag selbst, kein Umklappen. Meine frühere Erklärung, nur die Ausweichrechnung springe und die Posen liefen glatt, war unvollständig, siehe F17 bis F22.
- **Tuch- und Kettenenden:** Letzte Glieder drehen sich beim schnellen Umschlagen vereinzelt in einem Bild um die eigene Achse. Das kommt aus der Kettenrechnung aller Figuren (`chains.ts`).
- **`ka_stomp`:** Kasimirs Kette liegt weiter als der Warnkreis am Boden; getroffen wird mit dem Fuß.
- **Gunnar:** Das dunkle Feld vorn am grünen Rock ist eine Falte im Schatten, kein Loch.
- **Arnulf** (Hammer dicht am Gesicht) und **Oberpriester** (gezeichnete Faust): wie in `figuren-bosse.md` begründet.

## Für andere Bereiche

- **P3:** `promised()` gilt auch für die Sprünge und Stürme gewöhnlicher Gegner (`ih_pounce`, `lm_dive`, `tb_charge`, `ef_dash`). Die Hauptleute hatten denselben stummen Tod (F3) und dieselbe zu enge Kamera (F14), beides ist mit behoben.
- **P5/P6:** Der Staub des Leuchtturmstrahls liegt jetzt unter den Warnflächen, die Karte selbst ist unverändert.

## Für den Lead

- F12 kann bei anderen Figuren mit doppelt modellierten Mänteln stecken. `nachbessern.mjs` kann es jetzt überall beheben (`follow`, `tone`, `gap`); bei den übrigen 31 Bossen war nichts dergleichen zu sehen.
- Die gemeinsamen Teile aus F17, F18, F20 und F22 wirken auf alle Figuren. Helden und Leute sind über die Tests `figures.griff.*`, `figures.motion*` und `figures.alle.*` geprüft, nicht einzeln angesehen.

- **Warnbahnen der Rammläufe** (Hinweis aus P3): Die Formel stimmt, Folgen hat sie keine mehr. Seit F1 trifft ein Sturmlauf nur in der gezeigten Bahn, und der Leib kommt vor ihrem Ende zum Stehen (`to_charge`: 11 m Sprung und 1,15 m Leib bei 12,4 m Bahn). `bosses.warnflaeche` prüft das für alle.
- **`ai.doors.a`, Glockenwärter:** auf dem eingemischten Stand (817d2f29) grün. Über sieben Gruppen zu acht Kämpfen spart die Regel 19 bis 30 % der Zeit zu ohne Regel, verlangt sind 12 %. Die gemeldeten 240,8 s ließen sich nicht nachstellen.

## Nicht geprüft

- Echte Telefone und echte Grafikkarten: alle Bilder stammen aus dem Prüfbrowser mit Software-Zeichnung.
- Wie die Klänge klingen: geprüft ist nur, dass und wann sie auslösen.
- Kamerabewegung im Bild: Die Prüfseite führt die Kamera selbst. Der Ausschnitt des Spiels ist gerechnet (M), nicht im laufenden Film angesehen.
- Kämpfe zu mehreren im Bild; dafür gibt es nur die Tests `party.boss.*`.

## Tests auf dem Endstand

`npx tsc --noEmit` ohne Fehler. Vollständiger Lauf über `figures`, `modelle`, `render`, `ai`, `audio`, `bosses`, `party.boss`, `midboss`, `combat`, `laden`: 6273 von 6276 bestanden. Die drei übrigen: Runas Säbelweite und ihr Mantel in der mittleren Stufe sind danach behoben und einzeln grün; ein Kameratest lief unter der Last zweier Läufe in die Zeitgrenze und besteht allein (56 von 56). Kein Test abgeschaltet, keine Grenze gelockert.

## Prüfliste

### Der Hohle Hirsch (`hollow_stag`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Kopf, Ohren, Geweih, Kiefer | Ü, T, Nahbilder von vorn und beiden Seiten | Beim ersten Durchgang übersehen, vom Auftraggeber gemeldet: Kopf im Rohmodell gut 50° zur Seite gedreht, Skelett gerade; Gesicht kippte bei jeder Kopfbewegung schräg weg, Schädelteile und Ohren hingen am Hals, Unterkiefer fest | Kopf vor dem Binden gerade gestellt (`skeleton.turn`), Knochen neu zugeordnet | ja: Lead, Stand, Gang, vier Angriffe, Film `b_woods` |
| `hs_gore`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_toss`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_hoof`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_kick`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü · N2 |
| `hs_bound`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_charge`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `hs_roots`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_call`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_vanish`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hs_mistrun`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `hs_stampede`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Der Gefallene Wächter (`fallen_guardian`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fg_cleave`, Phasen 1 bis 3 | N, S, K, W, T | F4, F20 | c7b97c6, 747ad937 | ja: B, W, Ü · N4 |
| `fg_backswing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fg_overhead`, Phasen 1 bis 3 | N, S, K, W, T | F4 | c7b97c6 | ja: B, W, Ü |
| `fg_wave`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fg_shadowrush`, Phasen 1 bis 3 | N, S, K, W, T | F1, F23, F26 | add20bd, 1d355b53, 525933c7 | ja: B, W, Ü |
| `fg_fade`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü · N14 |
| `fg_pools`, Phasen 1 bis 3 | N, S, K, W, T | F5, F18, F23 | c7b97c6, 79dab241, 525933c7 | ja: B, W, Ü |
| `fg_rings`, Phasen 1 bis 3 | N, S, K, W, T | F5, F23 | c7b97c6, 525933c7 | ja: B, W, Ü |
| `fg_crescent`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fg_judgement`, Phasen 1 bis 3 | N, S, K, W, T | F5, F23 | c7b97c6, 525933c7 | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | F5 | c7b97c6 | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | F5 | c7b97c6 | ja: Ü |
| Tod | N, S, K, T | F5 | c7b97c6 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Das Ertrunkene Orakel (`drowned_oracle`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `do_tears`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_lash`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_geysers`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_tide`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_crosstide`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_undertow`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_fade`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_mirrors`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_drown`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `do_gaze`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Karhaz, der Aschefürst (`ash_tyrant`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `at_hammer`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_hammer_chain`, Phasen 1 bis 3 | N, S, K, W, T | F6 | 7a3f14c | ja: B, W, Ü |
| `at_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_sparks`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_fissures`, Phasen 1 bis 3 | N, S, K, W, T | F19 | 747ad937 | ja: B, W, Ü |
| `at_leap`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_ashrain`, Phasen 1 bis 3 | N, S, K, W, T | F19 | 747ad937 | ja: B, W, Ü |
| `at_call`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_forge`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `at_hunt`, Phasen 1 bis 3 | N, S, K, W, T | F19 | 747ad937 | ja: B, W, Ü |
| `at_flood`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Das Herz der Eclipse (`eclipse_heart`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `eh_lash`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_thorns`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_nova`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_spiral`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_rifts`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_fold`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_echo_stag`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_echo_guardian`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_echo_oracle`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_echo_tyrant`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_dusk`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_beams`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `eh_sealed`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Edda, die Amme (`frost_nurse`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ed_swing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ed_staff`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ed_icicles`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ed_embers`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ed_gather`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ed_storm`, Phasen 1 bis 3 | N, S, K, W, T | F21 | 747ad937 | ja: B, W, Ü |
| `ed_sledge`, Phasen 1 bis 3 | N, S, K, W, T | F21 | 747ad937 | ja: B, W, Ü |
| `ed_hounds`, Phasen 1 bis 3 | N, S, K, W, T | F21 | 747ad937 | ja: B, W, Ü |
| `ed_lullaby`, Phasen 1 bis 3 | N, S, K, W, T | F21 | 747ad937 | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Nesrin, die Lichtwärterin (`light_keeper`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `lk_hook`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `lk_slam`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `lk_rays`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `lk_discs`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `lk_spots`, Phasen 1 bis 3 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `lk_moths`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `lk_turn`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `lk_dawn`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Kapitänin Runa (`fleet_captain`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fc_saber`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja: B, W, Ü |
| `fc_lunge`, Phasen 1 bis 3 | N, S, K, W, T | F12, F25 | c3bea05, 2d7f44a, ef3f4054 | ja: B, W, Ü |
| `fc_salvo`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja: B, W, Ü |
| `fc_board`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja: B, W, Ü |
| `fc_tilt`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja: B, W, Ü |
| `fc_crew`, Phasen 1 bis 3 | N, S, K, W, T | F12 | c3bea05, 2d7f44a | ja: B, W, Ü |
| `fc_fogstep`, Phasen 1 bis 3 | N, S, K, W, T | F8, F12, F24 | 45d9275, c3bea05, 2d7f44a, ef3f4054 | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | F12 | c3bea05, 2d7f44a | ja: S |
| Phasenwechsel | N, S, K, T | F12 | c3bea05, 2d7f44a | ja: S, Ü |
| Taumeln | N, K, T | F12 | c3bea05, 2d7f44a | ja: Ü |
| Tod | N, S, K, T | F12 | c3bea05, 2d7f44a | ja: S |
| Stand und Gang | N, K | F12 | c3bea05, 2d7f44a | ja: S, Ü |

### Osric, der Ratsherr (`councilman`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `os_gavel`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_keys`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_decree`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_locks`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_hush`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_crowd`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_witness`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `os_shut`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Albrecht, der Haushofmeister (`house_steward`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `al_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_thrust`, Phasen 1 bis 3 | N, S, K, W, T | F2, F13 | 0ef0b78, c3bea05 | ja: B, W, Ü |
| `al_slam`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_wax`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_rows`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_close`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_curfew`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_staff`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_keys`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_curtain`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `al_blind`, Phasen 1 bis 3 | N, S, K, W, T | F26 | 1d355b53 | ja: B, W, Ü |
| `al_grief`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | in Ordnung | – | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Der Rabenjäger (`raven_hunter`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `rh_thrust`, Phasen 1 und 2 | N, S, K, W, T | F2 | 0ef0b78 | ja: B, W, Ü |
| `rh_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `rh_rush`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `rh_snares`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `rh_ravens`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `rh_flock`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Die Mauerhauptfrau (`wall_captain`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wc_thrust`, Phasen 1 und 2 | N, S, K, W, T | F2 | 0ef0b78 | ja: B, W, Ü |
| `wc_bash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wc_plant`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wc_salvo`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wc_hunt`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wc_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Der Oberpriester (`high_priest`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hp_lances`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hp_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hp_basins`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hp_surge`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hp_tide`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hp_guard`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Der Kettenschmied (`chain_smith`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `cs_hammer`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cs_hammer2`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cs_back`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cs_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cs_lay`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cs_mend`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Der Kettenmeister (`chain_master`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `cm_lash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cm_whirl`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü · N9 |
| `cm_shackle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cm_cage`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cm_clock`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `cm_rain`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | in Ordnung | – | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Halvar, der Schneeräumer (`snow_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `hv_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hv_push`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hv_plow`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `hv_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hv_load`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `hv_avalanche`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Wenzel, der Ausrufer (`town_crier`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wz_bell`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_shout`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_plaster`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_gather`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wz_proclaim`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Gunnar, der Eintreiber (`mill_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `gu_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `gu_chain`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `gu_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `gu_whirl`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `gu_throw`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Ulf, der Fallensteller (`lodge_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ul_jab`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ul_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ul_snare`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ul_traps`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ul_pounce`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ul_back`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Sigmar, der Verdunkler (`archive_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sm_staff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sm_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sm_snuff`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sm_wax`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sm_glide`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sm_blackout`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M · N8 |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Torge, der Turmwächter (`belfry_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `to_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `to_shove`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `to_slam`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `to_charge`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `to_weights`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `to_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Wiebke, die Badewächterin (`bath_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bw_ladle`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja: B, W, Ü · N6 |
| `bw_smash`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja: B, W, Ü |
| `bw_bucket`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja: B, W, Ü |
| `bw_glaze`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja: B, W, Ü |
| `bw_slide`, Phasen 1 und 2 | N, S, K, W, T | F1, F15 | add20bd, 168747d | ja: B, W, Ü |
| `bw_pump`, Phasen 1 und 2 | N, S, K, W, T | F15 | 168747d | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Hakon, der Harpunier (`boat_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `bo_jab`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `bo_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `bo_harpoon`, Phasen 1 und 2 | N, S, K, W, T | F7, F16 | bc4808b, b52f4cc | ja: B, W, Ü |
| `bo_stomp`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `bo_rush`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `bo_net`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Sigrun, die Aufseherin (`forge_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sg_lash`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sg_whirl`, Phasen 1 und 2 | N, S, K, W, T | F24 | ef3f4054 | ja: B, W, Ü |
| `sg_crack`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sg_drive`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `sg_beat`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `sg_links`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Egil, der Rußmann (`kiln_warden`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `kw_poke`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `kw_rake`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `kw_kettle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `kw_embers`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `kw_haul`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `kw_stoke`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3, F9, F11 | 6f8bbe9, 516d3a5 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Kasimir, der Kettenführer (`chain_marshal`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ka_chain`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_thrust`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_grab`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_stomp`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ka_jar`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_drops`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| `ka_links`, Phasen 1 und 2 | N, S, K, W, T | F10 | 516d3a5 | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Frauke, die Schmiedin (`chain_daughter`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wk_swing`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wk_strike`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wk_throw`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wk_dash`, Phasen 1 bis 3 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `wk_lanes`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wk_tug`, Phasen 1 bis 3 | N, S, K, W, T | F22 | 79dab241 | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Arnulf, der alte Schmied (`chain_father`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `ar_slam`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ar_sweep`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ar_rings`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ar_whirl`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ar_ingots`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `ar_tug`, Phasen 1 bis 3 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Sönke, der Netzmeister (`net_master`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `nm_hook`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `nm_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `nm_net`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `nm_drag`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `nm_rows`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Gesche, die Glöcknerin (`fog_ringer`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `fr_swing`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fr_drop`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fr_rings`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fr_notes`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fr_toll`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `fr_echo`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Harm, der Bootsmann (`wreck_bosun`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `wb_chop`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wb_split`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wb_ram`, Phasen 1 und 2 | N, S, K, W, T | F1 | add20bd | ja: B, W, Ü |
| `wb_hail`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wb_masts`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `wb_crew`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

### Mechthild, die Weberin (`cloth_weaver`)

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `me_sweep`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_flap`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_shuttle`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_lanes`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_threads`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_shroud`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_mend`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| `me_call`, Phasen 1 und 2 | N, S, K, W, T | in Ordnung | – | ja: B, W, Ü |
| Kamera im Kampf | M, K | F14 | cfa8e75 | ja: S, M |
| Auftritt | N, S, K, T | in Ordnung | – | ja: S |
| Phasenwechsel | N, S, K, T | in Ordnung | – | ja: S, Ü |
| Taumeln | N, K, T | in Ordnung | – | ja: Ü |
| Tod | N, S, K, T | F3 | 6f8bbe9 | ja: S |
| Stand und Gang | N, K | in Ordnung | – | ja: S, Ü |

## Nachprüfung (Session N4)

Alle 38 Bosse und fünf Zwischengegner, also auch die elf Hauptleute: 43 Figuren mit 299 Fähigkeiten in jeder Phase, dazu Auftritt, Phasenwechsel, Taumeln, Tod und Belohnung. 15 Funde, alle behoben. Zwei davon (N6, N7) sind Nebenwirkungen von Ausbesserungen. Was die Spalte „nachgeprüft“ bedeutet:

| Zeichen | Prüfung |
|---|---|
| B | Bilderbogen der letzten Phase auf dem Endstand (danach nur noch die Augenwinkel von Sönke und Imke angepasst): jede Fähigkeit kurz vor dem Treffer, beim Treffer und 0,26 s danach. Frühere Phasen sind gemessen, nicht einzeln angesehen |
| S | Echtes Spiel mit Oberfläche auf 852x393 und 1600x900: Auftritt, Kampf in erster und späterer Phase, Phasenwechsel, Tod, Belohnung; sechs Bilder je Boss und Größe |
| W | Messung in jeder Phase und Fassung: Waffe gegen Warnfläche und Warnfläche gegen Treffer in beide Richtungen, auch gegen Begleiter und zu viert |
| Ü | Messung der Übergänge in Schritten von 1/120 s: Handlung in Handlung, Taumeln beim Ausholen und im Schlag, Phasenwechsel, Losgehen |
| M | Messung Kamera mit der wirklichen Scheitelhöhe jedes Modells |

Klang ist nur über die Tests geprüft (`audio.boss*`), nicht angehört.

### Funde

| Nr. | Wo | Was | Ursache und Behebung | Commit | Test |
|---|---|---|---|---|---|
| N1 | `gl_pole` (Gerlind), `im_pole` (Imke) | Die Spitze stach im Treffer rund 20° neben die Bahn | Die Schultern drehen im Stoß mit, die Waffenrichtung glich das nicht aus. Beide stechen jetzt in die Mitte | b72302bef | `bosses.waffe` |
| N2 | `hs_kick` (Hirsch, Auskeilen), `hot_chain` (Kettenschmied) | Der Tritt nach hinten traf nie. Wer in seiner Warnfläche stand, blieb unversehrt | `shapeReach` zählte einen Versatz nach hinten als kürzere statt als längere Reichweite, die Suche fand hinter dem Hirsch niemanden. P4s Test prüfte nur „kein Treffer außerhalb“ | 3d4ee30f | `bosses.warnflaeche`, jetzt auch „innerhalb wird getroffen“ |
| N3 | `ha_feint` (Hanno, zweite Phase) | Der dritte Stich reichte 2,3 m über die Bahn hinaus | Der Satz nach vorn kam zur Bahn hinzu. Satz 3 statt 4 m, Bahn 3,7 statt 2,8 m; er kommt so weit wie vorher | 61898875 | `bosses.waffe` |
| N4 | `fg_cleave` (Wächter) | Die Klinge war länger als der gezeigte Kegel | Kegel 6,2 statt 5,6 m, das ist die Länge der Klinge | 3a1bc274 | `bosses.waffe` |
| N5 | Hauptleute und Kettenmeister | Pose sprang in einem Bild (dieselbe Ursache wie F20) | Eine zweite Stelle legte Schlüssel dicht neben vorhandene (`over` in `captains_force.ts`), ersetzt sie jetzt | b794d609 | `figures.ruck` mit Hauptleuten, `figures.uebergang` |
| N6 | `bw_ladle` (Wiebke) | Hüfte kippte im Schlag zur Seite, Ruck 107 statt 67 | Eigener Fehler aus 61898875: ein Handwert stand in der Hüftdrehung. Zurückgenommen | b72302bef | `figures.ruck`, `schwung.mjs` |
| N7 | Leere Hände, auch bei Helden mit Zauberwaffen | Hand drehte sich zu Beginn des Schlags in einem Bild (Nebenwirkung der Ausweichfeder F17) | Drehung wächst stetig mit dem Schlag | 5c0056d7 | `figures.uebergang`, `figures.ruck` |
| N8 | Kamera, sichtbar bei Orakel und Herz auf dem Telefon | Kopf stand trotz F14 hinter der Bossleiste | Kamera und Test schätzten die Höhe mit 2,3 mal Größe; Krone, Geweih und Hut ragen bis 2,9 mal Größe auf. `crowns.ts` enthält die am Modell gemessenen Scheitel | b0fef2a1 | `render.scheitel`, `render.camera` |
| N9 | `cm_whirl` (Kettenmeister) | Die Schwungspur lag in der Schrägsicht hinten außerhalb der Warnfläche | Die Spur hing auf Brusthöhe der großen Figur. Bei Gegnern liegt sie höchstens 1,2 m hoch, wie bei den übrigen Wirbeln | 2a1cf9cd | `render.fx.wirbel` |
| N10 | Vorschau `figures.html` | Gedrehte Figuren schlugen im Bild schräg neben ihre Blickrichtung | `aim` stand fest auf 0, folgt jetzt der Drehung (`dev.ts`) | b72302bef | Nahansicht |
| N11 | Kettenmeister, Haushofmeister, Ausrufer | Beim Kettenmeister klappten alle acht Bahnen des Rocks nach jedem Taumeln um, bis 169° | Die Ketten endeten 38, 47 und 8 cm unter dem Boden, jetzt darüber (`hem`) | 245d6442a | `figures.saum` |
| N12 | Wächter, Mauerhauptmann, Oberpriester, Kettenschmied, Rußmann, Doktor Veit | Leuchtende Augen schrumpften in den groben Netzstufen, beim Wächter fehlten sie in der fernen ganz | Augen aus dem vollen Netz übernommen (`marks`) | 31d73971d | `modelle.augen` |
| N13 | Sönke, Gunnar, Imke, Sigrun, Nesrin, Ulf, Wenzel, Kasimir, Wiebke | Augenwinkel standen im Halbprofil bis 32 mm vor der Haut | Gesichter vom ungemalten Stand neu gezeichnet, mit `hug` (Sönke 0,4 und Imke 0,6, mehr schöbe die Iris vor das halb geschlossene Lid); Dreiecke und Netz unverändert | 31d73971d | Nahansicht |
| N14 | `fg_fade` (Wächter, zweite Phase) | Hörner berührten je nach Zufall die Klinge, bis 6,4 % der Bilder, erlaubt sind 5 % | Kopf dreht sich von der Klinge weg; über 30 Startwerte höchstens 2,1 % | 31d73971d | `figures.hoerner` |
| N15 | 19 Figuren, davon sieben Bosse: Glockenwärter 14°, Mechthild 10°, Frauke 11°, Rußmann 10°, Ulf 9°, Gunnar 9°, Runa 8°, dazu Bewohner und Gegner (Liste in `nachbesserungen.mjs`, am stärksten Maultier 27°, Onno 19°, Schattenjäger 16°) | Kopf schaute in Ruhelage zu seiner linken Seite: Blick ging am Helden vorbei, beim Nicken kippte das Gesicht | Schon in der Vorlage verdreht. `straight` in `nachbessern.mjs` dreht alles am Kopf samt Mimikknochen und Zöpfen um das Kopfgelenk zurück, am Hals weich; Netz und Dreiecke unverändert. Frauke ist nicht neu umgewandelt. Bildnisse der geänderten Figuren neu | 84e490be2 | `modelle.blickrichtung` |

### Die bekannten Punkte

- **Kapitänin Runa, Nebelschritt (F24):** Bis zum Treffer liegt der Säbel im Warnkreis, gemessen in allen drei Phasen ohne Überstand.
- **Alle anderen Bosse:** Dieselbe Messung für jede Fähigkeit: Bis zum Treffer schlägt die Waffe nur, wo die Warnfläche liegt. Danach darf der Durchschwung neben der Fläche auslaufen; das ist Entscheidung des Leads, damit die Hiebe ihre Wucht behalten. Eine erste Fassung hob die Waffe neben der Fläche über die Köpfe (6c6bfc36 bis 9b4c0bfb) und ist ganz ausgebaut.
- **Waffenspringen in Übergängen:** N5 bis N7. Danach findet die Messung bei keiner der 43 Figuren einen Einzelbildsprung. Ausgenommen sind die Armbrustschüsse `tw_aim` und `tw_snap`: Der Ruck der linken Hand ist der Rückstoß.
- **Rammbahnen und Sprünge:** Gezeigte Fläche und Treffer decken sich in jeder Phase, auch gegen Begleiter und zu viert. Einziger Fehler war N2.
- **Wärter `belfry`:** Seine Regel lohnt sich. Der Test ist mit vier verschiedenen Startwerten grün.
- **Waffen weichen dem Leib weich aus (F17):** Alle zwölf Heldenwaffen und die vier Begleiter in Lauf, Ketten, Ausweichen, Treffern und Übergängen gegen den Stand vor P4 gemessen und angesehen. Kein Zittern, keine gelöste Hand, die Waffe steckt nirgends tiefer im Leib als vorher. Einzige Nebenwirkung war N7.

### Hauptleute

Sie fehlen in der Prüfliste oben (Bereich von P3). Jede Zeile gilt für alle Phasen.

| Figur | Fähigkeiten | nachgeprüft | Fund |
|---|---|---|---|
| Rurik (`cap_houndmaster`) | `rk_leash`, `rk_three`, `rk_whistle`, `rk_fetch`, `rk_snare`, `rk_run` | ja: B, S, W, Ü, M | – |
| Gerlind (`cap_banner`) | `gl_pole`, `gl_wave`, `gl_plant`, `gl_sabre`, `gl_pennant`, `gl_vault` | ja: B, S, W, Ü, M | N1, N8 |
| Baldur (`cap_shield`) | `bd_bash`, `bd_gate`, `bd_ram`, `bd_shove`, `bd_swing`, `bd_planks` | ja: B, S, W, Ü, M | – |
| Tjark (`cap_drummer`) | `tj_mallet`, `tj_belly`, `tj_roll`, `tj_throw`, `tj_march` | ja: B, S, W, Ü, M | – |
| Imke (`cap_ferryman`) | `im_pole`, `im_sweep`, `im_anchor`, `im_haul`, `im_glide`, `im_tide` | ja: B, S, W, Ü, M | N1, N13 |
| Veit (`cap_surgeon`) | `vt_scalpel`, `vt_saw`, `vt_syringe`, `vt_ether`, `vt_flasks`, `vt_step` | ja: B, S, W, Ü, M | N12 |
| Alma (`cap_powder`) | `ap_poke`, `ap_barrel`, `ap_crackers`, `ap_fuse`, `ap_hop`, `ap_roll` | ja: B, S, W, Ü, M | – |
| Bodo (`cap_chainer`) | `kn_swing`, `kn_lash`, `kn_shackle`, `kn_haul`, `kn_charge`, `kn_stomp` | ja: B, S, W, Ü, M | – |
| Selma (`cap_watcher`) | `tw_aim`, `tw_snap`, `tw_volley`, `tw_butt`, `tw_shift`, `tw_baskets` | ja: B, S, W, Ü, M | – |
| Hanno (`cap_twins`) | `ha_lunge`, `ha_bow`, `ha_shards`, `ha_split`, `ha_feint`, `ha_swap` | ja: B, S, W, Ü, M | N3 |
| Ottmar (`cap_quarter`) | `ot_keys`, `ot_ladle`, `ot_belly`, `ot_stores`, `ot_tumble`, `ot_dress` | ja: B, S, W, Ü, M | – |

### Bewusst so gelassen

- **Durchschwung neben der Fläche:** siehe oben. `schwung.mjs` mit drei festen Startwerten gegen den Stand vor N4: kein Hieb langsamer. Gegen die Fassung 9cb81dd3 sind nur Spitzen kleiner, die P4 als Sprung beseitigt hat (`at_leap`, `bo_rush`, `wb_crew`, `ul_pounce`: von rund 1 auf bis zu 92 m/s in 4 ms) oder mit dem weichen Ausweichen (`at_ashrain`, `im_glide`, `fc_fogstep`), dazu `rk_leash`: Seine 221 m/s waren ein Einzelbildsprung 167 ms nach dem Treffer (N5).
- **Die Hand, die nicht schlägt** (links bei `rk_leash`, `rk_three`, `cm_lash`, `cs_back`, `cs_hammer2`; der Schlüsselbund bei `ot_ladle`): schwingt als Gegengewicht neben der Fläche.
- **`al_slam`, zweite Phase:** Der linke Unterarm dreht sich im Schlag schnell, das ist der Schlag selbst.

### Für andere Bereiche

- **N2 (Leute):** Begleiterin Arkanistin: im Lauf von hinten ein dunkler Fleck am Rock (Futter), vorn ein brauner Splitter.
- **P1/N1 (Helden):** Die schnellsten Heldenschläge legen je Bild über einen Meter zurück; das war vor P4 schon so.

### Für den Lead

- **Kopf- und Körperrichtung:** Alle 195 Figuren am Gesicht gemessen (Spiegelachse der Tiefe von vorn), Auffällige von vorn, halb und oben angesehen. 19 gerade gerichtet (N15). Unverändert geblieben: Ratsherr/Osric (Nase sitzt mittig, das Gesicht ist nur ungleichmäßig, die Messung findet keine Achse) und Schattenling (Schnabel zeigt nach vorn, gedreht verlöre er in der mittleren Stufe Augenfläche). Bei Schakal, Koloss, Nebelsängerin, Kriegshund und den übrigen Ausschlägen sind es Haltung oder schiefe Aufbauten.
- **Säume bei `high_priest`, `light_keeper`, `drowned_oracle`, `councilman`:** Ihre Ketten enden in der Datei zwar unter dem Boden, tragen aber kein Netz und werden nie gerechnet. Dort ist nichts zu beheben.
- Drei Dinge spürt man im Kampf: Der Hirsch trifft jetzt mit dem Auskeilen (N2), der Schwerthieb des Wächters zeigt und trifft 6,2 statt 5,6 m (N4), und Hannos dritter Stich beginnt weiter vorn (N3).
- Der Kameratest „niemand zieht …“ lief auf langsamen Rechnern in seine Zeitgrenze, auch ohne meine Änderungen. Er ist nach Bildgröße in vier Tests geteilt, Umfang und Grenze sind gleich.
- Die Kamera öffnet sich bei großen Bossen etwas weiter als vorher (N8).
- Nicht geprüft: echte Telefone und Grafikkarten, alle Bilder stammen aus dem Prüfbrowser mit Software-Zeichnung.

### Tests auf dem Endstand der Nachprüfung

`npx tsc --noEmit` ohne Fehler. `ai`, `bosses`, `midboss`, `party`, `combat`: 2846 von 2846. `figures`, `modelle`, `render` (mit `render.kosten*`), `audio`, `laden`: 4530 von 4532; die zwei roten (`figures.blick` bei Sönke und Imke) sind danach behoben, `figures.blick` und alle Tests an Modelldateien sind auf dem Endstand grün. Kein Test abgeschaltet, keine Grenze gelockert. Entfallen ist auf Entscheidung des Leads nur die eigene, neue Prüfung, die das Anheben der Waffe neben der Fläche verlangte.

Nach N15: `figures`, `modelle`, `render`, `laden` 4167 von 4169. Die zwei übrigen (`figures.leute.flecken`, Fraukes Brauen) suchten in einem Kasten des ungedrehten Kopfes; der Test rechnet den Kopf jetzt zurück, Kasten, Farbe und Grenze sind gleich, die alte Datei fällt weiter durch. Danach grün.
