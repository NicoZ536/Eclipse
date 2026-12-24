/**
 * Vereiste Türen: Linns Laterne taut sie auf, dahinter liegt ein Ort mit eigener Regel und einem Wärter.
 * Die ganze Gruppe geht gemeinsam hinein und erst nach dem Sieg wieder hinaus; die Schlafenden dort sind dann frei.
 */
import { DOOR_IDS, type DoorId } from '../../../contracts/ids';
import type { Actor, Interactable, MapRoom } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { DOORS } from '../../../data/doors';
import { DOOR } from '../../../data/stages';
import { DialogHandlers, InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import { giveXp, healOrb, offerBoons, spawnChest, storyAll, storyOf } from '../api';
import { showDialog } from '../dialogs';
import type { Carry } from '../carry';
import { whole } from '../events/keep';
import { fightsOf, gatherHeroes, startFight, type Fight } from '../encounters';
import { moveTo, spotInside } from '../rescue';
import { RULES, type Scene } from './rules';
import './mill';
import './lodge';
import './archive';
import './belfry';
import './bath';
import './boathouse';
import './chainforge';
import './kiln';

/** Merker im Spielstand: Edda besiegt, also trägt man Linns Laterne */ const LANTERN = 'boss_frost_nurse';
interface Visit { /** Level des Gebiets, solange man drinnen ist */ outside: number; /** Stürze der Gruppe vor dem Eintreten */ downs: number; id: DoorId; roomId: number; door: number; t: number; fight: Fight | null; won: boolean; m: Record<string, any> }
const visit = (w: World): Visit | null => w.mem.door ?? null;
const placeRoom = (w: World, id: DoorId): MapRoom | undefined => w.map.rooms.find((r) => r.tags.includes(`door:${id}`));
const wardenOf = (w: World, v: Visit): Actor | null => (v.fight ? v.fight.ids.map((i) => w.actor(i)).find((a) => a?.boss && !a.dead) ?? null : null);
const scene = (w: World, v: Visit, dt: number): Scene => ({ w, room: w.map.rooms.find((r) => r.id === v.roomId)!, dt, t: v.t, warden: wardenOf(w, v), m: v.m });

/** Was dem Eintreten im Weg steht, sonst null */
function barrier(w: World): string | null {
  if (w.heroes.some((h) => h.downed && !h.dead)) return 'erst alle aufrichten';
  if (fightsOf(w).some((f) => f.active && !f.done)) return 'nicht mitten im Kampf';
  return null;
}
/** Das Angebot nennt Regel, Einsatz und Lohn, bevor jemand eintritt. */
function ask(w: World, by: Actor, i: Interactable) {
  const d = DOORS[i.data.door as DoorId], no = barrier(w), n = (w.mem.serial = (w.mem.serial ?? 0) + 1);
  showDialog(w, by.id, { id: `door_${n}`, title: d.name, text: d.text, kind: 'choice', options: [
    { id: 'enter', label: 'Auftauen und eintreten', tone: 'fire', desc: `${d.rule} Zurück geht es erst, wenn der Wärter besiegt ist. Dafür: ein Segen und eine Truhe für alle.${no ? ` (${no})` : ''}`, disabled: !!no },
    { id: 'close', label: 'Später', desc: 'Die Tür bleibt zu.', tone: 'neutral' },
  ] }, 'ice_door', { i: i.id });
}
DialogHandlers.add('ice_door', (w, pid, option, data) => {
  if (option !== 'enter') return; const a = w.actor(pid), i = w.state.interactables.find((o) => o.id === data.i); if (!a || !i || !w.isAlive(a) || w.state.run.phase !== 'active') return;
  const no = i.state !== 0 || visit(w) ? 'Die Tür ist schon offen.' : barrier(w) ? `Das geht jetzt nicht: ${barrier(w)}.` : dist(a.x, a.z, i.x, i.z) > 7 ? 'Du bist zu weit weg von der Tür.' : null;
  if (no) w.toast(pid, no, 'bad'); else enter(w, i);
});

/** So oft ist bisher jemand gefallen */
const downs = (w: World): number => Object.values(w.state.run.loot).reduce((n, l) => n + l.downs, 0);
function enter(w: World, i: Interactable) {
  const id = i.data.door as DoorId, room = placeRoom(w, id); if (!room) return; i.state = 1; i.prompt = '';
  w.emit({ type: 'fx', fx: 'ice_break', x: i.x, z: i.z, r: 2.4, element: 'ice' });
  const v: Visit = (w.mem.door = { outside: w.mem.level as number, downs: downs(w), id, roomId: room.id, door: i.id, t: 0, fight: null, won: false, m: {} }), gate = { x: room.x, z: room.z + room.r - 3.4 };
  for (const h of w.heroes) if (!h.dead) { moveTo(w, h, spotInside(w, room.id, gate, h.radius), 'portal_pull'); h.facing = h.pf = Math.PI; }
  w.mem.level = Math.max(v.outside, Math.round(w.players.reduce((n, p) => n + p.level, 0) / Math.max(1, w.players.length)) - DOOR.below); storyAll(w, `door_seen_${id}`); RULES[id]?.enter?.(scene(w, v, 0));
  v.fight = startFight(w, room.id, { kind: 'arena', waves: [[{ id: DOORS[id].warden }]], onDone: () => win(w, v) });
}
function win(w: World, v: Visit) {
  if (v.won) return; v.won = true; for (const i of w.state.interactables) if (i.kind === 'ice_door' && i.data.exit && i.data.door === v.id) i.prompt = 'Hinausgehen'; RULES[v.id]?.calm?.(scene(w, v, 0)); const room = w.map.rooms.find((r) => r.id === v.roomId)!;
  storyAll(w, `door_${v.id}`); const run = w.state.run; (run.doors ??= []).push(v.id); if (downs(w) === v.downs) run.doorsClean = (run.doorsClean ?? 0) + 1; w.emit({ type: 'fx', fx: 'thaw', x: room.x, z: room.z, r: room.r, element: 'fire' }); spawnChest(w, room.id, room.x, room.z, 3); healOrb(w, room.x, room.z + 1.5, 0.4);
  for (const p of w.players) { giveXp(w, p.id, DOOR.xp); w.toast(p.id, `${DOORS[v.id].sleepers.length > 1 ? 'Sie sind' : `${DOORS[v.id].sleepers[0]} ist`} frei.`, 'epic'); offerBoons(w, p.id, { title: 'Das Eis ist getaut' }); }
}
function leave(w: World, v: Visit) {
  const door = w.state.interactables.find((i) => i.id === v.door); if (!door) return; door.state = 2; w.mem.level = v.outside;
  const at = { x: door.x + Math.sin(door.rot) * 1.8, z: door.z + Math.cos(door.rot) * 1.8 }; w.mem.door = null;
  w.heroes.filter((h) => !h.dead).forEach((h) => { const p = w.freeSpot(at.x, at.z, h.radius); moveTo(w, h, p, 'portal_pull'); });
}

export function updateDoors(w: World, dt: number) {
  const v = visit(w); if (!v) return; v.t += dt; if (v.won) return;
  // Wer nachträglich dazukommt oder hinausgerät, steht gleich wieder bei den anderen.
  if ((v.m.gatherT = (v.m.gatherT ?? 0) - dt) <= 0) { v.m.gatherT = 0.5; gatherHeroes(w, v.roomId, 0.5); }
  RULES[v.id]?.tick(scene(w, v, dt));
  // Erwischt den Wärter seine eigene Regel, ist er eine Weile offen: Das zählt für die Aufgabe.
  const a = wardenOf(w, v), open = !!a && ((a.mem.exposed ?? 0) > w.state.time || w.has(a, 'vulnerable')); if (open && !v.m.open) w.state.run.tricked = (w.state.run.tricked ?? 0) + 1; v.m.open = open;
}
/** Ziel und Wegweiser, solange die Gruppe hinter einer Tür ist */
export function doorObjective(w: World): boolean {
  const v = visit(w); if (!v) return false; const run = w.state.run, a = wardenOf(w, v);
  if (a) { run.objective = `Besiegt: ${a.name}`; run.goal = { x: a.x, z: a.z }; return true; }
  const exit = w.state.interactables.find((i) => i.kind === 'ice_door' && i.data.exit && i.data.door === v.id); run.objective = v.won ? 'Geht wieder hinaus' : DOORS[v.id].name; run.goal = exit ? { x: exit.x, z: exit.z } : null; return true;
}
InteractableHandlers.add('ice_door', {
  canUse: (w, i) => (i.data.exit ? !!visit(w)?.won : i.state === 0 && !visit(w)),
  use(w, i, by) {
    if (i.data.exit) { const v = visit(w); if (v?.won) leave(w, v); return; }
    storyAll(w, 'door_found');
    if (!w.players.some((p) => storyOf(w, p.id).has(LANTERN))) { w.toast(by.id, 'Dieses Eis schmilzt an keinem gewöhnlichen Feuer. Dahinter brennt noch Licht.', 'info'); return; }
    ask(w, by, i);
  },
});
/** Umzug der Mission: Befreite Orte bleiben befreit. Drinnen zieht niemand um (../quiet); eine Tür zählt nur, wenn sie auf dieser Karte steht. */
export const doorCarry: Carry = {
  id: 'doors', run: ['doors', 'doorsClean', 'tricked'], mem: ['door'], things: { ice_door: () => {} },
  give: ({ state: { run } }) => (run.doors?.length ? { open: [...run.doors], clean: run.doorsClean ?? 0, tricked: run.tricked ?? 0 } : null),
  take(w, _a, raw) {
    const r = w.state.run, l = w.state.interactables.filter((i) => i.kind === 'ice_door' && !i.data.exit && Array.isArray(raw.open) && raw.open.includes(i.data.door) && DOOR_IDS.includes(i.data.door as DoorId)); if (!l.length) return;
    r.doors = [...new Set(l.map((i) => i.data.door as DoorId))]; for (const i of l) { i.state = 2; i.prompt = ''; } const clean = whole(raw.clean, r.doors.length), tricked = whole(raw.tricked, 50); if (clean) r.doorsClean = clean; if (tricked) r.tricked = tricked;
  },
};
