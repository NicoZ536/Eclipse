/** Ottmar, der Quartiermeister: drei Pelze übereinander. Jeder hält eine Art Angriff ganz ab; die anderen schälen ihn herunter, bis Ottmar friert. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { clamp01, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { drop } from '../../sim/ai/bosses/strikes';
import { area, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { setAction } from '../../sim/combat/actions';
import { dash } from '../../sim/combat/kit';
import { inTurn, isGroup } from '../../sim/party';
import type { EffectDef } from '../../contracts/defs';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, halt } from '../enemies/abilities';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

export type Fur = 'light' | 'heavy' | 'ability';
/** Was ein Pelz aushält (Anteil am Leben), was die anderen Angriffe durch ihn noch ausrichten, wie lange er danach friert */ const THICK = [0.03, 0.034], THROUGH = 0.5, FREEZE = [9, 7], SHIVER = 3.4;
const at = (a: Actor) => ((a.boss?.phase ?? 1) > 1 ? 1 : 0);
/** Welcher Art ist dieser Treffer? null = Nachwirkung, sie zählt zu keiner. Begleiter: Grundangriff leicht, Wuchtiges schwer, sonst Fähigkeit. */
export function kindOf(ability: string | undefined): Fur | null {
  const d = ability ? Abilities.find(ability) : undefined; if (!d) return null; if (d.slot === 'light' || d.slot === 'heavy') return d.slot; if (d.slot === 'active' || d.slot === 'ultimate' || d.slot === 'special') return 'ability';
  return d.tags.includes('heavy') ? 'heavy' : d.cooldown < 2 ? 'light' : 'ability';
}
/** Oberster Pelz. Liegt als Wirkung auf ihm, weil der Schaden dort verrechnet wird, wo er entsteht. */
const fur: EffectDef = { id: 'quarter_fur', incoming: ({ w, a, source, ability }) => {
  const top = a.mem.furs?.[0] as Fur | undefined; if (!top) return 1; if (kindOf(ability) !== top) return THROUGH;
  if (w.state.time > (a.mem.puffAt ?? 0)) { a.mem.puffAt = w.state.time + 0.35; w.emit({ type: 'fx', fx: 'fur_puff', x: a.x, z: a.z, r: a.radius + 0.4, element: 'physical' }); }
  // Im Versteck steckt Eis im Fell: Wer stur weiterschlägt, holt sich kalte Finger.
  if (at(a) && source && dist(source.x, source.z, a.x, a.z) < 4.5) w.status(source, 'chill', 2.5, { src: a }); return 0;
} };
/** Zieht alle drei an. Im Lager immer in derselben Reihenfolge, im Versteck gemischt. */
export function dress(w: World, a: Actor) { const m = a.mem, all: Fur[] = ['light', 'heavy', 'ability']; m.furs = at(a) ? w.rng.shuffle(all) : all; m.furHp = 1; m.bareUntil = 0; m.hpSeen = a.hp; w.emit({ type: 'fx', fx: 'fur_on', x: a.x, z: a.z, r: a.radius + 0.6, element: 'physical' }); show(w, a); }
/** Sichtbar als Zone an ihm: `fur_light`, `fur_heavy`, `fur_ability`; `progress` = wie viel davon noch hält. Ohne Pelz: `fur_bare`. */
function show(w: World, a: Actor) {
  const m = a.mem, look = m.furs?.length ? `fur_${m.furs[0]}` : 'fur_bare', z = w.state.zones.find((q) => q.id === m.furZone), p = Math.max(0.05, Math.round((m.furs?.length ? m.furHp : clamp01((m.bareUntil - w.state.time) / FREEZE[at(a)]!)) * 20) / 20);
  if (z && z.look === look) { if (z.progress !== p) z.progress = p; return; } if (z) drop(w, z.id);
  const n = area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: a.radius + 0.5 }, look, element: look === 'fur_bare' ? 'ice' : 'physical', arm: 0, life: 1e5, follow: a.id, tags: ['mark', 'fur', `layers:${m.furs?.length ?? 0}`] }); n.progress = p; m.furZone = n.id;
}
/** Verschleiß: Was die passenden Angriffe ihm nehmen, nimmt auch der Pelz. */
export function wear(w: World, a: Actor) {
  const m = a.mem, now = w.state.time; if (!m.furReady) { m.furReady = true; (m.fx ??= []).push({ def: fur, value: 1 }); dress(w, a); }
  if (m.furs?.length) {
    m.furHp -= Math.max(0, (m.hpSeen ?? a.hp) - a.hp) / a.stats.maxHp / THICK[at(a)]!; m.hpSeen = a.hp;
    if (m.furHp <= 0) {
      m.furs.shift(); m.furHp = 1; w.emit({ type: 'fx', fx: 'fur_off', x: a.x, z: a.z, r: a.radius + 1, element: 'physical', dir: a.facing + Math.PI });
      if (!m.furs.length) { m.bareUntil = now + FREEZE[at(a)]!; m.queue = []; setAction(a, 'stagger', 0, 0, SHIVER, 'stagger'); m.exposed = now + SHIVER; w.status(a, 'vulnerable', FREEZE[at(a)]!); w.emit({ type: 'stagger', actorId: a.id }); w.emit({ type: 'fx', fx: 'quarter_shiver', x: a.x, z: a.z, r: 1.8, element: 'ice' }); }
    }
  } else m.taken = 1.7; // Zuletzt friert er selbst.
  show(w, a);
}
const charge = chargeTick({ dmg: 1.15, width: 1.5, knockback: 2.8, stunOnWall: 2 });

reg(Abilities,
  heavy('ot_keys', 'Schlüsselbund schwingen', 4, 0.85, 2.4, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 4.8, arc: 2.5 }, damage: 1.05, heavy: true, knockback: 1.6 }] }),
  heavy('ot_ladle', 'Schöpfkelle', 4.4, 1, 5, { anim: 'heavy', turn: 1.8, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.2, offset: 2.4 }, damage: 1.45, heavy: true, knockback: 1, fx: 'ladle_slam' }] }),
  heavy('ot_belly', 'Bauchplatscher', 8, 0.95, 8, { anim: 'leap', turn: 2.2, active: 0.75, recover: 1.2, telegraph: null, unblockable: true, onActive: ({ w, a, def, aim, aimX, aimZ }) => {
    const n = navOf(w), want = Math.min(7, Math.max(0, dist(a.x, a.z, aimX, aimZ) - 0.4)); let d = 0; while (d < want && n.fits(a.x + Math.sin(aim) * (d + 0.4), a.z + Math.cos(aim) * (d + 0.4), a.radius)) d += 0.4; if (d > 0.3) dash(a, aim, d, def.active, 1.8);
    area(w, a, { x: a.x + Math.sin(aim) * d, z: a.z + Math.cos(aim) * d, shape: { k: 'circle', r: 3 }, look: 'belly_landing', element: 'physical', arm: 0.8, dmg: 1.4, heavy: true, knockback: 2.2, mem: { onArm: (w2: World, z: { x: number; z: number; ownerId: number }) => { const o = w2.actor(z.ownerId); w2.emit({ type: 'fx', fx: 'belly_flop', x: z.x, z: z.z, r: 3, element: 'ice' }); w2.emit({ type: 'shake', x: z.x, z: z.z, power: 0.9 }); if (o && !o.dead && at(o)) ringWave(w2, o, { look: 'snow_ring', element: 'ice', x: z.x, z: z.z, arm: 0.85, radii: [4.4], width: 1.8, delay: 0, dmg: 0.7, status: [{ id: 'chill', dur: 2 }] }); } } });
  } }),
  // Kisten, Würste, Käseräder: Alles, was angeblich nicht da ist, fliegt jetzt.
  heavy('ot_stores', 'Vorräte werfen', 14, 0.85, 7, { anim: 'throw', turn: 2.4, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = inTurn(a, 'stores', all, isGroup(w) ? 3 : 2), c = arenaOf(w, a); const put = (x: number, z: number, wait: number) => { w.emit({ type: 'fx', fx: 'stores_toss', x: a.x, z: a.z, r: 0.9, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'stores_drop', element: 'physical', arm: 0.95 + wait, dmg: 0.95, heavy: true, knockback: 1 }); };
    hs.forEach((h, i) => put(h.x + h.vx * 0.3, h.z + h.vz * 0.3, i * 0.15)); for (let i = 0; i < 2 + at(a) * 2; i++) { const an = w.rng.range(-Math.PI, Math.PI), r = w.rng.range(2, Math.max(3, c.r - 3)); put(c.x + Math.sin(an) * r, c.z + Math.cos(an) * r, 0.2 + i * 0.15); }
  } }),
  heavy('ot_tumble', 'Rollender Pelz', 9, 1, 9, { anim: 'dash', turn: 1.8, active: 0.9, lunge: 9, recover: 1, unblockable: true, telegraph: { k: 'rect', l: 10.6, w: 3 }, tags: ['charge', 'heavy'], onTick: charge, onEnd: halt }),
  // Friert er lange genug, zieht er drei neue Pelze an. Ein Taumel bricht das ab.
  heavy('ot_dress', 'Neue Pelze anziehen', 99, 1.8, 3, { aim: 'self', anim: 'interact', turn: 0, active: 0.1, recover: 0.4, armored: false, telegraph: null, tags: ['mechanic'], onActive: ({ w, a }) => dress(w, a) }),
);
reg(Enemies, bossDef('cap_quarter', CAPTAINS.cap_quarter.name, 'Verwalter der leeren Kammern', CAPTAINS.cap_quarter.about, 'Er hat alle Schlüssel abgegeben und friert jetzt genauso wie die anderen.', {
  hp: 6000, power: 31, armor: 24, speed: 2.7, radius: 1.1, scale: 1.8, poise: 700, xp: 230, resist: { ice: 0.2 }, abilities: ['ot_keys', 'ot_ladle', 'ot_belly', 'ot_stores', 'ot_tumble', 'ot_dress'],
}));
Enemies.get('cap_quarter').boss!.phases = [0.5];
