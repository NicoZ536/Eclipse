# Missionen V5: Das Versunkene Heiligtum

Vertrag: `docs/MISSIONEN.md`. Grundrisse: `src/sim/world/gen/sections/sanctum.ts`, Raumbausteine und Umland: `src/sim/world/gen/regions/sanctum_*`.

## Entwurf
Reihenfolge wie im Kapitel. „Umriss“ ist die Form, an der man die Karte von oben erkennt. Eigene Abläufe: `flood` (Flut im Takt, trocken bleibt man nur auf den Podesten) und `whirl` (Strudel zieht alles zur Mitte).

| Auftrag | Art | Ort | Umriss | Umland | Wahrzeichen | Abläufe | Höhepunkt |
|---|---|---|---|---|---|---|---|
| sanctum_sluices | Spuren | Schleusentreppe | gerade Leiter aus Kammern, steil nach oben | Mauer und zwei Kanäle | drei Schleusentore mit Ketten | winch, flood, bridge | Das letzte Tor bricht und spült die Ertrunkenen weg |
| sanctum_brother | Geleit | Die große Treppe | Zickzack aus vier Läufen | Fels | Treppenabsätze, Könige an den Kehren | clues, sleepers, guard | Joren singt, und die Ertrunkenen legen sich hin |
| sanctum_priest | Jagd | Säulensaal der Tempelwache | Langhaus mit Querschiff | Mauer | doppelte Säulenreihen, Thron | lure, levers, duel | Er ruft die steinernen Wachen von den Sockeln |
| sanctum_notebooks | Bergung | Kreuzgang der Schüler | offenes Rechteck um einen Garten | Hof und Mauer | Hof mit altem Baum, Pulte | sleepers, clues, runner | Elins Seele liest vor und hält die Angreifer auf |
| sanctum_bells | Siegel | Glockenturm im Wasser | Bogen um einen See | offenes Wasser | großer Glockenturm in der Mitte | levers, nest, falling | Die große Glocke antwortet und wirft alle Verfolger um |
| sanctum_oracle | Boss | Allee der Stimmen | Schlüsselloch: lange Allee, runde Arena | Wasser, Bogenreihen | Masken und Bögen | – | Das Orakel sagt jede Gruppe an, bevor sie auftaucht |
| sanctum_pearls | Spuren | Perlengrotte | drei Grotten wie Nieren | Fels rundum | offene Riesenmuscheln | clues, runner, whirl | Die letzte Muschel klappt zu und zieht alles ein |
| sanctum_water | Spuren | Trockene Zisterne | Schnecke nach innen | Mauerringe | leeres Becken mit Brunnen | sleepers, falling, guard | Der letzte Krug tropft: Die Tropfen führen die Gegner heran |
| sanctum_fishers | Befreiung | Das gesunkene Schiff | Schiffsrumpf, spitz zulaufend | offenes Wasser, Wrackteile | Spanten, Masten, Heck | lure, winch, ally | Der Käfig schwingt am Ladebaum und räumt das Deck |
| sanctum_pilgrims | Befreiung | Pilgerweg über Stege | Holzstege mit Knicken, kleine Inseln | weites Wasser | Laternen, Gebetsinseln | sleepers, flood, runner | Die Pilger beten, ihr Lichtkreis schützt euch |
| sanctum_painters | Befreiung | Galerie der Wandbilder | Mäander aus langen Gängen | Mauerwerk | Staffeleien, bemalte Wände | clues, duel, levers | Ein gemalter Ritter steigt aus dem Bild |
| sanctum_altars | Siegel | Unterkirche | Kleeblatt aus drei Apsiden | Mauer, Särge | Altäre mit Korallen | nest, sleepers, whirl | Alle Särge gehen gleichzeitig auf |
| sanctum_crystals | Siegel | Blaue Kluft | Blitz: schmale Schlucht | Fels und Abgrund | haushohe Kristalle | falling, lure, duel | Der letzte Kristall splittert und reißt die Nachbarn mit |
| sanctum_ferryman | Jagd | Fähranleger am Strom | geschwungener Kai | Strom auf einer Seite, Hütten auf der anderen | Fähre, Pfahlhütten | lure, bridge, flood | Der letzte Kampf auf seinem Floß mitten im Strom |
| sanctum_liar | Jagd | Kanzel des Lügners | Halbkreis aus Sitzreihen, dann Gruft | Ränge | Kanzel, Bänke | ally, clues, duel | Seine Zuhörer wenden sich gegen ihn |
| sanctum_shell | Jagd | Muschelbank | eine einzige breite Bucht | Sandbänke, Riffe | Walgerippe, Muschelhaufen | sleepers, falling, whirl | Er rollt durch die Rinne und räumt sein eigenes Gefolge ab |
| sanctum_visit | Geleit | Gezeitenrad | Rad: halber Reif, dann Speiche zur Nabe | seichtes Wasser | Runensteine, Obelisk | levers, sleepers, falling | Ysolde liest laut, und die Runen wehren die Gegner ab |
| sanctum_boat | Feuer halten | Landzunge | langer Haken im offenen Wasser | Wasser | Feuerschale an der Spitze | runner, nest, guard | Das Boot taucht im Dunkeln auf und legt an |
| sanctum_copper | Bergung | Eingestürztes Tempeldach | Winkel aus zwei Hallen | Schutt | Dachbalken, gestürzter König | winch, falling, lure | Der letzte Dachbalken fällt auf die Angreifer |
| sanctum_blackwater | Dunkle Stunde | Schwarzes Becken | enger Ring | schwarzer Abgrund innen | Monolith im schwarzen Wasser | nest, guard, duel | Aus dem Becken steigen die eigenen Schatten |
| sanctum_talla | Spuren | Die letzte Barrikade | Keil, der enger wird | Ruinen | drei Barrikaden, Banner | duel, lure, ally | Jonna, Pell und Oda kämpfen im letzten Angriff mit |
| ash_corals | Spuren | Korallengarten | Korallenast mit Knospen | Riff, Hecken | Korallenbeete, Teiche | nest, flood, clues | Die letzte Koralle blüht auf und heilt alle |
| ash_netman | Jagd | Pfahldorf | viele kleine Plattformen | Wasser, Schilf | Hütten auf Pfählen, Netze | falling, runner, lure | Er verfängt sich im eigenen Netz |
| cit_divers | Befreiung | Taucherglocken | Perlenschnur aus runden Kammern im Dunkeln | Abgrund | Glocken an Ketten | levers, winch, flood | Die große Taucherglocke fährt mit allen nach oben |

**Prüfung auf Ähnlichkeit.** Umriss und Umland kommen in keiner Zeile zweimal vor. Nah beieinander lagen im ersten Entwurf vier Paare; sie wurden getrennt:
- Pilgerweg, Pfahldorf und Kai (alle Holz über Wasser): Pilger gehen über schmale Stege mit weiter Sicht, das Dorf besteht aus eng stehenden Hütten und Schilf, der Kai ist breit und hat auf einer Seite festes Land.
- Säulensaal und Unterkirche: langes, gerades Schiff gegen drei runde Apsiden mit Särgen.
- Perlengrotte und Korallengarten: enge Höhle im Fels gegen offenes Riff mit Beeten.
- Glockenturm, Gezeitenrad, Schwarzes Becken und Zisterne (alle rund): Bogen um einen See, Rad mit Speiche und Nabe, enger Ring um einen Abgrund, Schnecke zur Mitte.
Gleiche Art im selben Kapitel hat nie dieselbe Folge der Abläufe.
