/** Alma, die Sprengmeisterin: legt Fässer mit Lunte und hält Abstand. Jeder Hieb stößt ein Fass weg, am besten zu ihr. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleDiff, angleTo, clamp, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { blowOn, drop, escape, open } from '../../sim/ai/bosses/strikes';
import { area } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { dash } from '../../sim/combat/kit';
import { resolveCircle } from '../../sim/movement';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

/** Fass: Halbmesser, Reichweite der Explosion */ const BARREL = 0.6; export const BLAST = 3;
/** Stoß in m/s, Bremse in m/s² */ const KICK = 11, DRAG = 7;
/** Schaden an Alma je eigenem Fass, Anteil am Leben: In der Gruppe liegen mehr Fässer, jedes wiegt weniger. So lange taumelt sie */ const BACKFIRE = [0.09, 0.07, 0.045, 0.04], DAZED = 2.8;
const wild = (a: Actor) => (a.boss?.phase ?? 1) > 1;
/** Zeit bis zur Explosion nach der Landung */ export const fuseOf = (a: Actor) => (wild(a) ? 3.4 : 4.4);
export const barrels = (w: World, a: Actor): Zone[] => w.state.zones.filter((z) => z.look === 'powder_barrel' && z.ownerId === a.id && !z.mem.done);

/** Sie steht in ihrer eigenen Explosion. */
function backfire(w: World, a: Actor) {
  if (a.dead || w.has(a, 'invulnerable')) return; w.emit({ type: 'fx', fx: 'powder_backfire', x: a.x, z: a.z, r: 1.8, element: 'fire' }); w.damage(null, a, { amount: a.stats.maxHp * BACKFIRE[Math.min(3, w.players.length - 1)]!, flat: true, element: 'physical', heavy: true, secondary: true }); if (a.dead) return;
  open(w, a, DAZED, 1.6);
}
/** Rollendes Fass: Stoß, Auslaufen, Wand. Der Warnkreis wandert mit. */
function roll(w: World, z: Zone, dt: number) {
  const a = w.actor(z.ownerId), ring = w.state.zones.find((q) => q.id === z.mem.ring); if (!a || a.dead || !ring) { drop(w, z.mem.ring); z.mem.done = true; return; }
  const b = blowOn(w, z, BARREL);
  if (b) { const to = angleTo(z.x, z.z, a.x, a.z); z.mem.dir = Math.abs(angleDiff(b.dir, to)) < 0.45 ? to : b.dir; z.mem.v = KICK; z.mem.sent = true; w.emit({ type: 'fx', fx: 'barrel_knock', x: z.x, z: z.z, r: 0.8, element: 'physical', dir: z.mem.dir }); }
  if (z.mem.v > 0) {
    const x = z.x + Math.sin(z.mem.dir) * z.mem.v * dt, y = z.z + Math.cos(z.mem.dir) * z.mem.v * dt, p = resolveCircle(w.map, w.state.gates, x, y, BARREL); z.x = ring.x = p.x; z.z = ring.z = p.z; z.rot = z.mem.dir; z.mem.v = p.hit ? 0 : Math.max(0, z.mem.v - DRAG * dt);
    // Trifft es sie, geht es sofort hoch: Nur sie bekommt etwas ab.
    if (z.mem.sent && dist(z.x, z.z, a.x, a.z) < BARREL + a.radius + 0.25 && !w.has(a, 'invulnerable')) { drop(w, ring.id); z.mem.done = true; w.emit({ type: 'fx', fx: 'powder_blast', x: z.x, z: z.z, r: BLAST * 0.7, element: 'fire' }); w.emit({ type: 'shake', x: z.x, z: z.z, power: 0.7 }); backfire(w, a); }
  }
}
/** Stellt ein Fass hin. `v` > 0: Es rollt sofort los. */
export function setBarrel(w: World, a: Actor, x: number, z: number, o: { wait?: number; dir?: number; v?: number } = {}) {
  const arm = o.v ? 0 : 0.6 + (o.wait ?? 0), fuse = fuseOf(a) + (o.wait ?? 0) * 0.6; if (!o.v) w.emit({ type: 'fx', fx: 'barrel_toss', x: a.x, z: a.z, r: BARREL, element: 'physical', x2: x, z2: z });
  const ring = area(w, a, { x, z, shape: { k: 'circle', r: BLAST }, look: 'barrel_ring', element: 'fire', arm: arm + fuse, dmg: 1.35, heavy: true, knockback: 2.6, status: [{ id: 'burn', dur: 2 }], tags: ['barrel'], mem: { onArm: (w2: World, q: Zone) => { w2.emit({ type: 'fx', fx: 'powder_blast', x: q.x, z: q.z, r: BLAST, element: 'fire' }); w2.emit({ type: 'shake', x: q.x, z: q.z, power: 0.7 }); const o2 = w2.actor(q.ownerId); if (o2 && dist(q.x, q.z, o2.x, o2.z) < BLAST) backfire(w2, o2); } } });
  return area(w, a, { x, z, rot: o.dir ?? 0, shape: { k: 'circle', r: BARREL }, look: 'powder_barrel', element: 'fire', arm, life: fuse, tags: ['mark', 'barrel'], mem: { ring: ring.id, onTick: roll, v: o.v ?? 0, dir: o.dir ?? 0 } });
}
/** Platz für ein Fass schräg neben oder hinter dem Helden: Wer es zu ihr stoßen will, muss erst herumgehen. */
function spotFor(w: World, a: Actor, h: Actor, side: number) { const n = navOf(w), to = angleTo(h.x, h.z, a.x, a.z) + side; for (const r of [2.2, 1.6, 1]) { const x = h.x + Math.sin(to) * r, z = h.z + Math.cos(to) * r; if (n.fits(x, z, BARREL)) return { x, z }; } return { x: h.x, z: h.z }; }

reg(Abilities,
  heavy('ap_poke', 'Zündstab stoßen', 3.6, 0.8, 2.2, { element: 'fire', anim: 'thrust', turn: 2.6, recover: 0.5, hits: [{ at: 0.04, shape: { k: 'rect', l: 4.4, w: 1.5 }, damage: 0.95, heavy: true, knockback: 1.4, status: [{ id: 'burn', dur: 2 }] }] }),
  // Je Held höchstens ein Fass, in der Gruppe reihum; im Versteck eins mehr.
  heavy('ap_barrel', 'Fass hinstellen', 14, 0.8, 6.5, { element: 'fire', anim: 'throw', turn: 2.6, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a).filter((h) => h.kind === 'player' || w.players.length < 2), hs = inTurn(a, 'barrel', all, isGroup(w) ? 3 : 2), n = Math.max(1, Math.min(hs.length, 2) + (isGroup(w) ? 1 : 0)) + (wild(a) ? 1 : 0);
    for (let i = 0; i < n && hs.length; i++) { const p = spotFor(w, a, hs[i % hs.length]!, (i < hs.length ? w.rng.range(1.5, 2.4) : w.rng.range(2.4, 3.1)) * w.rng.pick([1, -1])); if (!barrels(w, a).some((z) => dist(z.x, z.z, p.x, p.z) < 1.3)) setBarrel(w, a, p.x, p.z, { wait: i * 0.35 }); }
  } }),
  // Knallfrösche hüpfen im Zickzack auf den Helden zu.
  heavy('ap_crackers', 'Knallfrösche', 11, 0.8, 7, { element: 'fire', anim: 'throw', turn: 2.4, recover: 0.6, telegraph: null, onActive: ({ w, a, aim }) => {
    const n = navOf(w); for (let i = 0; i < 6; i++) { const d = 2 + i * 1.7, s = (i % 2 ? 1 : -1) * 0.9, x = a.x + Math.sin(aim) * d + Math.cos(aim) * s, z = a.z + Math.cos(aim) * d - Math.sin(aim) * s; if (n.clearance(x, z) < 0) break; area(w, a, { x, z, shape: { k: 'circle', r: 1.3 }, look: 'cracker', element: 'fire', arm: 0.8 + i * 0.16, dmg: 0.6, heavy: true, knockback: 0.6 }); }
  } }),
  // Eine Lunte brennt über den Boden, an ihrem Ende geht die Ladung hoch.
  heavy('ap_fuse', 'Lange Lunte', 12, 0.9, 9, { element: 'fire', anim: 'castGround', turn: 2, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    for (const h of inTurn(a, 'fuse', visibleHeroes(w, a), isGroup(w) ? 3 : 1 + +wild(a))) { const x = h.x + h.vx * 0.4, z = h.z + h.vz * 0.4, l = dist(a.x, a.z, x, z), arm = clamp(l / 9, 0.85, 1.4); area(w, a, { x: a.x, z: a.z, rot: angleTo(a.x, a.z, x, z), shape: { k: 'rect', l, w: 0.4 }, look: 'fuse_line', element: 'fire', arm, tags: ['mark'] }); area(w, a, { x, z, shape: { k: 'circle', r: 2.4 }, look: 'fuse_charge', element: 'fire', arm, dmg: 1.15, heavy: true, knockback: 1.8 }); }
  } }),
  // Sprengt sich weg, wenn es eng wird.
  heavy('ap_hop', 'Kleine Ladung', 3, 0.8, 8, { element: 'fire', aim: 'self', anim: 'leap', turn: 0, active: 0.5, recover: 0.5, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.8 }, damage: 0.9, heavy: true, knockback: 2.6, fx: 'powder_hop' }], onActive: ({ w, a, def, target }) => { const e = escape(w, a, target ?? arenaOf(w, a), 6); if (e.d > 0.5) dash(a, e.dir, e.d, def.active, 1.6); } }),
  // Nur im Versteck: rollt ein Fass zu dir. Wer dagegenschlägt, schickt es zurück.
  heavy('ap_roll', 'Fass anrollen', 13, 0.85, 7, { element: 'fire', anim: 'heavy', turn: 2.4, recover: 0.9, telegraph: null, onActive: ({ w, a, aim }) => {
    for (const o of isGroup(w) ? [0.3, -0.3] : [0]) { const x = a.x + Math.sin(aim + o) * (a.radius + 0.9), z = a.z + Math.cos(aim + o) * (a.radius + 0.9); if (navOf(w).fits(x, z, BARREL)) setBarrel(w, a, x, z, { dir: aim + o, v: 9.5 }); }
  } }),
);
reg(Enemies, bossDef('cap_powder', CAPTAINS.cap_powder.name, 'Karhaz’ Sprengmeisterin', CAPTAINS.cap_powder.about, 'Sie hat die Lunten durchgeschnitten und hilft jetzt, das Tal wieder freizuräumen.', {
  hp: 9000, power: 31, armor: 18, speed: 3.3, radius: 0.8, scale: 1.45, poise: 640, xp: 230, resist: { fire: 0.4 }, abilities: ['ap_poke', 'ap_barrel', 'ap_crackers', 'ap_fuse', 'ap_hop', 'ap_roll'],
}));
Enemies.get('cap_powder').boss!.phases = [0.5];
