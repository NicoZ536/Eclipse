# Große Fehlersuche: gemeinsamer Auftrag

Vorletzter Schritt vor der Veröffentlichung des fertigen Spiels, danach kommt nur noch die Optimierung. Beginnt, sobald der Lead es sagt. Mehrere Sessions, jede mit eigenem Bereich.

## Maßstab

Jedes Detail wird einzeln angesehen, nicht stichprobenartig. „Fällt kaum auf“ ist kein Grund, etwas stehen zu lassen. Sichtbare Fehler haben Vorrang. Ein Bereich ist erst fertig, wenn eine zweite Session nichts mehr findet.

## Ablauf für jeden Fund

1. In `docs/befunde/fehler-<bereich>.md` eintragen: Nummer, wo (Karte, Figur, Clip, Zeit, Blickwinkel, Gerät), was, Bild.
2. Ursache finden und dort beheben. Gibt es dieselbe Ursache anderswo, überall beheben.
3. Dasselbe Bild noch einmal aufnehmen, vergrößert vergleichen.
4. Wo es messbar ist, einen Test ergänzen. Tests nie abschalten, Grenzen nie aufweichen.
5. Eine andere Session prüft nach und setzt den Haken. Wer behebt, bestätigt nicht selbst.

Im Protokoll steht auch, was geprüft und für gut befunden wurde. Nicht Prüfbares wird genannt, nicht übergangen.

## Prüfliste je Figur (rund 151, auch Filmfiguren)

| Punkt | Was |
|---|---|
| Griff | jede Hand, vier Seiten, Ruhe und jede Bewegung; Helden mit jeder Waffenart und Nebenhand, auch weggesteckt; beidhändige Waffen: beide Hände am Schaft |
| Skelett | nichts gedehnt, geknickt, gebrochen; Schulter, Ellbogen, Hüfte, Knie, Hals bis zum Anschlag |
| Textur | alle drei Stufen und die Nahdatei: Augen, Mund, Flecken, Risse, Ränder, Farben |
| Bewegung | jeder Clip, jede Fähigkeit, jede Bossphase, Treffer, Rolle, Sterben, Übergänge, 60 und 120 Bilder |
| Stoff und Haar | hängt frei, steckt nirgends, kein Zittern |
| Kamera | Spielansicht, Gespräch, Film; Wechsel der Stufen unsichtbar |
| Boden | Füße stehen auf, nichts schwebt oder taucht ein |

## Bereiche

| Session | Bereich |
|---|---|
| P1 | Helden mit aller Ausrüstung (763 Stücke: an der Figur, am Boden, als Zeichen) |
| P2 | Begleiter, Bewohner, Gäste, Filmfiguren, Gespräche |
| P3 | Gegner und Hauptleute |
| P4 | Bosse mit allen Phasen, Warnflächen, Effekten, Klängen |
| P5 | Karten und Objekte: Wald, Valtheris, Unterstadt, Heiligtum, Nebelmeer, Türen |
| P6 | Karten und Objekte: übrige Gebiete und die Zuflucht in allen Ausbaustufen |
| P7 | Oberfläche: jedes Fenster, jeder Knopf, iPhone quer, PC, Gamepad; Texte, Umlaute, Umbrüche, Ladeanzeigen, Drehhinweis, Homebildschirm |
| P8 | Mehrspieler: Einladen, Dazukommen, Warten, Abbruch, schlechte Leitung, vier Spieler, 16 in der Zuflucht, Chat, Altar |
| P9 | Spielregeln und Geschichte: jeder Auftrag durchgespielt, Werte, Segen, Fähigkeiten, Spielstände, alte Konten, Zeiten aus `src/data/pace.ts` |
| P10 | Klang: fehlende, unpassende, zu laute Klänge, Raumbezug, Musikübergänge |

Der Platz am Schild in der Zuflucht wird nur vom Lead geprüft.

## Schon bekannt (zuerst abarbeiten)

- Neuladen direkt nach einer Mission hängt im Prüfbrowser ohne Grafikkarte (`docs/befunde/altar.md`).
- `e2e/update.mjs`: Schritt „Hinweis erscheint wieder“ scheitert. Entwicklerszene `touchGuest` scheitert.
- „Kein begehbarer Weg“ im Wald, einmal, Startwert 1804785687.
- Doppelter Dank-Satz von Verbündeten (`src/data/quests/beats/ally.ts`).
- Versatz bei schlechter Leitung (200 ms ± 50 ms) bis 9 m in 6 s (`docs/befunde/mehrspieler-2.md`); Händler, Truhen, Chat zu mehreren und Einladungslink mitten in einer Mission nicht im Bild geprüft.
- Archiv: „83 von 96 beschrieben“ prüfen.
- Eigene Klänge fehlen für Türen, Wüste, Unterstadt, Morgenland, Nebelmeer (`docs/INHALTE.md`, Abschnitt 6).
- Niedrige Stufe, gebautes Spiel im Prüfbrowser (`e2e/altar.mjs quer`): Boden aus großen glatten Kacheln statt Pflaster; dieselbe Stufe in `szene.mjs` zeichnet Pflaster. Klären, ob Geräte das je zu sehen bekommen.
- Firefox und Edge ungetestet; Zielschwellen am Gerät ungeprüft.
- Gesichter (nur in starker Vergrößerung zu sehen): Arkanistin, äußeres Brauenende steht im Halbprofil am abgewandten Auge ab; Kettenmarschall, linke Braue mit hautfarbenem Stück und ausgefranstem Rand; Mühlenwärter, grünlicher Fleck im Schnurrbart; Kind, rechter Mundwinkel; Hirte, Punkt über dem linken Auge und helle Splitter an der Nase. Berichte `docs/befunde/gesichter-1.md` bis `-4.md`, Abschnitt „Offen“.
- Offene Punkte am Ende von `docs/befunde/figuren-gegner.md`, `figuren-leute.md`, `figuren-bosse.md` und in den Berichten der Objekte und Karten.

## Bekannt vor dem Start: Arkanistin zu schwach in vier Aufträgen
Gemessen mit dem Spielroboter (Siege je Klasse, viele Startwerte), auch schon vor Fassung 75 so: `ash_links` 7 von 21 (übrige Klassen 16–19 von 21–22), `doors_chainforge` 10 von 18 (14–15 von 18), `hunt_watcher` 10 von 16 (15–16 von 16), `hunt_twins` 26 von 47. Dazu fällt sie in `cit_tower` meist unter den Kettengliedern. In P „Regeln“ klären, woran es liegt (Abstand, Ausweichen, Lebenspunkte), und beheben, ohne die anderen Klassen zu ändern.

## Nachtrag Fassung 78 (beim Ansehen der neuen Bossbewegungen aufgefallen, noch offen)
- Gefallener Wächter, Richtschlag (`fg_judgement`): Das linke Horn streift die Klinge, solange er kniet.
- Schattenläufer: Der Schal fliegt bei schnellen Hieben kurz über den Kopf.
- Freie Wüste, kleine Berührungen auf 5 von 150 Zufallskarten: 11790 und 269249 Windstein/Fallgitter, 17423 Kurbel/Geheimwand, 308844 und 324682 Staffelei/Säule („Der Säulengang der Maler“).
- `node tools/modelle/schwung.mjs <kennung>` nennt jetzt auch „Rumpf verdreht“ (Brust gegen Füße über 100°): Helden `greatsword_l1`, `hammer_l1`, `shadowblades_l3`, Bosse `to_swing`, `gu_swing`, `at_sweep`, `bo_swing` von allen Seiten ansehen.

## Nachtrag Fassung 79: neun neue Filme (Bereich P2, gemeinsames Ansehen Bereich P8)
- Filme: `b_woods`, `h_kater`, `b_valtheris`, `s_joren`, `b_ashlands`, `b_citadel`, `j_open`, `c_close`, `n_close`. Dazu alle älteren (`src/contracts/film.ts`).
- Je Film alle halbe Sekunde ein Bild (`node e2e/film.mjs`, siehe `filme-anleitung.md`), vergrößert, auf Telefon quer und PC, Stufen niedrig, mittel und hoch: Hände am Gegenstand, Füße am Boden, Gesichter, angeschnittene Köpfe, Stoff, Schnitte ohne Sprung. Untertitel sagen genau, was zu sehen ist.
- Kuschel und Gizmo kommen in keinem Film und in keinem Augenblick zu Schaden oder in Gefahr, auch nicht im Hintergrund.
- Auslöser im echten Spiel: Jeder Film kommt genau einmal je Spielstand, zum richtigen Zeitpunkt, auch bei alten Spielständen. Danach geht es ohne schwarzes Bild weiter.
- Zu mehreren: gleicher Beginn, Überspringen erst nach Zustimmung aller, Verlassen, Trennung, verdeckte Seite, hochkant gehaltenes Telefon. Die letzten beiden sind bisher nur durch Tests belegt.
- Zwischen `k_sanctum` und `s_joren` steht auf langsamen Geräten kurz „Einen Moment …“: messen.
