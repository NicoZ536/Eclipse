# Umbau des Ladens (Session L)
Ziel: beim Betreten eines Gebiets und während des Films nie über 200 ms am Stück blockieren, gleiches Bild, Gesamtladezeit nicht länger. Grundlage 944784b (Fassung 33).

## Messwerte
`node e2e/takt.mjs`, hohe Stufe, gebauter Stand, Median in ms. Zeichenaufrufe sind abgeschaltet, denn die Softwaregrafik dieses Rechners sagt nichts über echte Geräte. Einzelläufe streuen um etwa ±10 %.

| Ort | Gesamt vorher | nachher | Längste Blockade vorher | nachher |
|---|---|---|---|---|
| Zuflucht | 1544 | 1494 | 465 | 136 |
| Wald | 798 | 773 | 523 | 84 |
| Valtheris | 783 | 789 | 537 | 88 |
| Sanctum | 770 | 755 | 504 | 78 |
| Aschelande | 792 | 830 | 523 | 72 |
| Zitadelle | 834 | 854 | 584 | 84 |
| **Ohne Vorarbeit des Helfers:** | | | | |
| Zuflucht | 2692 | 2343 | 1209 | 131 |
| Wald | 4146 | 4060 | 3262 | 80 |
| Valtheris | 4068 | 4038 | 3038 | 84 |
| Sanctum | 3333 | 3177 | 2399 | 83 |
| Aschelande | 3751 | 3742 | 2771 | 105 |
| Zitadelle | 3229 | 3383 | 2307 | 74 |
| Erste Mission | 3444 | 2405 | 2357 | 126 |

- Vier Läufe je Wert mit Vorarbeit, drei ohne. Der höchste Einzelwert einer Blockade nachher ist 161 ms.
- **Erste Mission mit Vorarbeit:** 1717 ms, längste Blockade 138 ms (ein Lauf). Diese Vorarbeit gab es vorher nicht.
- **Erster Film samt Aufbau dahinter:** längste Blockade 2603 → 148 ms (je ein Lauf auf ruhigem Rechner). Laufen zwei Browser zugleich, kommen einzelne Stücke auf bis zu 320 ms.

## Nachtrag: main steht bei Fassung 36
main enthält den ersten Stand dieses Umbaus (65b421f) schon. Es fehlen dort die späteren Verbesserungen dieses Zweigs. Mit eingemischtem main gemessen (Median aus drei Läufen, mit Vorarbeit), Blockaden in beiden Fällen höchstens 156 ms:

| Ort | main 8348f33, gesamt | dieser Zweig, gesamt |
|---|---|---|
| Zuflucht | 1659 | 1585 |
| Wald | 868 | 804 |
| Valtheris | 852 | 844 |
| Sanctum | 985 | 816 |
| Aschelande | 1109 | 844 |
| Zitadelle | 1107 | 894 |
| Erste Mission | 1414 | 1393 |

Bildvergleich und Film sind vor dem Einmischen gemessen, danach nicht noch einmal.

## Gleiches Bild
- Vergleichsbilder alt gegen neu, sieben Orte, hohe und niedrige Stufe: 12 von 14 auf den Bildpunkt gleich. In der Zuflucht weichen rund 380 Punkte ab (höchstens um 13 von 255), beim alten Stand gegen sich selbst sind es 691. Dort bewegt sich etwas mit der Zeit.
- Nach der letzten Änderung am Vorwärmen sechs Orte auf hoher Stufe wiederholt (ohne Zuflucht): alle gleich.
- Verglichen wird die Umgebung am Startpunkt, ohne Figuren und Effekte.
- Die Shaderprogramme sind an allen sieben Orten dieselben wie vorher.
- `node e2e/laden.mjs` läuft hochkant, quer und am PC fehlerfrei durch.

## Was sich geändert hat
- Umgebung, Vorwärmen und Figuren entstehen in Schritten (`environmentSteps`, `warmSteps`, `FigureStage.casting`). Bricht das Laden ab, räumt die Umgebung ihr Halbfertiges weg.
- Statt zu blockieren, wartet der Aufbau auf Helfer und Grafikkarte (`waitFor`). In den Pausen entstehen Figuren.
- Vor der ersten Mission baut der Helfer deren Requisiten statt derer der Zuflucht.
- Hinter einem Film beginnt der Aufbau erst, wenn dessen Bühne steht, und arbeitet in Stücken von etwa 8 ms.
- Während eines Aufbaus wertet die Stufenwahl den Bildtakt nicht aus (`Renderer.lifting`).
- Einzelheiten in `docs/ARCHITECTURE.md`, Abschnitt „Ladebild und Ladering“. Tests: `tests/render.steps.test.ts`, `tests/prolog.app.test.ts`.

## Offen
- Nicht auf echten Geräten gemessen, vor allem nicht auf iPhone und Safari. Dort dauern Übersetzen und Hochladen anders lang.
- Mittlere Stufe und Räume mit mehreren Spielern sind nicht einzeln gemessen, der Film „Die Laterne“ auch nicht.
- In `src/render/film` ist nichts geändert. Der Vorbau des Films macht vor seinem ersten Bild noch Stücke um 100 bis 140 ms, die Übergabe an die Spielwelt kopiert das letzte Bild am Stück.
