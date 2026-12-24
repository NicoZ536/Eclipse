/** Datenform der Kapitel. Ablauf im Lauf: data/quests und sim/world/quests; Fortschritt: meta/chapters. */
import type { PropKind, RegionId } from '../../contracts/ids';
import type { QuestKind } from '../../contracts/sim';

/** Was an einem Zielort steht und was man dort tut. */
export interface QuestMark {
  look: PropKind; prompt: string; /** Haltezeit in Sekunden */ hold?: number;
  /** leuchtet, sobald es benutzt ist */ lit?: boolean; /** weicht zur Seite, sobald es benutzt ist */ open?: boolean;
  /** wer dort wartet (Figur, siehe figures/models) */ npc?: string;
}
/** Feuer halten: was statt des Feuers verteidigt wird, z. B. ein Portal. Alle Texte stehen so im Spiel. */
export interface QuestKeep {
  /** Requisit am dritten Ort */ look: PropKind; /** brennt es? Sonst leuchtet ein Kreis am Boden */ fire?: boolean; /** Daneben steht ein offenes Portal, solange es hält; am Ende führt es heim */ portal?: boolean; /** Requisit des Vorrats daneben */ stock: PropKind;
  /** „Das Portal“ */ name: string; /** kurz für die Anzeige: „Portal“ 80 % */ short: string;
  /** Weg dorthin: „Bringt die Steine zum Portal“ */ bring: string; /** Ziel dort: „Öffnet das Portal“ */ start: string; /** Knopf dort: „Portal öffnen“ */ prompt: string;
  /** Meldung mit der ersten Welle */ seen: string; /** Knopf am Vorrat: „Stein einsetzen“; die Zahl kommt dahinter */ feed: string;
  /** Meldung beim Sturz */ fell: string; /** Ziel danach: „Öffnet das Portal wieder“ */ again: string; /** Knopf danach */ retry: string; /** Meldung beim dritten Sturz */ lost: string;
  /** Titel des Segens nach der vierten Welle */ boon: string;
}
export interface QuestText {
  /** nur Buchstaben, Ziffern und Unterstriche: wird auch zum Gesprächsflag */ id: string; kind: QuestKind;
  /** Titel auf der Auftragskarte */ name: string;
  /** Grund in einem Satz: warum das getan werden muss */ why: string;
  /** wer darum bittet: Kennung eines Bewohners (data/npcs) */ by?: string;
  /** Namen der Ziele für den Zähler */ what: string;
  /** Kartenausschnitte (sim/world/gen/sites), zwischen denen gewechselt wird */ sites: string[];
  /** Raumbausteine der Zielräume der Reihe nach (gen/regions), damit der Ort zum Auftrag passt; '' oder fehlend = gewürfelt */ rooms?: string[];
  mark?: QuestMark; /** nur `hold`: etwas anderes als ein Feuer */ keep?: QuestKeep; /** nur `seals`: Im tiefsten Raum wartet der Zwischenboss des Gebiets. Ohne die Angabe kommt er in Aufträgen nicht vor */ chief?: true; /** nur `salvage` und `sled`: wohin die Lasten kommen, sonst ein Karren, und was gezogen wird */ cart?: { look: PropKind; /** Ziel beim Tragen: „Zum Schlitten damit“ */ to: string }; /** benannter Gegner (sim/world/quests/named) */ foe?: string; /** nur `dawn`: wer an den drei Orten wartet und dann mitgeht (Gestalten); wer die Laterne trägt, steht in `mark.npc` */ band?: [string, string, string];
  /** Ziel im Lauf, solange Teile fehlen */ goal: string;
  /** Meldung nach jedem Teil; fehlt eine, gilt die letzte */ found: string[];
  /** Ziel nach dem letzten Teil, falls noch etwas zu tun ist */ then?: string;
  /** Meldung, wenn der Auftrag erfüllt ist */ won: string;
}
/** Kleine Belohnung mit Nutzen für einen geschafften Abschnitt. Gespeichert wird nichts: Es gilt, sobald der Merker `done_<schritt>` im Aufbau des Helden steht, und die Regel des Gebiets fragt danach. */
export interface StagePerk { icon: string; name: string; /** Wirkung in einem Satz, mit „du“ */ text: string }
export interface StageDef { /** Gebietslevel der Etappe */ level: number; /** Name des Wegstücks auf der Reisekarte */ name: string; story: QuestText; perk?: StagePerk }
export interface ChapterDef {
  region: Exclude<RegionId, 'hub'>; stages: StageDef[]; boss: QuestText; bossLevel: number;
  /** freie Aufträge; jede Etappe bietet drei davon an */ pool: QuestText[];
  /** Aufträge in früheren Gebieten, auf dem Level der laufenden Etappe: Einer davon steht immer mit zur Wahl. */ back?: QuestText[];
  /** Wunsch eines Bewohners: ab Etappe `from` (ab 0) einmal unter den freien Aufträgen */ wish?: { from: number; quest: QuestText };
}
