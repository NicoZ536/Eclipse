# Fehlersuche im Bild: Bosse, Hauptleute, freie Wege, Filme (Paket Q6)

@OFFEN@

Zweig `claude/fehler-q6`, Grundlage Fassung 96. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| 1 | Jeder Kampf, am deutlichsten an Bossen | **Schadenszahlen lagen übereinander und waren nicht zu lesen** („1.714“ auf „616“) | sechs feste Plätze reihum, ohne zu fragen, ob dort schon eine Zahl steht | Jede Zahl sucht einen freien Platz neben der Figur, auch wenn diese wandert; ist alles belegt, weicht die älteste (`hud/numbers.ts`) | `tests/ui.numbers.test.ts` |
| 2 | Bossauftritt und Phasenwechsel | „Immun“ stand vielfach übereinander („Immunnn“) | nur Treffer ohne Schaden waren zusammengefasst, abgewehrte nicht | ein Wort je Figur | `tests/ui.numbers.test.ts` |
| 3 | Zustände an Boss, Gefährten und Gegnern, am Telefon auch am Helden | **Die Stapelzahl verdeckte das Zeichen**, vom Bluttropfen blieb ein Zipfel | Zahl in der Ecke, aber halb so groß wie das ganze Zeichen | Die Zahl steht daneben (`hud.css`, `chips.ts`) | Bild vorher und nachher |
| 4 | Bossansage am unteren Rand, Telefon | Die Taste zum Ansprechen („Zwinger zuschlagen“) lag mitten auf dem Namen | Die Tafel wich nur Boss und Held aus | Sie weicht auch der Taste aus (`moments.ts`) | `tests/ui.intro.test.ts` |
| 5 | Wanderhändler | Man fragte „Warum versteckst du dein Gesicht?“, er zeigt es aber offen | Text aus der Zeit der alten Figur | Frage und Antwort gelten jetzt seinem Rucksack | Bild |
| 6 | Wanderhändler, erstes Gespräch | **„Zeig uns deine Ware.“ schloss nur das Fenster**, man musste ihn noch einmal ansprechen | Das Gespräch wusste nichts vom Angebot dahinter | Die letzte Antwort öffnet die Ware (`sim/world/talk.ts`) | `tests/world.events.test.ts` |
| 7 | Rast der Karawane, Überfall | Erst „Schattenjäger haben euer Lager gefunden!“, danach „Du hast gut geschlafen“ | zwei Meldungen, und Warnungen gehen vor | ein Satz für beides | `tests/world.events.test.ts` |
| 8 | Seelenrufer | fiel mit knapper Ausrüstung deutlich öfter als die anderen | Werte, siehe unten | 3 % Heilung je eigenem Treffer | Messreihe unten |
