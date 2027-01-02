/** Ablauf eines Auftrags: Ziele zählen, Ende auslösen, Wegweiser. Was zu tun ist, sagt die Auftragsart (data/quests). */
import { exact } from '../../../core/exact';
import type { Actor, Interactable, MapRoom, QuestState } from '../../../contracts/sim';
import { questText } from '../../../data/chapters';
import { giftAmount, giftResource, QUEST_KIND } from '../../../data/chapters/kinds';
import type { World } from '../../World';
import { clamp, dist } from '../../../core/math';
import { navOf } from '../../ai/nav';
import { isFree, type Haul } from '../../movement';
import { raiseFallen, reviveActor } from '../../combat/downed';
import { rollItem } from '../../loot';
import { dropForAll, healOrb, offerBoons, spawnChest } from '../api';
import { openGround } from '../rescue';
import { isSection, siteOf } from '../gen/sites';
import { beatAim, giveBeats, initBeats, lockTargets, resumeBeats, updateBeats } from './beats';
import { updateMoments } from './moments';
import { APART, GRABBED } from '../placing';
import { QuestKinds, type QuestAim } from './registry';

export { addQuest, QuestKinds, type QuestAim, type QuestDef } from './registry';
export { NAMED, spawnNamed } from './named';

export const questOf = (w: World): QuestState => w.state.run.quest!;
export const textOf = (w: World) => questText(questOf(w).id);
/** Zielräume in der Reihenfolge des Wegs */
export const markRooms = (w: World): MapRoom[] => (w.mem.markRooms ??= w.map.rooms.filter((r) => markNo(r) >= 0).sort((a, b) => markNo(a) - markNo(b)));
const markNo = (r: MapRoom) => { const t = r.tags.find((v) => v.startsWith('mark:')); return t ? Number(t.slice(5)) : -1; };
/** Raum, in dem der Auftrag endet und das Portal aufgeht: der letzte auf dem Weg */
export const endRoom = (w: World): MapRoom => w.map.rooms.find((r) => r.tags.includes('end')) ?? w.map.rooms.find((r) => r.type === 'start')!;
/** Objekt am Ziel `n` */
export const markThing = (w: World, n: number): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === n);
export const tell = (w: World, text: string | undefined, tone: 'info' | 'good' | 'bad' | 'epic' = 'epic') => { if (text) for (const p of w.players) w.toast(p.id, text, tone); };

export function initQuest(w: World) {
  const spec = w.state.spec.quest!, def = QuestKinds.get(spec.kind), rooms = markRooms(w), have = Math.min(spec.have ?? 0, Math.max(0, rooms.length - 1));
  w.state.run.quest = {
    ...spec, done: 0, need: Math.max(1, rooms.length), complete: false, what: questText(spec.id)?.what ?? '',
    marks: rooms.map((r, n) => { const i = markThing(w, n) ?? r; return { x: i.x, z: i.z, done: false }; }),
  };
  def.setup(w); for (let n = 0; n < have; n++) mark(w, n); initBeats(w);
}
/** Ziel `n` gilt als erledigt, ohne Meldung und Lohn (auch für Teile aus früheren Versuchen). */
function mark(w: World, n: number) { const q = questOf(w), m = q.marks[n]; if (!m || m.done) return; m.done = true; q.done++; const i = markThing(w, n); if (i) i.state = 2; }
/**
 * Ziel erledigt: zählen, melden, Segen. Der letzte Teil bringt keinen Segen, dafür den Abschluss.
 * Mit einem Segen steht der Satz im Fenster der Wahl: Als Meldung darüber wäre er weg, bevor man die Karten gelesen hat, und auf kleinen Geräten verdeckt er sie.
 */
export function markDone(w: World, n: number, o: { boon?: string; /** Der Abschluss folgt sofort und sagt dasselbe */ quiet?: boolean } = {}) {
  const q = questOf(w); if (q.marks[n]?.done) return; mark(w, n);
  const t = textOf(w)?.found ?? [], line = t[Math.min(q.done, t.length) - 1]; if (o.quiet) return;
  for (const p of w.players) if (!(o.boon && offerBoons(w, p.id, { title: o.boon, ...(line ? { text: `${line}\nWähle einen Segen für diesen Lauf.` } : {}) })) && line) w.toast(p.id, line, 'epic');
}
/** Freier Platz fürs Portal, zu dem der nächste Held ohne großen Umweg kommt: Sonst stünde es sichtbar, aber zugestellt hinter Tischen und Steinen. */
function exitSpot(w: World, x: number, z: number): { x: number; z: number } {
  const from = w.players.filter((p) => w.isAlive(p) && !p.mem.absent && dist(p.x, p.z, x, z) < 18).sort((a, b) => dist(a.x, a.z, x, z) - dist(b.x, b.z, x, z))[0], n = navOf(w);
  // breiter Grund, den alle erreichen, und kein Umweg für den Helden
  // Neben dem Wagen schöbe er jeden vom Portal weg, und das Heimkehren bräche immer wieder ab
  const cart = w.state.interactables.find((i) => i.kind === 'quest' && i.data.goal), /** wer danach greifen will, ginge sonst nach Hause */ grabbed = w.state.interactables.filter((i) => GRABBED.has(i.kind) && i.state === 0),
    roomy = (q: { x: number; z: number }) => (!cart || dist(cart.x, cart.z, q.x, q.z) > 5) && grabbed.every((i) => dist(i.x, i.z, q.x, q.z) > APART);
  /** sonst spräche man mit dem Nachbarn, statt heimzukehren */ const folk = w.state.spec.regionId === 'mistsea' ? w.state.interactables.filter((i) => i.kind === 'npc' && i.prompt) : [], easy = (q: { x: number; z: number }, detour: number, more: number) => roomy(q) && folk.every((i) => dist(i.x, i.z, q.x, q.z) > 4.8) && isFree(w, q.x, q.z, 1.4) && n.pathLength(q.x, q.z, from!.x, from!.z, from!.radius) <= dist(q.x, q.z, from!.x, from!.z) * detour + more && openGround(w, q, 1.1) === q;
  // Ist es eng, lieber ein kleiner Umweg als ein Portal an der Truhe
  if (from) for (const [detour, more] of [[1.35, 1.5], [2.2, 4]] as const) for (let d = 0; d < 12; d += 0.7) for (let i = 0; i < (d ? 12 : 1); i++) { const a = (i / 12) * Math.PI * 2 + d, q = { x: x + exact.sin(a) * d, z: z + exact.cos(a) * d }; if (easy(q, detour, more)) return q; }
  return openGround(w, w.freeSpot(x, z, 1.4), 1.1);
}
/** Platz für die Lohntruhe: links neben dem Ort, aber nicht an Wagen oder Zugtier, die nach der Bergung dort stehen */
function chestSpot(w: World, at: { x: number; z: number }): { x: number; z: number } {
  const haul = (w.mem.haul ?? []) as Haul[], clear = (q: { x: number; z: number }) => haul.every((h) => { const t = clamp(((q.x - h.x) * h.dx + (q.z - h.z) * h.dz) / (h.dx * h.dx + h.dz * h.dz), 0, 1); return dist(q.x, q.z, h.x + h.dx * t, h.z + h.dz * t) > h.r + 1.3; });
  for (const [x, z] of [[-2.2, 1], [-3.2, 1.6], [2.2, 1], [-1, 3.2], [1, -3.2], [-3.4, -1.6], [3.4, 1.8], [0, 4.4], [0, -4.4], [-5, 0], [5, 0]] as const) { const q = { x: at.x + x, z: at.z + z }; if (clear(q) && isFree(w, q.x, q.z, 1)) return q; }
  return { x: at.x - 2.2, z: at.z + 1 };
}
/** Portal nach Hause. Der Auftrag ist damit noch nicht erfüllt. */
export function openExit(w: World, x: number, z: number, roomId: number): Interactable {
  const p = exitSpot(w, x, z); return w.addInteractable({ kind: 'exit_portal', x: p.x, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId, data: {} });
}
/** Auftrag erfüllt: Lohn, Gestürzte stehen auf, Portal (falls noch keines offen ist). */
export function finishQuest(w: World, at: { x: number; z: number }, roomId: number, o: { /** Das Portal geht hier auf, auch wenn der letzte Raum der Karte woanders liegt */ here?: true } = {}) {
  const q = questOf(w); if (q.complete) return; q.complete = true; q.done = q.need; for (const m of q.marks) m.done = true;
  raiseFallen(w, at); for (const p of w.players) if (p.downed && !p.dead) reviveActor(w, p, 0, 0.4);
  tell(w, textOf(w)?.won); { const c = chestSpot(w, at); spawnChest(w, roomId, c.x, c.z, 3); } healOrb(w, at.x, at.z + 2, 0.4); gift(w, at);
  if (!w.state.interactables.some((i) => i.kind === 'exit_portal')) { const site = siteOf(q.site), end = endRoom(w), on = site && isSection(site) && end.id !== roomId && !o.here ? end : at; openExit(w, on.x + 2.4, on.z + 1, on === at ? roomId : end.id); }
  w.emit({ type: 'fx', fx: 'seal_break', x: at.x, z: at.z, r: 6, element: 'spirit' });
}
/** Umzug: was der Browser vom Auftrag abgibt … */
export function giveQuest(w: World) { const q = questOf(w), def = QuestKinds.get(q.kind), note = def.note?.(w), moved = def.moved?.(w), beats = giveBeats(w); return { done: q.marks.flatMap((m, n) => (m.done ? [n] : [])), ...(note ? { note } : null), ...(moved?.length ? { moved } : null), ...(beats ? { beats } : null) }; }
/** … und wie der Server es übernimmt: nur Ziele in besuchten Räumen, und den Schluss, sofern es einen gibt, spielt er immer selbst. */
export function resumeQuest(w: World, hero: Actor, done: unknown[], note: number | undefined, seen: (roomId: number) => boolean, moved: { n: number; x: number; z: number }[] = [], beats?: unknown) {
  const q = questOf(w), def = QuestKinds.get(q.kind), rooms = markRooms(w); for (const n of done) { const r = rooms[n as number]; if (r && seen(r.id) && !(def.finale && !def.tail && q.done >= q.need - 1)) mark(w, n as number); }
  w.mem.helped = true; /* Trank und Segen hat er schon mitgebracht */ def.resume?.(w, hero, note ?? 0, moved.filter((o) => q.marks[o.n]?.done === false)); resumeBeats(w, beats, seen);
}
/** Besonderer Lohn der Auftragsart, wie er auf der Auftragskarte steht; jeder bekommt ihn ganz. */
export function gift(w: World, at: { x: number; z: number }) {
  const q = questOf(w), g = QUEST_KIND[q.kind].gift; if (!g) return;
  if (g !== 'find') return dropForAll(w, giftResource(g, w.state.spec.regionId), giftAmount(g, q.level), at.x, at.z + 1);
  for (const p of w.players) w.spawnPickup({ kind: 'item', ownerId: p.id, amount: 1, item: rollItem(w, p, { min: 'rare', fit: true }), x: at.x + w.rng.range(-0.9, 0.9), z: at.z + 1 });
}
export function updateQuest(w: World, dt: number) {
  const q = questOf(w);
  if (q.help && !w.mem.helped && w.players.length) { w.mem.helped = true; for (const p of w.players) { p.potions++; offerBoons(w, p.id, { title: 'Reesas Hilfe', text: 'Reesa gibt dir einen Trank und einen Segen mit. Wähle deinen Segen.' }); } }
  updateBeats(w, dt); QuestKinds.get(q.kind).update(w, dt); lockTargets(w); updateMoments(w, dt);
}
/** Erfüllt, und es gibt nichts mehr zu holen: Jetzt geht es nur noch heim. */
export const questOver = (w: World): boolean => { const q = w.state.run.quest; return !!q?.complete && !QuestKinds.get(q.kind).more?.(w); };
/** Das nächste Portal nach Hause: In der Dunklen Stunde stehen mehrere, und niemand soll zum ersten zurücklaufen. */
export function nearestExit(w: World): Interactable | undefined {
  const p = w.players.find((o) => w.isAlive(o) && !o.mem.absent) ?? w.players[0], l = w.state.interactables.filter((i) => i.kind === 'exit_portal'); return p && l.length > 1 ? l.reduce((a, b) => (dist(b.x, b.z, p.x, p.z) < dist(a.x, a.z, p.x, p.z) ? b : a)) : l[0];
}
export function questAim(w: World): QuestAim {
  const q = questOf(w), portal = nearestExit(w);
  if (q.complete && !QuestKinds.get(q.kind).more?.(w)) return { text: 'Kehrt durch das Portal heim', at: portal ?? null };
  const a = QuestKinds.get(q.kind).aim(w); return beatAim(w) ?? a; // die Auftragsart rechnet immer mit: Manche merkt sich dabei etwas
}
/** Übliches Ziel, solange Teile fehlen: Zähler und der Weg zu den offenen Zielräumen, im Raum selbst zum Objekt. */
export function seekAim(w: World, here: number): QuestAim {
  const q = questOf(w), open = markRooms(w).filter((_, n) => !q.marks[n]!.done), text = `${textOf(w)?.goal ?? 'Erfüllt den Auftrag'} (${q.done}/${q.need})`;
  const inside = markRooms(w).findIndex((r, n) => r.id === here && !q.marks[n]!.done); return inside >= 0 ? { text, at: q.marks[inside]! } : { text, rooms: open.map((r) => r.id) };
}
export const siteName = (w: World) => siteOf(questOf(w).site)?.place ?? '';
