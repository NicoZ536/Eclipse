# Auftrag: neue Zwischensequenzen

Ziel des Auftraggebers: mehr Zwischensequenzen mit richtig hoher Animationsqualität, dort, wo sie passen, nicht übermäßig viele. Im Mehrspieler sieht sie jeder; übersprungen wird erst, wenn alle auf Überspringen tippen. Kuschel und Gizmo kommen in manchen vor. Wenige, passende lustige Momente.

Zuerst lesen: `docs/ANFANG.md` (Technik, Regie), `docs/KAPITELFILME.md`, `docs/GESCHICHTE.md` (verbindlich für jeden Text), `docs/GRAFIKSTIL.md`, `docs/SCHREIBSTIL.md`.

## Wann ein Film läuft
Filme liegen immer an einer Nahtstelle, nie mitten im Kampf: beim Aufbruch in einen Auftrag (der Film deckt das Laden zu), nach dem Ergebnis eines Auftrags oder bei der Rückkehr in die Zuflucht. Jeder Film kommt je Spielstand einmal. In einer Gruppe sehen ihn alle; wer selbst noch nicht so weit ist und dem etwas verraten würde, kommt wie bisher direkt ans Feuer (`filmFits`).

## Die Filme
| Kennung | Wann | Was man sieht | Länge | Paket |
|---|---|---|---|---|
| `b_woods` | Aufbruch zum Hohlen Hirsch | Der Hirsch als Hüter: Tiere folgen ihm. Ein Splitter fällt, Fackeln von Karhaz’ Leuten nähern sich, der Hirsch verschluckt ihn. Das Licht bricht durch die Rippen, er richtet sich verändert auf. | 25 s | Z1 |
| `h_kater` | erste Rückkehr in die Zuflucht im zweiten Kapitel | Lustig, ohne Worte: Nacht im Hof. Kuschel holt sich eine Wurst von Corvins Theke, Gizmo sitzt breit auf Ysoldes aufgeschlagenem Buch und geht nicht weg. Am Ende liegen beide satt am Feuer, Corvin deckt sie seufzend mit einem Tuch bis zum Hals zu. | 30 s | Z1 |
| `b_valtheris` | Aufbruch zum Gefallenen Wächter | Das Königstor am Tag des Angriffs. Die Leute fliehen, der Wächter stellt sich allein davor und schwört, den Splitter zu bewachen. Schnitt: hundert Jahre später, dieselbe Haltung, Staub, dann glimmen die Augen. | 25 s | Z1 |
| `s_joren` | nach dem Orakel, bevor Maera wieder im Hof steht | Maera steigt die Treppe hinunter, das Wasser weicht. Joren sitzt da. Sie setzt sich neben ihn, lehnt den Kopf an. Er löst sich ruhig in Licht auf, seine Laterne bleibt in ihrer Hand. | 30 s | Z2 |
| `b_ashlands` | Aufbruch zu Karhaz | Linns leeres Zimmer, der kleine Schlitten, ein kalter Ofen. Karhaz hebt den Schlitten auf und stellt ihn ans Fenster, durch das zu viel Licht fällt; draußen brennt das Land. Er sieht es und zieht den Vorhang nicht zu. | 25 s | Z2 |
| `b_citadel` | Aufbruch zum Herzen der Eclipse | Der letzte Abend am Feuer: Brannoc schärft, Talla verteilt Brot, Reesa sieht zur schwarzen Sonne. Kuschel legt sich neben die Helden, Gizmo auf Tallas Umhang, den sie gerade anziehen wollte. Am Morgen gehen die Helden durchs Portal; die Kater sitzen nebeneinander und sehen ihnen nach. | 40 s | Z2 |
| `j_open` | wenn Jorid mit dem Jagdbrett in den Hof kommt | Jorid nagelt einen Steckbrief nach dem anderen an, das Brett wird zu voll und kippt; Brannoc hält es mit einer Hand fest und trinkt weiter. Dann die Gesichter der Hauptleute. | 22 s | Z3 |
| `c_close` | Ende der Kette | Der große Nagel bleibt stecken, denn die Kette wächst nachts schwächer nach. Arnulf und Frauke legen ihre Hämmer weg. Das Glied, das sie gerade noch einhängen wollten, macht Frauke selbst los und lässt es fallen; es fällt durch die Wolken und trifft niemanden. Dann geht die Sonne auf, und sie fällt nicht. Frauke wartet auf den Sturz, der ausbleibt, atmet aus und nimmt ihren Vater an der Hand. | 30 s | Z3 |
| `n_close` | Ende des Nebelmeers | Drei Signalfeuer. Runa sieht vom Deck, wie die Boote ihrer Urenkel am hellen Strand anlegen, nimmt den Hut ab und legt das Steuer aus der Hand. Der Nebel reißt auf. | 30 s | Z3 |

Die Bilder dürfen besser werden als dieser Plan, die Handlung aus `GESCHICHTE.md` nicht verändern. Prüft vor dem Bauen, was die Texte an dieser Stelle schon sagen, und wiederholt es nicht.

## Kuschel und Gizmo
- **Ihnen passiert nie etwas**, auch nicht angedeutet: keine Gefahr, kein Erschrecken, kein Fallen, Rutschen, Eingeklemmtsein, keine Gegner oder Waffen in ihrer Nähe, niemand schimpft laut, schubst oder scheucht sie. Sie kommen nur in der Zuflucht vor. Ein Test hält fest, in welchen Filmen und Schauplätzen sie stehen.
- Nur ihre vorhandenen Aufnahmen als Stimme, nichts Neues erzeugen. Bewegungen und Haltungen aus der Zuflucht verwenden (Schwanzregeln in `src/render/figures` und deren Tests); neue Bewegungen nur, wenn sie genauso echt aussehen.
- Kuschel: schwarz, schlank, größer. Gizmo: grau-weiß, massiger.
- Das Holzschild mit den Bildern gehört nicht ins Filmbild.

## Animation: der Maßstab
Jede Einstellung wird so gebaut, als wäre sie die einzige.
- Kein Darsteller steht reglos: Atem, Gewichtsverlagerung, Blick, Lidschlag, Hände, Stoff und Haar leben. Zwei Figuren tun nie dasselbe im selben Takt.
- Handlungen haben Vorbereitung, Beschleunigung, Ankunft und Ausklang. Erst der Blick, dann der Kopf, dann der Körper. Hände berühren wirklich, was sie anfassen; Füße gleiten nicht; wer sich setzt, verlagert vorher das Gewicht.
- Gesicht: Augen und Mund zeigen, was die Figur gerade erlebt (`mien` je Rolle). Der Umschwung ist wichtiger als der Zustand.
- Kamera wie im Anfangsfilm: jede Einstellung mit einem Grund, ruhige Fahrten, Vorder- und Hintergrund, Achse beachten, keine Schnitte in Bewegungslosigkeit.
- Licht erzählt mit: eine Hauptquelle, klare Umrisse, Tiefe durch Dunst.
- In der Nahaufnahme gelten die nahen Modelle; nichts darf durch etwas anderes stecken.

## Technik
- Neue Kennungen in `src/contracts/film.ts`, Drehbücher in `src/film/`, Schauplätze in `src/render/film/sets/` (vorhandene wiederverwenden), Darsteller über `own(…)`. Je Film ein eigener Programmteil, der erst geladen wird, wenn er ansteht; der Titel wird nicht schwerer (`tests/laden.test.ts`, Grenzen bleiben).
- Leistung: höchstens so viele Zeichenaufrufe und Dreiecke wie der teuerste vorhandene Film; vorher und nachher messen.
- Untertitel tragen die Geschichte allein (kurz, Präsens, Regeln aus `GESCHICHTE.md`). Es gibt keine neuen Aufnahmen; Platz für Reesas Stimme lassen und den gewünschten Wortlaut in den Bericht schreiben (höchstens 250 Zeichen je Film, nicht bei `h_kater`). Der Lead entscheidet darüber. Musik, Geräusche und Personenlaute aus dem Bestand.
- Rote Tests werden nie abgeschwächt.

## Paket Z0: Grundlage (zuerst)
1. **Gemeinsam überspringen:** Sehen mehrere denselben Film, füllt Halten nur die eigene Zustimmung. Im Bild steht dann „Überspringen: 1 von 3“; erst wenn alle zugestimmt haben, endet der Film bei allen gleichzeitig. Zustimmung lässt sich durch erneutes Halten zurücknehmen. Wer die Verbindung verliert, die Gruppe verlässt oder den Film gar nicht sieht, zählt nicht mit. Allein bleibt alles, wie es ist. Gilt für alle Filme, auch die vorhandenen.
2. **Gemeinsamer Start und gemeinsames Ende:** Wer schneller lädt, wartet kurz; niemand hängt, wenn ein anderer ausfällt (Zeitgrenze).
3. **Auslöser:** Aufbruch, Ergebnis, Rückkehr, Gespräch; ein Merker je Spielstand und Film; Regeln in `chapterFilm.ts`, geprüft.
4. Für jede neue Kennung ein Eintrag, damit Z1 bis Z3 ohne gemeinsame Konfliktstellen arbeiten: eigene Datei je Film, Tabelle am Ende sortiert.
5. Prüfung mit zwei und drei echten Fenstern über den Spielserver (Vorbild `e2e/kapitelende.mjs`).

## Abnahme je Film
- Standbilder alle 0,5 s, vergrößert angesehen, quer am Telefon (852×393) und am PC; Gesichter und Hände einzeln in der Nahansicht; keine durchsteckenden Teile, kein Gleiten, keine Sprünge zwischen Einstellungen.
- Laufend abgespielt und auf Ruckler, Takt und Verständlichkeit geprüft: Versteht man die Handlung ohne Text?
- Mit jeder Heldenklasse und einem, zwei und vier Mitspielern.
- Bericht `docs/befunde/filme-<paket>.md`: was fertig ist, was geprüft wurde, was offen bleibt.
