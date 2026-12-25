/**
 * Das Ende im Land im Morgen. Nach dem ersten Sieg über Albrecht stellt er seinen Leuchter weg, und Halvar, Edda und Berta kommen zu ihm herein. Wer im Schlussgespräch redet (data/story/morning, MORNING_TRUTH),
 * steht auch da: vom Bild aus oberhalb der Helden, wo kein Dialogfeld liegt, frei von Truhe und Portal, neben ihnen Linns Laterne. Alle bleiben, bis die Gruppe heimkehrt; danach folgt der Film `m_close`.
 * Vorher wächst am Start jedes Laufs der Rastplatz derer, die schon mitgekommen sind, und mit jedem Abschnitt steht die Sonne beim Aufbruch ein Stück höher. Nur Bild: Niemand kann sie treffen.
 */
import { exact } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import { angleTo, dist } from '../../core/math';
import { doneFlag } from '../../data/chapters/flags';
import { BOSS_FLAG } from '../../data/story/types';
import type { World } from '../World';
import { storyOf } from './api';
import { BACK } from './gen/canvas';
import { covers, raiseSun, setCover } from './light';
import { moveTo } from './rescue';

type At = { x: number; z: number };
/** So lange nach dem Sieg treten sie heran, s; das Gespräch beginnt nach 6 s (director) */ const GATHER = 2.8, MEET = 5.2;
/** So lange braucht die Sonne danach höchstens bis ganz nach oben, s */ const DAWN = 5;
interface End { t: number; met: number; ids: number[] }
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
const cast = (w: World, npc: string, at: At, to: At, n = 0): number => w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n } }).id;
const prop = (w: World, look: string, at: At, rot: number, scale: number, role: string, roomId = -1): Interactable => w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot, radius: 0.3, state: 1, prompt: '', hold: 0, roomId, data: { beat: -1, role, look, scale, lit: look === 'brass_lamp' } });
/** Freier Platz um `c`, am liebsten in Richtung `dir`: neben niemandem und nicht an der Wand */
function stand(w: World, c: At, dir: number, r: number, taken: readonly At[], gap = 1.9): At {
  const room = w.map.arena ?? { ...c, r: 17 }; let best = w.freeSpot(c.x, c.z, 0.7), score = -1;
  for (let k = 0; k < 20; k++) { const a = dir + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.24, p = w.freeSpot(c.x + exact.sin(a) * r, c.z + exact.cos(a) * r, 0.7), free = Math.min(9, ...taken.map((q) => dist(q.x, q.z, p.x, p.z))); if (dist(p.x, p.z, room.x, room.z) > room.r - 1.8) continue; if (free >= gap) return p; if (free > score) { score = free; best = p; } }
  return best;
}
/** Alle vier um den ersten Helden aufstellen und die anderen Helden dazuholen: Jeder soll sehen, wer spricht. */
function gather(w: World, m: End, lead: Actor) {
  for (const o of [...w.state.actors]) if (o.kind === 'summon' && !o.dead && w.heroes.some((h) => h.id === o.ownerId)) { w.emit({ type: 'fx', fx: 'summon_fade', x: o.x, z: o.z, r: 1, element: 'spirit' }); w.removeActor(o.id); }
  // Die Sonne steht über dem Saal, dafür braucht es keine gemeinsame Mitte mehr: Alle treten in den hellsten Kreis
  const c = w.map.arena; if (c && dist(lead.x, lead.z, c.x, c.z) > c.r - 6) moveTo(w, lead, w.freeSpot(c.x + (lead.x - c.x) * 0.45, c.z + (lead.z - c.z) * 0.45, lead.radius), 'portal_pull');
  for (const p of up(w)) if (p !== lead && dist(p.x, p.z, lead.x, lead.z) > 6) moveTo(w, p, w.freeSpot(lead.x + 1.6, lead.z + 1.6, p.radius), 'portal_pull');
  const old = new Set<number>([...m.ids, ...((w.mem.morningCast as number[] | undefined) ?? [])]); w.state.interactables = w.state.interactables.filter((i) => !old.has(i.id)); w.mem.morningCast = [];
  const things = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal' || i.kind === 'sun_cloth' || i.kind === 'tunnel' || i.kind === 'event'), exit = w.mem.exit as At | undefined;
  if (exit) Object.assign(exit, stand(w, lead, BACK + Math.PI, 6.5, [...up(w), ...things])); const busy: At[] = [...up(w), ...things], put = (dir: number, r: number) => { const p = stand(w, lead, dir, r, busy); busy.push(p); return p; };
  const a = put(BACK - 0.1, 3.4), h = put(BACK - 0.95, 3.3), e = put(BACK + 0.62, 3.2), b = put(BACK + 1.3, 3.1), l = stand(w, a, BACK + 0.5, 1.7, busy, 1.1); m.ids = [cast(w, 'albrecht', a, lead), cast(w, 'snow_warden', h, a), cast(w, 'frost_nurse', e, a), cast(w, 'berta', b, a), prop(w, 'brass_lamp', l, 0, 0.8, 'end').id]; w.emit({ type: 'fx', fx: 'soul_release', x: a.x, z: a.z, r: 2, element: 'spirit' });
}
/** Jeden Takt */
export function openGarden(w: World, dt: number): void {
  if (!w.mem.bossDown || !w.mem.firstWin || w.state.spec.regionId !== 'morningland') return; const lead = up(w)[0]; if (!lead) return; const m = (w.mem.morningEnd ??= { t: 0, met: 0, ids: [] }) as End; m.t += dt;
  /* Er hat sie hereingelassen: Jetzt geht im ganzen Saal die Sonne auf */ if (w.state.tick % 6 === 0 && (w.state.run.sun ?? 0) < 1) { for (const i of covers(w)) if (i.data.arena) setCover(w, i, true); raiseSun(w, (w.state.run.sun ?? 0) + Math.max(0.01, 0.1 / DAWN)); }
  if (m.t < GATHER || m.met > 1 || (m.met === 1 && m.t < MEET)) return;
  const at = w.state.interactables.find((i) => i.id === m.ids[0]), again = m.met === 1; m.met = again ? 2 : 1; if (!again || !at || dist(at.x, at.z, lead.x, lead.z) > 5) gather(w, m, lead); // wer bis zum Gespräch noch weit weggelaufen ist, zu dem kommen sie nach
}

// ------------------------------------------------------------ Rastplatz am Start
/** Was mit jedem Abschnitt dazukommt: ein gemachtes Lager, gefaltete Tücher, Bertas Frühstückstisch, die Glocke mit ihren Zuhörern, die Bank mit Halvar und Edda */
const CAMP: [flag: string, look: string, scale: number, npc: string[]][] = [
  [doneFlag('morning_trail'), 'straw_mat', 1, ['woodcutter_pilgrim']], [doneFlag('morning_looms'), 'cloth_line', 0.8, []], [doneFlag('morning_witness'), 'table', 0.85, ['berta', 'jost']], [doneFlag('morning_bell'), 'bell_frame', 0.5, ['woodcutter_pilgrim1']], [doneFlag('morning_lantern'), 'garden_bench', 0.95, ['snow_warden', 'frost_nurse']],
];
/** Hier sind Leute aus dem Rastplatz selbst unterwegs, also fehlen sie dort */
const AWAY: Record<string, readonly string[]> = { morning_witness: ['berta', 'jost'], morning_lantern: ['berta', 'snow_warden', 'frost_nurse'], morning_albrecht: ['berta', 'snow_warden', 'frost_nurse'] };
/** So viel höher steht die Sonne beim Aufbruch je geschafftem Abschnitt */ const RISE = 0.04;
export function morningCamp(w: World): void {
  if (w.state.spec.regionId !== 'morningland' || !w.state.spec.quest || w.mem.campFor === w.players.at(-1)?.id) return; w.mem.campFor = w.players.at(-1)?.id; const room = w.map.rooms.find((r) => r.type === 'start'); if (!room) return;
  // In einer Gruppe zählt, wer am weitesten ist. Hat Albrecht Ruhe gefunden, sind alle im Garten, und am Start bleiben nur ihre Sachen zurück.
  const has = (f: string) => w.players.some((p) => storyOf(w, p.id).has(f)), over = has(BOSS_FLAG.steward), n = CAMP.filter(([f]) => has(f)).length, had: number = w.mem.camp ?? 0, away = AWAY[w.state.spec.quest.id] ?? [];
  for (let k = had; k < n; k++) {
    const [, look, scale, who] = CAMP[k]!, a = BACK + (k - (CAMP.length - 1) / 2) * 0.56, at = w.freeSpot(room.x + exact.sin(a) * room.r * 0.68, room.z + exact.cos(a) * room.r * 0.68, 0.9, room), rot = angleTo(at.x, at.z, room.x, room.z); prop(w, look, at, rot, scale, 'camp', room.id);
    if (!over) who.filter((id) => !away.includes(id)).forEach((id, j) => { const p = w.freeSpot(at.x + exact.sin(rot + (j ? -0.9 : 0.9)) * 1.6, at.z + exact.cos(rot + (j ? -0.9 : 0.9)) * 1.6, 0.5, room); cast(w, id.replace(/\d$/, ''), p, room, Number(/\d$/.exec(id)?.[0] ?? 0)); });
  }
  w.mem.camp = Math.max(had, n); w.state.run.sun = Math.max(w.state.run.sun ?? 0, Math.round(n * RISE * 100) / 100);
}
