/**
 * Badehaus: Eiskaltes Wasser steigt, bleibt und fällt. Bei Flut schützen nur die Podeste, solange sie nicht vereist sind.
 * Fällt das Wasser, ist der Boden glatt: Läuft die Wärterin dann ein Stück, rutscht sie aus. Wer Abstand hält, bringt sie zu Fall.
 */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { drain } from '../../../data/bosses/kit';
import { spotsOf } from '../../../data/doors/layout';
import { expose } from '../../ai/bosses/core';
import { clearOrder, giveOrder } from '../../ai/orders';
import { rule } from './rules';

/** Radius der Podeste; die Darstellung zeichnet denselben Kreis */ export const PLINTH = 2;
/** Vorlauf, Dauer der Flut, Dauer der Glätte in Sekunden */ export const RISE = 3, FLOOD = 7, SLICK = 7;
/** So weit kommt sie auf dem Eis, bevor sie stürzt */ const SLIP = 2.8;
/** So lange liegt sie */ const DOWN = 4.2;
/** Verlust je halbe Sekunde im Wasser: wächst, solange man drinsteht */ const LOSS = [0.012, 0.004, 0.034] as const;
const LOOKS = new Set(['ice_flood', 'bath_ice', 'bath_refuge', 'plinth_ice']);
const zone = (w: World, look: string) => w.state.zones.find((z) => z.look === look);
export const plinths = (c: { x: number; z: number }) => spotsOf('bath', 'plinths', c);
/** Liegt Eis auf diesem Podest, oder kommt es gleich? */
export const glazed = (w: World, p: { x: number; z: number }) => w.state.zones.some((z) => z.look === 'plinth_ice' && dist(z.x, z.z, p.x, p.z) < 0.5);
const isDry = (w: World, spots: { x: number; z: number }[], a: Actor) => spots.some((p) => dist(p.x, p.z, a.x, a.z) < PLINTH + 0.15 && !glazed(w, p));

/** Lässt das Wasser steigen. false: Es steht schon oder steigt gerade. */
export function raiseWater(w: World, c: { x: number; z: number; r: number }): boolean {
  if (zone(w, 'ice_flood')) return false; w.state.zones = w.state.zones.filter((z) => z.look !== 'bath_ice');
  w.spawnZone({ look: 'ice_flood', element: 'ice', team: 'foes', ownerId: 0, x: c.x, z: c.z, shape: { k: 'circle', r: c.r }, arm: RISE, life: FLOOD, tags: ['global', 'mechanic'] });
  w.emit({ type: 'fx', fx: 'pump_open', x: c.x, z: c.z, r: c.r, element: 'ice' }); return true;
}
function soak(w: World, a: Actor, m: Record<string, any>, spots: { x: number; z: number }[]) {
  const wet = (m.wet ??= {}) as Record<number, number>;
  for (const h of w.heroes) {
    if (!w.isAlive(h) || isDry(w, spots, h)) { wet[h.id] = 0; continue; }
    const n = (wet[h.id] = (wet[h.id] ?? 0) + 1); w.status(h, 'slow', 0.8); w.status(h, 'wet', 2); if (n % 5 === 4) w.status(h, 'chill', 2.6);
    if (n > 1) drain(w, a, h, Math.min(LOSS[2], LOSS[0] + LOSS[1] * n), 0.12, 'ice');
  }
  if (!isDry(w, spots, a)) w.status(a, 'slow', 0.8);
}

rule('bath', {
  tick({ w, room, warden: a, t, m }) {
    if (!a) return; const spots = plinths(room), two = (a.boss?.phase ?? 1) > 1; m.next ??= t + 13;
    let flood: Zone | undefined = zone(w, 'ice_flood');
    if (!flood && m.flooded) { // Ebbe: Was liegen bleibt, gefriert.
      m.flooded = false; m.wet = {}; m.walked = 0; m.next = t + (two ? 15 : 19); clearOrder(w);
      w.spawnZone({ look: 'bath_ice', element: 'ice', team: 'foes', ownerId: 0, x: room.x, z: room.z, shape: { k: 'circle', r: room.r }, arm: 0.8, life: SLICK, tags: ['global', 'mark'] });
      if (!m.toldIce) { m.toldIce = true; for (const p of w.players) w.toast(p.id, 'Der Boden ist glatt. Haltet Abstand, dann rutscht sie aus!', 'info'); }
    }
    if (!flood && t >= m.next && !w.has(a, 'invulnerable') && raiseWater(w, room)) {
      flood = zone(w, 'ice_flood')!; if ((m.told = (m.told ?? 0) + 1) < 3) for (const p of w.players) w.toast(p.id, 'Das Wasser steigt. Rauf auf ein Podest!', 'bad');
    }
    // Ein warmer Kreis zeigt, welches Podest gerade schützt.
    const refuge = (m.refuge ??= {}) as Record<number, number>;
    spots.forEach((p, i) => {
      const safe = !!flood && !glazed(w, p), has = w.state.zones.some((z) => z.id === refuge[i]);
      if (safe && !has) refuge[i] = w.spawnZone({ look: 'bath_refuge', element: 'spirit', team: 'heroes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: PLINTH }, arm: 0, life: 99, tags: ['bubble'] }).id;
      else if (!safe && has) w.state.zones = w.state.zones.filter((z) => z.id !== refuge[i]);
    });
    if (flood) {
      m.flooded = true; if (w.state.tick % 15 === 0) giveOrder(w, { kind: 'safe', points: spots.filter((p) => !glazed(w, p)).map((p) => ({ ...p, r: PLINTH - 0.5 })), r: PLINTH - 0.5, dur: 0.4, by: a.id });
      if (flood.t >= flood.arm && w.state.tick % 30 === 0) soak(w, a, m, spots); return;
    }
    const ice = zone(w, 'bath_ice'); if (!ice || ice.t < ice.arm || m.walked < 0 || w.has(a, 'invulnerable') || a.action?.id === 'stagger') return;
    if ((m.walked += dist(a.x, a.z, a.px, a.pz)) > SLIP) { m.walked = -1; w.emit({ type: 'fx', fx: 'warden_slip', x: a.x, z: a.z, r: 2, element: 'ice', dir: a.facing }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); expose(w, a, DOWN); w.status(a, 'vulnerable', DOWN); }
  },
  calm({ w }) { w.state.zones = w.state.zones.filter((z) => !LOOKS.has(z.look)); clearOrder(w); },
});
