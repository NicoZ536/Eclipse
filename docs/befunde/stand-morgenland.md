# Stand Kapitel „Das Land im Morgen“ (Etappe 8), ruht

Zweig `claude/eclipse-r-kapitel23`. Zuerst werden die Missionen des Grundspiels umgebaut (`docs/MISSIONEN.md` auf `claude/kind-ptolemy-tos089`), danach kommt dieses Kapitel an die Reihe.

## Fertig
- Ganzes Kapitel mit 5 Abschnitten, 16 Aufträgen, Morgenzug, Belohnungen, Schlussfilm und Schlussgesprächen. Einzelheiten, Messwerte und Bilder: `kapitel-morgenland.md`.
- Texte aller Kapitel nach dem Ende gegen die Gesamtgeschichte geprüft: `geschichte-gesamt.md`, Abschnitt 5.
- Voller Testlauf am 24.12.2026 auf 495d38f0 grün (331 Dateien, 7447 Tests). Die CI war zu diesem Zeitpunkt noch in der Warteschlange.
- Eingemischt: `eclipse-j-inhalte` bis fb6c13dd, `eclipse-h-beute`. Ohne Etappe 8 ist nichts davon sichtbar.

## Was nach den neuen Regeln zu ändern ist
| Regel | Heute | Zu tun |
|---|---|---|
| Ein Auftrag, ein Abschnitt | Aufträge teilen sich die Schauplätze `m_*`, bis zu drei je Auftrag | je Auftrag ein Grundriss `q_morning_…`; die alten Kennungen bleiben für gespeicherte Läufe |
| Der Weg geht nach vorn | nicht gemessen | Start, Ziele und Ende hintereinander, Portal am letzten Raum |
| Tragen höchstens 25 m | „Äpfel für alle“ und „Das Glas für Linns Zimmer“ nutzen die alte Bergung | mitfahrenden Wagen aus V1 übernehmen |
| An jedem Ziel etwas anderes | Morgenzug: an jedem Halt derselbe Ablauf mit anderem Verlorenen; übrige Arten wie bisher | `beats` je Auftrag festlegen, drei verschiedene in der Geschichte |
| Eigener Höhepunkt | vorhanden bei Mechthild, der Glocke und Linns Laterne mit Halvar und Edda | für die übrigen Aufträge festlegen |
| Nichts steckt ineinander | nur Tücher und Ziele geprüft | mit der Prüfung aus V8 über alle Karten laufen |

Die Rückwege gehören dem Gebiet, in dem sie spielen: `morning_glass` den Aschelanden, `morning_roses` den Wäldern.

## Beim Weitermachen
1. Den Stand mit den neuen Missionen einmischen. Die Zeile `QUEST_GRIT` in `src/data/stages.ts` ändern auch die anderen Kapitel, alle Einträge behalten.
2. Auf Abschnitte und Abläufe umstellen, zuerst die fünf Schritte der Geschichte.
3. Dauer und Härte neu messen: `node e2e/etappenkurve.mjs <ordner>`.
4. Gemeinsam prüfen: `VITE_ETAPPEN=alle node e2e/kapitel-gemeinsam.mjs --nur morning_lantern,morning_sleepless,morning_albrecht`.
