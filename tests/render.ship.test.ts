/** Hinaufladen in Portionen: Nichts fehlt, nichts geht doppelt, und nie staut sich mehr als eine Portion. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { tuneContext } from '../src/render/core/context';
import { FRAME_BYTES, PORTION_BYTES, partsOf, send, shipSteps, take } from '../src/render/core/ship';
import { flushUploads } from '../src/render/core/uploads';
import { buildClose, forgetClose, offerClose } from '../src/render/figures/nearby';
import type { FigureModel } from '../src/render/figures/model';
import { Uploads } from '../src/render/warm';
import { fxSteps } from '../src/render/fx';
import { LightPool } from '../src/render/core/lights';
import { createWorldUniforms } from '../src/render/core/world';
import { qualityFor } from '../src/render/quality';

/** Grafikkarte, die wie Three.js jedes Feld einmal anlegt; `lag`: so oft wird nach der Bestätigung gefragt, bis sie da ist */
function card(lag = 2) {
  const have = new Set<object>(), log: number[] = [], pictures: object[] = []; let open = 0, most = 0, asked = 0, marks = 0, target: unknown = null;
  const ctx = { blitFramebuffer() {}, bufferSubData() {}, getExtension: () => null, bufferData(_t: number, d: ArrayBufferView) { log.push(d.byteLength); open += d.byteLength; most = Math.max(most, open); }, fenceSync: () => { marks++; asked = 0; return {}; }, flush() {}, SIGNALED: 1, getSyncParameter: () => { if (asked++ < lag) return 0; open = 0; return 1; }, isContextLost: () => false, deleteSync: () => { marks--; } };
  const put = (a: THREE.BufferAttribute | null) => { if (a && !have.has(a)) { have.add(a); ctx.bufferData(0, a.array as unknown as ArrayBufferView); } };
  /* wie WebGLGeometries und WebGLObjects: Erst wer hier vorbeikommt, wird bei `dispose()` freigegeben */ const known = new Set<object>(), know = (m: THREE.Mesh) => { const g = m.geometry, i = m as THREE.InstancedMesh; if (!known.has(g)) { known.add(g); const off = () => { g.removeEventListener('dispose', off); known.delete(g); for (const k in g.attributes) have.delete(g.attributes[k]!); if (g.index) have.delete(g.index); }; g.addEventListener('dispose', off); } if (i.isInstancedMesh && !known.has(i)) { known.add(i); i.addEventListener('dispose', () => { have.delete(i.instanceMatrix); }); } };
  const gl = { getContext: () => ctx, properties: { get: (t: { version: number }) => ({ __version: have.has(t) ? t.version : -1 }) }, initTexture: (t: object) => { have.add(t); pictures.push(t); }, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; },
    render(s: THREE.Scene) { s.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; know(m); for (const k in m.geometry.attributes) put(m.geometry.attributes[k] as THREE.BufferAttribute); if ((m.material as THREE.Material).visible) put(m.geometry.index); }); } } as unknown as THREE.WebGLRenderer;
  tuneContext(gl); return { gl, log, pictures, have, get most() { return most; }, get marks() { return marks; }, get target() { return target; } };
}
const net = (points: number, index = true) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(points * 3), 3)); if (index) g.setIndex(new THREE.BufferAttribute(new Uint32Array(points), 1)); return g; };
const all = (s: THREE.Object3D) => { const l = new Set<object>(); s.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) { for (const k in g.attributes) l.add(g.attributes[k]!); if (g.index) l.add(g.index); } }); return l; };

describe('Hinaufladen in Portionen', () => {
  it('bringt jedes Feld genau einmal hinüber und staut nie mehr als eine Portion', () => {
    const s = new THREE.Scene(), c = card(), shared = net(60_000); for (let i = 0; i < 9; i++) s.add(new THREE.Mesh(i % 3 ? net(50_000 + i) : shared, new THREE.MeshBasicMaterial()));
    const kinds = [...shipSteps(c.gl, s)], want = all(s); for (const a of want) expect(c.have.has(a)).toBe(true); const size = [...want].reduce((n: number, a) => n + (a as THREE.BufferAttribute).array.byteLength, 0);
    expect(size).toBeGreaterThan(PORTION_BYTES * 3); expect(c.log.reduce((n, x) => n + x, 0) - size).toBeLessThan(100); /* dazu nur die winzigen Prüfnetze */ expect(c.most).toBeLessThanOrEqual(PORTION_BYTES + 100); expect(kinds).toContain('wait'); expect(c.marks).toBe(0); expect(c.target).toBeNull();
  });
  it('schickt Bekanntes nicht noch einmal und wartet dann auch nicht', () => { const s = new THREE.Scene(), c = card(); s.add(new THREE.Mesh(net(400_000))); for (const _ of shipSteps(c.gl, s)); const n = c.log.length; expect([...shipSteps(c.gl, s)]).toEqual([]); expect(c.log.length).toBe(n); });
  it('lässt liegen, was nie selbst gezeichnet wird, und nimmt die Lagen der Stapel mit', () => {
    const s = new THREE.Scene(), c = card(), hidden = new THREE.Mesh(net(100)), b = new THREE.BatchedMesh(4, 300, 300); hidden.layers.disable(0); const id = b.addGeometry(net(30)); b.addInstance(id); s.add(hidden, b); for (const _ of shipSteps(c.gl, s));
    expect(c.have.has(hidden.geometry.attributes.position!)).toBe(false); expect(c.have.has(b.geometry.index!)).toBe(true); expect(c.pictures.length).toBeGreaterThanOrEqual(2);
  });
  it('fasst fremde Netze nicht an, auch wenn das Zeichnen scheitert', () => { const c = card(), g = net(10), was = Object.keys(g.attributes); send(c.gl, partsOf(g)); expect(Object.keys(g.attributes)).toEqual(was); c.gl.render = () => { throw new Error('Grafik'); }; expect(() => send(c.gl, partsOf(net(10)))).toThrow('Grafik'); const d = card(), h = net(20); expect(send(d.gl, partsOf(h))).toBeGreaterThanOrEqual(20 * 28); expect(d.have.has(g.attributes.position!)).toBe(false); });
  it('nimmt mindestens ein Teil, auch ein zu großes', () => { const parts = partsOf(net(1000)); expect(take(parts, 1).length).toBe(1); expect(parts.length).toBe(2); expect(take(parts, 1e9).length).toBe(2); });
});

describe('Freigeben', () => {
  const world = () => { const s = new THREE.Scene(), plain = new THREE.Mesh(net(500), new THREE.MeshBasicMaterial()), many = new THREE.InstancedMesh(net(20), new THREE.MeshBasicMaterial(), 5), kid = new THREE.Mesh(net(30)); many.visible = false; many.add(kid); s.add(plain, many); return { s, plain, many, kid }; };
  it('was hinüberging, aber nie ins Bild kam, verschwindet mit `dispose()` von der Grafikkarte', () => {
    const c = card(), { s, plain, many, kid } = world(), was = { visible: many.visible, culled: many.frustumCulled, mat: many.material, kids: many.children, parent: many.parent }; for (const _ of shipSteps(c.gl, s)); expect(c.have.has(many.instanceMatrix)).toBe(true); const size = c.have.size;
    expect({ visible: many.visible, culled: many.frustumCulled, mat: many.material, kids: many.children, parent: many.parent }).toEqual(was); expect(many.children).toBe(was.kids);
    for (const m of [plain, many, kid]) m.geometry.dispose(); many.dispose(); for (const a of all(s)) expect(c.have.has(a)).toBe(false); expect(c.have.has(many.instanceMatrix)).toBe(false); expect(c.have.size).toBeLessThan(size); expect(c.target).toBeNull();
  });
  it('auch nach einem Abbruch mittendrin', () => {
    const c = card(), s = new THREE.Scene(), l = Array.from({ length: 12 }, () => new THREE.Mesh(net(60_000))); s.add(...l); const g = shipSteps(c.gl, s); for (let i = 0; i < 4; i++) g.next(); g.return(); expect([...all(s)].some((a) => c.have.has(a))).toBe(true); for (const m of l) m.geometry.dispose(); for (const a of all(s)) expect(c.have.has(a)).toBe(false);
  });
  it('wechselt die Karte, während ein großes Netz unterwegs ist, bleibt davon nichts liegen', () => {
    const scene = new THREE.Scene(), u = new Uploads(scene), c = card(), g = net(40_000), near = net(40_000); u.add(g); u.next(); u.bring(near); flushUploads(c.gl); expect([g, near].map((x) => c.have.has(x.attributes.position!))).toEqual([true, true]);
    u.clear(); flushUploads(c.gl); for (const x of [g, near]) for (const a of [...Object.values(x.attributes), x.index!]) expect(c.have.has(a)).toBe(false);
    /* und geht danach ganz gewöhnlich hinüber */ while (!u.bring(near)) flushUploads(c.gl); flushUploads(c.gl); expect(c.have.has(near.index!)).toBe(true); near.dispose(); expect(c.have.has(near.index!)).toBe(false);
  });
});

describe('Große Netze im laufenden Spiel', () => {
  it('gehen über mehrere Bilder verteilt hinüber, erst danach kommt der Träger', () => {
    const scene = new THREE.Scene(), u = new Uploads(scene), c = card(), g = net(40_000), size = 40_000 * 28; u.add(g); let frames = 0, most = 0;
    while (!scene.children.length) { expect(u.next()).toBe(true); const was = c.log.length; flushUploads(c.gl); most = Math.max(most, c.log.slice(was).reduce((n, x) => n + x, 0)); if (++frames > 50) throw new Error('kommt nie an'); }
    expect(frames).toBeGreaterThan(2); expect(most).toBeLessThan(size / 2); expect(most).toBeGreaterThan(FRAME_BYTES); /* ein einzelnes Feld darf größer sein */ for (const a of [g.attributes.position!, g.attributes.normal!, g.index!]) expect(c.have.has(a)).toBe(true); expect(u.next()).toBe(false);
  });
  it('die Nahstufe bleibt im Hauptspeicher, bis eine Kamera heranfährt, und gilt erst, wenn sie oben ist', () => {
    const rig = { names: ['a'] }, m = { key: 'probe', rig } as unknown as FigureModel, full = net(10); offerClose(m, function* () { return { rig, geometry: full } as unknown as FigureModel; }); let calls = 0; const bring = () => ++calls > 2;
    m.finer!(); for (let i = 0; i < 5; i++) buildClose(5, bring); expect([calls, m.close]).toEqual([0, undefined]); m.finer!(true); buildClose(5, bring); buildClose(5, bring); expect(m.close).toBeUndefined(); buildClose(5, bring); expect(m.close).toBe(full); forgetClose(m); expect(m.close).toBeUndefined();
  });
});

describe('Effekte in Schritten', () => {
  it('bestehen aus vielen kleinen Stücken und räumen beim Abbruch die Szene leer', () => {
    const scene = new THREE.Scene(), q = qualityFor('medium'), tex = { texture: new THREE.Texture() }, noop = () => {}, make = () => fxSteps({ scene, q, u: createWorldUniforms(), tex: { detail: tex, ground: tex, sprites: tex }, lights: new LightPool(new THREE.Scene(), q), figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, heightAt: () => 0 } as never);
    let n = 0; const g = make(); let r = g.next(); while (!r.done) { n++; r = g.next(); } expect(n).toBeGreaterThan(60); r.value.dispose(); const rest = scene.children.length; for (const at of [2, 20, n - 2]) { const h = make(); for (let i = 0; i < at; i++) h.next(); h.return(undefined as never); expect(scene.children.length).toBe(rest); }
  });
});
