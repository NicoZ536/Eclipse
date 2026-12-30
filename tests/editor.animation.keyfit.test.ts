import { describe, expect, it } from 'vitest';
import { fitting, keyPoses } from '../src/pack/motion/keyfit';
import type { Track } from '../src/pack/shape/clips';
import { checkKeys, valuesAt } from '../src/pack/shape/keys';

const N = 60, sample = (bone: string, prop: Track['prop'], f: (t: number) => number[], dur = 1, n = N): Track => ({ bone, prop, keys: Array.from({ length: n + 1 }, (_, i) => ({ t: (i / n) * dur, v: f((i / n) * dur) })) });
const swing = (t: number) => 60 * Math.sin(t * Math.PI * 2), calm: Track[] = [sample('hips', 'pos', (t) => [0, 0.03 * Math.sin(t * 6.283), 0]), sample('armR', 'rot', (t) => [swing(t), 10 * t, 0]), sample('foreR', 'rot', (t) => [0.6 * swing(t), 0, 0]), sample('head', 'rot', () => [5, 0, 0])];
const o = { fps: 60, deg: 1, m: 0.004 };

describe('Schlüsselposen', () => {
  it('wenige gemeinsame Haltungen statt eines Schlüssels je Bild, innerhalb der Grenze', () => {
    const f = keyPoses({ dur: 1, tracks: calm }, o); expect(f.poses.length).toBeGreaterThanOrEqual(3); expect(f.poses.length).toBeLessThanOrEqual(8); expect(f.poses[0]).toBe(0); expect(f.poses.at(-1)).toBe(1); expect(f.worst.deg).toBeLessThan(1); expect(f.worst.m).toBeLessThan(0.004);
    for (const t of f.tracks) for (const p of f.poses) expect(t.keys.some((k) => k.t === p), `${t.bone} bei ${p}`).toBe(true);
    for (const [i, t] of calm.entries()) for (const k of t.keys) valuesAt(f.tracks[i]!.keys, k.t).forEach((x, c) => expect(Math.abs(x - k.v[c]!)).toBeLessThan(t.prop === 'pos' ? 0.004 : 1.05));
  });
  it('Pflichtzeiten bekommen eine Haltung', () => { const f = keyPoses({ dur: 1, tracks: calm }, { ...o, must: [0.35, 0.62] }); for (const m of [0.35, 0.62]) expect(Math.min(...f.poses.map((p) => Math.abs(p - m)))).toBeLessThan(0.01); });
  it('ein unruhiger Knochen bekommt eigene Schlüssel, die anderen nicht', () => {
    const f = keyPoses({ dur: 1, tracks: [...calm, sample('handL', 'rot', (t) => [12 * Math.sin(t * 60), 0, 0])] }, { ...o, max: 6 }), of = (b: string) => f.tracks.find((t) => t.bone === b)!.keys.length; expect(of('handL')).toBeGreaterThan(f.poses.length); expect(of('head')).toBe(f.poses.length); expect(f.poses.length).toBeLessThanOrEqual(6); expect(f.worst.deg).toBeLessThan(1.01);
  });
  it('eine Schleife schließt sich, auch wenn die Abtastung die Ränder auslässt', () => {
    const t: Track = { bone: 'armR', prop: 'rot', keys: Array.from({ length: 50 }, (_, i) => { const x = 0.01 + (i / 49) * 0.97; return { t: x, v: [swing(x), 0, 0] }; }) }, f = keyPoses({ dur: 0.98, tracks: [t] }, { ...o, loop: true, dur: 1 }), k = f.tracks[0]!.keys; expect(k[0]!.t).toBe(0); expect(k.at(-1)!.t).toBe(1); expect(k.at(-1)!.v[0]).toBeCloseTo(k[0]!.v[0]!, 3); expect(f.worst.deg).toBeLessThan(1);
    const drift = keyPoses({ dur: 1, tracks: [sample('chest', 'rot', (x) => [swing(x) * 0.1 + 4 * x, 0, 0])] }, { ...o, loop: true }).tracks[0]!.keys; expect(drift.at(-1)!.v[0]).toBeCloseTo(drift[0]!.v[0]!, 3);
  });
  it('ganze Umdrehungen bleiben Umdrehungen', () => { const k = keyPoses({ dur: 1, tracks: [sample('hips', 'rot', (t) => [0, 360 * t, 0])] }, { ...o, loop: true }).tracks[0]!.keys; expect(k.at(-1)!.v[1]! - k[0]!.v[1]!).toBeCloseTo(360, 2); });
  it('zwei Achsen, die sich nahe der Senkrechten gegeneinander drehen, zählen als das, was zu sehen ist', () => { const f = keyPoses({ dur: 1, tracks: [sample('armR', 'rot', (t) => [89.5, 170 * t * t * t, 170 * t * t * t])] }, { ...o, max: 5 }); expect(f.worst.deg).toBeLessThan(1); expect(f.tracks[0]!.keys.length).toBeLessThan(7); });
  it('Sichtbarkeit springt, sie läuft nicht', () => { const f = keyPoses({ dur: 1, tracks: [...calm, sample('', 'visible', (t) => [t < 0.5 ? 1 : 0])] }, o), k = f.tracks.find((t) => t.prop === 'visible')!.keys; expect(k.map((x) => [x.v[0], x.e])).toEqual([[1, 'step'], [0, 'step']]); expect(k[1]!.t).toBeCloseTo(0.5); });
  it('nichts bewegt sich: Anfang und Ende genügen; eine einzelne Haltung bleibt, wie sie ist', () => { const f = keyPoses({ dur: 1, tracks: [calm[3]!] }, o); expect(f.poses).toEqual([0, 1]); const one = keyPoses({ dur: 1, tracks: [{ bone: 'a', prop: 'rot', keys: [{ t: 0, v: [1, 2, 3] }] }] }, o); expect(one.tracks[0]!.keys).toHaveLength(1); });
  it('lange Bewegungen (Filme) bleiben sparsam, und es wird in kleinen Schritten gerechnet', () => {
    const tracks = Array.from({ length: 12 }, (_, b) => sample(`b${b}`, 'rot', (t) => [30 * Math.sin(t * 1.3 + b), 12 * Math.sin(t * 0.7 + b * 2), 0], 24, 720)), g = fitting({ dur: 24, tracks }, { fps: 30, deg: 1.5, m: 0.01 }); let steps = 0, far = 0, was = performance.now(), r = g.next(); for (; !r.done; r = g.next()) { steps++; far = Math.max(far, performance.now() - was); was = performance.now(); }
    expect(steps).toBeGreaterThan(100); expect(far).toBeLessThan(400); const f = r.value; expect(f.worst.deg).toBeLessThan(1.51); expect(f.poses.length).toBeLessThan(60); expect(f.tracks.reduce((s, t) => s + t.keys.length, 0)).toBeLessThan(12 * 720 * 0.15);
  });
  it('das Ergebnis ist gültige Clipform', () => { for (const t of keyPoses({ dur: 1, tracks: calm }, o).tracks) expect(checkKeys(JSON.parse(JSON.stringify(t.keys)), 3, t.bone)).toEqual(t.keys); });
});
