# Jagdbrett – Effekte und Zonen

Was die Simulation meldet und wie es aussehen soll. Je Gruppe ein Abschnitt. Stil: `GRAFIKSTIL.md`; Rot nur an Angriffen.

## Soldaten
Quelle: `data/enemies/soldiers.ts`, `sim/ai/soldierKit.ts`. Keiner dieser Namen ist neu eingefärbt: Alles braucht eine eigene Form.

**Zonen (`look`)**
| look | Form | Bedeutung |
|---|---|---|
| `drum_circle` | Kreis 7,5 m, folgt der Trommlerin, bis 6 s, Tag `mark` | So weit reicht der Marschtakt. Kein Angriff, also kein Rot: Staubring am Rand, der mit jedem `drum_beat` hüpft |
| `field_dressing` | Kreis 1,3 m unter dem Gefallenen, `life` 4 s, Tag `mark` | Verbandstuch. Fortschritt = `t / life`; endet früher, wenn der Helfer gestört wird |
| `stakes` | Rechteck bis 4,8 × 0,9 m, `x`/`z` ist ein Ende, `rot` läuft die Reihe entlang. `arm` 0,8 s, danach 8 s | Vor `arm` Warnfläche (Angriff, 70 % Schaden), danach angespitzte Pfähle als Hindernis (Tag `mark` kommt hinzu, kein Rot mehr). `progress` 0…1 = Schaden der Reihe: zersplittern, schief stehen |

**Geschosse (`look`)**
| look | Form | Einschlag |
|---|---|---|
| `heavy_bolt` | dicker Bolzen mit Eisenspitze, 24 m/s | `impact_heavy_bolt` |
| `chain_hook` | Haken, Kette bis zur Hand des Werfers (`ownerId`), 18 m/s | `impact_chain_hook` |

**fx**
| fx | Lage | Bedeutung |
|---|---|---|
| `drum_beat` | Trommlerin, r 7,5, alle 0,75 s | Schlag: Staub springt, angetriebene Soldaten tragen `haste` und `empower` |
| `drum_wave` | Kegel 4 m, `dir` | Paukenschlag trifft und stößt weg |
| `chain_haul` | Werfer → Held (`x2`, `z2`) | gespannte Kette zieht heran, etwa 0,4 s |
| `raise_thread` | Helfer → Gefallener, alle 0,8 s | Hände am Verband; darf dauerhaft wirken |
| `raise_broken` | am Gefallenen, r 1,3 | gestört: Tuch reißt weg |
| `raise_up` | am Gefallenen, r 1,6 | er steht wieder, Clip `revive` |
| `bandage_beam` | Helfer → Verletzter | Verbandsrolle fliegt |
| `stakes_hit` / `stakes_break` | Trefferstelle, `dir` = Verlauf der Reihe | Splitter / die Reihe bricht zusammen |

`Actor.fallen` (neu, wird übertragen): Der Gefallene kann noch aufgerichtet werden. Sein Körper bleibt liegen (`deadT` hält bei 0,9 s an) und vergeht erst, wenn kein Helfer mehr da ist.

## Hauptleute A
Quelle: `data/bosses/cap_*.ts` und `sim/ai/bosses/cap_*.ts` von Rurik, Gerlind, Baldur, Tjark, Imke, Veit; Gemeinsames in `sim/ai/bosses/captain.ts`. Tag `mark` heißt immer: keine Gefahr, kein Rot.

**Neue Figuren (Akteure, `family: 'dummy'`, stehen fest, `ownerId` = Hauptmann)**
| defId | Größe | Bedeutung |
|---|---|---|
| `war_banner` | Radius 0,5 m, Stange etwa 4 m hoch | Gerlinds Fahne im Boden, Kettenglied an der Spitze. Zustände: steht, getroffen (schwankt), `death` = kippt um. Solange es sie gibt, hält Gerlind die Fahne **nicht** in der Hand, sondern den Säbel (kurz auch, während sie nach dem Umschlagen taumelt) |
| `tonic_flask` | Radius 0,45 m, etwa 1,2 m hoch | Veits bauchige Glasflasche auf einem Dreifuß, leuchtender Inhalt. `death` = zerspringt |

**Fähigkeiten (Clip in Klammern)**
| Hauptmann | Kennungen |
|---|---|
| `cap_houndmaster` | `rk_leash` Leine knallen (attack2), `rk_three` Drei Leinen (sweep, 3 Schläge in 0,5 s), `rk_whistle` Der Meute pfeifen (shout), `rk_fetch` Fass! (shout, zeigt auf einen Helden), `rk_snare` Leine werfen (throw), `rk_run` Mit der Meute rennen (dash, nur Versteck) |
| `cap_banner` | mit Fahne: `gl_pole` Mit der Spitze stoßen (thrust), `gl_wave` Fahne schwenken (spin), `gl_plant` Fahne einrammen (slam, nur Lager), `gl_vault` Stabsprung (leap, `a.y` bis 3 m, nur Versteck) · mit Säbel: `gl_sabre` Säbelhiebe (attack3, 2 Hiebe) · immer: `gl_pennant` Wimpel werfen (throw) |
| `cap_shield` | `bd_bash` Schildstoß (thrust), `bd_gate` Tor zuschlagen (slam; im Ausklang steckt der Schild 1,7 s im Boden), `bd_ram` Das Tor einrennen (dash, nur Lager), `bd_shove` Kurzer Anlauf (dash, nur Versteck, zweimal), `bd_swing` Schild herumreißen (spin), `bd_planks` Bretter werfen (throw) |
| `cap_drummer` | `tj_mallet` Schlägelhieb (attack1, 2 Schläge), `tj_belly` Bauchstoß (dash), `tj_roll` Trommelwirbel (castGround), `tj_throw` Schlägel werfen (throw), `tj_march` Im Gleichschritt (shout, nur Versteck) |
| `cap_ferryman` | `im_pole` Stakstange stoßen (thrust), `im_sweep` Vom Floß fegen (sweep), `im_anchor` Anker auswerfen (throw), `im_haul` Anker einholen (attack2), `im_glide` Leinen los (dash, rutscht 14 m), `im_tide` Bugwelle (slam, nur Versteck) |
| `cap_surgeon` | `vt_scalpel` Saubere Schnitte (attack3, 2 Schnitte), `vt_saw` Knochensäge (heavy), `vt_syringe` Spritzen werfen (throw), `vt_ether` Schlafmittel (castUp), `vt_flasks` Medizin aufstellen (summon), `vt_step` Abstand, bitte (dodge, Satz rückwärts) |

**Zonen (`look`)**
| look | Form | Bedeutung |
|---|---|---|
| `fetch_mark` | Kreis 1,2 m, folgt einem Helden 5–6 s, `mark` | Auf ihn hetzt Rurik die Hunde: Pfotenabdrücke, die um ihn kreisen |
| `banner_circle` | Kreis 5 m (Lager) oder 6,5 m (Versteck) um die Fahne, bis 21 s, `mark` | Hier sind Feinde stärker (`empower`, `haste`; Gerlind `fortify`): schwarze Sonne aus Stoffbahnen am Boden, Rand flattert |
| `banner_ring` | Ring, innen −1,4 m, außen +1 m um den Rand des Fahnenkreises, `arm` 1,2 s | Angriff im Versteck, alle 5 s: Stoffbahn peitscht am Rand entlang |
| `pennant_drop` | Kreis 1,9 m, `arm` 1–1,4 s | Angriff: Wimpel mit Eisenspitze schlägt ein |
| `vault_landing` | Kreis 2,8 m, `arm` 0,85 s | Angriff: Landeplatz des Stabsprungs |
| `cobble_burst` | Rechtecke 0,8 × 1,6 m nacheinander | Angriff: Pflastersteine brechen auf (Versteck, nach `bd_gate`) |
| `kettle_count` | Kreis 1,8 m, folgt Tjark, dauerhaft, `mark` | Taktzähler: `progress` 0,25 / 0,5 / 0,75 / 1 = Schlag 1 bis 4. Vier Kerben, die nacheinander aufspringen |
| `kettle_wave` | **Kegel mit Winkel über 180°** (2π minus Lücke; Lücke 1,25 im Lager, 1,0 im Versteck), Radius bis 12 m; Mitte der Lücke = `rot + π`; `arm` zwei Schläge (2,2 / 1,8 s; zweite Welle 2 s) | Angriff. Bis `arm` Warnfläche, die Lücke bleibt deutlich frei. Danach läuft die Front mit `(t − arm) · 9` m/s nach außen, 1,1 m dick: Getroffen wird nur, wen die Front erreicht |
| `kettle_roll` | Kreise 1,5 m, `arm` 0,95 s + 0,28 s je Schlag | Angriff: kleine Schläge fallen nacheinander, 3–4 je Held |
| `march_step` | Rechtecke 0,8 × 1,7 m nacheinander, drei Reihen | Angriff: Stiefelabdrücke stampfen auf die Helden zu |
| `wet_lane` | Rechteck 12 × 2,8 m ab Imkes Füßen (`x`/`z` = Anfang), `life` 5 s (Lager) / 7,5 s (Versteck) | Nasse Bahn: glänzend, Pfützen, trocknet zum Ende hin von den Rändern. Die erste ist sofort nass; die beiden seitlichen im Versteck sind bis `arm` (0,95 s) ein Angriff und tragen erst danach `mark` |
| `bow_wave` | Rechtecke 0,8 × 2 m nacheinander, drei Reihen | Angriff: Bugwelle bricht aus dem Boden |
| `ether_cloud` | Kreis 2,4 m, `arm` 1,1 s, dann 4 s | Angriff: schwere, träge Wolke am Boden, schadet alle 0,5 s und macht langsam |
| `flask_glow` | Kreis 1,3 m, folgt der Flasche, 16 s, `mark` | Restlicher Inhalt = `1 − t / life`: Pegel oder Ring, der kürzer wird |

**Geschosse (`look`, Einschlag `impact_<look>`)**
| look | Form |
|---|---|
| `leash_bolas` | Hundeleine mit zwei Gewichten, dreht sich, 15 m/s; hält fest |
| `gate_plank` | Brett mit Nägeln, überschlägt sich, 12 m/s, Fächer aus 3 / 5 |
| `kettle_mallet` | großer Schlägel, überschlägt sich, 14 m/s, fliegt durch Helden hindurch |
| `syringe` | Glasspritze, Nadel voraus, 12 m/s, Fächer aus 3 / 5 |

**fx**
| fx | Lage | Bedeutung |
|---|---|---|
| `leash_crack` | Rurik, `dir`, r 8 | Leine schnalzt gerade nach vorn |
| `leash_fan` | Rurik, `dir`, r 5, dreimal | drei Leinen fächern durch einen Kegel (2,6 rad) |
| `hound_whistle` | Rurik, r 6 | Pfiff: feine Bögen, danach erscheinen die Hunde |
| `hound_mourn` | Rurik → toter Hund (`x2`, `z2`) | **Gewohnheit:** Er sieht hin, 4 s verwundbar |
| `banner_plant` | Fahne, r 2,4 | Stange schlägt ein, Erde springt |
| `banner_sweep` | Gerlind, r 5 | Stoffbahn einmal rundherum |
| `banner_back` | Fahne → Gerlind | sie holt die Fahne heil zurück |
| `banner_fall` | Fahne, r 3 | **Gewohnheit:** Fahne kippt, Tuch fällt; Gerlind 5 s verwundbar |
| `pennant_throw` | Gerlind → Ziel | Wimpel fliegt im Bogen |
| `gate_clang` | vor dem Schild, `dir` | Treffer prallt ab, höchstens alle 0,18 s: kurzer Funke, klar „kein Schaden“ |
| `gate_slam` | Baldur, `dir`, r 5 | Torflügel schlägt auf (Fläche 5 × 3,4 m) |
| `gate_swing` | Baldur, r 3,7 | Schild fegt rundherum |
| `gate_stuck` | vor dem Schild, `dir`, r 2 | **Gewohnheit:** Schild steckt in der Wand, 5 s verwundbar. Kommt mit dem bekannten `wall_crash` |
| `kettle_beat` | Tjark, `r` = Schlag 1–4 | Trommelschlag, trägt den Takt für Ton und Bild (Abstand 1,1 / 0,9 s) |
| `kettle_boom` | Mitte der Welle, `dir` = Lücke, r = Reichweite | die Welle läuft los |
| `kettle_hit` | Tjark, `r` = 1–3 | Treffer genau im Takt; bei 3 folgt `kettle_broken` |
| `kettle_broken` | Tjark, r 2 | **Gewohnheit:** aus dem Takt, Welle verstummt, 5 s verwundbar |
| `anchor_throw` | Imke → Ende der Bahn | Anker fliegt am Seil und schleift |
| `anchor_haul` | Imke, `dir`, r 12 | Anker kommt am Seil zurück, zieht mit |
| `ferry_fall` | Imke, `dir`, r 2 | **Gewohnheit:** Sie rutscht aus und fällt, 4,2 s verwundbar |
| `ether_throw` | Veit → Ziel | Fläschchen fliegt im Bogen |
| `flask_set` | Veit → Flasche, dreimal | Flasche landet auf ihrem Platz |
| `flask_heal` | Flasche → Geheilter, jede Sekunde | Tropfenband fließt zu ihm |
| `flask_break` | Flasche, r 1,6, → Veit | **Gewohnheit:** Glas zerspringt, Splitterband zu Veit; bei der dritten 5 s verwundbar |
| `flask_gulp` | Flasche → Veit | Versteck: Er trinkt den Rest aus (Heilung) |
| `flask_empty` | Flasche, r 1,2 | leer, wird weggenommen |

Bekannte Namen, die hier wiederkehren: `wall_crash`, `portal_pull` (zurück auf den Platz), `summon_fade` (Dinge vergehen mit ihrem Hauptmann).

## Hauptleute B
Quelle: `data/bosses/cap_powder|cap_chainer|cap_watcher|cap_twins|cap_quarter.ts`. Zonen mit Tag `mark` sind Dinge oder Anzeigen, keine Angriffe: kein Rot. `progress` wird übertragen.

**Fähigkeiten**
| Hauptmann | Fähigkeit (`anim`) |
|---|---|
| Alma `cap_powder` | `ap_poke` Zündstab stoßen (thrust) · `ap_barrel` Fass hinstellen (throw) · `ap_crackers` Knallfrösche (throw) · `ap_fuse` Lange Lunte (castGround) · `ap_hop` Kleine Ladung (leap, springt rückwärts) · `ap_roll` Fass anrollen (heavy, nur Phase 2) |
| Bodo `cap_chainer` | `kn_swing` Ketten schwingen (sweep) · `kn_lash` Beide Ketten (slam) · `kn_shackle` Zusammenketten (throw) · `kn_haul` Einholen (thrust) · `kn_charge` Losrennen (dash) · `kn_stomp` Aufstampfen (slam) |
| Selma `cap_watcher` | `tw_aim` Anlegen und zielen (bow, 2,2 s) · `tw_snap` Zweiter Bolzen (bow, 1,2 s, nur Phase 2) · `tw_volley` Bolzenfächer (bow) · `tw_butt` Kolbenstoß (heavy) · `tw_shift` Stellung wechseln (leap) · `tw_baskets` Schanzkörbe aufstellen (summon). Nachladen: Aktion `stagger`, 5 s, Clip `interact` |
| Hanno `cap_twins` | `ha_lunge` Ausfall (thrust) · `ha_bow` Tiefe Verbeugung (sweep) · `ha_shards` Scherbenwurf (throw) · `ha_split` Drei Hannos (summon) · `ha_feint` Dreifacher Stich (thrust, auch die Bilder) · `ha_swap` Hinter dir (cast, nur Phase 2) |
| Ottmar `cap_quarter` | `ot_keys` Schlüsselbund schwingen (sweep) · `ot_ladle` Schöpfkelle (heavy) · `ot_belly` Bauchplatscher (leap) · `ot_stores` Vorräte werfen (throw) · `ot_tumble` Rollender Pelz (dash) · `ot_dress` Neue Pelze anziehen (interact, 1,8 s). Ohne Pelz friert er: Clip `stagger`, 3,4 s |

**Akteur:** `twin_image` (`kind: 'summon'`, `team: 'foes'`, `ownerId` = Hanno) braucht genau Hannos Modell in derselben Farbe, Größe und Deckkraft, aber **ohne Schatten**. Lebensanzeige, Name und Halbmesser sind gleich.

**Zonen (`look`)**
| look | Form | Bedeutung |
|---|---|---|
| `powder_barrel` | Kreis 0,6 m, `mark`; `arm` 0,6 s (Landung), `life` 4,4 s (Phase 2: 3,4 s) | Fass mit brennender Lunte: Rest der Lunte = 1 − (t − arm) / life. `x`/`z` wandern, wenn es rollt, `rot` = Rollrichtung |
| `barrel_ring` | Kreis 3 m, wandert mit dem Fass | Angriff: Reichweite der Explosion, füllt sich bis zum Knall |
| `cracker` | Kreis 1,3 m, sechs im Zickzack | Angriff: ein Knallfrosch springt von Fleck zu Fleck |
| `fuse_line` | Rechteck Länge × 0,4 m, `mark` | Lunte am Boden; der Funke läuft in `arm` vom Anfang (`x`, `z`) zum Ende |
| `fuse_charge` | Kreis 2,4 m | Angriff: Ladung am Ende der Lunte |
| `shackle_chain` | Rechteck Länge × 0,3 m, `mark`; `x`/`z` = erster Held, `rot`/`l` jeden Tick neu | Kette zwischen zwei Helden (oder zum Pflock). `progress` = Spannung: locker hängend bis 0,7, straff darüber, 1 = sie schneidet ein |
| `chain_peg` | Kreis 0,4 m, `mark` | Pflock im Boden, nur wenn sonst niemand da ist |
| `chain_lash` | zwei Rechtecke 8,5 × 1,9 m nebeneinander | Angriff: Ketten schlagen links und rechts auf, die Gasse dazwischen ist frei |
| `rust_ring` | Ring 4,6–6,4 m | Angriff: Rost und Staub springen hoch |
| `gabion` | Kreis 0,9 m, `mark`, `team: 'heroes'`, unbegrenzt | Schanzkorb: Weidenkorb voller Steine, brusthoch. `progress` 1 = heil, 0,5 = angeschlagen. Kein Hindernis beim Laufen |
| `sniper_line` | Rechteck Länge × 0,7 m, Lage jeden Tick neu | Angriff: Ziellinie, endet am ersten Korb oder an der Wand; füllt sich in `arm` |
| `bolt_rack` | Kreis an Selma, `mark`, folgt ihr | Köcher: `progress` = Fehlschüsse von drei |
| `reload_crank` | Kreis an Selma, `mark`, 5 s | sie kurbelt; Rest = `life` |
| `caltrops` | Kreis 2 m, `arm` 0,5 s, 6 s | Angriff: Krähenfüße, bremsen und stechen |
| `true_shadow` | Kreis 1,15 m, `mark`, folgt dem echten Hanno | **sein Schatten**, der einzige Unterschied: weicher dunkler Fleck, deutlicher als gewöhnliche Schatten, kein Leuchten |
| `shard_wave` | drei Ringe nacheinander (0,2 / 2,6 / 5 m, je 1,7 breit) | Angriff: Scherben fliegen vom falschen Bild nach außen |
| `cane_back` | Kegel 4,4 m nach hinten | Angriff: zweiter Hieb der Verbeugung |
| `mirror_ambush` | Kreis 3 m | Angriff: Hieb nach dem Platztausch |
| `fur_light` / `fur_heavy` / `fur_ability` | Kreis an Ottmar, `mark`, folgt ihm | oberster Pelz: weiß und glatt (hält leichte Angriffe ab) / dick und zottig (schwere) / mit eingenähten Zeichen (Fähigkeiten). `progress` = was er noch aushält; Tag `layers:N` = Pelze insgesamt |
| `fur_bare` | wie oben | kein Pelz mehr, er zittert; `progress` läuft ab, bis er neue sucht |
| `belly_landing` | Kreis 3 m | Angriff: Schatten des Fallenden |
| `snow_ring` | Ring 4,4–6,2 m | Angriff: Schneewelle nach dem Aufprall (Phase 2) |
| `stores_drop` | Kreis 1,9 m | Angriff: Kiste, Käserad oder Wurst fällt herunter |

**Geschosse (`look`)**: `watch_bolt` schlanker Bolzen, 13 m/s, `impact_watch_bolt` · `mirror_shard` Spiegelscherbe, fliegt hinaus und kehrt zurück, `impact_mirror_shard`.

**fx**
| fx | Lage | Bedeutung |
|---|---|---|
| `barrel_toss` | Alma → Fass (`x2`, `z2`) | Fass fliegt im Bogen |
| `barrel_knock` | am Fass, `dir` | Treffer stößt es weg |
| `powder_blast` | r 3 oder 2,1 | Explosion mit Pulverrauch |
| `powder_backfire` | an Alma | ihr eigenes Fass wirft sie um, Brille voll Ruß |
| `powder_hop` | r 2,8 | kleine Ladung unter ihren Füßen |
| `shackle_throw` | Bodo → Held oder Pflock | Schelle fliegt und schnappt zu |
| `chain_strain` | Mitte der Kette, r = halbe Länge, `dir` | sie ruckt und schneidet ein |
| `chain_trip` | an Bodo, r 2,4, `dir` = Kette | er stolpert und schlägt lang hin |
| `shackle_break` | Mitte der Kette | Schellen springen auf, Kette fällt |
| `bodo_haul` | Bahn 10 m, `dir` | Kette schnellt vor und zieht heran |
| `chain_stomp` | r 3,2 | Stampfen, Ketten springen hoch |
| `gabion_drop` / `gabion_hit` / `gabion_break` | am Korb | setzt auf / Bolzen steckt, Steine rieseln / Korb zerfällt |
| `scope_glint` | an Selma, `dir` | Fernrohr blitzt: Sie hat jemanden im Blick |
| `tower_shot` | Selma → Ende der Bahn (`x2`, `z2`) | der schwere Schuss, augenblicklich |
| `reload_start` | an Selma | Armbrust leer, Kurbel klappt aus |
| `mirror_split` | alter → neuer Platz, für alle drei gleich | er löst sich in Glas auf und steht woanders |
| `mirror_shatter` | am falschen Bild | zerspringt, danach `shard_wave` |
| `mirror_crack` / `mirror_fade` | am Bild | bricht harmlos, weil der echte gefunden ist / verblasst |
| `twin_found` | am echten | Maske verrutscht, er liegt offen |
| `mirror_step` | alter → neuer Platz | Sprung hinter einen Helden |
| `fur_on` / `fur_off` | an Ottmar | drei Pelze übergeworfen / einer fliegt nach hinten weg (`dir`) |
| `fur_puff` | an Ottmar | Treffer verpufft im Fell: Haare und Staub, kein Funke |
| `quarter_shiver` | an Ottmar | ohne Pelz: Atemwolke, Zittern |
| `ladle_slam` / `belly_flop` | r 2,2 / r 3 | Kelle schlägt auf / Bauch schlägt auf, Schnee stiebt |
| `stores_toss` | Ottmar → Ziel | Vorrat fliegt im Bogen |
