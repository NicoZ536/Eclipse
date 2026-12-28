# Figuren: Bosse, Wächter, Hauptleute, Zwischenbosse

42 Figuren und vier zugehörige Bewohner (Frauke, Arnulf, Albrecht, Osric). Nur Aussehen: `src/sim` und `src/data` sind unverändert.

Vorher/nachher je Gruppe:
[Kettenschmiede und Rat](figuren-bosse/1-kettenschmiede-rat.jpg) ·
[Ketten und Tor](figuren-bosse/2-ketten-tor.jpg) ·
[Küste](figuren-bosse/3-kueste.jpg) ·
[Wald und Schnee](figuren-bosse/4-wald-schnee.jpg) ·
[Stadt](figuren-bosse/5-stadt.jpg) ·
[Wacht und Handwerk](figuren-bosse/6-wacht-handwerk.jpg)

## Tabelle

Kürzel in der Spalte „Behebung“:

- **Faust**: Hand der Vorlage um den Griff geschlossen (`tools/modelle/haende.mjs` der Leitung). Meine eigenen gezeichneten Fäuste sind dafür zurückgebaut.
- **Hand gerade**: die leere Hand folgt dem Unterarm, statt nach der Waffenachse abzuknicken (zentral in `anim/biped.ts`, von der Leitung).
- **Haut**: ein Hautton statt vieler Farbregeln, dadurch bleiben mehr Flächen für das Gesicht.
- **Anbau**: Zusatzknochen an die Stelle gesetzt, an der das Teil gezeichnet ist.

| Figur | Fund | Behebung | noch offen |
|---|---|---|---|
| chain_smith | heller Fleck neben der Schürze; Splitter an der Hakenspitze; Phase 2: Glut löst sich beim Schlag auf den Boden vom Hammerkopf | Farbregeln und Splittergrenze; Hakenspitze neu; Glut folgt dem Hammer | – |
| chain_father | Hände neben dem Stiel; Hammer verdeckt das Gesicht | Faust; Hammerhaltung | in einzelnen Schlägen geht der Hammer kurz vor dem Gesicht vorbei |
| npc_arnulf | geknickte Hände | Hand gerade | – |
| chain_daughter | helle Fetzen an der Schürze; Hammer vor dem Gesicht | Schürze an Hüfte und Beine gebunden (siehe „Nicht wiederholbar“); Hammerhaltung | Knitterstelle am Schürzensaum; Rohmodell fehlt |
| npc_frauke | wie chain_daughter; geknickte Hände | Schürze ebenso; Hand gerade | Knitterstelle am Schürzensaum |
| councilman | Hände wie gebrochen; Schlüsselbund und Schloss schweben | Faust, Hand gerade; Bund liegt an der linken Seite; Anbau; Haut | – |
| npc_osric | wie councilman; Saum hing an den Zehen | Hand gerade; Bund an der Seite, Schloss nur noch beim Boss; Saum gelöst | – |
| chain_marshal | Hände offen neben Stab und Kette; Kette fällt beim Gehen zu einem Knäuel zusammen | Faust beidseitig; Haut; Kette zieht wirklich nach und liegt im Gehen hinter ihm | – |
| chain_master | Hände offen neben den Ketten | Faust beidseitig | – |
| sol_sapper | unsaubere Farbflecken; offene Hand am Hammer | Farbregeln; Faust beidseitig | – |
| ash_tyrant | dunkler Dorn an der Hüfte | Farbregeln, mehr Dreiecke | – |
| eclipse_heart | kein Fund | nur Hautgewichte neu entspannt | – |
| cap_shield | Knie und Füße ragen beim Gehen durch das Tor | Tor rückt vor und kippt unten nach vorn; Haut | in der tiefen Hocke des Torschlags ist kurz ein Knie zu sehen |
| cap_chainer | Schellen schweben neben dem Körper; Ketten zogen nicht nach | Schellen am Gürtel, Anbau; Haut; Ketten ziehen nach | – |
| fleet_captain | Hand neben dem Säbel; Beine stoßen hinten durch den Mantel | Faust, Hand gerade; Haut; loser Splitter an der linken Hand entfernt; Mantel hängt an seinen Tuchketten und weicht den Beinen aus, Kniebeuge und Rückschritt kürzer | beim vollen Lauf ist hinten am Saum noch kurz ein Stiefel zu sehen |
| fog_ringer | Hand neben dem Klöppel; Seil steht ab; Salzkristalle neben der Schulter | Faust, Hand gerade; Seil als Knoten; Kristalle an der Schulter; Haut | – |
| light_keeper | Hand neben dem Stab | Faust, Hand gerade; Haut | – |
| net_master | Laterne neben ihrem Haken; Hand offen | Anbau; Faust, Hand gerade; Haut | – |
| wreck_bosun | Hände neben der Axt | Faust beidseitig; Haut | – |
| drowned_oracle | Augenkranz neben dem Gestell | Anbau | – |
| high_priest | Gewand in Taumeln und Sturz unruhig | Gewand nicht mehr an die Rockketten gebunden; rechts gezeichnete Faust (`parts/grip.ts`), weil `haende.mjs` diese Hand nicht schließen kann | – |
| boat_warden | Hände neben der Harpune; Hose stößt beim Wurf durch den Mantel | Faust beidseitig; Haut; Mantel ebenso, Ausholen weniger tief und verdreht | beim Ausholen zwei kleine Hosenflecken im Mantelrücken |
| hollow_stag | Leuchtrisse liegen neben dem Leib | Risse enger, mehr Dreiecke | – |
| frost_nurse | Hand neben dem Laternenstab | Faust | – |
| snow_warden | Eiszapfen und Laterne versetzt; Flecken; Hände offen | Anbau; Farbregeln; Faust beidseitig | – |
| lodge_warden | Fallen und Laterne schweben | Anbau; Faust, Hand gerade; Haut | – |
| bath_warden | Hände neben Kelle und Eimer | Faust beidseitig; Haut | – |
| cap_ferryman | Hände neben Stange und Anker | Faust beidseitig; Haut | – |
| cap_houndmaster | Kamm schwebt über dem Kopf; Hände offen | Kamm tiefer; Faust beidseitig; Haut | – |
| cap_quarter | viele Anbauteile, Mütze sitzt in der Stirn; Hände offen | Mützen höher; Faust beidseitig; Haut | dunkle Zacken im Mantel sind gewollte Flicken |
| house_steward | Vorhangstange und Bund versetzt; geknickte Hände | Anbau; Hand gerade | – |
| npc_albrecht | geknickte Hände | Hand gerade (gemeinsamer Bauplan mit house_steward) | – |
| town_crier | Hände neben Stab und Blatt | Faust beidseitig; Haut | – |
| cloth_weaver | Webrahmen versetzt; Hand offen; Stiefel stoßen im Taumeln durch den Rock | Anbau; Faust, Hand gerade; Haut; Füße bleiben im Sitzen unter dem Rock | spitze Falte an der linken Schulter |
| twin_image, cap_twins | Hände offen; Maske steht ab; Flecken an den Stiefeln | Faust beidseitig; Maske enger; Farbregeln | – |
| archive_warden | überlange Ärmel ragen quer durch den Körper; Splitter | Ärmel gekürzt, Splitter entfernt; Faust, Hand gerade | – |
| cap_surgeon | Traggestell und Tasche versetzt; Hände offen | Anbau; Faust beidseitig; Haut | – |
| belfry_warden | Glocke versetzt; Hand offen | Anbau; Faust; Haut | – |
| mill_warden | Hand neben der Kette | Faust; Haut | – |
| kiln_warden | Kesseldeckel und Flammen versetzt; Hand offen | Anbau; Faust, Hand gerade; Haut | – |
| forge_warden | Hände neben Kette und Hammer; Kette zog nicht nach | Faust beidseitig; Haut; Kette zieht nach | – |
| cap_banner | Hand neben der Fahnenstange | Faust | – |
| cap_drummer | Schellenbaum versetzt; Hände offen | Anbau; Faust beidseitig | – |
| cap_powder | Lunten versetzt; Phase 2: Brille nicht auf den Augen | Anbau; Brille auf den Augen; Faust, Hand gerade | – |
| cap_watcher | Hände neben der Armbrust | Faust beidseitig; Farbregeln | – |

## Gemeinsamer Code

Auf Bitte der Leitung zentral behoben:

1. **Schwebende Anbauteile** (`tools/modelle/anpassung.ts`): Teile an bewegten Teilen (`x_…` unter `x_…`, Ketten daran) behalten jetzt ihren Abstand aus dem Bauplan, statt mit dem Rumpf zu wachsen. Test in `tests/modelle.skelett.test.ts`. Das wirkt erst bei einer **neuen Umwandlung**: Figuren anderer Sitzungen mit schwebenden Teilen müssen neu umgewandelt werden. Meine `pose.joints` bleiben, sie ergeben dasselbe Bild.
2. **Teile an der Waffe** (`anim/biped.ts`, `restHead` in `bosses_b_parts.ts`): Wird die Waffe am Boden angehoben oder gedreht, gehen alle Knochen an ihr mit, auch über mehrere Stufen. Test: `tests/figures.waffe.boden.test.ts`.
3. **Nachziehende Ketten** (`Strand` in `wardens_b_kit.ts`): Die Glieder standen zu Beginn jedes Bildes wieder in Ruhelage, das Nachziehen begann also immer von vorn. Der Strang merkt sich seine Lage jetzt selbst. Betrifft Kettenführer, Schmiedewächterin und Kettner.

Offen: `haende.mjs` kann die rechte Hand des Oberpriesters nicht schließen („so dick wie breit“). Nur er behält darum die gezeichnete Faust aus `parts/grip.ts` samt `drop`-Kasten.

Auf Hinweis der Leitung sind Knochen gezeichneter Gegenstände in elf Angaben unter `without` aufgenommen (Puppen, Trommel, Joch, Kiepe, Brille, Helm, Fell, Maske, Visier, Fernrohr, Lampe). Der Körper hängt nicht mehr an ihnen.

## Rohmodelle

- Abweichende Nummern gegenüber dem Auftrag; mit diesen Dateien entsteht der Stand vor dieser Arbeit bytegleich: `cap_drummer_3`, `cap_powder_2`, `cap_quarter_2`, `cap_twins_2` (auch twin_image), `cap_watcher_2`.
- chain_father und npc_arnulf aus `npc_arnulf_1`: 26 bis 124 Bytes Unterschied zum bisherigen Stand, im Bild gleich.
- npc_osric und cap_chainer: Herkunft nicht bytegleich nachgewiesen.
- **chain_daughter / npc_frauke:** Die passende Datei fehlt im Briefkasten; `chain_daughter_1` ist ein anderes Modell (Kopftuch).

**Nicht wiederholbar:** Bei chain_daughter und npc_frauke sind die Gewichte der Schürze direkt in den fertigen `.bin`-Dateien von den Schurzketten auf Hüfte und Beine verteilt. Eine neue Umwandlung aus den Angaben stellt den alten Fehler wieder her.

## Geprüft

Im Bild angesehen, nach der letzten Änderung der jeweiligen Modelldatei:

- alle 46 nah von drei Seiten und einmal schräg von oben (etwa 55°);
- alle 46: Gehen, Laufen, Treffer, Taumeln, Tod von vorn (die Beinarbeit von hinten beim Laufen nur bei fleet_captain und boat_warden); Gehen, erster Angriff, Taumeln, Tod von hinten;
- die ersten sechs Angriffe jeder Figur in Phase 2, bei den fünf Bossen mit dritter Phase auch die letzten sechs in Phase 3.

Je Bewegung sechs Einzelbilder, überwiegend verkleinert. Kleine oder sehr kurze Fehler können übersehen sein.

## Ungeprüft

- das laufende Spiel (Kampf, Handyformat); alle Bilder stammen aus einer Prüfseite;
- die Nahstufen (`imported/close`) im Bild;
- Bosse mit mehr als sechs Angriffen: die übrigen Angriffe in Phase 2, bei Dreiphasen-Bossen die nicht genannten in Phase 3;
- Angriffe von hinten außer dem ersten, Phase 2 und 3 von hinten.

## Tests

- `npx tsc --noEmit` ohne Fehler.
- `tests/figures*`, `tests/modelle*` und `tests/render.leaks.test.ts` im letzten vollen Lauf: 1269 von 1270 grün.
- **Wackelig, nicht aus diesem Zweig:** `tests/figures.guests.test.ts` („Finn hält die Hand seiner Großmutter“) hängt vom Zufall ab. Auf dem Stand der Leitung b12aff72 war er in 5 von 8 Läufen rot, hier in 1 von 8. Erlaubt sind 9 cm Abstand, gemessen bis 11,6 cm. Vermutlich hat sich mit den zentral geschlossenen Händen die Handmitte verschoben. Die Figur gehört einer anderen Sitzung, darum hier nicht geändert.

## Bewegungsdurchgang

Jede Figur einzeln im Spielstil angesehen: Stand, Lauf, **alle** Fähigkeiten, Zustände, Taumeln und Tod, je vier Bilder aus vier Richtungen (vorn, Seite, hinten, schräg), dazu beide Hände in Nahaufnahme aus drei Richtungen. Bosse, Wärter, Hauptleute und Zwischenbosse zusätzlich in Phase 2 und 3 (Stand, Phasenwechsel, Lauf) aus vier Richtungen. „Bild und Prüfung“: nach der Änderung erneut angesehen. „Prüfung“: durch `tests/figures.alle.*` abgedeckt, das jede Figur mit echtem Modell durch alle Bewegungen, Fähigkeiten und Phasen misst (Sprünge, Gelenke, Füße, Griffe, Waffe im Leib).

Zentral behoben und bei allen Figuren wirksam: Die zweite Hand liegt am Schaft, statt daneben. Hände, Schilde und Waffen bleiben über dem Boden und außerhalb des eigenen Leibs. Handgelenk, Ellbogen und Knie haben Grenzen.

| Figur | Fund | behoben | nachgeprüft |
|---|---|---|---|
| `archive_warden` | Spalt zwischen Kapuze und Hut, Ärmel innen durchsichtig | dunkle Füllung im Hut, Innenseite für die Ärmel | Bild und Prüfung |
| `ash_tyrant` | kein Fund | – | Prüfung |
| `bath_warden` | Kelle und Eimer lagen im Tod im Leib | eigene Haltung im Tod | Bild und Prüfung |
| `belfry_warden` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `boat_warden` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`), Gewichte beider Schichten angeglichen | Bild und Prüfung |
| `cap_banner` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `cap_chainer` | gesprengte Schellen an den Kettenenden innen durchsichtig | voller Bügel statt Blechstreifen | Bild und Prüfung |
| `cap_drummer` | kein Fund | – | Prüfung |
| `cap_ferryman` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `cap_houndmaster` | kein Fund | – | Prüfung |
| `cap_powder` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `cap_quarter` | Unterkleid stieß in Bewegung durch das Kleid; Phase 2: Zeichen der Fuchsjacke stachen durch den Pelz | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`); Zeichen unter einem zweiten Pelz verborgen | Bild und Prüfung |
| `cap_shield` | Unterkleid stieß in Bewegung durch das Kleid; Knie in tiefer Hocke am Tor | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`); das Tor weicht im Benommensein aus | Bild und Prüfung |
| `cap_surgeon` | kein Fund | – | Prüfung |
| `cap_twins` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `cap_watcher` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `chain_daughter` | kein Fund | – | Prüfung |
| `chain_father` | kein Fund | – | Prüfung |
| `chain_marshal` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`), Gewichte angeglichen | Bild und Prüfung |
| `chain_master` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `chain_smith` | kein Fund | – | Prüfung |
| `cloth_weaver` | Unterkleid stieß in Bewegung durch das Kleid; Schiffchen im Rock; Falte an der linken Schulter | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`); `opts.skirt`; die Falte liegt unter dem Tragriemen und stört im Spielabstand nicht | Bild und Prüfung |
| `councilman` | kein Fund | – | Prüfung |
| `drowned_oracle` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `eclipse_heart` | kein Fund | – | Prüfung |
| `fallen_guardian` | kein Fund | – | Prüfung |
| `fleet_captain` | Stiefel im Lauf durch den Mantel | kürzerer Schritt, weniger Anfersen; verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `fog_ringer` | kein Fund | – | Prüfung |
| `forge_warden` | Unterkleid stieß in Bewegung durch das Kleid; im Lauf fehlte ein Stück Bein (Fehler dieses Durchgangs) | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`); das Bein bleibt jetzt stehen | Bild und Prüfung |
| `frost_nurse` | Stab steckte im weiten Rock | Waffe weicht dem Rock aus (`opts.skirt`) | Bild und Prüfung |
| `high_priest` | kein Fund | – | Prüfung |
| `hollow_stag` | schwarze Dreiecke am Leib; Hufe im Boden | Umriss der Spielansicht aus der richtigen Stufe; geducktes Tier kniet | Bild und Prüfung |
| `house_steward` | linke Hand zu hoch am Vorhang | Haltung angepasst | Bild und Prüfung |
| `kiln_warden` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `light_keeper` | Unterkleid stieß in Bewegung durch das Kleid; Loch im Rücken (Fehler dieses Durchgangs) | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`); Rücken wieder geschlossen | Bild und Prüfung |
| `lodge_warden` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `mill_warden` | kein Fund | – | Prüfung |
| `mirror_image` | kein Fund | – | Prüfung |
| `net_master` | kein Fund | – | Prüfung |
| `snow_warden` | kein Fund | – | Prüfung |
| `sol_sapper` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `town_crier` | Beine und im Straucheln der Stab durch den Umhang; Glocke von unten offen | Umhang weicht den Beinen aus; er stützt sich auf den Stab; Boden in der Glocke | Bild und Prüfung |
| `twin_image` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |
| `wreck_bosun` | Unterkleid stieß in Bewegung durch das Kleid | verdeckte Stellen entfernt oder eingerückt (`bedecken.mjs`) | Bild und Prüfung |

### Fähigkeiten in Phase 2 und 3

Nachgeholt: alle Fähigkeiten in Phase 2 und, bei `ash_tyrant`, `drowned_oracle`, `eclipse_heart`, `hollow_stag`, `fallen_guardian` und `frost_nurse`, auch in Phase 3, je vier Bilder aus vier Richtungen. Behoben:

- `house_steward`: feine Risse im Vorhang. Ursache war die Vereinfachung der Netze (`core/lod.ts`): Punkte einer Zelle lagen am selben Ort, hingen aber an verschiedenen Knochen. Betraf auch andere Figuren; geprüft in `tests/figures.lod.test.ts`.
- `cap_quarter`: In Phase 2 stach die Fuchsjacke hinten durch den Ochsenpelz; er sitzt jetzt weiter.
- `cap_watcher`: Beim Kolbenstoß ging der linke Arm durch den Umhang; die Hand bleibt jetzt vor dem Leib.

### Offen

- `chain_daughter`: Knitterstelle am Schürzensaum. Das passende Rohmodell fehlt, die Datei darf nicht neu umgewandelt werden.
- `chain_father`: In einzelnen Schlägen geht der Hammer kurz vor dem Gesicht vorbei. Das gehört zum Überkopfschlag und bleibt.
- `high_priest`: behält rechts die gezeichnete Faust (`parts/grip.ts`); sie umschließt den Stab.
- Das laufende Spiel im Kampf ist nicht geprüft; alle Bilder stammen aus der Prüfseite.
