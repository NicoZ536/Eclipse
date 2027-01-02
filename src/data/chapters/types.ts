/** Datenform der Kapitel. Ablauf im Lauf: data/quests und sim/world/quests; Fortschritt: meta/chapters. */
import type { DoorId, EnemyId, PropKind, RegionId, SeaBossId, SmithId } from '../../contracts/ids';
import type { QuestKind } from '../../contracts/sim';

/** Was an einem Zielort steht und was man dort tut. */
export interface QuestMark {
  look: PropKind; prompt: string; /** Haltezeit in Sekunden */ hold?: number;
  /** leuchtet, sobald es benutzt ist */ lit?: boolean; /** weicht zur Seite, sobald es benutzt ist */ open?: boolean; /** liegt am Boden, bis man es aufrichtet */ raise?: boolean; /** voll Asche, Sand oder Schutt, bis man es freilegt (Brunnen) */ buried?: boolean; /** Spielart, wie `BeatOpts.form`: Flasche statt Krug (`urn`) */ form?: number;
  /** wer dort wartet (Figur, siehe figures/models) */ npc?: string; /** nur `escort`: Name des Schützlings, sonst nach der Figur */ name?: string;
}
/** Feuer halten: was statt des Feuers verteidigt wird, z. B. ein Portal. Alle Texte stehen so im Spiel. */
export interface QuestKeep {
  /** Requisit am dritten Ort */ /** voll Sand, bis man es öffnet (Brunnen) */ buried?: boolean; look: PropKind; /** brennt es? Sonst leuchtet ein Kreis am Boden */ fire?: boolean; /** Daneben steht ein offenes Portal, solange es hält; am Ende führt es heim */ portal?: boolean; /** Requisit des Vorrats daneben */ stock: PropKind; /** so viele Angriffe, sonst sechs */ waves?: number;
  /** „Das Portal“ */ name: string; /** kurz für die Anzeige: „Portal“ 80 % */ short: string;
  /** Weg dorthin: „Bringt die Steine zum Portal“ */ bring: string; /** Ziel dort: „Öffnet das Portal“ */ start: string; /** Knopf dort: „Portal öffnen“ */ prompt: string;
  /** Meldung mit der ersten Welle */ seen: string; /** Knopf am Vorrat: „Stein einsetzen“; die Zahl kommt dahinter */ feed: string;
  /** Meldung beim Sturz */ fell: string; /** Ziel danach: „Öffnet das Portal wieder“ */ again: string; /** Knopf danach */ retry: string; /** Meldung beim dritten Sturz */ lost: string;
  /** Titel des Segens nach der vierten Welle */ boon: string;
}
/** Was an einem Ziel geschieht (docs/MISSIONEN.md). Ohne Eintrag gilt der gewohnte Ablauf der Auftragsart. */
export type BeatId = 'guard' | 'sleepers' | 'runner' | 'winch' | 'clues' | 'levers' | 'falling' | 'nest' | 'ally' | 'duel' | 'lure' | 'bridge' | /** Wälder: Bienenkörbe, Schlafpilze */ 'swarm' | 'spores'
  /** Versunkenes Heiligtum: Flut im Takt, trocken bleibt man nur auf den Podesten · Strudel zieht alles zur Mitte */ | 'flood' | 'whirl'
  /** Aschelande: volle Lore anstoßen, sie überrollt alles auf dem Gleis · Glühendes erst abschrecken, dann zerschlagen */ | 'ore_cart' | 'quench'
  /** Frostkrone: Das Ziel ist festgefroren. Je mehr Feuerschalen brennen, desto schneller taut es */ | 'thaw'
  /** Wüste: Turmlicht über zwei Spiegel lenken · Der Strahl steht still, sicher ist nur ein wandernder Schatten */ | 'relay' | 'shade'
  /** Nebelmeer: Nebel zieht auf, sicher ist nur, wer an einer brennenden Laterne steht · Das Deck neigt sich, und Fässer rollen in Bahnen darüber */ | 'fog' | 'tilt'
  /** Unterstadt: Die Decke stürzt dorthin, wo es am lautesten ist · Eingesperrte Leute rennen zur Glocke, die läutet, und alles um, was dazwischensteht */ | 'hush' | 'rush'
  /** Land im Morgen: Alle Tücher müssen zugleich offen sein, und Diener hängen sie wieder zu · Wer im Schatten fällt, steht wieder auf, Ruhe gibt es nur im Licht */ | 'daybreak' | 'lull';
/** Spur am Boden: Schuhe, Kinderschuhe, nasse Schuhe, Große und Kleine nebeneinander, Pfoten, Vogel, Krebs, Schleifspur, Tropfen (Honig, Harz), Mehl, Farbe, Papier, Holzspäne, große Tatzen, Stroh, Eisenkrümel, Rost, Würste */
export type TraceKind = 'feet' | 'small' | 'wet' | 'both' | 'paw' | 'bird' | 'crab' | 'drag' | 'drops' | 'flour' | 'paint' | 'paper' | 'chips' | 'beast' | 'straw' | 'iron' | 'rust' | 'sausage';
/** Aussehen und Worte eines Ablaufs an einem Ziel. Alles ist freiwillig: Ohne Angaben gelten die Vorgaben des Gebiets (data/quests/beats/looks.ts). */
export interface BeatOpts {
  /** Ding, um das es geht: Nest, Hebel, Kurbel, falsches Ziel, Falle */ look?: PropKind; /** wie viele davon */ count?: number;
  /** Gegner: Schläfer, Dieb, Brut oder der Benannte im Duell (auch Kennung aus sim/world/quests/named) */ foe?: EnemyId | (string & {}); /** Name über seinem Kopf */ name?: string; /** Aussehen des Ziels selbst, wo es vom übrigen Auftrag abweicht */ target?: PropKind; /** Spielart des Ziels, wo es verschiedene gibt (Finns Holztiere) */ form?: number; /** was das Ziel versperrt, solange der Ablauf läuft: Gitter rundum, heißer Dampf oder Glut, die mit jedem Hebel nachlässt (nur `levers`) */ cover?: 'grate' | 'steam' | 'heat'; /** Art der Spur am Boden (`clues`), passend zu dem, was `call` und `line` nennen; sonst Fußspuren */ trace?: TraceKind; /** Verbündeter: Figur aus data/npcs */ npc?: string;
  /** Auftragszeile, solange der Ablauf läuft */ line?: string; /** Meldung zu Beginn */ call?: string; /** Meldung danach */ done?: string; /** Knopf am Ding */ prompt?: string;
  /** Spielart des Ablaufs, siehe Anleitung am Ende von docs/MISSIONEN.md */ mode?: string;
}
export interface QuestText {
  /** nur Buchstaben, Ziffern und Unterstriche: wird auch zum Gesprächsflag */ id: string; kind: QuestKind;
  /** Titel auf der Auftragskarte */ name: string;
  /** Grund in einem Satz: warum das getan werden muss */ why: string;
  /** wer darum bittet: Kennung eines Bewohners (data/npcs) */ by?: string;
  /** Namen der Ziele für den Zähler */ what: string;
  /** Kartenausschnitte (sim/world/gen/sites), zwischen denen gewechselt wird */ sites: string[];
  /** Raumbausteine der Zielräume der Reihe nach (gen/regions), damit der Ort zum Auftrag passt; '' oder fehlend = gewürfelt */ rooms?: string[];
  /** Ablauf an jedem Ziel der Reihe nach, mindestens zwei verschiedene */ beats?: BeatId[]; /** Angaben zu diesen Abläufen, gleiche Reihenfolge */ acts?: (BeatOpts | null)[];
  /** nur `door`: welche Tür am Ende des Wegs taut */ door?: DoorId; /** erst im Angebot, wenn dieser Schritt des Kapitels geschafft ist */ needs?: string; /** freier Auftrag erst ab dieser Etappe (ab 0): Vorher gäbe er keinen Sinn */ from?: number;
  /** `dawn` und `free`: wer an den drei Orten wartet und dann mitgeht (Gestalten); wer die Laterne trägt, steht in `mark.npc` */ band?: [string, string, string];
  /** `traces` und `hunt`: Spur von Ziel zu Ziel, sonst Fußspuren */ track?: TraceKind;
  mark?: QuestMark; /** nur `hold`: etwas anderes als ein Feuer */ keep?: QuestKeep; /** nur `seals`: Im tiefsten Raum wartet der Zwischenboss des Gebiets oder der hier genannte Schmied. Ohne die Angabe kommt er in Aufträgen nicht vor */ chief?: true | SmithId | SeaBossId; /** nur `salvage` und `sled`: wohin die Lasten kommen, sonst ein Karren, und was gezogen wird */ cart?: { look: PropKind; /** Ziel beim Tragen: „Zum Schlitten damit“ */ to: string; /** nur `sled`: die letzte Strecke, „Zieht den Schlitten vor das Tor“ */ home?: string; /** wer zieht (Figur, siehe figures/models), sonst ein Maultier */ pull?: string }; /** nur `escort`: ein Satz je Wegstück, den der Schützling im Gehen sagt */ talk?: string[]; /** benannter Gegner (sim/world/quests/named) */ foe?: string;
  /** Ablauf auf der Karte, wenn er vom Üblichen seiner Art abweicht (kinds.ts) */ how?: string;
  /** Lohn auf der Karte, nur eigene Aufträge; leer = keiner */ pay?: string;
  /** Ziel im Lauf, solange Teile fehlen */ goal: string;
  /** Meldung nach jedem Teil; fehlt eine, gilt die letzte */ found: string[];
  /** Ziel nach dem letzten Teil, falls noch etwas zu tun ist */ then?: string;
  /** Meldung, wenn der Auftrag erfüllt ist */ won: string;
  /** nur Inhaltspaket: Gebiet, in dem er spielt, wenn sein Schauplatz es nicht sagt */ at?: RegionId; /** Kopie eines Auftrags des Spiels: Szenen, Kleidung und Höhepunkte kommen von dort */ root?: string;
}
/** Kleine Belohnung mit Nutzen für einen geschafften Abschnitt. Gespeichert wird nichts: Es gilt, sobald der Merker `done_<schritt>` im Aufbau des Helden steht, und die Regel des Gebiets fragt danach. */
export interface StagePerk { icon: string; name: string; /** Wirkung in einem Satz, mit „du“ */ text: string }
export interface StageDef { /** Gebietslevel der Etappe */ level: number; /** Name des Wegstücks auf der Reisekarte */ name: string; story: QuestText; perk?: StagePerk }
export interface ChapterDef {
  region: Exclude<RegionId, 'hub'> | 'doors'; stages: StageDef[];
  /** Freie Reihenfolge: welche der offenen Schritte gerade zur Wahl stehen. Die Level gelten dann nach Zahl der geschafften Schritte, nicht je Schritt */ order?(left: readonly QuestText[]): QuestText[]; /** Was als Nächstes ansteht, solange mehrere Schritte zur Wahl stehen */ any?: string; boss: QuestText; bossLevel: number;
  /** freie Aufträge; jede Etappe bietet drei davon an */ pool: QuestText[];
  /** Aufträge in früheren Gebieten, auf dem Level der laufenden Etappe: Einer davon steht immer mit zur Wahl. */ back?: QuestText[];
  /** Wunsch eines Bewohners: ab Etappe `from` (ab 0) einmal unter den freien Aufträgen */ wish?: { from: number; quest: QuestText };
}
