# Fehlersuche P8: Mehrspieler

Zweig `claude/fehler-mehrspieler`, abgezweigt von 9cb81dd3 (Fassung 79). Geprüft mit echten Chromium-Fenstern (Softwarezeichnung) am echten Dienst auf demselben Rechner, nie an einem fremden Server. „Gut“ steht nur, wo es mit mindestens zwei echten Fenstern gesehen wurde; reine Rechenprüfungen heißen „Test“. Kein echtes Telefon war beteiligt.

Stand der Spalte „Befund“: offen · gut · Fehler (siehe F-Nummer unten) · nicht prüfbar (mit Grund).

## 1. Prüfliste

| # | Gegenstand | Geprüft womit | Befund | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|
| **Konto** | | | | | |
| K1 | Konto anlegen, Wiederherstellungscode, Leitung steht danach | `coop`, `gesamt`, zwei bis vier Fenster | gut | | |
| K2 | Zweites Gerät: anmelden, gleicher Stand | `gesamt`, `altar-zuzweit`, drei Fenster | gut | | |
| K3 | Dasselbe Konto in zwei Fenstern: Das zweite übernimmt, das erste sagt es | `dinge-zuzweit fenster`, drei Fenster | gut: Das zweite steht sofort in der Mission, das erste sagt „Du spielst jetzt in einem anderen Fenster weiter“ und holt sie sich bei der nächsten Taste zurück | | |
| K4 | Abmelden: Gemeinsames ist fort, Spiel geht allein weiter | `coop` | gut | | |
| K5 | Alte Spielstände: gemeinsam spielen mit einem Stand aus früheren Fassungen | `dinge-zuzweit alt`, drei Fenster: Stände aus Fassung 44, zwei mitten in einem Auftrag, einer noch ohne Kapitel | gut: je genau eine Reise mehr, kein Stück fehlt | | |
| K6 | Verschiedene Baustände: veraltetes Fenster lädt neu | `dinge-zuzweit fassung` | gut: Im Titelbild lädt es sich von selbst neu, in der Zuflucht stört es nicht | | |
| **Freunde** | | | | | |
| F1 | Anfrage in der Zuflucht (Kennung) und per Kontoname, annehmen | `coop`, `miteinander`, `dinge-zuzweit freunde` | gut | | |
| F2 | Ablehnen, zurückziehen, entfernen | `dinge-zuzweit freunde`, drei Fenster | gut; zweite Anfrage an dieselbe Person erst nach zehn Minuten, mit Meldung | | |
| F3 | Blockieren, Freigeben, der andere merkt nichts | `dinge-zuzweit freunde` | gut | | |
| F4 | Freund kommt, geht, wechselt den Ort: Anzeige stimmt | `dinge-zuzweit freunde` | gut: Zuflucht, Mission, Menü, fort, wieder da | | |
| F5 | Stumm, Melden | `dinge-zuzweit freunde` | gut | | |
| **Einladen** | | | | | |
| E1 | Aus Freundesliste und im Vorbeigehen, annehmen, ablehnen | `coop`, `aufbruch` | gut | | |
| E2 | Einladungslink, neues Konto über den Link | `coop`, vier Fenster | gut | | |
| E3 | Link oder Einladung mitten in einer eigenen Mission | `coop`, `dinge-zuzweit einladung` | gut: Die Gruppe steht, die eigene Mission läuft weiter | | |
| E4 | Link mitten in einer **gemeinsamen** Mission einer anderen Gruppe | `dinge-zuzweit einladung`, vier Fenster | gut: Abrechnung der alten Mission zuerst, dahinter wartet die neue geschützt; beide Spielstände stimmen | | |
| E5 | Fünfter, abgelaufener, eigener Link: verständliche Meldung | `coop`, `dinge-zuzweit abriss` | gut | | |
| E6 | Gruppe verlassen, entfernen, Leitung geht über | `dinge-zuzweit gruppe`, vier Fenster | gut | | |
| **Aufbruch und Warten** | | | | | |
| W1 | Wartetafel: alle Stände, Zusage, Absage, Rücknahme, Abbrechen, sofort los | `aufbruch`, vier Fenster | gut | | |
| W2 | Frage im Gespräch, im Fenster, im Film, in eigener Mission | `aufbruch` | gut | | |
| W3 | Abriss während der Frage | `dinge-zuzweit abriss`, Test `social.party` | gut, auch wenn der Aufbrechende selbst abreißt | | |
| W4 | Verschlossener Kampf wartet, Anzeige bei beiden | `warten-zuzweit` | gut | | |
| W5 | Segenswahl: Solange einer wählt, beginnt nichts; beide wählen gleichzeitig | `warten-zuzweit`, `dinge-zuzweit haendler` | gut | | |
| W6 | Heimkehr am Portal wartet, zählt herunter | `dinge-zuzweit heimkehr`, Bilder | gut | | |
| **In der Mission** | | | | | |
| M1 | Dazukommen in eine allein begonnene Mission ohne Ladebild | `coop`, `miteinander` | gut | | |
| M2 | Dazukommen, während gekämpft wird: Warten, Anzeige, Zurücknehmen | `dinge-zuzweit warten`, Bilder | Fehler N6 | `src/app/social.ts`, `src/ui/social/logic.ts` | ja, zwei Fenster und Bild |
| M3 | Gleiche Klasse zwei-, drei- und viermal: Farbsätze in Bild, Gruppe, Zuflucht | `miteinander` (zweimal), `dinge-zuzweit gruppe` (viermal Hüter) | gut | | |
| M4 | Bewegung, Treffer, Gegnerleben bei allen gleich | `coop` | gut | | |
| M5 | Händler: Jeder kauft für sich, Gold und Ware stimmen, Fenster bei beiden offen | `dinge-zuzweit haendler`, Bilder | gut | | |
| M6 | Truhen: Wer öffnet, wer bekommt, Bild bei beiden | `dinge-zuzweit beute`, Bilder | gut: auch wenn beide zugleich öffnen | | |
| M7 | Beute am Boden: eigene Funde, fremde unsichtbar, Anlegen eines Funds | `dinge-zuzweit beute` | gut: Das angelegte Stück gibt es nach der Abrechnung genau einmal | | |
| M8 | Fallen, Aufrichten, Verbluten, alle gefallen | `coop`, `dinge-zuzweit heimkehr`, Bilder | gut | | |
| M9 | Gehen, Wiederkommen, Neuladen in dieselbe Figur | `coop` | gut | | |
| M10 | Abgerissene Leitung: kurz, lang, beide zugleich | `coop` (einer), `dinge-zuzweit absturz` (beide zugleich) | gut | | |
| M11 | Sieg, Niederlage, Abrechnung je einmal, auch für Getrennte | `coop`, `gesamt`, `dinge-zuzweit heimkehr` | gut | | |
| M12 | Neuladen direkt nach einer Mission | `dinge-zuzweit neuladen` | gut, siehe N7 | | |
| M13 | Kapitel mit verschiedenen Ständen, Gäste, vier Spieler | `kapitel-gemeinsam`: 13 Aufträge und Bosse der fünf Kapitel, mit Dazukommen und Neuladen; dazu als Gast (3), zu viert (4) | gut | | |
| M14 | Gleich noch eine Mission vom Ergebnis aus | `dinge-zuzweit heimkehr` | gut: Der andere sagt noch vom Ergebnis aus zu | | |
| M15 | Sonderwege zu zweit: Frostkrone, Türen, Wüste, Kette, Nebelmeer, Unterstadt, Land im Morgen | `kapitel-gemeinsam`: 22 Aufträge und Bosse aller späteren Etappen zu zweit; `kette-zuzweit`, `tueren_koop` (alle Türen), `unterstadt.koop` zu zweit und zu viert | gut | | |
| **Chat** | | | | | |
| C1 | Umgebung, Gruppe, Freund; Schnellnachricht; Sprechblase | `coop`, `miteinander` | gut | | |
| C2 | In der Mission zu mehreren, während gekämpft wird | `dinge-zuzweit chat` | gut | | |
| C3 | Nachricht an einen Freund, der gerade nicht da ist | `dinge-zuzweit chat` | gut: steht bei der Rückkehr ungelesen da | | |
| C4 | Schutz: Wortfilter, Tempo, Wiederholung, HTML bleibt Text | `dinge-zuzweit chat` | gut | | |
| **Zuflucht** | | | | | |
| Z1 | Sehen, laufen, ansprechen, jeder in der eigenen Zuflucht | `coop`, `miteinander` | gut | | |
| Z2 | Altar: Klassenwechsel, beim anderen sofort zu sehen, gesperrt beim Aufbruch | `altar-zuzweit` | gut | | |
| Z3 | 16 in einer Instanz, der 17. in der zweiten, leere verschwindet | `miteinander`: vier Fenster, dazu Leitungen ohne Bild | gut | | |
| Z4 | Gruppe zieht in dieselbe Instanz | `miteinander` | gut | | |
| Z5 | Einstellung „Andere Spieler zeigen“ | `dinge-zuzweit gruppe` | gut | | |
| **Filme** | | | | | |
| V1 | Gleicher Beginn, Warten auf den Langsamen | `filme-gemeinsam`, drei Fenster | gut: 0,60 / 0,60 / 0,60 s | | |
| V2 | Überspringen nur, wenn alle zustimmen; Rücknahme | `filme-gemeinsam` | gut: Ende 3 ms auseinander | | |
| V3 | Verlassen, Trennung während des Films | `filme-gemeinsam` | gut | | |
| V4 | Verdeckte Seite: zählt nicht mit, zählt danach wieder | `filme-gemeinsam --weg`; das Verdecken ist nachgestellt (Meldung des Browsers, keine Bilder) | gut | | |
| V5 | Hochkant gehaltenes Telefon: steht still, zählt nicht, zählt danach wieder | `filme-gemeinsam --weg`, Fenster wirklich hochkant | gut | | |
| V6 | Kapitelende zu dritt mit verschiedenen Ständen | `kapitelende`, drei Fenster | gut | | |
| V7 | Alle 20 Filme zu zweit: Beginn, Lauf, Ende, danach Spielwelt | `filme-gemeinsam --alle`, zwei Fenster, alle 21 Filme bis zum Ende, Bilder | gut: Beginn höchstens 0,3 s auseinander, danach steht überall die Spielwelt | | |
| **Leitung und Dienst** | | | | | |
| L1 | Versatz der eigenen Figur bei 200 ± 50 ms | `netzprobe` zu zweit, Test `net.leitung` | Fehler N1 bis N5, N9 | `src/net/{HostLink,ClientSession,protocol}.ts`, `src/sim/{World,movement}.ts`, `src/sim/combat/{actions,control,kit}.ts`, `server/rooms/RoomWorld.ts` | ja: im Kampf vorher 6,8 bis 12 m in 6 s, jetzt 0 |
| L2 | Aussetzer, 250 ± 60 ms mit 2 % | `netzprobe` zu zweit, Test `net.leitung` | Fehler N1, N9 | `src/net/{HostLink,ClientSession,protocol}.ts`, `src/sim/{World,movement}.ts`, `src/sim/combat/{actions,control,kit}.ts`, `server/rooms/RoomWorld.ts` | ja: 150 ± 40 ms mit 1 %: vorher bis 11,7 m, jetzt 0 in 56 Abschnitten; 250 ± 60 ms mit 2 %: vorher bis 14,7 m, jetzt 0 |
| L3 | Mitspieler laufen glatt | `netzprobe` | gut bei 200 ± 50 ms (0 bis 6 % der Bilder stocken, wie vorher). Bei Aussetzern stehen Mitspieler kurz und holen auf (bis 20 % statt bis 10 %), siehe „Für den Lead“ | | |
| L4 | Dienst startet mitten in der Mission neu (geordnet) | `gesamt` | gut | | |
| L5 | Dienst stürzt mitten in der Mission ab | `dinge-zuzweit absturz` (Dienst hart beendet) | gut: Funde bis zum letzten Zwischenstand, einmal verbucht | | |
| L6 | Neustart mit Gruppe in der Zuflucht: Gruppe steht wieder | `gesamt`, `dinge-zuzweit absturz` | gut | | |
| L7 | Bleibt nach vielen Umläufen etwas liegen (Speicher, Zeichenlast) | `umlauf-zuzweit`, fünf Umläufe | gut: Speicher pendelt sich bei 220 MB ein | | |

## 2. Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| N1 | Eigene Figur, schlechte Leitung (200 ± 50 ms) | Der Server versetzte den Helden im Kampf um 8 bis 19 m in sechs Sekunden, auch beim Laufen bis 3 m. | Der Server rechnete ohne Eingabe weiter, wenn sie sich verspätete, und verwarf sie, wenn mehrere zugleich kamen. | Ein Schritt je Eingabe: Die Figur wartet kurz und holt nach (`World.held`, `World.catchUp`, `HostLink`). | `net.leitung` |
| N2 | dieselbe | Vorstoß und Zielfähigkeiten endeten auf beiden Seiten an verschiedenen Orten. Das war der größte Teil des Versatzes. | Der Server zielte auf den heutigen Ort des Gegners, das Gerät auf den aus dem letzten Bild. | Der Server nimmt den Ort aus dem Bild, das der Spieler sah (`World.seenBy`). Die Trefferquote ist gleich geblieben (1,5 bis 1,9 Treffer je Schlag, vorher und nachher). | `net.leitung` |
| N3 | dieselbe | Schlagketten und gepufferte Tasten liefen nach einem Aussetzer verschieden weiter. | Sie hingen an der Weltzeit. | Eigene Uhr je Figur (`ownTime`). | `net.leitung` |
| N4 | dieselbe | Eile und Verlangsamung galten in der Vorhersage zu spät und zu lange. | Sie wurden erst mit dem verspäteten Bild übernommen. | Sie gelten ab dem Eintreffen bis zu der Zeit, zu der die Eingabe wirkt (`ClientSession.syncStates`). | `net.leitung` |
| N5 | Schattenstoß | Das Gerät zeigte den Sprung in den Rücken stets an die falsche Seite. | Die Abbilder der Gegner in der Vorhersage hatten keine Blickrichtung. | Blickrichtung ergänzt (`ClientSession.bodies`). | `net.leitung` |
| N6 | Dazukommen zu jemandem, der noch allein spielt | „Du kommst zu Deine Gruppe, sobald …“: Name fehlt, falsch gebeugt. | Gesucht wurde nur unter denen, die schon in der gemeinsamen Mission stehen. | Der Name des Gastgebers; ohne Namen „deiner Gruppe“. | `social`, `ui.social`, `dinge-zuzweit warten` |
| N7 | Bekannter Punkt „Neuladen nach einer Mission hängt“ | Kein Fehler des Spiels: Es lädt normal (0,6 bis 6 s). | Der Einladungslink nimmt die Zusätze aus der Adresse, auch `?debug`; danach fand die Prüfung `window.__app` nicht mehr. | Die Prüfung liest den Bildschirm. | `dinge-zuzweit neuladen` |
| N9 | Eigene Figur beim Laufen, selten (etwa jeder 14. Abschnitt von 8 s) | Sprung um 1,3 bis 2,2 m ohne Anlass. | Die Laufrichtung geht auf Tausendstel gerundet über die Leitung, das Gerät rechnete ungerundet. An einer Ecke führte der winzige Unterschied auf die andere Seite. | Das Gerät rechnet mit der Eingabe, wie sie ankommt (`asSent`). | `net.leitung` |
| N8 | Prüfwerkzeug `netzprobe` | Die nachgestellte Leitung vertauschte Nachrichten (Folge: „reading 'length'“ in jedem Bild, falsche Messwerte). | Zwei Zeitgeber überholten sich. TCP vertauscht nie. | Strenge Reihe. Ältere Messwerte der Probe sind dadurch etwas zu schlecht. | – |

## 3. Leitung in Zahlen

`netzprobe` mit zwei Fenstern, je sechs Sekunden, vorher (9cb81dd3) und nachher mit derselben berichtigten Probe. Summe der Versetzungen der eigenen Figur in Metern, Astra / Boreas:

| Leitung | Laufen vorher | Laufen nachher | Kampf vorher | Kampf nachher |
|---|---|---|---|---|
| 200 ± 50 ms | 0,5 / 0,2 und 0,2 / 0 | 0 / 0 und 0,2 / 0 | 9,2 / 6,9 und 12,0 / 6,8 | 0 / 0 und 0 / 0 |
| 150 ± 40 ms, 1 % Aussetzer | 1,9 / 1,3 | 2,7 / 2,9, nach N9 in 56 Abschnitten 0 | 11,7 / 6,8 | 0 / 0 |
| 250 ± 60 ms, 2 % Aussetzer | 2,0 / 0,3 | 0 / 0 | 9,0 / 14,7 | 0 / 0 |

Datenmenge und Speicher des Dienstes sind gleich geblieben (31 kB/s je Spieler im Kampf, 266 und 277 MiB). Treffer der Gegner, Stöße und Taumeln versetzen den Helden weiterhin: Das weiß erst der Server.

## 4. Was gelaufen ist

- Vollständige Testreihe (rund 10 560 Tests) nach dem Umbau der Leitung: bestanden bis auf den fehlenden Eintrag `clock` in `tests/carry.tables.ts`, der ergänzt ist. Nach den letzten Änderungen (N9, Wartezeit) die 62 Testdateien zu Netz, Gruppe, Kampf, Übergabe und Mission noch einmal: bestanden.
- Neu: `e2e/dinge-zuzweit.mjs` (14 Teile), `filme-gemeinsam --weg` und `--alle`, `tests/net.leitung.test.ts`. Alle 14 Teile liefen mit dem Endstand noch einmal durch.
- Angepasst, weil das Spiel sich seither gewollt geändert hat: `unterstadt.koop` (Osrics Gespräch, Stärke im zweiten Gebiet, Bosssieg nur im eigenen Kapitel), `kapitel-gemeinsam` (nach der Frostkrone folgt ein Kapitel ohne Gebiet).

## 5. Für andere Bereiche

- **P9 oder Lead:** `e2e/meer.mjs`, `e2e/morgen-zuzweit.mjs` und `e2e/jagd-zuzweit.mjs` (auch `--wueste`) scheitern früh. Am unveränderten Ausgangsstand scheitern sie an derselben Stelle, sind also veraltet. Dieselben Etappen sind über `kapitel-gemeinsam` zu zweit geprüft.
- **P7:** Liefert der Dienst eine neue Fassung aus, während jemand in der Zuflucht steht, steht seine Leitung auf „offline“, bis er ins Titelbild geht. Ob die Anzeige ihm das deutlich genug sagt, habe ich nicht beurteilt.

## 6. Für den Lead

- **Abwägung bei Aussetzern:** Der Server lässt eine Figur jetzt bis 0,75 s auf ihre Eingaben warten, statt sie weiterlaufen zu lassen. Der Spieler selbst merkt nichts mehr, seine Mitspieler sehen ihn dafür kurz stehen und dann aufholen. Verfliegen kann damit nichts, schneller wird niemand.
- **Nicht prüfbar hier:** echte Telefone, echtes Mobilfunknetz, Safari und Firefox. Eine verdeckte Seite ist nachgestellt (der Browser meldet es und zeichnet nicht), nicht durch wirklichen Wechsel der App.
- **Blick von außen:** Ich habe behoben und selbst nachgeprüft. Die Bestätigung durch eine zweite Session nach Punkt 5 des Auftrags steht aus.

## 7. Nachprüfung (Session N8)

Zweig `claude/nach-mehrspieler`. Andere Startwerte, Karten und Zeitpunkte als oben, eigene Messungen vor dem Lesen des Berichts. **LAUFEND**

### Neue Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| NN1 | Neue Leitungsrechnung (N1) | Wer seine Eingaben absichtlich zurückhielt, blieb mitten in Rolle oder Parade unverwundbar: 63 % statt 29 % der Zeit bei einer Eingabe alle 45 Schritte, mit einer einzigen Rolle bis 13 s. | Die Figur wartet, die Welt nicht; der Schutz zählt in eigenen Schritten. | Beim Warten schützt eine Rolle oder Parade höchstens 20 Schritte (ein Funkloch), das Guthaben wächst langsam nach (`HostLink.grace`, `World.bare`, `rolls` in `combat/guard`). Jetzt 6 %. Ehrliche schlechte Leitungen merken davon nichts, die Figur bleibt an ihrem Ort. | `net.leitung` |
| NN2 | dieselbe, Blick auf ältere Bilder | Ein Gerät durfte bei jeder Eingabe ein beliebiges Bild der letzten 1,5 s nennen und so dorthin zielen, wo ein Gegner einmal stand. | Die Angabe wurde ungeprüft übernommen. | Es zählt nie ein älteres Bild als das zuletzt genannte. | `net.leitung` |
| NN3 | Eigene Figur, Wächter | Sprünge auch ohne Aussetzer, oben als „0“ gemeldet: 12 m in 30 s bei 120 ± 30 ms, 13 m bei 80 ± 10 ms mit wenigen Aussetzern. Er muss dafür erschöpft sein; die übrigen Klassen betraf es nicht. | Seine Hiebe geben Ausdauer. Das weiß der Server eine Leitungslänge früher als das Gerät: Es verweigerte die Rolle, der Server rollte trotzdem. | Das Gerät vermerkt an der Eingabe, dass ihm die Ausdauer für Rolle oder Sprint fehlte (`TIRED`, `WINDED`), der Server hält sich daran. | `net.leitung` |
| NN4 | Neue Fassung, während jemand in der Zuflucht steht | „Keine Verbindung. Es geht von selbst weiter.“ und „Einen Moment bitte.“, obwohl es erst nach dem Hauptmenü weitergeht. Der Hinweis auf das Update kam bis zu fünf Minuten später oder gar nicht. | Die Leitung unterschied Störung und veraltete Fassung nicht. | Am Rand, im Fenster der Freunde und bei jedem Wunsch steht jetzt, dass es eine neue Fassung gibt und dass sie im Hauptmenü lädt; der Hinweis erscheint sofort (`Line.stale`, `SocialApi.outdated`). | `line`, `social`, `dinge-zuzweit fassung` |
| NN5 | Eigene Figur, Ende einer Abklingzeit | Gerät und Server setzten verschiedene Fähigkeiten ein, danach 5 bis 7 m Versatz in 30 s. | Abklingzeiten gingen auf Zehntelsekunden gerundet über die Leitung und wurden nach geschätzter Uhr übernommen. | Verglichen wird wie bei Ort und Energie nach derselben Eingabe, auf Hundertstel (`ClientSession.coolDown`). Jetzt 0,1 m. | `net.leitung` |
| NN6 | Eigene Figur neben Wänden, nach Stößen und Funklöchern über 0,75 s | Zittern gut eine Sekunde lang: 44 Rucke mit zusammen 11,3 m nach einer Sekunde Funkloch, in der die Figur 5 m läuft. | Eine Korrektur verschob den schon vorhergesagten Weg starr, auch in Wände hinein. Jeder Schritt danach war wieder falsch. | Der Weg wird vom berichtigten Ort aus noch einmal gegangen, an denselben Wänden (`ClientSession.replay`). Jetzt eine weiche Korrektur von 1,3 m. | `net.leitung` |
