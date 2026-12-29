/** Gleiche Dinge eines Stapels gehen als Exemplare eines Abschnitts hinüber: Es fehlt keines, und der Shader findet über die Nummerntafel genau die Dinge des Abschnitts. */
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { installDrawRuns, listRuns, runs, runsOf } from '../src/render/core/drawRuns';

interface Raw { _multiDrawCount: number; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _indirectTexture: THREE.DataTexture }
const stack = (n: number) => { const a = new THREE.BoxGeometry(), b = new THREE.ConeGeometry(1, 1, 5), m = new THREE.BatchedMesh(n, 200, 400, new THREE.MeshBasicMaterial()), ids = [m.addGeometry(a), m.addGeometry(b)]; m.sortObjects = m.perObjectFrustumCulled = false; for (let i = 0; i < n; i++) { m.addInstance(ids[(i * 7) % 3 ? 0 : 1]!); m.setVisibleAt(i, i % 5 !== 2); } return m; };
/** dieselbe Rechnung wie im Shader (batching_pars_vertex) */
const lookup = (m: THREE.BatchedMesh, draw: number, instance: number) => { const ids = (m as unknown as Raw)._indirectTexture.image.data as unknown as Uint32Array, e = ids[draw]!; return e > 65535 ? ids[(e >>> 16) - 1 + instance]! & 65535 : e; };

describe('Gleiche Dinge in einem Befehl', () => {
  beforeEach(() => { runs.on = true; }); afterEach(() => { runs.on = false; });
  it('zeichnet jedes sichtbare Ding genau einmal mit seiner eigenen Dreiecksliste', () => {
    const m = stack(97), raw = m as unknown as Raw; expect(listRuns(m)).toBe(true); const list = runsOf(m); expect(list).toHaveLength(2); const seen: number[] = [];
    list.forEach(({ start, count, ids }, r) => { ids.forEach((id, i) => { expect(lookup(m, r, i)).toBe(id); seen.push(id); const g = m.getGeometryRangeAt(m.getGeometryIdAt(id))!; expect([start, count]).toEqual([g.start, g.count]); }); });
    expect(seen.sort((a, b) => a - b)).toEqual(Array.from({ length: 97 }, (_, i) => i).filter((i) => i % 5 !== 2)); expect(raw._multiDrawCount).toBe(2);
  });
  it('schreibt die Tafel nur bei neuer Auswahl', () => {
    const m = stack(20), t = (m as unknown as Raw)._indirectTexture; listRuns(m); const v = t.version; listRuns(m); expect(t.version).toBe(v); m.setVisibleAt(0, false); listRuns(m); expect(t.version).toBeGreaterThan(v); expect(runsOf(m).flatMap((r) => r.ids)).not.toContain(0);
  });
  it('kommt mit einem leeren und einem einzelnen Ding zurecht', () => {
    const m = stack(3); for (let i = 0; i < 3; i++) m.setVisibleAt(i, false); listRuns(m); expect(runsOf(m)).toEqual([]); m.setVisibleAt(2, true); listRuns(m); expect(runsOf(m).map((r) => r.ids)).toEqual([[2]]); expect(lookup(m, 0, 0)).toBe(2);
  });
  it('ruft mit Exemplaren auf, zählt alle Dreiecke und lässt fremde Stapel, wie sie sind', () => {
    const calls: string[] = [], ext = { multiDrawElementsWEBGL: () => { calls.push('einzeln'); }, multiDrawElementsInstancedWEBGL: (_m: number, _c: Int32Array, _o: number, _t: number, _s: Int32Array, _p: number, times: Int32Array, _q: number, n: number) => { calls.push(`${n}:${times.slice(0, n).reduce((a, b) => a + b, 0)}`); } };
    let first = 0; const gl = { info: { render: { triangles: 0 } }, extensions: { has: () => true, get: () => ext }, getContext: () => ({ getExtension: () => ({ FIRST_VERTEX_CONVENTION_WEBGL: 7, provokingVertexWEBGL: (m: number) => { first = m; } }) }) } as unknown as THREE.WebGLRenderer; installDrawRuns(gl); expect(first).toBe(7);
    const m = stack(30), raw = m as unknown as Raw; listRuns(m); const call = ext.multiDrawElementsWEBGL as unknown as (...a: unknown[]) => void; call(4, raw._multiDrawCounts, 0, 5125, raw._multiDrawStarts, 0, raw._multiDrawCount); expect(calls).toEqual(['2:24']);
    let all = 0, once = 0; for (const r of runsOf(m)) { all += (r.count * r.ids.length) / 3; once += r.count / 3; } expect(gl.info.render.triangles).toBe(all - once); call(4, new Int32Array(1), 0, 5125, new Int32Array(1), 0, 1); expect(calls.at(-1)).toBe('einzeln');
  });
  it('bleibt ohne die Erweiterung bei der gewöhnlichen Liste', () => { installDrawRuns({ extensions: { has: () => false }, getContext: () => ({ getExtension: () => null }) } as unknown as THREE.WebGLRenderer); expect(runs.on).toBe(false); expect(listRuns(stack(4))).toBe(false); });
});
