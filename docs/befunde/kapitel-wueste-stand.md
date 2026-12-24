# Stand P: Kapitel Wüste ruht

Zweig `claude/eclipse-p-klang`. Das Kapitel ist spielbar und geprüft, Einzelheiten in `kapitel-wueste.md`. Es wartet, bis die Missionen des Grundspiels umgebaut sind (`docs/MISSIONEN.md`).

## Bitte früh übernehmen: Karten waren je Browser verschieden
Commit `28005ffa`. Chrome und der Dienst rundeten `Math.sin`, `cos` und `atan2` verschieden, darum standen beim gemeinsamen Spielen Steine und Kurbeln an anderen Stellen. Das betrifft alle Gebiete und jeden neuen Kartenabschnitt.
- In Dateien, die an der Karte bauen, steht jetzt `import { exact as Math } from '…/core/exact'`. Das gilt auch für neue Dateien wie `gen/sections/*`.
- `tests/core.exact.test.ts` meldet Dateien unter `gen`, `quests` und `events`, in denen die Zeile fehlt.

## Erfahrung
Kurve 2 und `LATE_XP` 0,1/0,2 wie von der Leitung entschieden, Frostkrone unverändert 0,13, Wüste 0,05. Eingemessen mit der Skizze aus `tests/meta.after.ts` und `tests/stages.curve.test.ts`: Mit 0,13 brachte die Wüste 0,8 Level, und der Arkanist stand nach Etappe 4 schon auf Level 30.
**Nicht gelaufen:** `e2e/etappenkurve.mjs` mit gespielten Kämpfen. Das lohnt sich erst nach dem Umbau, weil sich die Läufe dann ändern.

## Was beim Umbau nach `MISSIONEN.md` zu tun ist
1. **Eigener Abschnitt je Auftrag:** Heute teilen sich 14 Aufträge sechs Ausschnitte (`l_strasse`, `l_stadt`, `l_rand`, `l_doerfer`, `l_kueste`, `l_zelte`), der Boss hat drei Wege. Beide Rückwege nutzen Ausschnitte aus Heiligtum und Wäldern.
2. **Weg nach vorn:** Bergung (`sands_lamps`, `sands_handles`) läuft noch zum Karren zurück. Befreiung und Geleit enden am Startportal.
3. **Drei verschiedene Abläufe je Schritt:** „Licht fangen“ macht an allen drei Spiegeln dasselbe. Idee: einmal die Kurbel verteidigen, einmal einen Spiegelträger vertreiben, der sich ins Licht stellt, einmal den Strahl über zwei Spiegel lenken.
4. **Turm:** Jeder Abschnitt braucht den Leuchtturm als Lichtquelle, er darf außerhalb der Karte stehen (`far` in `gen/layouts.ts`). `sunSpot` in `data/quests/light.ts` stellt Spiegel und Kurbel auf freie Plätze und funktioniert unabhängig vom Grundriss.
5. **Bleibt gültig:** Texte, Gespräche, Belohnungen, Schlussfilm und Auftragskennungen.
