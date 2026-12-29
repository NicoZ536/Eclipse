# Fehlersuche P8: Mehrspieler

Zweig `claude/fehler-mehrspieler`, abgezweigt von 9cb81dd3 (Fassung 79). Geprüft mit echten Chromium-Fenstern (Softwarezeichnung) am echten Dienst auf demselben Rechner, nie an einem fremden Server. „Gut“ steht nur, wo es mit mindestens zwei echten Fenstern gesehen wurde; reine Rechenprüfungen heißen „Test“. Kein echtes Telefon war beteiligt.

Stand der Spalte „Befund“: offen · gut · Fehler (siehe F-Nummer unten) · nicht prüfbar (mit Grund).

## 1. Prüfliste

| # | Gegenstand | Geprüft womit | Befund | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|
| **Konto** | | | | | |
| K1 | Konto anlegen, Wiederherstellungscode, Leitung steht danach | `coop`, `gesamt` | offen | | |
| K2 | Zweites Gerät: anmelden, gleicher Stand | `gesamt`, `altar-zuzweit` | offen | | |
| K3 | Dasselbe Konto in zwei Fenstern: Das zweite übernimmt, das erste sagt es | | offen | | |
| K4 | Abmelden: Gemeinsames ist fort, Spiel geht allein weiter | `coop` | offen | | |
| K5 | Alte Spielstände: gemeinsam spielen mit einem Stand aus früheren Fassungen | | offen | | |
| K6 | Verschiedene Baustände: veraltetes Fenster lädt neu | | offen | | |
| **Freunde** | | | | | |
| F1 | Anfrage in der Zuflucht (Kennung) und per Kontoname, annehmen | `coop`, `miteinander` | offen | | |
| F2 | Ablehnen, zurückziehen, entfernen | | offen | | |
| F3 | Blockieren, Freigeben, der andere merkt nichts | | offen | | |
| F4 | Freund kommt, geht, wechselt den Ort: Anzeige stimmt | | offen | | |
| F5 | Stumm, Melden | | offen | | |
| **Einladen** | | | | | |
| E1 | Aus Freundesliste und im Vorbeigehen, annehmen, ablehnen | `coop` | offen | | |
| E2 | Einladungslink, neues Konto über den Link | `coop` | offen | | |
| E3 | Link oder Einladung mitten in einer eigenen Mission | | offen | | |
| E4 | Link mitten in einer **gemeinsamen** Mission einer anderen Gruppe | | offen | | |
| E5 | Fünfter, abgelaufener, eigener Link: verständliche Meldung | `coop` | offen | | |
| E6 | Gruppe verlassen, entfernen, Leitung geht über | | offen | | |
| **Aufbruch und Warten** | | | | | |
| W1 | Wartetafel: alle Stände, Zusage, Absage, Rücknahme, Abbrechen, sofort los | `aufbruch` | offen | | |
| W2 | Frage im Gespräch, im Fenster, im Film, in eigener Mission | `aufbruch` | offen | | |
| W3 | Abriss während der Frage | `aufbruch` | offen | | |
| W4 | Verschlossener Kampf wartet, Anzeige bei beiden | `warten-zuzweit` | offen | | |
| W5 | Segenswahl: Solange einer wählt, beginnt nichts; beide wählen gleichzeitig | `warten-zuzweit` | offen | | |
| W6 | Heimkehr am Portal wartet, zählt herunter | | offen | | |
| **In der Mission** | | | | | |
| M1 | Dazukommen in eine allein begonnene Mission ohne Ladebild | `coop`, `kapitel-gemeinsam spaet` | offen | | |
| M2 | Dazukommen, während gekämpft wird: Warten, Anzeige, Zurücknehmen | | offen | | |
| M3 | Gleiche Klasse zwei-, drei- und viermal: Farbsätze in Bild, Gruppe, Zuflucht | `miteinander` | offen | | |
| M4 | Bewegung, Treffer, Gegnerleben bei allen gleich | `coop` | offen | | |
| M5 | Händler: Jeder kauft für sich, Gold und Ware stimmen, Fenster bei beiden offen | | offen | | |
| M6 | Truhen: Wer öffnet, wer bekommt, Bild bei beiden | | offen | | |
| M7 | Beute am Boden: eigene Funde, fremde unsichtbar, Anlegen eines Funds | | offen | | |
| M8 | Fallen, Aufrichten, Verbluten, alle gefallen | `coop` | offen | | |
| M9 | Gehen, Wiederkommen, Neuladen in dieselbe Figur | `coop` | offen | | |
| M10 | Abgerissene Leitung: kurz, lang, beide zugleich | `coop` | offen | | |
| M11 | Sieg, Niederlage, Abrechnung je einmal, auch für Getrennte | `coop`, `gesamt` | offen | | |
| M12 | Neuladen direkt nach einer Mission | | offen | | |
| M13 | Kapitel mit verschiedenen Ständen, Gäste, vier Spieler | `kapitel-gemeinsam` | offen | | |
| M14 | Gleich noch eine Mission vom Ergebnis aus | | offen | | |
| M15 | Sonderwege zu zweit: Frostkrone, Türen, Wüste, Kette, Nebelmeer, Unterstadt, Land im Morgen | `*-zuzweit`, `*koop`, `meer` | offen | | |
| **Chat** | | | | | |
| C1 | Umgebung, Gruppe, Freund; Schnellnachricht; Sprechblase | `coop`, `miteinander` | offen | | |
| C2 | In der Mission zu mehreren, während gekämpft wird | | offen | | |
| C3 | Nachricht an einen Freund, der gerade nicht da ist | | offen | | |
| C4 | Schutz: Wortfilter, Tempo, Wiederholung, HTML bleibt Text | | offen | | |
| **Zuflucht** | | | | | |
| Z1 | Sehen, laufen, ansprechen, jeder in der eigenen Zuflucht | `coop` | offen | | |
| Z2 | Altar: Klassenwechsel, beim anderen sofort zu sehen, gesperrt beim Aufbruch | `altar-zuzweit` | offen | | |
| Z3 | 16 in einer Instanz, der 17. in der zweiten, leere verschwindet | `miteinander` | offen | | |
| Z4 | Gruppe zieht in dieselbe Instanz | | offen | | |
| Z5 | Einstellung „Andere Spieler zeigen“ | | offen | | |
| **Filme** | | | | | |
| V1 | Gleicher Beginn, Warten auf den Langsamen | `filme-gemeinsam` | offen | | |
| V2 | Überspringen nur, wenn alle zustimmen; Rücknahme | `filme-gemeinsam` | offen | | |
| V3 | Verlassen, Trennung während des Films | `filme-gemeinsam` | offen | | |
| V4 | Verdeckte Seite: zählt nicht mit, zählt danach wieder | | offen | | |
| V5 | Hochkant gehaltenes Telefon: steht still, zählt nicht, zählt danach wieder | | offen | | |
| V6 | Kapitelende zu dritt mit verschiedenen Ständen | `kapitelende` | offen | | |
| V7 | Alle 20 Filme zu zweit: Beginn, Lauf, Ende, danach Spielwelt | | offen | | |
| **Leitung und Dienst** | | | | | |
| L1 | Versatz der eigenen Figur bei 200 ± 50 ms | `netzprobe`, Test | Fehler F1 | | |
| L2 | Aussetzer, 250 ± 60 ms mit 2 % | `netzprobe`, Test | Fehler F1 | | |
| L3 | Mitspieler laufen glatt | `netzprobe` | offen | | |
| L4 | Dienst startet mitten in der Mission neu (geordnet) | `gesamt` | offen | | |
| L5 | Dienst stürzt mitten in der Mission ab | | offen | | |
| L6 | Neustart mit Gruppe in der Zuflucht: Gruppe steht wieder | `gesamt` | offen | | |
| L7 | Bleibt nach vielen Umläufen etwas liegen (Speicher, Zeichenlast) | `umlauf-zuzweit` | offen | | |

## 2. Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|

## 3. Für andere Bereiche

## 4. Für den Lead
