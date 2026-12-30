/** Zwei Bewegungen zu einer: gleichmäßig gemischt oder die eine geht in die andere über. Gerechnet wird mit echten Drehungen, danach werden daraus wieder wenige Haltungen. */
import * as THREE from 'three';
import type { ClipDoc, Track } from '../../../../pack/shape/clips';
import { type Key, valuesAt } from '../../../../pack/shape/keys';
import { type Fit, fitting } from '../../../../pack/motion/keyfit';
import { turnOf } from '../../../../pack/motion/skeleton';
import { TOLERANCE, angles } from './sampler';

export type Source = Pick<ClipDoc, 'tracks' | 'clock' | 'dur'>;
/** `share`: Anteil der zweiten Bewegung. Mit `over` steigt er zwischen diesen beiden Stellen (0..1 der Länge) von null auf `share`. */
export interface Mix { share: number; over?: [from: number, to: number] }
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export function* blend(a: Source, b: Source, mix: Mix, must: number[], fps: number, loop: boolean): Generator<void, Fit> {
  const n = Math.max(24, Math.min(240, Math.round(fps))), names = new Map<string, { bone: string; prop: Track['prop'] }>(); for (const t of [...a.tracks, ...b.tracks]) if (t.prop === 'rot' || t.prop === 'pos') names.set(`${t.bone}/${t.prop}`, { bone: t.bone, prop: t.prop });
  const of = (s: Source, bone: string, prop: Track['prop']) => s.tracks.find((t) => t.bone === bone && t.prop === prop)?.keys, same = a.clock === 'move' && b.clock === 'move' && Math.abs(a.dur - b.dur) < 1e-3, p = new THREE.Quaternion(), q = new THREE.Quaternion(), out: Track[] = [], extra = a.tracks.filter((t) => t.prop !== 'rot' && t.prop !== 'pos');
  for (const { bone, prop } of names.values()) {
    const ka = of(a, bone, prop), kb = of(b, bone, prop), keys: Key[] = []; for (let i = 0; i <= n; i++) {
      const x = i / n, t = x * a.dur, k = mix.share * (mix.over ? smooth((x - mix.over[0]) / Math.max(1e-3, mix.over[1] - mix.over[0])) : 1), rest = [0, 0, 0], va = ka ? valuesAt(ka, t) : prop === 'pos' ? rest : null, vb = kb ? valuesAt(kb, same ? t : x * b.dur) : prop === 'pos' ? rest : null, u = va ?? vb!, w = vb ?? va!;
      keys.push({ t: Math.round(t * 1e4) / 1e4, v: prop === 'pos' ? u.map((y, c) => y + (w[c]! - y) * k) : angles(turnOf(u[0]!, u[1]!, u[2]!, p).slerp(turnOf(w[0]!, w[1]!, w[2]!, q), k), keys[i - 1]?.v ?? u) });
    } out.push({ bone, prop, keys }); yield;
  }
  const f = yield* fitting({ dur: a.dur, tracks: out }, { fps, ...TOLERANCE, must, min: 4, ...(loop ? { loop: true, dur: a.dur } : {}) }); return { ...f, tracks: [...f.tracks, ...structuredClone(extra)] };
}
