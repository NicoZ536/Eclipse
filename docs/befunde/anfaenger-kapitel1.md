# Kapitel 1 als Anfänger (Session L)
Gespielt mit eingeschalteten Kapiteln (`/?kapitel`), Basis 2e0be7b. Alle Eingaben gingen über echte Berührungen, Maus und Tasten. Wohin gelaufen und wie gekämpft wird, entschied im Hintergrund der Laufbot; Texte, Bilder und Bedienung habe ich selbst gelesen und beurteilt. Der Film war übersprungen (zuletzt in `pruefung-l.md` ganz geprüft).

![Vorher und nachher](anfaenger-kapitel1.jpg)

## Wie weit
| Eingabe | Held | Gespielt |
|---|---|---|
| Touch hoch 393x660 | Wächter | Mission, Zuflucht, alle zehn Aufträge samt Hirsch |
| Touch quer 852x393 | Arkanist | Mission, Zuflucht, alle zehn Aufträge samt Hirsch |
| Maus und Tasten 1280x720 | Schattenläufer, dann Wächter | Mission, Zuflucht, die ersten zwei Aufträge; ab der dritten Etappe mit dem Stand des Hochkantlaufs und anderen Aufträgen bis zum Hirsch |

Kein Lauf ging verloren. Für die Korrekturen habe ich neu gestartet und ab dem gesicherten Stand weitergespielt; einzelne Aufträge liefen dadurch zweimal.

## Verständlich
- Reesa nennt vor jedem Hauptauftrag Grund, Gefahr und den Namen des Auftrags. Die Etappen bauen aufeinander auf, die Auswertung sagt, was als Nächstes kommt.
- Ziel und Entfernung standen fast immer im Bild. Keine Sackgasse, kein toter Knopf, keine Seitenfehler, keine fehlenden Dateien.
- „Alles anlegen“ erklärt vorher genau, was sich ändert.

## Behoben
1. **Ziel in der Zuflucht:** Es hieß immer „Geht durch das Portal in die Verlorenen Wälder“. Jetzt „Wählt am Portal „Die Wegsteine““ oder „… einen Auftrag aus“.
2. **Reesa oder Portal:** „Sprecht mit Reesa am Portal“ führte mit der Taste leicht ins Portalfenster, ihr Gespräch blieb ungehört. Jetzt spricht sie zuerst, einmal je Besuch.
3. **Auftragstexte am Portal:**
   - Spurensuche sagte nur „Findet drei Stellen“ und nennt jetzt ihr Ziel.
   - Siegelaufträge sagen, dass man dafür Wächter besiegt. „Zerstört die kranken Wurzeln“ lud sonst dazu ein, auf die Wurzel zu schlagen.
   - Bergung und Dunkle Stunde beschrieben einen anderen Ablauf als den wirklichen (in Fassung 41 schon anderweitig behoben, deren Text gilt).
4. **Belohnung:** „Lohn 9 Seelenessenz“ klang nach dem ganzen Ertrag, jetzt „Zusatzlohn“. Beim Postsack „zahlt Corvin gut“, es gibt aber Essenz statt Gold; der Satz ist geändert.
5. **Meldungen** standen immer 2,4 s, auch bei 60 Zeichen. Jetzt je nach Länge 2,5 bis 6 s.
6. **Freie Punkte:** Der Charakterknopf öffnete „Werte“, obwohl der Punkt unter „Talente“ lag. Jetzt öffnet sich das richtige Blatt, und dort steht ein Satz, was zu tun ist.
7. **Hochkant übereinander:** Ortsname auf dem Hinweis, Meldung auf dem Fund, beim Sieg Titel, Meldung und Fund zugleich.
8. **Ziel im Kampf:** „Besiegt: Graumähne“ las sich, als wäre sie schon tot; beim Hirsch stand „Besiege:“. Jetzt einheitlich „Bezwingt:“.
9. **Ausbau:** Kein Gespräch erwähnte ihn. Brannoc sagt es jetzt beim ersten Treffen.

Tests: `tests/chapters.guide.test.ts`, `tests/world.hub.test.ts`. Die Anordnung hochkant ist an Bildern geprüft (393x660 und 393x852), nicht mit einem Test.

## Vorschläge (inzwischen umgesetzt, siehe `anfaenger-vorschlaege.md`)
1. **Der Weg zum Ausbau fehlt weiter.** Der Arkanist im Querformat hatte vor der vierten Etappe 5.648 Gold und 620 Essenz, ohne dass ihn etwas zur Schmiede schickte. Nur die Auswertung sagt klein „Schmiede Stufe 1: Du hast alles für den Ausbau“. Vorschlag: Nach dem ersten Auftrag, für den es reicht, einmalig „Baut bei Brannoc die Schmiede aus“ als Ziel in der Zuflucht.
2. **Dreimal dieselben Käfige.** Wer immer den ersten Auftrag nimmt, spielt unter den ersten fünf dreimal eine Befreiung (Späher, Fuhrleute, Holzfäller), mit gleichem Ablauf und gleichen Überfällen. Vorschlag: Vor einem Hauptauftrag derselben Art die Befreiung nicht an erster Stelle anbieten.
3. **Gleiche Wellen.** In Siegelaufträgen steht achtmal „Überlebt – Welle …“ statt des Auftrags. Vorschlag: den Ort dazusetzen, etwa „Wächter der ersten Wurzel, Welle 1 von 2“.
4. **Neue Fähigkeiten.** „Im Archiv erlernbar: Kettenblitz“ steht in der Auswertung, danach weist nichts dorthin. Vorschlag: ein Zeichen über dem Archiv, bis man dort war.
5. **Hochkant fehlt der Grund des Auftrags.** Auf kleinen Geräten steht nur der Ablauf, der Satz „Warum“ erst nach „Alles zeigen“.

## Nicht geprüft
Echte Geräte, Ton, ein Mensch ohne Vorwissen, Kämpfe als solche (Session I), Gemeinschaftsspiel. Die langen Läufe hatten nur einen Teil der Korrekturen. Danach kam Fassung 41 (cd6f50c) dazu. Auf diesem Stand habe ich mit Maus und Seelenrufer neu begonnen und Mission, Zuflucht und ersten Auftrag gespielt, den Rest des Kapitels nicht noch einmal.
