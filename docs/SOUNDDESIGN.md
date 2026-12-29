# Sounddesign

Stand 22.12.2026. Verbindliche Leitlinie für Klang und Musik von ROGUE DUO – ECLIPSE. Sie führt drei Klangregien zusammen (Kampf und Mischung, Welt und Raum, adaptive Musik) und entscheidet deren Widersprüche (Abschnitt 12).

**Beleglage.** Niemand hat bisher etwas angehört. [M] = gemessen, [C] = im Code gelesen, [H] = Auskunft eines Hörmodells, alles Übrige ist Entwurf. Alle Pegel, Zeiten und Schwellen sind **Startwerte** und werden am iPhone eingestellt. „Handy“ heißt: Hochpass 350 Hz, eine grobe Näherung, keine Gerätemessung.

**Klanglisten** (maschinenlesbar, Quelle des Verzeichnisses `src/audio/manifest.ts`): `tools/audio/listen/*.json`. Umsetzung und Schnittstellen: `docs/ARCHITECTURE.md`, Abschnitt Audio. Stand: Abschnitt 14.

---

## 1. Klangidentität

**Die Welt klingt, wie sie gezeichnet ist.** Kontur ist ein trockener, naher Anschlag aus echtem Material. Schraffur ist feines Rauschen, das in Schüben kommt. Das Papierweiß ist Stille: Mindestens 30 % der Zeit erklingt kein Einzelgeräusch.

**Mit geschlossenen Augen soll man drei Fragen beantworten können:** Was droht mir? Habe ich getroffen, und wie hart? Kann ich jetzt zuschlagen?

| Bildfarbe | Klang | gehört nur |
|---|---|---|
| Koronagold | warme Bronze, Glocke | eigener Held, Lohn, Kostbares |
| Seelentürkis | Glas mit Atem | Partner, Koop, Seelen, Hilfe |
| Gefahrenrot | raues, enges Schaben, 700–1.800 Hz | rote Angriffe, **sonst nirgends** |
| Glut | Knistern, Zischen | Feuer, gefährlicher Boden |
| Violett | rückwärts gezogene Luft, trockenes Glas | Finsternis, Risse |

**Verboten:** Synthesizer, elektronischer Puls, Filmtrailer-Schläge, Dauerbrummen, verständliche Worte in Effekten, Musik in Effekten.

**Frequenzplan** (Handy zuerst):

| Bereich | gehört |
|---|---|
| 120–350 Hz | Körper für Kopfhörer, trägt nie allein |
| 350–900 Hz | eigene Wucht, Bosskörper |
| 700–2.200 Hz | Gefahr, Sprache |
| 2.200–4.500 Hz | Anriss, Material, Lohn |
| 4.500–9.000 Hz | Element, Splitter, Luft |

**Handschrift der Klassen**

| Klasse | Stoff | Bewegung | verboten |
|---|---|---|---|
| Wächter | Eisen, Leder, Bronze | ein Schlag, dann Ruhe | Zischen, Flirren |
| Schattenläuferin | Seide, Papier, dünner Stahl | Doppelschlag, reißt hart ab | Tiefe, Hall |
| Arkanist | Glas, Messing, Feder | steigt an, rastet ein | Laser, Synthesizer |
| Seelenruferin | Atem, gestrichenes Glas, Knochen | schwebt herein, bleibt stehen | Worte |

---

## 2. Schichtmodell

### 2.1 Treffer
Auslöser ist `hit`. Das Gewicht steht in `hit.stop`: 0,02 leicht · 0,05 kritisch · 0,075 schwer · 0,10 schwer und kritisch · 0,09 tödlich.

| Schicht | Klang | Versatz | leicht | schwer | tödlich |
|---|---|---|---|---|---|
| Anriss („meine Waffe“) | `tx_blade/blunt/magic/soul` | 0 ms | −2 | −5 | −5 |
| Körper („so hart“) | `bd_light/heavy/kill` | 0 ms | −4 | +2,5 | +4,5 |
| Tieflage 60–150 Hz, **nur Ausgabe „Kopfhörer“** | `bd_low` | 0 ms | – | −4 | −2 |
| kritisch, zusätzlich | `bd_crit` | 0 ms | −2 | 0 | – |
| Material („in was“) | `mt_*` | 8–12 ms | −6,5 | +1,5 | +1 |
| Element („womit“) | `imp_*` | 15 ms | −5 | −4 | −4 |
| Handschrift der Klasse im schweren Hieb | `cs_*` | 0 ms | – | −6 | −6 |
| Nachklang | Hallweg; eigene Tötung `tl_kill` | 50 ms | – | Hall +6 dB | −3 |
| **Summe** | | | **0** | **+4** | **+5** |
| **Dauer** bis −20 dB | | | 90–130 ms | 220–320 ms | 350–500 ms |

- Gemessen am Ausgang (Offline-Mischung, 22.12.2026): leicht −19,1, schwer −14,8 (+4,3), schwer kritisch −14,2 (+4,9), tödlich −13,7 (+5,4) LUFS in 100 ms. Dauer schwer 180–240 ms, tödlich 295–725 ms: Beim schweren Treffer auf Knochen, Fell und Stoff fehlen bis zu 40 ms zum Ziel.
- Material liegt im Bild weit (Versatz ×2,2, höchstens ±0,8), Anriss und Körper mittig. Seelenrufer schlagen mit `tx_soul` an, nicht mit `tx_magic`.
- Mehrere Ziele in einem Hieb: ein Anriss, ein Körper (+1,5 dB je Verdopplung, höchstens +4), höchstens zwei Materialien.
- `blocked`: Anriss + `hit_metal`, kein Körper. `shielded`: Anriss + `mt_ward`.
- Dauerschaden am Gegner bleibt stumm; am eigenen Helden Element bei −14 dB, höchstens einmal je Sekunde.
- `tl_kill` höchstens alle 0,25 s. Danach folgt nach 60 ms das vorhandene `en_*_death`.
- Luftschlag: −8 dB, wenn ein Treffer folgt, −3 dB beim Danebenschlagen.

**Material nach `defId`:** `lost`, `ruin_archer` Knochen · `drowned` nass · `cursed_knight`, `fallen_guardian` Platte · `mist_witch`, `tide_priest`, `ash_shaman`, `eclipse_acolyte` Stoff · `colossus` Fels · `thorn_beast`, `hollow_stag` Fell · `ember_fiend`, `ash_tyrant` Schlacke · `shadow_hunter`, `soul_eater`, `shadeling`, `eclipse_heart` Seide · `drowned_oracle` Glas · Übungspuppe Stroh.

### 2.2 Gegnerischer Angriff
| Schicht | Zeitpunkt | Klang |
|---|---|---|
| Was droht | Beginn des Ausholens | Zeichen `dg_*`; am Handylautsprecher +2 dB (`WARN_SMALL`), weil dort ihr tiefer Anteil fehlt |
| Wer | gleichzeitig, −9 dB unter dem Zeichen | Wesen `fw_*`, beim Boss seine Ansage (`hs_gore_w`, `fg_draw`, `at_lift` …) |
| Wann | endet auf dem Wirken: Rot 0,28 s, Klinge 0,20 s vorher | `dg_red_go`, `dg_blade_go` |
| Schlag | Wirken | `en_*_attack` (**zieht vom Ausholen hierher um**), `fa_drowned`, `fa_ember`, Bossschlag |
| Wo er nun ist | nach einem Sprung ohne Weg | `foe_blink` am neuen Ort |
| Heilung | beim Geheilten, höchstens alle 0,4 s | `foe_heal` |
| Elite | einmal unter 16 m; beim Fall 40 ms nach dem Todeslaut | `elite_mark`; `elite_death` |
| Hinterhalt | mit der Meldung, mittig | `ambush_hit` |

### 2.3 Fähigkeit und Ultimate
Ansage der Klasse (`cs_*`, auf das Ausholen geschnitten, „kurz“ 60–120 ms, „voll“ 180–280 ms) → eigenes Zeichen → Dauer (Zone) → Einschlag als Treffer → Ausklang. Abbruch blendet die Ansage in 40 ms aus. Vom Partner hört man nur das Zeichen.

Ultimate: Ansage senkt alles, **60–100 ms fast Stille**, dann Entladung. Größe entsteht aus dieser Lücke, nicht aus dem Pegel.

| Klasse | Fähigkeit → Klang |
|---|---|
| Wächter | shield_bash `ab_shield_bash` · earthsplitter `gu_rift` · unyielding `gu_unyielding`, `sh_gain` · challenge `gu_challenge` · iron_charge `gu_charge`, `zl_fire` · warding_banner `gu_banner`, `zl_ward` · oath_link `gu_oath` · judgement_leap `gu_leap`, `gu_land` · **bulwark** `cs_guardian_ult`, `gu_dome` + `ab_bulwark`, `zl_ward` · **wrath_of_oath** `ab_wrath_of_oath`, `gu_wrath_wave` · schwere Angriffe `swing_big`, `gu_eid` |
| Schattenläuferin | shadowstrike `sh_step`, `sh_stab` · deathblades `sh_flurry` je Hieb, `sh_flurry_end` · miststep `ab_miststep` · markprey `sh_mark`, `sh_claimed` · venom_fan `sh_fan`, `imp_poison` · shadow_snare `sh_snare_set`, `sh_snare_snap` · blade_storm `ab_blade_storm`, `sh_flurry` alle 0,16 s · execution `sh_exec`, `sh_exec_reset` · **dance_of_darkness** `cs_shade_ult`, `ab_dance_of_darkness`, 8 × `sh_flurry`, `sh_flurry_end` · **night_of_knives** `sh_clone`, `ab_night_of_knives`, `sum_out` · schwer: Dolche doppelt `sh_stab`, Kurzschwert `sh_stab` tiefer, Schattenklingen `sh_flurry_end` |
| Arkanist | arcane_missiles `ar_missile` · frost_nova `ab_frost_nova`, `ar_frost_echo` · void_rift `ar_rift_open`, `ar_rift_pull` −10 dB nur am eigenen Helden, `ar_rift_shut` · flame_circle `ar_ring`, `zl_fire` · chain_lightning `ab_chain_lightning`, `ar_chain` je Sprung 70 ms · phase_step `ar_blink` · sky_tear `ar_sky`, `lightning_strike` · starfall `ar_star_fall` 1,1 s, `ar_star_hit` · **eclipse_nova** `ar_nova_in` 1,4 s, `ar_nova_out` · **absolute_zero** `cs_arcanist_ult`, `ab_absolute_zero`, `zl_frost`, `ar_zero_out` · schwer: `ar_prism` in drei Ratenlagen |
| Seelenruferin | soul_spark `so_spark` · spirit_guardian `so_guard`, `so_drum`, `sum_out` · soul_bind `so_bind` · life_return `so_life`, `heal`, `revive` · lament `ab_lament` + `so_lament` · soul_well `so_well`, `zl_ward`, `so_well_tick` jeder zweite Puls · grave_grasp `so_grasp`, `so_grasp_tick` · soul_exchange `so_exchange` · **army_of_lost** `cs_soulcaller_ult`, `ab_army_of_lost`, 6 × `so_army_rise` · **requiem** `ab_requiem` + `so_requiem_hit` · schwer: `so_drum` in drei Ratenlagen |

Synergie: `sy_core` plus beide Elemente, zu zweit (`withId ≠ byId`) zusätzlich `sy_coop`, höchstens alle 0,5 s.

### 2.4 Lohn und eigene Lage
| Moment | Ablauf |
|---|---|
| **Perfektes Ausweichen** (`fx perfect_dodge` + `miss reason dodge`) | `pd_in`; Welt, Musik, Fremdes in 30 ms auf −9 dB und Tiefpass 1,2 kHz; nach 60 ms `pd_chime`; nach 280 ms kehrt alles in 200 ms zurück |
| **Parade** | `pr_hit`, 30 ms später `pr_gold`; anderes −7 dB für 220 ms. Gegen Schweres oder Boss dazu `pr_heavy`, −10 dB für 350 ms |
| Block | `guard_hit`, Rate sinkt mit der Ausdauer um bis zu 8 %: Man hört, dass die Deckung bald bricht |
| Deckung bricht | `guard_break` |
| Schaden | `hurt_body` / `hurt_heavy` (schwer oder über 18 % Leben), immer mittig; Schild fängt ab: `sh_absorb` |
| Wenig Leben (unter 30 %, bis über 42 %) | `low_hp` auf Vierteln der Musik; Schlagwerk und Blech −6 dB |
| Am Boden | `down_self`, `down_loop`; Welt, Musik und Fremdes −9 dB, Tiefpass 1,2 kHz. **Gefahr bleibt offen** |
| Partner am Boden | `down_ally` aus seiner Richtung, alle 4 s leiser |
| Bereit / nicht möglich | `ult_ready` einmal; `cd_ready` erst ab 6 s Abklingzeit; `no_stamina`, `no_ready` höchstens alle 0,5 s |

### 2.5 Zustände, Geschosse, Zonen
- **Zustände:** am eigenen Helden Einfrieren, Betäuben, Fesseln, Schweigen, Fluch, Stärkung. An Gegnern nur `freeze`, `stun`, `root` in 10 m, −8 dB, höchstens zwei je 0,3 s. `slow`, `weaken`, `taunt`, `haste`, `regen` bleiben absichtlich stumm.
- **Geschosse:** schnelle (`speed` ab 9) nur `by_*` beim größten Annähern unter 1,6 m, höchstens 3 je Sekunde; langsame `pj_loop_magic`, höchstens drei.
- **Zonen:** `look` → `zl_*` (Fluten `do_wave_loop`), höchstens vier im Kampf. Vorrang: Ich stehe darin > näher > größer. Gegnerischer Boden +3 dB. Ende in 0,3 s ausblenden.

---

## 3. Gefahrensprache

| Zeichen | heißt | Antwort | Rhythmus | Verlauf |
|---|---|---|---|---|
| `dg_red` | nicht blockbar | ausweichen | zwei raue Stöße | fällt |
| `dg_blade` | parierbar | parieren, blocken | ein Zug | steigt |
| `dg_ground` | Boden | weggehen | drei Risse, schneller | – |
| `dg_shot` | Geschoss | seitlich, parieren | ein Knarren | steigt, reißt ab |
| `dg_magic` | Zauber von fern | seitlich | Beben | steigt |
| `dg_charge` | Ansturm | spät zur Seite | Galopp | kommt näher |
| `dg_fuse` | Explosion | weit weg | Ticken, schneller | – |
| `dg_pull` | Sog | gegen den Zug | glatt | fällt |
| `dg_beam` | Strahl | hinter den Gegner | stehend | steigt langsam |
| `dg_call` | Ritual | unterbrechen | unruhiges Rasseln | – |

**Sperre für Rohaufnahmen:** Was in einem `dg_*` steckt, darf in keinem anderen Klang vorkommen; `pr_gold_*` gehört allein der Parade, der Legendär-Schlag allein `drop_legendary`. Ausnahme: zwei neutrale Steinbrüche aus `dg_ground`.

**Zwölf Dateinamen, zehn Bedeutungen:** `dg_red_go` und `dg_blade_go` sagen nur, wann.

### Zuordnung (Tabelle `GEFAHR` im Code)
| Zeichen | Gegner | Bosse |
|---|---|---|
| dg_red | ck_judgement, co_slam | at_hammer, at_hammer_chain, at_leap, fg_overhead, fg_rings |
| dg_blade | lost_claw, lost_lunge, ra_kick, ck_cleave, ck_bash, co_sweep, dr_slam, dr_grab, sh_*, sl_*, tb_bite, ef_slash, se_bite | hs_gore, hs_toss, hs_kick, fg_cleave, fg_backswing, at_sweep, do_lash, eh_lash |
| dg_ground | co_quake, tp_wave, mw_mist, as_pool, ea_rifts, dr_spew | hs_hoof, hs_roots, fg_wave, fg_pools, do_geysers, do_tide, do_crosstide, at_fissures, at_ashrain, at_hunt, at_flood, eh_thorns, eh_rifts, eh_fold, eh_nova |
| dg_shot | ra_shot, ra_volley, tb_spikes, co_boulder | at_sparks |
| dg_magic | mw_bolt, mw_hex, tp_bolt, ea_orb, as_embers | do_tears, do_echo (Spiegelbild: −5 dB, ohne „wann“), fg_crescent, eh_spiral |
| dg_charge | tb_charge, ef_dash | hs_bound, hs_charge, hs_mistrun, hs_stampede, fg_shadowrush |
| dg_fuse | ef_detonate; Zonen volatile, crystal_mine | – |
| dg_pull | se_drain, se_burst | do_undertow |
| dg_beam | ea_beam | do_gaze, eh_beams |
| dg_call | mw_call, as_rally, tp_mend, tp_veil | hs_call, at_call |
| nur Wesen oder eigene Dramaturgie | ea_blink, sh_shadowstep | hs_vanish, fg_fade, fg_judgement, do_fade, do_mirrors, do_drown, at_forge, eh_dusk, eh_sealed, eh_echo_* (Zeichen des Vorbilds) |

`sh_*` meint hier Angriffe des Schattenjägers, nicht die Klangnamen der Schattenläuferin. Unbekanntes: `unblockable` → `dg_red`, sonst `dg_blade`. Grenzfälle (`dr_grab`, `co_boulder`) beim Einbau an der Trefferform prüfen.

**Wer darf warnen:** gilt mir oder ich stehe in der Zone: voll · näher als 6 m, gilt anderen: −8 dB, ohne „wann“ · Zone in 6 m: −5 dB · weiter weg: stumm, außer Boss und Rot (−8 dB). Höchstens drei Ansagen zugleich, höchstens zwei gleiche; Auswahl nach Restzeit bis zum Einschlag; jede, die zu einer laufenden dazukommt, −3 dB. Außerhalb des Bilds +2 dB.

**Abbruch** (Taumeln, Einfrieren, Betäuben, Tod): Ansage in 50 ms aus, geplantes „wann“ gelöscht. `chill` verlängert das Ausholen: Startzeit neu rechnen.

---

## 4. Bosse

**Gemeinsame Uhr.** Hier greifen Effekte, Welt, Musik und Sprache ineinander.

| Zeit | Geschehen | Klang |
|---|---|---|
| **Auftritt** 0,0 s | `room locked`, `bossIntro` | Tor schlägt zu; Musik und alle Weltschichten sofort aus |
| 0,0–0,5 s | | **Stille**, nur der Hall des Tors |
| 0,5 s | | `boss_*_roar` |
| 1,6–2,6 s | Namenstafel | `ak_boss_auftritt`: Motivkopf in der Stimme des Bosses |
| 2,6 s | Kampf frei | Musik Phase 1, dünn; `arena_*` |
| 4,2 s | Laut des Bosses zu seiner Zeile | Absenkung `utter` |
| **Phase** 0,0 s | `bossPhase`, 3,2 s unverwundbar | `boss_*_phase`; `ak_boss_phase` startet sofort. **Die laufende Musikschleife wird nicht stumm**, sie sinkt in 0,6 s auf −12 dB und Tiefpass 700 Hz und läuft weiter |
| 0,0 s bis zwei Takte | | `ak_boss_phase`: von Anfang an hörbare Rückwärtsluft, dann Motiv, Pauken im Takt des Stücks |
| zwei Takte (`eins_s` des Akzents) | | Eins des neuen Musikabschnitts, alte Schleife in 20 ms aus |
| **Schadensfenster** | `stagger` / `expose` | `stag_boss` + Fallklang; Schlagwerk einen Takt aus; Gefahr aus; eigene Treffer +2 dB |
| 0,7 s vor Ende | | `expose_in` |
| **Tod** 0,0 s | `bossDown` | `bd_kill`; alles andere in 60 ms aus |
| 0,35 s | | `boss_*_death` |
| 1,2 s | | `ak_boss_tod`, bei 2,8 s auf −12 dB |
| 2,8 s | letzter Laut | über Nachhall |
| 8–12 s | Truhe, Portal | Stille, dann Bett ohne Schlagwerk |

**Körper (`bossBody.ts`).** Ein Boss soll nie länger als eine Sekunde schweigen: Zwischen zwei Angriffen regt er sich alle 0,9 bis 1,3 s, nie im Gleichmaß, davon jedes dritte Mal mit einem eigenen Atemzug (`hs_breath`, `fg_breath`, `do_idle`, `at_breath`), dazwischen mit Klängen seiner Gattung. Das Herz hat seinen Schlag, nur alle 4 bis 5 s spannt sich seine Haut (`eh_breath`). **Holt er aus, bricht der Atem in 0,12 s ab**, damit die Ansage frei steht. Liegt er offen, müht er sich hörbar (`*_strain_loop`; Wächter: Atem und Platten im Wechsel, Herz: versiegende Leere). Schwere Treffer entlocken jedem höchstens alle 1,6 s seinen eigenen Schmerzlaut (`*_hurt`). Eigene Ansagen und Schläge je Angriff samt Rate, Pegel und fester Fassung stehen in `BOSS_HOW` (`danger.ts`), etwa ein eigener Ton je Erinnerung des Herzens.

**Was kommt, klingt vor dem Einschlag** (`RISE` in `zones.ts`): Meteor `at_meteor_fall`, Sprung des Tyrannen `at_leap_fall`, Geysir `do_gurgle`, Hammer der Erinnerung `eh_hammer_fall`, Dornenring `hs_ring_grow`. Der Klang wird rückwärts gerechnet und endet auf dem Scharfwerden der Zone; verschwindet sie vorher, bricht er ab. Gleiches höchstens ein- bis dreimal zugleich, das Nächste zuerst. Eine Flutwand rollt 0,7 s vorher los (`do_wave_go`) und rauscht, solange sie läuft (`do_wave_loop`), einmal je Wand statt je Bahn. Lange Reihen (Bodenplatten, Klingen, Dornen) sind `soft`: Sie rücken auch aus der Nähe nicht auf und verdrängen keine Ansage. Endet eine Zone, die gewirkt hat, klingt das nach (`PARTING`): Das Wasser läuft ab (`do_drain`), das Licht kehrt zurück (`boss_open`).

**Zustände des Bosses** (`bossClock.ts`), am Zustand oder an Ereignissen abgelesen, die auch den Koop-Gast erreichen: neuer Ort nach Schattenschritt oder Nebel (`hs_mist_out`, `fg_fade_in`, `do_fade_in`, `eh_fold_in`), Landung `hs_land`, Rutschen nach einem Lauf ins Leere `hs_skid`, Gleiten des Orakels `do_glide` nach Tempo, Panzer `at_ward_on`, Siegel erscheinen `seal_appear` nacheinander, gestärkt `boss_empower`, wieder verwundbar oder wieder schwach `boss_open` (nicht, wenn der Sturz es schon sagt), Treffer auf Unverwundbare `ward_deflect`.

**Stille je Kampf** (drei nachgestellte Kämpfe je Boss: allein, zu viert, vier ohne Treffer; Anteil der Zeit ohne Klang von Boss, Gefahr oder Gegnern, in %; dahinter Lücken ab 1 s). Musik, Welt und Eigenes zählen nicht mit.
| Boss | vorher | nachher |
|---|---|---|
| Hohler Hirsch | 8,8 / 2,4 / 2,7; 0 | 8,1 / 2,3 / 4,4; 0 |
| Gefallener Wächter | 9,9 / 1,9 / 4,7; 3 (bis 1,08 s) | 8,0 / 1,3 / 4,0; 0 |
| Ertrunkenes Orakel | 8,1 / 1,8 / 3,3; 0 | 2,7 / 0,8 / 2,1; 0 |
| Aschentyrann | 6,2 / 0,9 / 2,5; 1 (bis 1,02 s) | 6,2 / 1,7 / 3,1; 0 |
| Herz der Eclipse | 2,8 / 0,7 / 0,4; 0 | 2,3 / 0,8 / 0,4; 0 |

Gerechnet mit echten Klanglängen und festen Plätzen, ohne Pegel: Es sagt, ob etwas läuft, nicht, ob man es heraushört. Wo der Anteil leicht steigt, sind die eigenen Schmerzlaute und Schritte kürzer als der alte Ersatz.

Die Zeiten der Bosszeilen stammen aus dem Musikteil und sind beim Einbau gegen `bark` zu prüfen.

| Boss | Kern |
|---|---|
| **Hohler Hirsch** | **Im Nebel spielt man nach Gehör.** `hs_vanish`: Welt und Musik −8 dB, dann `hs_hooves`, breites Panorama, Rate steigt mit der Annäherung. Vorbei: `hs_wall` oder `hs_snared` |
| **Gefallener Wächter** | Jeder Hieb beginnt mit `fg_draw`. Urteil: `fg_judge_loop` 12,5 s, Rate 0,8 → 1,35. Jedes Siegel (`fg_seal_on`, `fg_seal_done`) nimmt eine Lage weg. Gelöst `fg_kneel`, verfehlt `fg_doom` |
| **Ertrunkenes Orakel** | **Nur das echte Bild weint** (`do_weep`). Ertränken: `do_drown_up`, ab 2 s Tiefpass bis 600 Hz auf Welt und Musik; in der Luftblase wird es sofort klar, `zl_ward`. Blick: `zl_beam`, Panorama folgt der Drehung |
| **Aschentyrann** | Weißglut: `at_bellows` 9 s schneller werdend, alle 1,5 s `at_blow` eine Stufe höher. Der sechste Schlag ist der tödliche. Schild fällt: Balg reißt mitten im Atem ab, `at_ward_break`. Verfehlt `at_white` |
| **Herz der Eclipse** | `eh_beat` auf dem Takt der Musik: Phase 1 einmal je Takt, Phase 2 zweimal, Phase 3 zweimal mit leisem Nachschlag; setzt im Schadensfenster **aus**, sonst nie: Er hat einen eigenen Platz (5.3). Finsternis: draußen `eh_dark_loop`, **im gemeinsamen Licht Stille** |

---

## 5. Mischplan

### 5.1 Busse
```
eigen ───────────────────────────────┐
gefahr ──────────────────────────────┤
gegner ─┐                            ├─ −6 dB ─ Verdichter ─ Begrenzer ─ Kappung ─ Ausgang
fremd ──┤ je Bus Pegel + Tiefpass    │
welt ───┤ (Absenktabelle 5.4) ───────┤
musik ──┤                            │
hall ───┘                            │
stimme, oberfläche ──────────────────┘
```
- **Zwei Verdichter vor der Summe:** `eigen` + `gefahr` Schwelle −16 dB, Verhältnis 3, Knie 8, Anstieg 15 ms, Rückkehr 120 ms (der Anschlag bleibt stehen, das Gedränge zu viert wird gehalten); alles Übrige Schwelle −18 dB, Verhältnis 2,5, **Knie 6**, Anstieg 8 ms, Rückkehr 160 ms. Bossbus fest −2 dB. Hinter dem zweiten Verdichter hebt eine Mitte-Seite-Matrix den Seitenanteil von Gegner und Partner um 4 dB, vom Hall um 2 dB; Eigenes, Gefahr, Boss, Musik und Welt bleiben unverändert (die Betten sind schon breit, mehr löscht sich am Handy aus).
- **Der Begrenzer ist Pflicht, kein Sicherheitsnetz:** Die gemessenen Szenen erreichen davor bis +4,2 dBFS. Test: jede Kampfszene offline mitschneiden, Spitze ≤ −1 dBTP; ohne Begrenzer muss derselbe Test durchfallen.
- Begrenzer: `DynamicsCompressorNode`, Schwelle −4 dB, Verhältnis 20, Knie 0, Anstieg 1 ms, Rückkehr 70 ms; danach `WaveShaper` mit weicher Kappung bei −1 dBFS. Der Kompressorknoten hebt den Pegel selbst an; ausgleichen und offline nachmessen.
- Heute gibt es keinen Begrenzer, Spitzen erreichen rechnerisch +7 bis +9 dBFS [M].
- Tiefpass nie auf dem ganzen Kampf. `eigen`, `gefahr`, `stimme` bleiben immer offen.

### 5.2 Pegel
**0 dB = eigener leichter Treffer = −20 LUFS** (lauteste 100 ms am Ausgang, Standardregler). Alle Dateien werden auf −16 LUFS in 100 ms angeglichen, Spitze höchstens −1,5 dBTP. Bei sehr kurzen Schichten geht die Spitze vor; der wirklich erreichte Wert kommt ins Manifest. Die Lautstärke im Spiel entsteht aus diesem Wert und **`zielpegel`** der Listen, nicht von Hand.

| Klang | dB | | Klang | dB |
|---|---|---|---|---|
| eigenes Ultimate, Entladung | +7 | | Tor, Raum zu | −3 |
| Parade | +6 | | Gegner schlägt / stirbt | −4 / −3 |
| Rot „wann“, Boss schlägt, eigener schwerer Schaden, tödlicher Treffer | +5 | | Partner schwer / leicht | −7 / −11 |
| schwerer Treffer, perfektes Ausweichen | +4 | | Gegnerlaut bei Treffer | −10 |
| übrige Gefahr | +4 | | Oberfläche | −9 bis −14 |
| eigener leichter Schaden | +2 | | Zonenschleifen | −12 |
| mythische / legendäre Beute | +4 / +2 | | eigene Schritte | −19 |
| **eigener leichter Treffer** | **0** | | Quellen in 3 m / Zufall nah / fern | −13 / −15 / −22 |

| Dauerklang | Ziel am Ausgang (integriert) |
|---|---|
| Laute der Personen | −19 LUFS in den lautesten 250 ms, Bosse +2,5 dB, im Kampf +2,5 dB |
| Musik Gebiet / Kampf / Boss | −25 / −23,9 / −21,5 LUFS; Eigenes und Gefahr dafür −0,8 dB (`CLOSE_TRIM` in `mixer.ts`) |
| Weltgrund, gemessen über 350 Hz | −40 LUFS; schweigt die Musik: +6 dB |
| Kampf zu viert, gesamt | −18 ± 2 LUFS |
| Spitze, immer | ≤ −1 dBTP |

Heute liegt die Musik bei rechnerisch −36 (Gebiet) und −33 LUFS (Boss) [M+C]: Der Musikbus steigt um rund 9 dB, dafür wird gezielt gesenkt.

### 5.3 Vorrang: feste Plätze statt eines Topfs
| Gruppe | Plätze (klein) | reserviert | bei Überlauf |
|---|---|---|---|
| Gefahr | 6 (5) | 3 | fernste Ansage weicht |
| Eigen, samt eigener Schritte | 10 (8) | 6 | Element, dann Material entfällt |
| Boss | 4 (3) | 2 | leisester |
| Gegner | 5 (3) | 0 | leisester |
| Partner | 3 (2) | 0 | zusammenfassen |
| Welt, Oberfläche, fremde Schritte | 4 (3) | 1 | leisester |
| **Summe Einzelklänge** | **32 (24)** | | |
| Puls, zählt nicht mit: Hauptschlag von `eh_beat` | 2 (2) | 2 | – |
| Schleifen, getrennt gezählt | 8 (5) | Kampf 4 (3) | im Kampf Welt höchstens 3 |

Verdrängte Klänge in 25 ms ausblenden, **nie in ihren ersten 80 ms**.
**Nichts weit im Voraus bestellen:** Was erst in Sekunden klingt, belegt schon jetzt einen Platz und weicht jedem Angriff. Der Herzschlag wird darum je Schlag 0,1 s vorher bestellt.

**Dichte** (`BUDGET` in `player.ts`): höchstens 16 Anschläge und 20 Klänge je Sekunde (ruhige Klangdichte 8 und 12), darüber schweigt fremdes Normales, Beiwerk schon 3 früher, nahe Angriffe erst ab 6 Klängen darüber. **Schichten desselben Ereignisses sind ein Anschlag**, sonst verdrängte ein satter Treffer drei kleine Gegner. Ausgenommen sind Eigenes, Gefahr, Boss, jeder Tod und jeder gebrochene Schild. Was nicht erklingt, verbraucht auch keine Bündelungsregel.

**Bündeln** (30 ms Sammelfenster; eigene Treffer, Parade und Gefahr sind ausgenommen und spielen sofort):

| Quelle | Regel |
|---|---|
| Treffer eines Partners im selben Takt | ein `pt_light` oder `pt_heavy`, alle Partner höchstens 6 je Sekunde |
| `imp_*` fremder Helden | 3 je Sekunde |
| `en_*_hurt` | nach 0,8 s Ruhe des Gegners, insgesamt 4 je Sekunde |
| Heilpulse, Dauerschaden | 1 je Sekunde und Held |
| Taumeln kleiner Gegner | 1 je 0,25 s |

### 5.4 Absenktabelle
| Auslöser | Welt, Hall | Musik | fremd | Gegner | an / halten / zurück ms |
|---|---|---|---|---|---|
| Gefahr gilt mir (`eigen` −2, Boss −5) | −5 | −2 | −10 | −7 | 15 / bis Einschlag / 150 |
| Rot, „wann“ (`eigen` −3, Boss −7) | −8 | −4 | −14 | −10 | 10 / 280 / 150 |
| eigener schwerer Treffer | −3 | −1 | −5 | −3 | 5 / 100 / 120 |
| schwerer Schaden an mir (Boss −5) | −5 | −3 | −9 | −7 | 5 / 160 / 200 |
| übriger Schaden an mir (Boss −5) | −5 | – | −9 | −7 | 5 / 120 / 150 |
| Ultimate Ansage → Entladung | −8 | −4 | −12 | −10 | 80 / bis Entladung + 500 / 500 |
| Bosskanal | −4 | −2 | −6 | – | 300 / Dauer / 400 |
| Bossruf | −10 | aus | −12 | −10 | 60 / 900 / 600 |
| Musikakzent | −3 | −4 | – | – | 40 / Länge / 300 |
| Laut einer Person (`utter`; Boss −4, Eigenes und Gefahr nie) | −4 | −2 | −4 | −3 | 30 / Laut / 400 |
| Gesprochenes, etwa im Film (`speech`; `eigen` −3, Boss −6, Gefahr nie) | −8 | −6, mit Schichten −3,5 | −8 | −7 | 80 / Satz / 600 |
| legendäre / mythische Beute | −5 / −9 | −5 / −9 | – | – | 40 / 1.200 / 2.000 |
| Fenster offen / Pause | −6 / −12, Tiefpass 2,5 kHz | −3 / −9 | – | – | 200 / offen / 200 |

Je Bus gilt die **stärkste** Absenkung, keine Summe. Boden −14 dB, nur beim Streicheln der Kater geht es tiefer (`pet`: Musik −14, alles Übrige −18). Eigenes senkt Gefahr nie ab; Gefahr senkt Eigenes um höchstens 3 dB. **Vorrang der Warnzeichen** (`ALERT`, `Mixer.alert`): Setzt ein Zeichen ein, das mir gilt, öffnet sich 0,35 s lang eine schmale Lücke bei 1,2 kHz (Güte 0,6): −9 dB im Übrigen samt Musik, hinter dessen Verdichtung, −4 dB in Eigenem. Tiefen und Höhen bleiben stehen, darum pumpt es nicht. Leichte Treffer bewegen die Musik nicht.

### 5.5 Schutz vor Ermüdung
- Nie dieselbe Datei wie bei den letzten zwei Malen. Rate ±4 % bei Geräusch, **0 bei Tönen**. Pegel ±1,5 dB je Schicht.
- Ab dem achten leichten Treffer in 4 s Anriss −0,5 dB je weiterem, höchstens −4 dB; 1,5 s Pause stellt zurück.
- 2,5–5 kHz tragen im Mittel höchstens 25 % der K-bewerteten Energie.
- Nach einem geräumten Raum 1,5 s fast nichts.

### 5.6 Handy und Kopfhörer
Safari verrät nicht verlässlich, was angeschlossen ist. Darum Einstellung „Ausgabe“: Handy (Vorgabe auf Touchgeräten) oder Kopfhörer.
- **Handy:** Hochpass 120 Hz auf Kampf und Welt, Hall −3 dB, Anriss +1 dB, `bd_low` nicht laden.
- **Kopfhörer:** volle Tiefe mit `bd_low`.
- Obertöne für Tiefen entstehen **in der Fertigung** (sanfte Sättigung 80–250 Hz), nicht zur Laufzeit.
- Panorama höchstens ±0,7, nur Material bis ±0,8. Keine Spielinformation hängt allein an links und rechts; das Bild zeigt sie ebenfalls.

---

## 6. Räume

**Raumklasse je Raum**, einmal beim Kartenladen, 24 Strahlen von der freien Zelle nächst der Raummitte:
1. Basis: Mauer/Ruine ≥ 40 % `hof`, Fels ≥ 30 % `schlucht`, sonst `platz`
2. `secret` → `kammer`, `boss` → Arena der Region
3. Heiligtum: Hallenname oder harte Füllung ≥ 35 % `wasserhalle`, sonst `wasserflaeche`
4. Name passt auf `/Kapelle|Kirche|Halle|Saal|Gruft|Thron|Sakristei|Skriptorium|Bibliothek|Waschhaus|Schenke|Sternwarte|Tempel|Große Esse|Reliquiar/` → `halle`
5. Leere ≥ 50 % `leere` · Lava ≥ 50 % `lavakessel` · Fels ≥ 45 % `schlucht` · Mauer+Ruine ≥ 40 % `hof` · Wald ≥ 40 % `wald` · sonst `platz` (in den Wäldern `wald`)

| Klasse | Vorlauf ms | RT60 s bei 250 / 1.000 / 4.000 Hz | frühe Reflexionen | Anteil in 3 m |
|---|---|---|---|---|
| platz | 18 | 0,5 / 0,45 / 0,3 | 3, schwach | −22 dB |
| wald | 25 | 0,6 / 0,9 / 0,5 | 8, gestreut 25–110 ms | −20 |
| hof | 14 | 1,0 / 1,3 / 0,8 | 6, links/rechts 14–60 ms | −17 |
| schlucht | 35 | 1,3 / 1,6 / 0,9 | Echos bei 140 und 260 ms | −17 |
| halle | 22 | 1,8 / 2,2 / 1,2 | 10, dicht | −15 |
| kammer | 4 | 0,5 / 0,6 / 0,45 | 12 in 30 ms | −13 |
| wasserhalle | 20 | 1,6 / 2,4 / 1,9 | 9, hell | −14 |
| wasserflaeche | 28 | 0,8 / 1,3 / 1,1 | 2 | −18 |
| lavakessel | 10 | 0,7 / 0,6 / 0,25 | 4 | −20 |
| leere | 90 | 1,4 / 2,2 / 0,7 | keine, Anstieg 120 ms | −19 |
| Arenen (Wälder, Valtheris, Heiligtum, Aschelande, Zitadelle) | 30/20/24/16/110 | bei 1 kHz 1,3/2,0/2,4/1,1/2,4 | wie Klasse der Region | −16 |

- **Impulsantworten werden gerechnet, nicht geladen:** Rauschen mit festem Startwert in 6 Oktavbändern, je Band exp(−6,91·t/RT60), Hochpass 180 Hz, Energie 1, Länge bis −42 dB (rund 0,7 × RT60), am Ende ausgeblendet. Nur bei Bedarf, **höchstens drei zugleich im Speicher**.
- Zwei `ConvolverNode` für die Blende (1,5 s, Hysterese), im Ruhezustand einer verbunden. Kleine Qualitätsstufe: Antwort mono, auf 0,8 s gekürzt.
- **Zubringer:** Boss 1,2 · Einschläge, Tore, Truhen, Rufe 1,0 · Partner 1,0 · Schritte 0,6 · Quellen 0,5 · eigener schwerer Treffer, Tötung und Boss 0,8 (doppelt), leichter 0,15 · Schritte in der Mischprobe 0,8 · Parade 0,3 · Laute im Gespräch −22 dB, von Begleitern −14, von Bossen −11 (Vorlauf 25 ms) · **Gefahr, Oberfläche, Musik 0**. Der Hallweg hat einen eigenen Hochpass bei 200 Hz. Anhebung der Rückführung nur bei schweren Einsätzen (Zubringer ≥ 0,9): platz +13, hof +5, wald +4, wasserhalle +3, schlucht +2, halle +1 dB. Gemessen liegt die Fahne (150–600 ms) des schweren Treffers in allen sieben geprüften Räumen 3,7 bis 8,8 dB über dem Grund.
- **Entfernung:** voll bis 4 m, −4,5 dB je Verdopplung, aus bei 34 m (Boss und Ferne 60 m). Tiefpass 18 kHz bei 4 m, 9 bei 12 m, 4 bei 25 m, 2 bei 40 m. Hallanteil +6 dB je Verdopplung ab 6 m, höchstens −3 dB.
- **Verdeckung:** Strecke Ohr → Quelle über `map.solid`: Mauer, Fels, Ruine 1,0, Wald 0,35; Fallgitter 0,2, Schleier und Dornen 0,5, Feuer 0,3; Wasser, Lava, Leere 0. Je Meter −2 dB und halbe Grenzfrequenz, höchstens −9 dB / 900 Hz. **Gefahr und Eigenes werden nie verdeckt.**

---

## 7. Umgebungen

### 7.1 Schichten
| Schicht | Klänge | Regel |
|---|---|---|
| Grund | `bed_*`, 64 s stereo, gestreamt | Fläche plus **eine durchgehende Leitschicht**, die den Ort nennt (Tropfen, Blätter, Lavablasen, Stimmen am Feuer); keine einzelnen Ereignisse, die man beim zweiten Umlauf wiedererkennt |
| Wetter | `wx_*` | Böe hebt Grund +3 dB und Feuer +2 dB; Regen nur im Heiligtum; Donner mindestens alle 45 s |
| nah / mittel / fern | `sc_*` | 4–9 / 12–20 / 28–45 m, nie zweimal dieselbe Datei, Rate ±6 % |
| Quellen | `em_*` | man hört sie nur, wo man sie sieht |
| Raumzeichen | `sig_*` nach Raumname | je Raum höchstens einmal in 20–50 s |
| Finsternis | `eclipse_bed`, `eclipse_shift` | aus `mood.eclipse` |

| Region | Grundgefühl | bei Gefahr | bei Finsternis |
|---|---|---|---|
| Die Letzte Glut | einziger warmer Ort, dahinter Kälte | – | – |
| Wälder | der Wald hört zu | Unterholz und Rufe **verstummen sofort** | Blätter kratzen rückwärts |
| Valtheris | leere Stadt, in der noch Dinge hängen | Schild und Glocke schweigen | Glocke doppelt so oft, tiefer |
| Heiligtum | Wasser zählt die Zeit | Tropfen werden schneller | Klage nähert sich |
| Aschelande | heiß, spröde, unter Druck | Schlote doppelt so oft | nur Grollen und Asche |
| Zitadelle | kein Echo, keine Natur | Grund −4 dB: die Leere hält den Atem an | nahe Klänge rückwärts |

### 7.2 Gefahr, Bossnähe, Finsternis
| Lage | Bedingung | Welt |
|---|---|---|
| Ruhe | `danger` < 0,05 seit 8 s | alle Schichten |
| Verdacht | ≥ 0,10 | nahe Einzelklänge aus in 0,3 s |
| Kampf | ≥ 0,35 | mittlere und ferne aus, Grund −2, Quellen −3 dB |
| Boss | `run.bossId` lebt | nur `arena_*` und Finsternis, höchstens 3 Schleifen |
| Danach | `room cleared` | 1,5 s fast Stille, dann kehren fern, mittel, nah über 12 s zurück |

**Die Rückkehr der Tiere sagt „sicher“, ohne Anzeige.** Es gibt kein eigenes Gefahrenbett: Spannung trägt die Musik (Abschnitt 8), die Welt schweigt.

- **Bossnähe:** nach dem ersten Siegel `far_*` alle 60–100 s aus der Richtung der Arena, nach beiden alle 30–60 s. Unter 40 m dünnen die Zufallsklänge aus, unter 20 m bleibt nur der Grund.
- **Finsternis:** `eclipse_bed` nach smoothstep 0,20–0,90; Grund durch einen Tiefpass von 18 auf 3,5 kHz; Hall +25 %.

### 7.3 Quellen
Gleiche Art in Zellen von 6 m bündeln, +3 dB je Verdopplung, höchstens +6. Ufer aus `map.fill` in 4-m-Kacheln. **Höchstens 6 Schleifen zugleich (klein 4), im Kampf 3.** Auswahl viermal je Sekunde nach erwarteter Lautheit, Blende 0,6 s, laufende Quelle 2 dB Vorsprung, zufälliger Startpunkt, Rate ±4 %.
Hörweiten: Lagerfeuer 16 m, Schale 12, Fackel 9, Wasser 14, Lava und Portal 18, Leere 16, Kristall, Kette, Obelisk, Riss 10, Händler und Seele 12, liegender Fund 9.

### 7.4 Schritte
- Strecke je Fuß 1,45 m bis 5 m/s, 1,55 m darüber, Sprint 1,7 m (heute 2,1 m, passt rechnerisch nicht zu den Füßen).
- Schritte liegen 5 dB tiefer als zuerst geplant (−19, `gear_*` −23 bis −27), damit der Ort hörbar bleibt. Gras, Erde und Fliesen haben eigenes Material.
- Sohle `foot_*` + Ausrüstung `gear_*` (Pegel nach `look.armorTier`) + Nässe `wet_step` 4 s nach flachem Wasser. `step_water` und `step_ash` bleiben.
- Partner −6 dB; höchstens drei Gegner. Schattenjäger bewusst fast lautlos. Schattlinge, Akolythen, Orakel, Herz ohne Schritte.
- Das `step`-Ereignis löst die Simulation nie aus; Schritte entstehen aus der zurückgelegten Strecke.

### 7.5 Tore, Truhen, Beute
- **Tore:** vier Arten × auf/zu, Position aus `state.gates`, höchstens die zwei nächsten, 40–90 ms versetzt, danach `room_locked`. `hidden` bleibt `wall_crumble`.
- **Truhe:** `chest_creak` solange gehalten → `chest` (Stufe 1–2), `chest_t3`, `chest_t4` → 0,25 s später `chest_burst` → `drop_*` einzeln, 60–90 ms gestaffelt, **Seltenstes zuletzt**.
- **Beute:** Der große Augenblick ist der **Fund**, nicht das Aufheben. Legendär: Bronzeschlag. Mythisch: 0,35 s Stille, Schlag, Aufblühen. Ab episch liegt `loot_beam`. Aufheben behält die vorhandenen Klänge, −3 dB.
- **Koop-Gast:** Was beim Beitritt oder nach Wiederverbindung schon liegt, bleibt stumm.

### 7.6 Basis je Ausbaustufe
| Ort | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| Schmiede | `sig_forge_dead` leise | `em_forge` leise | voll, `forge_hammer` alle 20–45 s | dazu `em_lava` −10 dB |
| Archiv | lose Seiten | leiser | dazu `em_crystal` | dichter |
| Heiligtum | Tropfen | `em_soulflame` | `em_water_edge` als Becken | dazu tiefer Glockenton alle 60–90 s |
| Händlerplatz | klappernde Plane | `em_market` | dichter | dichter |
| Trainingsplatz | Seil | `em_training` | dichter | Feuerschalen |
| Portal | **stumm** | `em_portal` −6 dB | 0 dB | 0 dB mit Unterton |

### 7.7 Oberfläche
Material: Kupferplatte, Stichel, Papier, Siegelwachs, Bronze. **Bronze heißt gelungen, Holz heißt nein, Papier heißt Ort wechseln.** Anschlag unter 5 ms, trocken, mono. Zuordnung zu den Code-Stellen steht in `welt.json` (Feld `ausloeser`). `toast` bleibt stumm, `hover` bleibt mit −6 dB. Der Stufenaufstieg gehört allein `ak_aufstieg`.

---

## 8. Adaptive Musik

### 8.1 Grundlage
`SliceTrack` (`src/audio/track.ts`) plant Abschnitte auf den Abtastwert genau auf der Uhr des `AudioContext`. Mehrere Spuren mit gemeinsamer Startzeit laufen damit ohne Drift; mehrere `<audio>`-Elemente können das nicht.

| Datei je Gebiet | Inhalt |
|---|---|
| `<gebiet>_bett` | Stereo: Streicher, Holz, Flächen, Melodie |
| `<gebiet>_kampf` | links Schlagwerk, rechts Blech und Ostinato, im Spiel per `ChannelSplitter` getrennt, ohne Joint Stereo kodiert |

Bosse behalten **ein** Stück und springen zwischen Abschnitten. Beide Dateien eines Gebiets zusammen bleiben bei rund 90 s Schleife und 96 kbit/s so groß wie das heutige Stück.

**Pegel und Abnahme der Schichten.** Jede Schicht muss das jeweils Vorhandene je Takt im Band 150–8.000 Hz um im Mittel mindestens 2,5 dB anheben, höchstens zwei Takte in Folge unter 1 dB. Alles zusammen liegt jetzt bei rund −19 bis −21 LUFS (vorher −20,4), das Bett unverändert bei −23 bis −25: Die Maschine regelt nach dem Pegel je Stück in `stuecke.json`, nicht nach einem gemeinsamen Wert. Schichten starten auf einem Schlag mit 30 ms Blende **davor**.

**Schleifen** haben eine durch 4 teilbare Zahl von Schlägen; `ueber.py` prüft das. Valtheris wurde von 141 auf 140 gekürzt. Neue Fassungen: Aschelande 160, Valtheris 144, Heiligtum 136 (mit zwei halben Takten), Zitadelle 96.

### 8.2 Zustände
| Zustand | Auslöser | Verlassen | Klang |
|---|---|---|---|
| Stille | 6–10 s nach `room cleared`; beim Erkunden zyklisch | nächste Taktgrenze | nur Welt |
| Erkunden | `danger` < 0,08 | – | Bett |
| Spannung | Gegner näher als 16 und `danger` < 0,22; ungeräumter Raum mit `lock` oder `key` | 4 s nichts davon | Bett −3 dB, `ak_puls` |
| Kampf | `danger` ≥ 0,22 **oder** `hit` zwischen Helden und Gegner in 1,5 s | `danger` < 0,1 und 4 s kein Treffer, frühestens 2 Takte | Bett + Schlagwerk |
| Kampf hoch | `danger` ≥ 0,5, `room wave`, Elite näher als 14 | `danger` < 0,35, frühestens 4 Takte | dazu Blech |
| Vor dem Tor | alle `key`-Räume geräumt, Nachbarraum des Bossraums | Bossraum | nur `ak_ton` |
| Boss 1/2/3 | `actor.boss.phase` | – | 8.3 |
| Sieg / Niederlage | `runEnd` | Verlassen von `result` | Stück **bis zum Ende**, heute nach 3 s abgeschnitten |

- `danger` steigt träge; darum zählt der erste `hit` sofort. Einstieg am **nächsten Schlag** (höchstens 0,9 s), Ausstieg an der 2-Takt-Grenze.
- `danger` gilt weltweit: Kämpft nur der Partner nebenan (kein Gegner näher als 22), eine Stufe tiefer.
- `mem.alert` nicht verwenden, der Koop-Gast hat es nicht. Übungspuppen lösen nie Kampf aus.
- Stille planen: Das Stück spielt beim ersten Betreten einmal ganz, danach 90–150 s Musik im Wechsel mit 40–70 s nur Welt.

### 8.3 Bossabschnitte
| Boss | Tempo, Tonart | Phase 1 | Phase 2 | Phase 3 |
|---|---|---|---|---|
| Hirsch | 139, d | 0,0–13,8 s | 27,6–82,9 | 110,5–138,2 |
| Wächter | 134, c | 0–14,3 | 14,3–57,3 | 107–136 |
| Orakel (neu, fest) | 150, c | 0–25,7 | 26,1–70,9 | 71,3–109,7 (geschnittene Datei) |
| Tyrann | 136, f | 0–14,1 | 14,1–56,5 | 98,8–141,2 |
| Herz | 142,2, d | 0–13,5 | 27–81 | 121–148 |

Näherungen [M]; vor dem Schnitt auf das gemessene Taktraster setzen und **in Zeiten der geschnittenen Dateien umrechnen** (`docs/MUSIK.md`: einige Dateien beginnen später). Der Zielabschnitt wird 8 Prozentpunkte vor der Lebensschwelle (68 %, 36 %) dekodiert. Phase 1 mit 8 Takten ist kurz und braucht Verlängerung aus Phase 2 ohne Schlagwerk.

**Steigerung:** Phase 1 schlank (−20 LUFS), Phase 2 +1,9 dB, Phase 3 noch einmal +1,9 dB mit dichteren Trommeln, Holzschlägen und Blechstößen. Im Spiel liegt Phase 2 auf dem Ziel −21,5 LUFS, Phase 1 und 3 weichen halb so weit ab wie in der Aufnahme (rund −22,5 und −21), damit der Anfang nicht untergeht. Naht jeder Schleife höchstens 3 dB Pegelunterschied. Orakel: Phase 1 hat in der Neufassung 16 Takte. Hirsch Phase 3 ist um +14 Cent gestimmt.

### 8.4 Laute statt Sprache
Zu jeder Zeile ein kurzer, wortloser Laut der Person in der Stimmung der Zeile; Besetzung, Regeln und Pegel in `docs/AUDIO.md`. **Dateien sind trocken**, der Raum kommt aus dem Hall des Spiels. Weil nichts zu verstehen ist, braucht es keine freigeräumte Sprachmitte: Welt −4, Musik −2 dB genügen, mehr würde bei jedem Weiterklicken pumpen. Gefahr weicht nie.

Für wirklich Gesprochenes (Film) bleibt der alte Weg im Mischpult: `mixer.voice`, `mixer.clear` (um 2 kHz −8 dB in allem außer Gefahr) und die Absenkungen `speech` und `speechSoft`.

`dialog` vom Typ `boon`: Musik −3 dB, kein Zustandswechsel.

### 8.5 Leitmotiv und Akzente
**Glutmotiv** aus dem Titelstück: Stufen 5–2–3–2–♭7–1, in D-Moll **A–E–F–E–C–D**. Kopf A–E–F: geräumt. Schluss C–D: Segen, aufgerichtet. Offen A–E: gefallen. Verfinstert A–Es–F–Es–C–Des: Herz, Phasenwechsel. Aufgehellt mit Fis: letztes Siegel.

| Rang | Akzent |
|---|---|
| 5 | `ak_boss_tod`, `ak_boss_phase`, `ak_boss_auftritt`, `ak_gefallen` |
| 4 | `ak_aufgerichtet`, `ak_letztes_siegel` |
| 3 | `ak_siegel`, `ak_aufstieg`, `ak_elite` |
| 2 | `ak_geraeumt`, `ak_hinterhalt`, `ak_segen` |
| 1 | `ak_welle` |

**Klangfarbe nach Anlass**, damit man sie ohne Bild unterscheidet:

| Anlass | Farbe |
|---|---|
| Segen | Chor, leise Streicher |
| Aufgerichtet | Streicher steigen in den Chor |
| Gefallen | eine einzelne Cellostimme |
| Elite | zwei Blechtöne abwärts mit Kratzen, Pauke erst auf dem zweiten |
| Hinterhalt | schneller Pauken-Dreierschlag mit Holz, Blech nur als Schatten |
| Siegel, letztes Siegel | Glocke mit Blech, beim letzten dazu Chor |
| Geräumt | Hackbrett |
| Aufstieg | Horn über Blech |

Jede Fassung liegt in einem Raum mit der Klangfarbe des Gebietsstücks. Bossakzente spielen dieselben Instrumente je Boss in der Tonart des Stücks.

Höchstens einer zugleich; höherer Rang verdrängt in 40 ms, gleicher entfällt. Mindestens 6 s Abstand, außer Rang 5. Wer sich um mehr als einen Takt verspätet, entfällt. Nie auf den Beginn einer Bosszeile.

**Tonarten:** Wald e, Valtheris und Heiligtum g, Wächter/Orakel c, Aschelande/Tyrann f, sonst d. Akzente über laufender Musik ohne Terz; Ausnahme Zitadelle mit Fis (`docs/MUSIK.md`). **Tonale Effekte einstimmen:** gemessenen Hauptton im Manifest hinterlegen, Rate auf Grundton oder Quinte, keine Zufallsrate. In D-Moll: `legendary` 0,912 · `item_mythic` 0,912 · `item_rare` 0,878 · `item_epic` 0,934 · `shrine` 1,092. Dasselbe gilt für `pr_gold`, `pd_chime`, `tl_kill`, `drop_legendary`, `drop_mythic`, `ui_confirm`.

### 8.6 Klangbild der Stücke
Ziel: höchstens 4 von 10 elektronisch, Artefakte höchstens 3 [H]. Heiligtum, Zitadelle, Aschelande, Valtheris und Orakel sind dafür neu gefasst (`docs/MUSIK.md`); **ob sie das Ziel erreichen, hat noch niemand gehört.** Das Hörmodell streut stark: dieselbe Datei erhielt bei zwei Anfragen 7 und 3 von 10. Einzelwerte sind darum Hinweise, keine Messung.

---

## 9. Technische Grenzen

### 9.1 Dekodierter Speicher: höchstens 54 MB (51,5 MiB) gesamt
Safari beendet den Tab bei rund 60 MB; 6 MB bleiben Reserve. Stand: 53,8 MB; die Tabelle zeigt die Werte vor dem Sparen, nur der Deckel für alles zusammen ist neu. Gespart wird am Ausklang (50 dB unter der Spitze, `tools/audio/kuerzen.py`) und am Vorrat, nicht an hörbaren Höhen. Gerechnet aus den gemessenen Längen, Werte in MiB, teuerste Lage zu viert (`node e2e/audio.mjs speicher`):

| Posten | Basis, Ziel gewählt | unterwegs | am Bosstor | Bosskampf | Deckel |
|---|---|---|---|---|---|
| Kern | 13,0 | 12,5 | 12,9 | 12,6 | 13,3 |
| eigene Klasse | 3,3 | 3,3 | 3,3 | 3,3 | 3,7 |
| Zeichen der Partner | 3,1 | 3,1 | 3,1 | 3,1 | 3,1 |
| Gegner | 4,7 | 4,7 | 3,2 | 1,2 | 5,0 |
| Boss | – | – | 4,7 | 5,4 | 5,6 |
| Welt sofort (Schritte, Tore) | 1,6 | 2,2 | 2,2 | 2,2 | 2,9 |
| Oberfläche | 3,6 | 0,4 | 0,4 | 0,4 | 4,4 |
| Kampfschleifen | 2,6 | 4,6 | 5,8 | 6,1 | 6,4 |
| Bedarf | 3,0 | 2,4 | 2,4 | 3,5 | 5,6 |
| Ortsschleifen, Zufallsklänge, Vorrat | Rest | Rest | Rest | Rest | 4,8 / 1,6 / – |
| **gewünscht zusammen** | **34,2** | **32,2** | **35,1** | **35,7** | **36,0** |
| Hall, Stimme, Musik | | | | | 2 + 3 + 10 |

Die Zeilen sind Höchstwerte über alle Gebiete, die Summe ist die der teuersten Lage. **Was die Lage verlangt, weicht nie**, auch nicht zu viert: Platz machen nur Ortsschleifen, Zufallsklänge und der Vorrat. Der Vorrat sind geholte, noch nicht dekodierte Dateien:
- in der Basis Gegner, Schritte, Tore und Böden aller Gebiete (die Warnzeichen aller Gegner sind schon dekodiert),
- im Lauf Fund, Truhen, Aufstieg, Oberfläche, Eliten, die Schleife am Boden und die Akzente, die ihren Schlag oder den Tod des Bosses abwarten (`SPARE` in `preload.ts`). Liegt ein Akzent noch nicht bereit, nimmt er den nächsten Schlag nach 0,15 s (`accents.ts`). Der Auftrag wartet beim ersten Mal ein bis wenige Bilder auf das Dekodieren,
- am Bosstor die späten Klänge des Bosses: Wandlung, Tod, Schleifen langer Kanäle, alles, was erst nach den ersten Angriffen kommt (`TAIL`). Sie werden in den ersten Sekunden seines Kampfes dekodiert.

Vor dem Bosstor macht das Gebiet Platz: Schmerz- und Todesrufe seiner Gegner entfallen dort, der Tod klingt allgemein. Ist der Boss gefallen und verklungen, geht sein Paket, und die Gegner kehren zurück. Passt eine Ortsschleife nicht mehr hinein, bleibt der Ort still (zu viert höchstens in 1 von 84 Räumen, allein nie).

**Drei Ladearten** (Feld `ladeart`):
1. `sofort`: dekodiert im Speicher, alles, was ohne Verzögerung antworten muss.
2. `bedarf`: komprimiert im Speicher, dekodiert beim Annähern oder beim Auslöser. Schleifen, Seltenes, Zufallsklänge, Akzente. Eigene Deckel.
3. `strom`: Weltgrund über Audio-Element, Musik in Abschnitten von **3 s**, höchstens drei je Datei.

**Dekodierrate** (Feld `dekodierrate_hz`): 48 kHz nur für Anriss, Element, Lohn und Oberfläche; 32 kHz für das meiste (die vorhandenen Dateien enthalten über 16 kHz kaum etwas [M]); 24 kHz für Körper und Schleifen; dumpfe Klänge ohne Hörbares über 5,7 kHz mit 16 kHz. Maßstab ist die Hörschwelle samt Verdeckung (`lost` in `kuerzen.py`), nicht der Anteil an der Energie: 40 dB unter einem tiefen Ton ist ein Zischen noch zu hören. Umsetzung mit `OfflineAudioContext(1, 1, rate).decodeAudioData`, Ersatzweg: selbst herunterrechnen und `createBuffer(1, n, rate)`. Ungetestet auf Safari: ob das Hochrechnen beim Abspielen hörbar stört. Dann zuerst Körper und Gefahr auf 48 kHz heben und dafür `sofort` auf drei Fassungen begrenzen.
Ohne diese Regeln wären es rund 80 MiB.

### 9.2 Download
| | MB |
|---|---|
| Kampf | 2,6 |
| Gegner und Bosse | 2,3 |
| Welt, Oberfläche, Grund | 9,9 |
| Akzente und Musikschichten | 3,1 |
| entfallende Altdateien | −2,6 |
| **zusätzlich, Obergrenze 18** | **15,3** |

Neue Effekte und Umgebungen: MP3, 48 kHz, Kampf und Gegner 96 kbit/s, Welt 72, Weltgrund stereo 96. Lange Musikstücke tauschen in etwa größengleich und zählen darum nicht mit; das ist nach der Fertigung zu messen.

**Beim ersten Start:** Titelbildschirm lädt nur Titelmusik (gestreamt) und die Oberflächenfamilie (`start`, unter 0,1 MB). In der Basis zuerst deren eigene Klänge, dann Kern und eigene Klasse für den ersten Kampf, danach undekodiert der Vorrat für alle Gebiete. Boss ab dem letzten gebrochenen Siegel. Höchstens vier Abrufe zugleich (zehn, solange der erste Kampf fehlt) mit niedriger Priorität, Musik und Spiel haben Vorrang. Preis: Die erste Basis holt mehr als früher (vorher 130 Dateien, 3,7 MB), dafür fehlt danach fast nichts mehr.
**Der erste Kampf** (`firstFight`: Gefahr, eigene Waffe, Stimmen und Material der Gegner, Böden) lädt vor allem anderen, sobald am Portal ein Ziel gewählt ist, spätestens beim Aufbruch; von jedem Klang zuerst eine Fassung. Im Raum erfahren alle das Ziel, sobald die Leitung es wählt (`aim`, `docs/SERVER.md`), und laden mit. Gemessen am Gast nach 5 s, leerer Speicher, 12 Mbit/s: Bei der Ankunft fehlt nichts; ohne diese Meldung fehlten 59 bis 80 Klänge für 2,4 bis 5,6 s. Fehlt bei der Ankunft noch etwas davon, hält die Welt **allein höchstens 3 s** still, während der Name des Gebiets im Bild steht. Im Raum wartet nie jemand, ebenso nicht ohne Ton (stumm, Gesamt oder Klänge auf 0), im Hintergrund oder auf Dateien, die nicht zu bekommen sind.
**Im Kampf** wird nur geholt, was er braucht: nie zwei Klänge zugleich dekodiert, höchstens einer je 50 ms, was eben gefehlt hat zuerst, darunter die kleinen zuerst; weitere Fassungen und Übriges alle 0,4 s. Beiwerk wartet auf das Ende. Ein Auftrag wartet 0,12 s (Eigenes) bis 0,5 s (Fund) auf seine Datei, dann kommt der Ersatz, falls es einen gibt. Wer mitten in einen Kampf hinein beitritt oder neu lädt, lädt 8 s lang ohne diese Bremse.

**Netzaussetzer:** Ein gescheiterter Abruf geht nicht verloren. Er wartet nach seinem ersten Fehlschlag kurz, danach länger, und ist sofort wieder dran, sobald irgendeine Datei ankommt; im Kampf wie in Ruhe. Was der Server nicht hat (404), wird nicht wieder verlangt. Schlimmster Fall, das Netz fällt bei der Ankunft mit leerem Vorrat aus: Rund 7 s nach seiner Rückkehr ist der erste Kampf vollständig (nachgerechnet mit den echten Ladeklassen, 12 Mbit/s, 50 Bilder/s); schneller ginge es nur mit mehr als 20 Dekodierungen je Sekunde.
**Störer am Siegel** (Valtheris, Zitadelle) kommen ab drei Helden mitten im Bosskampf. Ihre Laute liegen am Tor im Vorrat und werden zu Beginn des Kampfs dekodiert.

### 9.3 Last
- 32 Einzelklänge und 8 Schleifen, klein 24 und 5; ein Hall, während der Blende zwei.
- Klangzuteilung im Bild höchstens 0,5 ms im Mittel auf dem Entwicklungsrechner, wenig neue Objekte je Bild. Gemessen in Bosskämpfen von 40 s (Node, nachgestellter AudioContext): Regie samt Abspielen 0,11 bis 0,16 ms je Bild allein, 0,27 bis 0,41 ms zu viert auf ausgelastetem Rechner; die Gegenprüfung kam auf 0,13 bis 0,18 ms. Abfall ohne Audioknoten und Player rund 6 KB je Bild allein, 11 bis 13 KB zu viert (V8-Stichprobe). Er besteht fast nur aus Fließkommazahlen; Objekte wiederzuverwenden brachte bei den Geschossen unter 0,3 KB und blieb darum weg.
- **Hall:** Die Antwort endet, wo sie unter −42 dB fällt (Halle und Arena rund 1,4 statt 2,4 s), am Handy mono, 0,8 s. Gerechnet und eingesetzt wird je Karte ein Raum nach dem anderen in kurzen Schritten, nie im Kampf.
- Verdeckung höchstens 12 Strahlen je Durchgang, viermal je Sekunde.

---

## 10. Messziele und Abnahme

**Je Datei**
| Prüfung | Grenze |
|---|---|
| Anlauf | Treffer, Lohn, Oberfläche ≤ 5 ms; Gefahr ≤ 15 ms; Schwünge und Rufe frei |
| Spitze, Lautheit | ≤ −1,5 dBTP; −16 LUFS in 100 ms ±1, bei kurzen Schichten zählt die Spitze |
| Handyverlust | Wert `handyverlust_max_db` der Liste |
| Fassungen untereinander | Mel-Abstand ≥ 4,5 dB im Kampf, ≥ 2,5 dB bei Schritten |
| zu fremden Klängen derselben Lage | ≥ 5 dB; Gefahrenzeichen untereinander ≥ 8, zu allem anderen ≥ 7 |
| eigener Schaden zu eigenem Treffer | ≥ 7 dB (heute 2,6) |
| Schleifen | Naht ohne Sprung, kein Ereignis über 8 dB Prominenz, kein Dauerton über 10 dB außer gewollt |
| Töne | Hauptton ±10 Cent, keine zweite Tonhöhe über −18 dB |
| Hörmodell | „What produces this sound? Is there music, speech or electronic hum?“ Worte, Melodie, Brummen: verwerfen |

**Im Spiel**, mit nachgestellten Kämpfen (vier gegen 18, allein gegen sechs, vier gegen jeden Boss):
| Prüfung | heute | Ziel |
|---|---|---|
| Klangstarts je Sekunde, vier gegen 18 | 59 | ≤ 25 |
| Takte mit eigenem Treffer ohne Ton, zu viert | 11–24 % | 0 % |
| verdrängt vor 80 ms | häufig | 0 |
| Abhebung über 350 Hz: Gefahr | −7,8 dB | ≥ +3 dB |
| … eigener schwerer Treffer / eigener Schaden | −0,4 (alle eigenen Treffer) / −1,0 | ≥ +3 dB |
| Spitze am Ausgang | bis +9 dBFS (rechnerisch) | ≤ −1 dBTP |
| Bossangriffe ohne Ansage | 42 von 55 | 0 |
| Gesamtlautheit, solange ich stehe | – | −18 ± 2 LUFS, jede Szene |
| Am Boden: Welt, Musik und Fremdes zusammen gegen das Stehen | – | 6 bis 11 dB tiefer |
| … nach dem Aufstehen wieder auf altem Stand (± 0,5 dB) | – | ≤ 1 s |
| Laute mitten im Kampf, Lautheit gegen alles Übrige | – | ≥ −5 dB |
| Musik über die ganze Schleife | – | je Gebiet −23,9 ± 1, je Bossphase −21,5 ± 1,5 LUFS |
| Bossmusik samt Absenkung | −28,0 bis −27,4 | ≥ −25,5 LUFS |
| Musik im Kampf, solange ich stehe: Verlust durch Absenken | nicht gemessen | ≤ 4 dB, jede Szene |
| … Abstand unter Eigenem und Gefahr, Raumkämpfe, auf die ganze Schleife umgerechnet | nicht gemessen | ≤ 12 dB (hält den Stand fest, kein Hörziel) |
| dekodierter Speicher | nicht gemessen | ≤ 54 MB |

**Von Menschen, durch nichts zu ersetzen:** zehn Gefahrenzeichen je dreimal am iPhone-Lautsprecher, nach fünf Minuten mindestens 80 % richtig. Danach 20 Minuten Spiel mit Lautsprecher und Kopfhörern.

---

## 11. Anforderungen an die Audiomaschine

Reihenfolge nach Wirkung. **Block A zuerst und allein ausliefern, dann neu messen:** Er braucht keine neue Datei. Neue Klänge ohne neue Vergabe würden den Lärm nur vergrößern.

### Block A – Ordnung, ohne neue Klänge
| Nr. | Aufgabe | abgenommen, wenn |
|---|---|---|
| A1 | Busse, Verdichter, Begrenzer, Kappung nach 5.1 | Offline-Mitschnitt aller Kampfszenen ≤ −1 dBTP; ein einzelner leichter Treffer wird um höchstens 1 dB verändert |
| A2 | Feste Stimmenplätze nach 5.3 | Test: 141 Wünsche/s → kein eigener Treffer stumm, 0 Verdrängungen vor 80 ms, nie über 32 (24) |
| A3 | Sammelfenster und Bündelung | ≤ 25 Starts/s gegen 18; eigener Treffer, Parade, Gefahr ohne zusätzliche Verzögerung |
| A4 | Absenktabelle als Daten, stärkste gilt | Test je Zeile: Zielwert ±0,5 dB, Zeiten ±20 ms, nie unter −14 dB |
| A5 | Drei Ladearten, Dekodierraten, Deckel je Posten; Stimmen-Deckel von 12 auf 3 MiB (Dekodierung 24 kHz) | Zähler `audio.bytes()` je Posten; über einen ganzen Lauf mit Boss nie über 60 MB |
| A6 | Pegel und Musikbus nach 5.2, Lautstärken aus den Listen erzeugt | Test: jeder Klang im Manifest hat `zielpegel`; gemessene Ausgangspegel ±1,5 dB |
| A7 | Musik: Bosstod mit Stille, Sieg und Niederlage zu Ende, keine doppelte Aufstiegsfanfare | Test des Zustandsautomaten; Siegstück läuft auf `result` weiter |
| A8 | Hall, Luft-Tiefpass, Raumklasse nach 6 | RT60 je Band ±10 %; Kanalkorrelation 0–0,3; Klassen für alle Räume von 30 Startwerten bestimmbar; Gefahr hat Hallanteil 0 |
| A9 | Tore mit Position, `mood` steuert Weltpegel, Schritttakt | Tor links klingt links; `danger` 0 → 0,2 senkt nahe Klänge in 0,3 s; Schritte 1,45 m ±5 % |

### Block B – Kampf
| Nr. | Aufgabe | abgenommen, wenn |
|---|---|---|
| B1 | Tabelle `GEFAHR` und Planer für „wann“ auf der Uhr des `AudioContext` | Test findet **jede** Fähigkeit aus `Enemies`; „wann“ endet höchstens 20 ms neben `cast active`, auch mit `chill`; Abbruch löscht geplante Klänge |
| B2 | Trefferschichtung nach 2.1 | Test: Schichten je `stop`-Wert; Summe +4 / +5 dB ±1; drei Ziele ergeben einen Körper |
| B3 | Beobachter der eigenen Lage (`stamina`, `shield`, `cooldowns`, `ult`, Leben) nach dem Vorbild von `zones.ts` | jede Meldung genau einmal je Übergang, auch beim Koop-Gast |
| B4 | Fähigkeiten und Ultimates als Datentabelle statt Fallunterscheidung | Test: alle 32 Fähigkeiten, 8 Ultimates, 12 schweren Angriffe haben Ansage und Zeichen |
| B5 | Geschosse und Zonenschleifen | höchstens 4 Zonen, 3 Geschossschleifen; keine Schleife überlebt ihre Zone um mehr als 0,4 s |
| B6 | Boss-Uhr nach 4, Schadensfenster, lange Kanäle | je Boss ein aufgezeichneter Kampf: Ereigniszeiten ±50 ms, keine zwei Großklänge zugleich |

### Block C – Welt
| Nr. | Aufgabe | abgenommen, wenn |
|---|---|---|
| C1 | Quellen bündeln, Ufer berechnen, Schleifenbudget | nie über 6 (4) Weltschleifen; Ufer aller Karten beim Laden unter 10 ms |
| C2 | Zufallsklänge, Wetter, Raumzeichen, Finsternis | 30 min Zeitraffer: keine Datei zweimal hintereinander, ≥ 30 % ohne Einzelklang |
| C3 | Schritte aus drei Schichten, Partner und drei Gegner | höchstens 6 Schrittstimmen; jeder Bodenwert aus `GROUND` hat einen Klang |
| C4 | Beute, Truhen, Tore, Ereignisse (`fx` aus `welt.json`) | Test: alle genannten `fx` haben einen Klang; Wiederverbindung erzeugt 0 Beuteklänge |
| C5 | Verdeckung | Tor öffnen klart den Raum dahinter in 0,25 s auf; Gefahr bleibt unverändert |
| C6 | Oberfläche | jeder Name aus `AudioApi.ui` hat eine Datei; Klick bis Ton unter 30 ms ab Aufruf |

### Block D – Adaptive Musik
| Nr. | Aufgabe | abgenommen, wenn |
|---|---|---|
| D1 | `SliceTrack`: 3-s-Abschnitte, `startAt`, `jump`, Rasterliste (`nextBeat`, `nextBar`) | nach 10 min Versatz 0 Abtastwerte; Sprung ohne Knacken; fehlt eine Schicht, läuft das Bett weiter |
| D2 | Zustandsautomat als reine Funktion ohne `AudioContext` | Tests an aufgezeichneten Läufen: Kampf ≤ 0,9 s nach dem ersten Treffer, kein Wechsel öfter als alle 2 Takte |
| D3 | Bossphasen | neuer Abschnitt ≤ 20 ms neben der Eins |
| D4 | Akzente mit Rang, Tonart, Einstimmen tonaler Effekte | nie zwei zugleich; Hauptton ±10 Cent |

### Block E – Rahmen
| Nr. | Aufgabe | abgenommen, wenn |
|---|---|---|
| E1 | Manifest aus den vier Listen erzeugen (Name, Paket, Ladeart, Rate, Pegel, Hauptton); ein fehlender Name bleibt im Spiel stumm und meldet sich einmal in der Konsole | Test: Liste, Dateien und Manifest stimmen überein; ersetzte Altdateien sind entfernt, kein Klangverweis (auch kein Ersatzname) zeigt mehr auf sie |
| E2 | Regler: `volume.ambience?` (Vorgabe 0,7), Ausgabe Handy/Kopfhörer, Kampfdichte voll/ruhig | alte Spielstände laden ohne Fehler; ruhig ändert Gefahr nicht |
| E3 | Messstand: Kampf aufzeichnen, mit `OfflineAudioContext` rendern, Kennzahlen aus 10 ausgeben | läuft mit einem Befehl, Ergebnis wiederholbar |
| E4 | iPhone: Entsperren, Anruf, Hintergrund, Stummschalter | nach Rückkehr alle Schichten an derselben Stelle; Verhalten des Stummschalters notiert |

**Vertrag, nur additiv:** `hit.ability?`, `fx.actorId?`, `stagger.dur?`, `room.kind?` (`guard`, `ambush`, `arena`, `key`, `trial`, `boss`), weitere Namen in `AudioApi.ui`, `AudioApi.focus?(open)`, `volume.ambience?`. Alle sind hilfreich, keines ist zwingend: Ohne sie leitet die Audiomaschine den Wert aus dem Zustand ab.

---

## 12. Entschiedene Widersprüche

| Frage | Entscheidung | Grund |
|---|---|---|
| Geräumt, Welle, Bosstod, Niederlage: Effekt oder Musik? | **Musik** (`ak_*`, Stück `defeat`); Weltklänge dafür entfallen | nie zwei Schlussgesten zugleich |
| Legendärer Fund: Effekt oder Musikakzent? | **Effekt** `drop_*`, auf die Tonart gestimmt; Musik weicht nur | ein Klang am Ort des Gegenstands |
| Gefahrenbett der Welt? | entfällt, die Musik trägt Spannung, die Welt schweigt | sonst zwei Spannungsflächen |
| Musik −9/−6 dB unter dem Treffer oder −27/−24 LUFS? | −25 / −23,9 / −21,5 LUFS, dazu Absenken durch Ereignisse. Zuerst 2 dB leiser geplant; der Auftraggeber verlangt bei gleicher Prozentzahl etwa gleiche Lautstärke, und im dichten Kampf wären es über 10 dB Abstand gewesen | heute kaum hörbar; Klarheit kommt aus dem Absenken |
| Herzschlag nach eigenem Puls oder Takt? | Einzelschläge auf dem Takt der Musik | zwei Zeitmaße klingen nach Fehler |
| Bossruf sofort oder nach Stille? | 0,5 s Stille, dann Ruf, dann Motiv | ein Auftritt, eine Uhr |
| Phasenakzent und 0,6 s Stille? | Akzent beginnt sofort, seine ersten 0,6 s sind fast still | beides erfüllt |
| Am Boden: Tiefpass 900 oder 1.500 Hz? | 1.200 Hz, −9 dB für Welt, Musik, Fremdes | ein Wert für alle |
| Stimmenzahl 26 oder 32? | 32 (24) + 8 (5) Schleifen | feste Plätze brauchen Reserve |
| Speicher 102 MB laut Einzelplänen | 60 MB durch Ladearten und Raten | Vorgabe |
| Musikschichten: drei Dateien je Gebiet? | zwei; Sprache bekommt eine Schneise statt einer eigenen Stimmspur | Speicher und Download |
| Namen `chest_1`, `step_grass`, `gold` der Weltliste | `chest_t3`, `foot_*`, `coin_up` | sonst überschreiben sie Vorhandenes |
| `fa_*` für jede Gegnerfamilie? | nur Ertrunkene und Glutteufel; sonst ziehen die vorhandenen Rufe auf den Schlag um | gutes Vorhandenes bleibt |

---

## 13. Klanglisten und Fertigung

| Liste | Inhalt |
|---|---|
| `kampf.json`, `gegner.json`, `welt.json` | 143, 117 und 161 neue Klänge mit Auslöser, Block, Paket, Ladeart, Rate und Zielpegel `rel_db` |
| `abgeleitet.json` | 73 Klänge (81 Dateien), allein aus vorhandenen Aufnahmen gebaut; Rezepte in `../ableitungen.json`, Werkzeug `../ableiten.py` |
| `akzente.json`, `stuecke.json` | musikalische Akzente je Tonart und Boss; Stücke mit Schleifen und Taktraster |
| `bestand.json` | weitergenutzte ältere Klänge |
| `../laute.json` | Laute der Personen: Stimme, Regie, Verfremdung, Schnitt |

**Regeln für neue Klänge**
- Ein Klang je Vorgabe; Material, Nähe, Verlauf; keine Namen, keine Worte, keine Musik. Hall kommt aus der Audiomaschine, nie aus der Datei. Ausnahmen: Ferne und Musikbausteine.
- Fertigung: Anlauf schneiden, Hoch- und Tiefpass, Körper sättigen, kürzen, Lautheit angleichen, **offline messen**, dann auswählen.
- Schleifen: Überlappung an beiden Enden (je 0,1 s) ausgeben, `loopStart`/`loopEnd` 0,05 s innen.

---

## 14. Stand und Offenes

**Umgesetzt:** Blöcke A bis E. Jeder Klang der Listen hat einen Auslöser, `tools/audio/offen.json` ist leer. 64 ersetzte Altklänge (135 Dateien) sind entfernt, dazu 5 Musik- und 6 Umgebungsdateien.

**Keine stummen Stellen** (`node tools/audio/abgleich.mjs`, geprüft in `tests/audio.coverage.test.ts`): Das Vokabular der Simulation (Effekte, Flächen, Geschosse, Fähigkeiten, Zustände, Zusammenspiel, Weltdinge, Film) läuft einzeln durch die echte Klangregie. Was nicht klingt, steht in `QUIET` (`tools/audio/vokabular.ts`) mit Grund, sonst fällt der Test.

| Anlass | Klang | wo im Code |
|---|---|---|
| Talente, Segen, Funde, Begleiter | `wk_*`, `co_*`, am Ort der Wirkung, eine Stufe unter dem auslösenden Schlag; geladen nur, was die Figur trägt | `gifts.ts` |
| Geschosse und Flächen aus Fundstücken | Sichelwelle `wk_crescent`, Messer `sp_throw`, zweiter Mond `ar_ring` | `kits.ts` (`LAUNCH`), `zones.ts` (`MOON`) |
| Schild eines Gegners schließt sich | `foe_shield_on`: das Zerspringen rückwärts; am Zustand abgelesen, nie beim ersten Anblick | `foes.ts` |
| Lücke in der Flut | `do_gap` beim Entstehen, `do_gap_loop` solange sie offen ist; läuft über `own`, damit Gefahr sie nicht wegdrückt | `zones.ts` (`LAID`, `GUIDE`) |
| Spiegelbilder | `do_image_loop`, die zwei nächsten: trockenes Glas, das Echte weint | `bossClock.ts` |
| Herz schwebt | `eh_hover_loop`, steigt mit dem Tempo, schweigt im Schadensfenster | `bossClock.ts` |
| Schutzlicht verlischt, Strahl reißt ab | `eh_light_fade`, `beam_out` | `bossClock.ts`, `zones.ts` |
| Sog, steigendes Wasser, Dornenboden | `do_pull_loop`, `zl_briar` | `zones.ts` |
| Portal zur Heimkehr | `portal_build`, 1,8 s bis zum Einrasten wie im Bild, am Portal; nach dem Boss und am Ende eines Auftrags | `world.ts` |
| Aufträge: Feuer, Portal, Schloss, Lasten, Risse, Schützling | `qu_*`, am Zustand gelesen; Summen und Prasseln folgen dem Leben, unter 30 % mahnt ein Ton alle 4,5 s; Laute der Person über `Desk.cry` | `quests.ts` |
| Aufstieg, Block und Schild eines Partners | `wk_bless` beim Helden, `guard_hit`, `sh_absorb` | `world.ts`, `hits.ts` |
| Schmiede, Karte, Reisekarte | Schlag auf den Hammer im Bild, danach `ui_temper`; `ui_pot_*`, `ui_map_*`, `ui_travel` | `worldCues.ts` (`FORGE`) |
| Leise eigene Zustände (nass, unterkühlt, Schock, Blutung, Brand, Gift, unsichtbar …) | vorhandene Klänge, Beiwerk, höchstens alle 0,6 s | `self.ts` (`MY_SOFT`) |
| Gesten (Fassung 34) | `ge_*` und Rüstung, auf dem Augenblick der Berührung, bis 12 m | `gestures.ts`; die Figur meldet sie über `RenderApi.onStir` |
| Gepäck | `ui_bag_*`, `ui_pick`, `ui_wear_*` nach Stoff, `ui_unwear`, `ui_lock` | `src/ui/core/gearSound.ts` |

**Musik und Klänge bei gleicher Prozentzahl:** Kampfmusik jetzt −23,9 statt −24,4 LUFS. Gegen Eigenes und Gefahr liegt sie in Raumkämpfen 1,3 bis 2,4 dB darunter, bei Bossen 1,4 bis 2,4 dB darüber (Grenze ±3 dB, `szenen`). Gemessen ohne Absenkung; samt Absenkung waren es in Raumkämpfen 2,3 bis 3,6 dB darunter. Darum kommt die Musik im Gedränge um bis zu 1,5 dB nach (`CROWD` in `mixer.ts`, 6 bis 14 Klänge je Sekunde, nicht bei Bossen): jetzt 0,9 bis 2,4 dB darunter, bei Bossen −0,4 bis +0,7 dB, auf dem Handylautsprecher höchstens 3,0 dB darunter. `szenen` rechnet seitdem samt Absenkung.

**Neue Hinweise gegen ihre Umgebung** (`node e2e/audio.mjs hinweise`, über 350 Hz, lauteste 50 ms): Lücke +3,7, ihr Ruf neben der Flut −3,2, Schild +3,8, Schutzlicht +4,0, Portal unter dem Todesschrei −4,3 dB. Alle liegen 4 bis 7 dB zur richtigen Seite.

**Gemessen im Messstand** (`node e2e/audio.mjs`, Chromium; zwölf nachgestellte Kämpfe mit Musik, Hall und Lauten; schlechteste Szene, Kopfhörer / Handy)
| Prüfung | Ziel | Ergebnis |
|---|---|---|
| Spitze am Ausgang | ≤ −1 dBTP | ≤ −2,8 |
| Gesamtlautheit, solange ich stehe | −18 ± 2 LUFS | −17,4 bis −18,9 / −17,7 bis −18,5 |
| Am Boden: Welt, Musik und Fremdes tiefer; Rückkehr | 6 bis 11 dB; ≤ 1 s | 8,7 bis 9,6 dB; 0,5 s |
| Anschläge je Sekunde | ≤ 25 | bis 24,0 / 23,1 |
| eigene Treffer stumm; vor 80 ms verdrängt | 0; 0 | 0; 0 |
| Bossangriffe ohne Ansage | 0 | 0 von 54 (harmloses Ausweichen zählt nicht) |
| Gefahr über der Mischung, Median je Szene | ≥ 3 dB | ab 4,6 dB, im Mittel 7,9 / 9,8 dB |
| „jetzt“ | ≥ 3 dB | ab 5,3 dB |
| schwerer Treffer / Schaden an mir | ≥ 3 dB | ab 3,1 / ab 4,3 dB (Median ab fünf Fällen) |
| Laute im Kampf gegen alles Übrige | ≥ −5 dB | ab −4,4 dB |
| Bossmusik samt Absenkung (Phase 2) | ≥ −25,5 LUFS | −23,9 bis −24,5 |
| Musik über die ganze Schleife | siehe 10 | Gebiete −24,7 bis −25,2; je Phase innerhalb ±1,5 |
| leichter Treffer, alle Schichten | −20 LUFS | −21,4; schwer +3,5, tödlich +4,9 dB |
| Einzelpegel, 1044 Fassungen | ±1,5 dB | kein Ausreißer |
| eingestimmte Töne, 110 | ≤ 10 Cent | höchstens 4 |
| dekodierter Speicher, teuerster Fall | ≤ 54 MB | 53,8 |
| Klangregie je Bild | – | nur Abspielen und Schleifen: im Mittel 0,05 bis 0,15 ms, einzelne Bilder bis 15 ms auf ausgelastetem Rechner; samt Regie siehe 9.3 |

**Stand mit Lauten und Vorrang der Warnzeichen (5.4), Kopfhörer / Handy:** Gefahr im Mittel 8,8 / 10,6 dB, „jetzt“ 9,7 / 12,5 dB, eigene schwere Treffer 6,4 / 6,7 dB. Schwächste Bosse am Kopfhörer: Gefahr beim Wächter 3,3 dB, „jetzt“ beim Orakel 3,8 dB.

**Warum die Gesamtlautheit nur im Stehen zählt:** Am Boden treten Welt, Musik und Fremdes mit Absicht um 9 dB und dumpf zurück (2.4, 5.4), und wer liegt, schlägt nicht. In `vier_citadel` liegt der Held 57 % der Zeit; über alles sind es dort −21,1 LUFS, im Stehen −18,2. Eine Szene würde also umso eher rot, je länger jemand liegt, obwohl die Mischung stimmt; selbst fast ohne die Absenkung blieben −20,3. Damit dabei nichts durchrutscht, prüft der Messstand das Liegen für sich:
- **`boden`:** Hinfallen und Aufstehen über die echte Regie (`Self`), je Gebiet mit Kampfmusik, Weltgrund und Fremdem, am Ausgang gegen denselben Ablauf im Stehen. Zusammen 8,7 bis 9,6 dB tiefer (Ziel 6 bis 11), nach dem Aufstehen in 0,5 s zurück (Ziel 1). Weltgrund und Fremdes allein sinken mindestens 6 dB, haben aber keine Obergrenze: Wo sie fast nur aus Höhen bestehen (Zitadelle: rund 35 dB), nimmt der Tiefpass sie weg. Das ist gewollt und in der Summe kaum zu hören, dort trägt die Musik.
- **Szenen:** Liegt der Held mindestens 1 s, muss die Musik im selben Maß tiefer liegen als im Stehen (gemessen 7,2 dB; im Stehen ist sie durch andere Absenkungen schon knapp 2 dB unten).

Je Szene geprüft wird der Median ab fünf Fällen; was seltener vorkommt, steht nur da (Schaden beim Gefallenen Wächter: ein Fall, am Handy 1,3 dB). **Einzelne Klänge gehen weiter unter:** zu viert mit 18 Gegnern liegen 32 bis 37 % der Schadensklänge unter 3 dB, beim Hohlen Hirsch die Hälfte von acht Warnungen. Die Zahlen gelten für einen festen Zufall; mit anderen Startwerten (`--zufall=2`) wandern die Mediane kleiner Gruppen um 1 bis 3 dB. Ein STOI um 0,6 heißt: Der Satz ist zu verstehen, aber nicht mühelos.

Die Abhebung vergleicht in den lautesten 50 ms des Klangs seine Leistung über 350 Hz mit allem anderen zur selben Zeit. Sie sagt, ob er sich durchsetzt, nicht, ob er gut klingt.

**Gemessen im laufenden Spiel** (`node e2e/audio.spiel.mjs`, Chromium ohne Grafikkarte)
| Prüfung | Ergebnis |
|---|---|
| Ablauf | Menü, Basis, je Gebiet ein Kampf, Hohler Hirsch; am Handy Menü, Basis, Wald, Hohler Hirsch. Ein Bot spielt, seine Lebenspunkte werden gestützt |
| Konsole, fehlende Dateien | 0 Fehler, 0 fehlen; Anfragen an den Spielserver beantwortet die Prüfung selbst |
| dekodiert im Kampf, alles geladen | Wald 0, Hohler Hirsch 5 (seine späten Klänge), nie zwei zugleich; dazu 5 bis 8 Musikabschnitte |
| Kampf sofort nach dem Betreten, 50 ms und 12 Mbit/s, leerer Zwischenspeicher, je zwei Läufe | `frueh` (10 s Basis): Welt läuft 1,8 / 2,8 s nach dem Aufbruch, 0 von 316 / 2 von 310 Aufträgen ohne den richtigen Klang. `sofort` (0 s Basis): 2,2 / 3,1 s, 0 von 251 / 7 von 280, ab der fünften Kampfsekunde 0; rund 155 Klänge im Kampf dekodiert, nie zwei zugleich. Der zweite Lauf auf stark ausgelastetem Rechner. Vorher fehlten 84 bis 94 % |
| Speicher | Menü bis 2,6, Basis 32 bis 34, Kampf 34 bis 41, Boss 44 MB; Handy Kampf (Aschelande) 41 MB; jeder Posten unter seinem Deckel |
| Pausenmenü | Welt −12, Musik −9 dB, danach wieder 0 |

Ohne Grafikkarte läuft das Spiel dort mit wenigen Bildern je Sekunde. Über Ruckeln und Ladezeiten auf echten Geräten sagt das nichts; das Vorladen in der Handy-Ansicht dauerte dabei je Karte bis zu vier Minuten.

**Gemessen, Welt (Block C)** (`npx vitest run tests/audio.places tests/audio.finds`, `node e2e/audio.welt.mjs`; Chromium, ausgelasteter Rechner)
| Prüfung | Ergebnis |
|---|---|
| C1 Ufer je Karte | höchstens 1,6 ms, im Mittel 0,4 ms (24 Karten, bester von fünf Läufen); erster Aufruf 0,7 bis 4,6 ms |
| C1 Weltschleifen | quer durch zwölf Karten höchstens 6, auf dem Handy 4, im Kampf 3 |
| C2 30 min Zeitraffer | in keinem Gebiet dieselbe Datei zweimal hintereinander; 59 bis 75 % der Zeit ohne Einzelklang |
| C3 Schrittstimmen | acht Gegner und drei Partner laufen mit: höchstens 6; eigene Schritte: 0 von 1084 gesperrt, fremde weichen |
| C4 Beute | 32 `fx`-Namen aus Welt und Ereignissen klingen; Beitritt und Wiederverbindung: 0 Beuteklänge |
| C5 Tor auf | Quelle dahinter nach 0,25 s auf 0,2 dB und 5 % der Filterfrequenz am freien Wert |
| C6 Aufruf bis Ton | 36 Namen, Median 6 ms, höchstens 18 ms, ohne Ausgabelatenz des Geräts |
| Weltregie | im Mittel höchstens 0,06 ms je Bild |

**Abweichungen vom Plan**
- Einige Zufallsklänge haben nur eine Fassung (`far_*`, `sig_ravens`, `sig_pages`, drei ferne Schichten). Sie folgen nie direkt aufeinander, kehren aber innerhalb ihrer Schicht wieder.
- Ersatz statt eigener Aufnahme: tiefe Glocke des Heiligtums ist `sc_valtheris_far` verlangsamt, der Tropfen auf Stufe 0 `sc_sanctum_near`, die klappernde Plane `sc_hub_mid`.
- Legendäres und Mythisches senken die Mischung beim Fund ab, nicht erst beim Aufheben.
- Gespräche und die Einstellungen senken nichts ab: Dort will man die Stimme hören und das, was man regelt. Fenster −6/−3 dB, Pausenmenü −12/−9 dB.
- Schaden an mir senkt auch ohne schweren Treffer kurz ab (neue Zeile in 5.4), sonst ging er zu viert unter.
- Von Partnern klingen nur die Zeichen ihrer Fähigkeiten, nicht Anriss, Ansage und Nachklang. Was ein Koop-Partner Unbekanntes wirkt, klingt beim ersten Mal nur nach seinem Element.
- Eingestimmt sind nur Klänge mit klarem Ton (`SINGS` in `tuning.ts`); sie wandern dabei höchstens 3,5 Halbtöne.
- Kein Laufzeitunterschied zwischen den Ohren: Er kostete einen weiteren Knoten je Stimme.
- Musik und Stimmen haben eine eigene Regel: Musikabschnitte (je 3 s, etwa alle 1,5 s einer) und Zurufe werden auch im Kampf dekodiert, neben dem Hauptfaden. Ganz im Voraus läge ein Stück mit rund 50 MB im Speicher.
- Die Verbreiterung von Gegner, Partner und Hall sitzt vor statt hinter Verdichter 2.
- Je Karte liegen höchstens drei Hallräume bereit (Arena und die zwei häufigsten); andere Räume nehmen den ähnlichsten. Auf Touchgeräten ist der Hall mono und 0,8 s lang.
- Sehr laute Klänge erreichen ihren Zielpegel nicht ganz: Verdichter und Begrenzer halten sie bis zu 4,5 dB darunter.
- Der Regler „Umgebung“ wirkt unabhängig von „Klänge“.

**Offen**
- **Gehört hat das niemand.** Blindprobe, Hallanteile, Schritttakt, Verstummen bei Gefahr und die als elektronisch gemeldeten Stücke brauchen Menschen mit einem iPhone.
- **iPhone:** Speicher, Dekodierzeit, Verdichterverhalten, Anruf und Rückkehr aus dem Hintergrund sind auf echten Geräten ungeprüft, nur nachgestellt. Alle Schichten eines Stücks hängen an einem Zähler und setzen darum an derselben Stelle fort. Stummschalter: Das Spiel meldet sich als Umgebungston an (`navigator.audioSession.type = 'ambient'`, ab iOS 16.4). Der Schalter bringt es zum Schweigen, fremde Musik läuft weiter; die Einstellungen sagen es.
- Akzente: Segen und Elite, Siegel und letztes Siegel, Gefallen und Aufgerichtet liegen im Mel-Abstand nur bei 3,6–5 dB.
- Gefahrenzeichen untereinander: `dg_charge`/`dg_beam` 7,1, `dg_shot`/`dg_pull` 7,6, `dg_shot`/`dg_beam` 7,8 statt 8. `dg_magic_2` hebt sich im Getümmel um 2,8 statt 3 dB ab, `dg_fuse` nur während der Ticks.
- Neue Aufnahmen vom 23.12.2026, die nicht im Spiel sind, weil die Messung keine Verbesserung zeigt (Klangerkennung an alter und neuer Datei, kein Hörurteil): `eh_strain_loop` (knisternd wie Papier), `eh_void_open` (Plopp), `fg_judge_start` und `fg_strain_loop` (musikalisch), `fg_void_fall`, `fg_void_grow` (Hufgetrappel), `portal_rise` (Motor), `foe_shield_on` (Schere), `pool_fire` (Bruch statt Auflodern), Fassung 2 von `do_idle` (Sprachanteil).
- Ohne eigenen Klang bleibt der Gesang des Herzens: Dafür gibt es keine brauchbare Aufnahme. Wünsche mit genauer Beschreibung: `docs/befunde/meldung-p.md`.
- Klänge mit `vorlaeufig` in den Listen sind Ableitungen aus Vorhandenem und sollen durch eigene Aufnahmen ersetzt werden.
- Kampf- und Bossdauern sind nicht erhoben; Schwellen der Musik sind Startwerte.
- „Halle“ folgt dem Raumnamen; das Bild zeigt keine Dächer. Das ist eine künstlerische Setzung.
