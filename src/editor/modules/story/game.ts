import { forget, stateOf } from '../../../pack/scripting/run';
import { SCRIPT, begin, countVar, jump, questVar } from '../../../pack/scripting/story';
import type { Kit } from '../../game/kit';

export interface StoryPart {
  /** Gebiet der laufenden Szene; null = keine */ region(): string | null;
  /** Stand der Aufträge in der laufenden Szene: leer, Schritt, `done`, `failed` */ state(quest: string): string | null; count(quest: string, step: string, way: number): number; /** Fehler, der den Ablauf angehalten hat */ fault(): string | null;
  talk(id: string): void; jump(quest: string, to: string): void; /** Alle Gespräche und Aufträge vergessen, was war */ restart(): void;
}
export default (kit: Kit): StoryPart => {
  const now = () => { const w = kit.world; return w ? stateOf(w).state[SCRIPT + w.map.regionId] : undefined; };
  const raise = (name: string) => { const w = kit.world, me = w?.players[0]; if (!w || !me) throw new Error('Dafür muss eine Szene laufen.'); kit.clock.paused = false; stateOf(w).raised.push({ name, by: `a:${me.id}` }); };
  return {
    region: () => kit.world?.map.regionId ?? null, state: (q) => { const s = now(); return s ? String(s.vars[questVar(q)] ?? '') : null; }, count: (q, s, w) => Number(now()?.vars[countVar(q, s, w)] ?? 0), fault: () => now()?.dead ?? null,
    talk: (id) => raise(begin(id)), jump: (q, to) => raise(jump(q, to)), restart() { const w = kit.world; if (!w) throw new Error('Dafür muss eine Szene laufen.'); forget(w, SCRIPT + w.map.regionId); },
  };
};
