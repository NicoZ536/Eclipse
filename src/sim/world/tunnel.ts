/**
 * Gänge: Nach dem Boss führt neben dem Portal ein Gang in ein zweites Gebiet. Der erste Lauf wird dabei ganz normal verbucht, der zweite beginnt sofort,
 * und die Gruppe nimmt Segen, Tränke, Leben und Laufwirkungen mit (`Carry`). Es geht nur weiter, wenn alle beide Bosse schon einmal besiegt haben.
 */
import { goHome } from './together';
import type { RegionId } from '../../contracts/ids';
import type { Actor, BoonRef, Interactable } from '../../contracts/sim';
import { UNDER } from '../../data/stages';
import { TUNNEL_FLAG, tunnelsFrom } from '../../data/tunnels';
import type { World } from '../World';
import { recomputeStats } from '../combat/effects';
import { InteractableHandlers, Regions } from '../registry';
import { ask, storyOf } from './api';
import { runEffect, type RunEffectId } from './effects';
import { addEvent, eventDef } from './events/registry';

/** Was ein Held durch den Gang mitnimmt */
export interface Carry { hp: number; potions: number; boons: BoonRef[]; fx: { id: string; value: number }[]; soles?: number }
export const takeCarry = (w: World, a: Actor): Carry => ({ hp: a.downed || a.dead ? 0.4 : Math.max(0.4, a.hp / a.stats.maxHp), potions: a.potions, boons: structuredClone(w.state.run.boons[a.id] ?? []), fx: structuredClone(a.mem.runFx ?? []), ...(a.mem.softSoles ? { soles: a.mem.softSoles as number } : {}) });
export function giveCarry(w: World, a: Actor, c: Carry) {
  w.state.run.boons[a.id] = structuredClone(c.boons); for (const e of c.fx) runEffect(w, a, e.id as RunEffectId, e.value); recomputeStats(w, a); a.potions = Math.max(a.potions, c.potions); a.hp = Math.max(1, a.stats.maxHp * c.hp); if (c.soles) a.mem.softSoles = c.soles; a.mem.fed = true; /* gegessen wurde vor dem ersten Gebiet, die Wirkung steckt in `fx` */
}
/** Kann, wer diese Geschichte erlebt hat, durch einen Gang von `from` nach `to` gekommen sein? */
export const mayPass = (story: readonly string[], from: RegionId, to: RegionId): boolean => { const boss = Regions.find(to)?.boss, seen = Regions.find(from)?.boss; return tunnelsFrom(from).includes(to) && [TUNNEL_FLAG, `boss_${boss}`, `boss_${seen}`].every((f) => story.includes(f)); };
/** Wohin die ganze Gruppe von hier aus durch einen Gang darf */
export function onward(w: World): RegionId[] {
  const s = w.state.spec; if (s.quest || s.tunnel || !w.players.length || !w.players.every((p) => storyOf(w, p.id).has(TUNNEL_FLAG))) return [];
  return tunnelsFrom(s.regionId).filter((r) => { const boss = Regions.find(r)?.boss; return !!boss && w.players.every((p) => storyOf(w, p.id).has(`boss_${boss}`)); });
}
/** Öffnet den Eingang neben dem Rückkehrportal. */
export function openTunnel(w: World, x: number, z: number, roomId: number): Interactable | null {
  if (!onward(w).length) return null; const p = w.freeSpot(x, z, 1.1); return w.addInteractable({ kind: 'tunnel', x: p.x, z: p.z, rot: 0, radius: 1.2, state: 0, prompt: 'In den Gang steigen', hold: 0.6, roomId, data: { event: 'tunnel' } });
}
/** `regions: []` heißt: Der Kartenbau stellt es nie selbst auf. */
addEvent({
  id: 'tunnel', name: 'Ein Gang der Unterstadt', room: 'event', weight: 0, regions: [], place() {}, keep: { /* nach dem Boss zieht keine Mission mehr um */ },
  use(w, i, a) {
    if (i.state !== 0) return; ask(w, a.id, i, { text: 'Diesen Gang haben die Leute aus der Unterstadt gegraben. Eure Funde sind schon sicher. Ihr könnt heimkehren oder mit euren Segen und Tränken gleich ins nächste Gebiet weiterziehen. Dort sind die Gegner ein Level stärker als hier.',
      options: [...onward(w).map((r) => ({ id: r, label: Regions.get(r).name, desc: `${Regions.get(r).subtitle}. Ihr geht alle zusammen.`, tone: 'neutral' as const })), { id: 'close', label: 'Noch hierbleiben', desc: 'Es passiert nichts.', tone: 'neutral' as const }] });
  },
  choose(w, pid, option, i) { const to = option as RegionId; if (i.state !== 0 || w.state.run.phase !== 'active' || !onward(w).includes(to)) return; goHome(w, String(i.id), i, () => { if (!onward(w).includes(to)) return; i.state = 1; i.prompt = ''; w.state.run.onward = to; const by = w.actor(pid)?.name; for (const p of w.players) if (p.id !== pid) w.toast(p.id, `${by ?? 'Jemand'} führt euch durch den Gang. Es geht gleich weiter!`, 'info'); w.endRun(true); }); },
});
InteractableHandlers.add('tunnel', { canUse: (w, i) => i.state === 0 && !(w.mem.endingT > 0), use(w, i, by) { eventDef('tunnel')!.use(w, i, by); } });
/** Zweites Gebiet: Die Gegner sind stärker als sonst dort, mindestens so stark wie im ersten. */
export const tunnelLevel = (w: World, level: number): number => { const t = w.state.spec.tunnel; return t ? Math.max(level, Regions.find(t.from)?.level ?? 1) + UNDER.tunnelStep : level; };
