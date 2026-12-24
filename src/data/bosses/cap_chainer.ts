/** Bodo, der Kettenknecht: kettet zwei Helden aneinander und walzt durch sie hindurch. Eine gespannte Kette bringt ihn zu Fall. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, clamp01, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { drop, open } from '../../sim/ai/bosses/strikes';
import { area, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { clearOrder, giveOrder } from '../../sim/ai/orders';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, halt } from '../enemies/abilities';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, drain, heavy } from './kit';

/** Länge der Kette: ab `taut` ist sie gespannt genug für Bodo, ab `max` tut sie weh. Im Versteck ist die Spanne enger. */
export const CHAIN = { life: [11, 13], taut: [5.4, 5.4], max: [7.8, 6.9], strain: [0.03, 0.045] } as const;
/** Ein Pflock allein zählt früher: Er weicht nicht mit aus. */ const PEG_TAUT = 3.8;
/** Sturz über die Kette: Anteil am Leben, Dauer am Boden */ const FALL = 0.12, DOWN = 3.6;
const at = (a: Actor) => ((a.boss?.phase ?? 1) > 1 ? 1 : 0);
export const links = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.look === 'shackle_chain' && z.ownerId === a.id && !z.mem.done);
/** Liegt die Kette über ihm? Abstand seiner Mitte zur Strecke, nur zwischen den Enden */
function crosses(a: Actor, x: number, z: number, dir: number, l: number) { const dx = a.x - x, dz = a.z - z, f = dx * Math.sin(dir) + dz * Math.cos(dir), side = Math.abs(dx * Math.cos(dir) - dz * Math.sin(dir)); return f > l * 0.12 && f < l * 0.88 && side < a.radius * 0.85; }

/** Die Kette folgt beiden Enden. `progress` = Spannung, 1 heißt: Es tut weh. */
function pull(w: World, z: Zone, dt: number) {
  const a = w.actor(z.ownerId), h = w.actor(z.mem.from), o = z.mem.to ? w.actor(z.mem.to) : null, peg = z.mem.peg as { x: number; z: number; id: number } | undefined, end = o ?? peg;
  if (!a || a.dead || !w.isAlive(h) || !end || (o && !w.isAlive(o)) || h.mem.absent || o?.mem.absent) { z.mem.done = true; return; }
  const k = at(a), l = dist(h.x, h.z, end.x, end.z), dir = angleTo(h.x, h.z, end.x, end.z), max = CHAIN.max[k]!, sh = z.shape as { k: 'rect'; l: number; w: number };
  z.x = h.x; z.z = h.z; z.rot = dir; if (Math.abs(sh.l - l) > 0.05) z.shape = { k: 'rect', l: Math.round(l * 20) / 20, w: 0.3 }; const p = Math.round(clamp01(l / max) * 20) / 20; if (p !== z.progress) z.progress = p;
  if (o?.kind === 'companion') guide(w, a, h);
  // Zu weit auseinander: Sie zieht zusammen und schneidet ein.
  if (l > max) { z.mem.pain = (z.mem.pain ?? 0.3) - dt; if (z.mem.pain <= 0) { z.mem.pain = 0.5; w.emit({ type: 'fx', fx: 'chain_strain', x: (h.x + end.x) / 2, z: (h.z + end.z) / 2, r: l / 2, element: 'physical', dir }); for (const q of o ? [h, o] : [h]) { drain(w, a, q, CHAIN.strain[k]!, 0.15, 'physical'); w.push(q, q === h ? dir : dir + Math.PI, 0.9); } } } else z.mem.pain = 0.3;
  const over = l >= (o ? CHAIN.taut[k]! : PEG_TAUT) && crosses(a, h.x, h.z, dir, l) && a.action?.id !== 'stagger' && !w.has(a, 'invulnerable');
  z.mem.over = over ? (z.mem.over ?? 0) + dt : 0; if (!over || z.mem.over < (a.action?.id === 'kn_charge' ? 0.02 : 0.8)) return;
  w.emit({ type: 'fx', fx: 'chain_trip', x: a.x, z: a.z, r: 2.4, element: 'physical', dir }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1 }); w.damage(null, a, { amount: a.stats.maxHp * FALL, flat: true, element: 'physical', heavy: true, secondary: true });
  a.vx = a.vz = 0; if (!a.dead) open(w, a, DOWN, 2.1); z.mem.done = z.mem.trip = true;
}
/** Der Begleiter am anderen Ende stellt sich hinter Bodo: Einen Schritt zurück, und die Kette spannt sich über ihn. */
function guide(w: World, a: Actor, h: Actor) {
  const d = angleTo(h.x, h.z, a.x, a.z), n = navOf(w); let r = a.radius + 1.6; while (r > 0.5 && !n.fits(a.x + Math.sin(d) * r, a.z + Math.cos(d) * r, 0.5)) r -= 0.4;
  giveOrder(w, { kind: 'hold', points: [{ x: a.x + Math.sin(d) * r, z: a.z + Math.cos(d) * r, r: 1.1 }], r: 1.1, by: a.id, dur: 0.3 });
}
const loosen = (w: World, z: Zone) => { drop(w, z.mem.peg?.id); if (w.actor(z.mem.to)?.kind === 'companion') clearOrder(w); if (!z.mem.trip) w.emit({ type: 'fx', fx: 'shackle_break', x: z.x + (Math.sin(z.rot) * (z.shape as { l: number }).l) / 2, z: z.z + (Math.cos(z.rot) * (z.shape as { l: number }).l) / 2, r: 1, element: 'physical', dir: z.rot }); };
/** Kettet `h` an `o` oder, wenn niemand da ist, an einen Pflock im Boden. */
export function chain(w: World, a: Actor, h: Actor, o: Actor | null) {
  let peg: { x: number; z: number; id: number } | undefined;
  if (!o) { const n = navOf(w), c = arenaOf(w, a), to = angleTo(h.x, h.z, c.x, c.z); let x = h.x, z = h.z; for (const s of [0, 0.8, -0.8, 1.6, -1.6, 3.1]) { const px = h.x + Math.sin(to + s) * 3, pz = h.z + Math.cos(to + s) * 3; if (n.fits(px, pz, 0.5)) { x = px; z = pz; break; } } peg = { x, z, id: area(w, a, { x, z, shape: { k: 'circle', r: 0.4 }, look: 'chain_peg', element: 'physical', arm: 0, life: CHAIN.life[at(a)]! + 0.1, tags: ['mark'] }).id }; }
  const end = o ?? peg!; for (const q of [h, end]) w.emit({ type: 'fx', fx: 'shackle_throw', x: a.x, z: a.z, r: 0.6, element: 'physical', x2: q.x, z2: q.z });
  return area(w, a, { x: h.x, z: h.z, rot: angleTo(h.x, h.z, end.x, end.z), shape: { k: 'rect', l: Math.max(0.5, dist(h.x, h.z, end.x, end.z)), w: 0.3 }, look: 'shackle_chain', element: 'physical', arm: 0, life: CHAIN.life[at(a)]!, tags: ['mark', 'chain'], mem: { from: h.id, to: o?.id ?? 0, peg, onTick: pull, onEnd: loosen } });
}
/** Wen er greift: Spieler reihum; der Begleiter nur, wenn sonst niemand da ist. Ab vier Spielern im Versteck zwei Paare. */
export function pairs(w: World, a: Actor): [Actor, Actor | null][] {
  const all = visibleHeroes(w, a).filter((h) => !h.mem.absent), ps = all.filter((h) => h.kind === 'player'), pool = ps.length > 1 ? ps : all; if (!pool.length) return []; const l = inTurn(a, 'chain', pool, at(a) && pool.length > 3 ? 4 : 2).sort((p, q) => +(q.kind === 'player') - +(p.kind === 'player') || p.id - q.id), out: [Actor, Actor | null][] = [];
  for (let i = 0; i < l.length; i += 2) out.push([l[i]!, l[i + 1] ?? null]); return out;
}
const charge = chargeTick({ dmg: 1.25, width: 1.5, knockback: 3, stunOnWall: 2 });
/** Zwei Ketten nebeneinander: In der Gasse dazwischen steht man sicher. */
const lanes = (w: World, a: Actor, aim: number) => { for (const s of [1, -1]) area(w, a, { x: a.x + Math.cos(aim) * s * 1.95, z: a.z - Math.sin(aim) * s * 1.95, rot: aim, shape: { k: 'rect', l: 8.5, w: 1.9 }, look: 'chain_lash', element: 'physical', arm: 0.8, dmg: 1.2, heavy: true, knockback: 1.2 }); };

reg(Abilities,
  heavy('kn_swing', 'Ketten schwingen', 4.6, 0.95, 2.6, { anim: 'sweep', turn: 1.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.2, arc: 2.6 }, damage: 1.15, heavy: true, knockback: 2.2 }] }),
  heavy('kn_lash', 'Beide Ketten', 8, 0.8, 6, { anim: 'slam', turn: 1.8, active: 0.8, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => lanes(w, a, aim) }),
  heavy('kn_shackle', 'Zusammenketten', 14, 1, 12, { anim: 'throw', turn: 2, recover: 0.7, telegraph: null, tags: ['mechanic'], onActive: ({ w, a }) => { for (const [h, o] of pairs(w, a)) chain(w, a, h, o); } }),
  heavy('kn_haul', 'Einholen', 9, 0.95, 7, { anim: 'thrust', turn: 1.9, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 10, w: 1.8 }, damage: 0.8, heavy: true, knockback: -3.6, fx: 'bodo_haul' }] }),
  // Sein Sturm ist die beste Gelegenheit: Er sieht die Kette nicht.
  heavy('kn_charge', 'Losrennen', 10, 1.05, 8, { anim: 'dash', turn: 1.7, active: 0.95, lunge: 10, recover: 1, unblockable: true, telegraph: { k: 'rect', l: 11.6, w: 3 }, tags: ['charge', 'heavy'], onTick: charge, onEnd: halt }),
  heavy('kn_stomp', 'Aufstampfen', 4, 1.05, 8, { aim: 'self', anim: 'slam', turn: 0, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3.2 }, damage: 1.3, heavy: true, knockback: 1.8, fx: 'chain_stomp' }], onActive: ({ w, a }) => { if (at(a)) ringWave(w, a, { look: 'rust_ring', element: 'physical', arm: 0.85, radii: [4.6], width: 1.8, delay: 0, dmg: 0.8 }); } }),
);
reg(Enemies, bossDef('cap_chainer', CAPTAINS.cap_chainer.name, 'Der Stärkste an der Kette', CAPTAINS.cap_chainer.about, 'Er hat die Ketten abgelegt und den ganzen Tag geschlafen. Niemand hat ihn geweckt.', {
  hp: 9200, power: 31, armor: 26, speed: 2.7, radius: 1.2, scale: 2, poise: 720, xp: 230, abilities: ['kn_swing', 'kn_lash', 'kn_shackle', 'kn_haul', 'kn_charge', 'kn_stomp'],
}));
Enemies.get('cap_chainer').boss!.phases = [0.5];
