/**
 * Höhepunkte: ein Moment, den es nur in einem einzigen Auftrag gibt (docs/MISSIONEN.md, Regel 6). Angemeldet je Auftragskennung in data/quests/climax*.
 * Sie schmücken und stützen den Ablauf, entscheiden aber nie über Ziel oder Ende. Nach einem Umzug beginnt ihr Merker neu; `mark` gilt nur für Ziele, die ab dann fallen.
 */
import type { World } from '../../World';
import { Registry } from '../../registry';
import { questOf } from './index';

export interface Climax {
  /** gleich nachdem Ziel Nummer `done` (ab 1) erledigt ist */ mark?(w: World, done: number, m: Record<string, any>): void;
  /** jeder Takt, solange der Lauf dauert; `t` = Sekunden seit dem letzten erledigten Ziel */ update?(w: World, dt: number, t: number, m: Record<string, any>): void;
}
export const Climaxes = new Registry<Climax>('Höhepunkt');
export const addClimax = (questId: string, c: Climax) => Climaxes.add(questId, c);
export function updateClimax(w: World, dt: number) {
  const q = questOf(w), c = Climaxes.find(q.id); if (!c) return; const m = (w.mem.climax ??= { done: q.done, t: 0, mem: {} }) as { done: number; t: number; mem: Record<string, any> };
  m.t += dt; while (m.done < q.done) { m.done++; m.t = 0; c.mark?.(w, m.done, m.mem); } c.update?.(w, dt, m.t, m.mem);
}
