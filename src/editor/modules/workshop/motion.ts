import { type MoveKey, type PartMove, type V3, still } from '../../../pack/shape/objects';

/** Fertige Bewegungen; jede ist danach ein gewöhnlicher Ablauf aus Schlüsselbildern. */
const key = (t: number, o: Partial<MoveKey> = {}): MoveKey => ({ ...still(t), ...o });
export const MOVES: Record<string, { label: string; hint: string; /** Kante, an der das Teil hängt */ pin?: 'left' | 'back' | 'top'; make(size: V3): PartMove }> = {
  spin: { label: 'Drehen', hint: 'Dreht sich endlos um seine Hochachse', make: () => ({ when: 'always', near: 3, dur: 6, back: false, soft: false, keys: [key(0), key(2, { rot: [0, 120, 0] }), key(4, { rot: [0, 240, 0] }), key(6, { rot: [0, 360, 0] })] }) },
  swing: { label: 'Pendeln', hint: 'Schwingt um den oberen Rand hin und her', pin: 'top', make: () => ({ when: 'always', near: 3, dur: 1.6, back: true, soft: true, keys: [key(0, { rot: [0, 0, -14] }), key(1.6, { rot: [0, 0, 14] })] }) },
  float: { label: 'Schweben', hint: 'Hebt und senkt sich ruhig', make: (s) => ({ when: 'always', near: 3, dur: 2.2, back: true, soft: true, keys: [key(0), key(2.2, { at: [0, Math.max(0.05, Math.round(s[1] * 25) / 100), 0] })] }) },
  door: { label: 'Öffnen wie eine Tür', hint: 'Geht auf, wenn ein Held näher kommt, und danach wieder zu', pin: 'left', make: () => ({ when: 'near', near: 3, dur: 0.9, back: false, soft: true, keys: [key(0), key(0.9, { rot: [0, -105, 0] })] }) },
  lid: { label: 'Öffnen wie ein Deckel', hint: 'Klappt auf, wenn ein Held näher kommt', pin: 'back', make: () => ({ when: 'near', near: 2.5, dur: 0.8, back: false, soft: true, keys: [key(0), key(0.8, { rot: [-95, 0, 0] })] }) },
  pulse: { label: 'Pulsieren', hint: 'Wird größer und wieder kleiner', make: () => ({ when: 'always', near: 3, dur: 1.2, back: true, soft: true, keys: [key(0), key(1.2, { size: [1.12, 1.12, 1.12] })] }) },
};
/** Ganze Dauer ändern: Schlüsselbilder rücken mit */
export function stretchTo(m: PartMove, dur: number): void { const k = dur / m.dur; m.dur = dur; for (const q of m.keys) q.t = Math.min(dur, Math.round(q.t * k * 1000) / 1000); }
