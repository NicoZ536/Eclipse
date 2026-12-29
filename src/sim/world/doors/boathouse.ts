/**
 * Bootshaus: Der Boden ist Eis. Schwere Schläge des Wärters brechen Löcher hinein. Helden, die hineingeraten, verlieren Leben und stehen
 * am Rand wieder auf; der Wärter selbst steckt vier Sekunden fest.
 */
import { exact } from '../../../core/exact';
import type { Actor, MapRoom, Zone } from '../../../contracts/sim';
import { rolls } from '../../combat/guard';
import type { World } from '../../World';
import { angleTo, dist } from '../../../core/math';
import { expose } from '../../ai/bosses/core';
import { area } from '../../ai/kit';
import { isFree } from '../../movement';
import { isInside, moveTo, spotInside } from '../rescue';
import { rule } from './rules';

/** Radius, Vorlauf und Dauer eines Lochs */ export const HOLE = 1.6, CRACK = 1.3, OPEN = 12;
/** So lange steckt der Wärter fest; danach trägt ihn das Eis eine Weile */ export const SUNK = 4; const FIRM = 7;
/** Höchstens so viele Löcher zugleich */ const MOST = 7;
/** Anteil am Leben, den ein Sturz kostet */ const LOSS = 0.15;

export const holes = (w: World): Zone[] => w.state.zones.filter((z) => z.look === 'ice_hole' && z.t < z.arm + z.life);
/** Reißt ein Loch auf, erst als Riss angekündigt. Nie unter Gefallenen, nie auf einem anderen Loch. */
export function crack(w: World, a: Actor, x: number, z: number): boolean {
  const l = holes(w); if (l.length >= MOST || l.some((h) => dist(h.x, h.z, x, z) < HOLE * 2 + 0.3) || w.heroes.some((h) => h.downed && !h.dead && dist(h.x, h.z, x, z) < 3) || !isFree(w, x, z, 1.2)) return false;
  area(w, a, { x, z, shape: { k: 'circle', r: HOLE }, look: 'ice_hole', element: 'ice', arm: CRACK, life: OPEN, tags: ['danger', 'hole'], mem: { onArm: (w2: World, q: Zone) => w2.emit({ type: 'fx', fx: 'hole_open', x: q.x, z: q.z, r: HOLE, element: 'ice' }) } }); return true;
}
/** Nächste freie Stelle am Rand, immer im Raum und nie im nächsten Loch */
export function rimOf(w: World, room: MapRoom, h: Zone, a: Actor): { x: number; z: number } {
  const from = dist(h.x, h.z, a.x, a.z) > 0.05 ? angleTo(h.x, h.z, a.x, a.z) : a.facing + Math.PI, others = holes(w).filter((o) => o !== h);
  for (const d of [HOLE + a.radius + 0.35, HOLE + a.radius + 1.2]) for (let k = 0; k < 24; k++) {
    const an = from + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), x = h.x + exact.sin(an) * d, z = h.z + exact.cos(an) * d;
    if (dist(x, z, room.x, room.z) < room.r - a.radius && isFree(w, x, z, a.radius) && isInside(w, room.id, { x, z }) && !others.some((o) => dist(o.x, o.z, x, z) < HOLE + a.radius)) return { x, z };
  }
  return spotInside(w, room.id, room, a.radius);
}
const over = (w: World, a: Actor) => (rolls(w, a) && a.action!.phase === 'active') || a.y > 0.3;
function plunge(w: World, room: MapRoom, h: Zone, a: Actor, src: Actor) {
  w.emit({ type: 'fx', fx: 'ice_plunge', x: h.x, z: h.z, r: HOLE, element: 'ice' }); moveTo(w, a, rimOf(w, room, h, a), 'ice_climb'); a.action = null;
  w.damage(src, a, { amount: a.stats.maxHp * LOSS, flat: true, element: 'ice', unblockable: true, canCrit: false, x: h.x, z: h.z }); w.status(a, 'wet', 5); w.status(a, 'chill', 3); w.status(a, 'invulnerable', 1);
}
function sink(w: World, a: Actor, h: Zone, m: Record<string, any>) {
  m.firm = w.state.time + SUNK + FIRM; a.vx = a.vz = a.kx = a.kz = 0; a.x = h.x; a.z = h.z; w.emit({ type: 'fx', fx: 'warden_sinks', x: h.x, z: h.z, r: HOLE, element: 'ice' }); w.emit({ type: 'shake', x: h.x, z: h.z, power: 0.9 });
  w.spawnZone({ look: 'warden_sunk', element: 'ice', team: 'foes', ownerId: a.id, x: h.x, z: h.z, shape: { k: 'circle', r: HOLE }, arm: 0, life: SUNK, followId: a.id, tags: ['mark'] });
  w.damage(null, a, { amount: a.stats.maxHp * 0.04, flat: true, element: 'physical', dot: true }); if (a.dead) return;
  expose(w, a, SUNK); w.status(a, 'vulnerable', SUNK); // Das Loch friert unter ihm wieder zu, er steigt an derselben Stelle heraus.
  h.tags = ['mark', 'hole', 'taken']; h.life = h.t - h.arm + SUNK; if (!m.told) { m.told = true; for (const p of w.players) w.toast(p.id, 'Er steckt im Eis fest. Schlagt zu!', 'good'); }
}

rule('boathouse', {
  tick({ w, room, warden: a, m }) {
    if (!a) return;
    for (const h of holes(w)) {
      if (h.t < h.arm || h.tags.includes('taken')) continue;
      for (const p of w.heroes) if (w.isAlive(p) && !w.has(p, 'invulnerable') && !over(w, p) && dist(p.x, p.z, h.x, h.z) < HOLE - 0.3) plunge(w, room, h, p, a);
      if (w.state.time > (m.firm ?? 0) && !w.has(a, 'invulnerable') && dist(a.x, a.z, h.x, h.z) < HOLE - 0.1) sink(w, a, h, m);
    }
  },
  calm({ w }) { w.state.zones = w.state.zones.filter((z) => z.look !== 'ice_hole' && z.look !== 'warden_sunk'); },
});
