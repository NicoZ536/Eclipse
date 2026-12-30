# Der Editor als vollständige Game Engine (Pakete H1–H5)

## Anlass, wörtlich vom Auftraggeber
„Mir ist es wichtig, dass ich mit dem Editor rein theoretisch komplett alleine entwickeln kann ohne deine Hilfe und das so einfach wie es geht, also ohne selber Code zu schreiben (z. B. mit Blaupausen wie bei Unreal Engine), also so dass ich wirklich KOMPLETT alleine entwickeln kann und auch selber Updates bringen kann. Jeder Aspekt von dem ganzen Spiel. Es soll halt wie eine eigene Game Engine sein, die nicht nur explizit auf das Spiel ausgelegt ist, sondern dass man damit auch in der Theorie ein anderes Spiel machen kann.“

## Maßstab
Eine Person ohne Programmierkenntnisse kann allein mit Maus und Tastatur im Editor:
1. jeden vorhandenen Inhalt des Spiels öffnen, verstehen, ändern und ersetzen,
2. jede Art Inhalt von Grund auf neu anlegen,
3. eigenes Verhalten als Blaupause bauen,
4. ihr Ergebnis prüfen, als Update veröffentlichen und zurücknehmen,
5. ein anderes Spiel aus einer leeren Vorlage beginnen und als spielbares Paket ausgeben.

Einfach heißt: Vorlage wählen, sofort etwas Lauffähiges haben, dann verändern. Einsteiger sehen Karten und Auswahlfelder; wer tiefer will, klappt die Blaupause auf. Beides beschreibt denselben Inhalt.

## Pakete
| Paket | Aufgabe | Eigene Dateien |
| --- | --- | --- |
| H1 Blaupausen | Kern der Blaupausen und ihr Editor; die Bausteinarten für alles Allgemeine | `src/pack/scripting/**`, `src/pack/shape/scripts.ts`, `src/pack/sim/scripts.ts`, `src/editor/modules/scripting/**`, `src/editor/ui/graph.ts` |
| H2 Veröffentlichen | Update aus dem Editor heraus prüfen, als Testfassung spielen, veröffentlichen, zurücknehmen | `server/**` (Inhalt), `src/pack/content/**`, `src/pack/live*.ts`, `src/contracts/release.ts`, `src/editor/modules/release/**`, `tools/einspielen/**` |
| H3 Kampf und Figuren | Klassen, Fähigkeiten, Waffen, Gegenstände, Talente, Segen, Gegner, Bosse, Begleiter von Grund auf | `src/editor/modules/forge/**`, `src/pack/shape/{abilities,creatures,gear,classes}.ts`, `src/pack/sim/forge/**` |
| H4 Welt und Geschichte | Gebiete, Karten, Zuflucht, Aufträge, Gespräche, Personen, Läden, Kapitel | `src/editor/modules/story/**`, `src/pack/shape/{regions,quests,dialogue,campaign}.ts`, `src/pack/sim/story/**`, Ergänzungen an Welt und Szene |
| H5 Spielrahmen | Menüs, Anzeige, Steuerung, Kamera, Spielregeln, Texte und Sprachen; neues Spiel aus leerer Vorlage; Ausgabe als eigenes Paket | `src/editor/modules/game/**`, `src/pack/shape/{game,menus,controls,texts}.ts`, `src/pack/view/game/**`, `src/editor/modules/ui-editor/**` |

Gleichzeitig laufen F1–F3 (Film), G1 (Animation), G2 (Figuren im Film), G3 (Kamera und Anfasser), G4 (Objektwerkstatt), G5 (Effekt-Editor und Lückenliste).

## Gemeinsame Absprachen
**Eine Blaupause, viele Besitzer.** H1 erweitert die vorhandene Form `Script` additiv um `owner`:
```ts
export type Owner =
  | { kind: 'level' }                         // wie bisher: gilt für Welt oder Gebiet
  | { kind: 'game' }                          // Spielregeln, läuft immer
  | { kind: 'type'; id: string }              // eigener Baustein, von dem Exemplare gesetzt werden
  | { kind: 'ability' | 'item' | 'creature' | 'object' | 'quest' | 'dialogue' | 'menu'; id: string };
```
Neue Bausteinarten meldet jedes Paket an der einen Stelle an (`src/pack/scripting/nodes.ts`, `NODES`), in einer eigenen Datei `src/pack/scripting/nodes/<paket>.ts`. Ereignisse sind Bausteine ohne Eingang. H1 pusht Form, `Owner` und Anmeldung zuerst; bis dahin bauen die anderen gegen das Vorhandene.

**Kennungen.** Neuer Inhalt trägt `x_<name>` und kollidiert nie mit Kennungen des Spiels. Verweise laufen über `linkSources`, damit „Abhängigkeiten“ und der Prüfbericht sie kennen.

**Vorhandenes öffnen.** Was heute fest im Programm steht (Ablauf einer Fähigkeit, Phasen eines Bosses, Schritte eines Auftrags), zeigt der Editor als lesbare Blaupause. Ohne Änderung läuft weiter das Original, Schritt für Schritt gleich. Erst „Anpassen“ legt eine eigene Fassung an, die sich so verhält wie das Original; „Original wiederherstellen“ geht immer. Wo eine Übertragung noch nicht möglich ist, sagt der Editor das an Ort und Stelle und bietet die nächstbeste Vorlage an.

**Spielkern.** Blaupausen laufen deterministisch in der Simulation (fester Takt, Weltzufall, keine Uhr, kein DOM), auf dem Spielserver und im Browser gleich. Harte Grenzen je Schritt (Bausteine, Schleifen, erzeugte Figuren, Speicher); wird eine erreicht, hält nur diese Blaupause an und meldet, warum. Kein `eval`, kein `new Function`, keine Netzaufrufe, kein Zugriff auf Konten.

**Veröffentlichen (H2).** Ein Update ist reiner Inhalt, niemals Programmcode.
- Nur mit Entwicklerrolle, am Server geprüft, mit erneuter Eingabe des Passworts bei Veröffentlichen und Zurücknehmen.
- Ablauf: Prüfen → Testfassung (nur für das eigene Konto) → Veröffentlichen → jederzeit zurück zur vorigen Fassung.
- Der Server prüft alles selbst noch einmal (Form, Verweise, Größen, Probekarten, Probeläufe) und vertraut dem Browser nichts.
- Vor jedem Wechsel entsteht eine Sicherung der Datenbank. Laufende Runden spielen mit ihrer Fassung zu Ende; niemand fliegt hinaus.
- Kein Spielstand verliert etwas: Gegenstände und Fortschritte, die eine Fassung nicht kennt, ruhen im Spielstand und erscheinen wieder, sobald sie bekannt sind.
- Alle in einer Gruppe spielen dieselbe Fassung; die Prüfsumme der Regeln bleibt Teil des Grußes.
- Jede Fassung trägt Nummer, Neuigkeiten für die Spieler und ein Protokoll, wer sie wann herausgegeben hat.
- Nach einem Programm-Update wird der veröffentlichte Inhalt neu geprüft. Passt er nicht mehr, läuft das Spiel ohne ihn weiter und der Editor sagt, was zu tun ist.

**Trennung bleibt.** Im normalen Spiel hat das Entwicklerkonto keinerlei Vorteile. Änderungen erreichen andere ausschließlich über „Veröffentlichen“.

**Geschützt.** Kuschel, Gizmo, das Holzschild und seine Bilder sind für jeden Weg gesperrt, auch für Blaupausen und Veröffentlichen.

## Regeln
- Kein Knopf ohne Funktion, keine Attrappen, nichts halb. Lieber ein Bereich vollständig als drei angefangen.
- Jede Änderung ist ein Schritt im Verlauf, wird gespeichert und wirkt nach Neuladen, Veröffentlichen und Einspielen gleich.
- Neue Daten additiv, mit Prüfung gegen kaputte, zu große und fremde Dateien. Alte Projekte öffnen unverändert.
- Ohne veröffentlichten Inhalt bleibt das Spiel Bit für Bit wie heute; die Titelgröße hält ihre Grenzen (`tests/laden.test.ts`).
- Alltagswörter in der Oberfläche, Fachbegriff im Hinweis. Überall Vorlagen, Vorschau, Hilfe direkt am Element.
- Lesbar ab 1180 × 640, bequem bei 1440 × 820.

## Fertig, wenn
- ein Browserlauf mit echter Maus den Bereich von „leer“ bis „läuft im Spiel“ durchspielt, samt Rückgängig, Speichern, Neuladen,
- dasselbe zu zweit auf dem Spielserver gleich läuft,
- Tests die Rechnung, die Grenzen und böswillige Dateien abdecken und alle vorhandenen Tests des Bereichs grün sind,
- `docs/debugging/engine-<paket>.md` in höchstens drei Seiten Bedienung, Grenzen und Prüfungen nennt, dazu eine ehrliche Liste: was sich ohne Code bauen lässt und was nicht.

## Abnahme am Ende
Eine Session, die nichts davon gebaut hat, entwickelt allein im Editor, ohne Code: eine neue Waffe mit eigener Fähigkeit, einen neuen Gegner und Boss, ein neues Gebiet mit Auftrag, Gespräch und Film, ein neues Menüfenster, veröffentlicht das als Testfassung, spielt es zu zweit und nimmt es zurück. Danach beginnt sie ein kleines anderes Spiel aus der leeren Vorlage.
