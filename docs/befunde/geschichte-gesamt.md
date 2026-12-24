# Die Geschichte als Ganzes
Gelesen in Spielreihenfolge: Anfangsfilm, erste Mission, Kapitel 1 bis 5 mit Filmen (dieser Zweig), Etappe 1 (dieser Zweig), Etappe 2 bis 8 auf ihren Zweigen. Stand 24.12.2026. Geprüft wurde: Wer weiß was und woher, Namen, Zeiten, Tote, Orte, Übergänge, Verweise auf abgeschaltete Etappen.

**Ergebnis:** Die Kapitel 1 bis 5 tragen ohne Brüche, dort waren es einzelne Sätze. Bei den Etappen stimmt jede für sich, aber die Übergänge von 4 zu 5, 5 zu 6, 6 zu 7 und 7 zu 8 passen erst nach den Änderungen unten. Am wichtigsten sind drei Dinge: der Schlüssel zur Unterstadt taucht zweimal auf, Frauke gibt es zweimal, und die Kennung `talk_ysolde_chain` ist doppelt vergeben.

**Zweig:** Diese Arbeit liegt auf `claude/eclipse-r-kapitel23`, nicht auf `claude/eclipse-r-geschichte`, weil diese Sitzung nur auf ihren eigenen Zweig pushen darf.

## 1. Hier schon geändert (Kapitel 1 bis 5, Etappe 1)
| Datei | Was | Grund |
|---|---|---|
| `src/data/story/visions.ts`, `vision_morning` | Der Satz über den Schnee am Pass erscheint nur mit eingeschalteter Etappe 1. Test in `tests/stages.off.test.ts`. | Er versprach einen Ort, den es ohne Schalter nicht gibt. |
| `src/data/story/visions.ts`, `vision_warning` | „Ein Jahr später war die Sonne weg“ heißt jetzt „Wenige Monate später“ | Elins Heft und Bertas Küchenbuch erzählen es so. |
| `src/data/story/visions.ts`, `vision_winter` | Männer tragen das Kind herunter, nicht den Schlitten | Der Schlitten steht in Etappe 1 noch oben in der Burg. |
| `src/data/npcs/frost.ts`, `src/film/frost.ts` (nicht vertont) | „Überall taut es“ heißt jetzt „Überall wird es warm“ | Außer am Pass lag nie Schnee. |
| `src/data/npcs/frost.ts`, `talk_veyra_frostway` | Reesa beruft sich auf ihre Boten und schließt daraus auf Edda | Vorher wusste sie ohne Quelle, was oben am Pass geschieht. |
| `src/data/chapters/citadel.ts`, Schwarzer Ritter | Er hat Tallas Schülerin „vor Jahren“ getötet und lauert jetzt am inneren Tor | Vor euch kam niemand durch das äußere Tor. |
| `src/data/story/midbossLines.ts`, `midbossTales.ts`, Oberpriester | Das Orakel ist „sie“, dazu Perfekt in der Rede | Überall sonst ist sie eine Frau. |
| `src/data/chapters/valtheris.ts`, Gräber | Kuno, Hilda und Emmerich statt Hanno, Grete und Veit | Hanno und Veit sind Hauptleute in Etappe 3, Greta ist die Bäckerin in Etappe 7. |

Dazu die passenden Stellen in `docs/GESCHICHTE.md`, `docs/FROSTKRONE.md`, `docs/INHALTE.md` und `docs/befunde/etappe1.md`.

## 2. Warum es weitergeht
| Etappe | Auslöser in der Geschichte | Versteht man es ohne Dialoge? | Vorschlag |
|---|---|---|---|
| 1 Frostkrone | Der Schnee vom Pass kommt näher | Ja, „Geht durch das Portal in die Frostkrone“, dazu der kurze Film | – |
| 2 Türen | Linns Laterne taut das Eis | **Nein.** Als Auftrag steht nur „besiegt die Bosse noch einmal“ | „Sucht in den alten Gebieten nach vereisten Türen“ |
| 3 Jagdbrett | Die befreite Jorid kennt die Hauptleute | **Nein**, wie oben | „Wählt am Jagdbrett einen Hauptmann aus“ |
| 4 Wüste | Kasimir flieht mit dem letzten Glied | Ja, über das Portal | – |
| 5 Kette | Nesrin weiß vom Haken | Ja, „steigt die Kette hinauf“ | – |
| 6 Nebelmeer | Von oben sieht man Lichter auf dem Meer | Ja | besser „rudert auf das Nebelmeer hinaus“ |
| 7 Unterstadt | Runas Schlüssel | Ja | – |
| 8 Land im Morgen | Der längste Gang führt nach Osten, Reesa wünscht sich einen Sonnenaufgang | Ja | – |

Die Auftragszeile entsteht in `src/sim/world/hub.ts` (`pointTheWay`). Sie kennt nur Gebiete, Türen und Jagdbrett fehlen darum.

**Reihenfolge nach dem Zusammenführen:** Auf den Zweigen öffnen die Etappen 5 bis 8 alle gleichzeitig nach Kapitel 5. Dann bekäme man mehrere Bitten auf einmal und fände etwa die Unterstadt vor dem Schlüssel. Ich empfehle, dass jede Etappe die vorige voraussetzt:

| Etappe | Bedingung |
|---|---|
| 1 | Herz der Eclipse besiegt (`B.heart`) |
| 2 | Edda besiegt (`B.nurse`) |
| 3 | Jorid befreit (`door_lodge`) |
| 4 | elf Glieder und Jorids Hinweis (`talk_jorid_done`, wie bisher) |
| 5 | Nesrin besiegt (`B.keeper`) |
| 6 | Arnulf und seine Tochter besiegt |
| 7 | Runa besiegt (`B.captain`) |
| 8 | Osric besiegt (`B.osric`) |

Das gilt für `REGION_GATE`, für `needs` der Einstiegsgespräche und für die Alltagszeilen, die auf das Portal verweisen. Wer lieber freie Wahl lässt, braucht für jeden Einstieg eine zweite Fassung ohne Vorwissen.

**Verweise auf abgeschaltete Etappen:** In Kapitel 1 bis 5 war es nur `vision_morning`. In den Etappen sind es zwei Sätze, die einen eigenen Schalter brauchen: die Lichter auf dem Meer (Etappe 5) und der Gang nach Osten (Etappe 7). Runas Schlüssel darf ohne Etappe 7 offen bleiben, Reesa sagt dazu „Hebt ihn gut auf“. Umgekehrt nennen spätere Etappen Bewohner aus früheren (Ragna, Peer, Anselm, Henrike). Das ist in Ordnung, solange die Schalter wie bisher aufeinander aufbauen.

## 3. Liste je Besitzer
Alle alten Sätze sind auf den Zweigen wörtlich nachgeschlagen, alle neuen Schritte bleiben unter 240 Zeichen. Die Texte der Kapitel 1 bis 5 liegen auf allen Etappenzweigen noch im alten Stand: Dort gilt beim Zusammenführen dieser Zweig.

### E2 · Türen · Besitzer I (Zweig `claude/eclipse-i-leistung`)
Einstieg stimmt: Mit Linns Laterne aus Etappe 1 taut das Eis an den Türen auf. Reesa sagt es nach dem Sieg über Edda. Die Reesa-Gespräche zur Frostkrone (`FROST`, `WAY` in `src/data/npcs/frost.ts`), der Frostfilm und Kapitel 2 sind dort ein älterer Stand: **bitte beim Zusammenführen die Fassung von diesem Zweig behalten** und nur `DOORS_TALK` übernehmen. Dieselben E2-Stellen stecken auch in allen späteren Zweigen.

- **`src/data/npcs/frost.ts`**, talk_veyra_doors · a  
  alt: „In den alten Gebieten gibt es Türen, die seit jenem Winter zugefroren sind.“  
  neu: „In den alten Gebieten gibt es Türen, die seit hundert Jahren zugefroren sind.“  
  Grund: Eingesperrt wurden die Leute erst, als die Kette gebaut wurde und die Soldaten kamen, nicht im Winter von Linns Tod.
- **`src/data/npcs/frost.ts`**, talk_veyra_doors · who  
  alt: „Er hat ihnen das Brennholz genommen und sie eingesperrt. Sie schlafen im Eis, aber sie leben noch!“  
  neu: „Er hat ihnen das Brennholz genommen und sie eingesperrt. Bei Maera war nie eine Seele von dort, also leben sie noch!“  
  Grund: Reesa kann sonst nicht wissen, dass sie leben.
- **`src/data/npcs/guests.ts`**, guest_chainforge  
  alt: „Jost, mein Geselle, hat sich in Talla verliebt.“  
  neu: „Kasper, mein Geselle, hat sich in Talla verliebt.“  
  Grund: Jost heißt schon der Holzfäller aus Kapitel 1, dessen Briefe man sammelt.
- **`src/data/doors/index.ts`**, chainforge · sleepers  
  alt: „Jost, der Geselle“  
  neu: „Kasper, der Geselle“  
  Grund: wie oben
- **`src/data/npcs/guests.ts`**, guest_boathouse  
  alt: „Wenn ihr einmal am Meer seid, fragt nach Falk, dem Fischer.“  
  neu: „Wenn ihr einmal am Meer seid, fragt nach Enno, dem Fischer.“  
  Grund: Falk ist der Familienname, den Corvin sucht. Hier sähe es so aus, als wäre die Spur gefunden.

### E3 · Jagdbrett · Besitzer J, später L (Zweig `claude/eclipse-j-inhalte`)
Einstieg stimmt: Jorid wird in Etappe 2 befreit und kennt die zwölf Gesichter. Die Namen Hanno und Veit bleiben; ich habe dafür die gleichnamigen Toten auf den Gräbern in Kapitel 2 umbenannt. Der Zweig `l-jagd` war beim Lesen noch nicht vorhanden, gelesen ist der Stand auf `j-inhalte`.

- **`src/data/npcs/hunts.ts`**, talk_jorid_board · a  
  alt: „Es sind Hauptleute von Karhaz, und sie leben noch.“  
  neu: „Es sind Hauptleute von Karhaz, und Reesas Boten haben sie gesehen. Sie leben noch!“  
  Grund: Jorid saß hundert Jahre im Eis. Sie braucht jemanden, der ihr das sagt.
- **`src/data/npcs/hunts.ts`**, talk_jorid_done · where  
  alt: „Dort lebt die Frau, die Karhaz gezeigt hat, wie man die Sonne einfängt.“  
  neu: „Ysolde sagt, dort wohnt die Frau, die Karhaz gezeigt hat, wie man Sonnenlicht einfängt.“  
  Grund: Jorid kennt Nesrin nicht. Nesrin hat ihm auch nur Licht für ein Zimmer gezeigt, nicht das Einfangen der Sonne.
- **`src/data/npcs/hunts.ts`**, Alltagszeile vor der ersten Jagd  
  alt: „Und wenn ihr einen alten grauen Hund bei ihm seht: Der heißt Flocke und gehört mir.“  
  neu: „Er hat damals meinen Hund mitgenommen, Flocke. Wenn bei ihm einer mit grauen Schlappohren läuft, tut ihm bitte nichts.“  
  Grund: Ein Hund wird keine hundert Jahre alt. Die spätere Zeile „Er hat Flockes Ohren“ passt dann genau.

### E4 · Wüste am Leuchtturm · Besitzer J (Zweig `claude/eclipse-j-inhalte`)
Einstieg stimmt: Kasimir trägt das zwölfte Glied, Jorid schickt die Helden ihm nach. **Achtung, doppelte Kennung:** `talk_ysolde_chain` gibt es hier und in Etappe 5. Nach dem Zusammenführen würde eines der beiden Gespräche als schon geführt gelten. Vorschlag: in Etappe 5 umbenennen, siehe dort.

- **`src/data/story/light.ts`**, story_nesrin_truth · a  
  alt: „Vor hundert Jahren saß Karhaz genau hier und hat geweint. Seine Tochter Linn fror jede Nacht, und er wollte ein warmes Zimmer für sie.“  
  neu: „Vor hundert Jahren hat Karhaz mir geschrieben. Seine Tochter Linn fror jede Nacht, und er wollte ein warmes Zimmer für sie.“  
  Grund: Nach den vier gefundenen Briefen und nach Ysolde haben sich die beiden nur geschrieben.
- **`src/data/story/light.ts`**, vision_light · a  
  alt: „Neben ihr steht Fürst Karhaz und schreibt alles mit.“  
  neu: „Dann zeichnet sie alles auf und schickt es Fürst Karhaz.“  
  Grund: wie oben
- **`src/data/npcs/light.ts`**, talk_ysolde_light · guilt  
  alt: „Von einer Kette hat er ihr nichts gesagt. Ich habe den Brief hier.“  
  neu: „Von einer Kette stand da nichts. In seinem alten Haus lag eine Abschrift des Briefs.“  
  Grund: Die Briefe selbst liegen im Turm und werden dort erst gefunden.
- **`src/data/npcs/light.ts`**, talk_corvin_light · need  
  alt: „Ich habe dreißig bestellt, als es hier noch geschneit hat.“  
  neu: „Ich habe dreißig bestellt, als es hier noch dunkel und kalt war.“  
  Grund: Im Hof hat es nie geschneit, der Schnee kam nur bis vor die Mauer.
- **`src/data/story/light.ts`**, Nesrins Tagebuch, letzte Seite  
  alt: „Tarik, der junge Lampenmacher, hat mir Suppe gebracht.“  
  neu: „Hundert Jahre sind vorbei. Heute hat mir Tarik, der junge Lampenmacher, Suppe gebracht.“  
  Grund: Ohne Zeitangabe wirkt es, als hätte Tarik vor hundert Jahren gelebt.

> Stand der Wünsche zu E5 und E6 nach dem Zusammenführen: siehe `anfaenger-etappe56.md`.

### E5 · Die Kette hinauf · Besitzer S (Zweig `claude/eclipse-s-kapitel45`)
Der Einstieg ist doppelt: Etappe 4 endet mit Nesrins Brief über den Haken (`talk_veyra_hook`), Etappe 5 beginnt mit fast demselben Gespräch und nennt ihn Nagel. Vorschlag: `talk_veyra_hook` streichen und Nesrins Brief in `talk_veyra_chain` einbauen, wie unten. Bedingung dann `[B.keeper, 'talk_veyra_light']` statt nur `B.heart`.

**Frauke heißt auch die Bootsbauerin aus Etappe 6.** Die Schmiedin wird **Thekla**, weil Frauke Falk in Etappe 6 auch in Kennungen steckt. Betroffen sind alle Nennungen in `src/data/{goals,regions}.ts`, `events/chain.ts`, `bosses/chain_smiths.ts`, `npcs/chain.ts`, `story/chain.ts`, `story/chainLines.ts`, dazu `docs/KETTE.md`, `docs/INHALTE.md`, `docs/GESCHICHTE.md` und das Suchwort in `tests/stages.chain.off.test.ts`. Kennungen wie `chain_daughter` bleiben.

**`talk_ysolde_chain` umbenennen**, etwa in `talk_ysolde_smiths`, denn Etappe 4 benutzt dieselbe Kennung.

- **`src/data/npcs/chain.ts`**, talk_veyra_chain · hook  
  alt: „Weil ihr oberes Ende noch am Himmel hängt, an einem großen Nagel. Und weil dort oben jemand sitzt und flickt.“  
  neu: „Nesrin hat mir geschrieben: Ihr oberes Ende hängt noch an einem Haken am Himmel. Und dort oben sitzt jemand und flickt.“  
  Grund: Ein Wort für dieselbe Sache, und man erfährt, woher Reesa es weiß.
- **`src/data/npcs/chain.ts`**, talk_veyra_chain_after · free  
  alt: „Ganz aufhören können die beiden erst, wenn der Nagel nachgibt.“  
  neu: „Ganz aufhören können die beiden erst, wenn der Haken nachgibt.“  
  Grund: wie oben
- **`src/data/npcs/chain.ts`**, talk_veyra_chain_after · sea  
  alt: „Einer von Brannocs Vorfahren hat gerufen, draußen auf dem Meer brennen Lichter. Dort wohnt doch gar keiner!“  
  neu: „Arnulf sagt, draußen auf dem Meer brennen Lichter. Dorthin sind damals die Schiffe gefahren!“  
  Grund: Arnulf schreibt es in sein Wetterbuch, Rufen passt nicht dazu. Und in Etappe 6 erzählt Reesa selbst von den neunzehn Schiffen, die damals aufs Meer geflohen sind. Den Schritt nur zeigen, wenn Etappe 6 eingeschaltet ist.
- **`src/data/npcs/chain.ts`**, talk_brannoc_chain · rings  
  alt: „Das kann nur unsere Familie sein, ich erkenne den Takt.“  
  neu: „Das kann nur unsere Familie sein, ich erkenne den Takt. Der Geselle in den Aschelanden hat unten geflickt, die beiden flicken oben.“  
  Grund: In Kapitel 4 heißt es: Haltet den Kettenschmied auf, sonst reißt die Kette nie. Ohne diesen Satz fragt man sich, warum trotzdem noch geflickt wird.
- **`src/data/npcs/chain.ts`**, talk_brannoc_chain_after · glad  
  alt: „Aber tagsüber sitzen sie jetzt oben auf dem Nagel und lassen die Beine baumeln.“  
  neu: „Aber tagsüber sitzen sie jetzt oben auf dem Haken und lassen die Beine baumeln.“  
  Grund: Haken statt Nagel
- **`src/data/regions.ts`**, skychain · subtitle  
  alt: „Der Weg zum Nagel am Himmel“  
  neu: „Der Weg zum Haken am Himmel“  
  Grund: Haken statt Nagel
- **`src/sim/world/gen/regions/skychain.ts`**, Raumname  
  alt: „Rast am großen Nagel“  
  neu: „Rast am großen Haken“  
  Grund: Haken statt Nagel

### E6 · Das Nebelmeer · Besitzer Q (Zweig `claude/eclipse-q-stationen`)
Einstieg stimmt, sobald Arnulf in Etappe 5 die Lichter erwähnt. Bedingung nach dem Zusammenführen: Arnulf und Thekla besiegt statt nur `B.heart`. Dann passt auch Reesas eigener Satz „Gestern Nacht habe ich draußen Lichter gesehen“, sie hat nach Arnulfs Hinweis hingesehen.

- **`src/data/npcs/sea.ts`**, talk_ysolde_sea · key  
  alt: „In den Listen der Schiffe fehlen ganze Straßen von Valtheris. Hunderte Namen, die auf kein Schiff gestiegen sind. Niemand weiß, wo sie geblieben sind.“  
  neu: „In Valtheris haben vierhundertsechzig Bürger gelebt, und nur vierhundert sind herausgekommen. Sechzig stehen auf keiner Liste. Niemand weiß, wo sie geblieben sind.“  
  Grund: Miras Wachbuch und Etappe 7 nennen genau diese Zahlen.
- **`src/data/npcs/sea.ts`**, talk_peer_brother · a  
  alt: „Falk, der Fischer. Hat dort jemand von ihm erzählt?“  
  neu: „Enno, der Fischer. Hat dort jemand von ihm erzählt?“  
  Grund: siehe Etappe 2

### E7 · Die Unterstadt · Besitzer M (Zweig `claude/eclipse-m-bewohner`)
**Der Schlüssel kommt zweimal ins Spiel:** In Etappe 6 übergibt ihn Runa, hier steckt er in einem Buch. Der Kommentar im Code sieht den Wechsel schon vor. Neue Bedingung für `WAY` und `HINT`: `B.captain` statt `B.heart` und `B.nurse`. Ganz ohne Dialoge ist der Weg verständlich, weil Etappe 6 mit „Bringt den Schlüssel durch das Portal nach Hause“ endet.

Der Hinweis auf Etappe 8 aus `docs/INHALTE.md` (Gang nach Osten) fehlt bisher im Spiel und steht unten bei Reesa.

- **`src/data/npcs/under.ts`**, talk_ysolde_underway · a  
  alt: „Seht mal, was in einem alten Buch steckte: ein Schlüssel! Ein Schreiber hat ihn auf der Flucht mitgenommen. Das ist das Wappen vom Rat der Stadt Valtheris.“  
  neu: „Darf ich Runas Schlüssel noch einmal sehen? Ja, das ist das Wappen vom Rat der Stadt Valtheris. Und ich weiß jetzt, welche Tür er öffnet!“  
  Grund: Der Schlüssel kommt von Runa.
- **`src/data/npcs/under.ts`**, talk_ysolde_underway · Antwort  
  alt: „Welche Tür öffnet er?“  
  neu: „Welche denn?“  
  Grund: passt zur neuen Frage
- **`src/data/npcs/under.ts`**, talk_veyra_underway · a  
  alt: „Sie hat einen alten Schlüssel gefunden und redet von nichts anderem mehr.“  
  neu: „Sie hat herausgefunden, wohin Runas Schlüssel gehört, und redet von nichts anderem mehr.“  
  Grund: wie oben
- **`src/data/story/under.ts`**, Gretas Backbuch, Seite 5  
  alt: „Er hat den Schlüssel in der Hand.“  
  neu: „Er hat einen zweiten Schlüssel in der Hand.“  
  Grund: Runas Schlüssel ging auf das Schiff. Osric muss also einen zweiten haben.
- **`src/data/regions.ts`**, undercity · desc  
  alt: „Hierher flohen die Leute, als die Toten kamen, und der Rat schloss hinter ihnen ab.“  
  neu: „Hierher flohen die Leute vor Karhaz’ Soldaten, und der Rat schloss hinter ihnen ab.“  
  Grund: So steht es bei Mira, Anselm und Greta. Die Toten kamen erst danach.
- **`src/data/npcs/under.ts`**, talk_brannoc_under · a  
  alt: „Er war so stolz darauf. Von innen bekommt man es nicht auf, hat er immer gesagt.“  
  neu: „In seinem Auftragsbuch steht stolz: „Von innen bekommt es keiner auf.““  
  Grund: Brannoc hat seinen Urgroßvater nie getroffen, er kennt ihn nur von einem Bild.
- **`src/data/npcs/under.ts`**, talk_ysolde_under · book  
  alt: „Und wisst ihr was? Damit ist es fertig! Auf der letzten Seite steht:“  
  neu: „Und wisst ihr was? Damit ist auch der zweite Band fertig! Auf der letzten Seite steht:“  
  Grund: Der erste Band ist nach Kapitel 5 fertig, am zweiten schreibt sie seither.
- **`src/data/npcs/under.ts`**, Alltagszeile danach  
  alt: „Mein Buch ist fertig! Ich habe gleich ein neues angefangen.“  
  neu: „Der zweite Band ist fertig! Ich habe gleich den dritten angefangen.“  
  Grund: wie oben
- **`src/data/npcs/under.ts`**, talk_veyra_under · tunnel  
  alt: „Sie haben Gänge gegraben, die weit unter dem Land durchführen.“  
  neu: „Sie haben Gänge gegraben, weit unter dem Land. Der längste führt nach Osten, wo die Sonne aufgeht.“  
  Grund: Übergang zu Etappe 8. Den zweiten Satz nur zeigen, wenn Etappe 8 eingeschaltet ist.

### E8 · Das Land im Morgen · Besitzer H (Zweig `claude/eclipse-h-beute`)
Reesas Wunsch ist ein guter Grund und auch ohne die anderen Etappen verständlich. Nach dem Zusammenführen sollte `talk_veyra_morningway` auf `B.osric` warten und an den Gang nach Osten anschließen; die Fassung mit den Hauptleuten (`alt` bei `links_11`) entfällt, weil die Jagd dann lange vorbei ist.

- **`src/data/npcs/morning.ts`**, talk_veyra_morningway · a  
  alt: „Ich sitze jeden Morgen hier auf meinem Stuhl und warte auf die Sonne. Aber wenn sie über die Hofmauer kommt, steht sie schon hoch am Himmel. Den Anfang verpasse ich jedes Mal.“  
  neu: „Der längste Gang aus der Unterstadt führt nach Osten, und das bringt mich auf etwas. Ich warte hier jeden Morgen auf die Sonne. Aber wenn sie über die Hofmauer kommt, habe ich den Anfang schon verpasst.“  
  Grund: Übergang aus Etappe 7.
- **`src/data/npcs/morning.ts`**, talk_ysolde_morningway · why  
  alt: „Im Burgbuch der Frostkrone steht, dass er Linn damals trotz Schnee losfahren ließ. Sie ist erfroren. Im Licht erinnert er sich daran, darum will er es dunkel haben.“  
  neu: „Im Licht erinnern sich die Toten, wer sie waren, und er will sich an etwas nicht erinnern. Was das ist, steht in keinem meiner Bücher. Vielleicht steht es in seinem.“  
  Grund: Albrecht hat es hundert Jahre lang niemandem gesagt, das ist gerade sein Geheimnis. Ysolde verrät es sonst vor dem Kampf und staunt danach: „Albrecht hat es zugegeben?“

## 4. Nur gemeldet: gesprochene Filmsätze
Nichts davon ist geändert. Widersprüche zur Geschichte habe ich nicht gefunden.
- Einzige Stelle zum Nachrechnen: Der Film zu Kapitel 4 legt alle fünf Splitter zusammen, danach gibt Reesa drei für das innere Tor mit. Das geht auf: Den vierten behält sie für das Portal (sagt sie im Gespräch), der fünfte ist ihr eigener.

## 5. Die Kapitel nach dem Ende gegen die Gesamtgeschichte
Gelesen am Text der Zweige: Frostkrone (`h-beute`), Wüste (`p-klang`), Nebelmeer (`l-pruefung`), Unterstadt (`i-leistung`), dazu das Land im Morgen. Geändert habe ich nur mein eigenes Kapitel, alles andere ist hier für die Besitzer gemeldet.

### Frostkrone · Besitzer H
- **Linns Sachen in der Winterburg:** Linn ist auf dem Weg dorthin erfroren und nie angekommen. Decke, Bilderbuch und neue Handschuhe können dort nur auf sie gewartet haben. Ein Halbsatz in `frost_things` reicht: „Für Linns Besuch lagen dort schon Decke, Buch und Handschuhe bereit.“
- **Edda und der Schlitten:** `frost_sled` sagt, Edda warte seit hundert Jahren auf einen Schlitten. In Halvars Aufzeichnungen (`data/story/frost.ts`) steht der leere große Reiseschlitten schon im Hof, und sie trägt jedes Feuer zu ihm. Besser: „Edda bringt jedes Feuer zu einem leeren Schlitten. Also bringt ihr einen, der nicht leer ist.“
- Halvar, Schlüssel, Burgbuch und der Film passen.

### Wüste · Besitzer P
- **Tarik stellt sich zweimal vor:** Im Auftrag `Tarik putzt Spiegel` begleitet man ihn, danach sagt er im Hof „Ich bin Tarik, der Lampenmacher“ (`talk_tarik`, Schritt a). Dafür braucht der Satz eine zweite Fassung, etwa „Da bin ich! Diesmal ohne Lappen, den habe ich in der Wüste verloren.“
- **Kasimir und Jorid:** passt zu ihrer Befreiung aus dem Jagdhaus. „Hundert Jahre nur Hauptleute gezeichnet“ geht auf, sie saß im Eis fest.
- Nesrin hält euch auch mit den Lampen für Diebe: passt zu ihrem ersten Satz im Kampf.

### Nebelmeer · Besitzer L
- **Wo Elskes Bruder lebte:** Das Herz sagt „Für meinen Bruder in der Stadt“, das stimmt mit Elskes Tagebuch überein („Mein Bruder will in der Stadt bleiben“). Swantjes erster Satz (`talk_swantje_falk`) sagt dagegen „einen Bruder an der Küste“. Dort „in der Stadt“ einsetzen.
- **Zahl der Feuer:** Im Kapitel brennen vor Runa alle drei, in der freien Fahrt genügen zwei. Beides ist erklärt, nur Reesas „Zwei Feuer brennen, das dritte …“ darf nicht in einer freien Fahrt erscheinen.
- Runas Versprechen, Harms Befehl, Sönkes Söhne und die neunzehn Schiffe passen.

### Unterstadt · Besitzer I
- **Runas Schlüssel fehlt in den Aufträgen:** Reesa und Ysolde erklären ihn vorher, im Kapitel öffnet ihn aber niemand. In `Dreimal kurz` oder an der großen Tür sollte er einmal vorkommen, sonst fragt man sich, wozu er gut war.
- **Reihenfolge:** Reesa sagt vor der ersten Reise schon, dass die Leute nichts mehr sehen und jeden Schritt hören. Im ersten Auftrag wird erst geklopft, um zu erfahren, ob dort jemand ist. Reesas Satz etwas vorsichtiger fassen oder das Klopfen als Antwort nehmen („dann wissen wir, wo sie sind“).
- Sechzig Leute, Wenzel, Greta und Osrics Angst passen. Brannocs Urgroßvater, von dem er nur Zeichnungen kennt, auch.

### Land im Morgen · eigenes Kapitel
- Beim Lesen berichtigt: Das Spiegelglas für Linns Zimmer hat Karhaz bestellt, nicht Nesrin. Von ihr stammt nur die Zeichnung.
- Berta war Köchin bei Karhaz, nicht bei Albrecht. Sie hat ihm damals geschrieben, darum steht sie jetzt mit Halvar und Edda im Garten.
- Bodo, Egil und Wenzel stammen aus Jagdbrett, Türen und Unterstadt und haben dort schon aufgehört.

## 6. Offen
- `l-jagd` war beim Lesen noch nicht vorhanden. Kommen dort neue Texte für das Jagdbrett dazu, sind sie hier nicht geprüft.
- Die neuen Sätze für Etappe 2 bis 8 sind am Text geprüft, nicht im Spiel, denn die Zweige gehören anderen Sitzungen.
