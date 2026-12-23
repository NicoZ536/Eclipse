/** Testspieler der ersten Mission. `novice` läuft und schlägt nur, `able` nutzt alles (Kampf-Bot), beide folgen dem Wegweiser. */
import type { Actor, SimEvent } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId, CompanionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { angleTo, dist } from '../src/core/math';
import { resumeProlog } from '../src/sim/world/prolog';
import { flowOf } from '../src/sim/world/prolog/flow';
import { drive } from './ai.bot';
import { input, setupFor, spec } from './helpers';
import { way } from './world.bot';

export interface Report { phase: string; sec: number; steps: { id: string; at: number }[]; falls: Record<string, number>; hints: { hint: string; at: number; step: string }[]; barks: string[]; w: World }
export interface Play { cls?: ClassId; seed?: number; skill?: 'novice' | 'able'; mate?: CompanionId | null; rest?: number; maxSec?: number; /** tut selbst etwas; true = der Bot setzt in diesem Takt aus */ also?(w: World, p: Actor, i: number): boolean | void; watch?(w: World, e: SimEvent[]): void }
export const prologWorld = (o: Play = {}) => {
  const cls = o.cls ?? 'shade', w = new World({ ...spec('woods', o.seed ?? 1), scene: 'prolog' }), p = w.addPlayer(setupFor(cls)); const mate = o.mate === undefined ? (cls === 'guardian' ? 'c_arcanist' : 'c_guardian') : o.mate; if (mate) w.addCompanion(p.id, mate, 1);
  if (o.rest) resumeProlog(w, o.rest); return { w, p };
};
export function playProlog(o: Play = {}): Report {
  const { w, p } = prologWorld(o), steps: Report['steps'] = [], hints: Report['hints'] = [], barks: string[] = []; let last = '', hint: string | null = null;
  for (let i = 0; i < (o.maxSec ?? 900) * 60 && w.state.run.phase === 'active'; i++) {
    if (!o.also?.(w, p, i)) act(w, p, o.skill ?? 'able'); w.step(); const ev = w.drain(); o.watch?.(w, ev);
    for (const e of ev) { if (e.type === 'dialog') w.command(p.id, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.options[0]!.id }); if (e.type === 'bark') barks.push(e.text); if (e.type === 'pickup' && e.item) w.updateSetup(p.id, { ...p.setup!, stats: { ...p.setup!.stats, power: p.setup!.stats.power * 1.15 } }); }
    const v = w.state.run.prolog!; if (v.step !== last) steps.push({ id: (last = v.step), at: Math.round(w.state.time) }); if (v.hint !== hint) { hint = v.hint; if (hint) hints.push({ hint, at: Math.round(w.state.time), step: v.step }); }
  }
  return { phase: w.state.run.phase, sec: Math.round(w.state.time), steps, falls: { ...flowOf(w).tries }, hints, barks, w };
}
function act(w: World, p: Actor, skill: 'novice' | 'able') {
  const go = (x: number, z: number, buttons = 0) => { const wp = way(w, p, { x, z }, true), a = wp ? angleTo(p.x, p.z, wp.x, wp.z) : angleTo(p.x, p.z, x, z); input(w, p.id, { mx: Math.sin(a), mz: Math.cos(a), aimX: x, aimZ: z, buttons }); };
  if (p.downed) return input(w, p.id, {}); const { interactables } = w.state, beat = w.state.tick % 40 < 34; // Knöpfe werden losgelassen und neu gedrückt
  const foe = w.nearest(p.x, p.z, 30, (a) => a.team === 'foes' && !!a.mem.alert), mate = w.heroes.find((h) => h.kind === 'companion');
  if (foe && (dist(foe.x, foe.z, p.x, p.z) < 22)) {
    if (skill === 'able' && dist(foe.x, foe.z, p.x, p.z) < 13) return drive(w, p, { seed: 3 }); const d = dist(foe.x, foe.z, p.x, p.z), reach = p.defId === 'arcanist' || p.defId === 'soulcaller' ? 6 : 1.6 + foe.radius;
    if (d > reach) return go(foe.x, foe.z, p.hp < p.stats.maxHp * 0.4 && beat ? BTN.potion : 0); return input(w, p.id, { aimX: foe.x, aimZ: foe.z, targetId: foe.id, buttons: p.hp < p.stats.maxHp * 0.4 && !beat ? BTN.potion : BTN.attack });
  }
  if (mate?.downed && dist(mate.x, mate.z, p.x, p.z) < 25) return dist(mate.x, mate.z, p.x, p.z) > 1.4 ? go(mate.x, mate.z) : input(w, p.id, { buttons: BTN.interact });
  const stack = interactables.find((i) => i.data.stack && i.state === 0); if (stack && dist(stack.x, stack.z, p.x, p.z) < 3.4) return input(w, p.id, { mx: Math.sin(angleTo(p.x, p.z, stack.x, stack.z)) * (dist(stack.x, stack.z, p.x, p.z) > 1.4 ? 1 : 0), mz: Math.cos(angleTo(p.x, p.z, stack.x, stack.z)) * (dist(stack.x, stack.z, p.x, p.z) > 1.4 ? 1 : 0), aimX: stack.x, aimZ: stack.z, buttons: beat ? BTN.attack : 0 });
  const item = w.state.pickups.find((i) => i.kind === 'item'); if (item) return go(item.x, item.z);
  const want = interactables.find((i) => i.state !== 2 && ['prolog_chest', 'prolog_well', 'prolog_lever', 'prolog_shrine'].includes(i.data.event) && dist(i.x, i.z, p.x, p.z) < 13);
  if (want) return dist(want.x, want.z, p.x, p.z) > want.radius + 0.9 ? go(want.x, want.z) : input(w, p.id, { buttons: beat ? BTN.interact : 0 }); // Loslassen setzt das Halten nicht zurück, es verzögert nur
  const g = w.state.run.goal; if (g) go(g.x, g.z);
}
