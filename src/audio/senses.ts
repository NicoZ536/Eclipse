import type { GameSession } from '../contracts/app';
import type { Actor, LevelMap, MapRoom, QuestState, SimEvent } from '../contracts/sim';

/** Was die Musik aus dem Spielstand liest. Nur Übertragenes, damit im Koop alle dasselbe hören (kein `mem`). */
export interface Senses {
  /** Abstand des nächsten lebenden Gegners und der nächsten Elite in m, sonst Infinity */ foe: number; elite: number; /** ID dieser Elite */ eliteId: number;
  /** in einem Raum mit Sperre oder Siegel, der noch nicht geräumt ist */ guarded: boolean;
  /** alle Siegel gebrochen und im Vorraum des Bosses */ gate: boolean;
  quest: QuestMood; /** Auftrag erfüllt; beim Boss sagt es sein Tod */ won: boolean;
}
export const DUMMY = 'training_dummy';
const hostile = (a: Actor) => a.team === 'foes' && a.defId !== DUMMY && (a.kind === 'enemy' || a.kind === 'summon');

/** Grundstimmung eines Auftrags, solange er läuft */
export type QuestMood = /** Geleit: ruhig unterwegs */ 'calm' | /** Halten: kein Atemholen zwischen den Wellen */ 'press' | /** Dunkle Stunde: nur ein Grundton, kein Stück */ 'dark' | /** eine Last wird getragen, Verfolger kommen */ 'chase' | '';
/** Schützling unter diesem Anteil: Die Ruhe ist vorbei */ const HURT = 0.35;
export function questMood(q: QuestState | undefined): QuestMood {
  if (!q) return ''; if (q.kind === 'dark') return q.done < q.need ? 'dark' : ''; if (q.complete) return ''; if (q.kind === 'hold') return q.guard ? 'press' : ''; if (q.kind === 'salvage' || q.kind === 'sled') return q.carrier ? 'chase' : '';
  if (q.kind === 'dawn') return 'calm'; return q.kind === 'escort' ? ((q.guard?.share ?? 1) < HURT ? 'chase' : 'calm') : '';
}

/** Kein Anlegen im Bildtakt: Es gibt genau ein Ergebnisobjekt. */
export class Sensing {
  private out: Senses = { foe: Infinity, elite: Infinity, eliteId: 0, guarded: false, gate: false, quest: '', won: false }; private map: LevelMap | null = null; private boss: MapRoom | undefined; private keys: number[] = [];
  read(g: GameSession, me: Actor | undefined, room: MapRoom | undefined): Senses {
    const o = this.out, s = g.state, cleared = s.run.cleared; o.foe = o.elite = Infinity; o.eliteId = 0; const q = s.run.quest; o.quest = questMood(q) || (s.run.hunt?.step === 'chase' ? 'chase' : ''); o.won = !!q?.complete && q.kind !== 'boss';
    if (me) for (const a of s.actors) { if (a.dead || !hostile(a)) continue; const d = Math.hypot(a.x - me.x, a.z - me.z); if (d < o.foe) o.foe = d; if (a.elite?.length && d < o.elite) { o.elite = d; o.eliteId = a.id; } }
    if (g.map !== this.map) { this.map = g.map ?? null; this.boss = this.map?.rooms?.find((r) => r.type === 'boss'); this.keys = sealRooms(this.map); }
    o.guarded = !!room && room.type !== 'boss' && (room.tags.includes('lock') || room.tags.includes('key')) && !cleared?.includes(room.id);
    o.gate = !!room && !!this.boss && room !== this.boss && !s.run.bossId && !s.run.bossDown && !cleared.includes(this.boss.id) && this.boss.links.includes(room.id) && this.keys.every((k) => cleared.includes(k)); return o;
  }
}
/** Räume, deren Siegel den Weg zum Boss freigibt */
export const sealRooms = (m: LevelMap | null | undefined): number[] => (m?.rooms ?? []).filter((r) => r.tags?.includes('key')).map((r) => r.id);
/** Treffer zwischen Helden und Gegnern; Puppen zählen nie */
export function isFight(e: Extract<SimEvent, { type: 'hit' }>, actors: readonly Actor[]): boolean {
  let hero = false, foe = false; for (const a of actors) if (a.id === e.srcId || a.id === e.dstId) { if (a.team === 'heroes') hero = true; else if (hostile(a)) foe = true; } return hero && foe;
}
