import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type * as THREE from 'three';
import { PropsAhead, type PropsJob, type PropsWorker } from '../src/app/props';
import { buildPropsOf } from '../src/render/environment/propsOf';
import { THEMES } from '../src/render/environment/theme';
import { clearPropCache, propCache, propGeometry, propLod, propShadow } from '../src/render/props';
import { adoptProps, packProps, type PackedProp } from '../src/render/props/pack';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

const plain = (g: THREE.BufferGeometry) => ({ at: Object.entries(g.attributes).map(([n, a]) => [n, a.itemSize, a.normalized, (a as THREE.BufferAttribute).array]), index: g.index!.array, box: g.boundingBox, ball: g.boundingSphere });
describe('Requisiten im Voraus', () => {
  it('kommen Byte für Byte so an, wie die Umgebung sie selbst baute, samt vereinfachter und Schattenfassung', () => {
    const map = generateLevel(spec('citadel', 3)); clearPropCache(); buildPropsOf({ ...map, props: map.props.slice(0, 60), interactables: map.interactables.slice(0, 4) }, { tier: 'medium', shadows: true });
    const sent = structuredClone(packProps().props), keys = sent.map((p) => p.key); expect(keys.length).toBeGreaterThan(40); expect(keys.some((k) => k.includes('/i_'))).toBe(true);
    clearPropCache(); adoptProps(sent); const got = new Map(keys.map((k) => [k, propCache.get(k)!])), t = THEMES.citadel; propCache.clear();
    for (const k of keys.filter((_, i) => i % 4 === 0)) {
      const [, kind, v] = k.split('/'), own = propGeometry(kind!, +v!, t), g = got.get(k)!; expect(plain(g)).toEqual(plain(own)); const more = sent.find((p) => p.key === k)!.more; if (!more.length) continue;
      const lod = propLod(g, 0.09), shade = propShadow(g, 2); expect(lod.index!.array).toBe(more.find((m) => m[0] === 'd0.09')![1].index); expect(plain(lod)).toEqual(plain(propLod(own, 0.09))); expect(plain(shade)).toEqual(plain(propShadow(own, 2)));
    } clearPropCache();
  });
  it('verwirft Fremdes beim Betreten, übersteht Fehler und lässt schon Gebautes in Ruhe', () => {
    clearPropCache(); const made: (PropsWorker & { over: boolean })[] = [], ahead = new PropsAhead(() => { const w = { over: false, onmessage: null, onerror: null, postMessage() {}, terminate() { w.over = true; } } as (typeof made)[number]; made.push(w); return w; });
    const job = (regionId: 'woods' | 'citadel') => ({ map: { regionId }, q: { tier: 'medium', shadows: true } }) as unknown as PropsJob, barrel = propGeometry('barrel', 0, THEMES.woods), list: PackedProp[] = structuredClone(packProps().props);
    ahead.build(job('woods')); ahead.build(job('citadel')); expect(made.length).toBe(1); made[0]!.onmessage!({ data: list }); expect(made[0]!.over).toBe(true); expect(ahead.has('woods')).toBe(true);
    ahead.settle('woods'); expect(propGeometry('barrel', 0, THEMES.woods)).toBe(barrel); expect(ahead.has('woods')).toBe(false);
    ahead.build(job('citadel')); made[1]!.onerror!(new Error('nicht geladen')); expect(ahead.off).toBe(true); ahead.build(job('citadel')); expect(made.length).toBe(2); clearPropCache();
  });
});
