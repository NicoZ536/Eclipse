import './packs.all';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type * as THREE from 'three';
import { PropsAhead, type PropsJob, type PropsWorker } from '../src/app/props';
import { buildPropsOf } from '../src/render/environment/propsOf';
import { THEMES } from '../src/render/environment/theme';
import { geoTables } from '../src/render/geo/tables';
import { gridOf } from '../src/render/environment/occluders';
import { planOf } from '../src/render/environment/cover';
import { createBorders } from '../src/render/environment/borders';
import { buildField } from '../src/render/environment/field';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { qualityFor } from '../src/render/quality';
import { clearPropCache, findDef, propCache, propGeometry, propShadow, propStages, propTwin } from '../src/render/props';
import { theWorld } from '../src/render/world';
import { adoptProps, PropsPacker, type PackedProp } from '../src/render/props/pack';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

const plain = (g: THREE.BufferGeometry) => ({ at: Object.entries(g.attributes).map(([n, a]) => [n, a.itemSize, a.normalized, (a as THREE.BufferAttribute).array]), index: g.index!.array, tables: geoTables.get(g) ?? {}, box: g.boundingBox, ball: g.boundingSphere });
await theWorld.whole(); // im Spiel kommt die Umgebung nach dem Titel
describe('Requisiten im Voraus', () => {
  it('kommen Byte für Byte so an, wie die Umgebung sie selbst baute, samt vereinfachter und Schattenfassung', () => {
    const map = generateLevel(spec('citadel', 3)); clearPropCache(); buildPropsOf({ ...map, props: map.props.slice(0, 60), interactables: map.interactables.slice(0, 4) }, { tier: 'medium', shadows: true, detail: 0.75 });
    const sent = structuredClone(new PropsPacker().next().props), keys = sent.map((p) => p.key); expect(keys.length).toBeGreaterThan(40); expect(keys.some((k) => k.includes('/i_'))).toBe(true);
    const gates = keys.filter((k) => k.includes('/tor_')); expect(gates.length).toBeGreaterThan(0); // Tore kommen mit
    clearPropCache(); adoptProps(sent); const got = new Map(keys.map((k) => [k, propCache.get(k)!])), t = THEMES.citadel; let plans = 0, grids = 0, twins = 0; const same = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => { const x = geoTables.get(a); if (x?.plan) { plans++; planOf(b); } if (x?.grid) { grids++; gridOf(b); } }; propCache.clear();
    buildPropsOf({ ...map, props: [], interactables: [] }, { tier: 'medium', shadows: true, detail: 0.75 }); for (const k of gates) { expect(propCache.get(k)).not.toBe(got.get(k)); expect(plain(got.get(k)!)).toEqual(plain(propCache.get(k)!)); } propCache.clear();
    for (const k of keys.filter((k) => !gates.includes(k)).filter((_, i) => i % 4 === 0)) {
      const [, kind, v] = k.split('/'), own = propGeometry(kind!, +v!, t), g = got.get(k)!; same(g, own); expect(plain(g)).toEqual(plain(own)); const more = sent.find((p) => p.key === k)!.more; const twin = more.find((m) => m[0] === 't'); if (twin) { twins++; expect(propTwin(g).index!.array).toBe(twin[1].index); expect(plain(propTwin(g))).toEqual(plain(propTwin(own))); } expect(more.some((m) => m[0].startsWith('n')), `${k}: Detailstufen`).toBe(true);
      const lod = propStages(g, 'medium'), shade = propShadow(g, 2); expect(lod.index!.array).toBe(more.find((m) => m[0].startsWith('n'))![1].index); const low = propStages(own, 'medium'); same(lod, low); expect(plain(lod)).toEqual(plain(low)); expect(plain(shade)).toEqual(plain(propShadow(own, 2)));
    } expect(plans).toBeGreaterThan(5); expect(grids).toBeGreaterThan(2); expect(twins).toBeGreaterThan(1); clearPropCache(); // auch Grundriss und Raumgitter
  });
  it('verwirft Fremdes beim Betreten, übersteht Fehler und lässt schon Gebautes in Ruhe', () => {
    clearPropCache(); const made: (PropsWorker & { over: boolean })[] = [], ahead = new PropsAhead(() => { const w = { over: false, onmessage: null, onerror: null, postMessage() {}, terminate() { w.over = true; } } as (typeof made)[number]; made.push(w); return w; });
    const job = (regionId: 'woods' | 'citadel') => ({ spec: { regionId }, q: { tier: 'medium', shadows: true, detail: 0.75 } }) as unknown as PropsJob, barrel = propGeometry('barrel', 0, THEMES.woods), list: PackedProp[] = structuredClone(new PropsPacker().next().props);
    ahead.build(job('woods')); ahead.build(job('citadel')); expect(made.length).toBe(1); made[0]!.onmessage!({ data: 'schluss' }); made[0]!.onmessage!({ data: list }); expect(made[0]!.over).toBe(true); expect(ahead.has('woods')).toBe(true);
    ahead.settle('woods'); expect(propGeometry('barrel', 0, THEMES.woods)).toBe(barrel); expect(ahead.has('woods')).toBe(false);
    ahead.wake(); expect(made.length).toBe(2); expect(ahead.busy, 'lädt nur schon').toBe(false); ahead.build(job('citadel')); expect(ahead.busy).toBe(true); made[1]!.onerror!(new Error('nicht geladen')); expect(ahead.off).toBe(true); ahead.build(job('citadel')); expect(made.length).toBe(2); clearPropCache();
  });
  it('nimmt beim Aufbruch, was schon angekommen ist, und liest vorher kein Paket', () => {
    clearPropCache(); const map = generateLevel(spec('woods', 4)), packer = new PropsPacker(), parcels: PackedProp[][] = []; let n = 0; buildPropsOf({ ...map, props: map.props.slice(0, 40), interactables: [] }, { tier: 'medium', shadows: true, detail: 0.75 }, () => { if (++n % 10 === 0) parcels.push(packer.next().props); }); parcels.push(packer.next().props);
    expect(parcels.length).toBeGreaterThan(3); const whole = new Map([...propCache].map(([k, g]) => [k, plain(g)])), keys = parcels.map((l) => l.map((p) => p.key)); expect(new Set(keys.flat()).size).toBe(whole.size); clearPropCache();
    let worker!: PropsWorker, read = 0; const ahead = new PropsAhead(() => (worker = { onmessage: null, onerror: null, postMessage() {}, terminate() {} })), post = (l: PackedProp[]) => { worker.onmessage!({ data: 'teil' }); worker.onmessage!({ get data() { read++; return l; } }); };
    ahead.build({ spec: spec('woods', 4), map: new ArrayBuffer(0), q: { tier: 'medium', shadows: true, detail: 0.75 } }); for (const l of parcels.slice(0, 2)) post(l); expect(read).toBe(0); expect(ahead.has('woods')).toBe(false); expect(ahead.busy).toBe(true); ahead.settle('woods'); expect(ahead.busy).toBe(false);
    expect([...propCache.keys()].sort()).toEqual([...new Set(keys.slice(0, 2).flat())].sort()); for (const [k, g] of propCache) expect(plain(g)).toEqual(whole.get(k)); clearPropCache();
  });
  it('zieht das am Portal gewählte Gebiet vor und hält höchstens die genannten', () => {
    const made: (PropsWorker & { over: boolean })[] = [], ahead = new PropsAhead(() => { const w = { over: false, onmessage: null, onerror: null, postMessage() {}, terminate() { w.over = true; } } as (typeof made)[number]; made.push(w); return w; }), job = (regionId: 'woods' | 'citadel' | 'ashlands') => ({ spec: { regionId }, q: { tier: 'medium', shadows: true, detail: 0.75 } }) as unknown as PropsJob, end = (w: PropsWorker) => { w.onmessage!({ data: 'schluss' }); w.onmessage!({ data: [] }); };
    ahead.focus(['woods', 'citadel']); ahead.build(job('woods')); ahead.focus(['woods', 'citadel']); expect(made[0]!.over).toBe(false); end(made[0]!); ahead.build(job('citadel')); ahead.focus(['ashlands', 'woods']); expect(made[1]!.over).toBe(true); expect(ahead.has('woods')).toBe(true);
    ahead.build(job('ashlands')); end(made[2]!); ahead.focus(['ashlands', 'citadel']); expect(ahead.has('woods')).toBe(false); expect(ahead.has('ashlands')).toBe(true);
  });
  it('kennt jedes Modell, das der Rand der Karte beim Betreten aufstellt, auch in der Dichte des Geräts', () => {
    for (const [region, detail] of [['hub', 0.75], ['woods', 0.75], ['woods', 0.55]] as const) {
      const map = generateLevel(spec(region, 7)), q = { ...qualityFor('medium'), detail }, small = { ...map, props: [] }; clearPropCache(); buildPropsOf(small, { tier: 'medium', shadows: false, detail }); const ready = new Set(propCache.keys()), kinds = new Set<string>(), theme = THEMES[region];
      const n = (k: string, v: number) => { const d = findDef(k)!; return `${region}/${k}/${((v % d.n) + d.n) % d.n}`; }; createBorders({ map: small, theme, field: buildField(small), q, place: (p: Placed) => { if (findDef(p.kind)) kinds.add(n(p.kind, p.variant)); }, light() {} } as unknown as EnvCtx);
      expect(kinds.size).toBeGreaterThan(20); expect([...kinds].filter((k) => !ready.has(k))).toEqual([]); expect(ready.has(`${region}/i_lore/0`)).toBe(true); expect(ready.has(`${region}/i_break/1`)).toBe(true);
    } clearPropCache();
  });
});
