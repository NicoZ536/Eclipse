# Etappe 6 · Das Nebelmeer – Abschlussbericht

Stand: fertig gebaut, Schalter `sea` in `src/data/stages.ts` steht auf **aus**. Einschalten heißt: `sea: true`, sonst nichts.
Arbeitsblatt: `docs/NEBELMEER.md`. Bilder aus den Läufen: `etappe6-quer.jpg`, `etappe6-hoch.jpg`.

## Was da ist
- **Seefahrt:** ein Boot für alle. Jeder rudert mit der gewohnten Bewegung, gemeinsam geht es schneller. Felsen, Strudel und Rücken unter dem Wasser kosten Planken, Treibgut bringt Beute. Kentern wirft zum letzten Anleger zurück und beendet nie den Lauf.
- **Vier Inseln** in freier Reihenfolge: Heringsholm, Glockenriff, Wrackstrand, Runas Wacht. Zwei Signalfeuer heben den Nebel vor Runas Wacht, das dritte ist freiwillig: mehr Licht im Bosskampf und eine Truhe.
- **Ebbe und Flut** alle 50 Sekunden, 8 Sekunden vorher ruft ein Horn. Bei Ebbe geht man über Sandbänke, bei Flut fährt das Boot darüber.
- **Sieben Gegner, vier Bosse** (Sönke, Gesche, Harm, Runa), zehn Ereignisse, zehn Ziele, sieben Aufzeichnungen, Gespräche für Reesa, Corvin, Ysolde, Swantje und Onno.
- **Danach ein Hafen** in der Zuflucht: Swantje baut das Boot in drei Schritten aus, Onno kocht vor der Abfahrt. Corvin findet seine Familie. Runas Schlüssel führt zu E7.
- **29 Funde**, davon drei Einzelstücke mit eigener Wirkung.
- **Seekarte** im Kartenfenster: alle Inseln mit Stand, Boot, Sandbänke je nach Wasserstand, Strudel. Im Spiel eine Gezeitenleiste mit Restzeit, Feuern und Zustand des Boots. Der Wegweiser führt übers Wasser um Land herum.

## Abnahme
| Prüfung | Ergebnis |
|---|---|
| Typprüfung | ohne Fehler |
| Ganze Testsuite, Schalter aus | 5331 bestanden, 5 übersprungen, keine Ausfälle |
| Ganze Testsuite, Schalter an | 5350 bestanden, 6 übersprungen, keine Ausfälle |
| Kartenbau | 60 Startwerte: jeder Raum erreichbar, Siegelräume dicht (bei zweien gibt es nur eine statt zwei Sandbänke). In den Tests über je 24 bis 32 Startwerte zusätzlich jedes Objekt, jeder Weg mit echter Kollision und jeder Anleger übers Wasser |
| Bosse zu eins bis vier | `tests/ai.boss.sea.test.ts`, von Bots in jeder Größe besiegt, mit einzelnen Niederlagen |
| Ganze Läufe zu eins bis vier (Simulation) | rudern, zwei Feuer, Runa, Portal: alle vier gewonnen |
| Browserlauf quer (852×393, Wächter) | Sieg, keine Seitenfehler, alle Bilder angesehen |
| Browserlauf hochkant (393×852, Arkanist) | Sieg, keine Seitenfehler, alle Bilder angesehen |
| Alter Spielstand | lädt unverändert, Bernstein beginnt bei null; Fortschritt übersteht Sichern und Laden |
| Netz | zu zweit im Boot: Mitspieler bleibt auf seiner Bank, Boot und Gezeiten stimmen überein |
| Schalter aus | nirgends sichtbar, auch nicht mit einem Stand, der das Nebelmeer schon kennt (`tests/stages.sea.off.test.ts`) |

**Last, vier Helden, mittlere Stufe** (Mitte / Spitze):

| Gebiet | Gedränge: Aufrufe | Gedränge: Dreiecke | Boss: Aufrufe | Boss: Dreiecke |
|---|---|---|---|---|
| Nebelmeer | 108 / 118 | 181 000 / 201 000 | 72 / 78 | 135 000 / 159 000 |
| Versunkenes Heiligtum | 97 / 107 | 177 000 / 198 000 | 75 / 85 | 163 000 / 193 000 |
| Frostkrone | 121 / 136 | 221 000 / 246 000 | 88 / 94 | 205 000 / 232 000 |

## Beim Prüfen gefunden und behoben
- Sandbänke führten durch verschlossene Räume oder sperrten Wege an Land.
- Weit draußen fehlte die Wasserfläche; am Kartenrand sah man die Kante.
- Räume an Land lösten schon beim Vorbeirudern aus.
- Ein vergessener Kampf auf einer anderen Insel sperrte das Boot.
- Treibgut fiel hinter dem Boot ins Wasser und war verloren.
- Der Pfeil zeigte auf See quer durch die Inseln, auf Runas Wacht fehlte das Ziel.
- Begleiter sprachen nach Runa vom Splitter statt vom Schlüssel. Dasselbe galt nach Edda in der Frostkrone; dort sagen sie jetzt an dieser Stelle nichts.
- In Runas dritter Phase sah der Nebel aus wie Pflaster.

## Abweichungen
- **Zweig:** gebaut auf `claude/eclipse-q-stationen` statt auf dem genannten neuen Zweig `claude/eclipse-q-nebelmeer`. Für einen weiteren Zweig fehlte mir die Freigabe. Eingemischt sind `claude/eclipse-j-inhalte` und `claude/kind-ptolemy-tos089`.
- **Namen:** Tjark, Rurik und Imke gibt es schon am Jagdbrett. Die Wachen heißen darum Sönke, Gesche und Harm, der Koch Onno.
- **Gemeinsame Tests** angepasst, nicht abgeschwächt: Prüfungen aller Gebiete erreichen Inseln ab ihrem Anleger, Zählungen folgen den offenen Gebieten.

## Nicht geprüft
- **Kein Lauf zu mehreren über den echten Spielserver** im Browser. Zu zweit prüft es `tests/net.sea.test.ts`, die Läufe zu dritt und viert liefen nur in der Simulation.
- Kein echtes Telefon; Bilder kommen aus dem Softwarerenderer. Klänge hat niemand angehört.
- Im Browserlauf ruderte nach den ersten Zügen ein Steuermann, und Kämpfe wurden nach echten Angriffen verkürzt, wie bei den Läufen der anderen Gebiete. Wie schwer sich die Fahrt für Menschen anfühlt, ist also offen; Stellschrauben stehen oben in `src/sim/world/sea/index.ts` und `boat.ts`.
- `tests/figures.soldiers.test.ts` (trommelnder Soldat, Etappe 3) ist in der CI einmal am Zufall gescheitert und danach wieder durchgelaufen. Ich habe es nicht verändert.

## Fehlende Klänge
Liste in `docs/INHALTE.md`, Abschnitt 6, „E6 · Nebelmeer“. Bis dahin klingen vorhandene Dateien (`src/audio/sea.ts`). ElevenLabs und Suno wurden nicht benutzt.
