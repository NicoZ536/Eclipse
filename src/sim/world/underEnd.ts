/**
 * Nach dem ersten Sieg über Osric: Die große Kellertür steht offen, und die Leute gehen an ihm vorbei nach oben. Greta bleibt stehen und wartet auf ihn. Wer im Schlussgespräch redet (data/story/under,
 * UNDER_TRUTH), steht auch da: vom Bild aus oberhalb der Helden, wo kein Dialogfeld liegt, frei von Truhe und Portal. Alle bleiben, bis die Gruppe heimkehrt. Nur Bild: Niemand kann sie treffen.
 * Vorher wächst am Abstieg das Lager der Leute: Mit jedem Abschnitt kommt etwas dazu.
 */
import { exact } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import { angleTo, dist, wrapAngle } from '../../core/math';
import { doneFlag } from '../../data/chapters/flags';
import { BOSS_FLAG } from '../../data/story/types';
import type { World } from '../World';
import { storyOf } from './api';
import { BACK } from './gen/canvas';
import { isStill } from './noise';
import { moveTo } from './rescue';

type At = { x: number; z: number };
/** So lange nach dem Sieg treten sie heran, s; das Gespräch beginnt nach 6 s (director) */ const GATHER = 2.8, MEET = 5.2; /** Die Leute gehen nacheinander los: so viele, Abstand in s, Tempo in m/s */ const CROWD = 12, GAP = 0.9, PACE = 2.6;
interface End { t: number; met: number; out: number; walkers: { id: number; leg: number }[]; greta: number; osric: number; way: At[] }
const thing = (w: World, id: number): Interactable | undefined => w.state.interactables.find((i) => i.id === id);
const cast = (w: World, npc: string, at: At, to: At, n = 0): number => w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: angleTo(at.x, at.z, to.x, to.z), radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n } }).id;
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
/** Freier Platz um `c`, am liebsten in Richtung `dir`: neben niemandem und nicht an der Wand */
function stand(w: World, c: At, dir: number, r: number, taken: readonly At[]): At {
  const room = w.map.arena ?? { ...c, r: 18 }; let best = w.freeSpot(c.x, c.z, 0.7), score = -1;
  for (let k = 0; k < 20; k++) { const a = dir + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 0.3, p = w.freeSpot(c.x + exact.sin(a) * r, c.z + exact.cos(a) * r, 0.7), gap = Math.min(9, ...taken.map((q) => dist(q.x, q.z, p.x, p.z))); if (dist(p.x, p.z, room.x, room.z) > room.r - 1.6) continue; if (gap >= 1.9) return p; if (gap > score) { score = gap; best = p; } }
  return best;
}
/** Die beiden um den ersten Helden aufstellen und die anderen dazuholen: Alle sollen sehen, wer spricht. */
function gather(w: World, m: End, lead: Actor) {
  /* Beschworene haben ihren Dienst getan und verdeckten sonst, wer spricht */ for (const o of [...w.state.actors]) if (o.kind === 'summon' && !o.dead && w.heroes.some((h) => h.id === o.ownerId)) { w.emit({ type: 'fx', fx: 'summon_fade', x: o.x, z: o.z, r: 1, element: 'spirit' }); w.removeActor(o.id); }
  for (const p of up(w)) if (p !== lead && dist(p.x, p.z, lead.x, lead.z) > 6) moveTo(w, p, w.freeSpot(lead.x + 1.6, lead.z + 1.6, p.radius), 'portal_pull');
  w.state.interactables = w.state.interactables.filter((i) => i.id !== m.greta && i.id !== m.osric); const things = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal' || i.kind === 'chime' || i.kind === 'tunnel'), exit = w.mem.exit as At | undefined;
  if (exit) Object.assign(exit, stand(w, lead, BACK + Math.PI, 6.5, [...up(w), ...things])); const busy: At[] = [...up(w), ...things], put = (dir: number, r: number) => { const p = stand(w, lead, dir, r, busy); busy.push(p); return p; };
  const o = put(BACK - 0.35, 3.1), g = put(BACK + 0.55, 3.2); m.osric = cast(w, 'osric', o, lead); m.greta = cast(w, 'greta', g, o); w.emit({ type: 'fx', fx: 'soul_release', x: o.x, z: o.z, r: 2, element: 'spirit' });
}
/** Jeden Takt */
export function openCellar(w: World, dt: number): void {
  if (!w.mem.bossDown || !w.mem.firstWin || w.state.spec.regionId !== 'undercity') return; const c = w.map.arena, lead = up(w)[0]; if (!c || !lead) return;
  const m = (w.mem.underEnd ??= { t: 0, met: 0, out: 0, walkers: [], greta: 0, osric: 0, way: [] }) as End; m.t += dt;
  if (!m.way.length) { // von der Tür links am Pult vorbei zum Eingang des Saals
    const door = { x: c.x + exact.sin(BACK) * c.r * 0.9, z: c.z + exact.cos(BACK) * c.r * 0.9 }, room = w.map.rooms.find((r) => r.type === 'boss')!, from = w.map.rooms.filter((r) => room.links.includes(r.id)).sort((a, b) => b.depth - a.depth)[0] ?? room, out = angleTo(c.x, c.z, from.x, from.z), side = BACK + wrapAngle(out - BACK) / 2;
    m.way = [door, { x: c.x + exact.sin(side) * c.r * 0.72, z: c.z + exact.cos(side) * c.r * 0.72 }, { x: c.x + exact.sin(out) * c.r * 0.96, z: c.z + exact.cos(out) * c.r * 0.96 }]; w.emit({ type: 'fx', fx: 'door_slam', x: door.x, z: door.z, r: 7, element: 'physical' });
  }
  if (m.out < CROWD && m.t > 1 + m.out * GAP) { const a = m.way[0]!, k = m.out++; m.walkers.push({ id: cast(w, k % 5 === 1 ? 'kid_cellar' : 'woodcutter_cellar', { x: a.x + (k % 2 ? 0.7 : -0.7), z: a.z - (k % 2 ? 0.7 : -0.7) }, m.way[1]!, k % 5 === 1 ? 0 : k % 3), leg: 1 }); }
  for (const v of [...m.walkers]) {
    const i = thing(w, v.id), to = m.way[v.leg]; if (!i || !to) { m.walkers.splice(m.walkers.indexOf(v), 1); if (i) w.state.interactables = w.state.interactables.filter((o) => o !== i); continue; }
    const d = dist(i.x, i.z, to.x, to.z); if (d < 1) { v.leg++; continue; } i.rot = angleTo(i.x, i.z, to.x, to.z); const s = Math.min(d, PACE * dt); i.x += exact.sin(i.rot) * s; i.z += exact.cos(i.rot) * s;
  }
  // Wer bis zum Gespräch noch weit weggelaufen ist, zu dem kommen sie nach
  if (m.t > GATHER && (!m.met || (m.met === 1 && m.t > MEET))) { const at = thing(w, m.osric), again = m.met === 1; m.met = again ? 2 : 1; if (!again || !at || dist(at.x, at.z, lead.x, lead.z) > 5) gather(w, m, lead); }
}

// ------------------------------------------------------------ Lager am Abstieg
/** Was mit jedem Abschnitt dazukommt: die Antwort aus dem Rohr, Wenzels Aushang im Müll, Gretas Glocke, der gedeckte Tisch mit Greta, die Leute mit gepacktem Bündel */
const CAMP: [flag: string, look: string, npc?: string][] = [[doneFlag('cellar_knocks'), 'candle_wall', 'woodcutter_cellar'], [doneFlag('cellar_crier'), 'banner_torn', 'woodcutter_cellar1'], [doneFlag('cellar_bell'), 'bell_frame'], [doneFlag('cellar_oven'), 'table', 'greta'], [doneFlag('cellar_walk'), 'garden_bench', 'kid_cellar']];
/** Hier ist Greta selbst unterwegs: Im Lager vertritt sie jemand */ const GRETA_OUT = new Set(['cellar_oven', 'cellar_walk', 'cellar_osric']);
export function cellarCamp(w: World): void {
  if (!isStill(w) || !w.state.spec.quest || w.mem.campFor === w.players.at(-1)?.id) return; w.mem.campFor = w.players.at(-1)?.id; const room = w.map.rooms.find((r) => r.type === 'start'); if (!room) return;
  // In einer Gruppe zählt, wer am weitesten ist. Sind die Leute oben, bleiben nur ihre Sachen zurück.
  const has = (f: string) => w.players.some((p) => storyOf(w, p.id).has(f)), gone = has(BOSS_FLAG.osric), n = CAMP.filter(([f]) => has(f)).length, had: number = w.mem.camp ?? 0;
  for (let k = had; k < n; k++) {
    const [, look, who] = CAMP[k]!, npc = who === 'greta' && GRETA_OUT.has(w.state.spec.quest.id) ? 'woodcutter_cellar2' : who, a = BACK + (k - (CAMP.length - 1) / 2) * 0.52, at = w.freeSpot(room.x + exact.sin(a) * room.r * 0.68, room.z + exact.cos(a) * room.r * 0.68, 0.9, room), rot = angleTo(at.x, at.z, room.x, room.z);
    w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot, radius: 0.3, state: 1, prompt: '', hold: 0, roomId: room.id, data: { beat: -1, role: 'camp', k, look, scale: look === 'bell_frame' ? 0.5 : 0.75 } });
    if (npc && !gone) { const p = w.freeSpot(at.x + exact.sin(rot + 0.8) * 1.5, at.z + exact.cos(rot + 0.8) * 1.5, 0.5, room); cast(w, npc.replace(/\d$/, ''), p, room, Number(/\d$/.exec(npc)?.[0] ?? 0)); }
  }
  w.mem.camp = Math.max(had, n);
}
