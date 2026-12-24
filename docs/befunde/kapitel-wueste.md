# Kapitel Wüste am Leuchtturm (Etappe 4)

Zweig `claude/eclipse-p-klang`. Form nach `kapitel-frostkrone.md` (Teil 1). Eingemischt ist `claude/eclipse-j-inhalte` (Fassung 43) mit Ls Korrekturen zu Etappe 4 und Hs Kapitel Frostkrone.

Statt zwei Läufen sind es jetzt 15 bis zu Nesrin, geschätzt gut drei Stunden. 16 Aufträge, neun Arten, eine davon neu.

## Die Geschichte in fünf Sätzen
1. Kasimir, der letzte Hauptmann, will das Licht aus dem Leuchtturm stehlen, und Jorid kennt seine alten Lagerplätze.
2. Dort findet ihr heraus, dass er Lampenmacher eingesperrt hat, weil nur sie Gläser für Sonnenlicht schleifen können.
3. Die Befreiten verraten, dass sein Lager im Dunkeln liegt, also füllt ihr drei große Spiegel mit Turmlicht.
4. Ihr besiegt Kasimir, holt das zwölfte Kettenglied und findet bei ihm Nesrins gestohlene Lampen.
5. Ihr bringt sie zurück, aber Nesrin sieht nur Fremde mit ihren Lampen und hält euch für Diebe.

## Abschnitte
| Nr. | Schritt, Level | Art | Warum | Belohnung (nur in der Wüste) |
|---:|---|---|---|---|
| 1 | Kasimirs Spur, 28 (Jorid) | Spurensuche | Wer seine alten Lager durchsucht, weiß, wie er an das Licht kommen will. | **Der Wasserschlauch:** ein Trank mehr |
| 2 | Die Lampenmacher, 28 (Reesa) | Befreiung | Sie sollen Kasimir Gläser für das Sonnenlicht schleifen. | **Die Kopftücher:** ein Viertel langsamer heiß |
| 3 | Die drei großen Spiegel, 28 (Ysolde) | **Licht fangen** (neu) | Kasimirs Lager liegt so dunkel, dass es niemand findet. | **Geölte Kurbeln:** Der Strahl bleibt 13 statt 9 Sekunden |
| 4 | Der letzte Hauptmann, 29 (Jorid) | Jagd auf Kasimir, vorher zwei Wachposten | Er ließ Jorid einsperren und trägt das zwölfte Glied. | **Kasimirs Handbuch:** Geblendete erleiden 40 statt 30 % mehr Schaden |
| 5 | Nesrins Lampen, 29 (Reesa) | Bergung | Kasimir hat sie gestohlen; vielleicht hört Nesrin dann zu. | **Tariks Fächer:** im Schatten doppelt so schnell abkühlen |
| – | Nesrin, 29 (Ysolde) | Boss | Nur sie weiß, wie Karhaz die Sonne festgebunden hat. | wie bisher |

## Freie Aufträge
| Auftrag | Wer | Art |
|---|---|---|
| Licht für sieben Dörfer | Maera | Licht fangen |
| Tarik putzt Spiegel | Reesa | Geleit |
| Wasser für die Reisenden | Talla | Halten (ein Brunnen statt eines Feuers) |
| Reste der Kette | Brannoc | Siegel brechen |
| Der Lampenfresser | Jorid | Jagd |
| Die Händler ohne Lampe | Reesa | Befreiung |
| Dunkler als dunkel | Talla | Dunkle Stunde |
| Wunsch: Drei Farben für Jorid | Jorid | Spurensuche |
| Rückweg Heiligtum: Pulver für blinde Spiegel | Ysolde | Spurensuche |
| Rückweg Wälder: Griffe für die Kurbeln | Brannoc | Bergung |

## Neue Auftragsart: Licht fangen (`light`)
- An drei Orten steht ein großer Spiegel. Er braucht **15 Sekunden Turmlicht**. Der Strahl kommt von allein vorbei, mit der Kurbel des Raums holt man ihn her; sie leuchtet genau auf den Spiegel.
- **Steht ein Gegner davor, kommt kein Licht an.** Man räumt also den Platz vor dem Spiegel frei, statt nur alles zu besiegen, und das Licht macht einem dabei selbst heiß.
- Ist der Spiegel voll, blitzt er auf: Gegner im Raum vergehen, und der Platz bleibt hell.
- **Keine Sackgasse:** Der Spiegel steht frei von Steinen und Wänden, die Kurbeln ruhen kürzer (12 statt 20 Sekunden), und wer weggeht, findet den Spiegel so voll vor wie vorher.
- **Dazukommen:** Volle Spiegel und der angefangene (höchstens 80 %) ziehen mit um.
- Klang: Beim Füllen steigt ein vorhandener Ton in fünf Stufen. Neue Aufnahmen gibt es keine.

## Kapitelende
Film `f_sands`, 24 Sekunden, drei Einstellungen, nur Untertitel: Nesrin verlässt ihren Turm und entschuldigt sich, die Lampen am Weg gehen nacheinander an, Tarik packt, und über den Dünen wird es heller. Er kommt nur nach dem Kapitelboss und nur für den, der ihn selbst besiegt hat; wer als Gast hilft, sieht ihn nicht. Abspielen: `?debug&film=f_sands`.

![Film](kapitel-wueste-film.jpg)

## Karten beim gemeinsamen Spielen
Beim Dazukommen standen Kurbeln und Steine im Browser an anderen Stellen als im Dienst. **Der Fehler ist älter als dieses Kapitel** und betrifft alle Gebiete: Jeder Rechner baut die Karte selbst, und `Math.sin`, `cos` und `atan2` runden in Chrome 159 und Node 22 in der letzten Stelle verschieden. In den Wäldern waren die Abstände winzig. In der Wüste kippte aber die Wahl zwischen gleich guten Plätzen, dann fehlten Steine oder standen anderswo.

Der Kartenbau nutzt jetzt eigene Winkelfunktionen (`src/core/exact.ts`), bitgleich mit denen von Node 22. Die Karten im Dienst bleiben dadurch, wie sie sind (132 Karten verglichen, alle gleich). Chrome gegen Node: vorher wichen 24 von 72 Karten ab, jetzt keine. Bei der langsamsten Karte kostet das rund 8 ms von 62. Ein Test achtet darauf, dass neue Dateien im Kartenbau `import { exact as Math }` benutzen.

## Zahlen
Gemessen mit dem Laufbot, je Auftrag und Ort ein Startwert, Helden ein Level über dem Auftrag.

| Klasse | Siege | Mittel je Sieg |
|---|---:|---:|
| Wächter | 40 von 42 | 6,6 min |
| Schattenläufer | 39 von 42 | 4,6 min |
| Arkanist | 30 von 42 | 4,5 min |
| Seelenrufer | 31 von 42 | 5,9 min |

- **Dauer:** 15 Läufe zu 5,5 Botminuten mal 1,5 plus 4 Minuten Zuflucht ergeben rund 3,1 Stunden. Das ist eine Schätzung, kein Mensch hat das Kapitel durchgespielt.
- **Erfahrung (`QUEST_GRIT` in `src/data/stages.ts`):** Die Wüste bekommt 0,05 der üblichen Erfahrung je Auftrag, die Frostkrone behält Hs 0,13. Mit 0,13 in der Wüste stand ein Held schon nach Etappe 4 auf Level 30; so ist er frühestens in der sechsten Etappe dort, wie es der Kurventest verlangt. Funde und Rohstoffe bleiben ganz.
- **Härte:** Zuschlag 1,2 auf das Leben wie in der Frostkrone.

## Geprüft
- Neue Tests: `world.quests.light` (Karte, Regeln, Umzug, allein bis zu viert, einer geht, gleicher Verlauf, Belohnungen, Kasimir), `meta.chapter.sands` (60 Wege bis zu Nesrin, Laden, alte Spielstände, Gespräche, Film), `core.exact`, dazu die ausgeschaltete Etappe in `stages.light.off`.
- **Ausgeschaltet** gibt es kein Kapitel, keinen Auftrag, kein Gespräch und keine Belohnung. Die Ladegrenzen halten.
- **Alte Spielstände:** Wer Nesrin schon besiegt hat, ist fertig und hat alle Belohnungen. Wer die Wüste nur offen hat, beginnt mit Abschnitt 1.
- Im Browser quer (1280 × 720) und hochkant (393 × 852): Portal, Lauf, Karte, Abrechnung und Film.
- **Gemeinsam über den echten Dienst** mit echten Browsern (`node e2e/kapitel-gemeinsam.mjs --etappen --nur sands_mirrors,sands_marshal,sands_lamps,sands_nesrin`): später dazukommen und zurückkehren, Gastgeber geht, zu viert mit Verbindungsabriss. Alle zwölf Fälle bestanden, die Karte war auf allen Geräten gleich. Zwei brauchten einen zweiten Anlauf, weil auf der Prüfmaschine nebenher anderes lief und ein Fenster zu langsam lud.

![Portal, Lauf, Karte und Abrechnung](kapitel-wueste.jpg)

## Offen
- Klang ist nur gemessen, nicht gehört.
- Safari, Firefox und echte Telefone sind ungeprüft.
- In „Griffe für die Kurbeln“ pendelte der Bot auf einer von mehreren Karten der Höfe (`w_hoefe`, Startwert 505) zwischen zwei Räumen. Das liegt am Weg des Bots auf der alten Waldkarte.
- Arkanist und Seelenrufer verlieren mit dem Bot etwa jeden vierten Auftrag; vor dem Kapitel war es auf freier Expedition ähnlich oder schlechter.
- `tests/figures.morning.test.ts` (Mechthilds Webarme) fiel in einem vollen Testlauf einmal durch und war danach dreimal grün. Der Test hängt an einer zufälligen Ruhebewegung und gehört nicht zu diesem Kapitel.

## Vorschlag für die Patchnotes
**Die Wüste am Leuchtturm hat jetzt ein eigenes Kapitel.** 15 Aufträge führen zu Nesrin: Folgt Kasimirs Spur, befreit die Lampenmacher und dreht das Licht des Leuchtturms auf alte Spiegel. Für jeden Abschnitt bekommt ihr etwas, das euch in der Wüste hilft. Und am Ende geht dort endlich wieder das Licht an.
