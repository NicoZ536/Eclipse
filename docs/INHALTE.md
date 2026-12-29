# Ausbau der Inhalte

Ziel des Auftraggebers: mindestens viermal so viel Inhalt, Stück für Stück veröffentlicht. Jede Etappe soll etwas eröffnen, das man vorher
nicht tun konnte, und man soll sie schon vorher von Weitem sehen.

## 1. Bestand und Ziel
Gezählt aus dem Programm (Registry, Kartenbau), Stand dieser Datei. „Orte“ sind Gebiete und kleinere Nebenorte mit eigener Regel.

| | heute | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | Summe | Faktor |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Orte | 5 | 1 | 8 | – | 1 | 1 | 4 | 1 | 1 | 22 | 4,4 |
| Gegnerarten | 14 | 7 | – | 8 | 7 | 2 | 7 | 6 | 6 | 57 | 4,1 |
| Bosse, Zwischenbosse, benannte Gegner | 5 | 2 | 8 | 11 | 2 | 2 | 4 | 2 | 2 | 38 | 7,6 |
| Ereignisse und Rätsel | 19 | 5 | 8 | 3 | 11 | 6 | 10 | 8 | 8 | 78 | 4,1 |
| Raumbausteine | 110 | 29 | 8 | – | 45 | 22 | 80 | 29 | 64 | 387 | 3,5 |
| Aufgaben und Aufträge | 33 | 8 | 8 | 32 | 15 | 11 | 10 | 8 | 12 | 137 | 4,2 |
| Bewohner der Zuflucht | 6 | – | 8 | – | 1 | – | 2 | – | 1 | 18 | 3,0 |
| Spielweisen | 1 | – | 1 | 2 | – | 2 | 1 | 1 | – | 8 | 8 |

Bewohner wachsen langsamer: Der Hof ist auf dem Telefon klein, und jeder soll etwas zu tun und zu erzählen haben. „Spielweisen“
heute: die Expedition in vier Schwierigkeitsgraden. Alle acht Etappen sind nachgezählt; bei E3 bis E5 und E8 stecken in den Aufgaben auch Aufträge vom Brett, Tageslöhne und drei Morgenaufgaben. E5 hat 22 statt der geplanten 46 Raumbausteine, weil derselbe Ring in jeder Runde neu bestückt wird. E7 hat 29 statt der geplanten 64 Raumbausteine und keinen neuen Bewohner, dafür die Gänge als neue Spielweise. Die Jagden spielen in den vorhandenen Räumen; die dort geplanten Raumbausteine und drei Ereignisse liegen jetzt in E4 und E5, der zwölfte Hauptmann in E4.

## 2. Regeln für jede Etappe
- **Vorher sichtbar:** auf der Reisekarte, als Tor im Gebiet oder als Gerücht eines Bewohners, immer mit der Bedingung in Klartext.
- **Danach neu:** ein Werkzeug, ein Weg oder eine Spielweise. Höhere Zahlen allein zählen nicht.
- **Eigene Regel:** Jeder neue Ort ändert, wie man sich bewegt oder kämpft, und sein Boss prüft genau diese Regel.
- **Kein toter Menüpunkt:** Was noch nicht fertig ist, kommt im Spiel nicht vor, auch nicht als „bald“. Gerüchte erscheinen erst mit ihrer Etappe.
- **Handlung:** ergänzt, ändert nicht. Karhaz, Linn, die Kette, die Splitter und das Ende bleiben. Jede Etappe beantwortet die Fragen aus
  Abschnitt 3 in einfachen Sätzen, und das Spiel sagt es ebenso einfach.
- **Technik:** neue Dateien, additive Verträge, alte Spielstände laden unverändert. Gebiete der Haupthandlung behalten ihre Reihenfolge.
  Neue Gebiete hängen über `REGION_GATE` an einem Boss und nicht an der Kette.
- **Maß:** allein mit Begleiter bis zu viert; Dreiecke, Zeichenaufrufe und Ladezeit wie bei den vorhandenen Gebieten.

## 3. Die Geschichte der acht Etappen
**Roter Faden:** Das Spiel erzählt, warum Karhaz die Sonne angekettet hat. Die Etappen erzählen, was aus den Menschen wurde, die er dafür im
Stich ließ, und wie das Land wieder hell wird. E1 bis E4 folgen seiner Tat zurück bis zu der Frau, die ihm zeigte, wie es geht. E5 bis E8
räumen nach dem Sieg auf: Kette, Geflüchtete, Eingeschlossene, die letzten Verlorenen.

**Zeitpunkt:** Alle acht Etappen sind die Fortsetzung nach Kapitel 5. Tagsüber scheint wieder die Sonne, nachts zieht sich die Kette zusammen, und
gereist wird nachts; darum passt der dunkle Himmel. Bewohner reden so, als hätten sie den ersten Morgen schon gesehen.
**Schalter:** eine Zahl, `RELEASED` in `src/data/stages.ts`: Bis zu dieser Etappe ist alles offen, der Rest kommt im Spiel nicht vor.
`tests/stages.positions.test.ts` geht alle neun Stellungen durch: keine Hinweise, Funde, Personen oder Texte von später, kein Tor ohne Lösung, kein Sprung im Level.
**Kette der Tore und Level** (ohne Kapitel / mit Kapiteln): Zitadelle → E1 Frostkrone 22/27 → E2 Türen mit Linns Laterne → E3 Jagdbrett mit Jorid → elf Glieder → E4 Wüste 24/29
→ Nesrin → E5 Kette 25/30 → Arnulf und Frauke → E6 Nebelmeer 26/31 → Runas Schlüssel → E7 Unterstadt 27/32 → der längste Gang führt nach Osten → E8 Land im Morgen 28/33.
**Licht bedeutet überall dasselbe:** Es macht Verlorene schwach, weil sie sich darin erinnern, wer sie waren. Im Dunkeln vergessen sie es.

### E1 · Die Frostkrone (Gebiet nach Kapitel 5; mit Kapiteln Level 27, ohne 22)
Mit Kapiteln ist sie ein eigenes Kapitel mit 17 Läufen, dem Schlittenzug als neuer Auftragsart und einer Belohnung je Abschnitt: `docs/befunde/kapitel-frostkrone.md` (dort steht auch die Form für weitere Gebiete).
- **Warum es den Ort gibt:** Es ist Karhaz' Winterburg. Als bei ihm das Brennholz ausging, schickte er seine kranke Tochter Linn dorthin. Auf dem
  Pass davor ist sie erfroren, deshalb hat er die Sonne angekettet.
- **Warum jetzt:** Die Sonne scheint wieder, und überall wird es warm, nur am Pass nicht. Jeden Morgen liegt der Schnee ein Stück näher an der Zuflucht. Reesa bittet die
  Helden, oben nachzusehen, und der Schnee ist endlich so weich, dass man durchkommt.
- **Wer kämpft:** Edda, Linns Amme. Sie war nur Holz holen, als das Kind erfror, und nimmt nun jedem das Feuer weg, damit Linn es warm hat.
  Zwischenboss Halvar, der Kutscher, räumt noch immer den Pass für Linns Schlitten.
- **Danach:** Edda hört auf zu warten und schenkt den Helden Linns Laterne. Reesa erfährt, wie Linn starb; Brannocs Familie hat die Laterne gebaut.
- **Regel Kälte:** Abseits von Feuern friert man in Stufen, an Feuerschalen wird man warm und stärker. Gegner löschen Feuer.
- **Neu:** sieben Gegner, zwei Bosse, fünf Ereignisse, zwei Grundrisse, Rohstoff Wintersilber. **Öffnet:** die Laterne, ein Feuer zum Mitnehmen.
- **Führt weiter:** In der Laterne brennt noch Feuer aus der Zeit vor der Dunkelheit. Nur dieses Feuer taut das Eis jenes Winters.

### E2 · Vereiste Türen (acht Nebenorte in den alten Gebieten; nach der Frostkrone)
- **Warum:** Für die Schmiede der Kette ließ Karhaz überall Brennholz und Eisen einsammeln. Wer sich wehrte, wurde ohne Feuer eingesperrt, und
  die Türen froren zu. Er wollte den Winter beenden und ließ dafür andere erfrieren.
- **Warum jetzt:** Mit Linns Laterne lassen sich diese Türen zum ersten Mal auftauen. Dahinter schlafen Menschen im Eis, die man noch retten kann.
- **Wer kämpft:** je Tür ein Wärter aus Karhaz' Truppe. Er hatte den Befehl, niemanden herauszulassen, und keiner hat ihn aufgehoben.
- **Danach:** Gerettete ziehen in die Zuflucht. Corvin fragt jeden nach seiner Familie, Ysolde schreibt die Namen auf.
- **Neu:** je Ort eine Regel und ein Zwischenboss (Mühle mit drehendem Boden, Archiv ohne Licht, Glockenturm, dessen Schlag alles anhält).
  **Öffnet:** Abstecher als Entscheidung im Lauf.
- **Als Kapitel:** acht Türen und acht freie Aufträge, 16 Läufe, erst die Mühle, zuletzt das Jägerhaus, dazwischen freie Wahl. Der rote Faden ist Gunnars Buch mit den acht Häusern (`befunde/kapitel-tueren.md`).
- **Führt weiter:** Unter den Geretteten ist Jorid, eine Jägerin. Sie hat gesehen, wer die Befehle gab, und kennt alle zwölf Hauptleute.

### E3 · Das Jagdbrett (Aufträge und Jagden; nach Jorids Befreiung)
- **Warum:** Zwölf Hauptleute haben für Karhaz die Kette zur Sonne hinaufgezogen. Jeder behielt ein Glied davon als Lohn, und das lässt ihn nicht sterben.
- **Warum jetzt:** Aus diesen Gliedern ließe sich eine neue Kette schmieden. Brannoc will sie alle einschmelzen, weil seine Familie die erste gebaut hat.
- **Wer kämpft:** die Hauptleute. Sie wollen ihr Glied behalten, denn ohne es sind sie tot. Jeder flieht, hinterlässt Spuren und hat Gewohnheiten.
- **Danach:** Mit jedem Glied sieht man an der Schmiede, wie viel von Brannocs Schuld abgetragen ist. Jorid bekommt Gerechtigkeit.
- **Neu:** zwölf benannte Gegner, Aufträge der Bewohner, die den Lauf verändern. **Öffnet:** selbst gewählte Ziele je Expedition.
- **Führt weiter:** Der zwölfte Hauptmann ist in die Wüste geflohen, zu der Frau, die Karhaz gezeigt hat, wie man die Sonne einfängt.

### E4 · Die Wüste am Leuchtturm (Gebiet; nach der letzten Jagd)
- **Warum:** Hier steht der Turm der Lichtwärterin Nesrin. Karhaz bat sie um Hilfe für ein warmes Zimmer, und sie zeigte ihm, wie man Sonnenlicht
  mit Spiegeln einfängt. Er hat daraus die Kette gemacht.
- **Warum jetzt:** Der letzte Hauptmann ist hier, und Nesrin weiß, wie die Kette am Himmel befestigt ist.
- **Wer kämpft:** Nesrin. In ihrem Turm brennt das letzte Sonnenlicht von damals. Sie hält alle für Karhaz' Leute, die auch dieses Licht holen wollen.
- **Danach:** Sie glaubt den Helden, erzählt die Wahrheit und schickt Reesa einen Funken echten Tageslichts.
- **Regel Leuchtfeuer:** Das Licht des Turms streicht über die Wüste, große Steine werfen wandernde Schatten. Im Licht sind Verlorene schwach, aber
  die Hitze trifft auch die Helden. Kurbeln drehen das Licht. (Ersetzt die Sonnenuhr, denn eine Sonne gibt es hier noch nicht.)
- **Öffnet:** einen Handspiegel, mit dem man Licht auf Gegner lenkt. (Ersetzt die Sanduhr, für die es keinen Grund gab.)
- **Führt weiter:** Nesrin sagt: Die Kette hängt oben an einem Haken. Solange er hält, wächst sie jede Nacht nach.

### E5 · Die Kette hinauf (Endlosweg und tägliche Prüfung; nach Nesrin)
- **Warum:** Die Kette ist gerissen, aber ihre Reste ziehen sich nachts zusammen, und die Bosse kehren zurück. Das obere Ende hängt noch am Nagel im Himmel.
- **Warum jetzt:** Es wird jeden Morgen hell und jeden Abend wieder dunkel wie früher. Wer jede Nacht Glieder löst, hält die Tage lang.
- **Wer kämpft:** zwei Schmiede aus Brannocs Familie, Vater und Tochter. Karhaz hat ihnen erzählt, dass ohne Kette die Sonne auf das Land fällt.
  Deshalb flicken sie jede Nacht. Sie wollen alle beschützen.
- **Danach:** Brannoc überzeugt seine Vorfahren mit ihrem eigenen Zeichen, dass sie aufhören dürfen. Der Rest der Kette wächst schwächer nach.
- **Neu:** erst ein Kapitel mit zwölf Läufen bis zu Arnulf am großen Nagel, danach der Aufstieg ohne Ende: acht Strecken zur Wahl, Rastplätze, Höhenmarken, täglich eine feste Karte für alle, Bestenliste der Gruppe. Keine Strafe für Fehltage.
- **Führt weiter:** Von oben sieht man zum ersten Mal über den Nebel: Draußen auf dem Meer brennen Lichter.

### E6 · Das Nebelmeer (Seefahrt, vier Inseln; nach Arnulf und Frauke)
- **Warum:** Als es dunkel wurde, flohen Hunderte mit Schiffen. Ohne Sonne stieg Nebel auf, und keiner fand zurück. Ihre Nachkommen leben noch dort.
- **Warum jetzt:** Seit die Sonne wieder scheint, reißt der Nebel auf. Auf den Inseln weiß niemand, dass es wieder Tage gibt.
- **Wer kämpft:** Kapitänin Runa, die die Flotte anführte. Sie starb und wacht noch immer darüber, dass niemand an die Küste mit den Toten zurückfährt.
- **Danach:** Corvin findet die Familie, von der seine Großeltern erzählt haben, und damit ein Zuhause. Zwei Inselbewohner ziehen in die Zuflucht.
- **Regel Boot:** Die Gruppe rudert selbst und wählt Reihenfolge und Risiko. Ebbe und Flut öffnen Wege. **Öffnet:** den Hafen.
- **Führt weiter:** Auf der letzten Insel liegt ein Schlüssel. Die Geflüchteten erzählen, dass man in Valtheris nicht alle mitgenommen hat.
- **Als Kapitel:** fünf Schritte, acht freie Aufträge, ein Wunsch, zwei Rückwege, 15 Läufe. Sechs Aufträge fahren mit dem Boot, immer von Insel zu Insel nach vorn. Der rote Faden sind die drei Signalfeuer (`befunde/kapitel-nebelmeer.md`).

### E7 · Die Unterstadt von Valtheris (Gebiet; nach Runa)
- **Warum:** Als die Toten aufstanden, flohen viele in die Keller der Stadt. Der Rat schloss von außen ab, damit kein Verlorener herauskommt, und
  verschwieg es allen. Die Leute unten sind gestorben und wissen nicht, dass oben wieder Tag ist.
- **Warum jetzt:** Mit dem Schlüssel von der Insel kann man endlich aufschließen.
- **Wer kämpft:** Ratsherr Osric. Er hat damals abgeschlossen, bereute es, ging selbst hinunter und hält die Tür zu, weil er sich vor der Rache fürchtet.
- **Danach:** Maera verabschiedet die Toten, Ysolde schreibt ihre Namen auf und beendet damit ihr Buch.
- **Regel Stille:** Nach hundert Jahren im Dunkeln sind die Verlorenen hier blind, aber sie hören alles. Wer leise ist, kommt vorbei; Lärm lockt sie weg.
- **Öffnet:** die Gänge, die sie gegraben haben: Expeditionen durch zwei Gebiete in einem Lauf.
- **Führt weiter:** Der längste Gang führt nach Osten, dorthin, wo die Sonne zuerst aufgeht.

### E8 · Das Land im Morgen (Gebiet; nach Osric, bei Sonnenaufgang)
- **Warum:** Im Osten wird es jeden Tag zuerst hell. Im Sonnenlicht erinnern sich die Verlorenen, wer sie waren, legen sich hin und ruhen.
  Viele wandern deshalb hierher, und andere fliehen vor dem Licht, weil sie sich nicht erinnern wollen.
- **Warum jetzt:** Reesa will noch einmal einen ganzen Sonnenaufgang sehen. Hier ist er am schönsten, und der Weg ist seit E7 offen.
- **Wer kämpft:** Albrecht, der Haushofmeister von Karhaz. Er hat damals entschieden, bei Schnee loszufahren, und so den Schlitten in den Sturm
  geschickt. Er hält das Tal mit Tüchern und Läden dunkel, weil er sich im Licht daran erinnern muss.
- **Danach:** Linns Laterne aus E1 wird hier abgestellt, denn man braucht sie nicht mehr. Reesa sieht ihren Sonnenaufgang.
- **Regel Morgen:** Die Sonne steigt während des Laufs. Man reißt Tücher herunter und öffnet Läden; jeder helle Platz bleibt hell, heilt die Helden
  und lässt Verlorene ruhen. Im Schatten sind sie stark. (Ersetzt „Die Helden sind Schatten“.)
- **Öffnet:** die alten Gebiete am frühen Morgen, mit anderen Gegnern und Aufgaben.

## 4. Reihenfolge und Abnahme
Jede Etappe ist für sich fertig und veröffentlichbar; die nächste braucht höchstens den Schlüssel der vorigen. Abgenommen wird je Etappe:
Typprüfung und ganze Testsuite, Kartenbau über viele Startwerte (alles erreichbar), jeder Boss mit ein bis vier Spielern in der Simulation,
kompletter Durchlauf im Browser hochkant und quer mit gesichteten Bildern, Dreiecke und Zeichenaufrufe gegen ein vorhandenes Gebiet, alter
Spielstand geladen. Fehlende Klänge stehen am Ende dieser Datei.

## 5. So baut man eine Etappe
Für alle, die ab E5 mitbauen. Hüter dieser Datei, von `src/data/stages.ts` und der gemeinsamen Bausteine ist Sitzung J (baut E4); Änderungen daran bitte klein und nur ergänzend.

**Aufteilung:** E4 Wüste (J) · E5 Kette hinauf (N) · E6 Nebelmeer (Q) · E7 Unterstadt (M) · E8 Land im Morgen (H, gebaut, Schalter aus; Arbeitsblatt `MORGENLAND.md`, Bericht `befunde/etappe8.md`).

**Reihenfolge, die sich bewährt hat**
1. **Arbeitsblatt** `docs/<ORT>.md` (Muster `FROSTKRONE.md`, `TUEREN.md`, `JAGDBRETT.md`): Geschichte in fünf Sätzen, eine Regel mit Zahlen, Gegnertabelle, Bosse mit Regelprobe, Räume, Ereignisse, Freischaltung, Lohn. Erst danach verteilen.
2. **Gerüst**, das übersetzt und durchläuft: Kennungen, Schalter, Platzhalter in allen Pflichttabellen, die Kernregel mit Tests. `tsc` nennt jede fehlende Tabelle, denn sie sind als `Record<RegionId | BossId | …>` getippt. Muster: `git show c8783ee7` (Gebiet), `git show 6a1468fd` (Spielweise ohne neues Gebiet).
3. **Gleichzeitig:** Simulation · Karten · Umgebung · Figuren · Geschichte und Funde. Jeder hat eigene Dateien. Wer die Simulation baut, schreibt früh ein Effektblatt (Muster `JAGDBRETT-EFFEKTE.md`) mit endgültigen Namen; danach arbeiten Darstellung und Klang.
4. **Zusammenführen**, Klänge zuordnen, Browserlauf hochkant und quer, nachbessern, Zahlen in Abschnitt 1 nachzählen, Schalter an.

**Schalter:** je Etappe eine Konstante `<NAME>_READY = upTo(<Nummer>)`, dazu ein Objekt mit Level, Preisen und Belohnungen. Kampfwerte wachsen von selbst mit dem Level des Gebiets. Ein neues Gebiet braucht dazu eine Zeile in `GRIT` (Härte und Lohn) und einen Satz in `LURE` (`src/meta/next.ts`); gemessen wird mit `e2e/etappenkurve.mjs`, siehe `befunde/fortschritt-etappen.md`. Zum Ansehen: `VITE_ETAPPEN=alle npm run dev` oder eine Zahl von 0 bis 8; `RELEASED` ändert nur die Leitung bei der Freigabe. Tests laufen mit allen Etappen. Ausgeschaltet heißt: nirgends sichtbar, auch nicht als verschlossener Punkt. Das prüft je Etappe ein Test nach dem Muster `tests/stages.hunts.off.test.ts` und für jede Stellung `tests/stages.positions.test.ts` (eine Zeile in `STAGES`). Ein Hinweis auf die nächste Etappe hängt immer an deren Schalter.

**Wo sich was anmeldet**
| Was | Datei |
|---|---|
| Kennungen, Rohstoff, Böden, Requisiten | `contracts/ids.ts` |
| Gebiet, Zugang, Gerücht auf der Karte | `data/regions.ts` (`REGION_GATE`, `rumor`), Lage in `ui/panels/buildings/realm.ts` (je Ort ein Eintrag in `WIDE` und `TALL`: Rand, Kap oder Platz im Land; Angaben im Maß des Kernblatts, darum hängt keiner vom anderen ab; `BRANCH`), Zeichnung in `vignettes.ts` |
| Regel des Ortes | eigene Datei in `sim/world` (Muster `cold.ts`), ein Aufruf in `sim/world/director.ts` |
| Gegner und Bosse | `data/enemies` bzw. `data/bosses` und ihr Hirn in `sim/ai`; Zwischenboss über `mini` im Kartenbau |
| Umzug auf den Server, wenn jemand dazukommt | ein `Carry` neben der Regel, angemeldet in `sim/world/carry.ts`; `tests/stages.carry.test.ts` meldet jeden vergessenen Merker |
| Räume und Grundriss | `sim/world/gen/regions/<ort>.ts`, `gen/layouts.ts` |
| Ereignisse, Dinge zum Benutzen | `data/events`, `sim/world/events`, `InteractableHandlers` |
| Gespräche, Bosszeilen, Fundstücke, Ziele | `data/npcs`, `data/story`, `data/goals.ts`; Stil: `SCHREIBSTIL.md`, Inhalt: `GESCHICHTE.md` |
| Flächen, Geschosse, Effekte | `render/fx/zonesLooks.ts`, `projectiles.ts`, `recipes/named.ts`, je mit eigener Datei je Etappe |
| Figuren, Bildnisse | `render/figures/models`, `anim/gaits.ts`, `anim/stir.ts`; danach `node src/ui/dev/portraits.mjs <ids>` |
| Klang | eigene Datei wie `audio/winter.ts` oder `audio/hunts.ts` (Effekte, Flächen, Zeichen, Vorrat); `tests/audio.coverage` nennt alles Stumme |
| Funde | `docs/BEUTE.md`, Muster `git show 21947ce3`; Stärke messen mit `tests/loot.trial.bench.ts` |

**Fallstricke, in die wir getreten sind**
- `actor.mem` wird nicht übertragen. Was man sehen soll, gehört in Status, Zone, `boss.phase` oder `state.run`. Neue Felder in `run` brauchen `net/HostLink.ts`, `net/protocol.ts` und `server/rooms/service.ts` (nach `tracks` suchen).
- Flächen der Helden mit `progress` hält die Anzeige für Siegel (`isSeal` in `ui/hud/logic.ts`). Flächen ohne Gefahr tragen das Schlagwort `mark`, dann bleiben sie ohne Rot.
- Requisiten und Licht, die erst im Lauf erscheinen, beim Laden als Muster bauen (`huntSamples`, `later` in `environment/interactables.ts`), sonst ruckelt es beim ersten Anblick. Gegner aus eigenen Trupps in `castOf` (`render/stage.ts`) aufnehmen.
- Wer Werte eines Gegners selbst setzt, setzt auch `mem.awakened`, sonst rechnet das Erwachen sie ein zweites Mal hoch.
- Dunkle Dinge auf dunklen Flächen verschwinden: Was man treffen oder benutzen soll, im Spielmaßstab ansehen, nicht nur auf der Prüfseite.
- Karten der Aufträge (`spec.quest`) und die erste Mission bleiben frei von Nachgeliefertem. Tests, die Gebiete zählen, unterscheiden `STORY_REGIONS` und `EXPEDITION_REGIONS`.
- Pronomen in Meldungen: Hauptleute und Wärter sind Frauen und Männer. „Sucht die Spuren“ statt „seine Spuren“.
- Im Browserlauf nie eine feste Zeit halten oder warten, sondern bis der Zustand da ist; der Rechner ist oft ausgelastet. Während ein Lauf läuft, in dessen Verzeichnis nichts ändern.
- Alte Spielstände laden: neue Felder im Spielstand freiwillig halten und in `meta/saving/repair.ts` prüfen.

**Abnahme:** Abschnitt 4. Werkzeuge: `e2e/gebiet.mjs` (ganzer Lauf durch ein Gebiet), `e2e/tueren.mjs`, `e2e/jagd.mjs` (einzelne Kämpfe), `e2e/map.mjs` (Karten als Bild), `src/ui/dev/panels.mjs` (Fenster), `figures.html` (Figuren). Bosse mit 1 bis 4 Spielern prüfen Bots aus `tests/ai.bot.ts`.

## 6. Offene Klänge
Bis eigene Aufnahmen da sind, klingen vorhandene Dateien (`src/audio/standIns.ts`); eine eigene Datei gleichen Namens geht automatisch vor.

Die Spalte „klingt vorerst wie“ nennt den Stand der Planung. Vieles daraus hat inzwischen einen eigenen, aus Vorhandenem gebauten Klang (`src/audio/stages.ts`), darunter Türen, Wüste, Kette, Nebelmeer, Unterstadt und Morgenland. Was wirklich noch geliehen ist, steht in `docs/befunde/klang-etappen.md` und `docs/befunde/fehler-klang.md`.

**Stand nach der Nachprüfung (Dezember 2026).** Geprüft ist jeder Klang der Gebiete ohne eigene Aufnahmen. Klangteppich, Umgebung nah, mittel und fern sowie die Hauptzeichen haben überall eigene, aus Vorhandenem gebaute Klänge. Neu zugeordnet, weil die Leihgabe nicht passte:
| Wo | Vorher | Jetzt |
|---|---|---|
| Laterne angezündet (Archiv, Wüste, Nebelmeer, Unterstadt, Zitadelle) | Feuerschleife, 8 s, am Ende abgerissen | Auflodern des Lagerfeuers, kurz |
| Türen: Blasebalg, Harpune einholen, Gleiten im Archiv | Schleifen als Einzelklang | `td_bellows`, `td_reel` (gebaut), Zerfließen |
| Türen: Loch im Eis · Schuldkette, Kette von oben | brechender Stein · Blech | reißendes Eis · Kette |
| Wüste: Turmkopf dreht sich · Kasimir ruft Soldaten | Hebel · Wasserpeitsche | Stein auf Stein · Eisen schlägt zweimal an |
| Nebelmeer: Fässer rollen · Entern · Mast fällt · Anker schleift · Schallschutz | Hufe · Hufe · Mauerbruch · Blech · Siegelschleife | `sea_barrels` (gebaut) · viele Stiefel · Planken · Ruck der Kette · Schutz schließt sich |
| Land im Morgen: Schlüsselbund landet · Vorhang zieht | Blech · Gleiten des Orakels | Schlüsselbund · Schleier spannt sich |

**Dafür gibt es nichts Passendes, hier fehlen Aufnahmen** (nach Wichtigkeit, trocken, mono, ohne Worte):
| Wo | Was | Länge | klingt bis dahin wie |
|---|---|---|---|
| alle fünf | eigene Musik je Gebiet und Boss | siehe `docs/befunde/klang-etappen.md`, 1 bis 7 | verwandtes Gebiet, verwandter Boss |
| Unterstadt | Schrei der Horcherin (`shriek`) | 1 s, 2 Fassungen | Schmerzlaut der Zauberer, höher |
| Unterstadt | Fledermaus: Flügel und Piepen | 0,4 s, 3 Fassungen | Bestie |
| Wüste | Heulen des Schakals (`jackal_howl`) | 1,5 s, 2 Fassungen | Bestie, tiefer |
| Wüste | Gruftwächter erwacht: Steindeckel schiebt sich auf (`tomb_wake`) | 1,5 s | bröckelnde Mauer |
| Nebelmeer | Lied der Nebelsängerin (`fog_song`) | 6 s, Schleife | Sog |
| Nebelmeer | Breitseite: Kanonen auf Holzdeck (`broadside`, `cannon_fall`) | 1,2 s, 3 Fassungen | kleine Explosion, tiefer |
| Nebelmeer | Krabbenpanzer (`shell_clang`) | 0,3 s, 3 Fassungen | geblockter Schlag, tiefer |
| Land im Morgen | Kerzenständer auf Stein (`candle_slam`) | 0,6 s, 2 Fassungen | Schwertknauf auf Stein |
| Land im Morgen | Webstuhl: Schiffchen, gespannter Faden (`thread_lane`, `floor_thread`) | 0,4 s, 3 Fassungen | Hieb, Fangeisen |
| Türen | Mühlstein rollt und schlägt auf (`millstone_throw`, `millstone_drop`) | 1 s, 2 Fassungen | Felswurf, schwere Landung |
| Türen | Husten im Rauch, Schöpfkelle, Holzeimer (`ladle_smash`, `bucket_throw`) | 0,4 s, 2 Fassungen | Aufschlag, Schritt im Wasser |

**E1 · Frostkrone**
| Datei | Was | klingt vorerst wie |
|---|---|---|
| Musik `frostcrown` (Ruhe, Kampf) | karg, Spieluhr, tiefe Streicher | Valtheris |
| Musik `boss_frost_nurse` | Wiegenlied, das je Phase zerfällt | Orakel |
| Musik `boss_snow_warden` | schweres Schieben, Schlittenglocken | Gefallener Wächter |
| `bed_frostcrown`, `sc_frostcrown_near/mid/far` | Wind über Schnee, knackendes Eis, Läden, ferner Gesang | Valtheris, Wald |
| Bosslaute Edda und Halvar (`boss_…`, `ak_boss_…`) | Auftritt, Phasen, Treffer, Fall | Orakel, Wächter |
| Schritte auf Schnee und Eis | gedämpftes Knirschen; hartes Kratzen | Asche, Kristall |
| Feuerschale an, aus, Brennen | Zunder und Auflodern; Zischen | vorhandenes Feuer |
| Eishunde, Schneelaurer, Gletscher | Hecheln, Graben, berstendes Eis | verwandte Gegner |
| Schneesturm | Aufziehen, Schleife, Ende | Windschleifen |

Sprachaufnahmen sind nicht mehr geplant: Laute je Stimmung ersetzen sie. Edda und Halvar brauchen solche Laute (müde, streng, traurig).

**E2 · Vereiste Türen**
| Was | klingt vorerst wie |
|---|---|
| Tür taut auf, Raum taut auf | brechendes Eis, vorhandenes Feuer |
| Mühle: Boden, Mühlstein, Bremse · Falle schnappt · Lampe an und aus · Glockenschlag mit Ankündigung | verwandte Bossklänge, teils noch stumm |
| Flut, Eimer, Loch im Eis, Harpune · Fallhammer, Kettenglied · Blasebalg, Rauch, Husten | verwandte Bossklänge, teils noch stumm |
| Laute der acht Wärter und acht Geretteten je Stimmung | vorhandene Bosse und Bewohner (`src/audio/standIns.ts`) |
| Innenraum je Ort (Holz, Stein, Kacheln, Eisen) | Klangteppich des Gebiets |
| Ziele vor den Türen: Zahnrad, Laterne, Glocke, Ofenteil, Leine, Schloss, Meiler, Wegzeichen, je ein eigener Klang | Last heben (`qu_lift`), Segen |
| Höhepunkte: Dreschplatz dreht sich, große Glocke, Wasserrohr platzt, Eis bricht, Fallhämmer, Rauch, Bärenfallen; dazu Teig, Papier, Farbe, Dampfpfeife, Glöckchen, rollende Kettenglieder | Klänge der Räume hinter den Türen, sonst verwandte Effekte |
| Gunnars Buch: Seite umblättern, Name lesbar werden | Karte und Zettel |

**E7 · Unterstadt** (Zuordnung: `src/audio/undercity.ts`)
| Was | klingt vorerst wie |
|---|---|
| Musik `undercity` (Ruhe, Kampf): leise, gedämpfte Streicher, ferne Handglocken | Valtheris |
| Musik `boss_councilman`: Hammerschläge als Puls, in Phase 3 viele Glocken zugleich · `boss_town_crier`: Marsch mit Handglocke | Gefallener Wächter |
| `bed_undercity`, `sc_undercity_near/mid/far`: Tropfen, Klopfen in Rohren, ferne Schritte über der Decke, eine Glocke | Valtheris, Wald |
| Bosslaute Osric und Wenzel (Auftritt, Phasen, Treffer, Fall): Osric ängstlich und müde, Wenzel laut und stolz, am Ende leise | Gefallener Wächter, Brannoc |
| Glocke läuten, nachschwingen (`chime_ring`) | Klingenschlag des Wächters, höher |
| Schrei der Horcherin (`shriek`) | Schmerzlaut der Zauberer, höher |
| Eingraben, Wühlen, Hervorbrechen (`earth_mound`, `dirt_burst`), Erde werfen (`dirt_spray`) | Mauerbruch, Steinabbau |
| Schallwelle, Schallringe (`sound_wave`, `sound_ring`) | Klingenschlag des Wächters |
| Decke fällt (`rockfall`), Schloss schnappt zu (`lock_snap`), Hammer des Saals (`gavel_fall`) | Aufschlag, Fangeisen, schwere Landung |
| Die Leute rennen durch den Saal (`crowd_run`, `crowd_grab`): viele Füße, Rufe | Ansturm des Hirsches, Hinterhalt |
| Ketten auf, Tür zu (`chains_open`, `door_slam`) | Kettenbruch, schwere Landung |
| Fledermaus: Flügelschlag, Piepen · Kellerbewohner: Tasten an der Wand, Flüstern | verwandte Gegner |
| Durch den Gang steigen: Leiter, Kriechen | still, das nächste Gebiet lädt |
| Handglocke beim Laufen (`hand_bell`): heller, kurzer Schlag, der sich nach Sekunden nicht abnutzt | Glocke des Nebelläuters, höher |
| Dreimal kurz an ein Rohr klopfen, und die Antwort von unten: hohl, weit weg | Auftrag erfüllt, Glocke |
| Decke knirscht vor dem Einsturz: Staub, Holz, ein tiefes Ächzen (Stillhalten) | bröckelnde Mauer |
| Kellertür: Leute drücken dagegen, viele Hände auf Holz; Tür quietscht, Türglocke der Lindners | Kurbel, Glocke |
| Gretas Ofen: Feuer im Backofen, Brot knackt; Nudelholz trifft | vorhandenes Feuer, Schlag |
| Mooskröten hüpfen aus dem Karren · Fledermäuse schrecken gemeinsam auf | still, einzelne Fledermaus |
| Laute von Greta je Stimmung: müde, warm, resolut | Maera |

**E3 · Jagdbrett** (Zuordnung: `src/audio/hunts.ts`, `src/audio/wardens.ts`)
| Was | klingt vorerst wie |
|---|---|
| Trommel des Trommlers (vier Schläge, der vierte tief), Marschtakt der Soldaten | Trommel des Seelenrufers |
| Hundepfeife, Leine, Winseln | Raben, Peitsche, Hirsch |
| Fahne, Schildtor, Anker am Seil, Stakstange | Banner und Bodenplatte des Wächters, Kettenmeister |
| Fass, Lunte, Knallfrösche | kleine Explosion |
| Armbrust spannen, schwerer Schuss, Schanzkorb | Hebel, Bogen, Bruchstein |
| Verband im Laufen anlegen, gespannte Zugkette, Schritte eines fliehenden Hauptmanns | Riemen, Kettenmeister, Schritte des Kampfs |
| Pelze an und aus, Schlüsselbund, Bauchplatscher | Umhang, Kette, Aufschlag |
| Laute der elf Hauptleute und acht Soldaten je Stimmung | vorhandene Bosse, Bewohner und Ritter |

**E4 · Wüste am Leuchtturm** (Zuordnung: `src/audio/light.ts`, `src/audio/standIns.ts`)
| Was | klingt vorerst wie |
|---|---|
| Musik `lightsands` (Ruhe, Kampf), Nesrin, Kasimir | Valtheris, Orakel, Gefallener Wächter |
| Klangteppich: Wind über Dünen, ferne Lampenketten, das Brummen der Linse | vorhandene Gebiete |
| Der Strahl zieht vorbei, Hitze steigt, Schatten kühlt | verwandte Zustände |
| Kurbel und Standspiegel drehen, Lichtbahn trifft einen Spiegel | Hebel, arkaner Strahl |
| Glaskäfer bricht das Licht, Öllache entzündet sich, Gruftwächter erwacht | Glas, Feuer, Stein |
| Kasimirs Glasgefäß füllt sich und platzt | Spiegel des Orakels |
| Brannocs Glocke im Hof bei der Heimkehr | vorhandener Glockenschlag |
| Laute von Nesrin, Kasimir, Tarik und den sieben Gegnern je Stimmung | vorhandene Bosse und Bewohner |
| Großer Spiegel füllt sich in fünf Schritten und blitzt auf (`li_ping`, `vigil_done`) | heller Ton des Lichts, höher je Schritt; vollendete Wache |
| Wandernder Schatten: Segel knarrt und schlägt im Wind, der Strahl bleibt stehen und zieht weiter | Windböe, entzündete Rune |
| Licht umlenken: kleiner Spiegel rastet ein, das Licht springt weiter und kommt an (`mirror_catch`, `prism_catch`) | Spiegel in Nesrins Arena |
| Höhepunkte der 16 Aufträge: Niesen im Muschelstaub, knallendes Holz, einstürzendes Tempeldach, Brunnen läuft voll, Kettenstück bricht | Feuer, Bruchstein, Wasser, Kette |

**E5 · Die Kette hinauf** (Zuordnung: `src/audio/chain.ts`, `src/audio/standIns.ts`)
| Was | klingt vorerst wie |
|---|---|
| Kette zieht an: Rasseln (2,2 s Ankündigung, lauter werdend), dann der Ruck durch alle Glieder | Kettentreffer und Kettenbruch des Zwischengegners |
| Glied gelöst: großer, heller Ton mit Nachhall; das wichtigste Zeichen des Aufstiegs | Kettenbruch, tiefer |
| Bolzen lösen und wieder festdrehen · Schweißen · glühende Niete fliegt | Hebel, Schmiede, Dampf, Wurf |
| Platte glüht auf und kühlt ab | Dampfzischen |
| Hammer auf Amboss (Frauke hell und schnell, Arnulf tief und langsam) · Hammerwurf · der Schmied wird umgerissen | Aufschlag des Aschentyrannen, schwerer Fall |
| Kettenwurm: rollen, spannen, schnellen | verwandte Gegner |
| Laute von Frauke und Arnulf je Stimmung (streng, müde, erleichtert) | vorhandene Bosse |
| Musik `skychain` (Ruhe, Kampf: Hammertakt über weiten Streichern), Themen der beiden Schmiede | Zitadelle, Kettenmeister |
| Ort: Wind in großer Höhe, Ketten knarren, ferne Hämmer | Zitadelle |
| Pausenglocke, Winde, Schleifstein an den Rastplätzen | Bolzen, Funken |
| Kapitel: Brannoc klopft den Takt der Familie und Arnulf antwortet · Blasebalg stockt · Postsäcke · Wurm verschluckt sich am Haltering · Nachtfalter · Magnet am Karren · Modellsonne rollt | Amboss, Dampf, Sack, Kettenspannung, Seelenlicht, Glocke, Sonnenaufgang |
| Freier Aufstieg: Strecke geschafft (warmer Mehrklang über dem Kettenbruch) · neue Höhenmarke · Karren auf Kettengliedern | Kettenbruch, Meldung, Erzlore |

**E6 · Nebelmeer** (Zuordnung: `src/audio/sea.ts`, `src/audio/standIns.ts`)
| Was | klingt vorerst wie |
|---|---|
| Musik `mistsea` (Ruhe, Kampf) · Musik je Boss (Sönke, Gesche, Harm, Runa) | Heiligtum · Bosse der Haupthandlung |
| `bed_mistsea`, `sc_mistsea_near/mid/far` (Dünung, Möwen, Takelage, fernes Nebelhorn) | Heiligtum, Wald |
| Horn vor Ebbe und Flut (zwei Tonlagen), Wasser steigt und fällt | Rabenruf, tief gespielt |
| Riemenschlag, Ablegen, Anlegen, Planken brechen, Kentern, geborgenes Treibgut | Schritt im Wasser, Fass, Wandschlag, Flutstoß, Perlenabbau |
| Strudel und Rücken unter dem Boot | Sogschleife, Gurgeln, Flutwelle des Orakels |
| Signalfeuer lodert auf | Lagerfeuer |
| Nebelglocke (Schlag, Ausholen, großer Schlag, Echo im Fels), Lied der Sängerin | Klingenring des Wächters, Sogschleife |
| Anker werfen, stecken und reißen · Köder und Schnapphaken · Möwenschrei · Krabbenpanzer · Aal bricht aus dem Schlick | Kette, Aufprall · Falle · Raben, hoch · Block, tief · Flutstoß |
| **Kapitel:** Schallring trifft das Boot · Sog der falschen Laternen · Hühner gackern und flattern · Onnos Bratpfanne · Gerda die Krabbe · Herzschlag der drei Elske-Herzen · Laternenstrahl der Fischer | Nebelglocke · Sogschleife · Möwe · Nebelglocke · Block, tief · Glocke im Hof · Siegel des Wächters |
| Bootsrumpf angespült und zerschlagen, Mast fällt, Splitter, Breitseite, das Deck kippt | Flutstoß, Fass, Wandschlag, kleine Explosion, Bröckeln |
| Laute der vier Bosse, der sieben Gegner, von Swantje und Onno je Stimmung | vorhandene Bosse, Bewohner und Ertrunkene |

**E8 · Das Land im Morgen** (Zuordnung: `src/audio/morning.ts`, `src/audio/standIns.ts`)
| Was | klingt vorerst wie |
|---|---|
| Musik `morningland` (Ruhe, Kampf): leise vor Sonnenaufgang, wird mit der Sonne heller und voller | Verlorene Wälder |
| Musik `boss_house_steward`: steifer Tanz, der je Phase zerfällt · Musik `boss_cloth_weaver`: Takt eines Webstuhls | Gefallener Wächter · Orakel |
| `bed_morningland`, `sc_morningland_near/mid/far`: Vögel am Morgen, Bienen, Wind im Korn, Wäsche im Wind, ferner Hahn | Verlorene Wälder |
| Tuch reißt herunter · Laden springt auf · heller Platz wird zugehängt | Riemen · Hebel · Umhang |
| Licht fällt auf den Boden (kurz, warm) · wer im Licht heilt | Lichtpunkt · Lagerfeuer, sehr leise |
| Verlorener legt sich hin und schläft ein (Seufzer) | befreite Seele, leise |
| Schritte auf Acker und Stoppeln | Erde |
| Laute von Albrecht, Mechthild, Wendel und dem Schaf je Stimmung | vorhandene Bosse und Bewohner |
| Morgenzug: Schritte mit klirrender Laterne, Tuch fliegt über das Licht und wird weggerissen | Umhang, Riemen |
| Tuchträger hängt ein Tuch auf (Ankündigung, 1 bis 2 s) · alle Plätze sind hell (kurzer, heller Mehrklang) | Umhang · Sonnenaufgang |
| Verlorener steht im Schatten wieder auf · schläft im Licht ein | Erwecken · befreite Seele |
| Höhepunkte der 16 Aufträge: durchgehendes Pferd, Pfiff, rollende Äpfel, auffliegende Krähen, reißendes Glockenseil, klirrende Klingelschnüre, ein Haus voller Schnarcher | Wagen, Ruf, Fass, Raben, Kette, Glocke, Seelenlicht |
| Film `m_close`: Laterne wird abgestellt, viele Schritte im Gras, die Sonne geht auf | Lichtpunkt, Schritte auf Erde, befreite Seele |
