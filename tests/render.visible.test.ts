/** Gezeichnet wird, was zu sehen ist: Die Auswahl darf nie etwas auslassen, das im Bild steht, und muss ruhig bleiben, solange sich der Blick kaum ändert. */
import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment/borders';
import { HeldView } from '../src/render/core/heldView';
import { standOff } from '../src/render/core/size';
import { warmDraw } from '../src/render/core/warm';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { createGrass } from '../src/render/environment/grass';
import { createGround } from '../src/render/environment/ground';
import { Occluders } from '../src/render/environment/occluders';
import { createPropField } from '../src/render/environment/propField';
import type { Sieve } from '../src/render/environment/sieve';
import { THEMES } from '../src/render/environment/theme';
import { TileSheet, type Tile } from '../src/render/environment/tileSheet';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { findDef } from '../src/render/props';
import { generateLevel } from '../src/sim/world/generator';

/** Spielkamera: 55° geneigt, Blick auf (x, z) aus der Entfernung d */
const look = (x: number, z: number, d = 31.5, aspect = 0.517) => { const c = new THREE.PerspectiveCamera(35, aspect, 1, 160), k = Math.cos(0.96) * d * Math.SQRT1_2; c.position.set(x + k, Math.sin(0.96) * d, z + k); c.lookAt(x, 0.7, z); c.updateMatrixWorld(); return c; };
const frustum = (c: THREE.Camera) => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('Bildausschnitt mit Vorrat', () => {
  it('lässt zwischen zwei Auswahlen nichts aus, auch bei Lauf, Zoom, Beben und gedrehtem Gerät', () => {
    const v = new HeldView(1), f = new THREE.Vector3(), ball = new THREE.Sphere(); let picks = 0, seen = 0;
    for (let i = 0; i < 400; i++) {
      f.set(i * 0.09, 0, Math.sin(i * 0.05) * 6); const c = look(f.x + (rnd() - 0.5) * 0.3, f.z + (rnd() - 0.5) * 0.3, 31.5 + Math.sin(i * 0.02) * 9, i > 300 ? 2.17 : 0.517); if (v.turn(c, f)) picks++; const fr = frustum(c);
      for (let k = 0; k < 60; k++) { ball.set(ball.center.set(f.x + (rnd() - 0.5) * 60, rnd() * 1.5, f.z + (rnd() - 0.5) * 60), 0.4); if (!fr.intersectsSphere(ball)) continue; seen++; expect(v.sees(ball.center.x, ball.center.y, ball.center.z, 0.4)).toBe(true); }
    } expect(seen).toBeGreaterThan(2000); expect(picks).toBeLessThan(140);
  });
  it('wählt beim Hin und Her auf der Stelle nicht neu (Hysterese) und verwirft Fernes', () => {
    const v = new HeldView(1), f = new THREE.Vector3(20, 0, 20); expect(v.turn(look(20, 20), f)).toBe(true); for (let i = 0; i < 50; i++) { f.x = 20 + (i % 2) * 0.9; expect(v.turn(look(f.x, 20), f)).toBe(false); }
    f.x = 21.1; expect(v.turn(look(f.x, 20), f)).toBe(true); f.x = 20.2; expect(v.turn(look(f.x, 20), f)).toBe(false); expect(v.sees(20, 0, 20, 0.3)).toBe(true); expect(v.sees(40, 0, 4, 0.3)).toBe(false);
  });
});

describe('Geteilte Kacheln', () => {
  it('enthalten dieselben Dreiecke und zeigen im Bild jedes, aber viel weniger daneben', () => {
    const N = 16, tile = (x0: number, z0: number, split?: number): Tile => { const P: number[] = [], I: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; P.push(x0 + i * 1.25, 0, z0 + j * 1.25); if (i < N && j < N) I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } return { attrs: { position: new THREE.BufferAttribute(new Float32Array(P), 3) }, index: I, split }; };
    const sheet = (split?: number) => TileSheet.join([0, 20, 40].flatMap((x) => [0, 20, 40].map((z) => tile(x, z, split))), new THREE.MeshBasicMaterial())!.sheet, a = sheet(2), b = sheet(), tris = (s: TileSheet) => { const g = s.mesh.geometry, out = new Set<string>(); for (let i = 0; i < g.drawRange.count; i += 3) out.add(Array.from(g.index!.array.slice(i, i + 3)).join()); return out; };
    expect([...tris(a)].sort()).toEqual([...tris(b)].sort()); const all = [...tris(b)];
    for (const [x, z] of [[30, 30], [10, 44], [52, 20]] as const) { const c = look(x, z), f = frustum(c), t = new THREE.Triangle(), box = new THREE.Box3(), at = a.mesh.geometry.attributes.position as THREE.BufferAttribute; a.look(c); b.look(c); const now = tris(a); for (const k of all) { const [i, j, l] = k.split(',').map(Number) as [number, number, number]; t.setFromAttributeAndIndices(at, i, j, l); if (f.containsPoint(t.getMidpoint(new THREE.Vector3()))) expect(now.has(k)).toBe(true); } t.getNormal(box.min); expect(now.size).toBeLessThan(tris(b).size * 0.75); }
  });
});

describe('Bewuchs', () => {
  it('zeichnet jede Pflanze im Bild und sonst fast nur den Vorrat, und beim Gehen nur alle paar Schritte neu', () => {
    const map = generateLevel({ regionId: 'woods', seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), root = new THREE.Group(), field = buildField(map);
    const ctx = { root, map, field, theme: THEMES.woods, q: { tier: 'medium', detail: 0.75 }, u: createWorldUniforms(), material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx, grass = createGrass(ctx), meshes = root.children as THREE.InstancedMesh[], M = new THREE.Matrix4(), P = new THREE.Vector3();
    const all = () => meshes.flatMap((m) => Array.from({ length: m.count }, (_, i) => { m.getMatrixAt(i, M); return P.setFromMatrixPosition(M).clone(); })), key = (p: THREE.Vector3) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`, f = new THREE.Vector3(map.spawn.x, 0, map.spawn.z), wide = look(f.x, f.z, 90, 2.5);
    grass.update!(0.016, f, null, wide); const known = all(); let filled = 0, version = -1; expect(known.length).toBeGreaterThan(300);
    for (let i = 0; i < 80; i++) { f.x += 0.05; f.z -= 0.03; const c = look(f.x, f.z), fr = frustum(c); grass.update!(0.016, f, null, c); const v = meshes[0]!.instanceMatrix.version; if (v !== version) { version = v; filled++; } if (i % 8) continue; const now = all(), has = new Set(now.map(key)); expect(now.length).toBeLessThan(known.length * 0.6); for (const p of known) if (fr.containsPoint(p) && Math.hypot(p.x - f.x, p.z - f.z) < 16.9) expect(has.has(key(p))).toBe(true); }
    expect(filled).toBeLessThan(8); grass.dispose();
  });
});

describe('Hochkant auf dem Telefon', () => {
  /** Spielkamera, wie sie dort wirklich steht */ const tall = 393 / 852, eye = (x: number, z: number) => look(x, z, 21 * standOff(tall), tall);
  it('lässt der Bildausschnitt aus der weiteren Entfernung nichts aus', () => {
    const v = new HeldView(1), f = new THREE.Vector3(), ball = new THREE.Sphere(); for (let i = 0; i < 200; i++) { f.set(i * 0.09, 0, Math.sin(i * 0.05) * 6); const c = eye(f.x, f.z), fr = frustum(c); v.turn(c, f); for (let k = 0; k < 60; k++) { ball.center.set(f.x + (rnd() - 0.5) * 80, rnd() * 4, f.z + (rnd() - 0.5) * 80); ball.radius = rnd() * 2; if (fr.intersectsSphere(ball)) expect(v.sees(ball.center.x, ball.center.y, ball.center.z, ball.radius)).toBe(true); } }
  });
  it('wächst der Boden bis zum oberen Bildrand zu, ohne dass der Vorrat an Halmen ausgeht', () => {
    const map = generateLevel({ regionId: 'woods', seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), M = new THREE.Matrix4();
    for (const tier of ['low', 'medium', 'high'] as const) {
      const root = new THREE.Group(), u = createWorldUniforms(), grass = createGrass({ root, map, field: buildField(map), theme: THEMES.woods, q: { tier, detail: tier === 'low' ? 0.35 : tier === 'medium' ? 0.75 : 1 }, u, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx), meshes = root.children as THREE.InstancedMesh[]; let top = 0;
      for (const room of map.rooms) { const f = new THREE.Vector3(room.x, 0, room.z); grass.update!(0.016, f, null, eye(f.x, f.z)); for (const m of meshes) { expect(m.count, 'Vorrat').toBeLessThan(m.instanceMatrix.count); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const e = M.elements; top = Math.max(top, -(e[12]! - f.x + e[14]! - f.z) * Math.SQRT1_2); } } }
      expect(top, tier).toBeGreaterThan(21); grass.update!(0.016, new THREE.Vector3(map.spawn.x, 0, map.spawn.z), null, look(map.spawn.x, map.spawn.z, 21, 852 / 393)); expect(u.uPull.value, 'quer wie bisher').toBe(0); grass.dispose();
    }
  });
});

describe('Nach dem Vorwärmen', () => {
  it('steht dieselbe Auswahl da wie ohne: Requisiten, Schatten, Bewuchs und Gelände, auch beim Neubau an Ort und Stelle', () => {
    const map = generateLevel({ regionId: 'hub', seed: 7, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } }), field = buildField(map), theme = THEMES.hub, u = createWorldUniforms(), down = new THREE.Vector3(0.643, -0.766, 0), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 0, 1);
    /** Umgebung aufbauen, auf Wunsch vorwärmen, ein Bild rechnen; je Netz, was dann gezeichnet würde */
    const run = (warm: boolean, x: number, z: number) => {
      const root = new THREE.Group(), scene = new THREE.Scene(), cam = look(x, z), f = new THREE.Vector3(x, 0, z), sun = new THREE.OrthographicCamera(-30, 30, 30, -30, 1, 90), material = () => new THREE.MeshLambertMaterial(), ctx = { root, map, field, theme, q: { tier: 'medium', detail: 0.75, shadows: true, viewDistance: 60 }, u, occluders: new Occluders(), material } as unknown as EnvCtx; scene.add(root); sun.position.copy(f).addScaledVector(down, -40); sun.lookAt(f); sun.updateMatrixWorld();
      const ground = createGround(map, field, theme, u, { value: 1 }, new Map(), new THREE.Texture(), 1.25, true); root.add(...ground.meshes); const mods = [createGrass(ctx), createPropField(ctx, map.props as Placed[])];
      const hooks = () => root.traverse((o) => { const m = o as THREE.Mesh, no = null as never; if (!m.isMesh || !m.visible) return; if (m.castShadow) m.onBeforeShadow({} as never /* das Vorwärmen ruft den Haken des Stapels, der fragt den Renderer */, scene, cam, sun, m.geometry, { needsUpdate: false } as never, no); if (m.userData.sieve) { if (!m.castShadow) (m.userData.sieve as Sieve).look(cam); } }), tick = () => { ground.look(cam); ground.shade(cam, down, f, X, Y, 30, 30); for (const m of mods) m.update!(0.016, f, null, cam); }, frame = () => { tick(); for (const o of root.children) { const v = (o as THREE.Mesh).userData.sieve as Sieve | undefined; if (v) v.look((o as THREE.Mesh).castShadow ? sun : cam, (o as THREE.Mesh).castShadow ? cam : undefined); } };
      /* wie beim Laden: Das Sieb prüft zum ersten Mal mitten im Vorwärmen */ tick(); if (warm) { warmDraw({ shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {}, render: hooks } as unknown as THREE.WebGLRenderer, scene, cam, null); } frame();
      const out = root.children.filter((o) => (o as THREE.Mesh).isMesh).map((o) => { const b = o as THREE.BatchedMesh, i = o as unknown as THREE.InstancedMesh, r = b.geometry.drawRange; return b.isBatchedMesh ? Array.from({ length: b.instanceCount }, (_, k) => +b.getVisibleAt(k)).join('') : i.isInstancedMesh ? `${i.visible} ${i.count} ${Array.from(i.instanceMatrix.array.slice(0, i.count * 16)).reduce((a, v) => a + v, 0)}` : `${o.visible} ${r.start} ${r.count} ${Array.from(b.geometry.index?.array.slice(0, Math.min(r.count, 1e6)) ?? []).reduce((a, v) => a + v, 0)}`; });
      for (const m of mods) m.dispose(); ground.dispose(); return out;
    };
    /* vor dem ersten Eintrag jedes Stapels, denn an ihm dreht das Vorwärmen */ const first = (tall: boolean) => map.props.find((p) => !!findDef(p.kind)?.tall === tall)!; for (const { x: a, z: b } of [first(false), first(true), map.spawn]) { const plain = run(false, a, b); expect(plain.filter((q) => /^[01]*1[01]*$/.test(q)).length).toBeGreaterThanOrEqual(3); expect(run(true, a, b)).toEqual(plain); }
  });
});
