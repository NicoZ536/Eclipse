# Auftrag: die große Optimierung

Maßstab des Auftraggebers: Das Spiel läuft auf dem iPhone 15 Pro dauerhaft flüssig, ohne heiß zu werden, und niemand sieht einen Unterschied im Bild. „Du wirst es so lange optimieren, bis es flüssig läuft und die bestmögliche Performance hat.“ Nicht das Nötigste tun, sondern alles, was messbar hilft.

## Vorgehen
1. **Lesen:** CLAUDE.md, docs/ARCHITECTURE.md, docs/GRAFIKSTIL-UMSETZUNG.md, `leistung-notizen.md` (Recherche und offene Verdachtsstellen), `leistung-viele.md`.
2. **Recherche vertiefen:** im eigenen Bereich verlässliche Quellen im Original lesen (Hersteller, Browser, three.js-Quelltext in node_modules). Suchauszüge als solche kennzeichnen. Quellen als Links in den Bericht.
3. **Messen, bevor etwas geändert wird:** Ausgangswert ist Fassung 80 (`0c0c80bd`). Vorhandene Werkzeuge: `e2e/perf.mjs`, `muell.mjs`, `ruckler.mjs`, `dauerlauf.mjs`, `takt.mjs`, `nachladen.mjs`, `last.mjs`, `tools/modelle/rechenzeit.mjs`, `?messen`. Mehrere Läufe, Median, Streuung nennen. Hier gibt es keine Grafikkarte: Zeichenzeit nie aus dem Prüfbrowser ableiten, sondern zählen (Aufrufe, Dreiecke, Durchgänge, gezeichnete Bildpunkte, hochgeladene Bytes, Shaderbefehle, Zustandswechsel).
4. **Rangliste:** Kosten mal Wahrscheinlichkeit der Wirkung auf dem iPhone. Größtes zuerst.
5. **Eine Änderung nach der anderen**, danach wieder messen. Bringt sie nichts Messbares, kommt sie zurück. Vorher und nachher stehen im Bericht.
6. **Weiter, bis eine ganze Runde nichts Nennenswertes mehr bringt.**

## Was nicht verhandelbar ist
- **Gleiches Bild:** dieselbe Szene mit festem Startwert und angehaltener Zeit vorher und nachher aufnehmen und Bildpunkt für Bildpunkt vergleichen (hohe und mittlere Qualität, 852x393 bei Dichte 3 und 1920x1080). Jede Abweichung vergrößert ansehen. Kein Weglassen von Schatten, Bewuchs, Stoff, Effekten oder Schärfe. Stufenwechsel dürfen aus der Kamera nicht zu sehen sein.
- **Gleiches Spiel:** Die Simulation bleibt schrittgleich, Karten bleiben bitgleich (`tests/world.same.test.ts`, `tests/core.exact.test.ts`, `node e2e/karten-gleich.mjs`).
- Tests nie abschalten, überspringen oder Grenzen aufweichen. Ladegrößen in `tests/laden.test.ts` gelten.
- Verständlicher Code. Kein Kunstgriff ohne gemessenen Nutzen.
- Aussehen von Kuschel, Gizmo, Reesa und der Platz mit dem Holzschild bleiben, wie sie sind; schneller zeichnen ist erlaubt, wenn das Bild gleich bleibt.

## Bereiche
| | Bereich | Dateien | Zweig | Bericht |
|---|---|---|---|---|
| L1 | Bildaufbau: Durchgänge, Schatten, Leuchthof, Kantenglättung, Reihenfolge, `discard`, Shaderkosten, Auflösungsregler, Speichern und Verwerfen der Puffer | `src/render` Kern und Nachbearbeitung | `claude/opt-bild` | `opt-bild.md` |
| L2 | Figuren: tote Knochen, Haltung, Stoff und Haar, Knochentextur, Zahl der Netze und Aufrufe, Stufen | `src/render/figures`, `src/render/film/cast` | `claude/opt-figuren` | `opt-figuren.md` |
| L3 | Welt und Effekte: Requisiten, Boden, Bewuchs, Wasser, Randbilder, Teilchen, Sichtprüfung, Zusammenfassen, Speicher | `src/render/environment`, `src/render/props`, `src/render/effects` | `claude/opt-welt` | `opt-welt.md` |
| L4 | Hauptfaden und Laden: Simulation, Oberfläche, Ton, Netz, Speichermüll, Kartenbau, Shaderpausen, lange Aufgaben, Nachladen, Archivgröße, Spielserver | `src/sim`, `src/ui`, `src/audio`, `src/app`, `src/net`, `server` | `claude/opt-faden` | `opt-faden.md` |

Muss eine Änderung in fremde Dateien, dann klein halten und im Bericht unter „Für andere Bereiche“ nennen. Größere Eingriffe dort dem zuständigen Bereich notieren.

## Arbeitsweise
- Vier Kerne: höchstens zwei schwere Läufe zugleich, Zeiten nur auf ruhigem Rechner messen, eigene Server selbst beenden.
- Oft committen, nur auf den eigenen Zweig pushen, regelmäßig `origin/claude/kind-ptolemy-tos089` einmischen. Kein Pull Request.
- Nichts mit kostenpflichtigen Diensten erzeugen. Keine Zugangsdaten, Serveradressen oder persönlichen Angaben ins Repo.
- Keine Rückfragen an den Auftraggeber: selbst entscheiden und im Bericht festhalten, Offenes unter „Für den Lead“. Was sich nur am echten Gerät klären lässt, als kurze Messanleitung unter „Am Gerät“.
- Fertig: Bericht mit Tabelle vorher/nachher, `npx tsc --noEmit` sauber, Tests des Bereichs grün.
