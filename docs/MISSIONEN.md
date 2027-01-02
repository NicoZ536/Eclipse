# Missionen: Abschnitte und Abläufe

Verbindlich für alle Aufträge der fünf Kapitel und für jede spätere Etappe.

## Wunsch des Auftraggebers
> „ganz oft sind objekte ineinander. ich finde generell die idee gut mit den voraufträgen aber die missionen sind halt nicht wirklich gut gestaltet zum beispiel die kisten in den karren da muss man dann zum teil über die ganze map dreimal rennen nur um eine kiste zu holen quasi einfach ein lauf simulator und bei den anderen missionen genauso gestalte die besser und die maps sollten immer für jeden auftrag/mission anders sein (quasi ein anderer abschnitt vom aktuellen gebiet).“

## Ausgangslage, gemessen an Fassung 43
| | Weg im Mittel | längster Weg |
|---|---|---|
| Bergung | 611 m | 1.011 m |
| Siegel, Befreiung, Geleit | 420 m | 654 m |
| Spuren, Jagd, Feuer halten | 290 m | 558 m |

Alle 117 Aufträge liefen auf Ausschnitten von drei Grundrissen je Gebiet, und jede Auftragsart macht an allen drei Zielen dasselbe.

## Regeln
1. **Ein Auftrag, ein Abschnitt.** Jeder Auftrag hat seinen eigenen Grundriss in `src/sim/world/gen/sections/<gebiet>.ts`, Kennung `q_<auftrag>`. Kein Grundriss wird geteilt oder nur gespiegelt wiederverwendet. Ort, Umriss, Wahrzeichen und Aufbau unterscheiden sich auf den ersten Blick. Der Startwert verändert danach nur noch Kleinigkeiten.
2. **Der Weg geht nach vorn.** Start, Ziele, Ende liegen hintereinander. Kein Stück Hauptweg wird zweimal gelaufen. Der Auftrag endet am letzten Raum, dort geht das Portal auf.
3. **Kurz und dicht.** Weg vom Start über alle Ziele bis zum Ende: freie Aufträge 120–240 m, Geschichte 160–320 m, Boss 120–260 m. Höchstens 40 m ohne Kampf, Fund oder Ereignis. Karte etwa 90–170 m je Seite, 5–9 Räume.
4. **Tragen heißt höchstens 25 m.** Der Wagen fährt mit und wartet dort, wo die nächste Last liegt.
5. **An jedem Ziel passiert etwas anderes.** Je Auftrag mindestens zwei, in der Geschichte drei verschiedene Abläufe (`beats`). Zwei Aufträge derselben Art im selben Kapitel haben nie dieselbe Folge.
6. **Eigener Höhepunkt.** Jeder Auftrag hat einen Moment, den es nur dort gibt und der zum Text passt. Er steht als eine Zeile in der Liste am Ende dieses Dokuments.
7. **Nichts steckt ineinander.** Requisiten, Kisten, Mauern, Bäume, Ziele und Gegner überschneiden sich nicht. Ausnahmen (Bewuchs an Mauern, Kistenstapel, Kabel) stehen ausdrücklich in der Prüfung (`gen/mingle.ts`). Der Kartenbau rückt Überschneidungen selbst auseinander; neue Abschnitte prüft `tests/world.overlap.test.ts` von allein, alle Karten am Modell `node e2e/freiraum.mjs`.
8. **Spielzeit bleibt.** Was an Laufweg wegfällt, wird Kampf und Ablauf: freie Aufträge 6–9 Minuten, Geschichte 8–12 Minuten. Bis zum Durchspielen sind es rund 30 Stunden.
9. **Geschichte.** Texte passen zu dem, was man tut. Kurze Sätze nach `SCHREIBSTIL.md`. Bestehende Auftragskennungen bleiben.
10. **Koop und Speicherstände.** Alles läuft allein mit Begleiter und bis zu viert, mit Dazukommen und Umzug auf den Server (`note`, `moved`, `resume`). Alte Kennungen in `sites.ts` bleiben für gespeicherte Läufe gültig.

## Abläufe (`BeatId`)
| Kennung | Was geschieht |
|---|---|
| `guard` | Kampf um das Ziel, wie bisher |
| `sleepers` | Die Wächter schlafen. Wer langsam geht und nicht zuschlägt, kommt vorbei; Lärm weckt sie |
| `runner` | Ein Gegner schnappt sich das Ziel und rennt voraus. Holt ihn ein, bevor er Verstärkung erreicht |
| `winch` | Eine Kurbel hebt Tor, Käfig oder Last. Sie läuft nur, solange jemand dreht oder sie frei steht, und es kommen Angreifer |
| `clues` | Mehrere gleiche Dinge, nur eines ist echt. Sichtbare Hinweise verraten es, falsche rufen Gegner |
| `levers` | Zwei bis drei Schalter in erkennbarer Reihenfolge, während Gegner stören |
| `falling` | Ein Stück Weg unter Beschuss, Steinschlag oder Glut im Takt |
| `nest` | Drei Brutstellen rufen immer neue Gegner, bis alle zerschlagen sind |
| `ally` | Jemand kämpft dort schon. Wird er gerettet, kämpft er bis zum Ende mit |
| `duel` | Ein benannter starker Gegner mit einer Eigenheit, die man vorher sieht |
| `lure` | Fässer, Fallen oder Abhänge: Gegner hineinlocken lohnt sich mehr als Zuschlagen |
| `bridge` | Etwas öffnet den Weg nach vorn: Brücke fällt, Mauer bricht, Floß legt ab |

| `swarm` | Wälder: Bienenkörbe umstoßen, der Schwarm jagt von Gegner zu Gegner |
| `relay` | Wüste: Das Ziel steht im Schatten. Zwei Spiegel so drehen, dass das Turmlicht dort ankommt |
| `shade` | Wüste: Der Strahl bleibt stehen. Kühl ist nur ein Schatten, der über den Platz wandert |
| `thaw` | Frostkrone: Das Ziel ist festgefroren. Feuerschalen im Raum tauen es auf, der Wind bläst sie aus |
| `spores` | Wälder: Schlafpilze platzen, wenn jemand hineinläuft, und schläfern Gegner ein |
| `hush` | Unterstadt: Die Decke knirscht, und sie stürzt dort ein, wo es am lautesten ist. Wer still steht, lässt sie auf die Gegner fallen |
| `rush` | Unterstadt: Leute hinter einer Tür rennen geradewegs zur Glocke, die läutet, und alles um, was dazwischensteht |
| `fog` | Nebelmeer: Nebel verschluckt den Platz. Drei Laternen brennen je 17 Sekunden, nur in ihrem Licht ist man sicher und trifft gut |
| `tilt` | Nebelmeer: Das Deck kippt, alle rutschen, und Fässer rollen in Bahnen darüber |
| `daybreak` | Land im Morgen: Der Raum gehört euch erst, wenn dort alle Tücher und Läden zugleich offen sind. Tuchträger hängen sie wieder zu, ein Treffer unterbricht sie |
| `lull` | Land im Morgen: Wer im Schatten fällt, steht noch einmal auf. Ruhe gibt es nur im Tageslicht, also lockt man die Verlorenen dorthin |

Im Grundriss steht `A=B` für eine Strecke mit dem Boot (nur Nebelmeer).

Gebiete dürfen höchstens zwei eigene Abläufe ergänzen (neue `BeatId`, additiv).

## Auftragsarten
- **Bergung:** Der Wagen fährt auf dem Hauptweg mit. An jedem Halt liegt eine Last in der Nähe und jede ist anders zu holen. Nach dem Verladen rollt er weiter, Angreifer kommen unterwegs. Am Ende verteidigt man ihn.
- **Geleit:** Der Schützling geht voraus und kommentiert den Weg. Kein Rückweg.
- **Befreiung:** Befreite helfen beim Kämpfen oder laufen selbst zum Ausgang, der vorn liegt.
- **Siegel:** Jedes Siegel hat einen eigenen Schutz. Danach Flucht nach vorn.
- **Jagd:** Die Beute flieht den Weg entlang. Jede Begegnung nutzt das Gelände anders.
- **Spuren:** Die Spur ist am Boden zu sehen und führt weiter; an jeder Stelle geschieht etwas anderes.
- **Feuer halten:** Vorrat höchstens 20 m entfernt, Angriffe aus wechselnden Richtungen.
- **Dunkle Stunde:** enger Rundweg; weitergehen oder heimkehren bleibt die Wahl.
- **Der Glocke nach (Unterstadt):** Blinde Leute folgen einer Handglocke. Beim Laufen klingt sie, beim Schleichen und Stehen nicht. Während eines Ablaufs wartet die Schlange vor dem Raum, danach kommt sie von selbst nach.
- **Morgenzug (Land im Morgen):** Jemand trägt eine Laterne voll Tageslicht voran und geht nur, solange ein Held in ihrem Licht steht und kein Gegner darin ist. An drei Halten sitzt ein Verlorener unter einem großen Tuch (`band`), und vorher läuft dort ein Ablauf. Unterwegs werfen Diener ein Tuch über die Laterne. Mit jedem, der mitgeht, wird das Licht größer.

## Schnittstelle
- `section(gebiet, 'q_<auftrag>', { place, w, h, nodes, links, start, marks, end })` aus `gen/sections/kit.ts`, Zeichen wie in `layouts.ts` (`-` Hauptweg, `~` Nebenweg, `?` Geheimgang).
- Im Auftrag: `sites: ['q_<auftrag>']`, `beats: ['sleepers', 'winch', 'duel']`, dazu `rooms` für eigene Raumbausteine.
- Die Abläufe selbst liegen in `src/data/quests/beats/`, angemeldet in `src/sim/world/quests/beats.ts`. Fehlt einer noch, gilt `guard`.

- **Bergung:** Der Wagen folgt von selbst dem Hauptweg `start` → `marks` → `end`; einzutragen ist nichts. Je Last hält er dort, wo der Weg ihr am nächsten kommt, etwa 8 m entfernt. Hauptwege und Räume lassen 2,4 m freie Breite, der `end`-Raum hat eine freie Mitte: Dort wird der Wagen verteidigt. Im Auftrag: `cart: { look, to, pull }`, ohne Angabe ein Karren mit Maultier; `pull` nennt eine Figur aus `figures/models` ohne `npc_`. `goal` gilt für alle Lasten, `then` für die Verteidigung.
- **Geleit:** `talk` = ein Satz je Wegstück, den der Schützling im Gehen sagt (drei Ziele und das Stück zum Ausgang). **Befreiung:** Die Befreiten werfen mit Steinen; im `end`-Raum warten zwei Wellen, dafür gilt `then` bis dorthin.
- **Ende:** `end` ist am besten ein eigener Raum hinter dem letzten Ziel, 25 bis 45 m weiter: Dazwischen liegt der letzte Überfall. Gleich dem letzten Ziel geht auch.
- **Schauplatzwahl:** Sobald es `q_<auftrag>` gibt, spielt der Auftrag dort, auch wenn `sites` noch die alten Kennungen nennt.
- Ansehen: `node e2e/wagen.mjs <ordner> --quest <auftrag> --site q_<auftrag>`. Probe-Abschnitt: `tests/quests.probe.ts`.

## Zuständigkeiten
| Paket | Zweig | Dateien |
|---|---|---|
| V1 Kern Bewegung | `claude/eclipse-v1-wagen` | `data/quests/{salvage,escort,free,hold}`, Ende vorn, Schauplatzwahl in `meta/chapters.ts`, Auftragskarte |
| V2 Kern Abläufe | `claude/eclipse-v2-ablaeufe` | `sim/world/quests/beats.ts`, `data/quests/beats/**`, `data/quests/{traces,hunt,seals,dark}` |
| V3 Wälder | `claude/eclipse-v3-waelder` | `sections/woods.ts`, Raumbausteine und Texte aller Aufträge, die in den Wäldern spielen |
| V4 Valtheris | `claude/eclipse-v4-valtheris` | wie V3 für Valtheris |
| V5 Heiligtum | `claude/eclipse-v5-heiligtum` | wie V3 für das Versunkene Heiligtum |
| V6 Aschelande | `claude/eclipse-v6-aschelande` | wie V3 für die Aschelande |
| V7 Zitadelle | `claude/eclipse-v7-zitadelle` | wie V3 für die Zitadelle |
| V8 Nichts ineinander | `claude/eclipse-v8-freiraum` | `gen/{canvas,stage,populate,validate}.ts`, Prüfung über alle Karten |
| V9 Prüfung | `claude/eclipse-v9-pruefung` | `tests/missions.*`, Bots, Spielzeit, Durchspielen als Neuling und zu zweit |

### Frostkrone (Etappe 1)
| Paket | Aufträge | Dateien |
|---|---|---|
| J | `frost_sled`, `frost_soup`, `frost_edda` | `regions/frostcrown_sled.ts`, `regions/frostcrown_kit.ts`, `data/quests/sled.ts`, `quests/moments/frostcrown.ts` |
| W7 (früher V7) | `frost_flags`, `frost_pass`, `frost_gate`, `frost_things`, Rückwege `frost_resin` (Wälder), `frost_stones` (Aschelande) | `regions/frostcrown_story.ts`, `quests/moments/frostcrown_story.ts` |
| V6 | `frost_heralds`, `frost_shovels`, `frost_ice`, `frost_bells`, `frost_giant`, `frost_dark`, Wunsch `frost_guestbook` | `regions/frostcrown_free.ts`, `quests/moments/frostcrown_free.ts` |

- Grundriss in `gen/sections/frostcrown.ts` unter der passenden Überschrift, Räume unter derselben Kennung in der eigenen Datei (`FrostLook` aus `frostcrown_kit.ts`), im Auftrag `sites`, `beats`, `acts`. Vorlage: `frost_sled`.
- Der Pass steigt nach hinten an, die Burg steht oben. Jeder Raum bekommt von selbst eine Feuerschale (`fires` ändert die Zahl): Zwischen zwei Schalen höchstens 45 m, sonst friert man unterwegs ein.
- Alles davor mit `VITE_ETAPPEN=1`. Prüfen: `npx vitest run tests/missions.shape.test.ts tests/world.overlap`, Bogen `node e2e/missionen.mjs bogen.png --region frostcrown`, Bilder jedes Raums `node e2e/auftrag.mjs <ordner> <auftrag> --mark keins --raeume`.

### Vereiste Türen (Etappe 2)
Alles in einer Hand: `data/chapters/doors.ts`, Grundrisse `gen/sections/doors.ts`, Räume `gen/regions/doors_<gebiet>.ts` und `woods_places/doors.ts`, Höhepunkte `quests/moments/doors.ts`, Auftragsart `data/quests/door.ts`.
- Auftragsart `door`: drei Ziele wie überall, dann taut Linns Laterne die Tür im Raum `end`. Dort bleibt die hintere Wand frei. Der Auftrag endet hinter der Tür, wenn der Wärter besiegt ist, und dort steht auch das Portal.

Rückwege (`back.ts`) gehören dem Gebiet, in dem sie **spielen**; dort nur die eigenen Einträge ändern. Die Liste unten ergänzt jedes Gebiet nur in seinem Abschnitt.

## Aufträge und ihr eigener Höhepunkt
### Wälder
- `woods_fog`: Ein Riesenbaum stürzt über den Nebelgraben und wird zur Brücke. Leuchten alle drei Steine, werfen sie die Verlorenen zurück.
- `woods_cutters`: Der letzte Käfig hängt am Holzkran, und am Sägeplatz lassen die Holzfäller einen ganzen Holzstapel losrollen.
- `woods_hunter`: Der Rabenjäger tritt in seine eigene Falle.
- `woods_thorns`: Die sterbende Hecke öffnet einen geraden Fluchtweg und greift nach den Verfolgern.
- `woods_stag`: Der Weg teilt sich wie ein Geweih: links schützt der Wald, rechts macht er stark.
- `woods_letters`: Der Biberdamm bricht, und die Welle spült die Verfolger aus dem Bachbett.
- `woods_herbs`: Maera wirft Schlafkraut in die Luft, und alle Gegner gähnen mit ihr.
- `woods_wagon`: Die Zollbrücke kracht über den Fluss, und das Maultier galoppiert mitten durch die Gegner.
- `woods_flour`: Mehlstaub brennt mit Stichflammen ab, und ein platzender Sack macht die Angreifer blind.
- `woods_scouts`: Auf die Signalfeuer antwortet der Nachbarturm mit einem Pfeilregen.
- `woods_graves`: Während das Feuer brennt, brechen nacheinander drei Grabhügel auf.
- `woods_roots`: Das hochgekurbelte Wehr legt die letzte Wurzel frei, und sein Wasser reißt die Verfolger mit.
- `woods_greymaw`: Graumähne bricht durch die Scheunenwand, und am Ende rennt eine Schafherde sie um.
- `woods_piper`: Drei Nebelfrauen singen, nur eine ist echt; verstummt sie, wachen ihre Schlafwandler auf und helfen.
- `valtheris_carpenters`: Ein Käfig schwebt am Kran über dem Ufer, und die Zimmerleute nageln im letzten Kampf eine Barrikade.
- `valtheris_honey`: Umgestoßene Bienenkörbe: Der Schwarm jagt von Gegner zu Gegner.
- `valtheris_ambush`: Die neuen Leute kommen den Helden mit Fackeln entgegen.
- `valtheris_post`: Die letzte Postkiste wird aus der Klamm gekurbelt, und Hunderte Briefe wirbeln durch die Luft.
- `valtheris_poacher`: Der Wilderer schläft in seiner Höhle, und am Ende beißen ihn seine eigenen Hunde.
- `sanctum_resin`: Im Inneren eines hohlen Riesenbaums tropft Harz herab, und die Gegner kleben fest.
- `sanctum_mushrooms`: Schlafpilze schläfern jeden Gegner ein, der hineinläuft.
- `ash_colliers`: Die Köhler reißen den letzten Meiler auf, und die Glut fegt über den Platz.
- `cit_forest`: Wo ein Riss zugeht, steigt ein Stück Wald aus der Tiefe auf.
- `frost_resin`: Vom Pass weht Schnee bis in den Wald, aber das Harzholz brennt weiter und hält die Verlorenen auf Abstand.
### Valtheris
- `valtheris_camp`: Ein Kundschafter hält allein das Stadttor, bis die dritte Feuerschale brennt.
- `valtheris_chronicle`: Der letzte Band kommt mit dem alten Bücheraufzug aus dem Schacht.
- `valtheris_wall`: Steine hageln auf den schmalen Wehrgang, unten gähnt der Abgrund.
- `valtheris_market`: Mitten auf dem runden Marktplatz geht das zweite Portal auf.
- `valtheris_seals`: Das dritte Torsiegel bewacht der treueste Schwurritter des Wächters.
- `valtheris_guardian`: Über die gebrochene Königsbrücke von Insel zu Insel bis in den Thronhof.
- `valtheris_ore`: Der alte Kran hebt die letzte Kiste aus der Grube.
- `valtheris_names`: Emmerich, der Nachtwächter, dreht als Toter noch seine Runde.
- `valtheris_brothers`: Die Zugbrücke fällt, während von beiden Ufern Verlorene kommen.
- `valtheris_masons`: Die befreiten Maurer schlagen ein Loch in die Wand der Kathedrale.
- `valtheris_rifts`: Aus dem Loch, in dem ein Viertel verschwand, steigt ein Schatten herauf.
- `valtheris_banners`: Der Bannerträger rennt mit dem letzten Banner über das Belagerungsfeld.
- `valtheris_jailer`: Seine eigenen Käfige fallen auf ihn, und ein Ausbrecher kämpft mit euch.
- `valtheris_glutton`: Seelenkrüge zerspringen, der Vorrat des Nimmersatts fliegt davon.
- `valtheris_knights`: Drei offene Särge halten den letzten Ritter wach, bis alle Deckel zu sind.
- `valtheris_traders`: Eine Fußspur verrät den Händler, und Farbbottiche kippen auf die Wachen.
- `valtheris_giant`: Der Koloss bricht mitten durch die Häuserwand.
- `valtheris_tools`: Brannoc steht seinem toten Altgesellen gegenüber.
- `valtheris_beacon`: Der Glöckner kommt mit auf den Hügel und kämpft am großen Feuer.
- `valtheris_shields`: Der tote Zeugmeister gibt ohne Unterschrift nichts heraus.
- `valtheris_theatre`: Mitten im letzten Kampf fällt der Vorhang, und der Schauspieler verbeugt sich.
- `valtheris_printers`: Riesige nasse Druckbögen fallen von den Leinen und wickeln die Verlorenen ein.
- `valtheris_wine`: Das Riesenfass platzt, und die Angreifer torkeln für den Rest des Kampfs.
- `valtheris_gate`: Mit jeder Welle laufen mehr der vierzig Leute durch das offene Tor.
- `valtheris_aqueduct`: Mit jedem geschlossenen Riss spuckt ein weiterer Wasserspeier auf die Gegner.
- `valtheris_toys`: Drei Riesenkreisel tanzen durch das Lager und werfen die Verlorenen um.
- `valtheris_court`: Der tote Anwalt ruft „Einspruch!“, und der Richter verliert mitten in der Anklage den Faden.
- `valtheris_soap`: Eine Kiste Seife fällt in den Waschzuber, der Hof schäumt, und die Angreifer rutschen aus.
- `valtheris_corvin`: Ein Dieb flieht mit einer Kiste voller Socken.
- `sanctum_gravedigger`: Aus drei Särgen steigen drei Totengräber, aber nur einer ist echt.
- `sanctum_books`: Das Dach des runden Lesesaals kommt herunter.
- `sanctum_market`: Brennende Tranfässer reißen den letzten Altar in Stücke.
- `ash_friends`: Statuen stürzen von den Gartenstufen herab.
- `ash_runes`: Drei rote Steine über dem Abgrund, nur einer ist echt.
- `cit_crest`: Ein toter Hauptmann bittet im Ballsaal zum Duell.
### Versunkenes Heiligtum
Eigene Abläufe: `flood` (die Flut steigt im Takt, trocken bleibt man nur auf den hellen Podesten, Gegner reißt es mit) und `whirl` (Strudel in der Raummitte, in den man Gegner stößt). Höhepunkte: `src/data/quests/moments/sanctum.ts`.
- `sanctum_sluices` Schleusentreppe: Das große Tor bricht, und die Welle reißt die letzten Ertrunkenen mit.
- `sanctum_brother` Große Treppe: Joren singt das Schlaflied, und die Ertrunkenen legen sich hin.
- `sanctum_priest` Säulensaal: Die steinernen Wachen steigen von ihren Sockeln.
- `sanctum_notebooks` Kreuzgang: Elins Seele liest aus ihrem Heft vor, und die Angreifer bleiben stehen und hören zu.
- `sanctum_bells` Glockenturm im See: Die große Glocke antwortet und wirft alle Verfolger um.
- `sanctum_oracle` Allee der Stimmen: Das Orakel sagt jede Gruppe an, bevor sie auftaucht, und es stimmt.
- `sanctum_pearls` Perlengrotte: Die Riesenmuschel holt Luft, zieht die Gegner an und klappt zu.
- `sanctum_water` Trockene Zisterne: Der letzte Krug tropft; die Verlorenen folgen den Pfützen und rutschen aus.
- `sanctum_fishers` Gesunkenes Schiff: Der leere Käfig reißt sich am Ladebaum los und fegt über das Deck.
- `sanctum_pilgrims` Pilgersteg: Die Pilger beten zusammen, und ihr Lichtkreis schützt euch.
- `sanctum_painters` Bildergalerie: Ein Zeichner malt einen Ritter an die Wand, der heraussteigt und für euch kämpft.
- `sanctum_altars` Unterkirche: Alle Särge gehen gleichzeitig auf.
- `sanctum_crystals` Blaue Kluft: Der letzte Kristall splittert und reißt hinter euch einen nach dem anderen mit.
- `sanctum_ferryman` Fährkai: Der letzte Kampf auf dem Floß mitten im Strom, das zu beiden Seiten kippt.
- `sanctum_liar` Kanzel des Lügners: Seine Zuhörer glauben ihm nicht mehr und helfen euch.
- `sanctum_shell` Muschelbank: Der Riese zieht sich in seine Muscheln zurück und rollt durch seine eigenen Leute.
- `sanctum_visit` Gezeitenrad: Ysolde liest laut vor, und die Runen treffen eure Gegner.
- `sanctum_boat` Landzunge: Corvins Boot taucht aus dem Dunkeln auf, rammt den Steg und wirft die Angreifer um.
- `sanctum_copper` Eingestürztes Dach: Der letzte Dachbalken fällt auf die Angreifer.
- `sanctum_blackwater` Schwarzes Becken: Aus dem Wasser steigt für jeden Helden sein eigener Schatten.
- `sanctum_talla` Letzte Barrikade: Jonna, Pell und Oda stehen auf und kämpfen mit.
- `sanctum_wedding` Kapellengarten: Das Paar gibt sich mitten im Kampf das Jawort und kämpft Seite an Seite weiter.
- `sanctum_organ` Saal der Wasserorgel: Das Wasser drückt in die Orgelpfeifen, und Fontänen schleudern die Verfolger hoch.
- `sanctum_blankets` Pilgerherberge: Die Wäscheleinen reißen, und die Angreifer tappen unter nassen Laken herum.
- `sanctum_wells` Garten der Wunschbrunnen: Corvin wirft seinen ganzen Beutel hin, und die Gegner sammeln Münzen auf.
- `sanctum_cook` Tempelküche: Der Koch kostet seine eigene Suppe, und ihm wird schlecht.
- `sanctum_salt` Salzgärten: Das erste Salz ist fertig, und über den gestreuten Kreis kommt kein Toter.
- `sanctum_stars` Sternenkuppel: Die geretteten Sterne lösen sich von der Decke und fallen auf die Gegner.
- `sanctum_seamarks` Alte Einfahrt: Die drei Leuchtfeuer strahlen zusammen, ihr Licht wandert im Kreis und blendet die Verfolger.
- `ash_corals` Korallengarten: Die Heilkorallen blühen auf und schließen eure Wunden.
- `ash_netman` Pfahldorf: Der Netzfischer verfängt sich im eigenen Netz.
- `cit_divers` Taucherglocken: Die Kammer läuft voll; nur unter der großen Glocke bleibt es trocken.
### Aschelande
Eigene Abläufe: `ore_cart` (volle Lore anstoßen, sie überrollt alles auf dem Gleis), `quench` (Glühendes erst abschrecken, dann zerschlagen).
- `ash_couriers`: Das große Zolltor geht vor euch auf, sobald der dritte Bote frei ist.
- `ash_sled`: Der Schlitten steht zuletzt wieder oben auf Linns Rodelhang.
- `ash_smith`: Der Kettenschmied taucht seine Waffe in die Große Esse und kämpft mit glühendem Hammer.
- `ash_links`: Die Kette reißt und wird Glied für Glied dunkel, während ihr über den Abgrund lauft.
- `ash_fires`: Mit jedem Feuer erlischt ein Drittel des Rings um den Krater.
- `ash_karhaz`: Bilder an drei Toren erzählen, wie Karhaz die Sonne ankettete.
- `ash_wells`: Das Wasser schießt aus dem letzten Brunnen und füllt die alte Straßenrinne.
- `ash_glass`: Die große Glaswand zerspringt und trifft die letzte Welle.
- `ash_signal`: Während der letzten Wellen kommt die Familie den Hang herauf.
- `ash_pay`: Eine volle Erzlore rollt über das Gleis und durchbricht die Sperre.
- `ash_glaziers`: Der Kuppelofen geht auf, und alle Glaskugeln im Dorf leuchten.
- `ash_siblings`: Rauch aus dem alten Schornstein zeigt den Geschwistern den Heimweg.
- `ash_blessing`: Nach dem dritten Gebet gehen am ganzen Berg die Kerzen an.
- `ash_dark`: Mit jedem geschlossenen Riss wird es im Schlund heller.
- `ash_arsenal`: Die letzten Soldaten kommen ohne Schwerter.
- `ash_vents`: Ein angeketteter Schlot stürzt über die Schlucht und wird zur Brücke.
- `ash_urns`: Die befreiten Seelen fliegen als Lichter voraus und zeigen den Ausgang.
- `ash_tusk`: Rostzahn rennt eine Mauer ein und öffnet damit selbst den Weg zu seinem Bau.
- `ash_caller`: Drei Rufer stehen im Rauch, zwei davon platzen beim ersten Treffer.
- `ash_giant`: Der Riese zerbricht, und aus ihm fällt das Erz.
- `ash_hammer`: Der gefundene Hammer klingt auf dem Amboss, und alle Gegner taumeln.
- `ash_bandages`: Die große Zeltplane des Lazaretts reißt los und begräbt die letzte Welle.
- `ash_jester`: Der Hofnarr wechselt die Maske: Lacht er, ist er schnell; weint er, ist er verwundbar.
- `ash_cellar`: Ein Riesenfass platzt, und die betrunkenen Verlorenen schlagen aufeinander ein.
- `ash_treasure`: Corvin wirft mit Blechmünzen, und die Verlorenen bücken sich danach.
- `ash_telescope`: Die Aschewolken reißen auf, und Sternschnuppen fallen auf die Angreifer.
- `ash_salt`: Die Salzkruste bricht, und die Wachen stecken bis zum Bauch fest.
- `ash_bricks`: Es regnet, und die Verfolger bleiben im aufgeweichten Lehm stecken.
- `ash_caravan`: Ein Aschesturm fegt über die Mauer der Karawanserei und wirft die Gegner um.
- `cit_beast`: Der letzte Kampf findet im Schädel des Urtiers statt.
- `cit_coal`: Der Kohleturm kippt seine Ladung auf die Angreifer.
- `frost_stones`: Die Verlorenen bleiben am dampfenden Karren stehen und wärmen sich die Füße, statt zu kämpfen.
### Zitadelle
- `cit_gate`: Mit jeder zweiten Welle geht das große Tor weiter auf, und Strahlen aus Sonnenlicht fegen durch den Torhof.
- `cit_diary`: Schlägt Ysolde das Dienstbuch auf, leuchtet das Sonnenmosaik unter der Kuppel, heilt die Helden und wirft die Verlorenen zurück.
- `cit_master`: Vor der gefesselten Sonne reißt der Kettenmeister an der Kette. Glieder stürzen herab, und man lockt ihn darunter.
- `cit_tower`: Stehen alle drei Winden still, rasselt die Sonnenkette durch den Schacht und wirft den ganzen Turm um.
- `cit_anchors`: Der letzte Anker reißt sich los: Auf der Flucht schlagen hinter den Helden Trümmer ein und treffen ihre Verfolger.
- `cit_heart`: An vier Stationen leuchtet je ein Splitter auf, und die beiden Sonnenhüter sprechen. Mit allen vieren betritt man das Auge.
- `cit_seeds`: Aus jedem verladenen Fass fallen Samen, die sofort aufgehen: ein grüner Fleck, in dem man sich erholt.
- `cit_iron`: Jeder Hieb versetzt die Kette in Schwingung; drei Wellen laufen durch das Glied und werfen die Gegner um.
- `cit_clocks`: Die große Uhr läuft wieder an. Bei jedem Schlag bleibt für die Gegner drei Sekunden lang die Zeit stehen.
- `cit_heralds`: Alle drei Boten rufen ihre Nachricht zugleich, so laut, dass es die Wachen umwirft.
- `cit_band`: Mit jedem Musikanten kommt ein Instrument dazu: schneller laufen, heilen, und zuletzt müssen die Verlorenen tanzen.
- `cit_beacon`: Das Tal antwortet: Mit jeder Welle geht unten ein weiteres Feuer an, und den Angreifern sinkt der Mut.
- `cit_dark`: Am letzten Riss geht alles Licht aus. Nur an drei Kerzeninseln kämpft man noch mit voller Kraft.
- `cit_crystals`: Zerspringt ein Kristall, schießt das verschluckte Licht heraus und springt von Kristall zu Kristall durch die Gegner.
- `cit_poison`: Der große Kessel kocht über: Das Gift läuft hinter den Helden her und holt ihre Verfolger ein.
- `cit_altars`: Mit jedem gefallenen Altar läutet die Kapellenglocke von selbst, und die Akolythen bringen kein Wort mehr heraus.
- `cit_knight`: Auf der Tribüne sitzen Verlorene. Sie jubeln, wenn der Ritter verliert, und werfen Seelenlichter in die Bahn.
- `cit_preacher`: Der Nachtprediger redet so lange, dass seine eigenen Zuhörer mitten im Kampf einschlafen.
- `cit_prowler`: In seinem Versteck brennen Corvins gestohlene Laternen. In ihrem Licht findet der Schleicher keinen Schatten mehr.
- `cit_lanterns`: Brennt eine Laterne, läuft das Licht von selbst den Gang entlang bis zum nächsten Ziel, eine Laterne nach der anderen.
- `cit_blankets`: Nasse Laken fallen von der Wäscheleine auf die Angreifer, und darunter sehen sie nichts mehr.
- `cit_bread`: Mit jeder Welle ist ein Blech Brot fertig. Die Angreifer bleiben stehen und schnuppern.
- `cit_treasure`: Wird es eng, wirft Corvin mit vollen Händen Gold, und die Verlorenen bücken sich danach.
- `cit_bride`: Gehen Braut und Bräutigam nebeneinander, blüht der Irrgarten auf und wirft ihre Verfolger zurück.
- `cit_telescope`: Sieben Sterne leuchten im Boden der Kuppel auf und verbinden sich zum Großen Wagen, der die Angreifer verbrennt.
- `cit_novices`: Die drei Novizen stoßen einen Eisblock an, der quer über die Laderampe durch die Gegner rutscht.
- `cit_puppets`: Die falsche Talla reißt sich von ihren Fäden los und verprügelt den Puppenspieler.
- `cit_mirrors`: Mit jedem geschlossenen Riss werden Spiegel wieder klar, und das Licht springt von einem zum nächsten durch die Gegner.
### Frostkrone (Etappe 1)
- `frost_flags`: Der Sturm fährt in die drei Fahnen und weht die Verlorenen reihenweise vom Joch.
- `frost_pass`: Halvar hat verstanden: Er läuft vor den Helden her und schiebt diesmal nur die Verlorenen von der Straße.
- `frost_gate`: Der Torwächter will durchs Burgtor fliehen, aber der Schlüssel klemmt, und er zerrt daran, statt zu kämpfen.
- `frost_things`: Edda sieht von ihrem Turm aus Linns Decke, und mit jeder Welle geht im Spielhof ein Feuer von selbst an.
- `frost_sled`: Auf dem letzten Stück legt sich der Sturm, und die Laternen am Weg gehen vor dem Schlitten eine nach der anderen von selbst an.
- `frost_heralds`: Die drei befreiten Boten treten oben auf der Mauer eine Schneewehe los, und sie begräbt die Wachen am Schneetor.
- `frost_shovels`: Nach jeder Welle findet ein Schaufler aus dem Sturm zum Feuer und setzt sich dazu.
- `frost_ice`: Eine Kiste rutscht über den zugefrorenen Brunnenhof und kegelt die Burgwache um.
- `frost_bells`: Linns alte Schlittenhunde hören die Schellen, laufen als Lichter um den Hof und jagen die wilde Meute.
- `frost_giant`: In seiner Höhle wirft der Riese Schneebälle, so groß wie Kühe, und der größte rollt zu ihm zurück.
- `frost_dark`: Wo ein Riss zugeht, kommt ein Sonnenstrahl durch und wandert warm vor den Helden her.
- `frost_guestbook`: Ysolde liest die Gästeliste vor, und bei jedem Namen leuchtet am Weg ein erfrorener Gast auf.
- `frost_soup`: Wer Suppe bekommen hat, kommt mit nach oben. In der letzten Schlacht werfen alle Schaufler Schneebälle, bis die Gegner festfrieren.
- `frost_edda`: Kleine, frische Fußspuren laufen vor den Helden durch den Schnee und enden im Hof neben dem leeren Schlitten.

### Vereiste Türen (Etappe 2)
Hinter jeder Tür gilt eine eigene Regel. Der Höhepunkt auf dem Weg dorthin zeigt sie schon einmal im Kleinen, und zwar an den Verlorenen.
- `doors_mill`: Das Mühlrad läuft wieder an, und der ganze Dreschplatz dreht sich: Er trägt alle im Kreis, bis den Verlorenen schwindlig wird.
- `doors_archive`: Drei Laternen brennen wieder. Außerhalb des Lichts halten die Verlorenen doppelt so viel aus, im Licht sind sie verwundbar.
- `doors_belfry`: Die große Glocke läutet: Wer nicht auf Stroh steht, erstarrt, und die Verlorenen wissen nichts vom Stroh.
- `doors_bath`: Eine alte Leitung platzt. Das warme Wasser heilt die Helden und reißt den Verlorenen die Beine weg.
- `doors_boathouse`: Unter den Verlorenen bricht das Eis, immer dort, wo zu viele beieinanderstehen.
- `doors_chainforge`: Die Fallhämmer im Hof laufen von selbst an und schlagen im Takt auf alles, was darunter steht.
- `doors_kiln`: Der Rauch des letzten Meilers wandert über den Platz, und die Verlorenen husten so sehr, dass sie nicht zuschlagen können.
- `doors_lodge`: Ulfs Bärenfallen schnappen zu, an den Beinen seiner eigenen Leute.
- `doors_dough`: Der Sauerteig quillt aus dem Schuppen und klebt alle Angreifer am Boden fest.
- `doors_collector`: Der große Holzhaufen kommt ins Rutschen und begräbt den Eintreiber unter seinen eigenen Möbeln.
- `doors_books`: Ein Windstoß blättert Hunderte Seiten auf, und die Verlorenen bleiben stehen und lesen.
- `doors_night`: Aus jedem geschlossenen Riss spritzt Farbe, und bunte Gegner können sich nicht mehr verstecken.
- `doors_stove`: Bei jeder zweiten Welle pfeift der Ofen und bläst eine heiße Dampfwolke durch die Kammer.
- `doors_couriers`: Die Glöckchen der drei Boten bringen die Zapfen zum Klingen, bis sie auf die Verfolger fallen.
- `doors_links`: Ragnas Glieder rollen den Kai hinunter und nehmen die Verfolger mit.
- `doors_toys`: Finns Holzbär, Dachs und Ente ziehen als kleine Lichter um die Helden und stupsen die Gegner weg.

### Jagden (Etappe 3, `docs/befunde/kapitel-jagdbrett.md`)
Auftragsart `captain`: Spur, Lager, sichtbare Flucht, Versteck. Der Höhepunkt kommt im letzten Kampf bei etwa einem Viertel seines Lebens.
- `hunt_houndmaster`: Der kleinste Hund mit den grauen Schlappohren setzt sich hin, und die ganze Meute macht es ihm nach.
- `hunt_banner`: Der Wind reißt die große Fahne vom Mast, und sie begräbt Gerlinds eigene Leute.
- `hunt_shield`: Die alten Angeln schnappen nach ihrem Torflügel, und Baldur bekommt den Schild nicht mehr los.
- `hunt_powder`: Almas ganzer Vorrat fliegt in die Luft, und unter dem Schutt läutet die Dorfglocke.
- `hunt_drummer`: Das Theater wirft Tjarks Takt als falsches Echo zurück, und seine Leute stolpern darüber.
- `hunt_ferryman`: Die drei überfahrenen Fischerboote tauchen auf und rammen Imkes Floß.
- `hunt_chainer`: Die alte Zugkette spannt sich noch einmal und zieht diesmal Bodo über den Platz.
- `hunt_watcher`: Der letzte Turm bricht zusammen, und Selma steht zum ersten Mal unten.
- `hunt_surgeon`: Das Regal mit den Schlafmitteln kippt um, und alle gähnen, sogar der Doktor.
- `hunt_twins`: Alle Spiegel im Saal zerspringen, und es bleibt nur ein Hanno übrig.
- `hunt_quarter`: Die Arbeiter von damals holen sich ihre Pelze, und Ottmar steht im Hemd da.
- `hunt_last`: Ruriks Meute kommt aus dem Wald gerannt und stellt sich vor Jorid.

### Wüste am Leuchtturm (Etappe 4, `docs/befunde/kapitel-wueste.md`)
Turmlicht blendet die Verlorenen und macht den Helden heiß; Steine werfen Schatten. Eigene Abläufe: `relay` (das Turmlicht über zwei Spiegel zum Ziel lenken) und `shade` (der Strahl steht still, sicher ist nur ein wandernder Schatten).
- `sands_trail`: Der Strahl fegt über Kasimirs letztes Lager hin und her, und wen er trifft, der reißt die Hände vor die Augen.
- `sands_lampers`: Die drei befreiten Lampenmacher halten ihre Lampen hoch, und um jeden von ihnen sehen die Wachen nichts mehr.
- `sands_mirrors`: Die drei großen Spiegel werfen sich das Licht zu, und drei Bahnen drehen sich wie Zeiger über den Platz.
- `sands_marshal`: Alle gestohlenen Lampen in Kasimirs Lager gehen auf einmal an, und er sieht nichts mehr.
- `sands_lamps`: Mit jeder Lampe auf dem Karren wird der helle Kreis um ihn größer, in dem kein Verlorener etwas sieht.
- `sands_nesrin`: Nesrins Strahl sucht die Helden, und sie kommen nur von Stein zu Stein voran.
- `sands_village`: Sieben Seelen kommen als Lichter nach Hause, und jede nimmt einen Verlorenen mit.
- `sands_polish`: Jeder blanke Spiegel wirft das Licht ein Stück voraus auf den Weg.
- `sands_well`: Bei jeder zweiten Welle kommt ein voller Eimer hoch: Er kühlt die Helden, und die Verlorenen rutschen aus.
- `sands_chains`: Auf der Flucht streicht der Strahl hinter den Helden her und holt die Verfolger.
- `sands_moth`: Der Lampenfresser trinkt alle Lampen auf einmal leer und ist danach so dick, dass er kaum noch fliegt.
- `sands_traders`: Die Händler preisen den Wachen ihre Waren an, und die bleiben stehen und feilschen.
- `sands_dark`: Wo ein Riss zugeht, fällt zum ersten Mal der Strahl in die Senke.
- `sands_colors`: An der Wand hängt Kasimirs Bild, groß wie ein Haus, und die Verlorenen salutieren davor.
- `sands_polishing`: Der Muschelstaub kitzelt, und die Ertrunkenen niesen sich um.
- `sands_handles`: Das Holz ist so trocken, dass die Kiefernzapfen platzen und den Angreifern um die Ohren fliegen.

### Die Kette hinauf (Etappe 5, `docs/befunde/kapitel-kette.md`)
Auf den Gliedern zieht die Kette im Kampf an, sobald ein Raum Halteringe hat (`rings` am Raum, `sim/world/climb/pull`). Grundrisse: `gen/sections/skychain`, Räume: `gen/regions/skychain_{story,free}` und `valtheris_looks_chain`, Höhepunkte: `quests/moments/skychain`.
- `chain_tracks`: Ein neues Glied schießt aus der Tiefe herauf, rastet ein und wirft die Verlorenen um.
- `chain_frauke`: Hinter den Helden geht die Sonne auf und bleibt oben. Ihr Licht läuft ihnen nach und hält die Verfolger auf.
- `chain_foreman`: Der Wind reißt dem Vorarbeiter den Zettel aus der Hand, und er rennt hinterher, statt zu kämpfen.
- `chain_letters`: Frauke steht oben an der Winde und zieht die Kette zum ersten Mal für die Helden an.
- `chain_home`: Brannoc klopft den Takt der Familie auf das Eisen, und von ganz oben antwortet ein zweiter Hammer.
- `chain_nail`: Brannoc hängt das Zeichen der Familie an den Amboss, und Arnulfs Hammer bleibt in der Luft stehen. Brannoc und Frauke stehen dabei, und zum Schlussgespräch steht auch Arnulf mit abgelegtem Hammer bei den Helden.
- `chain_break`: Die Pausenglocke läutet, und die Gesellen unter den Angreifern setzen sich ans Feuer.
- `chain_crew`: Die drei Befreiten ziehen gemeinsam an der Winde, und eine Kette fegt im Kreis über den Platz.
- `chain_night`: Aus jedem geschlossenen Riss steigt ein warmer Aufwind: Er trägt die Helden und weht die Schatten davon.
- `chain_rivets`: Corvin schaltet seinen neuen Magneten ein, und die Verlorenen kleben samt Rüstung am Karren.
- `chain_worm`: Der Ringfresser verschluckt sich am letzten Haltering und hängt an der Kette fest.
- `chain_lanterns`: Hunderte Nachtfalter fliegen zu Tariks Laternen und nehmen den Verlorenen die Sicht.
- `chain_workshop`: Ysolde zieht am Hebel, und die kleine Sonne des Modells rollt mitten durch die Angreifer.

### Das Nebelmeer (Etappe 6, `docs/befunde/kapitel-nebelmeer.md`)
Eigene Abläufe: `fog` und `tilt`, dieselben Regeln wie in Runas letzten beiden Kampfphasen. `A=B` im Grundriss ist eine Strecke mit dem Boot: höchstens 40 m von Ufer zu Ufer, immer zur nächsten Insel, nie zurück (`gen/sea/launch`, `sim/world/sea/legs`). Flache Stellen sind Watt: Bei Flut watet man, und die Ertrunkenen stecken fest. Grundrisse: `gen/sections/mistsea`, Räume: `gen/regions/mistsea_{story,free}`, Höhepunkte: `quests/moments/mistsea`, Gefahren auf dem Wasser: `quests/moments/mistsea_boat`.
- `sea_pilot`: Das ganze Dorf kommt mit Laternen auf den Steg, und mit jeder, die angeht, weicht der Nebel ein Stück weiter. Auf dem Wasser: ein Strudel, ein Riff und ein Rücken unter dem Boot, mit drei Booten am Seil.
- `sea_net`: Zwei kleine Lichter kommen übers Wasser, und Sönke lässt sein Netz fallen: Seine Söhne holen ihn ab.
- `sea_bells`: Die Schiffe, die hier aufgelaufen sind, kommen frei und fahren als Lichter durch die Verfolger davon. Auf dem Wasser: Schallringe schieben das Boot zurück, hinter Felsen ist es still.
- `sea_keel`: Harm holt aus, liest am Bug den Namen „Seeschwalbe“ und kann nicht zuschlagen: Auf diesem Schiff ist er als Junge gefahren.
- `sea_beacon`: Mit jeder zweiten Welle legt ein Boot mit Inselleuten an. Sie stellen sich mit Laternen um das Feuer, und der helle Kreis wächst.
- `sea_runa`: Die geretteten Fischer halten auf ihren Booten Laternen hoch, sobald der Nebel aufs Deck kommt. Auf dem Wasser: Die „Morgenstern“ schießt, und zwei Wachboote suchen mit Licht.
- `sea_nephews`: Der jüngste Neffe hat im Käfig eine Panzerkrabbe gezähmt. Sie heißt Gerda und kneift jeden, der ihm zu nahe kommt.
- `sea_bottles`: Hundert Jahre Flaschenpost kommen mit einer einzigen Welle an und rollen die Ertrunkenen vom Strand. Auf dem Wasser: Strömungen, die quer ziehen oder anschieben.
- `sea_dill`: Onno reicht es. Er holt die Bratpfanne heraus, und jeder Treffer klingt wie eine Glocke.
- `sea_crab`: Zwickers Panzer bricht, und er versucht, in ein altes Ruderboot umzuziehen. Es passt nicht.
- `sea_families`: Die Hühner brechen aus und flattern den Ertrunkenen ins Gesicht. Auf dem Wasser: Wachboote suchen mit Laternen, und wer im Licht bleibt, wird beschossen.
- `sea_lures`: Aus den falschen Laternen fliegen tausend gefangene Glühwürmchen frei und setzen sich auf die Verfolger. Auf dem Wasser: Falsche Lichter ziehen das Boot auf die Felsen.
- `sea_amber`: Der Bernstein lädt sich auf, und Funken springen zwischen den nassen Angreifern hin und her.
- `sea_dark`: Wo ein Riss zugeht, beginnt das Meer zu leuchten, und eine blaue Welle läuft durch das Riff.
- `sea_hearts`: Elskes drei Herzen beginnen zu schlagen. Jeder Schlag heilt die Helden und wirft die Ertrunkenen zurück.
- `sea_sailmakers`: Der Wind fährt in den Blümchenstoff, und das neue Segel schiebt die Verlorenen von der Mauer.
- `sea_charts`: Der gemalte Wal springt aus der Karte und schwimmt mitten durch die Verlorenen.

### Die Unterstadt von Valtheris (Etappe 7, `docs/befunde/kapitel-unterstadt.md`)
Alle Gegner sind blind und hören jeden Schritt; Erde und Moos sind leise, Glocken locken sie weg. Eigene Abläufe: `hush` (die Decke stürzt dort ein, wo es am lautesten ist) und `rush` (eingesperrte Leute rennen zur läutenden Glocke und alles um, was dazwischensteht). Eigene Auftragsart: `bell`, Der Glocke nach.
- `cellar_knocks`: Die Leute klopfen der Reihe nach an alle Rohre, und die blinden Lauscher rennen im Kreis dem Klopfen hinterher.
- `cellar_crier`: Wenzel hat sich heiser geschrien. Er krächzt nur noch, und seine eigenen Zuhörer halten ihn für einen Fremden.
- `cellar_bell`: Der Dauerläuter läutet zum Essen, und seine Helfer setzen sich an den langen Tisch und warten.
- `cellar_oven`: Greta wacht vom Brotgeruch auf und haut jeden mit dem Nudelholz um, der ihrem Ofen zu nah kommt.
- `cellar_walk`: Auf der letzten Straße legen Verlorene ihre Waffen weg und reihen sich hinten in die Schlange ein.
- `cellar_osric`: Hinter der Tür zählt Greta bis drei, sechzig Leute drücken sie auf, und dann gehen sie an Osric vorbei, ohne ihm etwas zu tun.
- `cellar_seekers`: Die drei Schatzsucher graben mitten im Kampf los, und die Angreifer fallen in ihre Löcher.
- `cellar_files`: Die Keksliste fällt vom Wagen, und alle Angreifer jagen den Verlorenen, der damals die Kekse gegessen hat.
- `cellar_hinges`: Die frisch geölten Türen schwingen so leicht, dass sie im Luftzug aufschlagen und jeden umwerfen, der davorsteht.
- `cellar_beams`: Der Balkendieb zieht den letzten Stützbalken heraus, und die Decke fällt ihm auf den Kopf.
- `cellar_dark`: Wo ein Riss zugeht, brennen die Kerzen für die Toten wieder, und in ihrem Schein schließen sich eure Wunden.
- `cellar_family`: Die Lindners streiten so laut, dass sich die blinden Angreifer die Ohren zuhalten.
- `cellar_bats`: Läuten zwei Glocken zugleich, stürzt sich der ganze Fledermausschwarm auf die Verlorenen.
- `cellar_moss`: Der Frosch im Sack quakt, und Dutzende Frösche springen den Angreifern zwischen die Beine.
- `cellar_hatches`: Aus der offenen Luke greifen die Leute von unten nach den Stiefeln der Angreifer und halten sie fest.
- `cellar_locks`: Überall im Boden schnappen Urgroßvaters Schlösser zu und halten die Angreifer an den Füßen fest.

### Das Land im Morgen (Etappe 8, `docs/befunde/kapitel-morgenland.md`)
Im Tageslicht heilen die Helden, und Verlorene schlafen ein; im Schatten sind sie stark. Eigene Abläufe: `daybreak` (alles zugleich hell machen, während Tuchträger es wieder zuhängen) und `lull` (wer im Schatten fällt, steht wieder auf). Eigene Auftragsart: `dawn`, Morgenzug. Räume: `gen/regions/morningland_{story,free}`, Höhepunkte: `quests/moments/morningland`.
- `morning_trail`: Das letzte Tuch fällt, der Morgen läuft wie eine Welle über das Feld, und mitten im Kampf legt sich ein Verlorener nach dem anderen schlafen.
- `morning_looms`: Mechthilds Faden reißt, und auf der Flucht fallen die Tücher von allen Leinen den Verfolgern über den Kopf.
- `morning_witness`: Jost pfeift auf zwei Fingern, und drei alte Kutschpferde galoppieren als Lichter durch die Diener.
- `morning_bell`: Bei jedem Glockenschlag nehmen die Angreifer den Hut ab, weil es danach früher Frühstück gab.
- `morning_lantern`: Auf dem letzten Stück fassen Halvar und Edda mit an. Linns Licht wird immer größer, und die Verfolger legen sich darin hin.
- `morning_albrecht`: Halvar, Edda und Berta reißen von draußen die letzten Läden auf, und Albrecht steht mitten in der Sonne.
- `morning_scarecrow`: Ihre eigenen Krähen rupfen der Vogelscheuche das Stroh aus, und sie wird mit jedem Schnabelhieb kleiner.
- `morning_apples`: Der Karren rempelt gegen die alten Bäume, und es hagelt Äpfel auf die Angreifer.
- `morning_dark`: Aus jedem geschlossenen Riss fliegen Glühwürmchen und tragen den Helden ein Stück Tageslicht hinterher.
- `morning_sleepless`: Wenzel ruft zum ersten Mal etwas Nettes, nämlich „Feierabend!“, und die Angreifer legen reihenweise die Arbeit nieder.
- `morning_beacon`: Funken fliegen den Hang hinunter und brennen ein Tuch nach dem anderen weg, bis der ganze Gipfel hell ist.
- `morning_bells`: Sobald alle Klingeln still sind, schlafen die Diener mitten im Rennen ein und fallen um.
- `morning_names`: Der Namenlose liest seinen eigenen Namen und ruft ihn laut, und alle Angreifer überlegen, wie sie selbst heißen.
- `morning_nap`: Maera schlafwandelt zum Frühstück und verteilt dabei im Schlaf Kissenhiebe.
- `morning_glass`: Ein Kistendeckel springt auf, und die Angreifer bleiben vor dem Spiegelglas stehen und richten sich den Kragen.
- `morning_roses`: Die Dornenbestien riechen die Rosen, werden zahm wie Hunde und jagen die Verlorenen vom Platz.

## Anleitung: Abläufe einsetzen
Im Auftrag (`data/chapters/<gebiet>.ts`) stehen `beats` und, nur wo nötig, `acts` in derselben Reihenfolge wie die Ziele:
```ts
beats: ['sleepers', 'winch', 'duel'],
acts: [null, { look: 'cage', line: 'Zieht den Käfig hoch' }, { name: 'Der Torwart', foe: 'cursed_knight' }],
```
- `acts` ist freiwillig (`BeatOpts` in `data/chapters/types.ts`). Ohne Angaben gelten die Vorgaben des Gebiets in `data/quests/beats/looks.ts`.
- Der Ablauf stellt seine Dinge selbst in den Zielraum und hält sie frei. Der Raumbaustein braucht nur Platz: 10 bis 14 m Radius, in der Mitte und an den Seiten höchstens lockere Requisiten.
- Fehlt ein Ablauf noch oder ist er unbekannt, gilt `guard`: Die Auftragsart besetzt den Raum wie gewohnt. Ihr könnt also jetzt schon alle Kennungen eintragen.
- Ausprobieren ohne Auftragstext: `QuestSpec.beats` (siehe `tests/quests.beats.test.ts`) geht den Angaben im Text vor.

### Die Abläufe im Einzelnen
Gilt überall: Raum mit 10 bis 14 m Radius, Meldung zu Beginn über `call`, Auftragszeile über `line`, Meldung danach über `done`. „Frei halten“ nennt, wie viele freie Kreise der Ablauf neben dem Ziel braucht; er sucht sie selbst (`spots`), rutscht sonst enger zusammen und wird unansehnlich.

| Ablauf | Frei halten | Angaben in `acts` | Beispiel |
|---|---|---|---|
| `guard` | nichts | keine, die Auftragsart macht alles | |
| `sleepers` | 5 m rund um das Ziel | `foe` (sonst gemischter Trupp); sie liegen und schlafen, `mode: 'stand'` = starr im Stehen, `'pray'` = im Gebet versunken: passend zum Text | `{ foe: 'thorn_beast', line: 'Schleicht an den Bestien vorbei' }` |
| `runner` | freie Runde im äußeren Drittel | `foe`, `name`, `look` = Diebesgut auf seinem Rücken | `{ name: 'Der Elsterich', look: 'urn' }`. Ohne `look` trägt er bei Spuren, Feuer, Siegeln und Türen das Ziel selbst auf dem Rücken und lässt es fallen, wo er fällt |
| `winch` | ein Kreis 1,7 m | `mode: 'gate'` öffnet den Weg nach vorn, `'lower'` lässt das Ziel vom Kran herab, `'still'` lässt es stehen (Räder, Brunnen, Boote, Angekettetes), `'lift'` zieht es an zwei Seilen vom Boden hoch (Kettenglieder), `'pool'` holt es aus dem Wasser (Bach, Teich, Brunnen), sonst hebt es sich aus dem Boden, Käfige und Lagergut aus einem Schacht unter dem Kran. Der Kran steht von selbst am Ziel, wer im Käfig sitzt, fährt mit; `look`, `prompt` | `{ mode: 'lower', line: 'Holt den Käfig herunter' }` |
| `clues` | drei Kreise 1,3 m | `count` 2–4 falsche, `look` (sonst wie das Ziel), `prompt` | `{ count: 4, call: 'Nur ein Grab ist frisch. Folgt den Schritten.' }` |
| `levers` | drei Kreise 1,3 m, 7 m Abstand | `count` 2–3, `mode: 'gate'`, `'douse'` (Feuer brennen und werden gelöscht), `look`, `prompt` | `{ count: 2, mode: 'gate' }` |
| `falling` | offene Mitte | `mode` = Fläche, die herabstürzt (`rockfall`, `meteor`, `geyser` …) | `{ mode: 'geyser' }` |
| `nest` | drei Kreise 1,6 m, 7 m Abstand | `look` = Brutstelle, `foe` = Brut, `count` 2–4 | `{ look: 'coffin', foe: 'lost' }` |
| `ally` | Mitte | `npc` (Figur aus `data/npcs`), `name`, `done` = sein Dank | `{ npc: 'talla', name: 'Talla' }` |
| `duel` | Mitte, 5 m | `foe` (Gegner oder Kennung aus `named.ts`), `name`, `mode`: `'guard'`, `'fury'`, `'charge'` | `{ name: 'Der Torwart', mode: 'guard' }` |
| `lure` | vier Kreise 1,2 m, 5 m Abstand | `look` = Falle, `count` 3–5 | `{ look: 'barrel' }` |
| `bridge` | ein Kreis 1,3 m, eigener Weg zum nächsten Ziel | `mode` = Bauart der Sperre: `'bridge'`, `'wall'`, `'trunk'`, `'thorns'`, `'portcullis'`, `'fire'`, `'veil'`; `look` und `prompt` für das Ding, das man löst | `{ mode: 'bridge', prompt: 'Seil kappen' }` |

- **Bild und Handlung** gehören zusammen (`docs/befunde/fehler-q9.md`): Was geholt wird, ist danach weg, was zerstört wird, liegt in Trümmern, was gelöscht wird, brennt vorher und raucht nachher. Jeder neue Auftrag der Arten Spuren, Siegel, Feuer, Tür und Dunkle Stunde bekommt dafür einen Eintrag in `data/quests/after.ts`; fehlt er, schlägt `tests/quests.after.test.ts` an. `mark.raise` = liegt am Boden, bis man es aufrichtet. `acts[n].target` = dieses eine Ziel sieht anders aus als `mark.look`. Das Aussehen folgt dem Text: Brennholz ist `firewood`, eine Kiste `crate`, ein Zahnrad `cogwheel`.
- **Weitere Angaben fürs Bild:** `mark.buried` = von Schutt oder Sand verschüttet, bis man es freilegt. `form` (an `mark` oder `acts[n]`) = Spielart eines Modells, etwa Flasche statt Krug (`urn`), Rosenstock statt Busch (`bush`), Holztiere (`toy_dog`). `acts[n].cover` = was das Ziel versperrt, solange `levers` läuft: `'grate'` Gitter, `'steam'` Dampf, `'heat'` Glut, die mit jedem Hebel nachlässt. `acts[n].trace` (bei `clues`) und `track` (bei Jagden) = Art der Spur: `small`, `both`, `wet`, `paw`, `beast`, `bird`, `crab`, `drag`, `drops`, `flour`, `paint`, `paper`, `chips`, `straw`, `iron`, `rust`, `sausage`; ohne Angabe Schuhe. Bei `clues` müssen Ziel und falsche Dinge gleich aussehen.
- **Sperren** (`bridge`, `mode: 'gate'`) stehen auf der Verbindung vom Zielraum zum nächsten Ziel, nach dem letzten zum Ende. Diese Verbindung darf nicht zugleich der Weg vom Start her sein, und das Tor darf höchstens 14 m breit werden. Sonst entfällt nur das Tor, der Ablauf bleibt.
- **Siegel** brechen von selbst, sobald ihr Ablauf vorbei ist. Hat er kein eigenes Ding (`sleepers`, `clues`, `falling`), bekommt das Siegel für die Dauer einen Knopf (`prompt`).
- **Jagd:** Der Ablauf stellt keine Wellen, die Beute ist der Gegner. `sleepers`: Sie schläft, der erste Treffer sitzt. `levers` und `winch`: Fallen, die man selbst auslöst. `lure`: Fässer. `nest`: Zwei Kerne schützen sie. `clues`: zwei Trugbilder. `duel`: Sie bekommt eine Eigenheit. `bridge`: Sie bricht durch die Sperre. `runner`: Sie flieht früher.
- **Spuren und Jagd** zeichnen eine Spur vom Start zum ersten Ziel und danach von Ziel zu Ziel: Schuhe, oder was `track` sagt.
- **Dunkle Stunde:** Ein Riss mit Ablauf ruft beim Schließen eine Welle weniger.
- **Zeiten:** Der Prüfbot braucht je Ablauf 20 bis 110 s. Nachmessen: `BEAT=winch REGION=woods npx vite-node tests/quests.beats.play.ts`. Bilder: `node e2e/ablaeufe.mjs <ordner> --nur winch`.

### Eigener Ablauf eines Gebiets
1. Kennung an `BeatId` in `data/chapters/types.ts` anhängen, Datei `data/quests/beats/<kennung>.ts` anlegen und in `data/quests/beats/index.ts` importieren.
2. `addBeat('<kennung>', { place, start, update, … })`, alle Felder erklärt in `sim/world/quests/beats.ts`. Dinge mit `beatThing` und `spots` aufstellen (`beatmap.ts`); sie haben die Art `beat` und gehören mit `data.beat` und `data.role` zu ihrem Ziel.
3. Das Ziel bleibt gesperrt, bis der Ablauf `endBeat` ruft oder `open` wahr liefert. Danach macht die Auftragsart weiter; Siegel brechen von selbst, Begleitete werden mit ihrer Arbeit fertig.
4. Jagd: `beat.quarry` ist die Beute. Dann keine eigenen Wellen, nur das Gelände gestalten.
5. Umzug: Nur `beat.step` (0 bis 90) zieht mit, alles in `beat.mem` beginnt neu.
