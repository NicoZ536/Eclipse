/**
 * Bootsstrecken und Watt in den Abschnitten der Aufträge (gen/sea/launch). Es geht immer weiter nach vorn: Wer an Land noch ein Ziel offen hat, legt nicht ab,
 * und angelegt wird nur an der nächsten Insel. Gefahren auf dem Wasser stellen die Höhepunkte als Zonen mit dem Schlagwort `sea` auf (data/quests/moments/mistsea_boat).
 */
import type { IsleId } from '../../../contracts/ids';
import type { Interactable, MapRoom, Zone } from '../../../contracts/sim';
import { doneFlag } from '../../../data/chapters/flags';
import { dist } from '../../../core/math';
import type { World } from '../../World';
import { storyOf } from '../api';
import { boatOf, knock, waterOf } from './boat';
import { courseTo } from './course';

export const isLeg = (w: World) => !!w.map.sea?.quest;
const quest = (w: World) => w.map.sea!.quest!;
/** Nächster Anleger auf dem Weg nach vorn; undefined, wenn ab hier nur noch zu Fuß gegangen wird */
export const nextPort = (w: World): number | undefined => quest(w).legs.find(([a]) => a === ((w.mem.lastPort as number) ?? 0))?.[1];
/** Nummer der Strecke, die gerade gefahren wird oder als Nächste kommt */
export const legNo = (w: World): number => quest(w).legs.findIndex(([a]) => a === ((w.mem.lastPort as number) ?? 0));
/** Räume, die man von diesem Anleger aus zu Fuß erreicht */
export function ashoreOf(w: World, port: number): MapRoom[] {
  const { rooms, legs } = quest(w), cut = new Set(legs.map(([a, b]) => `${rooms[a]},${rooms[b]}`)), out = [rooms[port]!]; for (const id of out) for (const n of w.map.rooms.find((r) => r.id === id)?.links ?? []) if (!out.includes(n) && !cut.has(`${id},${n}`) && !cut.has(`${n},${id}`)) out.push(n);
  return w.map.rooms.filter((r) => out.includes(r.id));
}
/** Steht hier noch ein Ziel aus? Dann wird nicht abgelegt. */
export const unfinished = (w: World): boolean => !!openRoom(w);
/** Der Raum auf dieser Insel, in dem noch etwas zu tun ist */
function openRoom(w: World): MapRoom | undefined {
  const q = w.state.run.quest, tag = (r: MapRoom) => r.tags.find((t) => t.startsWith('mark:')); if (!q || nextPort(w) === undefined) return undefined;
  return ashoreOf(w, (w.mem.lastPort as number) ?? 0).find((r) => { const t = tag(r); return t ? !q.marks[Number(t.slice(5))]?.done : q.kind === 'boss' && r.type === 'combat' && !w.state.run.cleared.includes(r.id); });
}
/** Welche Signalfeuer schon brennen, weiß man aus den geschafften Schritten; bei Runa brennen alle. */
const FIRES: [IsleId, string][] = [['holm', 'sea_net'], ['reef', 'sea_bells'], ['wrecks', 'sea_beacon']];
export const firesOf = (w: World): IsleId[] => (w.state.spec.quest?.kind === 'boss' ? FIRES.map(([i]) => i) : FIRES.filter(([, step]) => w.players.some((p) => storyOf(w, p.id).has(doneFlag(step)))).map(([i]) => i));

/** Wegweiser: an Land zum Boot, sobald das Ziel auf einer anderen Insel liegt; an Bord übers Wasser zum nächsten Anleger */
export function legGoal(w: World) {
  const run = w.state.run, b = boatOf(w), g = run.goal; if (!b) return; const n = nextPort(w);
  if (b.state === 1) { if (n !== undefined) run.goal = courseTo(w.map, false, b, n); return; }
  if (!g || n === undefined) return; const near = w.map.rooms.reduce((m, r) => (dist(r.x, r.z, g.x, g.z) - r.r < dist(m.x, m.z, g.x, g.z) - m.r ? r : m)); if (ashoreOf(w, (w.mem.lastPort as number) ?? 0).some((r) => r.id === near.id)) return;
  /* Der Weg nach vorn führt übers Wasser, aber hier wartet noch jemand: erst dorthin */ const open = openRoom(w); if (open) { run.goal = { x: open.x, z: open.z }; return; }
  run.goal = { x: b.x, z: b.z }; if (!run.objective.startsWith('Zum Boot')) run.objective = `Zum Boot · ${run.objective}`;
}

/**
 * Was Zonen mit dem Schlagwort `sea` mit dem Boot machen: `vx`/`vz` schieben es, `suck` zieht es zur Mitte, `planks` kosten beim Auslösen einmal Planken, `shove` stößt es so schnell fort.
 * Mit `from` schützt ein Felsen zwischen dieser Quelle und dem Boot.
 * Liefert true, wenn es kentert.
 */
export function seaForces(w: World, b: Interactable, drift: { x: number; z: number }): boolean {
  let sunk = false; for (const z of w.state.zones) {
    if (!z.tags.includes('sea') || !hits(z, b)) continue; const m = z.mem; if (m.vx || m.vz) { drift.x += m.vx ?? 0; drift.z += m.vz ?? 0; }
    if (m.suck) { const d = Math.max(0.5, dist(z.x, z.z, b.x, b.z)); drift.x += ((z.x - b.x) / d) * m.suck; drift.z += ((z.z - b.z) / d) * m.suck; }
    if (m.planks && z.t >= z.arm && !m.hit) { m.hit = true; if (!m.from || !sheltered(w, m.from, b)) sunk = knock(w, b, m.planks, m.shove ? z : undefined, m.shove) || sunk; }
  }
  return sunk;
}
/** Steht ein Felsen zwischen Quelle und Boot, und liegt das Boot dicht dahinter? */
export const sheltered = (w: World, from: { x: number; z: number }, b: { x: number; z: number }) => { const l = Math.max(0.1, dist(from.x, from.z, b.x, b.z)), ux = (b.x - from.x) / l, uz = (b.z - from.z) / l; return waterOf(w.map).rocks.some((r) => { const on = (r.x - from.x) * ux + (r.z - from.z) * uz; return on > 0 && on < l && l - on < 7 && Math.abs((r.x - from.x) * uz - (r.z - from.z) * ux) < r.r + 0.7; }); };
const hits = (z: Zone, b: { x: number; z: number }) => { const s = z.shape, d = dist(z.x, z.z, b.x, b.z); if (s.k === 'circle') return d < s.r + 0.8; if (s.k === 'ring') return d < s.r + 0.6 && d > s.inner - 0.6; if (s.k !== 'rect') return false; const dx = b.x - z.x, dz = b.z - z.z, sn = Math.sin(z.rot), cs = Math.cos(z.rot), on = dx * sn + dz * cs, off = dx * cs - dz * sn; return on > 0 && on < s.l && Math.abs(off) < s.w / 2; };
