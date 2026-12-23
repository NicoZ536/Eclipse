import type { Handover } from '../contracts/social';
import { SOCIAL } from '../contracts/social';
import type { World } from '../sim/World';

/**
 * Was der Browser von seiner allein begonnenen Mission abgibt. Schmale Stelle zu Z2 (src/sim/world/handover.ts):
 * `setHandoverKit({ quiet, closed: joinClosed, pack: giveHandover })` tauscht diese einfache Fassung aus; der Ablauf in App.ts bleibt.
 */
export interface HandoverKit {
  /** Ruhe: Jetzt darf jemand dazukommen */ quiet(w: World): boolean;
  /** Niemand kommt mehr dazu: Der Boss ist gefallen oder der Lauf vorbei */ closed(w: World): boolean;
  /** Fortschritt, Beute, eigener Held, Dinge und Tore. Verändert die Welt nicht. */ pack(w: World, playerId: number): Pick<Handover, 'run' | 'loot' | 'hero' | 'world'>;
}
const plain: HandoverKit = {
  closed: (w) => w.state.run.phase !== 'active' || !!w.state.run.bossDown,
  quiet(w) {
    if (plain.closed(w)) return false; const up = w.players.filter((p) => !p.dead), boss = w.actor(w.state.run.bossId); if (!up.length || up.some((p) => p.downed) || (boss && !boss.dead) || w.state.mood.danger > 0.5) return false;
    return !w.state.actors.some((a) => a.team === 'foes' && !a.dead && up.some((p) => Math.hypot(a.x - p.x, a.z - p.z) < SOCIAL.quietRange + a.radius));
  },
  pack(w, id) {
    const s = w.state, r = s.run, a = w.actor(id)!, copy = <T>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;
    return copy({
      run: { time: r.time, discovered: r.discovered, cleared: r.cleared, secrets: r.secrets, bossDown: r.bossDown, boons: (r.boons[id] ?? []).map((b) => ({ id: b.id as string, rank: b.rank })) }, loot: w.lootOf(id),
      hero: { x: a.x, z: a.z, f: a.facing, hp: a.hp, energy: a.energy, ult: a.ult, potions: a.potions }, world: { things: s.interactables.flatMap((i, n) => (i.state !== w.map.interactables[n]?.state ? [{ n, s: i.state }] : [])), gates: s.gates.map((g) => g.closed), mem: {} },
    });
  },
};
let kit = plain; export const setHandoverKit = (k: HandoverKit | null) => { kit = k ?? plain; }; export const handoverKit = (): HandoverKit => kit;
