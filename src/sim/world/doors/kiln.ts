/**
 * Köhlerhütte: Vom Meiler in der Mitte breitet sich Rauch aus, nur am Rand bleibt Luft. Helden verlieren darin Leben und Ausdauer,
 * den Rußmann schützt er. Ein Tritt auf einen Blasebalg bläst ihn weg; in klarer Luft ist der Rußmann verwundbar.
 */
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { angleTo, dist } from '../../../core/math';
import { drain } from '../../../data/bosses/kit';
import { spotsOf } from '../../../data/doors/layout';
import { expose } from '../../ai/bosses/core';
import { clearOrder, giveOrder } from '../../ai/orders';
import { rule } from './rules';

/** Radius zu Beginn und am Ende; am Rand mit den Blasebälgen bleibt Luft */ export const SMOKE = { from: 2.4, to: 9.2 } as const;
/** Wachstum in m/s je Phase */ const GROW = [0.42, 0.56];
/** So lange bleibt die Luft klar, so lange braucht ein Balg, bis er sich wieder gefüllt hat */ export const CLEAR = 7, REFILL = 18;
/** Verlust je halbe Sekunde */ const LOSS = 0.009;
/** Ab diesem Radius hilft auch der Begleiter */ const THICK = 6.5;
const SMOKY = new Set(['smoke_fill', 'smoke_trail']);
const fill = (w: World) => w.state.zones.find((z) => z.look === 'smoke_fill');
/** Steht dieser Punkt im Rauch? */
export const inSmoke = (w: World, x: number, z: number) => w.state.zones.some((q) => SMOKY.has(q.look) && q.t >= q.arm && q.shape.k === 'circle' && dist(q.x, q.z, x, z) < q.shape.r);
export const bellows = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'lever' && i.data.door === 'kiln');
const m0 = (w: World): Record<string, any> | null => (w.mem.door?.id === 'kiln' ? w.mem.door.m : null);

/** Ein Tritt: Der Rauch zieht ab, und wer darin stand, hustet. */
export function blow(w: World, i: Interactable) {
  const m = m0(w); if (!m || i.state !== 0) return; i.state = 1; i.prompt = ''; i.progress = 0; ((m.refill ??= {}) as Record<number, number>)[i.id] = w.state.time + REFILL; m.clearUntil = w.state.time + CLEAR;
  const a = w.state.actors.find((b) => b.id === m.warden && !b.dead), room = w.map.rooms.find((r) => r.id === i.roomId) ?? i, had = !!a && inSmoke(w, a.x, a.z);
  w.emit({ type: 'fx', fx: 'bellows_blow', x: i.x, z: i.z, r: 13, element: 'physical', dir: angleTo(i.x, i.z, room.x, room.z) }); w.state.zones = w.state.zones.filter((z) => !SMOKY.has(z.look)); clearOrder(w);
  for (const h of w.heroes) w.clearStatus(h, 'breathless'); if (!a || w.has(a, 'invulnerable')) return;
  w.clearStatus(a, 'fortify'); w.status(a, 'vulnerable', CLEAR); if (had) expose(w, a, 3);
}
function breathe(w: World, a: Actor, m: Record<string, any>) {
  const n = (m.pulse = (m.pulse ?? 0) + 1) as number;
  for (const h of w.heroes) if (w.isAlive(h) && inSmoke(w, h.x, h.z)) { w.status(h, 'breathless', 0.6); if (n % 2 === 0) drain(w, a, h, LOSS, 0.12, 'shadow'); }
  if (inSmoke(w, a.x, a.z) && !w.has(a, 'invulnerable')) w.status(a, 'fortify', 0.6);
}

rule('kiln', {
  /** Wo die Einrichtung keinen Blasebalg hingestellt hat, stellt ihn die Regel auf. */
  enter({ w, room }) {
    spotsOf('kiln', 'bellows', room).forEach((p, k) => {
      const i = w.state.interactables.find((o) => o.kind === 'lever' && dist(o.x, o.z, p.x, p.z) < 1.5) ?? w.addInteractable({ kind: 'lever', x: p.x, z: p.z, rot: angleTo(p.x, p.z, room.x, room.z), radius: 0.9, state: 0, prompt: '', hold: 0, roomId: room.id, data: {} });
      Object.assign(i.data, { door: 'kiln', bellows: k + 1 }); i.state = 0; i.prompt = 'Blasebalg treten'; i.hold = 0.8;
    });
  },
  ready: (w, i) => !!m0(w) && i.state === 0, pull: blow,
  tick({ w, room, warden: a, t, dt, m }) {
    if (!a) return; m.warden = a.id; const now = w.state.time, refill = (m.refill ??= {}) as Record<number, number>;
    for (const i of bellows(w)) if (i.state === 1 && now >= (refill[i.id] ?? 0)) { i.state = 0; i.prompt = 'Blasebalg treten'; }
    let z: Zone | undefined = fill(w);
    if (!z && t > 6 && now >= (m.clearUntil ?? 0)) {
      z = w.spawnZone({ look: 'smoke_fill', element: 'shadow', team: 'foes', ownerId: 0, x: room.x, z: room.z, shape: { k: 'circle', r: SMOKE.from }, arm: 1.2, life: 999, tags: ['global', 'mark', 'smoke'] });
      if (!m.told) { m.told = true; for (const p of w.players) w.toast(p.id, 'Rauch! Tretet einen Blasebalg, dann zieht er ab.', 'bad'); }
    }
    // Der Kreis wächst in kleinen Schritten, damit nicht jeder Tick übers Netz geht.
    if (z && z.t >= z.arm && z.shape.k === 'circle') {
      const push = a.mem.stoke ? 2.5 : 0; a.mem.stoke = 0; m.r = Math.min(SMOKE.to, Math.max(m.r ?? 0, z.shape.r) + push + GROW[Math.min(2, a.boss?.phase ?? 1) - 1]! * dt); if (z.t - dt < z.arm) m.r = SMOKE.from;
      if (m.r - z.shape.r >= 0.25 || (m.r === SMOKE.to && z.shape.r < SMOKE.to)) z.shape = { k: 'circle', r: Math.round(m.r * 100) / 100 };
    }
    if (w.state.tick % 15 === 0) breathe(w, a, m);
    // Keine Luft, keine Ausdauer: Was in diesem Schritt dazukam, zählt nicht.
    const last = (m.stamina ??= {}) as Record<number, number>; for (const h of w.players) { if (w.has(h, 'breathless')) h.stamina = Math.min(h.stamina, last[h.id] ?? h.stamina); last[h.id] = h.stamina; }
    if (w.state.tick % 15 === 0 && z?.shape.k === 'circle' && z.shape.r > THICK) {
      const free = bellows(w).filter((i) => i.state === 0).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z)); if (free.length) giveOrder(w, { kind: 'hold', points: [{ x: free.at(-1)!.x, z: free.at(-1)!.z, r: 1.7 }], r: 1.7, dur: 0.5, by: a.id });
    }
    // Der Begleiter tritt selbst, wenn er bei dickem Rauch an einem Balg steht.
    for (const h of w.heroes) { if (h.kind !== 'companion' || !w.isAlive(h)) continue; const i = z?.shape.k === 'circle' && z.shape.r > THICK ? bellows(w).find((o) => o.state === 0 && dist(o.x, o.z, h.x, h.z) < 2) : undefined; h.mem.treadT = i ? (h.mem.treadT ?? 0) + dt : 0; if (i && h.mem.treadT > 1.4) { h.mem.treadT = 0; blow(w, i); } }
  },
  calm({ w }) { w.state.zones = w.state.zones.filter((z) => !SMOKY.has(z.look)); for (const h of w.heroes) w.clearStatus(h, 'breathless'); for (const i of bellows(w)) { i.state = 2; i.prompt = ''; } clearOrder(w); },
});
