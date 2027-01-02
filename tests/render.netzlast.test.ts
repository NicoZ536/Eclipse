/** Weniger Dreiecke, gleiches Bild: Was am Bildrand oder im Schattennetz wegfällt, darf nirgends fehlen. */
import './packs.all';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment/borders';
import { listRuns, runs, runsOf } from '../src/render/core/drawRuns';
import { createWorldUniforms } from '../src/render/core/world';
import { reach, trimming } from '../src/render/environment/clumps';
import { buildField } from '../src/render/environment/field';
import { Occluders } from '../src/render/environment/occluders';
import { createPropField } from '../src/render/environment/propField';
import type { Sieve } from '../src/render/environment/sieve';
import { onPath, sunPath } from '../src/render/environment/sunrise';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { litTriangles } from '../src/render/geo/lit';
import { collapseSteps } from '../src/render/geo/collapse';
import { weldSame } from '../src/render/geo/weld';
import { FxPool } from '../src/render/fx/pool';
import { finishSteps } from '../src/render/figures/core/tables';
import { propGeometry, propShadow } from '../src/render/props';
import { generateLevel } from '../src/sim/world/generator';

const look = (x: number, z: number, d = 21, aspect = 852 / 393) => { const c = new THREE.PerspectiveCamera(35, aspect, 1, 160), k = Math.cos(0.96) * d * Math.SQRT1_2; c.position.set(x + k, Math.sin(0.96) * d, z + k); c.lookAt(x, 0.7, z); c.updateMatrixWorld(); return c; };
const world = (regionId: 'woods' | 'valtheris') => {
  const map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), root = new THREE.Group(), u = createWorldUniforms(), theme = THEMES[regionId]; u.uMoon.value.copy(sunPath(map, theme)[0]!);
  const ctx = { root, map, field: buildField(map), theme, q: { tier: 'medium', detail: 0.75, shadows: true, viewDistance: 60 }, u, occluders: new Occluders(), material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx, mod = createPropField(ctx, map.props as Placed[]), stacks = root.children.filter((o) => (o as THREE.BatchedMesh).isBatchedMesh) as THREE.BatchedMesh[];
  return { map, u, mod, main: stacks.filter((m) => !m.castShadow), dark: stacks.find((m) => m.castShadow)! };
};
const whole = (m: THREE.BatchedMesh, id: number) => m.getGeometryRangeAt(m.getGeometryIdAt(id))! as unknown as { start: number; count: number };
beforeAll(() => { runs.on = true; }); afterAll(() => { runs.on = false; });

describe('Klumpen am Bildrand', () => {
  for (const region of ['woods', 'valtheris'] as const) it(`${region}: beim Laufen fehlt kein Dreieck im Bild, und es wird weniger gezeichnet`, () => {
    const { map, mod, main } = world(region), f = new THREE.Vector3(), M = new THREE.Matrix4(), PV = new THREE.Matrix4(), fr = new THREE.Frustum(); let drawn = 0, full = 0, cut = 0, checked = 0;
    for (const r of map.rooms.slice(0, 5)) for (let i = 0; i < 24; i++) {
      // kleine Schritte: So gilt ein Zuschnitt auch über mehrere Bilder
      f.set(r.x + i * 0.09, 0, r.z - i * 0.05); const cam = look(f.x, f.z, 21 + Math.sin(i * 0.3)); mod.update!(0.016, f, null, cam); fr.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const m of main) {
        (m.userData.sieve as Sieve).look(cam); listRuns(m); const pos = m.geometry.attributes.position!, mid = m.geometry.attributes.aMid!, far = m.geometry.attributes.aFar!, ix = m.geometry.index!, parts = new Map<number, [number, number][]>();
        for (const { start, count, ids } of runsOf(m)) for (const id of ids) { const l = parts.get(id); if (l) l.push([start, count]); else parts.set(id, [[start, count]]); }
        for (const [id, list] of parts) {
          const g = whole(m, id), sum = list.reduce((a, [, n]) => a + n, 0); drawn += sum; full += g.count; expect(sum).toBeLessThanOrEqual(g.count); if (sum === g.count) continue; cut++; m.getMatrixAt(id, M);
          for (let k = g.start; k < g.start + g.count; k += 3) {
            if (list.some(([a, n]) => k >= a && k < a + n)) continue; checked++; // ausgelassen: weder fein noch in einer der gröberen Formen im Bild
            for (let s = 0; s < 3; s++) {
              const corners = [0, 1, 2].map((e) => { const v = ix.getX(k + e), q = new THREE.Vector3().fromBufferAttribute(s ? mid : pos, v); if (s) { if (s > 1) q.set(q.x + far.getX(v), q.y + far.getY(v), q.z + far.getZ(v)); q.multiplyScalar(0.002); } return q.applyMatrix4(M); });
              if (!fr.planes.slice(0, 4).some((p) => corners.every((q) => p.distanceToPoint(q) < 0))) throw new Error(`${m.userData.kinds[id]} ${id}: Dreieck ${k / 3} fehlt im Bild (Stufe ${s})`);
            }
          }
        }
      }
    }
    expect(cut).toBeGreaterThan(50); expect(checked).toBeGreaterThan(10000); expect(drawn / full).toBeLessThan(0.99); mod.dispose();
  });
  it('der Schalter der Laufprobe zeichnet jedes Ding ganz und danach wieder zugeschnitten, auch ohne Kamerabewegung', () => {
    const { map, mod, main } = world('woods'), r = map.rooms[1]!, f = new THREE.Vector3(r.x, 0, r.z), cam = look(f.x, f.z, 21), trimmed = () => { mod.update!(0.016, f, null, cam); let n = 0; for (const m of main) { (m.userData.sieve as Sieve).look(cam); for (const k of (m.userData.spans as { n: Uint8Array }).n) if (k) n++; } return n; };
    const before = trimmed(); expect(before).toBeGreaterThan(0); try { trimming.off = true; expect(trimmed()).toBe(0); } finally { trimming.off = false; } expect(trimmed()).toBe(before); mod.dispose();
  });
  it('die Hülle reicht in jede Richtung mindestens so weit wie ihre Punkte', () => {
    let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; for (let n = 0; n < 2000; n++) { const P = Array.from({ length: 6 }, () => [rnd() * 4 - 1, rnd() * 4 - 3] as const), hull = Array.from({ length: 16 }, (_, i) => Math.max(...P.map(([x, z]) => x * Math.sin((i / 8) * Math.PI) + z * Math.cos((i / 8) * Math.PI)))), a = rnd() * 7, l = rnd() * 2, u = Math.sin(a) * l, w = Math.cos(a) * l; expect(reach(hull, 0, u, w)).toBeGreaterThanOrEqual(Math.max(...P.map(([x, z]) => x * u + z * w)) - 1e-9); }
  });
});

/** Tiefenbild der Dreiecke `list` aus Richtung d, 33 Punkte je Meter wie die Schattenkarte */
function depthOf(g: THREE.BufferGeometry, list: Iterable<number>, d: THREE.Vector3): Map<number, number> {
  const P = g.attributes.position!.array, I = g.index!.array, u = new THREE.Vector3(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u), R = 33, out = new Map<number, number>(), c = [0, 1, 2].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], q = new THREE.Vector3();
  for (const t of list) {
    c.forEach((e, k) => { q.fromArray(P, I[t * 3 + k]! * 3); e.set(q.dot(u) * R, q.dot(v) * R, q.dot(d)); }); const [a, b, e] = c, A = (b.x - a.x) * (e.y - a.y) - (e.x - a.x) * (b.y - a.y); if (Math.abs(A) < 1e-9) continue;
    for (let y = Math.floor(Math.min(a.y, b.y, e.y)); y <= Math.max(a.y, b.y, e.y); y++) for (let x = Math.floor(Math.min(a.x, b.x, e.x)); x <= Math.max(a.x, b.x, e.x); x++) { const X = x + 0.5, Y = y + 0.5, i = ((b.x - X) * (e.y - Y) - (e.x - X) * (b.y - Y)) / A, j = ((e.x - X) * (a.y - Y) - (a.x - X) * (e.y - Y)) / A, k = 1 - i - j; if (i < 0 || j < 0 || k < 0) continue; const z = i * a.z + j * b.z + k * e.z, at = y * 4096 + x; if (!(out.get(at)! >= z)) out.set(at, z); }
  } return out;
}
describe('Schatten der Requisiten', () => {
  it('ohne die Flächen hinter den beschienenen bleibt die Schattenkarte dieselbe', () => {
    const t = THEMES.woods; let px = 0, off = 0, all = 0, kept = 0;
    for (const kind of ['tree_pine', 'tree_twisted', 'barrel', 'crate', 'reeds', 'stump', 'tree_dead', 'bridge_rail'] as const) { const g = propShadow(propGeometry(kind, 0, t), 2), n = g.index!.count / 3; for (let i = 0; i < 6; i++) { const d = new THREE.Vector3(Math.sin(i * 1.1) * 0.64, 0.77, Math.cos(i * 1.1) * 0.64).normalize(), lit = litTriangles(g, [d]), A = depthOf(g, Array.from({ length: n }, (_, k) => k), d), B = depthOf(g, lit, d); all += n; kept += lit.length; for (const [k, z] of A) { px++; if (!(Math.abs((B.get(k) ?? -1e9) - z) < 0.03)) off++; } } }
    expect(off / px).toBeLessThan(0.001); expect(kept / all).toBeLessThan(0.7);
  });
  it('gelten nur, solange die Sonne dort steht, wofür sie gerechnet sind', () => {
    const { map, u, mod, dark } = world('woods'), f = new THREE.Vector3(map.spawn.x, 0, map.spawn.z), cam = look(f.x, f.z), count = () => { let n = 0; for (let i = 0; i < dark.instanceCount; i++) n += whole(dark, i).count; return n; }, before = count();
    mod.update!(0.016, f, null, cam); expect(count()).toBe(before); u.uMoon.value.set(0.3, 0.9, 0.3).normalize(); mod.update!(0.016, f, null, cam); const after = count(); expect(before / after).toBeLessThan(0.7); mod.dispose();
  });
  it('wandert die Sonne am Morgen, gelten sie für ihren ganzen Weg', () => {
    const t = THEMES.morningland, path = sunPath({ regionId: 'morningland' }, t); expect(path.length).toBeGreaterThan(1); for (let el = 31; el <= 50; el += 0.25) { const e = (el / 180) * Math.PI; expect(onPath(path, new THREE.Vector3(-Math.cos(e), Math.sin(e), 0)), `${el}°`).toBe(true); } expect(sunPath({ regionId: 'woods' }, THEMES.woods)).toHaveLength(1);
  });
});

describe('Zusammenziehen', () => {
  const run = (g: THREE.BufferGeometry, limit: number) => { const P = Float64Array.from(g.attributes.position!.array), list = Int32Array.from(g.index!.array), n = finishSteps(collapseSteps(list, list.length, P, () => 0, limit, (v, x, y, z) => { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; })); return { P, list: list.subarray(0, n) }; };
  const ball = () => { const s = new THREE.SphereGeometry(1, 48, 32), key = new Map<string, number>(), P: number[] = [], I: number[] = [], at = s.attributes.position!; for (let i = 0; i < s.index!.count; i++) { const v = s.index!.getX(i), k = [at.getX(v), at.getY(v), at.getZ(v)].map((x) => x.toFixed(5)).join(); let q = key.get(k); if (q === undefined) { key.set(k, (q = P.length / 3)); P.push(at.getX(v), at.getY(v), at.getZ(v)); } I.push(q); } const L: number[] = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) L.push(I[i]!, I[i + 1]!, I[i + 2]!); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(L); return g; };
  it('spart auf Rundem viele Dreiecke, ohne es schmaler zu machen', () => {
    const g = ball(), { P, list } = run(g, 0.01); expect(list.length).toBeLessThan(g.index!.count * 0.35); let least = 9, most = 0; for (const v of list) { const r = Math.hypot(P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!); least = Math.min(least, r); most = Math.max(most, r); } expect(least).toBeGreaterThan(0.97); expect(most).toBeLessThan(1.05);
  });
  it('kürzt keine Spitze', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.03, 0, 0, -0.03, 0, 0.02, 0, 0, -0.03, 0.015, 0.5, 0, -0.015, 0.5, 0.01, 0, 0.5, -0.015, 0, 1, 0], 3)); g.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 2, 5, 0, 0, 5, 3, 3, 6, 4, 4, 6, 5, 5, 6, 3]); const { P, list } = run(g, 0.02); expect(Math.max(...Array.from(list, (v) => P[v * 3 + 1]!))).toBeGreaterThan(0.95); });
});

describe('Gleiche Punkte', () => {
  it('fallen zusammen, und jede Ecke jedes Dreiecks trägt noch dieselben Werte', () => {
    const g = new THREE.BoxGeometry(1, 2, 3, 2, 2, 2).toNonIndexed(); g.setIndex(Array.from({ length: g.attributes.position!.count }, (_, i) => i)); const corners = () => Array.from(g.index!.array, (v) => ['position', 'normal', 'uv'].map((k) => { const a = g.attributes[k]!; return Array.from({ length: a.itemSize }, (_, c) => a.getComponent(v, c)).join(); }).join('|')), before = corners(), n = g.attributes.position!.count;
    weldSame(g); expect(corners()).toEqual(before); expect(g.attributes.position!.count).toBe(6 * 9); expect(n).toBe(6 * 8 * 3);
  });
});

describe('Erloschene Effekte', () => {
  it('rücken auf: Alles Lebende steht weiter da, in derselben Reihenfolge, auch auf der Grafikkarte, und Totes wird selten gezeichnet', () => {
    const HELD = 2, pool = new FxPool(new THREE.Scene(), new THREE.IcosahedronGeometry(1, 0).toNonIndexed().setIndex(Array.from({ length: 60 }, (_, i) => i)), new THREE.MeshBasicMaterial(), 170, 4, ['a0'], 1, HELD), buf = (pool as unknown as { buf: THREE.InstancedInterleavedBuffer }).buf, card = new Float32Array(buf.array.length); let seed = 9, drawn = 0, lived = 0, nr = 1, order: number[] = []; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, alive = new Map<number, number>();
    for (let t = 1; t < 400; t++) {
      const now = t / 30; if (rnd() < 0.5) for (let i = 0; i < 6; i++) { const o = pool.next(now + 0.2 + rnd() * 1.6); pool.data[o] = nr; alive.set(nr, NaN); nr++; }
      const until = (pool as unknown as { until: Float32Array }).until; for (let i = HELD; i < 170; i++) { const id = pool.data[i * 4]!; if (Number.isNaN(alive.get(id))) alive.set(id, until[i]!); }
      pool.flush(now); for (const r of buf.updateRanges) card.set(buf.array.subarray(r.start, r.start + r.count), r.start); buf.updateRanges.length = 0;
      const n = pool.count, seen = Array.from({ length: Math.max(0, n - HELD) }, (_, i) => card[(i + HELD) * 4]!).filter((id) => (alive.get(id) ?? 0) > now), want = [...alive].filter(([, e]) => e > now).map(([id]) => id); expect([...seen].sort((a, b) => a - b)).toEqual(want);
      const both = new Set(seen.filter((id) => order.includes(id))); expect(seen.filter((id) => both.has(id))).toEqual(order.filter((id) => both.has(id))); order = seen; if (t > 60) { drawn += Math.max(0, n - HELD); lived += seen.length; }
    } expect(lived / drawn).toBeGreaterThan(0.75);
  });
});

describe('Auswahl der Schattenwerfer', () => {
  it('kein Ding fehlt, dessen Schatten im Bild auf den Boden fällt', () => {
    const { map, u, mod, dark } = world('woods'), f = new THREE.Vector3(), M = new THREE.Matrix4(), sieve = dark.userData.sieve as Sieve, down = u.uMoon.value.clone().negate(), q = new THREE.Vector3(), P = dark.geometry.attributes.position!.array, ix = dark.geometry.index!.array; let needed = 0, drawn = 0;
    // Eine Lampe, die alles ringsum erfasst: Übrig bleibt die Frage nach dem Bild
    const lamp = new THREE.OrthographicCamera(-60, 60, 60, -60, 1, 120);
    for (const r of map.rooms.slice(0, 6)) for (let i = 0; i < 5; i++) {
      f.set(r.x + i * 1.3, 0, r.z - i * 0.9); const cam = look(f.x, f.z); mod.update!(0.016, f, null, cam); lamp.position.copy(f).addScaledVector(down, -60); lamp.lookAt(f); lamp.updateMatrixWorld(); sieve.look(lamp, cam);
      for (let id = 0; id < dark.instanceCount; id++) {
        const on = dark.getVisibleAt(id); if (on) drawn++; const b = (sieve as unknown as { balls: Float64Array; near: Uint8Array }); if (on || !b.near[id]) continue; dark.getMatrixAt(id, M); const { start, count } = whole(dark, id);
        for (let t = start; t < start + count; t += 3) { const v = ix[t]! * 3; q.set(P[v]!, P[v + 1]!, P[v + 2]!).applyMatrix4(M); if (q.y < 0) continue; q.addScaledVector(down, q.y / -down.y).project(cam); if (Math.abs(q.x) < 1 && Math.abs(q.y) < 1) { needed++; break; } }
      }
    }
    expect(needed).toBe(0); expect(drawn).toBeGreaterThan(200); mod.dispose();
  });
});
