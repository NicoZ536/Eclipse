# Figurenreste: letzte sichtbare Fehler an Gesichtern, Kleidung, Händen und Geräten

Auftrag: die bekannten Restmängel an Figuren im vergrößerten Bild nachweisen, beheben und nachprüfen, danach alle Figuren in Lauf, schwerem Schlag und Sturz von vier Seiten durchsehen. Stil und Aussehen bleiben.

**Ergebnis:** Alle Punkte der Liste sind behoben oder als gewollt belegt; drei kleine Reste stehen unter „Offen“. Die eigene Durchsicht brachte vier weitere Fehler, darunter einen, der viele Figuren zugleich betraf (schwarze Häute zwischen Hand und Leib).

![links vorher, rechts nachher](figuren-reste.jpg)

## Gesichter

| Punkt | Ursache | Lösung | Beleg | offen |
|---|---|---|---|---|
| alle: heller Spalt beim Lidschlag | Die Winkel des Lids lagen vor der Haut, der Rand schloss nicht bis zum Unterlid | `closeLids` schmiegt die Winkel an die Haut und zieht den Rand tiefer; 53 Spiel- und 29 Nahdateien (`nachbessern.mjs --lider`); Haut und Lidweg siehe unten | halb und ganz geschlossen aus drei Winkeln; `figures.blick` grün | – |
| c_arcanist, Brauenende | rötliches Endstück, Braue stand über der Schläfe vor | Braue läuft flach und in gleicher Farbe aus (`fade`, `lift` in `fineface.ts`) | Bogen | – |
| npc_albrecht, Pünktchen | gelbliche Tränensäcke, Knick auf der Wange, verwischte Mundpunkte | Farbinseln umgefärbt, Wange geglättet, Mund neu an die Kieferknochen gebunden | Bogen | – |
| npc_woodcutter2, Fleck | ungleiche Punktierung einzelner Dreiecke | `dotted`: benachbarte Flächen gleicher Farbe erhalten dieselbe Punktierung | Bogen | – |
| npc_guest_boathouse, graue Splitter | Zahnflächen durchstießen beim Sprechen die Lippe | `bite` und `corner`: Zahnreihe liegt hinter der Lippe, Winkel eingezogen | Bogen, sprechend | – |
| Kind, Mundwinkel; Gunnar (npc_onno), Zahnkante | wie zuvor | wie zuvor | Bogen, lächelnd | Gunnar: Rest unter einem Millimeter, nur in stärkster Vergrößerung sichtbar |
| Hirte, Punkt | dunkles Einzeldreieck am Bartrand | umgefärbt | Bogen | – |
| chain_master, heller Bartfleck | – | keine Änderung | Die Figur hat eine leere Kapuze, weder Gesicht noch Bart. Aus keinem Blickwinkel ein heller Fleck | gegenstandslos |
| Kettenmarschall, linke Braue | Braue durch Farbinsel zerteilt | Insel umgefärbt, Braue geschlossen | Bogen | – |
| mill_warden, grünlicher Fleck | grüne Dreiecke der Mütze im Schnurrbart | umgefärbt | Bogen | – |

### Lider im zweiten Durchgang

Der erste Durchgang schloss nur den Spalt. Vergrößert blieben geschlossene und halb geschlossene Lider fremde Plättchen im Gesicht (Hinweis der Leitung zu Corvin, Bootshausgast und Schäfergast; betroffen waren alle rund 55 gezeichneten Gesichter).

| Punkt | Ursache | Lösung | offen |
|---|---|---|---|
| lange senkrechte Striche statt Punktierung | Das offene Lid ist auf wenige Millimeter gefaltet; beim Schließen dehnte sich die Punktierung mit. Außerdem gehörte sein Strichfeld oft zu einer fremden Achse (Hutkrempe) | `src/render/imported/lids.ts`: Die Strichlage rechnet dort, wo das Lid geschlossen liegt, in derselben Dichte wie die Wange. Ist die Haut gestrichelt, laufen ihre Striche weiter | – |
| Lid heller, rötlicher oder ohne Schatten | eigener Farbton und Richtung des gefalteten Streifens | Farbe, Richtung und Helligkeit kommen aus der Haut rund ums Auge | – |
| orange Lider bei vier Gästen (bath, chainforge, kiln, lodge) | Der Bauplan tönte die Haut, die Lider aber nicht | `livevisage.ts` nimmt denselben Hautton wie der Schädel | – |
| Lid steht im Profil vor dem Gesicht (Corvin bis 1 cm) | gerader Lidweg, der halb offen vor der Iris bleiben muss | `lidweg.mjs` rechnet je Figur Vorschub und Rücksinken (`lidWay` im Dateikopf); Falte und Augenfassung sinken in die Haut | bei Berta liegt das ganze Auge etwas vor der Höhle, im reinen Profil sichtbar |
| dunkler Fleck in Lidmitte (Swantje, Talla, Maera) | Schatten aus der gefalteten Lage | Lid im Bauplan heller gerechnet | – |
| Schäfergast und Corvin: Lippen vor dem Bart | ebene Mundfläche über gewölbtem Bart | `inset`: Mitte des Munds 8 bzw. 6 mm eingelassen, der Bart darunter weicht | im reinen Profil steht die Lippe des Schäfers noch einen Hauch vor |
| Berta: Gesicht halb gestrichelt, halb punktiert | gemischte Flächen gleicher Farbe | `dotted` | – |

Beleg: alle 68 Köpfe mit beweglichen Lidern halb und ganz geschlossen aus drei Winkeln (−0,9 / 0 / 0,9), Corvin, Berta, Gunnar und Schäfergast zusätzlich im Profil. `figures.blick` unverändert grün; neu ist `tests/modelle.lider.test.ts`. npc_veyra ist unverändert.

Nebenfund: Der Schritt `entspannen` hatte bei rund 30 Figuren die Knochenanteile gezeichneter Münder verwischt. Die Züge sind neu gebunden (`rebindFace`), das Werkzeug lässt sie jetzt in Ruhe.

## Kleidung und Körper

| Punkt | Ursache | Lösung | Beleg | offen |
|---|---|---|---|---|
| bath_warden, Schuh am Saum | Schritt weiter als der Rock | Schrittweite 0,8 → 0,66, Hub 0,9 → 0,7 | Laufbogen, acht Bilder | Fußspitzen unter dem Saum sind gewollt |
| boat_warden, Hose am Knie, Flecken | Schenkel dicker als der Platz unter dem Mantel | Beine schlanker (`thin`), Mantel hält mehr Abstand | Lauf und Hieb | – |
| high_priest, Ärmelzipfel im Sturz | rosa Innenflächen des Ärmels unter dem Kragen | in Mantelfarbe umgefärbt, Datei nicht neu umgewandelt | Sturzbogen | – |
| cap_ferryman, Zöpfe gedämpft | Kette zu steif | Steife, Schwere und Dämpfung neu | Lauf | – |
| cap_quarter, Pelze | Säume hingen starr am Rumpf | Säume pendeln mit Feder nach | Lauf und Hieb von zwei Seiten | – |
| Müller, dünner Strich | Zierstreifen des Sacks lag nicht auf der Fläche | Streifen folgt der Sackfläche | Nahbild | – |
| sol_hook, orange Flecken | Farbinseln im Rock | umgefärbt | Lauf | – |
| sol_medic, Schlitz | Knie stieß durch den Rock | Rock weicht weiter aus (`berth`), Beine schlanker | Lauf in 12 Bildern | – |
| scarecrow, helle Risse | harter Knick der Gewichte zwischen Ärmel und Rücken | Gewichte geglättet (`ease`) | schwerer Schlag, Bild 2 und 3 | goldene Kanten sind das gewollte Kantenlicht |
| npc_ysolde, Dutt | schwebte über dem Haar | sitzt auf | Nahbild | – |
| npc_talla, Haarnaht | grobe Kopfschale ließ die Haut durch | feinere Schale, Ansatz überlappt | Nahbild | – |
| c_hunter, Stulpen | lose Splitter an den Händen | entfernt | Nahbild | – |
| Corvin, Zacken am Oberarm; Maera, Splitter | harte Gewichte; fremde Farbinseln | `ease`; umgefärbt | Nahbild | – |
| Fernstufe ohne Beine | Vereinfachung ließ die Beine unter dem Rock weg | `footing` setzt sie aus der mittleren Stufe wieder ein: mill, boat, lodge, snow_warden, shadeling | Fernstufe im Bild | – |

## Hände und Geräte

| Punkt | Ursache | Lösung | Beleg | offen |
|---|---|---|---|---|
| tunnel_digger, linke Hand | Griffmitte lag am Handballen | Griffmitte in die Faust gelegt (`grip`) | Lauf und Hieb | – |
| beam_carrier, offene Hände | Balken lag über den Fäusten | Balken liegt darunter in den Händen | Ruhe, Lauf, Hieb | – |
| cave_bat | Flügelansatz riss von den Schultern | gleitender Übergang Leib–Flügel (`root`, `span`) | Ruhe, Lauf, Hieb | – |
| lamp_moth | – | keine Änderung | Messung findet kein loses Teil, der Pelz ist geschlossen; die hellen Stellen sind Kantenlicht | gegenstandslos |
| Handschuhe mit Schwebeteilen | abgerissene Splitter | an 22 Handschuh- und Armstücken Splitter bis 16 Dreiecke entfernt, Gepäckzeichen neu gerechnet | Messung vorher/nachher | größere Innenteile bleiben, sie sitzen getragen an |
| w_soulstaff_wreath im Sturz | dicker Dornenkopf | keine Änderung | gemessen 9–12 cm in Bein und Gewand (Grenze des Tests 16, im Rumpf 10); andere Seelenstäbe 6–9 cm | siehe „Nachtrag“ |
| Sprengmeisterin, Doppelbrille | zweite Brille für Phase 2 lag über der ersten | nur noch eine Brille; ihre Gläser glühen in Phase 2 | Bild beider Phasen | – |

## Eigene Durchsicht

Alle 186 Figuren in Lauf, schwerem Schlag und Sturz, jede Bewegung in vier Bildern aus vier Richtungen.

| Fund | Ursache | Lösung |
|---|---|---|
| Schwarze Häute zwischen Hand und Leib, am stärksten bei film_linn | Beim Vereinfachen wuchsen Hände, die in Ruhe am Kleid liegen, in den groben Stufen mit dem Leib zusammen. Aus einer groben Stufe entsteht auch die Umrisslinie, deshalb spannte sich beim Heben des Arms eine schwarze Haut | neues Werkzeug `stege.mjs`: Die fremde Ecke rückt auf den nächsten Punkt der eigenen Seite, die Fläche bleibt geschlossen. Rund 100 Dateien; `rueckseiten.mjs` ruft den Schritt selbst auf, `tests/modelle.stege.test.ts` wacht darüber |
| sol_crossbow: Stiefel sticht beim Hocken und im Sturz durch den Rock | Rock wich dem Fuß zu wenig aus, Schaft und Fuß waren breit | `berth`, Stiefel unter dem Rock schlanker (`thin`) |
| rime_walker: Knie sticht im Lauf durch den Mantel | wie zuvor | `berth` |
| npc_talla: gefütterte Schulter stieß hinten durch den Halbmantel | Schulter dicker als der Mantelsitz | `shift`, hinten und oben am Grat |
| schwebende Einzeldreiecke an zehn Figuren | Reste des Zuschnitts | `stray` |

Geprüft und richtig: raven_hunter hält den Speer in der Faust, das Geweih des soulcaller sitzt am Schultergestell, die Laterne des Händlers hängt am Haken.

## Neue Angaben der Werkzeuge

- `nachbessern.mjs`: `--lider`, dazu die Felder `dotted`, `bite`/`corner`, `thin`, `shift`, `berth`, `root`/`span`, `grip`, `inset`, `stray`, `footing` (jeweils am Werkzeug beschrieben).
- `lidweg.mjs [name …] [--messen]`: Lidweg gezeichneter Gesichter; nach jedem neuen Zeichnen der Augen und nach `rueckseiten.mjs` aufrufen.
- `stege.mjs [name …] [--messen]`: trennt Stege. Ausgenommen (`KEEP` in `steg.ts`): lodge_warden, belfry_warden; zerlegte Figuren überspringt das Werkzeug. In Spieldateien trennt es nur Arme vom Leib, weil die groben Stufen dort selbst der Körper sind; in Nahdateien auch Beine, Rock und Haar. Einzeln auf Spieldateien angewandt, braucht es danach `rueckseiten.mjs`.
- `figures.html`: `focus=augen` und `ort=x,y,z` für Nahaufnahmen.

## Offen

- **lodge_warden und belfry_warden, grobe Stufen:** Ärmel und Rücken hängen unter Umhang und Rückenplatte zusammen. Getrennt klaffte dort ein Loch, daher unverändert; aus der Spielentfernung nicht zu sehen.
- **film_linn im Lauf:** An Rock und Haarspitzen bleiben kleine schwarze Ecken der Umrisshülle. Im Film liegt sie nur, dort sind Arme und Taille frei.

## Nachtrag vor Fassung 86

- **npc_veyra:** Stege getrennt (4 in der Spieldatei, 42 in der Nahdatei), danach Rückseiten geprüft.
- **Lange Stäbe im Sturz:** Betroffen waren fast alle, nicht nur w_soulstaff_wreath. Gemessen wie im Spiel (Sturz 1,2 s) steckten Köpfe im Fallen bis 32 cm, im Liegen bis 26 cm im Boden: Kopf und Ende wippten sich an der niedrigen Hand fest. Jetzt rollt der Stab flach, und die Hand liegt nötigenfalls höher auf ihm (`anim/flat.ts`). Höchstwert danach 3,8 cm. `tests/figures.liegen.test.ts` misst jeden Stab.
- **Körper im Liegen:** Gefallene schwebten bis 30 cm über dem Boden, einzelne Beine und Hände ragten hoch. `anim/lie.ts` senkt jetzt Rumpf, Beine, Arme und Kopf nacheinander auf den Boden, lässt die Hand mit der Klinge sinken und gibt dabei weich nach (0,1 s), damit im Fallen nichts springt. shell_crab, sol_hook, anchor_hauler und ember_fiend behalten die Haltung ihrer Todesbewegung: Zangen, Haken und Anker geben nicht nach wie Glieder. `tests/figures.liegen.test.ts` misst elf Figuren aus vier Richtungen.
- **Rückseiten:** Im Liegen sind andere Säume zu sehen. Über der Grenze lagen acht Figuren, geschlossen an npc_arnulf, npc_guest_bath, npc_guest_chainforge, npc_guest_mill, npc_maera, npc_ysolde, sol_crossbow und sol_medic.

## Prüfungen

- `npx tsc --noEmit`: ohne Fehler.
- `npx vitest run tests/figures tests/modelle tests/bosses tests/laden` auf dem Endstand: 4197 von 4197 Fällen bestanden. Kein bestehender Test und kein Grenzwert geändert; neu sind `modelle.stege.test.ts` und `modelle.lider.test.ts`.
- Bildnisse der Stationen für alle sichtbar geänderten Figuren neu gezeichnet und angesehen, ohne npc_veyra.
- Nicht geprüft: Figuren in laufender Spielszene (nur auf dem Prüfstand `figures.html`).

**Nachtrag Stäbe und Bücher:** Hebt sich eine Hand beim Liegen, gilt nur der Unterschied zur alten Armlage; vorher drehte sich der Unterarm schon bei einem Millimeter in einem Bild um bis zu 100 Grad. Lange Stäbe gleiten schon im Fallen neben den Leib (`asideOf` in `anim/flat.ts`), Bücher in der linken Hand legen sich mit allen Ecken auf. Bei `npc_arnulf` und `npc_maera` tragen Latz, Schurz und Unterschenkel in der Nahstufe ganz eine Innenseite, weil sie im Liegen jedes Mal anders fallen. Alle 3.599 Figuren- und Filmprüfungen bestehen mit unveränderten Grenzen.
