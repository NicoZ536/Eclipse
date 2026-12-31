/** Requisiten aus dem Vorrat des Helfers und aus Modelldateien: Zahl für Zahl dieselben, die die Seite selbst baute. */
import './packs.all';
import './modelle.dateien';
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/sim/content';
import { PropsAhead, type PropsJob, type PropsWorker } from '../src/app/props';
import { areaOf } from '../src/app/propsJob';
import { PropStore, putTogether, standOf, takeApart } from '../src/app/propStore';
import * as files from '../src/render/environment/propsFiles';
import { buildPropsOf, propTasks } from '../src/render/environment/propsOf';
import { itemsOf } from '../src/render/environment/propsFiles';
import { themeOf } from '../src/render/environment/theme';
import { finishSteps } from '../src/render/figures/core/tables';
import { loadAllImported } from '../src/render/imported';
import { clearPropCache, importedProps, propCache, shelf } from '../src/render/props';
import { adoptProps, packedProps, type PackedProp } from '../src/render/props/pack';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

const q = { tier: 'medium', shadows: true, detail: 0.75 } as const;
/** Schreiben scheitert beim Abschluss, wie bei vollem Speicher */ memoryDb.full = false;
/** ohne die Reihenfolge der Nebenmodelle, die hängt daran, wer zuerst fragte */ const plain = (l: Iterable<PackedProp>) => Object.fromEntries([...l].map((p) => [p.key, { ...p, more: Object.fromEntries(p.more) }]));
/** kleine Datenbank im Speicher, gerade so viel, wie der Vorrat benutzt */
function memoryDb(fail = false) {
  const rows = new Map<string, { key: unknown[]; v: unknown }>(), order = (a: unknown, b: unknown): number => { if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.max(a.length, b.length); i++) { if (i >= a.length) return -1; if (i >= b.length) return 1; const o = order(a[i], b[i]); if (o) return o; } return 0; } if (Array.isArray(a)) return 1; if (Array.isArray(b)) return -1; return (a as string) < (b as string) ? -1 : a === b ? 0 : 1; };
  const reply = (run: () => unknown) => { const r: { onsuccess?: () => void; onerror?: () => void; result?: unknown } = {}; queueMicrotask(() => { if (fail) return r.onerror?.(); r.result = run(); r.onsuccess?.(); }); return r; }, sorted = () => [...rows.values()].sort((a, b) => order(a.key, b.key)), within = (k: unknown[], [lo, hi]: [unknown[], unknown[]]) => order(k, lo) >= 0 && order(k, hi) <= 0;
  const store = { getAll: (r: [unknown[], unknown[]]) => reply(() => sorted().filter((x) => within(x.key, r)).map((x) => structuredClone(x.v))), getAllKeys: () => reply(() => sorted().map((x) => x.key)), put: (v: unknown, key: unknown[]) => reply(() => { rows.set(JSON.stringify(key), { key, v: structuredClone(v) }); }), clear: () => reply(() => { rows.clear(); }), delete: (k: unknown[]) => reply(() => { for (const [id, x] of rows) if (Array.isArray(k[0]) ? within(x.key, k as never) : id === JSON.stringify(k)) rows.delete(id); }) };
  const db = { createObjectStore() {}, transaction: (_n: string, mode?: string) => {
    const was = new Map(rows); let wrote = false; const t: { objectStore(): object; oncomplete?: () => void; onabort?: () => void; error?: Error } = { objectStore: () => ({ ...store, put: (v: unknown, key: unknown[]) => { wrote = true; return store.put(v, key); } }) };
    setTimeout(() => { if (memoryDb.full && mode === 'readwrite' && wrote) { rows.clear(); for (const [k, v] of was) rows.set(k, v); t.error = new Error('QuotaExceededError'); t.onabort?.(); } else t.oncomplete?.(); }, 5); return t; } };
  Object.assign(globalThis, { IDBKeyRange: { bound: (a: unknown[], b: unknown[]) => [a, b] }, indexedDB: { open: () => { const r = reply(() => db); return r; } } }); return rows;
}
beforeAll(async () => { await loadAllImported(); }, 60_000);

describe('Vorrat an Requisiten', () => {
  const map = generateLevel(spec('hub', 7)); let whole: Record<string, unknown>;
  it('einzelne Stücke Arbeit ergeben in jeder Reihenfolge dieselben Netze wie am Stück, samt denen aus Modelldateien', () => {
    clearPropCache(); buildPropsOf(map, q); whole = plain(packedProps()); expect(Object.keys(whole).filter((k) => k.includes('#')).length).toBeGreaterThan(10);
    for (const back of [false, true]) {
      clearPropCache(); const { tasks, rest } = propTasks(map, q, files); expect(tasks.length).toBeGreaterThan(100); expect(propCache.size, 'die Liste selbst baut nichts').toBe(0); for (const t of back ? tasks.reverse() : tasks) { finishSteps(files.readFiles(t.names)); t.build(); } rest(); const got = plain(packedProps());
      for (const [k, p] of Object.entries(whole)) expect(got[k], k).toMatchObject({ ...(p as object) }); // dazu kommen nur Baupläne vom Rand
      expect(Object.keys(got).filter((k) => !(k in whole)).every((k) => !k.includes('#'))).toBe(true);
    } clearPropCache();
  }, 60_000);
  it('Dinge, deren Datei nur der Rand braucht, kommen auch als Bauplan: Beim ersten Besuch misst er daran', () => {
    clearPropCache(); const woods = generateLevel(spec('woods', 4)), theme = themeOf(woods), own = new Set(itemsOf(woods, theme).flatMap((l) => files.filesFor(l, theme))), { tasks } = propTasks(woods, q, files), rim = tasks.filter((t) => t.names.some((n) => !own.has(n))); expect(rim.length).toBeGreaterThan(0);
    for (const t of rim) { const plan = tasks[tasks.indexOf(t) - 1]!; expect(plan.names).toEqual([]); plan.build(); const [key] = [...propCache.keys()].slice(-1); expect(key).not.toContain('#'); } expect(importedProps.of, 'danach gelten die Dateien wieder').not.toBeNull(); clearPropCache();
  });
  it('legt ab und gibt Byte für Byte zurück, nur für diesen Programmstand', async () => {
    const rows = memoryDb(); clearPropCache(); const read = new Set(propTasks(map, q, files).tasks.flatMap((t) => t.names)); finishSteps(files.readFiles([...read])); buildPropsOf({ ...map, props: map.props.slice(0, 80), interactables: [] }, q); const all = packedProps(), had = plain(structuredClone(all)), a = (await PropStore.open('stand--1'))!; await a.write('hub|medium', all.slice(0, 50), all, 0); await a.write('hub|medium', all.slice(50), all, 50); expect(rows.size).toBeGreaterThan(1);
    const got = await a.read('hub|medium'); expect(plain([...got.values()].map((s) => s.get()))).toEqual(had); expect((await a.read('woods|medium')).size).toBe(0); expect([...got].filter(([k, s]) => read.has(k.split('#')[1] ?? '') && s.keeps === undefined).map(([k]) => k), 'was die Seite über gelesene Dateien wissen muss').toEqual([]);
    clearPropCache(); shelf.take = (k) => { const s = got.get(k); return s ? adoptProps([s.get()])! : null; }; try { buildPropsOf({ ...map, props: map.props.slice(0, 80), interactables: [] }, q); expect(plain(packedProps())).toEqual(had); } finally { shelf.take = null; clearPropCache(); }
    const b = (await PropStore.open('stand--2'))!; expect((await b.read('hub|medium')).size).toBe(0); await b.write('hub|medium', all.slice(0, 3), all, 0); expect((await a.read('hub|medium')).size, 'Fremdes ist weg').toBe(0);
    for (const r of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'mistsea']) { await b.write(`${r}|medium`, all.slice(0, 2), all, 0); await new Promise((ok) => setTimeout(ok, 3)); } expect([...new Set([...rows.values()].map((r) => r.key[1]))].sort()).toEqual(['ashlands|medium', 'citadel|medium', 'hub|medium', 'mistsea|medium', 'sanctum|medium']);
    await b.write('hub|medium', all.slice(3, 5), all.slice(0, 5), 5000); expect((await b.read('hub|medium')).size, 'übervoll: beginnt mit dieser Karte neu').toBe(5);
  }, 60_000);
  it('ist der Platz knapp oder bricht das Schreiben mittendrin ab, geht der Vorrat und der Spielstand bleibt', async () => {
    const own = Object.getOwnPropertyDescriptor(globalThis, 'navigator')!, room = (quota: number, usage: number) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { storage: { estimate: async () => ({ quota, usage }) } } }); clearPropCache(); buildPropsOf({ ...map, props: map.props.slice(0, 20), interactables: [] }, q); const all = packedProps();
    try {
      const rows = memoryDb(), s = (await PropStore.open('stand--1'))!; room(1e9, 0); await s.write('hub|medium', all.slice(0, 5), all, 0); expect(rows.size).toBe(1); room(1e9, 9.5e8); await expect(s.write('woods|medium', all, all, 0)).rejects.toThrow('Platz'); expect(rows.size, 'macht Platz').toBe(0);
      room(1e9, 0); await s.write('hub|medium', all.slice(0, 5), all, 0); expect(rows.size).toBe(1); memoryDb.full = true; await expect(s.write('woods|medium', all, all, 0)).rejects.toThrow('Quota'); memoryDb.full = false; expect(rows.size).toBe(0); expect((await s.read('hub|medium')).size).toBe(0);
    } finally { memoryDb.full = false; Object.defineProperty(globalThis, 'navigator', own); clearPropCache(); }
  });
  it('antwortet die Datenbank nie, wartet niemand auf sie', async () => { Object.assign(globalThis, { indexedDB: { open: () => ({}) } }); const from = performance.now(); expect(await PropStore.open('stand--1')).toBeNull(); expect(performance.now() - from).toBeLessThan(4000); });
  it('jede Farbwelt hat ihr eigenes Fach', () => {
    const worlds = [spec('hub', 1), { ...spec('hub', 1), dawn: true as const }, spec('woods', 1), { ...spec('woods', 1), scene: 'prolog' as const }, spec('mistsea', 1)], areas = worlds.map((s) => areaOf(s, q)); expect(new Set(areas).size).toBe(new Set(worlds.map(themeOf)).size); expect(new Set(areas).size).toBe(worlds.length);
    expect(areaOf(spec('hub', 1), { ...q, tier: 'low' })).not.toBe(areas[0]); expect(areaOf(spec('hub', 9), q), 'der Startwert zählt nicht').toBe(areas[0]);
  });
  it('ohne Datenbank, ohne Programmstand oder mit kaputter Lieferung wird einfach gebaut', async () => {
    expect(standOf('http://x/assets/kern-B-7E4_r8.js')).toBe('B-7E4_r8'); expect(standOf('http://x/src/app/propStore.ts')).toBe(''); expect(await PropStore.open('')).toBeNull(); memoryDb(true); expect(await PropStore.open('stand--1')).toBeNull();
    const rows = memoryDb(), s = (await PropStore.open('stand--1'))!; clearPropCache(); buildPropsOf({ ...map, props: map.props.slice(0, 5), interactables: [] }, q); await s.write('hub|medium', packedProps().slice(0, 5), [], 0); (([...rows.values()][0]!.v as { data: Uint8Array }).data).fill(7); expect((await s.read('hub|medium')).size).toBe(0); clearPropCache();
  });
  it('zerlegt nur Bekanntes und lässt geteilte Felder geteilt', () => {
    const f = new Float32Array([1, 2, 3]), { list, bytes, views } = takeApart({ a: f, b: [f, 'x', null, 4], c: new Uint8Array([9]) }), all = new Uint8Array(bytes); expect(views.length).toBe(2); for (const [v, at] of views) all.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), at);
    const got = putTogether<{ a: Float32Array; b: unknown[]; c: Uint8Array }>(list, all.buffer); expect(got).toEqual({ a: f, b: [f, 'x', null, 4], c: new Uint8Array([9]) }); expect(got.b[0]).toBe(got.a); expect(() => takeApart(new Float64Array(1))).toThrow('Vorrat');
  });
  it('die Seite wartet nur auf einen Helfer, der das Gebiet kennt, und lässt ihn danach fertig ablegen', () => {
    const made: (PropsWorker & { over: boolean })[] = [], ahead = new PropsAhead(() => { const w = { over: false, onmessage: null, onerror: null, postMessage() {}, terminate() { w.over = true; } } as (typeof made)[number]; made.push(w); return w; }), job = (regionId: 'woods' | 'citadel', keep = true) => ({ spec: { regionId }, q, keep }) as unknown as PropsJob, tell = (i: number, ...l: (string | object[])[]) => { for (const data of l) made[i]!.onmessage?.({ data } as never); };
    ahead.build(job('woods')); expect(ahead.rich('woods'), 'noch keine Antwort').toBe(true); expect(ahead.rich('citadel')).toBe(false); tell(0, 'leer'); expect(ahead.rich('woods')).toBe(false); tell(0, 'teil', [], 'ablage', []); expect([ahead.has('woods'), ahead.busy, made[0]!.over]).toEqual([true, false, false]); expect(ahead.storing).toBe(true); tell(0, 'fertig'); expect(made[0]!.over).toBe(true); expect(ahead.storing).toBe(false);
    ahead.build(job('citadel')); tell(1, 'vorrat'); expect(ahead.rich('citadel')).toBe(true); tell(1, 'ablage', []); expect(ahead.rich('citadel')).toBe(false); expect(made[1]!.over).toBe(false); ahead.stop(); expect(made[1]!.over, 'beim Aufbruch endet auch das Ablegen').toBe(true);
    const plainOne = new PropsAhead(() => made[0]!); plainOne.build(job('woods', false)); expect(plainOne.rich('woods')).toBe(false);
  });
});
