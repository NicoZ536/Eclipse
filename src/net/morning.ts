/** Land im Morgen: was ein Lauf für Ziele und Morgenaufgabe mitbringt, geprüft und begrenzt. Gilt für jede Strecke, über die Laufdaten reisen (Muster `tracks`). */
import type { RunState } from '../contracts/sim';

export type MorningBrief = Pick<RunState, 'sun' | 'opened' | 'rested' | 'bright' | 'early'>;
/** Mehr schafft kein Lauf: Tücher lassen sich nach dem Zuhängen erneut öffnen, Gegner gibt es höchstens einige hundert */ const MOST = 2000;
const TASKS = ['rest', 'open', 'race'] as const;
const whole = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(MOST, Math.floor(v))) : 0);
/** Nur was vorhanden ist; ohne Tageslicht bleibt das Ergebnis leer. */
export function morningBrief(r: MorningBrief): MorningBrief {
  const sun = typeof r.sun === 'number' && Number.isFinite(r.sun) ? Math.max(0, Math.min(1, r.sun)) : 0, opened = whole(r.opened), rested = whole(r.rested), e = r.early, task = TASKS.find((t) => t === e?.task);
  return { ...(sun ? { sun } : {}), ...(opened ? { opened } : {}), ...(rested ? { rested } : {}), ...(r.bright === true ? { bright: true } : {}), ...(e && task ? { early: { task, need: whole(e.need), done: whole(e.done), complete: e.complete === true } } : {}) };
}
