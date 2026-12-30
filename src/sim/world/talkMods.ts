/** Eingriffe des Inhaltspakets in Gespräche (src/pack/sim/story/talks): Bedingungen, Wirkungen, eigene Gespräche. Ohne Inhalt ist `now` null, und talk.ts verhält sich wie immer. */
import type { NpcDef, TalkDef, TalkStep } from '../../data/story/types';
import type { World } from '../World';

export interface TalkMods {
  /** eigenes Gespräch, das keinem Bewohner gehört */ find(id: string): TalkDef | undefined;
  /** Darf dieses Gespräch jetzt beginnen? */ fits(w: World, playerId: number, t: TalkDef): boolean;
  /** Welche Antworten stehen zur Wahl? */ allows(w: World, playerId: number, s: TalkStep, option: number): boolean;
  /** Der Satz erscheint */ shown(w: World, playerId: number, s: TalkStep): void;
  /** Antwort gewählt; `over`: Damit endet das Gespräch, `read`: Es gilt als gelesen */ picked(w: World, playerId: number, t: TalkDef, s: TalkStep, option: number, over: boolean, read: boolean): void;
  /** Bewohner ohne neues Gespräch angesprochen; true = hier ist schon etwas geschehen (Laden) */ idle(w: World, playerId: number, n: NpcDef): boolean;
}
export const talkMods: { now: TalkMods | null } = { now: null };
