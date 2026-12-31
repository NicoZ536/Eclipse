import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { flushUploads, uploadEarly } from '../src/render/core/uploads';
import { Occluders } from '../src/render/environment/occluders';
import { Sieve } from '../src/render/environment/sieve';
import { FlatMesh, FlatSkeleton } from '../src/render/figures/core/bonePalette';
import { createFigureMaterial } from '../src/render/figures/core/material';
import { createFigure } from '../src/render/figures';
import type { BoneState } from '../src/render/figures/anim/biped';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { FxPool } from '../src/render/fx/pool';

const shader = () => ({ uniforms: {} as Record<string, unknown>, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader });

describe('gemeinsame Knochentextur', () => {
  it('teilt eine Textur auf, ohne Überschneidung, und vergibt Freigewordenes geleert neu', () => {
    const a = new FlatSkeleton(40), b = new FlatSkeleton(70), c = new FlatSkeleton(20); expect(b.boneTexture).toBe(a.boneTexture); const span = (s: FlatSkeleton, n: number) => [s.first, s.first + n] as const;
    for (const [p, q] of [[span(a, 40), span(b, 70)], [span(b, 70), span(c, 20)], [span(a, 40), span(c, 20)]] as const) expect(p[1] <= q[0] || q[1] <= p[0]).toBe(true);
    b.boneMatrices!.fill(5); const at = b.first; b.dispose(); b.dispose(); const d = new FlatSkeleton(65); expect(d.first).toBe(at); expect(d.boneMatrices!.every((v) => v === 0)).toBe(true); for (const s of [a, c, d]) s.dispose();
  });
  it('liest im Shader ab dem Anfang der Figur und lässt die Lage unberührt', () => {
    expect(THREE.ShaderChunk.skinning_pars_vertex).toContain('int( bindMatrixInverse[ 0 ][ 3 ] )'); const pad = new FlatSkeleton(30), s = new FlatSkeleton(30), root = new THREE.Group(), m = new FlatMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()).bindTo(s, root, new THREE.Sphere());
    root.position.set(3, 0, 4); root.updateMatrixWorld(); expect(m.matrixWorld.elements[12]).toBe(3); expect(m.bindMatrixInverse.elements[3]).toBe(s.first); expect(s.first).toBeGreaterThan(0); const v = new THREE.Vector3(1, 2, 3).applyMatrix3(new THREE.Matrix3().setFromMatrix4(m.bindMatrixInverse)); expect(v.toArray()).toEqual([1, 2, 3]); pad.dispose(); s.dispose();
  });
  it('gibt jenseits des Vorrats eigene Texturen aus', () => {
    const all = Array.from({ length: 40 }, () => new FlatSkeleton(120)), own = all.filter((s) => s.boneTexture !== all[0]!.boneTexture); expect(own.length).toBeGreaterThan(0); expect(all.length - own.length).toBeGreaterThanOrEqual(15); for (const s of own) expect(s.first).toBe(0); for (const s of all) s.dispose();
    expect(new Set(all.filter((s) => !own.includes(s)).flatMap((s) => [Math.floor(s.first / 672), Math.floor((s.first + 127) / 672)])).size).toBe(4);
    for (const s of all) if (!own.includes(s)) expect(Math.floor(s.first / 672), 'nie über den Zeilenrand').toBe(Math.floor((s.first + 127) / 672));
  });
  it('lädt auch eigene Texturen vor dem Bild hoch, aber keine, deren Figur schon fort ist', () => {
    const all = Array.from({ length: 40 }, () => new FlatSkeleton(120)), [a, b] = all.filter((s) => s.boneTexture !== all[0]!.boneTexture) as [FlatSkeleton, FlatSkeleton], sent: unknown[] = [], gl = { properties: { get: () => ({ __webglInit: true }) }, initTexture: (t: unknown) => sent.push(t) } as never;
    flushUploads(gl); sent.length = 0; const v = a.boneTexture!.version; a.touch(); b.touch(); b.dispose(); flushUploads(gl); expect(sent).toEqual([a.boneTexture]); expect(a.boneTexture!.version).toBe(v + 1); a.update(); expect(a.boneTexture!.version, 'nur einmal').toBe(v + 1); for (const s of all) s.dispose();
  });
  it('lädt nur, was sich geändert hat, in einem Aufruf je Zeile; eine neue Grafikkarte bekommt alles', () => {
    const l = Array.from({ length: 12 }, () => new FlatSkeleton(120)), tex = l[0]!.boneTexture as THREE.DataTexture, sent: { start: number; count: number }[][] = [], state = { __webglInit: false }, gl = { properties: { get: () => state }, initTexture: () => { sent.push(tex.updateRanges.map((r) => ({ ...r }))); tex.clearUpdateRanges(); state.__webglInit = true; } } as never, go = () => { flushUploads(gl); return sent.at(-1)!; };
    l[7]!.touch(); expect(go()).toEqual([]); // erster Kontakt: ganze Textur
    l[1]!.touch(); l[2]!.touch(); expect(go()).toEqual([{ start: 128 * 12, count: 256 * 12 }]); l[7]!.touch(); expect(go()).toEqual([{ start: (672 + 256) * 12, count: 128 * 12 }]); l[0]!.touch(); l[11]!.touch(); expect(go()).toHaveLength(2);
    const n = sent.length, v = tex.version; flushUploads(gl); expect(sent).toHaveLength(n); l[3]!.touch(); l[3]!.update(); l[3]!.update(); expect(tex.version).toBe(v + 1); expect(tex.updateRanges).toEqual([]); // ohne Voranmeldung: ganz
    flushUploads(gl); state.__webglInit = false; l[4]!.touch(); expect(go()).toEqual([]); for (const s of l) s.dispose();
  });
  it('schreibt drei Zeilen je Knochen, die zusammen dieselbe Matrix ergeben', () => {
    const S = createFigure({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: 'lost', boss: null } as never, qualityFor('medium')) as unknown as { S: BoneState }, b = S.S, out = new Float32Array(b.n * 12).fill(9); b.q[3]!.set(0.1, 0.5, -0.2, 0.7).normalize(); b.p[3]!.set(1, 2, 3); b.s[3] = 1.5; b.toMatrices(out);
    for (const i of [0, 3, b.n - 1]) { const p = new THREE.Vector3(0.3, 1.1, -0.4), want = p.clone().sub(b.rest[i]!).multiplyScalar(b.s[i]!).applyQuaternion(b.q[i]!).add(b.p[i]!), r = (k: number) => out[i * 12 + k * 4]! * p.x + out[i * 12 + k * 4 + 1]! * p.y + out[i * 12 + k * 4 + 2]! * p.z + out[i * 12 + k * 4 + 3]!; expect(r(0)).toBeCloseTo(want.x, 5); expect(r(1)).toBeCloseTo(want.y, 5); expect(r(2)).toBeCloseTo(want.z, 5); }
  });
});

describe('Figurenmaterial', () => {
  it('enthält discard nur in der Auflösefassung', () => {
    for (const ghost of [false, true]) { const m = createFigureMaterial(ghost), text = () => { const s = shader(); m.material.onBeforeCompile(s as never, null as never); expect(s.uniforms.uTint).toBe(m.u.uTint); expect(s.uniforms.uEngHatch).toBeTruthy(); return s.fragmentShader; }, own = (t: string) => t.replace(/#include <[^>]+>/g, '');
      const key = m.material.customProgramCacheKey(), v = m.material.version; expect(own(text())).not.toContain('discard'); m.cut(false); expect(m.material.version).toBe(v); m.cut(true); expect(m.material.version).toBe(v + 1); expect(m.material.customProgramCacheKey()).not.toBe(key); expect(own(text())).toContain('discard'); m.cut(false); expect(own(text())).not.toContain('discard'); expect(m.material.customProgramCacheKey()).toBe(key); }
  });
});

describe('Stapel sieben', () => {
  it('zeichnet dasselbe wie die eingebaute Prüfung und meldet nur echte Änderungen', () => {
    const N = 300, geo = new THREE.BoxGeometry(1, 2, 1), make = () => { const m = new THREE.BatchedMesh(N, 24, 36, new THREE.MeshBasicMaterial()); const g = m.addGeometry(geo); for (let i = 0; i < N; i++) { const id = m.addInstance(g); m.setMatrixAt(id, new THREE.Matrix4().compose(new THREE.Vector3((i % 20) * 3 - 30, 0, Math.floor(i / 20) * 4 - 30), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), new THREE.Vector3(1 + (i % 3) * 0.5, 1, 1))); } m.sortObjects = false; return { m, g }; };
    const a = make(), b = make(), s = new Sieve(b.m, N), cam = new THREE.PerspectiveCamera(35, 2, 1, 60), scene = new THREE.Scene(), draw = (m: THREE.BatchedMesh) => { m.onBeforeRender({} as never, scene, cam, m.geometry, m.material as THREE.Material, null as never); return Array.from((m as unknown as { _multiDrawCount: number; _indirectTexture: THREE.DataTexture })._indirectTexture.image.data as Uint32Array).slice(0, (m as unknown as { _multiDrawCount: number })._multiDrawCount); };
    for (let i = 0; i < N; i++) { s.add(i, b.g); s.reach(i, i % 7 !== 0); a.m.setVisibleAt(i, i % 7 !== 0); }
    for (let f = 0; f < 40; f++) { cam.position.set(Math.sin(f * 0.2) * 12, 14, 18 + f * 0.3); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); if (f === 20) { s.lift(9, true); a.m.setVisibleAt(9, false); } if (f === 30) { s.lift(9, false); a.m.setVisibleAt(9, true); } expect(draw(b.m), `Bild ${f}`).toEqual(draw(a.m)); }
    const tex = (b.m as unknown as { _indirectTexture: THREE.DataTexture })._indirectTexture, v = tex.version; draw(b.m); expect(s.look(cam)).toBe(false); expect(tex.version).toBe(v);
  });
});

describe('Hochladen', () => {
  it('führt jede Anmeldung einmal vor dem Bild aus', () => { let n = 0; const job = () => { n++; }; uploadEarly(job); uploadEarly(job); const gl = { initTexture() {} } as never; flushUploads(gl); flushUploads(gl); expect(n).toBe(1); });
  it('fasst verstreute Änderungen eines vollen Effektpuffers zusammen und lässt keine aus', () => {
    const p = new FxPool(new THREE.Scene(), new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial(), 600, 4, ['a0'], 1), buf = (p as unknown as { buf: THREE.InstancedInterleavedBuffer }).buf; let now = 1, seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const waiting = new Set<number>(); for (let i = 0; i < 900; i++) { now += 1 / 30; for (let k = 0; k < 14; k++) waiting.add(p.next(now + 0.3 + rnd() * 2.4)); p.flush(now); expect(buf.updateRanges.length).toBeLessThanOrEqual(3); for (const o of waiting) expect(buf.updateRanges.some((r) => o >= r.start && o + 4 <= r.start + r.count), `Bild ${i}`).toBe(true); if (i % 3) { buf.clearUpdateRanges(); waiting.clear(); } /* jedes dritte Bild bleibt das Netz verborgen */ }
  });
});

describe('Fenstermaterial bewegter Dinge', () => {
  it('meldet Öffnen und Schließen je einmal, auch solange das Ding noch wächst', () => {
    const o = new Occluders(), root = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 1).translate(0, 2.5, 0)), log: boolean[] = [], grow = { z: 0.5 }, from = new THREE.Vector3(5, 0.9, 3.5), dir = new THREE.Vector3(0, Math.sin(0.96), Math.cos(0.96)).normalize(); root.add(m); m.position.set(5, 0, 5); root.updateMatrixWorld(true); o.track(m, grow, (on) => log.push(on));
    const step = (p: THREE.Vector3) => { const cuts: never[] = []; o.along(p, dir, 2, cuts, 40, true); o.cut(cuts, new THREE.PerspectiveCamera()); }; step(from); step(from); expect(log).toEqual([true]); const line: never[] = []; o.along(from, dir, 2, line, 8); expect(line.length, 'Kontur erst nach dem Wachsen').toBe(0); step(new THREE.Vector3(40, 0.9, 3.5)); expect(log).toEqual([true, false]);
  });
});
