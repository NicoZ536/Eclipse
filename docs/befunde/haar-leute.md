# Haar und Stoff der gewöhnlichen Figuren

Bereich: Gegner, Begleiter, Helden, Bewohner, Gäste, Filmfiguren. Bosse, Wärter, Hauptleute, Zwischengegner, `chain_father` und `npc_arnulf` gehören zu Session H1 und sind unberührt.

## Befund

Gezählt wird am fertigen Netz im Spiel, also Modelldatei samt dem, was der Bauplan dazu zeichnet: `node tools/modelle/ketten.mjs`. Bei 55 von 122 Figuren mit Ketten bewegte keine einzige etwas, 39 davon liegen in diesem Bereich. Weitere 21 waren nur teilweise gebunden. Ursache: Die Angaben zum Umwandeln nennen die Ketten unter `without`, der Stoff kam dadurch an Beine, Arme und Kopf.

Jetzt hängt bei 59 Figuren wieder, was sichtbar hängt. Vier behalten starre Kleidung, weil ihre Vorlage nichts Hängendes hat.

## Wie es geht

- **`hang`** (`tools/modelle/haengen.mjs`, Einträge am Ende von `nachbesserungen.mjs`): legt die Ketten des Bauplans auf die Fläche des Stoffs und bindet ihn weich daran. Das Netz bleibt in Ruhe, wie es ist. `nachbessern.mjs --stoff <name>` nennt Farben, Ausdehnung und Knochen zum Eintragen.
- **Eigene Ketten in der Datei** (`fit.chains`): für Bärte, Mähnen und Röcke, die der Bauplan nicht kennt. `fit.idle` nimmt Bauplan-Ketten heraus, die nichts zu tragen haben.
- **Gemessene Beine** (`fit.legs`): Halbmesser von Schenkel, Schienbein und Fuß. Rock und Mantel weichen ihnen aus.
- **Anteil:** Röcke hängen in der Regel zu 70 % an den Ketten, der Rest bleibt am Bein. So schwingen sie, ohne dass Knie hindurchstoßen. Enge oder bodenlange Fälle haben einen eigenen Wert (30 bis 60 %).
- **Übergang am Saum** (`even`): Die Haut zwischen Saum und Bein läuft weich aus, sonst zöge sie sich in jedem Schritt lang.
- **Reihenfolge:** `nachbessern`, bei `film_keeper_s` danach `entspannen`, bei `sol_crossbow` danach `bedecken`, zuletzt immer `rueckseiten`.
- Spiel- und Nahdatei teilen dieselben Gelenke, beim Wechsel springt nichts.

## Je Figur

| Figur | Vorher | Hängt jetzt | Bleibt starr |
|---|---|---|---|
| `anchor_hauler` | nichts | Schurz, Tangbart | – |
| `ash_shaman` | nichts | Rock, Mähne am Rücken | Räuchergefäße fehlen der Vorlage |
| `beam_carrier` | nichts | Rock, langer Bart | – |
| `bell_bearer`, `candle_snuffer`, `cellar_dweller`, `lost`, `lure_fisher`, `oil_carrier`, `scarecrow`, `shutter_guard`, `wall_listener` | nichts | Rock, Mantel oder Schürze | – |
| `rime_walker` | nichts | Mantel | Eisbart liegt auf der Brust |
| `mirror_bearer` | nichts | Rock mit Schärpe | gewickelter Turban |
| `crown_archer` | nichts | Rock rundum | Rückenpanzer statt Umhang |
| `ember_fiend` | nichts | Flammenmähne | Vorlage ohne Schweif |
| `fog_singer` | nichts, die Zöpfe hingen an Bein und Arm | Kleid, langer Zopf hinten, Zopf vorn | Naht zwischen Zopf und Kleid |
| `soul_eater` | nichts | Schurz, Schulterbehang | – |
| `tunnel_digger` | nichts | Rockschöße, zur Hälfte | Hose |
| `warmth_thief` | nichts | Decke | – |
| `sol_drum`, `sol_pike`, `sol_shield`, `sol_sapper`, `sol_medic`, `sol_crossbow` | nichts | Waffenrock | Kettenhaube, Panzer, Tasche, schmales Schultertuch des Armbrustschützen über dem Gürtel |
| `sol_hook` | nur die Kette | dazu Waffenrock | – |
| `cursed_knight` | fast nichts | Lederschurz | Rückenpanzer |
| `ruin_archer` | Bahn | dazu Helmbusch | Rückenpanzer |
| `shadeling` | zwei Spitzen | ganze Mähne | – |
| `c_guardian` | nichts | Rock rundum, Fellüberwurf | kurzer Bart |
| `c_arcanist` | Pferdeschwanz | dazu Mantel, halber Umhang | – |
| `c_hunter` | Fuchsschwanz | dazu Wams | Kapuze, kurzes Haar |
| `npc_brannoc` | nichts | Schürze, Bartzopf | – |
| `npc_corvin`, `npc_merchant`, `npc_onno`, `npc_swantje`, `npc_talla`, `npc_ysolde` | Umhang, Zopf oder Anhänger | dazu Rock, Mantel oder Schürze | kurze Bärte |
| `npc_maera` | Umhang | dazu Robe, zu 40 % | – |
| `npc_osric` | nichts | Robe | Pelzärmel, Bart liegt auf der Brust |
| `npc_frauke` | Zopf | dazu Schürze | – |
| `npc_lost_soul` | nichts | Robe | Nebelschleppen fehlen der Vorlage |
| `npc_guest_archive`, `npc_guest_chainforge`, `npc_guest_kiln`, `npc_guest_lodge` | nichts | Rock, Schürze oder Mantel | – |
| `npc_guest_bath` | ganzes Kleid an einer einzigen Bahn | Kleid an acht Bahnen | – |
| `npc_guest_belfry` | Seil, Klöppel | dazu Mantel, langes Haar | kurzer Bart |
| `npc_guest_mill` | Zöpfe der Tochter | dazu Schürze | – |
| `npc_berta`, `npc_greta`, `npc_lore`, `npc_kid`, `npc_tarik` | keine Kette für Kleidung | Rock, Kittel oder Schürze | – |
| `film_linn` | fast nichts | Kleid, langes Haar | – |
| `film_keeper_b`, `film_keeper_s` | nichts oder zwei Strähnen | Gewand | Umhang der Vorlage liegt an |

**Bewusst starr:** `drowned` (Kapuze statt Tang, anliegende Hose), `dune_walker` (Pluderhose, kurzer Kragen), `shadow_hunter` (glatter Leib), `wreck_sailor` (Hose, kurze Jacke). Jede Ausnahme steht mit Grund in `tests/figures.ketten.leute.test.ts`.

**Absichtlich gelassen:** die Robe von `soulcaller` und das Kleid von `arcanist`. Angelegte Stiefel und Beinlinge messen ihren Sitz an diesem Rock; an Ketten stachen 47 von ihnen hindurch. Umhang, Vorderbahn und Haar der beiden schwingen.

**Schon vorher gut:** `arcanist`, `guardian`, `shade`, `c_healer`, `mist_witch`, `tide_priest`, `frost_weaver`, `eclipse_acolyte`, `film_karhaz`, Hunde und Schakal. Die Schweife von Maultier und Dornbiest führt die Gangart der Vierbeiner, nicht die Stoffrechnung.

## Nur gemessen, nicht geändert

- **`npc_veyra` (Reesa):** Alle sechs Haarketten (zusammen rund 2.900 cm²) und die Schlüssel schwingen. Die sieben Rockbahnen `robea` bis `robeg` tragen nichts: Ihr Mantel und ihr Rock sind starr an die Beine gebunden.
- **Kuschel und Gizmo:** keine Stoff- oder Haarkette, beide Schwänze haben eine eigene Schwungrechnung mit zwölf Gliedern (`cats_tail.ts`). Nichts verloren.

## Geprüft

- **Bilder:** jede geänderte Figur in Ruhe, Lauf, Hieb und Sturz von vorn, beiden Seiten und hinten. Gesprächsfiguren zusätzlich im feinen Netz beim Gehen. `anchor_hauler`, `fog_singer`, `ash_shaman` und `shadeling` in acht Einzelbildern beim Anhalten: Bart, Zopf und Mähne eilen nach und kommen zur Ruhe.
- **Durchstoßen:** `node tools/modelle/ketten.mjs --stoss <name>` misst, wie viel vom Bein durch den Stoff kommt. Bei den meisten weniger als vorher, etwa `rime_walker`, `lost`, `lure_fisher` und `npc_merchant`. Bei Maera stach die Robe schon früher am Saum durch den Umhang, das ist behoben.
- **Nachgang von hinten und von der Seite** (Blick 3,3 und 1,6 in Lauf und Hieb, dazu die Ruhehaltung von vier Seiten). Drei Ursachen für Beine und dunkle Flecken im Rock, alle in `haengen.mjs` behoben:
  - **Doppelter Stoff** (`sheet`): Umhang und Mantel von `c_arcanist` hatten eine Innenlage 1 cm unter der Außenlage. Beim Schwingen klappte sie als dunkles Vieleck hindurch. Jetzt gibt es eine Lage, der `rueckseiten.mjs` überall eine Rückseite gibt (`WHOLE`). Nur bei dieser Figur; die übrigen behalten ihr Futter. Ihr Pferdeschwanz schwingt aus, stellt sich aber nicht mehr über den Kopf (`lift`).
  - **Geschlossene Röcke** (`core`): Viele Röcke haben unten einen Deckel. Nahe der Mitte zerrten gegenüberliegende Bahnen an ihm. Der Anteil der Ketten läuft dort jetzt aus.
  - **Zu schmale Beine** (`legs`): Der Stoff wich den Beinen zu knapp aus.
  - Durchstoßende Beinpunkte im Mittel, vorher und nachher: `npc_maera` 28 und 6 %, `ash_shaman` 10 und 3 %, `npc_greta` 9 und 2 %, `npc_lore` 5 und 0,3 %, `shutter_guard` 5 und 2 %, `wall_listener` 4 und 0,4 %, `mirror_bearer` 6 und 3 %.
- **Fehler im Werkzeug `rueckseiten.mjs`:** Seit die Dreiecke für die Grafikkarte umgeordnet werden (`figures/core/order.ts`), setzte es Rückseiten an falsche Dreiecke. Es rechnet jetzt wieder in Baufolge (`madeOrder` in `innenseiten.ts` und `durchsicht.ts`). Wer das Werkzeug zwischen beiden Ständen benutzt hat, sollte die betroffenen Figuren neu rechnen; der Durchblicktest ist für alle grün.
- **Licht auf Innenseiten:** Rückseiten offener Schalen bekamen im Figurenshader eine Koronakante wie eine Außenseite; am Saum von `c_arcanist` leuchteten deshalb gelbe Flecken. Das betraf alle Innenseiten aus Modelldateien, auch die der Ausrüstung. Sie sind jetzt gekennzeichnet (`INSIDE` in `core/material.ts`) und davon ausgenommen. Dauertest: `tests/figures.innenlicht.test.ts`.
- **Tests:** alle Dateien `tests/figures.*` und `tests/modelle.*`, dazu `tests/laden.test.ts` nach `npm run build`. Kein Test abgeschwächt, keine Paketgrenze angehoben. Neu: `tests/figures.ketten.leute.test.ts`.
- **Bildnisse:** 47 neu gezeichnet.
- Größte Spieldatei der Runde: `npc_frauke` mit gut 149 kB, unter der Grenze von 150 kB. Jede Figur bleibt unter 128 Knochen.

## Offen

- `c_arcanist`: Im schweren Hieb schneidet das untere Ende des Stabs den Rock. Die Schlaghaltung gehört nicht nur dieser Figur und blieb deshalb unverändert.
- `film_linn` hat dunkle Hautflächen zwischen Ärmeln und Rumpf, sobald sie die Arme abspreizt. Sie stammen aus der Vorlage und waren schon vorher da.
- Bei kurzen Kitteln und Schürzen (`npc_talla`, `sol_hook`, `npc_brannoc`, `c_hunter`) liegt das Knie in tiefen Schritten weiter knapp vor dem Stoff.
- Die Darsteller des Films sind einzeln geprüft, nicht im fertigen Filmablauf.
- Bildrate ist nicht auf einem Gerät gemessen. Gerechnet werden nur Ketten, an denen etwas hängt; ein Rock kostet sechs bis acht kurze Bahnen je Figur.
