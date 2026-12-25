# Kapitel Die Wüste am Leuchtturm (Etappe 4)

Stand: gebaut auf `claude/eclipse-y4-wueste`, sichtbar nur mit eingeschalteter Etappe 4 (`RELEASED` und Patchnotes unverändert).

# Teil 1: Befund vor dem Umbau
- **Umfang:** zwei Läufe durch dasselbe große Gebiet, dann war Nesrin besiegt. Es gab kein Kapitel, keine Aufträge und keine Wahl.
- **Ort:** Jeder Lauf nutzte die gewürfelte Karte des ganzen Gebiets, kein Ziel hatte einen eigenen Schauplatz.
- **Regel:** Strahl, Schatten und Kurbeln gab es, aber man konnte sie fast überall übergehen. Erst Nesrin verlangte sie, ohne dass man sie vorher geübt hatte.
- **Geschichte:** Kasimir und Nesrin kamen im selben Lauf vor. Warum Nesrin einen für einen Dieb hält, sagte nur ihr erster Satz.

# Teil 2: Das Kapitel

## Die Geschichte in fünf Sätzen
1. Kasimir, der letzte Hauptmann, will das Sonnenlicht aus Nesrins Leuchtturm stehlen und damit eine neue Kette schmieden.
2. Ihr folgt seiner Spur, befreit die Lampenmacher, die ihm Gläser schleifen sollen, und füllt drei große Spiegel mit Turmlicht, um sein Lager zu finden.
3. Ihr besiegt ihn und nehmt ihm das zwölfte Kettenglied ab.
4. Ihr bringt Nesrin die Lampen zurück, die er gestohlen hat. Sie sieht Fremde mit ihren Lampen vor der Tür und ruft: „Diebe!“
5. Ihr haltet durch, bis sie euch glaubt. Dann erzählt sie, wie Karhaz mit ihren Zeichnungen die Sonne festgebunden hat.

## Aufbau: 15 Läufe
| Schritt | Davor zur Wahl | Ziele der Reihe nach | Höhepunkt | Belohnung, gilt nur in der Wüste |
|---|---:|---|---|---|
| Kasimirs Spur | – | Schläfer, wandernder Schatten, Schreiber einholen | Strahl fegt über das Lager | **Wasserschlauch:** ein Trank mehr |
| Die Lampenmacher | 2 | Käfig am Kran, Glutschalen, Aufseher | Befreite halten ihre Lampen hoch | **Kopftücher:** ein Viertel langsamer heiß |
| Die drei großen Spiegel | 2 | Kurbel verteidigen, Spiegeldieb, Licht über zwei Spiegel | drei Lichtbahnen über dem Platz | **Geölte Kurbeln:** 13 statt 9 s Turmlicht |
| Der letzte Hauptmann | 2 | Ölkrüge, Gitter, Kasimir selbst | die gestohlenen Lampen im Lager gehen auf einmal an | **Kasimirs Handbuch:** 40 statt 30 % mehr Schaden an Geblendeten, dazu das zwölfte Glied als Klöppel für die Glocke |
| Nesrins Lampen | 3 | Mottenpalmen, Stiefelspuren, Lampe im Strahl | heller Kreis um den Karren wächst | **Fächer:** kühlt doppelt so schnell |
| Nesrin | – | von Stein zu Stein, dann der Kampf | ihr Strahl verfolgt euch | Handspiegel, Funke für die Laterne am Tor, Tarik zieht ein |

Zur Wahl stehen Licht für sieben Dörfer, Tarik putzt Spiegel, Wasser für die Reisenden, Reste der Kette, Der Lampenfresser, Die Händler ohne Lampe, Dunkler als dunkel, Jorids Farben (Wunsch) und zwei Rückwege: Muschelpulver aus dem Heiligtum und Kurbelgriffe aus dem Wald. Alle 16 Aufträge haben einen eigenen Abschnitt und einen eigenen Höhepunkt (`docs/MISSIONEN.md`).

## Die Regel wird geübt, bevor Nesrin sie prüft
| Nesrins Kampf verlangt | geübt in |
|---|---|
| hinter Steinen Schutz suchen | überall, mit Nachdruck auf dem Weg zum Turm |
| zwei Spiegel so drehen, dass der Strahl sie trifft | Licht umlenken: Große Spiegel, Reste der Kette |
| im wandernden Schatten bleiben (dritte Phase) | Wandernder Schatten: Kasimirs Spur, Tarik, Nesrins Lampen |
| Geblendete angreifen | Kurbeln, Lampenmacher, Kasimir |

## Fortschritt, den man sieht
- **Reisekarte:** fünf Rauten und die Krone für Nesrin, dazu bei jedem Schritt seine Belohnung.
- **Am Start jedes Auftrags** steht je geschafftem Schritt eine brennende Lampe, die sechste nach Nesrin.
- **Im Hof** erzählen alle etwas anderes, sobald ein Schritt geschafft ist. Nach Nesrin brennt ihr Funke in der Laterne am Tor.
- **Schlussfilm** `f_sands`: Nesrin kommt vom Turm herunter, die Lampen am Weg gehen an.

# Entscheidungen
- **„Haken“ heißt „Nagel“.** Das Paket nennt einen Haken, an dem die Kette oben hängt. `GESCHICHTE.md` und alle Texte der Etappe 5 sagen „Nagel“. Dabei bleibt es. Die Überleitung spricht Reesa nach Nesrins Sieg, aber erst mit eingeschalteter Etappe 5. Bei `VITE_ETAPPEN=4` ist davon nichts zu sehen.
- **Härte und Erfahrung** (`QUEST_GRIT.lightsands`): Gegner 1,3-faches Leben, Boss und Kasimir 1,4-faches. In den Rückwegen 2-fach, denn im alten Gebiet hilft kein Zuschlag des Gebiets. Erfahrung 0,035, damit Level 30 weiter erst in Etappe 6 kommt (`tests/stages.curve.test.ts`).
- **Der Titel lädt nicht mehr.** Licht fangen und die beiden neuen Abläufe kommen erst mit der ersten Auftragskarte (`src/data/quests/late.ts`).
- **Freie Aufträge je Schritt: 0, 2, 2, 2, 3.** Der Anfang ist gleich Geschichte, danach wählt man. Freiwilliges steht immer daneben. Wer aus früheren Kapiteln noch Aufträge übrig hat, bekommt sie wie überall mit angeboten.
- **Alte Stände:** Wer Nesrin schon besiegt hat, hat das Kapitel fertig und alle Belohnungen. Wer die Wüste nur offen hatte, beginnt vorn.

# Gemessen
Vier erspielte Helden, je Klasse einer, die alle Kapitel, die Frostkrone, die Türen und das Jagdbrett gespielt haben (Level 29). Der Laufbot spielt mit der Übung eines durchschnittlichen Menschen, `tests/human.ts` rechnet seine Zeit auf einen Menschen um.

| Auftrag | Mittel (min) | kürzester bis längster Lauf | Siege |
|---|---:|---|---|
| Kasimirs Spur | 9,2 | 7,9 bis 10,5 | 4 von 4 |
| Die Lampenmacher | 8,6 | 7,8 bis 9,4 | 4 von 4 |
| Die drei großen Spiegel | 7,5 | 6,9 bis 8,3 | 4 von 4 |
| Der letzte Hauptmann | 8,1 | 4,6 bis 10,4 | 3 von 4 |
| Nesrins Lampen | 10,9 | 8,4 bis 12,1 | 3 von 4 |
| Nesrin | 8,7 | 7,1 bis 10,4 | 4 von 4 |
| Licht für sieben Dörfer | 7,9 | 7,5 bis 8,2 | 4 von 4 |
| Tarik putzt Spiegel | 7,4 | 6,8 bis 8,6 | 4 von 4 |
| Wasser für die Reisenden | 8,9 | 8,0 bis 10,2 | 4 von 4 |
| Reste der Kette | 6,9 | 6,0 bis 7,6 | 4 von 4 |
| Der Lampenfresser | 6,8 | 5,7 bis 8,1 | 4 von 4 |
| Die Händler ohne Lampe | 6,9 | 6,5 bis 7,2 | 4 von 4 |
| Dunkler als dunkel | 9,6 | 8,5 bis 10,9 | 3 von 4 |
| Drei Farben für Jorid | 8,1 | 7,6 bis 8,6 | 4 von 4 |
| Pulver für blinde Spiegel | 6,9 | 6,0 bis 7,8 | 4 von 4 |
| Griffe für die Kurbeln | 7,7 | 7,2 bis 8,3 | 4 von 4 |

- **Kapitel:** 3,0 Stunden im Mittel, davon 2,0 Stunden in Aufträgen und 4 Minuten Zuflucht je Lauf, gerechnet wie bei Frostkrone und Jagdbrett. Dazu kommen Niederlagen und alles, was jemand freiwillig spielt. Damit liegt es am unteren Rand der gewünschten 3 bis 4 Stunden.
- **Niederlagen:** 3 von 64 Läufen (Kasimir, Nesrins Lampen, Dunkler als dunkel, jedes Mal eine andere Klasse), 4 Stürze.
- **Wege:** 179 bis 268 m je Auftrag, immer nach vorn. Der Bot läuft zwischen zwei Ereignissen im längsten Fall 48 bis 93 m, wie in den anderen Kapiteln.
- **Zeichenkosten** (iPhone, `kosten.mjs --orte auftrag:…`, fünf Aufträge): höchstens 110 Zeichenaufrufe und 213.000 Dreiecke. Erlaubt sind 150 und 250.000.

Nachmessen: `node e2e/kapitellauf.mjs` und `KIT=<pfad>/stand QUEST=sands_trail,… SEEDS=1,2,3,4 VITE_ETAPPEN=4 npx vite-node tests/missions.play.ts`.

# Geprüft
- **Allein:** alle 16 Aufträge vom Bot mit jeder Klasse gespielt (64 Läufe, siehe oben), dazu die Regeln in `tests/world.quests.light.test.ts` und der Kapitelverlauf in `tests/meta.chapter.sands.test.ts` (60 Reihenfolgen, mit Niederlagen).
- **Im Browser:** das ganze Kapitel dreimal vom Portal bis zum letzten Gespräch: hoch (393x852) mit Wächter und Seelenruferin, quer (852x393) mit Arkanistin, je 16 Läufe mit einer Niederlage. Die ersten beiden Durchgänge liefen vor den letzten Feinheiten an Härte und Texten, der dritte fast mit dem Endstand. Jedes Mal wurde zweimal zwischen den Aufträgen und einmal mitten im Lauf neu geladen. Kein Hänger, keine falsche Buchung, kein Seitenfehler (`e2e/kapitellauf.mjs --kapitel lightsands --stand <Held>`).
- **Gemeinsam** über den echten Dienst (`e2e/kapitel-gemeinsam.mjs`): Die drei großen Spiegel und Nesrin mit Dazukommen samt Neuladen, mit Weggang eines Mitspielers und zu viert mit Leitungsabriss. Das Muschelpulver mit Dazukommen und Weggang.
- **Bilder:** jeder Raum aller 16 Aufträge und jedes Ziel im laufenden Kampf angesehen, dazu fünf Standbilder des Schlussfilms. `texte.txt` gelesen. Dabei gefunden und behoben: Die Ankunftssätze kamen nur beim ersten Auftrag.
- **Schalter:** Mit Etappe 3 sind alle 193 übrigen Auftragskarten und zehn ganze Läufe Zeichen für Zeichen gleich wie auf der Grundlage. `e2e/etappen.mjs` findet nichts aus der Wüste. Es meldet fünf Zeilen aus den Patchnotes der schon freigegebenen Etappen, die nicht von hier stammen.
- **Karten:** Nichts steckt ineinander, im Kartenhelfer entsteht dieselbe Karte wie auf dem Server. Das Kapitel macht den Kartenbau nicht langsamer (gemessen gegen die Grundlage).

- **Schlussgespräch:** Nesrin zerfällt nicht mehr, während sie erzählt. Sie sitzt vor den Helden, oberhalb des Dialogfelds und frei von Truhe und Portal, bis alle heimkehren (`src/sim/world/lightEnd.ts`). Im Browser hoch und quer angesehen, allein und zu dritt im Test. Ihr Dialogsymbol ist jetzt ein Leuchtturm.

# Offen
- **Kein Mensch hat das Kapitel gespielt**, und auf einem echten iPhone lief es nicht. Alle Minuten sind umgerechnete Botzeiten.
- **Dauer am unteren Rand:** 3,0 Stunden. Soll es länger sein, genügt `CHAPTER_QUESTS.lightsands` in `src/data/pace.ts`. Ohne Wiederholung gibt der Vorrat aber nur zehn freie Aufträge her, neun davon sind schon verlangt.
- **Zu viert** wurden Kasimir und die übrigen Aufträge nicht im Browser gespielt, nur Spiegel und Nesrin.
- **Einmal wich eine Karte ab.** In einem CI-Lauf entstand `mistsea 23` (Nebelmeer) im Browser mit drei Requisiten weniger als auf dem Server. Derselbe Stand bestand im zweiten Anlauf, und je 2.000 gezielt gebaute Karten auf Grundlage und Zweig wichen nie ab. Die Ursache ist nicht gefunden. Vorsorglich ist der gemeinsame Kartenbau (`canvas.ts`, `walk.ts`) wieder genau der der Grundlage. Kommt es noch einmal vor, bitte nachgehen: Gemeinsames Spiel hängt daran.
- **Der Zeittest der Wüste schwankt** auf den CI-Rechnern um seine Grenze (`tests/world.lightsands.test.ts`). Die Leitung misst ihn auf ihrem Stand öfter.
- **Eigene Klänge fehlen.** Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6. Vorerst klingt Verwandtes.

# Vorschlag für die Patchnotes
1. Neues Kapitel: die Wüste am Leuchtturm mit 15 Aufträgen, jeder an einem eigenen Ort!
2. Kasimir, der letzte Hauptmann, will das letzte Sonnenlicht stehlen. Haltet ihn auf!
3. Fangt das Licht vom Turm mit Spiegeln ein und bleibt im wandernden Schatten.
4. Nach jedem Abschnitt gibt es etwas für die Wüste, zum Beispiel Kopftücher gegen die Hitze.
5. Nesrin schenkt euch einen Handspiegel. Damit blendet ihr Gegner, wo immer ihr seid.
