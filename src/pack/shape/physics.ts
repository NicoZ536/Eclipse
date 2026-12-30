import type { Shape } from '../section';
import { type Limits, count, numbers, plain, record } from './kit/check';

/** Körper einer Figurenart; was fehlt, bleibt wie im Spiel (src/sim/rules.ts, `BodyRule`) */
export interface BodyPatch { radius?: number; mass?: number; friction?: number; grip?: number; solid?: boolean; ghost?: boolean }
export interface ClothPatch { stiff?: number; damping?: number; gravity?: number; wind?: number }
/** Körper einer Requisitenart. `forms`: je Spielart Kreise [x, z, r] und Kapseln [x, z, r, x2, z2] bei Größe 1 */
export interface PropPatch { off?: boolean; grow?: number; forms?: number[][][] }
export interface PhysicsData { world: { gravity?: number; friction?: number; grip?: number; push?: number }; bodies: Record<string, BodyPatch>; /** Schlüssel: Figurenmodell, `*` = alle übrigen */ cloth: Record<string, ClothPatch>; props: Record<string, PropPatch> }

export const WORLD_LIMITS = { gravity: [0.1, 5], friction: [0.05, 10], grip: [0.02, 10], push: [0, 10] } satisfies Limits;
export const BODY_LIMITS = { radius: [0.05, 5], mass: [0.05, 100000], friction: [0.05, 10], grip: [0.02, 10] } satisfies Limits;
export const CLOTH_LIMITS = { stiff: [0, 20], damping: [0, 20], gravity: [-2, 6], wind: [0, 10] } satisfies Limits;

const forms = (raw: unknown, at: string): number[][][] => {
  if (!Array.isArray(raw) || !raw.length || raw.length > 12) throw new Error(`${at}: Formen fehlen.`);
  return raw.map((v) => { if (!Array.isArray(v) || v.length > 40) throw new Error(`${at}: unbrauchbare Formen.`); return v.map((f) => { if (!Array.isArray(f) || (f.length !== 3 && f.length !== 5) || !f.every((n) => typeof n === 'number' && Math.abs(n) <= 40) || !(f[2] > 0)) throw new Error(`${at}: Eine Form braucht x, z und einen Halbmesser über 0.`); return [...(f as number[])]; }); });
};
export const shape: Shape<PhysicsData> = {
  id: 'physics', title: 'Physik', empty: () => ({ world: {}, bodies: {}, cloth: {}, props: {} }),
  check(raw) {
    const r = plain(raw, 'Physik');
    return {
      world: numbers(r.world, WORLD_LIMITS, 'Welt'),
      bodies: record(r.bodies, 'Körper', (v, k) => { const o = plain(v, k), out: BodyPatch = numbers(o, BODY_LIMITS, k); for (const f of ['solid', 'ghost'] as const) if (typeof o[f] === 'boolean') out[f] = o[f]; return out; }),
      cloth: record(r.cloth, 'Stoff', (v, k) => numbers(v, CLOTH_LIMITS, k)),
      props: record(r.props, 'Requisiten', (v, k) => { const o = plain(v, k), out: PropPatch = numbers(o, { grow: [0.05, 8] }, k); if (o.off === true) out.off = true; if (o.forms !== undefined) out.forms = forms(o.forms, k); return out; }),
    };
  },
  count: (d) => count(d.world) + count(d.bodies) + count(d.cloth) + count(d.props),
};
