# Helme, Schultern und Rückenteile aus dem 3D-Generator

Auftrag: Zierden aller Helme mit eigenem Aussehen sowie Schulter- und Rückenteile (`id#shoulder`, `id#back`) als Modelle. Obergrenze 900 Credits.

## Buch über die Credits

| Satz | Stücke von links nach rechts | Credits | Summe | Stand |
|---|---|---|---|---|
| set_he_a_1 (Probesatz) | a_helm_stag, a_helm_rampart, a_helm_drover, a_helm_shell, a_helm_cinder | 40 | 40 | eingebaut, an allen vier Helden geprüft (Stand, Lauf, Spielkamera) |
| set_he_b_1 | a_helm_bark, a_helm_banner, a_helm_coral, a_helm_rimeguard, a_helm_prism, a_helm_fernwitch | 40 | 80 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_c_1 | a_helm_kiln, a_helm_goad, a_helm_tyrant, a_helm_crypt, a_helm_raven, a_helm_crescent | 40 | 120 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_sr_a_1 | Schultern: a_chest_bark, a_chest_stag, a_chest_fernwitch, a_chest_leaf, s_summer_garden_chest, s_sledge_ride_chest | 40 | 160 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_d_1 | a_helm_courier, a_helm_mercenary, a_helm_eel, a_helm_noon, a_helm_vigil, a_helm_tinder | 40 | 200 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_e_1 | a_helm_dunes, a_helm_sailcloth, u_straw_hat, u_crier_hat, a_helm_delver, a_helm_merchant | 40 | 240 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_f_1 | a_helm_court, a_helm_smith, a_helm_hull, a_helm_shutter, a_helm_livery, u_snuffer | 40 | 280 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_g_1 | a_helm_mourner, a_helm_leaf, a_helm_kelp, a_helm_iceweave, a_helm_apprentice, a_helm_patchwork | 40 | 320 | verworfen, Bauplan bleibt |
| set_he_h_1 | a_helm_quietfolk, s_sledge_ride_helm, s_summer_garden_helm, s_lampwrights_helm, u_last_daylight, u_judges_hood | 40 | 360 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_i_1 | u_white_antlers, u_ashen_wreath, u_flood_crown, u_open_eye, u_deep_voice, s_kings_gate_helm | 40 | 400 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_he_j_1 | s_half_dark_helm, s_white_trail_helm, s_drowned_prayers_helm, s_back_to_back_helm, s_lampwrights_chest#shoulder, a_chest_drover#shoulder | 40 | 440 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_ru_a_1 | Rücken: a_chest_stag, a_chest_fernwitch, a_chest_banner, a_chest_coral, a_chest_court, a_chest_kiln | 40 | 480 | zugeschnitten, was geblieben ist, steht unter „Stand der Stücke“ |
| set_sr_b_1 | Schultern: a_chest_rampart, a_chest_mercenary, a_chest_courier, a_chest_banner, a_chest_smith | 40 | 520 | verworfen, Bauplan bleibt (Befund unten) |
| set_he_k_1 | Neu: a_helm_eel, a_helm_vigil, a_helm_goad, a_helm_tyrant, a_helm_raven | 40 | 560 | nur a_helm_raven eingebaut, Rest beim Bauplan |
| set_ru_b_1 | Rücken: a_chest_coral, a_chest_court, a_chest_crescent, a_chest_dunes, a_chest_shutter | 40 | 600 | a_chest_court und a_chest_dunes eingebaut, Rest beim Bauplan |
| set_sr_c_1 | Schultern: a_chest_shell, a_chest_eel, a_chest_coral, a_chest_kiln, a_chest_goad | 40 | 640 | verworfen, Bauplan bleibt (Schalen roh sehr gut, im Spiel ohne Rippen, Schuppen, Ketten) |
| set_ru_c_1 | Rücken: a_chest_fernwitch, a_chest_banner, a_chest_iceweave, a_chest_hull, a_chest_sailcloth | 40 | 680 | a_chest_fernwitch eingebaut, Rest beim Bauplan |
| set_ru_d_1 | Rücken: s_sledge_ride_chest, s_lampwrights_chest, s_summer_garden_chest, u_captains_coat, u_smoke_kettle | 40 | 720 | s_sledge_ride_chest und s_summer_garden_chest eingebaut, Rest beim Bauplan |

## Ausfuhren

Alle Sätze sind geholt und verarbeitet, es steht nichts mehr aus. Erzeugt wird nichts mehr: Die übrigen 180 Credits bleiben liegen, weil der Bauplan bei den restlichen Stücken besser ist.

## Sitzt ein eingelesenes Teil wie der Bauplan?

Ja, bei gleicher Form. Jede eigene Form von Helm, Schulter (linke Seite) und Rücken wurde in ein fertiges Netz verwandelt und über `drawItem`, `Sculpt.mold` und `BodyFit` angelegt, an allen vier Helden (Rücken ohne Wächter, dort sitzt der Strahlenkranz):

- Kein Teil steht lose ab, nirgends schaut der Körper unter Umschließendem hervor (Grenzen wie in `tests/figures.sitz`).
- Der Kasten des angelegten Teils weicht höchstens 1,5 cm von dem des Bauplans ab.

Der Probesatz bestätigt es mit echten Netzen. `tests/figures.sitz.*` sind damit grün.

## Änderungen an gemeinsamen Dateien

- **`gear/wear.ts`, `imported/build.ts`:** Zierden an Kopf und Schulter aus einer Datei zeichnen keine eigene Umrisshülle mehr. Eine Datei ist ein einziges Netz; ihre grobe Hülle stand in der Spielansicht schwarz neben Zinken und Zacken (vor allem am Wächter). Beim Bauplan fiel sie weg, weil dort jeder Zacken ein eigenes dünnes Teil ist. Brust, Hand, Bein und Fuß sind unverändert; zeigt sich dort dasselbe, genügt die Bedingung in `fit`.
- **`tools/modelle/angaben.ts`, `stueck.ts`, `umwandler.ts`:** neue Angabe `least`, siehe `docs/NEUGESTALTUNG.md`. Ohne sie ändert sich nichts.
- **`core/rig.ts`, `anim/chains.ts`, `parts/gear.ts`, `models/shade_panels.ts`:** neue Kettenangabe `lid`: eine Ebene am Brustkorb, unter der Haar und Umhang bleiben. Ohne sie ändert sich nichts.
- **`gear/frames.ts`, `gear/wear.ts`:** `Build.drape` (Arkanistin, Seelenrufer) und `Pin.past` setzen Rückenteile ganz vor Haar und Mantel.
- **`tests/figures.sitz.kit.ts`:** Rückenteile an diesen beiden liegen am Haar oder Mantel statt an der Haut an. `offDrape` prüft das auf 1 cm genau, lose Einzelteile fallen weiter auf.
- **`tools/modelle/satz.mjs`:** Vorgaben in `tones` gelten auch für Texturfarben, die nach einer Größenänderung um ein, zwei Stufen abweichen. Vorher gewann dann still die Automatik.

## Was die Modelle einhalten müssen

- **Reif oder Hutöffnung auf Nennmaß:** Was am Schädel anliegt, braucht im Rahmen etwa 0,127 m halbe Breite und 0,143 m halbe Tiefe. Kreisrunde Reife also mit `stretch` in der Tiefe um rund 1,13 ziehen.
- **Zusammenhängend:** Am Boden erscheint nur die Datei, ohne Kopf. Geweih und Hörner sitzen deshalb auf einem Reif.
- **Zeichen im Gepäck:** Kopf und Kapuze ergänzt `trace` aus dem Bauplan, die Datei darf nur die Zierde enthalten.
- **Kein Kopf in der Vorlage:** „empty and hollow, nobody wears it“ verlangen, „head, face, mannequin“ ausschließen.

## Befund: höchstens fünf Stücke je Satz

Alle Sätze mit sechs Stücken sind verunglückt. Der Generator stapelt sie in zwei oder drei Reihen, wiederholt Stücke und lässt andere weg, oder er zieht Reife zu hohen Ovalen und lässt Nachbarn verwachsen. Der Probesatz mit fünf Stücken hatte nichts davon. Ab hier gilt wieder: fünf Stücke, „one single straight row“, und jeder Satz wird angesehen, bevor der nächste entsteht.

Die meisten Stücke sind trotzdem brauchbar, weil der Umwandler sie zuschneidet: `drop` schneidet Nachbarn und den unteren Teil des Reifs ab, die neue Angabe `least` wirft lose Reste weg, `level` wählt die Reihe.

## Befund: Vergleich der letzten drei Sätze mit dem Bauplan

Am Schatten nebeneinander angesehen, Kopf und Rücken groß und in der Spielkamera. Das Rohmodell sieht jeweils gut aus, entscheidend ist aber die Größe im Spiel mit rund 700 Dreiecken.

- **Reife mit Zierde** (Flossenhaube, Augenreif, Fürstenhelm): Der Reif steht als breites Band um Helm oder Kapuze, die Zierde daran wird klein. Der Bauplan setzt Flossen, Augen und Hörner frei an und liest sich besser.
- **Widderhörner:** ohne Reif freigeschnitten, danach wirkt die Schnecke wie eine Scheibe. Bauplan bleibt.
- **Schultern aus Stahl (set_sr_b):** Die Schalen sind hohe, hinten offene Schilde. Gedreht und gekappt klafft außen ein Loch, der Körper sticht durch.
- **Korallenfächer, Kristallflügel, Garbe:** Äste, Splitter und Ähren verschmelzen zu Klumpen. Der Bauplan zeigt sie einzeln.
- **Besser oder gleich gut:** Rabenkopf (volles Gefieder, klarer Schnabel), Buch mit Schnallen, Krug.

Die Schultern in set_sr_c sind deshalb als „umgedrehte Suppenschüssel, ringsum geschlossen“ beschrieben, ohne das Wort „pauldron“.

## Befund: Gegenprobe aller eingebauten Stücke

Anlass waren zwei Funde des Leads: Der Kamm des Botenhelms war von vorn nur ein Dorn, das Fell des Laubmantels am Wächter eine glatte Kuppel. Vorher waren die Stücke nur für sich angesehen worden. Jetzt standen alle neben ihrem Bauplan: Helme am Schatten, die strittigen dazu an der Arkanistin, Schultern an Wächter und Schatten, Rücken am Schatten, jeweils Stufe 3, groß und in der Spielkamera. 29 Stücke waren schlechter und sind zurückgenommen.

- **Schultern, alle sechs:** Fell, Laub und Moos werden zu glatten Kuppeln, Geweih und Ähren zu Stummeln.
- **Feine Einzelteile verschmelzen:** Kronen, Kristallreif, Astkranz, Glutkranz, weißes Geweih, Knochenhelm.
- **Kennzeichen fehlen:** Edelsteine und Streifen der Mitra, Stirnreif und Spiegel, die große Feder des Ausruferhuts, Schiffsform mit Mast.

Ein Modell lohnt sich, wo die Form im Ganzen zählt: Hüte, Turm, Mitra, Turban, Rabenkopf, Hahn, Geweih, Buch, Krug.

## Stand der Stücke

- **Helme eingebaut (18):** a_helm_stag, a_helm_shell, a_helm_rampart, a_helm_court, a_helm_tinder, a_helm_cinder, a_helm_noon, a_helm_crescent, a_helm_mercenary, a_helm_drover, a_helm_merchant, a_helm_raven, a_helm_dunes, a_helm_shutter, a_helm_delver, a_helm_kiln, u_open_eye, u_snuffer.
- **Rücken eingebaut (6):** a_chest_stag, a_chest_court, a_chest_dunes, a_chest_fernwitch, s_sledge_ride_chest, s_summer_garden_chest. Am Seelenrufer verschwinden sie fast ganz im Umhang, beim Bauplan ist es genauso.
- **Beim Bauplan:** alle übrigen Helme, alle Schultern und die übrigen Rücken.

## Verbesserte Baupläne

Alle Baupläne am Wächter (Helme, Schultern) und am Schatten (Rücken) durchgesehen. Geändert ist, was aus der Spielkamera schwach war (`src/data/items/looks/armor.ts`):

| Form | Betrifft | Vorher | Jetzt |
|---|---|---|---|
| `comb` | Botenhelm | ein Dorn von vorn und im Zeichen | dreiteilige Bürste mit gezackter Stirnfläche |
| `twigs` (neu) | Reisigkrone | blasse Koralle | Reisigkranz mit Laub in Holz- und Grüntönen |
| `veil` | Trauerschleier, „Rücken an Rücken“ | dünner Reif, Tuch nur hinten | Haube mit fünf Bahnen, Gesicht frei |
| `bandana` | Kopftuch | nur ein Reif | Tuch über dem Scheitel mit drei Flicken |
| `goggles` | Schutzbrille | kleine Gläser | große Gläser, breiter Riemen |
| `wig` | Dienerperücke | weiß auf weiß | Wellen und Rollen in zwei Tönen |
| `scales` | Aalhautwams | blasse Kuppel | drei Reihen Schuppen, hell und dunkel im Wechsel |
| `plain` | Fuhrmann, Lehrling, Grubenpanzer, Rauchkessel, Totengräber | braune Kugel mit Scheibe | zwei Lagen Leder mit Naht, Rand und Nieten |

Die Umrisse (`outlines/armor.json`) ändern sich dadurch und müssen beim Zusammenführen neu erzeugt werden.

Zum Prüfen gehört auch `tests/meta.arsenal.test.ts`: Er begrenzt das Bodenmodell je Rüstungsteil auf 1440 Dreiecke. Die erste Fassung der Schuppenschulter lag darüber und ist vereinfacht.

## Rückenteile auf Haar und Mantel

An der Arkanistin lief das offene Haar durch die Rückenteile, am Seelenrufer steckten sie teils im Mantel: Die Teile hingen an der Haut, Haar und Mantel liegen 7 bis 12 cm dahinter und schwingen eigenständig.

Jetzt liegt jedes Teil ganz davor. Solange eins getragen wird, hält eine Ebene am Brustkorb das Haar darunter, darunter wiederum den Umhang; unterhalb des Teils gibt die Ebene nach und alles schwingt frei. Beim Seelenrufer sitzen die Teile außerdem 8 cm tiefer, unter dem Geweih.

Geprüft: alle 17 Formen an beiden Helden, dazu im Lauf (Arkanistin alle, Seelenrufer acht). `tests/figures.hair.test.ts` prüft die Ebene in Lauf, Drehung, Halt und Wind.
