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
- **Freie Aufträge je Schritt: 0, 2, 2, 2, 3.** Der Anfang ist gleich Geschichte, danach wählt man. Freiwilliges steht immer daneben.
- **Alte Stände:** Wer Nesrin schon besiegt hat, hat das Kapitel fertig und alle Belohnungen. Wer die Wüste nur offen hatte, beginnt vorn.

# Gemessen
MESSUNG

# Geprüft
PRUEFUNG

# Offen
OFFEN

# Vorschlag für die Patchnotes
1. Neues Kapitel: die Wüste am Leuchtturm mit 15 Aufträgen, jeder an einem eigenen Ort!
2. Kasimir, der letzte Hauptmann, will das letzte Sonnenlicht stehlen. Haltet ihn auf!
3. Fangt das Licht vom Turm mit Spiegeln ein und bleibt im wandernden Schatten.
4. Nach jedem Abschnitt gibt es etwas für die Wüste, zum Beispiel Kopftücher gegen die Hitze.
5. Nesrin schenkt euch einen Handspiegel. Damit blendet ihr Gegner, wo immer ihr seid.
