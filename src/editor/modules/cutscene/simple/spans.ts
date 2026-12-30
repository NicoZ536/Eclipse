/** Zeiträume für Musik, Umgebung, Licht und Wetter: etwas gilt für eine Einstellung oder den ganzen Film. Reine Rechnung auf einer Kopie des Films. */
import { type LightId, type Reel, levelAt } from '../../../../pack/shape/cutscenes';
import { round } from '../model';
import { spanOf } from './lines';

export type Scope = 'cut' | 'film';
export interface Range { at: number; to: number }
export function rangeOf(r: Reel, cutId: string, scope: Scope): Range { const s = spanOf(r, cutId); return scope === 'film' || !s ? { at: 0, to: r.dur } : { at: s.at, to: s.last ? Math.max(s.end, r.dur) : s.end }; }
/** Legt etwas auf einen Zeitraum. Was dort schon lag, weicht genau so weit und gilt davor und danach weiter; `next` null = nur freimachen */
export function lay<T extends Range>(list: readonly T[], w: Range, next: T | null, same: (x: T) => boolean = () => true): T[] {
  const out: T[] = []; for (const x of list) { if (!same(x) || x.to <= w.at + 1e-3 || x.at >= w.to - 1e-3) { out.push(x); continue; } if (x.at < w.at - 0.05) out.push({ ...x, to: w.at }); if (x.to > w.to + 0.05) out.push({ ...x, at: w.to }); } if (next) out.push({ ...next, at: round(w.at), to: round(w.to) }); return out.sort((a, b) => a.at - b.at);
}
/** Was in der Mitte eines Zeitraums gilt; das zuletzt Begonnene geht vor */
export const heldAt = <T extends Range>(list: readonly T[], w: Range): T | undefined => { const t = (w.at + w.to) / 2; return list.filter((x) => t >= x.at && t < x.to).pop(); };
/** Setzt einen Lichtregler für einen Zeitraum. Davor und danach bleibt er, wie er war; steht er überall auf 1, verschwinden seine Schlüssel. */
export function dim(r: Reel, id: LightId, w: Range, v: number): void {
  const old = r.light[id], before = levelAt(old, w.at - 0.002, 1), after = levelAt(old, w.to + 0.002, 1), end = w.to >= r.dur - 0.01, out: [number, number][] = old.filter((k) => k[0] < w.at - 0.004 || k[0] > w.to + 0.004); if (w.at > 0.01) out.push([round(w.at - 0.002), round(before)]); out.push([round(w.at), round(v)], [round(end ? w.to : w.to - 0.002), round(v)]); if (!end) out.push([round(w.to), round(after)]);
  out.sort((a, b) => a[0] - b[0]); r.light[id] = out.every((k) => Math.abs(k[1] - 1) < 5e-3) ? [] : out;
}
