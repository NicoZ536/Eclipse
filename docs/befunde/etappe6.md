# Etappe 6 · Das Nebelmeer – Abschlussbericht

Stand: fertig gebaut, Schalter `sea` in `src/data/stages.ts` steht auf **aus**. Einschalten heißt: `sea: true`, sonst nichts.
Arbeitsblatt: `docs/NEBELMEER.md`. Bilder aus den Läufen: `etappe6-quer.jpg`, `etappe6-hoch.jpg`.

## Was da ist
- **Seefahrt:** ein Boot für alle. Jeder rudert mit der gewohnten Bewegung, gemeinsam geht es schneller. Felsen, Strudel und Rücken unter dem Wasser kosten Planken, Treibgut bringt Beute. Kentern wirft zum letzten Anleger zurück und beendet nie den Lauf.
- **Vier Inseln** in freier Reihenfolge: Heringsholm, Glockenriff, Wrackstrand, Runas Wacht. Zwei Signalfeuer heben den Nebel vor Runas Wacht, das dritte ist freiwillig: mehr Licht im Bosskampf und eine Truhe.
- **Ebbe und Flut** alle 50 Sekunden, 8 Sekunden vorher ruft ein Horn. Bei Ebbe geht man über Sandbänke, bei Flut fährt das Boot darüber.
- **Sieben Gegner, vier Bosse** (Sönke, Gesche, Harm, Runa), zehn Ereignisse, zehn Ziele, sieben Aufzeichnungen, Gespräche für Reesa, Corvin, Ysolde, Frauke und Onno.
- **Danach ein Hafen** in der Zuflucht: Frauke baut das Boot in drei Schritten aus, Onno kocht vor der Abfahrt. Corvin findet seine Familie. Runas Schlüssel führt zu E7.
- **29 Funde**, davon drei Einzelstücke mit eigener Wirkung.
- **Seekarte** im Kartenfenster: alle Inseln mit Stand, Boot, Sandbänke je nach Wasserstand, Strudel. Im Spiel eine Gezeitenleiste mit Restzeit, Feuern und Zustand des Boots. Der Wegweiser führt übers Wasser um Land herum.

## Abnahme
| Prüfung | Ergebnis |
|---|---|
| Typprüfung | ohne Fehler |
| Ganze Testsuite, Schalter aus | 5647 bestanden, 5 übersprungen, keine Ausfälle |
| Ganze Testsuite, Schalter an | 5667 bestanden, 6 übersprungen, keine Ausfälle |
| Kartenbau | 60 Startwerte: jeder Raum erreichbar, Siegelräume dicht (bei zweien gibt es nur eine statt zwei Sandbänke). In den Tests über je 24 bis 32 Startwerte zusätzlich jedes Objekt, jeder Weg mit echter Kollision und jeder Anleger übers Wasser |
| Bosse zu eins bis vier | `tests/ai.boss.sea.test.ts`, von Bots in jeder Größe besiegt, mit einzelnen Niederlagen |
| Ganze Läufe zu eins bis vier (Simulation) | rudern, zwei Feuer, Runa, Portal: alle vier gewonnen |
| Browserlauf quer (852×393, Wächter) | Sieg, keine Seitenfehler, alle Bilder angesehen |
| Browserlauf hochkant (393×852, Arkanist) | Sieg, keine Seitenfehler, alle Bilder angesehen |
| Alter Spielstand | lädt unverändert, Bernstein beginnt bei null; Fortschritt übersteht Sichern und Laden |
| Zwei Browser über den Spieldienst | `e2e/meer.mjs`, Sieg, siehe Nachtrag |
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

## Nachtrag: Zusammenspiel mit Fassung 40
`origin/main` (Fassung 40, 7b8228f) ist eingemischt, Etappe 4 nicht. Danach mit zwei echten Browsern über den Spieldienst gespielt: `node e2e/meer.mjs --shots ordner`. Die Prüfung baut sich ihre eigene Fassung mit eingeschalteter Etappe (`dist-e2e-sea/`); der Schalter im Quelltext bleibt aus.


| Geprüft mit Handy quer (Wächter) und Handy hochkant (Schattenklinge) | Ergebnis |
|---|---|
| Einer hat Runa schon besiegt, der andere nicht | Vorher sieht nur der eine den Hafen, danach beide. Der Lohn für den ersten Sieg kommt nur beim Neuen an |
| Dazukommen, während der andere schon rudert | gleicher Ort, gleicher Kurs, gleiche Gezeiten, eigener Sitz |
| Auf See getrennt, dann neu geladen | Das Boot fährt weiter, der Getrennte bleibt sitzen und kehrt auf seinen Platz zurück |
| Einer legt an, während der andere getrennt ist | Beide stehen an Land, der Zurückgekehrte neben dem Boot |
| Zwei Signalfeuer, Runas Wacht, Runa, Portal | Sieg, bei beiden genau einmal verbucht, keine Seitenfehler |

Bilder: `etappe6-zu-zweit.jpg`. Zu den Inselkämpfen und zu Runa hat die Prüfung die Figuren gesetzt und den Schaden abgekürzt; gerudert, angelegt, eingestiegen und angezündet wurde mit echten Eingaben. Das Nebelmeer hat keine Aufträge am Portal wie die ersten fünf Gebiete; geprüft sind darum seine Ziele im Lauf (Feuer, Wacht, Runa).

Dabei gefunden und an der Ursache behoben, je mit Test:
- **Mitfahrer lagen neben dem Boot im Wasser**, wenn das Gerät langsam lief. Beim Mitspieler sprang das Boot in Stufen, die Figuren glitten. Jetzt folgt das Boot denselben geglätteten Orten, und alle sitzen fest darin (`rideAlong` in `boat.ts`, `tests/net.sea.test.ts`).
- Die Ansage „Geht von den Sandbänken herunter“ kam auch mitten im Kampf gegen Runa (`tests/world.sea.test.ts`).
- **Dazukommen verlor die Fahrt.** Zieht eine allein begonnene Mission auf den Server um, kannte der Umzug weder Boot, Feuer noch Gezeiten: Alles begann wieder am Steg. Jetzt geht alles mit, geprüft gegen Erfundenes (`src/sim/world/sea/handover.ts`, `tests/handover.sea.test.ts`). Auch die Merker der zehn Ereignisse ziehen mit.
- **Onnos Mahlzeiten wirkten nie.** Der Aufruf stand im Zweig der ersten Mission. Der alte Test war zu lasch und hat es nicht gemerkt; er misst jetzt die Werte (`tests/meta.harbor.test.ts`). Nach einem Umzug wirkt die Mahlzeit nicht doppelt.
- **Der Wegweiser folgte einem getrennten Mitspieler**, wenn dieser als Erster in der Gruppe stand (`tests/net.sea.test.ts`).
- **Frostkrone (Etappe 1), gleiche Lücke beim Umzug:** Schwelende Feuer im Ereignis „Im Eis“, die Freundschaft des Leithunds und der verschenkte Mantel gingen verloren (`tests/handover.test.ts`). **Für J:** Aus Etappe 2 und 3 nimmt der Umzug `run.doors`, `doorsClean`, `tricked`, `tracks`, `hunt` und `hunted` noch nicht mit, ebenso `run.fires` aus Etappe 1. Das habe ich im Code gesehen und nicht geändert; Etappe 4 kenne ich nicht.
- Peers Fischernetz (Etappe 2) zitterte mit dem neuen Stoff in Ruhe, jetzt etwas stärker gedämpft.
- Die Klangaufnahme für den Lasttest endete still, sobald alle vier Bots am Boden lagen. Dort steht jetzt jeder nach drei Sekunden wieder auf; die Grenzwerte sind unverändert.

**Texte** gegen `SCHREIBSTIL.md` und `GESCHICHTE.md` gelesen: Gespräche, Bossworte, Ereignisse, Tagebuch, Ziele, Hafen, Gegnerverzeichnis, Funde, Anzeigen. Rund zwanzig Zeilen neu, vor allem Halbsätze, eine Antwort, die nicht zur Frage passte, und Peers Bruder Falk, der wie ein Verwandter von Frauke Falk klang. Das Nebelmeer steht jetzt auch in `docs/GESCHICHTE.md`.

### Vorschlag für die Patchnotes
1. Neues Gebiet nach dem Sieg über das Herz der Eclipse: das Nebelmeer mit vier Inseln.
2. Rudert gemeinsam in einem Boot. Zieht ihr alle in dieselbe Richtung, seid ihr schneller.
3. Ebbe und Flut verändern die Wege: Mal liegen Sandbänke frei, mal trägt euch das Wasser.
4. Sieben neue Gegner, vier neue Bosse, zehn Ereignisse und 29 neue Funde.
5. Wer das Gebiet besteht, bekommt einen Hafen in der Zuflucht: Boot ausbauen und Essen wählen.

## Abweichungen
- **Zweig:** gebaut auf `claude/eclipse-q-stationen` statt auf dem genannten neuen Zweig `claude/eclipse-q-nebelmeer`. Für einen weiteren Zweig fehlte mir die Freigabe. Eingemischt sind `claude/eclipse-j-inhalte` und `claude/kind-ptolemy-tos089`.
- **Namen:** Tjark, Rurik und Imke gibt es schon am Jagdbrett. Die Wachen heißen darum Sönke, Gesche und Harm, der Koch Onno.
- **Gemeinsame Tests** angepasst, nicht abgeschwächt: Prüfungen aller Gebiete erreichen Inseln ab ihrem Anleger, Zählungen folgen den offenen Gebieten.

## Nicht geprüft
- Zu dritt und viert lief das Nebelmeer nur in der Simulation, im Browser über den Spieldienst zu zweit.
- Kein echtes Telefon; Bilder kommen aus dem Softwarerenderer. Klänge hat niemand angehört.
- Im Browserlauf ruderte nach den ersten Zügen ein Steuermann, und Kämpfe wurden nach echten Angriffen verkürzt, wie bei den Läufen der anderen Gebiete. Wie schwer sich die Fahrt für Menschen anfühlt, ist also offen; Stellschrauben stehen oben in `src/sim/world/sea/index.ts` und `boat.ts`.
- `tests/figures.soldiers.test.ts` (trommelnder Soldat, Etappe 3) ist in der CI einmal am Zufall gescheitert und danach wieder durchgelaufen. Ich habe es nicht verändert.

## Fehlende Klänge
Liste in `docs/INHALTE.md`, Abschnitt 6, „E6 · Nebelmeer“. Bis dahin klingen vorhandene Dateien (`src/audio/sea.ts`). ElevenLabs und Suno wurden nicht benutzt.
