import type { GameSession } from '../contracts/app';
import { MINI_BOSS_IDS, type BossId } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { Enemies } from '../sim/registry';

/** Wer ist gerade der Boss? Der Lauf nennt nur Gebietsbosse und Gejagte (`run.bossId`); Hauptleute, Wärter und der Bootsmann stehen einfach da. Die Anzeige (ui/hud/hud.ts) findet sie ebenso. */
/** Ab hier gilt ein Boss als gestellt; verwundet auch weiter weg; erst jenseits von LOST ist er entkommen. m */ const MET = 15, HURT = 30, LOST = 45;
export class Lead {
  private met = new Set<number>(); private last = 0;
  reset() { this.met.clear(); this.last = 0; }
  /** Sein Auftritt zählt sofort, auch aus der Ferne */ note(e: SimEvent) { if (e.type === 'bossIntro') this.met.add(e.actorId); }
  pick(g: GameSession, me: Actor | undefined): Actor | null {
    const { actors, run } = g.state; let best: Actor | null = null, near = Infinity;
    for (const a of actors) {
      if (a.dead) continue; if (run.bossId && a.id === run.bossId) { this.last = a.id; return a; } if (!a.boss || a.team !== 'foes' || !me) continue;
      const d = Math.hypot(a.x - me.x, a.z - me.z); if (d > LOST) { this.met.delete(a.id); continue; } if (d < MET || (d < HURT && a.hp < a.stats.maxHp)) this.met.add(a.id);
      /* Stehen zwei da, bleibt es bei dem, um den es gerade geht */ const rank = a.id === this.last ? -1 : d; if (this.met.has(a.id) && rank < near) { best = a; near = rank; }
    }
    this.last = best?.id ?? 0; return best;
  }
}
const isMini = (id: string) => (MINI_BOSS_IDS as readonly string[]).includes(id);
/** Fiel ein kleiner Boss? Für ihn gibt es kein `bossDown`, außer er ist das Ziel eines Bossauftrags (sim/world/director.ts). */
export function miniDown(e: SimEvent, g: GameSession): BossId | null {
  if (e.type !== 'death' || !e.boss || e.kind !== 'enemy') return null; const id = Enemies.find(e.defId)?.boss?.id; return id && isMini(id) && !(g.state.spec.quest?.kind === 'boss' && g.state.run.bossId === e.actorId) ? id : null;
}
/** Boss, auf den dieser Lauf hinausläuft und der noch lebt: Hauptmann der Jagd, benannter Boss des Auftrags, Boss des Gebiets im Bossauftrag */
export function bossDue(g: GameSession, regional: BossId | null | undefined): BossId | null {
  const { run, spec } = g.state, q = run.quest; if (run.bossDown || q?.complete) return null; if (run.hunt && run.hunt.step !== 'done') return run.hunt.id;
  const foe = spec?.quest?.foe ? Enemies.find(spec.quest.foe)?.boss?.id : undefined; return foe ?? (q?.kind === 'boss' ? regional ?? null : null);
}
/** So weit vorher muss er bereitliegen, m */ const SOON = 45;
/** Ist es gleich so weit? Er steht schon da, oder sein Platz ist nah. */
export function dueSoon(g: GameSession, me: Actor | undefined): boolean {
  if (!me) return false; const { actors, run } = g.state, close = (p: { x: number; z: number } | null | undefined, r = 0) => !!p && Math.hypot(p.x - me.x, p.z - me.z) < SOON + r;
  if (actors?.some((a) => a.boss && a.team === 'foes' && !a.dead && close(a))) return true; if (run.hunt) return run.hunt.step !== 'tracks' ? true : run.hunt.read > 0 && close(run.hunt.goal);
  const arena = g.map?.rooms?.find((r) => r.type === 'boss'); if (arena) return close(arena, arena.r); const q = run.quest; return !!q && q.done >= q.need - 1 && close(run.goal);
}
