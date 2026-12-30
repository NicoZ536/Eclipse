import type { Actor, DialogSpec, SimEvent } from '../../../../contracts/sim';
import type { World } from '../../../../sim/World';
import { InteractableHandlers } from '../../../../sim/registry';
import { isCold } from '../../../../sim/world/cold';
// Derselbe Laufbot, der auch die Aufträge in tests/ prüft: So gibt es nur einen, der Karten, Boote und Türen kennt.
import { act, hearth, helm, way } from '../../../../../tests/world.bot';
import { steer } from '../../../../../tests/sea.bot';
import { isLeg } from '../../../../sim/world/sea/legs';

/** Dinge, die der Bot unmittelbar benutzt statt über die Taste. Damit eine Aufnahme sie wiederholen kann, werden sie gemeldet. */
const DIRECT = ['boat', 'landing', 'signal_fire', 'hunt_track', 'ice_door'];
/** Freie Fahrt über das Nebelmeer: Feuer anzünden, einsteigen, zur nächsten offenen Insel rudern, anlegen. true = die Gruppe ist auf dem Wasser */
function ferry(w: World, heroes: Actor[], course: { to: number; ashore: number }): boolean {
  const things = w.state.interactables, boat = things.find((i) => i.kind === 'boat'), sea = w.state.run.sea, land = w.map.sea?.landings, by = heroes.find((h) => w.isAlive(h)) ?? heroes[0]!; if (!boat || !sea || !land) return false;
  const use = (t: (typeof things)[number]) => { const h = InteractableHandlers.get(t.kind); if (h.canUse?.(w, t, by) ?? true) h.use(w, t, by); }, near = (h: Actor, t: { x: number; z: number }, r: number) => Math.hypot(h.x - t.x, h.z - t.z) < r, goal = w.state.run.goal;
  for (const f of things) if (f.kind === 'signal_fire' && f.state === 1 && heroes.some((h) => near(h, f, 3))) use(f);
  if (boat.state === 0) { course.to = -1; /* das neue Ziel steht erst kurz nach der Landung fest */ if (w.state.tick - course.ashore > 120 && goal && Math.hypot(goal.x - boat.x, goal.z - boat.z) < 0.2 && heroes.every((h) => h.dead || near(h, boat, 9))) use(boat); return false; } if (boat.state !== 1) return false;
  if (course.to < 0) { const from = goal ?? boat, open = land.map((l, n) => ({ l, n })).filter(({ l }) => (sea.lit.length >= 2 ? l.isle === 'watch' : l.isle !== 'watch' && l.isle !== 'pier' && !sea.lit.includes(l.isle))).sort((a, b) => Math.hypot(a.l.bx - from.x, a.l.bz - from.z) - Math.hypot(b.l.bx - from.x, b.l.bz - from.z))[0]; if (!open) return false; course.to = open.n; }
  if (steer(w, course.to, heroes)) { const l = things.find((i) => i.kind === 'landing' && i.data.n === course.to); if (l) { use(l); if ((boat.state as number) !== 1) course.ashore = w.state.tick; } } return true;
}
export interface Bot { /** vor jedem Schritt: setzt die Eingaben */ before(): void; /** nach jedem Schritt: beantwortet Gespräche und merkt, wenn nichts vorangeht */ after(events: readonly SimEvent[]): void; /** Grund, falls er festhängt */ stuck: string; readonly downs: number }
export function makeBot(w: World, heroes: Actor[], used?: (thing: number, by: number) => void): Bot {
  const course = { to: -1, ashore: -999 }, skip = new Set<number>(), bowls = new Set<number>(), answers: { id: number; dialog: DialogSpec; at: number }[] = []; let still = 0, lx = heroes[0]!.x, lz = heroes[0]!.z, downs = 0;
  const handlers = DIRECT.flatMap((k) => { const h = InteractableHandlers.find(k); return h ? [h] : []; });
  // Das Wegenetz rechnet je Schritt nur begrenzt viel. Fragte der Bot es mit, liefen Gegner anders als ohne ihn, und eine Wiederholung nur aus seinen Eingaben wiche ab.
  // Er sieht darum dieselbe Welt durch eine eigene Hülle, an der ein eigenes Netz hängt.
  const own = Object.create(w) as World;
  const listen = (work: () => void) => { const real = handlers.map((h) => h.use); handlers.forEach((h, i) => { h.use = (_own, t, a) => { used?.(t.id, a.id); return real[i]!.call(h, w, t, a); }; }); try { work(); } finally { handlers.forEach((h, i) => { h.use = real[i]!; }); } };
  return {
    stuck: '', get downs() { return downs; },
    before() {
      for (const a of answers.splice(0)) { const d = a.dialog, first = d.options[0]; if (!w.mem.dialogs?.[`${a.id}:${d.id}`]) continue; w.command(a.id, { cmd: 'dialog', dialogId: d.id, option: d.kind === 'boon' && first ? first.id : w.state.run.quest?.kind === 'door' && d.id.startsWith('door_') && first && !first.disabled ? 'enter' : 'close' }); }
      listen(() => { if (!(w.map.sea && !isLeg(w) ? ferry(own, heroes, course) : helm(own, heroes))) for (const h of heroes) act(own, h, true, false, false, skip); }); if (isCold(w)) heroes.forEach((h, k) => hearth(own, h, heroes.slice(0, k), bowls));
    },
    after(events) {
      const mine = new Set(heroes.map((h) => h.id)); for (const e of events) { if (e.type === 'dialog' && mine.has(e.playerId)) answers.push({ id: e.playerId, dialog: e.dialog, at: w.state.tick }); if (e.type === 'downed' && mine.has(e.actorId)) downs++; }
      if (w.state.tick % 600) return; const p = heroes[0]!, busy = w.state.actors.some((a) => a.team === 'foes' && !a.dead && (a.mem.alert || a.mem.split)); if (!busy && !p.downed && Math.hypot(p.x - lx, p.z - lz) < 1.5 && w.state.run.phase === 'active') { if (++still > 2) this.stuck = `steht bei ${p.x.toFixed(1)}, ${p.z.toFixed(1)}; Ziel: ${w.state.run.objective || 'keines'}`; } else { still = 0; this.stuck = ''; } lx = p.x; lz = p.z;
    },
  };
}
/** Nächster Wegpunkt zu einer Stelle, null = kein Weg */ export const wayTo = (w: World, a: Actor, to: { x: number; z: number }) => way(w, a, to, true);
