# E4: Der Editor in Safari und seine letzten Grenzen

@OFFEN@

Ziel: Am MacBook in Safari allein entwickeln, ohne Code und ohne Stolperstellen. Dafür liefen die Editorläufe im Kern von Safari (WebKitGTK, `KERN=webkit`), der sich dabei als Safari am Mac ausgibt: Cmd statt Strg, Wahltaste schreibt Zeichen, Knöpfe bekommen beim Klicken keinen Fokus, Kneifen kommt als Gestenereignis.

## 1. Funde in Safari

| Fund | Ursache | Behebung |
| --- | --- | --- |
| Überall „Strg+S“, „Entf“, „F7“ | Beschriftungen nur für Windows | Am Mac stehen ⌘S, ⌫, ⌥S in Menüs, Hinweisen, Anleitungen und Kürzelliste (`core/mac.ts`, `h` in `ui/dom.ts`) |
| F-Tasten steuern am MacBook Helligkeit und Ton, `Entf`, `Ende` und `F11` fehlen oder sind belegt | Befehle hingen allein daran | Jeder dieser Befehle hat eine zweite Taste mit ⌥ und steht im Menü. ⌫ löscht überall, wo `Entf` löscht |
| Cmd+1–9 wechselt Safaris Reiter statt der Schnellplätze | Vom Browser belegt | ⌥⇧1–9 |
| Cmd+Q, W, M, H wurden abgefangen | Editor nahm jede Cmd-Taste | Bleiben beim Mac |
| Wahltaste löste beim Schreiben Kürzel aus | Am Mac schreibt sie Zeichen (@, €, \|) | In Textfeldern gehört sie dem Text |
| Nach dem Tippen in ein Zahlenfeld gingen ⌥-Kürzel nicht mehr | Im Textfeld gehört die Wahltaste dem Text, und das galt auch für Zahlen | In Zahlenfeldern gelten die Kürzel |
| Kneifen auf dem Trackpad vergrößerte die Seite statt Zeitleiste, Blaupause, Kurven, Karten | Safari schickt `gesturechange` statt Rad mit Strg | Eine Stelle (`core/wheel.ts`) für alle Flächen; Wischen mit zwei Fingern verschiebt, Zurückwischen verlässt die Seite nicht mehr |
| Eine Maus ohne Beschleunigung verschob das Bild, statt heranzuholen | Safari meldet ihre Rasten in demselben Verhältnis wie Finger | Ganze Rasten gleich zu Beginn gelten als Maus |
| ctrl+Klick öffnete kein Kontextmenü im Bild | Safari meldet ihn als linke Taste | Kommt als rechte Taste an |
| Ungespeicherte Arbeit ging mit dem Reiter verloren, Safari löscht Örtliches nach 7 Tagen ohne Besuch | Sicherung lag nur im Browser | Alle zwei Minuten und beim Verlassen zusätzlich auf dem Server, beim Öffnen mit Rückfrage „Ungespeicherte Arbeit gefunden“. Ohne Server steht in der Fußzeile „Ablage: nur dieser Rechner“ |
| „In einem anderen Fenster geändert“, obwohl nur eines offen war | Selbstsicherung und Speichern liefen durcheinander und schrieben eine alte Fassungsnummer zurück; Safaris langsamere Ablage macht das wahrscheinlicher, möglich war es überall | Zugriffe je Dokument laufen nacheinander (`core/docs.ts`), mit Test |
| Animation, Effekte und Werkstatt schlossen sich von selbst, das Titelbild stand wieder da | Bei niedriger Bildrate senkt das Spiel die Qualitätsstufe und baut sein Titelbild neu; die Bühne hielt das für einen Wechsel des Schirms | Die Bühne räumt nur noch auf, wenn wirklich der Schirm wechselt (`animation/game/stage.ts`, Lauf `editor-werkstatt-g1 stufe`) |
| Dateiauswahl kam manchmal nie zurück | Safari räumt ein Eingabefeld weg, das nicht im Dokument steht | `chooseFile` hängt es ein |
| Kopieren der Einladung schlug fehl | Zwischenablage nur während des Klicks, der Link kam erst danach | `copyText` nimmt ein Versprechen entgegen |
| Esc schloss die Suche nicht | Safari verbraucht es im leeren Suchfeld | Ein Esc genügt |
| Esc brach „Geht hierhin“ und „Teleportieren“ nicht ab, der nächste Klick setzte die Figur trotzdem um | Ein Knopf nimmt in Safari dem Spielbild den Fokus nicht ab, und dessen Tasten erreichten das Fenster nicht | `keys.onEscape` gilt für beide Rahmen |
| Auswahlfelder in Mac-Gestalt ohne Bezug zum Rest | eigene Form von Safari | Gestalt des Editors |
| „Spielen“ blieb stumm, bis man ins Bild klickte | Ein Klick im äußeren Fenster gibt in Safari den Ton im Rahmen nicht frei | Umschalten auf „Spielen“ gibt ihn frei |
| Mitten im Tippen sprang die Eingabe auf „Weiter“ der Anleitung, die Leertaste blätterte sie um | Der nächste Schritt holte sich den Fokus, sobald sein Fenster offen war; auf langsamen Rechnern erst, wenn man schon schrieb | Wer tippt oder auswählt, behält den Fokus, und die Anleitung wartet mit dem Weiterblättern |
| Das Kärtchen der Anleitung lag über dem Fenster, in dem man arbeitet | Es kannte nur sein Ziel | Es weicht auf eine freie Seite des Ziels aus |
| „Sammle alle Texte …“ verschwand zu früh | Zustand ging beim Laden verloren | Bleibt stehen, bis die Texte da sind |

## 2. Geschlossene Grenzen

- **Halb fertige Sprachen**: Häkchen „Für Spieler freigegeben“. Neue Sprachen beginnen zurückgehalten, „Im Spiel ansehen“ zeigt sie nur dir, „Veröffentlichen“ nennt sie. Alte Projekte bleiben, wie sie waren.
- **Händler, Ereignisse und Rätsel auf gezeichneten Karten**: Raum wählen, Art einstellen, bei Bedarf ein bestimmtes Ereignis. Die Prüfung meldet zu kleine Räume und unpassende Ereignisse.
- **Bodenflächen und Geschosse als Effektschichten**: 28 Flächen in vier Formen, 26 Geschosse, neue Vorlage „Feuerkugel“. Nur Bild: Die Simulation bekommt sie nie zu sehen. Die Bühne rückt weite Effekte ganz ins Bild.
- **`editor-werkstatt-g3 knochen`** (1,0506°): Die erste Änderung macht aus einer berechneten Bewegung Haltungen, und dazwischen treffen die sie nur auf Bruchteile eines Grads. Der Oberkörper rückte um 0,05°, und der Arm hing daran. Das gezogene Glied gleicht das jetzt aus und dreht genau so weit, wie man will; die Spuren aller anderen Gelenke bleiben unberührt. Die Grenze im Lauf ist unverändert.
- **`editor-e2 mimik`**: Der Lauf klickte auf die Brust des Händlers; je nach Zeitpunkt stand der Kater davor. Er sucht jetzt ein unverdecktes Gelenk. Am Editor lag es nicht.

## OFFEN-NOTIZEN
- Filmkachel ohne Bild, wenn man vor dem ersten Vorschaubild speichert und neu lädt; kommt beim nächsten Öffnen.
