/** Auftragsarten: Jede bringt eigenes Ziel und eigenes Ende mit. Umsetzungen in data/quests. */
import type { Actor, QuestKind } from '../../../contracts/sim';
import type { QuestMark, QuestText } from '../../../data/chapters';
import type { World } from '../../World';
import type { GenRoom } from '../gen/plan';
import type { Stage } from '../gen/stage';
import { Registry } from '../../registry';

/** Was gerade zu tun ist: Zeile im HUD und Richtung, entweder ein Punkt oder Räume, zu denen der Wegweiser führt. */
export interface QuestAim { text: string; at?: { x: number; z: number } | null; rooms?: number[]; /** Zeile eines Ablaufs: Sie gilt auch hinter verschlossenen Toren */ own?: true }
export interface QuestDef {
  /** beim Bau der Karte: Rolle der Zielräume festlegen, z. B. absperrbar */ plan?(marks: GenRoom[]): void;
  /** beim Bau der Karte: Objekt und Requisiten eines Zielraums; `n` = Nummer des Ziels. Fehlt es, steht dort das Objekt aus dem Kapitel */ place?(s: Stage, mark: QuestMark | undefined, n: number, text?: QuestText): void;
  setup(w: World): void; update(w: World, dt: number): void; aim(w: World): QuestAim;
  /** Letzter Akt: zählt wie ein Bosskampf, bis zum Ende kommt niemand mehr dazu (world/quiet.ts) */ finale?(w: World): boolean;
  /** Zwischen dem letzten Ziel und dem letzten Akt liegt noch ein Weg: Nach einem Umzug bleiben dann alle Ziele erledigt */ tail?: true;
  /** Umzug auf den Server (world/handover.ts): eigener Merker als kleine Zahl … */ note?(w: World): number;
  /** … die Orte beweglicher Ziele; angenommen wird nur, was frei liegt und in besuchtem Gelände … */ moved?(w: World): { n: number; x: number; z: number }[];
  /** … und was aus ihm und den erledigten Zielen folgt. Der Merker kommt vom Browser. */ resume?(w: World, hero: Actor, note: number, moved: { n: number; x: number; z: number }[]): void;
  /** Wer in den Wellen dieses Raums kämpft, für die Auftragszeile: „Wächter der ersten Wurzel“. Fehlt es, steht dort nur die Welle */ waves?(w: World): string | null;
  /** Der Auftrag ist schon erfüllt, es gibt aber noch mehr zu holen: Das Ziel bleibt bei `aim`, statt zum Portal zu weisen */ more?(w: World): boolean;
}
export const QuestKinds = new Registry<QuestDef>('Auftragsart');
export const addQuest = (kind: QuestKind, d: QuestDef) => QuestKinds.add(kind, d);
