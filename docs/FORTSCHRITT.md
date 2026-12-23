# Fortschritt: Tempo von Level 1 bis zum Vollausbau

Alle Stellschrauben stehen in `src/data/pace.ts`. Dazu kommen die Seltenheiten (`RARITY_DEF` in `src/data/items/generate.ts`), der Pechschutz (`src/sim/loot.ts`) und die Erfahrung je Kopf in Gruppen (`xp` in `src/sim/party.ts`).

## Messen

`TEMPO=1 npx vitest run tests/meta.tempo.test.ts` spielt je Klasse drei Spielstände von Null an durch 100 Expeditionen und gibt den Verlauf aus (etwa eine Minute). `TEMPO=real` spielt je Klasse eine Laufbahn mit dem Bot auf echten Karten.

- **Hochrechnung:** echte Spielstand-Aktionen und echte Beutewürfe. Umfang je Gebiet (Minuten, Gegner, Eliten, Truhen, Erfahrung) aus 25 echten Läufen allein. Der Ausgang wird nach der Stärke des Helden gewürfelt.
- **Spielzeit:** Minuten des Bots mal 1,5, weil Menschen suchen und lesen, dazu 3,5 Minuten Zuflucht je Rückkehr. Beide Faktoren sind Annahmen, nicht an Spielern gemessen. Verhältnisse zwischen vorher und nachher hängen kaum davon ab.
- **Grenzen:** Der Modellspieler verliert in der Geschichte selten (0 bis 2 Niederlagen). Wer öfter scheitert, braucht länger.

## Vorher und nachher

Spielstunden, Mittel über vier Klassen und drei Startwerte.

| Meilenstein | vorher | nachher |
| --- | ---: | ---: |
| Level 5 | 0,5 | 1,2 |
| Level 10 | 1,1 | 2,7 |
| Level 20 | 2,6 | 5,8 |
| Level 30 | 4,8 | 12,2 |
| Verlorene Wälder bezwungen | 0,3 | 0,3 |
| Ruinen von Valtheris bezwungen | 0,6 | 1,2 |
| Versunkenes Heiligtum bezwungen | 0,9 | 1,7 |
| Aschelande bezwungen | 1,2 | 2,7 |
| Zitadelle bezwungen, Ende der Handlung | 1,5 | 3,6 |
| Veteran offen | 0,6 | 1,2 |
| Albtraum offen | 1,5 | 4,4 |
| Eclipse offen | 4,4 | 8,9 |
| Zitadelle auf Eclipse bezwungen | 6,0 | 10,8 |
| Erstes Gebäude | 0,3 | 0,3 |
| Drei Ausbauten | 0,4 | 0,5 |
| Alle Gebäude auf Stufe 1 | 1,4 | 1,4 |
| Alle Gebäude auf Stufe 2 | 2,6 | 4,3 |
| Vollausbau der Gebäude | 4,0 | 12,6 |
| Heiligtum vollständig | 3,8 | 10,9 |
| Alle Fähigkeiten erlernt | 2,3 | 5,2 |
| Erster epischer Fund | 0,3 | 0,3 |
| Erster legendärer Fund | 0,7 | 1,7 |
| Erster mythischer Fund | 5,5 | 9,9 (11/12) |
| Fünf legendäre Stücke angelegt | 3,4 | 9,5 (11/12) |
| Erstes Stück +10 | 4,9 | 12,7 |
| Alles auf +10 | 8,7 (11/12) | 19,9 (10/12) |
| Expeditionen bis zum Ende der Handlung | 5 bis 6 | 12 bis 14 |

In Klammern: So viele der zwölf Laufbahnen erreichen es innerhalb von 100 Expeditionen (vorher 70).

## Zielkurve

1. **Die ersten 30 Minuten bleiben dicht.** Level 2 kommt mit der ersten Expedition, auch nach den meisten Niederlagen. Das erste Gebäude steht nach der ersten Rückkehr, das dritte nach der zweiten.
2. **Geschichte: 12 bis 14 statt 5 bis 6 Expeditionen,** etwa drei je Gebiet. Gemessen hat sich gezeigt, dass eine flachere Kurve allein nichts streckt: Helden gewinnen auch vier bis acht Level unter der Empfehlung. Deshalb öffnet sich ein Gebiet erst, wenn der Boss davor besiegt ist **und** ein Level erreicht ist (4, 6, 9, 12).
3. **Freischaltungen einzeln.** Albtraum ab Level 16, Eclipse ab Level 27, jeweils nach dem Boss. Vorher kamen Gebiete im Takt jeder Expedition.
4. **Level 30 und Vollausbau liegen weit hinter dem Endboss.** Der Bedarf wächst bis Level 20 gleichmäßig und danach steil. Neue Inhalte finden zwischen Level 12 und 30 Platz, ohne die Kurve zu ändern.
5. **Kein leeres Mahlen.** Bis Level 30 bringt jede gewonnene Expedition mindestens einen Aufstieg, Ausbau, Rang, eine Fähigkeit, einen besseren Fund oder eine Schmiedestufe (geprüft in `tests/meta.tempo.test.ts`). Es gibt keine Wartezeiten.
6. **Kämpfe bleiben gleich.** Gegnerlevel und Empfehlungen sind unverändert. Verstärken und Heiligtum kosten mehr, damit Helden nach mehr Expeditionen nicht zu stark in dieselben Gebiete kommen.

Bosskämpfe mit gewachsenen Helden und Bot, je Gebiet und Klasse auf dem Level der Öffnung und zwei darüber (32 Kämpfe): vorher 31 Siege in 122 bis 348 Sekunden, nachher 32 Siege in 90 bis 302 Sekunden.

## Echte Laufbahnen als Gegenprobe

Je Klasse eine Laufbahn auf echten Karten, vorher 11, nachher 14 Expeditionen. Ende der Handlung:

| Klasse | vorher | nachher |
| --- | --- | --- |
| Wächter | 6 Expeditionen, 2,3 Std. | 13 Expeditionen, 4,8 Std. |
| Arkanist | 10 Expeditionen, 3,0 Std. | 13 Expeditionen, 3,8 Std. |
| Seelenrufer | 10 Expeditionen, 2,6 Std. | 14 Expeditionen, 4,5 Std. |
| Schattenläufer | nach 11 noch in den Aschelanden | nach 14 noch in den Aschelanden |

Der Schattenläufer des Bots scheitert vorher wie nachher wiederholt in den Aschelanden, oft schon in den ersten Räumen. Das ist keine Folge des Tempos, aber dort lohnt eine Prüfung mit Menschen.

## Seltene Funde

Legendäres fällt ab Gegenstandslevel 10 (vorher 5) und rund 40 % seltener, Mythisches 60 % seltener, Episches rund ein Viertel seltener. Der Pechschutz greift nach 50 bis 100 statt 30 bis 75 Funden. Der erste Sieg über einen Boss bringt auf Veteran Episches, ab Albtraum Legendäres.

## Gruppen

Erfahrung je Kopf mit Bots, allein = 100:

| Gruppe | vorher je Sieg | nachher je Sieg | vorher je Minute | nachher je Minute |
| --- | ---: | ---: | ---: | ---: |
| zu zweit | 124 | 111 | 125 | 113 |
| zu viert | 137 | 111 | 143 | 118 |

Dafür hat Erfahrung in `PARTY` einen eigenen Wert (`xp`: 1 / 0,85 / 0,68 / 0,55). Die Fundchancen sind unverändert. Zu dritt ist nicht gemessen, der Wert liegt dazwischen.

## Vorhandene Spielstände

- Level, Punkte, Gebäude, Ausrüstung, Gebiete und Grade bleiben, auch unterhalb der neuen Schwellen.
- Der angefangene Erfahrungsbalken behält seinen **Anteil**: halb voll bleibt halb voll. `xpCurve` am Charakter merkt sich die Fassung der Kurve, umgerechnet wird genau einmal, in Browser und Server durch dieselbe Funktion (`repairCharacter`).
- Kein neues Speicherformat. Ein noch offener alter Client kennt `xpCurve` nicht und behält das Feld. Er kürzt höchstens den angefangenen Balken, nie ein Level.
- **Kurve ändern:** `XP_CURVE` erhöhen und die bisherige Formel in `OLD_XP` aufnehmen.

## Was als Nächstes kommt

Das Ergebnisbild zeigt bis zu drei nächste Schritte (`src/meta/next.ts`): Gebiet oder Grad, Fähigkeit, Ausbau. Reisekarte und „Dein Weg“ nennen das nötige Level, sobald nur noch das Level fehlt.
