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

- **Faust**: offene Hand der Vorlage entfernt, dafür eine geschlossene Faust am Griff (`gripHand` in `src/render/figures/parts/grip.ts`).
- **Hand gerade**: die leere Hand folgt dem Unterarm, statt nach der Waffenachse abzuknicken.
- **Haut**: ein Hautton statt vieler Farbregeln, dadurch bleiben mehr Flächen für das Gesicht.
- **Anbau**: Zusatzknochen an die Stelle gesetzt, an der das Teil gezeichnet ist.

| Figur | Fund | Behebung | noch offen |
|---|---|---|---|
| chain_smith | heller Fleck neben der Schürze; Splitter an der Hakenspitze; Phase 2: Glut löst sich beim Schlag auf den Boden vom Hammerkopf | Farbregeln und Splittergrenze; Hakenspitze neu; Glut folgt dem Hammer | – |
| chain_father | Hände neben dem Stiel; Hammer verdeckt das Gesicht | Faust; Hammerhaltung | in einzelnen Schlägen geht der Hammer kurz vor dem Gesicht vorbei |
| npc_arnulf | geknickte Hände | Hand gerade | – |
| chain_daughter | helle Fetzen an der Schürze; Hammer vor dem Gesicht | Schürze an Hüfte und Beine gebunden (siehe „Nicht wiederholbar“); Hammerhaltung | Knitterstelle am Schürzensaum; Handschuhe der Vorlage sind offen, Rohmodell fehlt |
| npc_frauke | wie chain_daughter; geknickte Hände | Schürze ebenso; Hand gerade | Knitterstelle am Schürzensaum |
| councilman | Hände wie gebrochen; Schlüsselbund und Schloss schweben | Faust, Hand gerade; Bund liegt an der linken Seite; Anbau; Haut | – |
| npc_osric | wie councilman; Saum hing an den Zehen | Hand gerade; Bund an der Seite, Schloss nur noch beim Boss; Saum gelöst | – |
| chain_marshal | Hände offen neben Stab und Kette | Faust beidseitig; Haut | beim Gehen fällt die Kette zu einem engen Knäuel zusammen |
| chain_master | Hände offen neben den Ketten | Faust beidseitig | – |
| sol_sapper | unsaubere Farbflecken | Farbregeln | hält den Hammer mit der offenen Hand der Vorlage |
| ash_tyrant | dunkler Dorn an der Hüfte | Farbregeln, mehr Dreiecke | – |
| eclipse_heart | kein Fund | nicht geändert | – |
| cap_shield | Knie und Füße ragen beim Gehen durch das Tor | Tor rückt vor und kippt unten nach vorn; Haut | in der tiefen Hocke des Torschlags ist kurz ein Knie zu sehen; rechte Hand offen, sie trägt dort nichts |
| cap_chainer | Schellen schweben neben dem Körper | Schellen am Gürtel, Anbau; Haut | – |
| fleet_captain | Hand neben dem Säbel | Faust, Hand gerade; Haut | **im Taumeln stößt hinten ein Stiefel durch den Mantel** |
| fog_ringer | Hand neben dem Klöppel; Seil steht ab; Salzkristalle neben der Schulter | Faust, Hand gerade; Seil als Knoten; Kristalle an der Schulter; Haut | – |
| light_keeper | Hand neben dem Stab | Faust, Hand gerade; Haut | – |
| net_master | Laterne neben ihrem Haken; Hand offen | Anbau; Faust, Hand gerade; Haut | – |
| wreck_bosun | Hände neben der Axt | Faust beidseitig; Haut | – |
| drowned_oracle | Augenkranz neben dem Gestell | Anbau | – |
| high_priest | Gewand in Taumeln und Sturz unruhig | Gewand nicht mehr an die Rockketten gebunden; Faust, Hand gerade | – |
| boat_warden | Hände neben der Harpune | Faust beidseitig; Haut | **beim Wurf stößt hinten die Hose durch den Mantel** |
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
| cloth_weaver | Webrahmen versetzt; Hand offen | Anbau; Faust, Hand gerade; Haut | spitze Falte an der linken Schulter; im Taumeln von hinten Stiefel im Rock |
| twin_image, cap_twins | Hände offen; Maske steht ab; Flecken an den Stiefeln | Faust beidseitig; Maske enger; Farbregeln | – |
| archive_warden | überlange Ärmel ragen quer durch den Körper; Splitter | Ärmel gekürzt, Splitter entfernt; Faust, Hand gerade | – |
| cap_surgeon | Traggestell und Tasche versetzt; Hände offen | Anbau; Faust beidseitig; Haut | – |
| belfry_warden | Glocke versetzt; Hand offen | Anbau; Faust; Haut | – |
| mill_warden | Hand neben der Kette | Faust; Haut | – |
| kiln_warden | Kesseldeckel und Flammen versetzt; Hand offen | Anbau; Faust, Hand gerade; Haut | – |
| forge_warden | Hände neben Kette und Hammer | Faust beidseitig; Haut | – |
| cap_banner | Hand neben der Fahnenstange | Faust | – |
| cap_drummer | Schellenbaum versetzt; Hände offen | Anbau; Faust beidseitig | – |
| cap_powder | Lunten versetzt; Phase 2: Brille nicht auf den Augen | Anbau; Brille auf den Augen; Faust, Hand gerade | – |
| cap_watcher | Hände neben der Armbrust | Faust beidseitig; Farbregeln | – |

## Fehler in gemeinsamem Code (nicht angefasst)

Diese Punkte sollten sofort an die koordinierende Sitzung gehen. Das Senden wurde abgelehnt, sie sind dort also **nicht angekommen**.

1. **Geknickte Handgelenke** – `src/render/figures/anim/biped.ts`, `solveArm`, Zweig `mode === 'grip'`: Die Hand richtet sich nur nach der Waffenachse und knickt bis 90° gegen den Unterarm ab. Vorschlag (nicht erprobt): Handdrehung weich auf 50–60° begrenzen, Waffendrehung unverändert lassen. Ohne gemeinsamen Code hilft je Figur `opts.handL/handR: 'up'` für leere Hände. In Verbindung mit beidhändigem Griff springt die Hand damit; dann bei `grip` bleiben und `dL` anpassen.
2. **Schwebende Anbauteile** – `tools/modelle/anpassung.ts`, etwa Zeile 120: Der Abstand verschachtelter Knochen (`x_…` unter `x_…`, Ketten daran) wird mit dem Rumpfmaß skaliert, die gezeichnete Form aber nur verschoben. Laternen, Glocken und Schlüssel liegen dadurch bis zu 49 cm daneben. Hier 14 Figuren, je Figur über `pose.joints` umgangen; andere Figuren vermutlich auch betroffen.
3. **Offene Hände der Modelle** – Waffen stecken neben gestreckten Fingern. `gripHand` lässt sich für andere Figuren übernehmen.
4. **Kinder der Waffe am Boden** – Wird eine Waffe über den Boden gehoben, folgen Zusatzknochen an ihr nicht (Glut des Kettenschmieds). Abhilfe je Figur: `S.follow(knochen)` am Anfang von `extra`.

## Rohmodelle

- Abweichende Nummern gegenüber dem Auftrag; mit diesen Dateien entsteht der bisherige Stand bytegleich: `cap_drummer_3`, `cap_powder_2`, `cap_quarter_2`, `cap_twins_2` (auch twin_image), `cap_watcher_2`.
- chain_father und npc_arnulf aus `npc_arnulf_1`: 26 bis 124 Bytes Unterschied zum bisherigen Stand, im Bild gleich.
- npc_osric und cap_chainer: Herkunft nicht bytegleich nachgewiesen.
- **chain_daughter / npc_frauke:** Die passende Datei fehlt im Briefkasten; `chain_daughter_1` ist ein anderes Modell (Kopftuch).

**Nicht wiederholbar:** Bei chain_daughter und npc_frauke sind die Gewichte der Schürze direkt in den fertigen `.bin`-Dateien von den Schurzketten auf Hüfte und Beine verteilt. Eine neue Umwandlung aus den Angaben stellt den alten Fehler wieder her.

## Geprüft

Im Bild angesehen, nach der letzten Änderung der jeweiligen Modelldatei:

- alle 46 nah von drei Seiten und einmal schräg von oben (etwa 55°);
- alle 46: Gehen, Laufen, Treffer, Taumeln, Tod von vorn; Gehen, erster Angriff, Taumeln, Tod von hinten;
- die ersten sechs Angriffe jeder Figur in Phase 2, bei den fünf Bossen mit dritter Phase auch die letzten sechs in Phase 3.

Je Bewegung sechs Einzelbilder, überwiegend verkleinert. Kleine oder sehr kurze Fehler können übersehen sein.

## Ungeprüft

- das laufende Spiel (Kampf, Handyformat); alle Bilder stammen aus einer Prüfseite;
- die Nahstufen (`imported/close`) im Bild;
- Bosse mit mehr als sechs Angriffen: die übrigen Angriffe in Phase 2, bei Dreiphasen-Bossen die nicht genannten in Phase 3;
- Angriffe von hinten außer dem ersten, Phase 2 und 3 von hinten.

## Tests

- `npx tsc --noEmit` ohne Fehler, `tests/figures` 973/973, `tests/modelle` 228/228.
- CI auf b11070b: alles grün bis auf `tests/render.leaks.test.ts` („Beute am Boden“). Derselbe Test war schon auf dem Ausgangsstand 47d0911 rot. Der vorhandene Fix 0bdf178 (lädt die Modelldateien vorab) ist unverändert übernommen.
