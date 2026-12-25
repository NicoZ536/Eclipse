/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 */
export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 47, date: '2026-12-24', lines: [
    'Zwei Kater sind in die Zuflucht eingezogen: Kuschel und Gizmo.',
    'Sie wohnen am Feuer, laufen euch entgegen und lassen sich streicheln.',
    'Beim Streicheln geht die Kamera zu ihnen hinunter.',
  ] },
  { nr: 46, date: '2026-12-24', lines: [
    'Zu zweit bis viert: Alle Geräte zeigen jetzt genau dieselbe Karte.',
    'Unsichtbare Hindernisse in gemeinsamen Missionen sind damit weg.',
    'Rufe eures Begleiters gehen nicht mehr verloren, wenn er dicht vor euch steht.',
    'Liegt eine Sprechblase über eurem Helden, scheint er durch.',
  ] },
  { nr: 45, date: '2026-12-24', lines: [
    'Alle 117 Aufträge sind neu gestaltet: kurze Wege, und unterwegs passiert immer etwas.',
    'Jeder Auftrag hat seine eigene Karte, einen anderen Abschnitt des Gebiets.',
    'Bei Bergungen fährt der Karren mit: Kisten tragt ihr nur noch ein paar Schritte.',
    'Bäume, Felsen, Mauern und Kisten stecken nicht mehr ineinander.',
    'Ein angefangener Lauf wird beim Update abgerechnet, eure Funde behaltet ihr.',
  ] },
  { nr: 44, date: '2026-12-24', lines: [
    'Springt ein Gegner, bleibt die rote Fläche am Boden liegen: genau dort trifft er.',
    'Sprechblasen der Begleiter stehen ruhig und springen beim Laufen nicht mehr hin und her.',
    'Brannoc hat jetzt einen Amboss an seiner Schmiede.',
    'In der ersten Mission steckt keine Kiste mehr in der Wand.',
  ] },
  { nr: 43, date: '2026-12-24', lines: ['Das Spiel startet schneller und lädt nach Updates viel weniger neu.', 'Lange Sitzungen bleiben flüssiger: Das Spiel gibt mehr Speicher wieder frei.', 'Meldungen, Funde und Ansagen überdecken sich am Telefon nicht mehr.', 'Die Musik setzt nach einer Unterbrechung sauber wieder ein.'] },
  { nr: 42, date: '2026-12-24', lines: ['Die Geschichte läuft jetzt in fünf Kapiteln mit eigenen Aufträgen und Etappen.', 'Neue Filme zwischen den Kapiteln, erzählt von Reesa.', 'Der Weg bis zum Herzen der Eclipse ist viel länger; dein Fortschritt bleibt dir erhalten.', 'Brannoc schmiedet dir auf Bestellung fehlende Teile eines Sets.', 'Dazukommen klappt auch dann, wenn die Verbindung kurz stockt.'] },
  { nr: 41, date: '2026-12-24', lines: ['In allen Gebieten gibt es wieder Händler und besondere Ereignisse.', 'Kommt ein Freund mitten in der Mission dazu, seht ihr beide genau dieselbe Karte.'] },
  { nr: 40, date: '2026-12-24', lines: ['Spiel einfach los und lade Freunde ein, auch mitten in einer Mission.', 'In der Zuflucht triffst du jetzt andere Spieler, bis zu 16 zugleich.', 'Freundesliste, Chat und Schnellnachrichten: Verabredet euch direkt im Spiel.', 'Ihr dürft alle dieselbe Klasse spielen. Jeder trägt dann seine eigene Farbe.', 'Jeder sieht in der Zuflucht seinen eigenen Fortschritt, auch wenn Freunde weiter sind.'] },
  { nr: 39, date: '2026-12-24', lines: ['Der Charakterbogen ist neu: deine Werte auf einen Blick, mit klaren Erklärungen.', 'Talente wachsen jetzt als Sternbilder, die du nach und nach zum Leuchten bringst.', 'Jede Waffe hat eigene Schläge, von der Sichel bis zum Zauberbuch.', 'Zwischengegner und viele Gegner bewegen sich lebendiger und mit mehr Gewicht.', 'Kein Gegner heilt sich mehr endlos.'] },
  { nr: 38, date: '2026-12-23', lines: ['Das Portal zeigt jetzt eine große Reisekarte mit allen Gebieten und Aufträgen.', 'Die Karte füllt den ganzen Bildschirm; Auftrag und Legende lassen sich wegklappen.', 'In den Aschelanden versperren Riesenrippen nicht mehr die Hauptstraße.', 'Lange Namen von Funden sind auch auf dem Handy ganz zu lesen.', 'Einzelstücke und Sets sind besser aufeinander abgestimmt.'] },
  { nr: 37, date: '2026-12-23', lines: ['Die Schmiede ist völlig neu: Du siehst vor dem Hammerschlag, was er bringt.', 'Treffer, Block, Heilung und Aufstieg haben neue, gezeichnete Kampfeffekte.', 'Über 60 stumme Stellen klingen jetzt: Bosse, Fundstücke, Talente, Portal und Gepäck.', 'Jeder Stoff klingt beim Anlegen anders, und die Kampfmusik ist etwas kräftiger.', 'Das Gepäck öffnet schneller, und der Anfangsfilm lädt ruhiger.'] },
  { nr: 36, date: '2026-12-23', lines: ['Händler, Archiv, Heiligtum, Training und Rast sind völlig neu gestaltet.', 'Im Archiv gibt es jetzt ein Verzeichnis aller Gegner mit Bildern.', 'Das Gepäck zeigt deinen Helden so, wie er gerade ausgerüstet ist, und öffnet schneller.', 'Beim Laden bleibt das Bild nicht mehr stehen.', 'Der Wegweiser ist jetzt ein Buch zum Blättern.'] },
  { nr: 35, date: '2026-12-23', lines: ['Viermal so viel Beute: über 470 neue Waffen, Rüstungen, Schmuckstücke und Einzelstücke.', 'Jedes angelegte Teil ist an deinem Helden zu sehen.', 'Jedes Gebiet und jeder Boss hat eigene Funde.', 'Bosse zerfallen erst, dann öffnet sich das Portal nach Hause.', 'Hochkant legt ein Doppeltipp im Gepäck wieder jedes Stück an.'] },
  { nr: 34, date: '2026-12-23', lines: ['Neues Gepäck: übersichtlicher, mit deinem Helden, Vergleichen und „Alles anlegen“.', 'Alle Begleiter und Bewohner haben neue Modelle mit eigenen Gesichtern.', 'Neue Bewegungen für Helden, Gegner und Bosse, dazu Gesten in Gesprächen.', 'Lange Sitzungen und große Kämpfe belasten das Gerät weniger.', 'Der Anfangsfilm fällt auf langsamen Geräten nicht mehr aus.'] },
  { nr: 33, date: '2026-12-23', lines: ['„Neues Spiel“ beginnt wirklich neu: eigener Spielstand, Anfangsfilm und erste Mission.', 'Bisherige Wanderer behalten ihren gemeinsamen Spielstand.', 'Gegner und Bosse haben neue, detailliertere Modelle, Helden sind verfeinert.', 'Figuren zeigen aus der Nähe mehr Details und kosten aus der Ferne weniger Leistung.'] },
  { nr: 32, date: '2026-12-23', lines: ['Neu: ein Film mit Sprecherin erzählt, wie die Sonne verschwand.', 'Neu: eine erste Mission, die dich Schritt für Schritt ins Spiel führt.', 'Aus Veyra wird Reesa, mit neuem Aussehen und neuer Stimme.', 'Alle Gespräche und Texte sind neu geschrieben.', 'Personen und Bosse geben kurze Laute von sich, statt ganze Sätze zu sprechen.'] },
  { nr: 31, date: '2026-12-23', lines: ['Bosse schlagen mit mehr Gewicht und wechseln zwischen mehreren Bewegungen.', 'Sechs Gegner haben neue Angriffe und taumeln in Stoßrichtung.', 'Ausweichen aus dem Stand: Salto rückwärts oder Rad zur Seite.', 'Füße rutschen deutlich weniger über den Boden.'] },
  { nr: 30, date: '2026-12-23', lines: ['Neu: Patchnotes. Sie erscheinen nach jedem Update und stehen in den Einstellungen.', 'iPhone: Das Bild füllt den Bildschirm gleich beim Start, ohne leeren Streifen unten.'] },
  { nr: 29, date: '2026-12-23', lines: ['Neu: Prägungen. Gegenstände ab „Ungewöhnlich“ haben besondere Eigenschaften.', 'Neue, flüssigere Animationen für Helden und Gegner.', 'Umhänge bewegen sich bei 60 und 120 Bildern gleich.'] },
  { nr: 28, date: '2026-12-23', lines: ['Ausgebaute Gebäude bleiben sichtbar.'] },
  { nr: 27, date: '2026-12-23', lines: ['Viele kleine Fehler in Kampf, Koop und Konto behoben.'] },
  { nr: 26, date: '2026-12-23', lines: ['Alle Helden haben neue, detailliertere Modelle.'] },
  { nr: 25, date: '2026-12-23', lines: ['Die Segenswahl wartet, bis der letzte Gegner gefallen ist.', 'Ladeanzeigen zeigen, dass das Spiel arbeitet.'] },
  { nr: 24, date: '2026-12-23', lines: ['Umhänge und Haare schwingen wieder so frei wie am Anfang.'] },
  { nr: 23, date: '2026-12-23', lines: ['Umhänge, Haare und Roben sind nicht mehr steif.'] },
  { nr: 22, date: '2026-12-23', lines: ['Die Bildrate erholt sich nach großen Kämpfen wieder.', 'Neu: Einstellung „Bildrate“.'] },
  { nr: 21, date: '2026-12-23', lines: ['Das Spiel läuft in Kämpfen und beim Laden flüssiger.'] },
  { nr: 20, date: '2026-12-23', lines: ['Große Optimierung: weniger Ruckler bei gleicher Grafik.'] },
  { nr: 19, date: '2026-12-23', lines: ['Neue Klänge für die Bosse, bessere Abmischung.'] },
  { nr: 18, date: '2026-12-23', lines: ['Neues Klangsystem mit neuen Klängen und neuer Musik.'] },
  { nr: 17, date: '2026-12-23', lines: ['43 Sprachzeilen klingen lebendiger.'] },
  { nr: 16, date: '2026-12-23', lines: ['Neue Stimmen und bessere deutsche Texte.'] },
  { nr: 15, date: '2026-12-23', lines: ['Neue Animationen und Effekte für die Bosse.', 'Stoff rutscht nicht mehr durch die Figuren.'] },
  { nr: 14, date: '2026-12-22', lines: ['Stoff verhält sich bei hoher Bildrate nicht mehr verrückt.'] },
  { nr: 13, date: '2026-12-22', lines: ['Weniger Ruckler in den ersten Sekunden und im Kampf.'] },
  { nr: 12, date: '2026-12-22', lines: ['Funde lassen sich unterwegs vergleichen und sofort anlegen.', 'Neue Ausrüstung ist sofort an der Figur zu sehen.'] },
  { nr: 11, date: '2026-12-22', lines: ['Aufgeräumte Menüs im Hochformat.'] },
  { nr: 10, date: '2026-12-22', lines: ['Feuer, Rauch, Stoffe, Ketten und Kristalle bewegen sich.'] },
  { nr: 9, date: '2026-12-22', lines: ['Texte in Menüs, Fähigkeiten und Handbuch neu geschrieben.'] },
  { nr: 8, date: '2026-12-22', lines: ['PC: eigener Mauszeiger, Blocken mit der rechten Maustaste.', 'Das Bild bleibt auch in Menüs scharf.'] },
  { nr: 7, date: '2026-12-22', lines: ['Schatten und Minikarte hinken nicht mehr hinterher.'] },
  { nr: 6, date: '2026-12-22', lines: ['Die Lautstärke der Effekte passt zueinander.'] },
  { nr: 5, date: '2026-12-22', lines: ['Das Bild bleibt nach der Segenswahl scharf.', 'Musik ist so laut wie die Effekte.'] },
  { nr: 4, date: '2026-12-22', lines: ['Hauptmenü neu geordnet.', 'Ruhigere Kamera zu viert.'] },
  { nr: 3, date: '2026-12-22', lines: ['Keine unsichtbaren Hindernisse mehr.', 'Neue Anzeige für bis zu vier Spieler.'] },
  { nr: 2, date: '2026-12-22', lines: ['Bosse und Gegnerwellen sind auf Gruppen abgestimmt.'] },
  { nr: 1, date: '2026-12-22', lines: ['Das Spiel läuft auf einem eigenen Server, mit Konten und Koop für bis zu vier Spieler.'] },
];
export const LATEST_NOTE = PATCH_NOTES[0]!.nr;
/** Was seit dem letzten Lesen dazukam. Ein Stand von vor den Patchnotes bekommt nur die neueste, nicht die ganze Geschichte. */
export const unreadNotes = (seen: number | undefined): readonly PatchNote[] => (seen === undefined ? PATCH_NOTES.slice(0, 1) : PATCH_NOTES.filter((n) => n.nr > seen));
