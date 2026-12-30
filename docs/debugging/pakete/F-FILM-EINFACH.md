# Filmbearbeitung „Einfach“ (Pakete F1–F3)

## Ziel
Wer noch nie einen Film geschnitten hat, baut in unter fünf Minuten ohne Anleitung eine Szene: zwei Figuren, drei Einstellungen, ein gesprochener Satz, Musik. Er benutzt dafür nur Klicks und Ziehen im Bild und liest keinen Fachbegriff.

Der heutige Film-Editor kann alles Nötige, überfordert aber beim ersten Öffnen: rund 18 Symbole ohne Beschriftung, „Haltepunkt“, „Übergabe“ und „Balken öffnen“ an erster Stelle, abgeschnittene Spurnamen, eine winzige Zeitleiste, leere Fenster links und rechts.

## Aufbau
Zwei Ansichten desselben Films, umschaltbar oben im Fenster, die Wahl wird gemerkt:
- **Einfach** (Vorgabe): großes Bild, darunter eine Bilderleiste, rechts Karten.
- **Genau**: die bisherige Zeitleiste mit allen Spuren. Nichts davon fällt weg.

Beide ändern denselben Film über `Editor.edit`/`live`. Was in „Genau“ von Hand gesetzt wurde, zeigt „Einfach“ als „eigene Kamerafahrt“ und überschreibt es nur auf ausdrücklichen Klick.

```
┌───────────────────────────────────────────────┬──────────────┐
│                                               │ Kamera       │
│              Bild des Films                   │ Figuren      │
│   (Figuren anfassen, Kamera schwenken)        │ Text         │
│                                               │ Klang        │
├───────────────────────────────────────────────┤ Stimmung     │
│ ▶ Abspielen   0:03 / 0:12      [Einfach|Genau]│              │
│ [Bild 1 3 s] ⤫ [Bild 2 4 s] ⤫ [Bild 3 5 s] [+]│              │
└───────────────────────────────────────────────┴──────────────┘
```

## Regeln für alle drei Pakete
- Jeder Knopf trägt Text. Reine Symbolknöpfe nur für Abspielen, Schließen und „…“.
- Alltagswörter: „Kamera geht näher heran“ statt „Dolly in“, „Dauer“ statt „Länge“, „Ende“ statt „Übergabe“. Zahlen nur, wo sie helfen.
- Nur echte Funktionen. Jede Änderung ist sofort im Bild zu sehen und mit Strg+Z in einem Schritt zurückzunehmen.
- Lesbar ab 1180 × 640, bequem bei 1440 × 820. Nichts abgeschnitten, nichts überlappt.
- Schrift, Farben, Bausteine aus `src/editor/ui`. Keine neuen Abhängigkeiten.
- Schnittstelle: `src/editor/modules/cutscene/simple/contract.ts`. Nur ergänzen.
- Neue Daten im Film nur additiv in `src/pack/shape/cutscenes.ts`, mit Prüfung. Alte Projekte öffnen unverändert.
- Der Schutz für Kuschel und Gizmo bleibt (`forbidden`, `forbiddenRole`).
- Der Spielkern bleibt unberührt; das normale Spiel lädt nichts zusätzlich.

## Pakete und Dateien
| Paket | Aufgabe | Eigene Dateien |
| --- | --- | --- |
| F1 Rahmen | Umschalter Einfach/Genau, Anordnung mit großem Bild (Hierarchie und Inspektor weichen, solange ein Film offen ist, und kommen zurück), Bilderleiste mit echten Vorschaubildern, Dauer durch Ziehen, Reihenfolge durch Ziehen, Übergänge (Schnitt, Überblenden, Schwarz), Abspielen, „Im Spiel ansehen“, Aufräumen der Ansicht „Genau“ (Beschriftungen, technische Felder eingeklappt, Spurnamen vollständig) | `panel.ts`, `cutscene.css`, `simple/{view,board,frame}.ts`, `shell/layouts.ts`, `shell/ways.ts` |
| F2 Kamera und Figuren | Karte „Kamera“ (wen, wie nah, von wo, was sie tut; „Kamera von hier“ übernimmt die freie Ansicht), Karte „Figuren“ (hinzufügen, hinstellen, „Geht hierhin“ mit Klick ins Bild, Blickrichtung, Bewegung aus Wortliste mit Vorschau), Anfassen im Bild | `simple/{camera,plan,cast,stagehand}.ts`, `game.ts`, `game/*`, `editor.ts`, `model.ts` |
| F3 Anfang, Text, Klang, Stimmung | Assistent „Neuer Film“ (Vorlage, Ort mit Bild, Figuren), Karten „Text“ (wer sagt was, Stimme oder nur Untertitel), „Klang“ (Musik, Geräusch, Umgebung), „Stimmung“ (Tageszeit, Wetter, Licht), „Wann läuft der Film?“ | `simple/{start,templates,speak,sound,mood,when}.ts` |

Jede Karte wird als `Card` ausgeführt und heißt `cameraCard`, `castCard`, `speakCard`, `soundCard`, `moodCard`. F1 bindet sie ein; bis zum Zusammenführen baut jedes Paket mit einem eigenen kleinen Prüfrahmen.
Braucht ein Paket eine Änderung in fremden Dateien, hält es sie klein und nennt sie im Bericht.

## Fertig, wenn
- ein Browserlauf mit echter Maus (`e2e/editor-film-<paket>.mjs`) jede neue Bedienung durchspielt, samt Rückgängig, Speichern und Neuladen,
- Tests die Rechnung ohne Browser abdecken,
- Bilder bei 1180 × 640 und 1440 × 820 vergrößert geprüft sind,
- `docs/debugging/film-einfach-<paket>.md` in einer Seite Bedienung, Grenzen und Prüfungen nennt.
