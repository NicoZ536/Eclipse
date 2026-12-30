import type { Actor, DialogSpec, SimEvent } from '../../../../contracts/sim';
import type { World } from '../../../../sim/World';
import { InteractableHandlers } from '../../../../sim/registry';
import { isCold } from '../../../../sim/world/cold';
// Derselbe Laufbot, der auch die Aufträge in tests/ prüft: So gibt es nur einen, der Karten, Boote und Türen kennt.
import { act, hearth, helm, way } from '../../../../../tests/world.bot';

/** Dinge, die der Bot unmittelbar benutzt statt über die Taste. Damit eine Aufnahme sie wiederholen kann, werden sie gemeldet. */
const DIRECT = ['boat', 'landing', 'signal_fire', 'hunt_track', 'ice_door'];
export interface Bot { /** vor jedem Schritt: setzt die Eingaben */ before(): void; /** nach jedem Schritt: beantwortet Gespräche und merkt, wenn nichts vorangeht */ after(events: readonly SimEvent[]): void; /** Grund, falls er festhängt */ stuck: string; readonly downs: number }
export function makeBot(w: World, heroes: Actor[], used?: (thing: number, by: number) => void): Bot {
  const skip = new Set<number>(), bowls = new Set<number>(), answers: { id: number; dialog: DialogSpec; at: number }[] = []; let still = 0, lx = heroes[0]!.x, lz = heroes[0]!.z, downs = 0;
  const handlers = DIRECT.flatMap((k) => { const h = InteractableHandlers.find(k); return h ? [h] : []; });
  const listen = (work: () => void) => { if (!used) return work(); const real = handlers.map((h) => h.use); handlers.forEach((h, i) => { h.use = (w_, t, a) => { used(t.id, a.id); return real[i]!.call(h, w_, t, a); }; }); try { work(); } finally { handlers.forEach((h, i) => { h.use = real[i]!; }); } };
  return {
    stuck: '', get downs() { return downs; },
    before() {
      for (const a of answers.splice(0)) { const d = a.dialog, first = d.options[0]; if (!w.mem.dialogs?.[`${a.id}:${d.id}`]) continue; w.command(a.id, { cmd: 'dialog', dialogId: d.id, option: d.kind === 'boon' && first ? first.id : w.state.run.quest?.kind === 'door' && d.id.startsWith('door_') && first && !first.disabled ? 'enter' : 'close' }); }
      listen(() => { if (!helm(w, heroes)) for (const h of heroes) act(w, h, true, false, false, skip); }); if (isCold(w)) heroes.forEach((h, k) => hearth(w, h, heroes.slice(0, k), bowls));
    },
    after(events) {
      const mine = new Set(heroes.map((h) => h.id)); for (const e of events) { if (e.type === 'dialog' && mine.has(e.playerId)) answers.push({ id: e.playerId, dialog: e.dialog, at: w.state.tick }); if (e.type === 'downed' && mine.has(e.actorId)) downs++; }
      if (w.state.tick % 600) return; const p = heroes[0]!, busy = w.state.actors.some((a) => a.team === 'foes' && !a.dead && (a.mem.alert || a.mem.split)); if (!busy && !p.downed && Math.hypot(p.x - lx, p.z - lz) < 1.5 && w.state.run.phase === 'active') { if (++still > 2) this.stuck = `steht bei ${p.x.toFixed(1)}, ${p.z.toFixed(1)}; Ziel: ${w.state.run.objective || 'keines'}`; } else { still = 0; this.stuck = ''; } lx = p.x; lz = p.z;
    },
  };
}
/** Nächster Wegpunkt zu einer Stelle, null = kein Weg */ export const wayTo = (w: World, a: Actor, to: { x: number; z: number }) => way(w, a, to, true);
