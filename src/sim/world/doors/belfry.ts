/**
 * Glockenturm: Die Glocke schlägt alle 14 s, 2,5 s vorher angekündigt. Der Ton geht durch den Steinboden: Wer nicht auf einer Strohmatte steht,
 * erstarrt. Torge sucht sich eine freie Matte; wer seine besetzt oder ihn beschäftigt, lässt ihn draußen stehen.
 */
import { exact as Math } from '../../../core/exact';
import type { Zone } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { spotsOf } from '../../../data/doors/layout';
import { expose } from '../../ai/bosses/core';
import { clearOrder, giveOrder } from '../../ai/orders';
import type { World } from '../../World';
import { rule } from './rules';

/** Halbmesser einer Matte */ export const MAT_R = 1.8;
/** Abstand der Schläge je Phase, Ankündigung */ const EVERY = [14, 11], WARN = 2.5;
/** Starre der Helden; Taumeln Torges und Schaden als Anteil am Leben */ const FROZEN = 1.6, DAZED = 3.6, SHOCK = 0.09;

const note = (w: World): Record<string, any> | null => (w.mem.door?.id === 'belfry' ? w.mem.door.m : null);
export const mats = (w: World): Zone[] => w.state.zones.filter((z) => z.look === 'straw_mat');
export const onMat = (w: World, a: { x: number; z: number }): boolean => mats(w).some((z) => dist(z.x, z.z, a.x, a.z) < MAT_R);
/** Sekunden bis zum angekündigten Schlag, sonst null */ export const tollIn = (w: World): number | null => { const m = note(w); return m && m.left <= WARN ? Math.max(0, m.left) : null; };
/** Torge kennt seine Glocke: Kurz vor der Ankündigung beginnt er nichts Neues mehr, bis er auf Stroh steht. */ export const soon = (w: World): boolean => { const m = note(w); return !!m && m.left < WARN + 0.8; };
/** Torge schlägt die Glocke selbst an: Die Ankündigung beginnt sofort. */
export function ringNow(w: World) { const m = note(w); if (m && m.left > WARN) m.left = WARN; }

function toll(w: World, x: number, z: number, r: number) {
  w.emit({ type: 'fx', fx: 'bell_strike', x, z, r, element: 'physical' }); w.emit({ type: 'shake', x, z, power: 0.6 });
  for (const h of w.heroes) if (w.isAlive(h) && !onMat(w, h)) w.status(h, 'stun', h.kind === 'player' ? FROZEN / 0.6 : FROZEN);
  for (const a of w.state.actors) if (a.team === 'foes' && a.boss && !a.dead && !w.has(a, 'invulnerable') && !onMat(w, a)) { w.damage(null, a, { amount: a.stats.maxHp * SHOCK, flat: true, element: 'physical', heavy: true, secondary: true }); expose(w, a, DAZED); w.status(a, 'vulnerable', DAZED); }
}
rule('belfry', {
  enter({ w, room, m }) { for (const p of spotsOf('belfry', 'mats', room)) w.spawnZone({ look: 'straw_mat', element: 'physical', team: 'heroes', ownerId: 0, x: p.x, z: p.z, rot: Math.atan2(p.x - room.x, p.z - room.z), shape: { k: 'circle', r: MAT_R }, life: 1e5, tags: ['mark'] }); m.left = EVERY[0]; },
  tick({ w, room, m, dt, warden }) {
    if (!warden) return; const was = m.left; m.left -= dt;
    if (m.left <= WARN && !m.told) { m.told = true; w.spawnZone({ look: 'bell_toll', element: 'physical', team: 'foes', ownerId: 0, x: room.x, z: room.z, shape: { k: 'circle', r: room.r }, arm: Math.max(0.8, m.left), life: 0.4, tags: ['global', 'mark'] }); }
    if (m.left <= WARN && Math.floor(was * 4) !== Math.floor(m.left * 4)) giveOrder(w, { kind: 'safe', points: mats(w).map((z) => ({ x: z.x, z: z.z, r: MAT_R - 0.3 })), r: MAT_R - 0.3, dur: 0.4, by: warden.id });
    if (m.left > 0) return; toll(w, room.x, room.z, room.r); clearOrder(w); m.left = EVERY[(warden.boss?.phase ?? 1) - 1] ?? 11; m.told = false;
  },
  calm({ w }) { clearOrder(w); w.state.zones = w.state.zones.filter((z) => z.look !== 'bell_toll'); for (const h of w.heroes) w.clearStatus(h, 'stun'); },
});
