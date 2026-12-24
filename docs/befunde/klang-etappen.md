# Klang: Zusammenspiel, Aufträge und die Etappen 1 bis 8

**Niemand hat etwas angehört.** Alles ist gebaut, gerechnet und gemessen. Ob ein Klang gut klingt, sagt keine Zahl. Quellen sind nur vorhandene Aufnahmen und gerechnete Stimmen (`tools/audio/synthese.py`), kein externer Dienst.

Commits getrennt nach Veröffentlichtem und Etappen, dazu Kapitel, Musikverhältnis und Dauerlast: `klang-kapitel.md`.

## Wunschliste für neue Aufnahmen
Nach Wichtigkeit. Trocken, mono, ohne Worte; Musik stereo und als Schleife. Eine Datei unter dieser Kennung ersetzt, was heute dort klingt. Bei neuen Kennungen steht der heutige Klang in Klammern.

| # | Kennung | Wo | Länge | Gewünschter Klang (Englisch) |
|---|---|---|---|---|
| 1 | `boss_frost_nurse` (Musik) | E1, Boss Edda (Orakel) | 3 × 60–90 s, eine Schleife je Phase | Dark lullaby for boss fight, music box and low strings, each phase more broken and urgent, no vocals |
| 2 | `boss_fleet_captain` (Musik) | E6, Boss Runa (Orakel) | 3 × 60–90 s | Slow naval war march in fog, low brass, creaking rhythm, frame drums, stormy last phase, no vocals |
| 3 | `boss_house_steward` (Musik) | E8, Boss Albrecht (Gefallener Wächter) | 3 × 60–90 s | Stiff courtly dance falling apart phase by phase, harpsichord, bowed strings, uneasy, no vocals |
| 4 | `boss_councilman` (Musik) | E7, Boss Osric (Gefallener Wächter) | 3 × 60–90 s | Tense courtroom pulse on gavel hits and muffled strings, many handbells in last phase, no vocals |
| 5 | `boss_light_keeper` (Musik) | E4, Boss Nesrin (Orakel) | 3 × 60–90 s | Weary desert lighthouse theme, glass harmonica, low drums, rising blinding light, no vocals |
| 6 | `boss_chain_father` (Musik) | E5, Schmiede (Aschefürst) | 2 × 60–90 s | Heavy anvil groove at high altitude, wide cold strings, hammer on every bar, no vocals |
| 7 | `frostcrown`, `lightsands`, `skychain`, `mistsea`, `undercity`, `morningland` (Musik) | je Gebiet: Ruhe und Kampfschicht (geliehene Gebiete) | je 90–120 s, zwei Dateien | Same brief per region: sparse exploration bed plus matching combat layer (winter / desert / high wind / foggy sea / hushed cellar / early morning), no vocals |
| 8 | Laute `frost_nurse`, `snow_warden` | E1, je 7 Stimmungen × 2 (Orakel, Wächter) | 0,4–1,6 s | Wordless: old nurse, tender then bitter; huge tired gatekeeper, deep chest, breath in cold air |
| 9 | Laute `fleet_captain`, `house_steward`, `light_keeper`, `councilman` | E6, E8, E4, E7, ebenso | 0,4–1,6 s | Wordless: proud captain, hoarse; stiff old butler; kind exhausted woman; anxious nasal official |
| 10 | `fog_song` (Sogschleife) | E6, Lied der Nebelsängerin | 6 s, Schleife | Distant female hum luring through fog, two drifting notes, wet cave echo, no words |
| 11 | `chain_worm` (verwandte Gegner) | E5, Kettenwurm rollt, spannt, schnellt | 1 s, 3 Fassungen | Living iron chain coils, tightens, then whips forward |
| 12 | `hound_mourn` (Hirsch) | E3, Hund winselt um Rurik | 1 s, 2 Fassungen | Large dog whimpering softly, mournful, close |
| 13 | `jackal_howl`, `howl` (Bestie, tief) | E4 Schakale, E1 Eishunde | 1,5 s, je 2 Fassungen | Lean desert jackal yelping howl; big wolf-like hound howl in icy air |
| 14 | `shriek` (Schmerzlaut) | E7, Horcherin | 1 s, 2 Fassungen | Piercing dry human shriek, thin throat, stone cellar, startling |
| 15 | `crowd_run` (`un_crowd`) | E7, Leute rennen durch den Saal | 2 s | Forty people running in panic across stone hall, gasps, no words |
| 16 | `sea_gull` | E6, Sturmmöwe (gerechnet) | 1 s, 3 Fassungen | Single aggressive seagull scream, close |
| 17 | `sc_morningland_mid` | E8, Vögel (gerechnet) | 2 s, 4 Fassungen | One blackbird phrase at dawn, medium distance, dry |
| 18 | `sea_oar` | E6, Riemenschlag | 1 s, 4 Fassungen | Wooden oar stroke: rowlock creak, blade dips, drips |
| 19 | `sea_horn_ebb`, `sea_horn_flood` | E6, Warnung vor Ebbe und Flut (gerechnet) | 3 s und 4 s | Old brass foghorn: one higher blast; two very low blasts |
| 20 | `ch_free` | E5, Glied der Kette gelöst (halb gerechnet) | 3 s | Giant chain link released, huge bright bell-like ring, long tail |
| 21 | `bell_tower`, `sea_bell_low` | E2 Glockenturm, E6 Riff (gerechnet) | 3 s | Bronze tower bell single strike; submerged-sounding buoy bell |
| 22 | `mo_tear` | E8, Tuch reißt, Licht fällt ein | 0,8 s, 3 Fassungen | Heavy linen curtain ripped down fast |
| 23 | `step_snow`, `step_ice` | E1, Schritte | 0,25 s, je 6 Fassungen | Single boot step in fresh snow; single boot step on hard ice |
| 24 | `soc_invite`, `soc_message` | Zusammenspiel | 0,9 s und 0,3 s | Warm two-note glass chime, inviting; tiny soft glass tick |

Die Laute der übrigen Personen (Wärter, Hauptleute, Gerettete, Begleiter der Bosse) dürfen geliehen bleiben. Ihre Leihgaben passen in Art und Alter.

## 1. Fassung 40: was stumm war oder falsch klang

| Wo | Vorher | Jetzt |
|---|---|---|
| Einladung | derselbe Ton wie „Kommst du mit?“ | zwei Töne nach oben (`soc_invite`) |
| Nachricht, Schnellgruß | Weiterblättern im Gespräch, Knopf | `soc_message`, `soc_quick`, beide leise |
| Freundschaftsanfrage, neuer Freund | stumm | `soc_friend`; was beim Verbinden schon daliegt, schweigt |
| Jemand betritt oder verlässt die Zuflucht | stumm | Schritte und Mantel an seinem Ort (`vi_arrive`, `vi_leave`), danach leise Schritte bis 11 m, höchstens drei Leute zugleich |
| Teil eines Auftrags geschafft | je Art verschieden, bei der Jagd nur das Verschwinden | ein Ton, der mit jedem Teil steigt (`qu_step`), in acht Arten. Der Bossauftrag hat keine Teile |
| Spur gefunden | Lagerfeuer | hingekniet und gelesen (`qu_trace`) |
| „Ziel erreicht“ | stumm | `qu_goal` |
| Etappe eines Kapitels geschafft | stumm | `qu_chapter` auf dem Ergebnisbild. Im Spiel zu hören, sobald die Kapitel eingeschaltet sind |

Dass ein Freund der Gruppe beitritt, hatte schon einen eigenen Klang.

## 2. Etappen
Der Abgleich meldete in allen Zweigen keine stumme Stelle. Viele Leihgaben passten aber nicht. 42 Klänge, 18 Umgebungsklänge und sechs Klangteppiche sind neu (`src/audio/stages.ts`).

| Etappe | Zweig | Eigener Klang für |
|---|---|---|
| E1 Frostkrone | r-kapitel23 | Schneesturm, Feuerschale an und aus, rutschender Schnee, Schritte auf Schnee und Eis, Umgebung |
| E2 Türen | (in allen Zweigen enthalten) | Tür taut auf, Turmglocke und Klöppel, Mühlboden |
| E3 Jagdbrett | (in allen Zweigen enthalten) | Kesselpauke, Hundepfeife, Armbrust, Schlüsselbund |
| E4 Leuchtturm | j-inhalte | Licht am Spiegel, drehender Turm, Kurbel, Umgebung |
| E5 Kette | s-kapitel45 | Rasseln und Ruck, gelöstes Glied, Bolzen, Amboss, Umgebung |
| E6 Nebelmeer | q-stationen | Horn vor Ebbe und Flut, Nebelglocke, Möwe, Planken, Signalfeuer, Umgebung |
| E7 Unterstadt | m-bewohner | Handglocke, aufbrechende Erde, rennende Leute, Hammer, Schloss, Tür, Umgebung |
| E8 Morgenland | h-beute | reißendes Tuch, Fensterladen, Licht am Boden, Dienerglocke, Umgebung |

`i-tueren` gibt es auf dem Server nicht mehr, `i-leistung` enthält nur Befunde und den Kapitelläufer, keine neuen Klanganlässe.

**So greift es:** Ersetzt wird nur, was eine Etappe in die Tabellen einträgt. Ohne sie ändert sich nichts. Klangteppiche gehen über den Dateinamen vor. Vorgeladen wird mit dem Gebiet, Boss oder Gegner.

### Beim Einmischen
Zur Probe habe ich diesen Stand in alle sechs Zweige gemischt, nicht gepusht. `r-kapitel23` und `h-beute` haben im Klang keinen Konflikt. Die vier älteren Zweige haben einen in `preload.ts`, `q-stationen` auch in `world.ts`; dort gehören beide Seiten zusammen. Von Hand bleiben:
1. `foes.ts`, Trommler: in `kettleBeat` (`hunts.ts`) `so_drum` durch `KETTLE[0]`, beim vierten Schlag durch `KETTLE[1]` ersetzen, dB auf 0, Rate 1.
2. `sea.ts`, `Rowing`: `step_water` durch `OAR` ersetzen, dB auf 0.
3. **Doppelte Namen:** `bell_ring` ist im Nebelmeer eine Schiffsglocke, im Morgenland eine Dienerglocke. `moth_dust` gibt es in Wüste und Morgenland, `sound_ring` in Nebelmeer und Unterstadt. Sind beide Etappen im Spiel, gilt überall die zuletzt eingetragene. Bitte in einer Etappe umbenennen.
4. `tests/audio.load.test.ts` („vier Helden gegen 18“, „ruhige Klangdichte“) scheitert in `r-kapitel23` auch ohne diesen Stand. In `h-beute` läuft er durch.

## 3. Pegel
0 dB ist der eigene leichte Treffer. Die Zweige hatten Leihgaben, die deutlich danebenlagen; die neuen Klänge sind neu eingeordnet.

| Klang | Leihgabe | jetzt |
|---|---|---|
| Nebelglocke, großer Schlag | +9 | +7 |
| Amboss | +8 | +6 |
| Tür der Unterstadt | +8 | +2 |
| Handglocke | +6 | +1 |
| Horn vor Ebbe / Flut | −13 / −11 | +2,5 / +3 |
| Hundepfeife | −15 | −6 |
| Glied gelöst (wichtigstes Zeichen des Aufstiegs) | +2 | +5 |

- Alle 1273 Fassungen liegen einzeln höchstens 1,5 dB neben ihrem Ziel, kein Ausreißer, für Kopfhörer und Handy.
- Kein neuer Klang der Etappen liegt über +8 dB, Umgebung nie über −10 dB. Ein Test hält das fest.
- Gegen Musik und Kampf gemessen (`node e2e/audio.mjs hinweise`): Rasseln +9, gelöstes Glied +6, Horn vor der Flut +5, vor der Ebbe +3 (Handy 0), Handglocke +10, Teilerfolg +1 dB. Die Pauke liegt bei −4, die große Nebelglocke bei −0 dB: Beide tragen vor allem tief, das zählt diese Messung nicht.
- Speicher im teuersten Fall 54,4 MB, Ziel höchstens 56. Mit den Etappen nicht am Messstand gemessen; die Deckel je Posten halten in den Tests von `r-kapitel23` und `h-beute`.
- Der Ordner `public/audio` wächst um rund 6 MB, davon 4,5 MB Klangteppiche, die erst im Gebiet geladen werden.

## 4. Geprüft
Typprüfung, alle Klangtests, Messstand. Im Browser: `node e2e/audio.neu.mjs zusammenspiel`, jeder Klang einmal, der Besucher an seinem Ort. Die Etappen sind im Abgleich und in den Klangtests ihrer Zweige geprüft, nicht im laufenden Spiel.

Im Messstand überschreitet die Szene `vier_woods` die Grenze von 25 Anschlägen je Sekunde knapp (25,1). Das ist auf `main` genauso.

**Zuerst anhören:** `sea_horn_flood`, `sea_gull`, `sc_morningland_mid`, `ch_free`, `bell_tower`, `soc_invite`, `qu_step`.
