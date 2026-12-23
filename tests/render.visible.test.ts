/** Gezeichnet wird, was zu sehen ist: Die Auswahl darf nie etwas auslassen, das im Bild steht, und muss ruhig bleiben, solange sich der Blick kaum ändert. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment/borders';
import { HeldView } from '../src/render/core/heldView';
import { MOVE } from '../src/render/core/move';
import { CastFrustum } from '../src/render/core/shadowPass';
import { warmDraw } from '../src/render/core/warm';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { createGrass } from '../src/render/environment/grass';
import { createGround } from '../src/render/environment/ground';
import { Occluders } from '../src/render/environment/occluders';
import { createPropField } from '../src/render/environment/propField';
import { Sieve } from '../src/render/environment/sieve';
import { THEMES } from '../src/render/environment/theme';
import { TileSheet, type Tile } from '../src/render/environment/tileSheet';
import type { EnvCtx, Placed } from '../src/render/environment/types';
import { extent, placeReach, reachOf, SPAN } from '../src/render/geo/reach';
import { splitGeometry } from '../src/render/geo/split';
import { findDef, propGeometry, propLod, propParts } from '../src/render/props';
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

/** Höchster Ausschlag eines Punkts über die Zeit, nachgerechnet wie MOVE_GLSL bei Maßstab 1 am Ursprung und stärkster Unruhe */
function* paths(g: THREE.BufferGeometry, i: number): Generator<THREE.Vector3> {
  const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i), mv = g.attributes.aMove!.array, kind = mv[i * 4]!, a = (mv[i * 4 + 1]! / 255) ** 2, z = mv[i * 4 + 2]! / 255, w = mv[i * 4 + 3]! / 255, ph = z * 6.2832, uv = g.attributes.aUv!, u = uv.getX(i) * 32, v = uv.getY(i) * 32, { sin, cos } = Math, W = 1.6, R = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  for (let t = 0; t < 24; t += 0.37) {
    const q = p.clone(), g1 = 0.5 + 0.5 * sin(t * 0.7 + 1.3 * sin(t * 0.23)), T = t * w * 2;
    if (kind === MOVE.flame) { const b = 0.1 * sin(t * 11) + 0.08 * sin(t * 17.3); q.x += a * (0.62 * sin(T * 7.1 - p.y * 5.2 + ph) + 0.38 * sin(T * 12.3 - p.y * 9.1 + ph * 2.3)); q.z += a * (0.62 * sin(T * 6.3 - p.y * 4.7 + ph * 1.7 + 1) + 0.38 * sin(T * 11.1 - p.y * 8.3 + ph * 0.7)); q.y += a * (sin(T * 8.7 + ph * 3.1) + 0.45 * sin(T * 14.9 + ph) - b * 10 * w); }
    else if (kind === MOVE.cloth) { const y = w * 6.2832, s = p.x * cos(y) - p.z * sin(y), e = t * 3.1 + ph + p.y * 2.4 - s * 1.7, r = t * 5.3 + ph * 1.7 + p.y * 4.9 + s * 3.1, k = a * W * (0.5 + 0.5 * g1) * (0.5 * sin(e) + 0.2 * sin(r) + 0.55 * g1 + 0.25); q.x += sin(y) * k; q.z += cos(y) * k; }
    else if (kind === MOVE.canopy) q.y += a * W * (0.45 + 0.55 * g1) * (0.6 * sin(t * 1.9 + ph - p.x * 1.9 - p.z * 1.3) + 0.25 * sin(t * 3.7 + ph * 1.3 + p.x * 2.7 - p.z * 3.3) + 0.35 * g1);
    else if (kind === MOVE.hang) { const k = a * W * (0.45 + 0.55 * g1); q.x += k * (0.75 * sin(T * 1.9 + ph) + 0.35 * sin(T * 1.23 + ph * 2.1)); q.z += k * 0.6 * cos(T * 1.63 + ph * 1.3); }
    else if (kind === MOVE.hover) q.add(new THREE.Vector3(0.3 * sin(T * 0.7 + ph * 1.9), sin(T * 1.1 + ph), 0.3 * cos(T * 0.6 + ph * 0.7)).multiplyScalar(a));
    else if (kind === MOVE.turn || kind === MOVE.whirl) { const o = (w - 0.5) * 4 * t, c = cos(o), s = sin(o); if (kind === MOVE.turn) { q.x += u * c + v * s - u; q.z += v * c - u * s - v; } else { q.x += u * c - v * s - u; q.y += u * s + v * c - v; } q.y += a * sin(t * 0.9 + ph); }
    else if (kind === MOVE.smoke) { const h = Math.max(w * 4, 0.2), n = (t * 0.42 / h + z) % 1, r = 1 - n, y = (n * Math.sqrt(n)) * (1 - v) + (1 - r * r) * v, e = z * 2.6, m = h * (0.02 + 0.11 * y); q.y += h * y; q.x += m * sin(y * 8 - t * 1.3 + e) + h * y * y * 0.13 * (0.5 + 0.9 * g1) * W; q.z += m * cos(y * 6.3 - t + e * 1.3) - h * y * y * 0.08 * (0.5 + 0.9 * g1) * W; q.addScaledVector(R, u * a * Math.max(0, 4 * v * (1 - v)) ** 0.75 * (0.45 + 0.9 * n) * (1 - n ** 3)); }
    else if (kind === MOVE.spark || kind === MOVE.spore) { let n = t * (kind === MOVE.spark ? 0.42 + 0.3 * ((z * 7.3) % 1) : 0.13) + ph * 0.61; const e = Math.floor(n) * 2.4 + ph; n %= 1; q.y += w * 4 * n * (1.3 - 0.3 * n); q.x += a * n * sin(e + n * 5) + 0.5 * n * n * w * g1 * W + u * R.x; q.z += a * n * cos(e * 1.3 + n * 4) - 0.3 * n * n * w * g1 * W + u * R.z; q.y += Math.abs(v); }
    yield q;
  }
}
describe('Platz eines Modells', () => {
  it('umfasst jede Bewegung: Tuch, Pendel, Flammen, Rauch, Funken, Räder', () => {
    const kinds = new Set<number>();
    for (const [kind, v, region] of [['campfire', 0, 'hub'], ['banner', 0, 'valtheris'], ['tent', 1, 'woods'], ['b_smithy', 3, 'hub'], ['b_archive', 3, 'hub'], ['b_portal', 3, 'hub'], ['eclipse_shard', 0, 'citadel'], ['lava_vent', 0, 'ashlands'], ['lantern', 0, 'hub']] as const) {
      const g = propLod(propGeometry(kind, v, THEMES[region]), 0.09), r = reachOf(g), b = new Float64Array(SPAN); placeReach(r, new THREE.Matrix4(), b, 0); const mv = g.attributes.aMove!.array;
      for (let i = 0; i < g.attributes.position!.count; i++) { if (!mv[i * 4] || mv[i * 4] === MOVE.shine) continue; kinds.add(mv[i * 4]!); for (const p of paths(g, i)) { if (Math.abs(p.x - r[0]!) > extent(b, 0, 1, 0, 0) || Math.abs(p.y - r[1]!) > extent(b, 0, 0, 1, 0) || Math.abs(p.z - r[2]!) > extent(b, 0, 0, 0, 1)) throw new Error(`${kind} ragt heraus: Art ${mv[i * 4]} bei ${p.toArray().map((q) => q.toFixed(2))}, Platz ${Array.from(r).map((q) => q.toFixed(2))}`); } }
    } expect([...kinds].sort((a, b) => a - b)).toEqual([MOVE.flame, MOVE.cloth, MOVE.canopy, MOVE.hang, MOVE.hover, MOVE.turn, MOVE.whirl, MOVE.smoke, MOVE.spark, MOVE.spore]);
  });
});

describe('Sieb mit engem Platz', () => {
  const box = new THREE.BoxGeometry(0.6, 9, 0.6).translate(0, 4.5, 0), n = 400, corners = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? 0.3 : -0.3, i & 2 ? 9 : 0, i & 4 ? 0.3 : -0.3));
  const setup = (cast: boolean, tight: boolean) => { const mesh = new THREE.BatchedMesh(n, 24, 36, new THREE.MeshBasicMaterial()), g = mesh.addGeometry(box), s = new Sieve(mesh, n, cast), at: THREE.Matrix4[] = []; seed = 11; for (let i = 0; i < n; i++) { const m = new THREE.Matrix4().compose(new THREE.Vector3(rnd() * 80, 0, rnd() * 80), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6, 0)), new THREE.Vector3().setScalar(0.7 + rnd() * 0.6)); at.push(m); mesh.setMatrixAt(mesh.addInstance(g), m); s.add(i, g, tight ? reachOf(box) : undefined); s.reach(i, true); } return { mesh, s, at }; };
  const count = (m: THREE.BatchedMesh) => Array.from({ length: n }, (_, i) => +m.getVisibleAt(i)).reduce((a, b) => a + b, 0);
  it('behält jeden Turm, der ins Bild ragt, und wirft deutlich mehr weg als die Hüllkugel', () => {
    const a = setup(false, true), b = setup(false, false); let tight = 0, loose = 0;
    for (let k = 0; k < 14; k++) { const c = look(12 + k * 4, 60 - k * 3), f = frustum(c), p = new THREE.Vector3(); a.s.look(c); b.s.look(c); tight += count(a.mesh); loose += count(b.mesh);
      a.at.forEach((m, i) => { let hit = false; for (let h = 0; h <= 30 && !hit; h++) hit = f.containsPoint(p.set(0, h * 0.3, 0).applyMatrix4(m)); if (hit) expect(a.mesh.getVisibleAt(i)).toBe(true); if (a.mesh.getVisibleAt(i)) expect(b.mesh.getVisibleAt(i)).toBe(true); }); }
    expect(tight).toBeGreaterThan(60); expect(tight).toBeLessThan(loose * 0.85);
  });
  it('behält jeden Werfer, dessen Schatten auf sichtbaren Boden fällt', () => {
    const { mesh, s, at } = setup(true, true), dir = new THREE.Vector3(0.643, -0.766, 0), sun = new THREE.OrthographicCamera(-40, 40, 40, -40, 1, 120), p = new THREE.Vector3(); let need = 0;
    for (let k = 0; k < 8; k++) { const c = look(20 + k * 5, 50 - k * 3), f = frustum(c); sun.position.set(20 + k * 5, 0, 50 - k * 3).addScaledVector(dir, -50); sun.lookAt(20 + k * 5, 0, 50 - k * 3); sun.updateMatrixWorld(); s.look(sun, c);
      at.forEach((m, i) => { const lit = corners.some((q) => { p.copy(q).applyMatrix4(m); p.addScaledVector(dir, p.y / -dir.y); return f.containsPoint(p); }); if (lit) { need++; expect(mesh.getVisibleAt(i)).toBe(true); } }); expect(count(mesh)).toBeLessThan(n * 0.4); } expect(need).toBeGreaterThan(40);
  });
  it('Kasten und Kugel urteilen gleich, wenn die Lampe zu flach steht: Dann gilt nur ihr Ausschnitt', () => { const f = new CastFrustum(), b = new Float64Array(SPAN); placeReach(reachOf(box), new THREE.Matrix4().makeTranslation(500, 0, 500), b, 0); f.aim(look(0, 0), new THREE.Vector3(1, -0.1, 0).normalize()); expect(f.reachesBox(b, 0)).toBe(true); f.aim(look(0, 0), new THREE.Vector3(0.64, -0.77, 0)); expect(f.reachesBox(b, 0)).toBe(false); });
});

describe('Große Modelle in Stücken', () => {
  /** jedes Dreieck mit allen Eckwerten */
  const tris = (g: THREE.BufferGeometry) => { const ix = g.index!.array, at = Object.values(g.attributes) as THREE.BufferAttribute[], out: string[] = []; for (let i = 0; i < ix.length; i += 3) out.push([0, 1, 2].map((k) => at.map((a) => Array.from(a.array.slice(ix[i + k]! * a.itemSize, (ix[i + k]! + 1) * a.itemSize)).join()).join('/')).join('|')); return out; };
  it('ergeben zusammen genau das ganze Modell, Ecke für Ecke', () => {
    const g = propLod(propGeometry('tree_giant', 0, THEMES.woods), 0.09), parts = splitGeometry(g); expect(parts.length).toBeGreaterThan(1); expect(parts.flatMap(tris).sort()).toEqual(tris(g).sort());
    expect(Math.max(...parts.map((p) => p.index!.count / 3))).toBeLessThan(g.index!.count / 4); expect(parts.reduce((s, p) => s + p.attributes.position!.count, 0)).toBeLessThan(g.attributes.position!.count * 1.1);
    const again = propParts(propGeometry('tree_giant', 0, THEMES.woods), 0.09); propParts(propGeometry('tree_giant', 0, THEMES.woods), 0.09).forEach((p, i) => expect(p).toBe(again[i])); const small = propGeometry('urn', 0, THEMES.woods); expect(propParts(small, 0.09)).toEqual([propLod(small, 0.09)]);
  });
});

describe('Geteilte Kacheln', () => {
  it('enthalten dieselben Dreiecke und zeigen im Bild jedes, aber viel weniger daneben', () => {
    const N = 16, tile = (x0: number, z0: number, split?: number): Tile => { const P: number[] = [], I: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; P.push(x0 + i * 1.25, 0, z0 + j * 1.25); if (i < N && j < N) I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } return { attrs: { position: new THREE.BufferAttribute(new Float32Array(P), 3) }, index: I, split }; };
    const sheet = (split?: number) => TileSheet.join([0, 20, 40].flatMap((x) => [0, 20, 40].map((z) => tile(x, z, split))), new THREE.MeshBasicMaterial())!.sheet, a = sheet(4), b = sheet(), tris = (s: TileSheet) => { const g = s.mesh.geometry, out = new Set<string>(); for (let i = 0; i < g.drawRange.count; i += 3) out.add(Array.from(g.index!.array.slice(i, i + 3)).join()); return out; };
    expect([...tris(a)].sort()).toEqual([...tris(b)].sort()); const all = [...tris(b)];
    for (const [x, z] of [[30, 30], [10, 44], [52, 20]] as const) { const c = look(x, z), f = frustum(c), t = new THREE.Triangle(), box = new THREE.Box3(), at = a.mesh.geometry.attributes.position as THREE.BufferAttribute; a.look(c); b.look(c); const now = tris(a); for (const k of all) { const [i, j, l] = k.split(',').map(Number) as [number, number, number]; t.setFromAttributeAndIndices(at, i, j, l); if (f.containsPoint(t.getMidpoint(new THREE.Vector3()))) expect(now.has(k)).toBe(true); } t.getNormal(box.min); expect(now.size).toBeLessThan(tris(b).size * 0.6); }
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

describe('Nach dem Vorwärmen', () => {
  it('steht dieselbe Auswahl da wie ohne: Teilstücke, Schatten, Bewuchs und Gelände, auch beim Neubau an Ort und Stelle', () => {
    const map = generateLevel({ regionId: 'hub', seed: 7, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } }), field = buildField(map), theme = THEMES.hub, u = createWorldUniforms(), down = new THREE.Vector3(0.643, -0.766, 0), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 0, 1);
    /** Umgebung aufbauen, auf Wunsch vorwärmen, ein Bild rechnen; je Netz, was dann gezeichnet würde */
    const run = (warm: boolean, x: number, z: number) => {
      const root = new THREE.Group(), scene = new THREE.Scene(), cam = look(x, z), f = new THREE.Vector3(x, 0, z), sun = new THREE.OrthographicCamera(-30, 30, 30, -30, 1, 90), material = () => new THREE.MeshLambertMaterial(), ctx = { root, map, field, theme, q: { tier: 'medium', detail: 0.75, shadows: true, viewDistance: 60 }, u, occluders: new Occluders(), material } as unknown as EnvCtx; scene.add(root); sun.position.copy(f).addScaledVector(down, -40); sun.lookAt(f); sun.updateMatrixWorld();
      const ground = createGround(map, field, theme, u, { value: 1 }, new Map(), new THREE.Texture(), 1.25, true); root.add(...ground.meshes); const mods = [createGrass(ctx), createPropField(ctx, map.props as Placed[])];
      const hooks = () => root.traverse((o) => { const m = o as THREE.Mesh, no = null as never; if (!m.isMesh || !m.visible) return; if (m.castShadow) m.onBeforeShadow(no, scene, cam, sun, m.geometry, { needsUpdate: false } as never, no); if (m.userData.sieve) { if (!m.castShadow) (m.userData.sieve as Sieve).look(cam); } }), tick = () => { ground.look(cam); ground.shade(cam, down, f, X, Y, 30, 30); for (const m of mods) m.update!(0.016, f, null, cam); }, frame = () => { tick(); for (const o of root.children) { const v = (o as THREE.Mesh).userData.sieve as Sieve | undefined; if (v) v.look((o as THREE.Mesh).castShadow ? sun : cam, (o as THREE.Mesh).castShadow ? cam : undefined); } };
      /* wie beim Laden: Das Sieb prüft zum ersten Mal mitten im Vorwärmen */ tick(); if (warm) { warmDraw({ shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {}, render: hooks } as unknown as THREE.WebGLRenderer, scene, cam, null); } frame();
      const out = root.children.filter((o) => (o as THREE.Mesh).isMesh).map((o) => { const b = o as THREE.BatchedMesh, i = o as unknown as THREE.InstancedMesh, r = b.geometry.drawRange; return b.isBatchedMesh ? Array.from({ length: b.instanceCount }, (_, k) => +b.getVisibleAt(k)).join('') : i.isInstancedMesh ? `${i.visible} ${i.count} ${Array.from(i.instanceMatrix.array.slice(0, i.count * 16)).reduce((a, v) => a + v, 0)}` : `${o.visible} ${r.start} ${r.count} ${Array.from(b.geometry.index?.array.slice(0, Math.min(r.count, 1e6)) ?? []).reduce((a, v) => a + v, 0)}`; });
      for (const m of mods) m.dispose(); ground.dispose(); return out;
    };
    /* vor dem ersten Eintrag jedes Stapels, denn an ihm dreht das Vorwärmen */ const first = (tall: boolean) => map.props.find((p) => !!findDef(p.kind)?.tall === tall)!; for (const { x: a, z: b } of [first(false), first(true), map.spawn]) { const plain = run(false, a, b); expect(plain.filter((q) => /^[01]*1[01]*$/.test(q)).length).toBeGreaterThanOrEqual(3); expect(run(true, a, b)).toEqual(plain); }
  });
});
