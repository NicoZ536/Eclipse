import type { Shape } from '../section';
import { type Limits, count, numbers, plain, record } from './kit/check';

export interface ExtraPatch { id: string; min?: number; max?: number; rest?: number }
/** Abweichendes Verhalten einer Art, siehe src/sim/ai/temper.ts */
export interface TemperPatch { brain?: string; aggression?: number; sense?: number; keep?: number; leash?: number; reach?: number; cooldown?: number; cooldowns?: Record<string, number>; off?: string[]; extra?: ExtraPatch[]; eager?: boolean; passive?: boolean }
export interface BehaviourData { kinds: Record<string, TemperPatch> }

export const TEMPER_LIMITS = { aggression: [0.05, 20], sense: [0, 60], keep: [0, 30], leash: [2, 200], reach: [0.1, 5], cooldown: [0, 10] } satisfies Limits;
const ID = /^[a-z][a-z0-9_]{0,60}$/i, ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && ID.test(x)))].slice(0, 60) : []);
export const shape: Shape<BehaviourData> = {
  id: 'behaviour', title: 'Verhalten', empty: () => ({ kinds: {} }),
  check: (raw) => ({ kinds: record(plain(raw, 'Verhalten').kinds, 'Arten', (v, id) => {
    const o = plain(v, id), out: TemperPatch = numbers(o, TEMPER_LIMITS, id); if (typeof o.brain === 'string' && ID.test(o.brain)) out.brain = o.brain; for (const k of ['eager', 'passive'] as const) if (o[k] === true) out[k] = true; const off = ids(o.off); if (off.length) out.off = off;
    const cd: Record<string, number> = {}; for (const [k, s] of Object.entries(plain(o.cooldowns, id))) if (ID.test(k) && typeof s === 'number' && Number.isFinite(s)) cd[k] = Math.min(600, Math.max(0, s)); if (count(cd)) out.cooldowns = cd;
    if (Array.isArray(o.extra)) { const l = o.extra.slice(0, 20).map((x) => { const e = plain(x, id); if (typeof e.id !== 'string' || !ID.test(e.id)) throw new Error(`${id}: Eine Zusatzfähigkeit hat keine Kennung.`); return { id: e.id, ...numbers(e, { min: [0, 40], max: [0, 60], rest: [0, 60] }, id) }; }); if (l.length) out.extra = l; } return out;
  }) }),
  count: (d) => count(d.kinds),
};
