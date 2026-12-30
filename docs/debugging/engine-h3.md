# Paket H3: Kampf und Figuren von Grund auf

Fenster „Kampf und Figuren“ (`forge`): Fenster → Gestalten, Anordnung „Kampf und Figuren“, oder „Kampf bauen“ auf der Startseite. 23 Arten in vier Gruppen: Kampf, Figuren, Helden, Gegenstände.

## Bedienung

- **Anfangen:** Kachel oder „Neu“ legt aus 56 Vorlagen etwas an, das sofort spielbar ist. „Neue Waffe“ bringt Waffenart, drei Schläge, schweren Angriff und Fundstück mit, „Neue Klasse“ vier Fähigkeiten und eine Ultimative. Das ist immer ein einziger Schritt im Verlauf.
- **Ansehen und anpassen:** Jeder Eintrag des Spiels öffnet sich gesperrt. „Anpassen“ legt eine eigene Fassung an, die zuerst genau gleich läuft. „Original wiederherstellen“ geht immer. „Als Kopie weiterentwickeln“ steht im Menü mit den drei Punkten.
- **Karten:** Werte in Alltagswörtern, Fachbegriff im Hinweis. Verweise lassen sich mit dem Pfeil öffnen und mit dem Plus gleich neu anlegen.
- **Ablauf:** Unter den Karten einer Fähigkeit steht, was wann geschieht, als Schritte. „Blaupause“ zeigt dieselben Bausteine mit Leitungen. „In Bausteine zerlegen“ macht aus dem Programmteil einer Fähigkeit änderbare Bausteine und sagt vorher, was dabei nicht ganz gleich bleibt.
- **Verhalten:** Baum in ganzen Sätzen, fünf Vorlagen (Nahkämpfer, Schütze, Umkreiser, Beschwörer, Wächter).
- **Bosse:** Phasen mit Ansagen und Pausen, Angriffsliste mit Häufigkeit, Abstand, Phase und Folgeangriff, Verdunklung, Beute. „vertritt“ stellt ihn ans Ende eines Gebiets.
- **Ausprobieren** stellt alles in eine Arena im Spielbild. Nach jeder Änderung läuft es von selbst noch einmal.
- **Prüfstand** (Fähigkeiten, Waffenarten, Gegner, Bosse, Klassen): Ein Bot kämpft gegen Vergleichbares. Das Urteil lautet etwa „Viel zu stark: macht 3,1-mal so viel Schaden wie Vergleichbares“ oder „Unfair: ‚Hieb‘ holt nur 0,10 s aus“.
- **Eigene Dateien:** Zeichen, Klänge, Animationen und Modelle (GLB). Ein Modell bekommt Knochen und Bewegungen der gewählten Figur oder den Griff eines Stücks derselben Art.

## Was ohne Code geht und was nicht

| Bereich | geht | geht nicht |
|---|---|---|
| Fähigkeiten | Treffer, Geschosse, Flächen, Wellen, Sprung, Teleport, Beschwörung, Kette, Heilung, Schild, Zustände, Sog, dazu alle Bausteine der Blaupausen | Gespräche, eigene Funktionen und Zeitleisten in einem Ablauf: Sie gehören in eine Blaupause. Manche Programmteile lassen sich nur als „Originalablauf“ benutzen: Das Zerlegen misst einen Lauf und nennt seine Lücken |
| Wirkungen | Werte, Schadensfaktoren mit Bedingungen, Ablauf bei 14 Anlässen | die 779 Wirkungen des Spiels von innen ansehen: Man verleiht sie, sieht aber nur Name und Text |
| Zustände | Schaden, Tempo, erlittener und verursachter Schaden, Ablauf | das eingebaute Verhalten der Zustände des Spiels ändern; man kann nur etwas dazugeben |
| Gegner | Aussehen, Werte, Verhalten, Beute, Gebiete | das Verhalten des Spiels in Zweige zerlegen: Es steht als ein Baustein im Baum, den man ersetzt |
| Bosse | Phasen, Angriffe, Folgen, Ansagen, Ereignisse | Sonderregeln wie Kristalle oder Spiegelbilder neu erfinden; man leiht sie über „Eigenheiten von“ ganz |
| Klassen | Werte, Fähigkeiten, Waffen, Talentbaum, Merkmal | eigener Körper und eigene Heldenstimme: beides kommt vom Vorbild |
| Gegenstände | alle Plätze, Werte, Fundort, Farben, Größe, eigenes Modell | mit eigenem Modell folgt das Zeichen in der Tasche weiter dem Bauplan. Einzelne Teile formt man in der Werkstatt, ein Knopf führt dorthin |
| Modelle | Umrechnung auf Knochen des Spiels | das eigene Skelett und die Animationen einer GLB-Datei |

**Weitere Grenzen.** Spielwerte (`balance`) gelten nur für Originale; eine angepasste Fassung steht für sich. Der Prüfstand misst Schaden und Kämpfe, nicht den Nutzen von Heilung oder Schutz. Je Abschnitt 400 Fähigkeiten, 300 Gegner, 1200 Gegenstände, je Ablauf 120 Bausteine. Eigene Spielerklassen brauchen Spiel und Spielserver mit demselben Inhalt; das Einspielen liefert beides.

## Entscheidungen

- Treffer direkt hinter „Fähigkeit wirkt“ werden zu gewöhnlichen Treffern des Spiels. Nur so läuft „Anpassen“ Schritt für Schritt gleich, und die Warnfläche stimmt.
- Vier Projektabschnitte statt vieler kleiner. Eine Änderung baut nur ihre eigene und die späteren Stufen neu.
- Eigene Klassen und Waffenarten haben ein Vorbild. Rüstung, Haltung, Klang und Anzeige funktionieren dadurch überall ohne Sonderfälle.
- Verweise auf eigene Einträge prüft das ganze Projekt, nicht der einzelne Abschnitt.
- Außerhalb des Pakets geändert, alles ohne Wirkung auf das unveränderte Spiel: Kampfregeln als Tabelle (`FIGHT`), Abstammung (`classKin`, `weaponKin`), Haken nach einem Treffer, zwei neue Feldarten im Editor, `FightPlan.wear` und `still`. Näheres in `SCHNITTSTELLEN.md`.

## Prüfungen

- **Gleichheit:** Alle 596 Fähigkeiten, 105 Gegner samt 38 Bossen sowie Gegenstände, Sets, Klassen, Talente, Segen, Synergien, Zustände, Begleiter und Beschworene ergeben als angepasste Fassung in jedem Schritt dieselbe Prüfsumme (`tests/forge.*`).
- **Vorlagen:** Jede ist gültig, ohne Lücken, anwendbar; jede Fähigkeit wirkt, jeder Gegner und Boss greift an (`tests/forge.templates.test.ts`).
- **Mauslauf** `node e2e/editor-engine-h3.mjs`: Waffe mit eigenem Schlag, Gegner, Boss mit zwei Phasen und Klasse bauen, in der Arena spielen, Original anpassen und wiederherstellen, Prüfstand, 1180 × 640, speichern, neu laden, sichern, einspielen, bauen, allein und zu zweit auf dem Spielserver spielen.
- **Von Hand im Browser:** 18 Vorführungen quer durch die Arten, eigenes Modell an Gegner und Waffe, eigenes Zeichen, eigener Klang.
- **Tests** auf dem mit H1 und dem gemeinsamen Zweig (Fassung 84, samt F1 bis F3 und G1 bis G4) zusammengeführten Stand: `npm run typecheck` und `npm run build` sauber. Ganze Sammlung in einem Lauf: 13 478 bestanden, 8 übersprungen, einer rot, weil er unter Last seine 60 Sekunden überschritt (`world.rescue`, „findet auf jedem Schauplatz … breiten Grund“). Einzeln besteht er in 32 bis 37 Sekunden; auf dem gemeinsamen Zweig ohne H3 braucht er 40 bis 43, H3 bremst ihn also nicht. Der Mauslauf ist auf demselben Stand vollständig wiederholt und in Ordnung.
