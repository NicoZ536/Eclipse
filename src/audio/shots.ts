import type { Actor, Projectile } from '../contracts/sim';
import type { Element } from '../contracts/ids';
import { PRIO, type Desk, type Scene } from './desk';
import { LAUNCH } from './kits';
import { LIGHT_SHOTS } from './light';

/** Schnell genug, um am Ohr vorbeizuzischen, in m/s; Langsameres summt */ const FAST = 9;
/** Vorbei heißt: näher als so viele m */ const CLOSE = 1.6;
const BY = [{ key: 'by', every: 1 / 3 }], MANY = 3, HEARD = 12;
const HUM: Partial<Record<Element, number>> = { ice: 1.08, arcane: 1, shadow: 0.88, fire: 0.94, spirit: 1.14, poison: 0.9 };
/** Geschosse mit eigenem Abschussklang */ const FIRED: Record<string, [name: string, every: number, db?: number, rate?: number]> = { arrow: ['pj_bow', 0.06], ice_bolt: ['pj_bow', 0.06, 2, 0.85], heavy_arrow: ['pj_bow', 0.06], harpoon: ['pj_bow', 0.06, 3, 0.7], oracle_tear: ['do_tear', 0.05], echo_tear: ['do_tear', 0.2, -5, 1.25], /* die erste Salve trägt der Schlag */ forge_spark: ['at_spark', 0.2, -2], heavy_bolt: ['pj_bow', 0.06, 3, 0.75], watch_bolt: ['pj_bow', 0.1, 0, 0.9], chain_hook: ['mb_hook_throw', 0.2, -2, 1.1], leash_bolas: ['do_whip', 0.2, -3, 0.8], gate_plank: ['swing_big', 0.2, -3, 1.1], kettle_mallet: ['swing_big', 0.2, 0, 0.8], syringe: ['sp_throw', 0.15, -3, 1.4], mirror_shard: ['mirror_break', 0.2, -8, 1.4], ...LIGHT_SHOTS.fired };
/** Einschlag gegnerischer Geschosse, wo sie vergehen: Klang, dB, Rate, Mindestabstand */ const LANDED: Record<string, [name: string, db: number, rate: number, every: number]> = { oracle_tear: ['imp_ice', -6, 1, 0.12], ice_bolt: ['imp_ice', -8, 1.1, 0.12], ice_needle: ['imp_ice', -8, 1.25, 0.12], snowball: ['slam', -4, 1, 0.2], harpoon: ['slam', -5, 1.2, 0.2], echo_tear: ['imp_ice', -9, 1.25, 0.12], forge_spark: ['imp_fire', -8, 1.3, 0.12], heart_orb: ['imp_arcane', -10, 1, 0.15], heavy_bolt: ['slam', -6, 1.3, 0.15], chain_hook: ['mb_chain_hit', -5, 1.2, 0.2], leash_bolas: ['co_trap_snap', -4, 1.1, 0.2], gate_plank: ['break_barrel', -5, 1.1, 0.15], kettle_mallet: ['slam', -4, 1.2, 0.2], syringe: ['break_urn', -8, 1.5, 0.15], watch_bolt: ['slam', -8, 1.4, 0.12], mirror_shard: ['imp_ice', -8, 1.2, 0.12], ...LIGHT_SHOTS.landed };
interface Track { gap: number; done: boolean; seen: number; p: Projectile }

/** Geschosse, am Zustand gelesen: Abschuss, Vorbeiflug und das Summen der langsamen. */
export class Shots {
  private tracks = new Map<number, Track>(); private frame = 0; private near: { p: Projectile; gap: number }[] = [];
  reset() { this.tracks.clear(); }
  update(s: Scene, desk: Desk) {
    const me = s.me, frame = ++this.frame, first = frame === 1; this.near.length = 0;
    for (const p of s.g.state.projectiles ?? []) {
      let t = this.tracks.get(p.id); const gap = me ? Math.hypot(p.x - me.x, p.z - me.z) : Infinity;
      if (!t) { this.tracks.set(p.id, (t = { gap, done: false, seen: frame, p })); if (!first) this.launch(p, me, desk); } t.seen = frame;
      if (p.team !== 'foes') continue; if (p.speed < FAST) { if (gap < HEARD) this.near.push({ p, gap }); continue; }
      // Größte Annäherung überschritten: Er flog vorbei. Ein Treffer verschwindet vorher.
      if (!t.done && gap > t.gap + 0.02) { t.done = true; if (t.gap < CLOSE) desk.play({ name: p.element === 'physical' || p.look === 'thorn' ? 'by_sharp' : 'by_magic', bus: 'danger', prio: PRIO.normal, at: { x: p.x, z: p.z }, limits: BY }); } t.gap = Math.min(t.gap, gap);
    }
    for (const [id, t] of this.tracks) if (t.seen !== frame) { this.tracks.delete(id); const l = t.p.team === 'foes' ? LANDED[t.p.look] : undefined; if (l) desk.play({ name: l[0], bus: 'foe', prio: PRIO.back, at: { x: t.p.x, z: t.p.z }, db: l[1], rate: l[2], limits: [{ key: `land:${l[0]}`, every: l[3] }] }); }
    this.near.sort((a, b) => a.gap - b.gap); for (const { p } of this.near.slice(0, MANY)) desk.loop(`shot:${p.id}`, { name: 'pj_loop_magic', bus: 'foe', at: { x: p.x, z: p.z }, range: HEARD, rate: HUM[p.element] ?? 1, fade: 0.2, send: 0.2 });
  }
  private launch(p: Projectile, me: Actor | undefined, desk: Desk) {
    const own = p.ownerId === me?.id, l = LAUNCH[p.look], at = { x: p.x, z: p.z };
    if (p.team === 'heroes') { if (l) desk.play({ name: l[0], bus: own ? 'own' : 'ally', prio: own ? PRIO.normal : PRIO.back, at, rate: l[1], db: own ? 0 : -5, limits: [{ key: l[0], every: 0.05 }] }); return; }
    const f = FIRED[p.look]; if (f) desk.play({ name: f[0], bus: /^(do|at)_/.test(f[0]) ? 'boss' : 'foe', prio: PRIO.normal, at, db: f[2], rate: f[3], limits: [{ key: p.look === 'forge_spark' ? f[0] : p.look, every: f[1] }] });
  }
}
