/** Beim Kartenwechsel geht alles wieder von der Grafikkarte: Three.js gibt ein Netz erst frei, wenn jemand `dispose` ruft, und hält bis dahin auch seine Rechenfelder. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/render/environment/theme';
import { createWorldUniforms } from '../src/render/core/world';
import { cachedModels, figureModel, releaseModels } from '../src/render/figures';
import type { FigureModel } from '../src/render/figures/model';
import { clearPropCache, propGeometry, propLod, propShadow } from '../src/render/props';
import { SightContour } from '../src/render/sightContour';
import { Uploads } from '../src/render/warm';

const freed = (g: THREE.BufferGeometry) => { const o = { n: 0 }; g.addEventListener('dispose', () => { o.n++; }); return o; };
describe('Freigabe beim Kartenwechsel', () => {
  it('gibt Requisiten samt Neben- und Schattenmodell frei, die der Zuflucht bleiben', () => {
    const away = propGeometry('tree_dead', 0, THEMES.woods), home = propGeometry('tree_dead', 0, THEMES.hub), all = [away, propLod(away, 0.09), propShadow(away, 2)].map(freed), kept = [home, propLod(home, 0.09)].map(freed);
    clearPropCache(['citadel', 'hub']); expect(all.map((f) => f.n)).toEqual([1, 1, 1]); expect(kept.map((f) => f.n)).toEqual([0, 0]);
  });
  it('gibt die Netze fremder Gegner frei, behält die eigenen und die der Helden', () => {
    const wolf = figureModel('thorn_beast', null, 0.65), lost = figureModel('lost', null, 0.65), hero = figureModel('shade', null, 0.78), extra = new THREE.BufferGeometry(), gone = [wolf.geometry, wolf.far!, wolf.solid!, extra].map(freed), stay = [lost.geometry, lost.far!, hero.geometry].map(freed);
    releaseModels(['lost'], (m) => (m === wolf ? extra : undefined)); expect(gone.map((f) => f.n)).toEqual([1, 1, 1, 1]); expect(stay.map((f) => f.n)).toEqual([0, 0, 0]); expect(figureModel('thorn_beast', null, 0.65)).toBe(wolf); // gerechnet bleibt es
  });
  it('gibt auch Bewohner frei, die auf der neuen Karte nicht stehen: Sonst blieben alle Gefangenen und Schützlinge liegen, denen man je begegnet', () => {
    const [smith, captive, worn] = ['npc_brannoc', 'npc_woodcutter', 'npc_merchant'].map((id) => figureModel(id, null, 0.65)) as [FigureModel, FigureModel, FigureModel]; worn.worn = 1;
    const [stay, gone, busy] = [smith, captive, worn].map((m) => freed(m.geometry)); releaseModels(['npc_brannoc'], () => undefined); expect([stay!.n, gone!.n, busy!.n]).toEqual([0, 1, 0]); worn.worn = 0; releaseModels(['npc_brannoc'], () => undefined); expect(busy!.n).toBe(1); expect(figureModel('npc_woodcutter', null, 0.65)).toBe(captive);
  });
  it('hält von fremden Karten nur einen begrenzten Vorrat gerechneter Figuren; die zuletzt gebrauchten bleiben', () => {
    const foes = ['thorn_beast', 'lost'], many = Array.from({ length: 45 }, (_, i) => foes.map((id) => [id, 0.5 + i * 0.001] as const)).flat(), first = figureModel('thorn_beast', null, 0.5); for (const [id, d] of many) figureModel(id, null, d);
    expect(figureModel('thorn_beast', null, 0.5)).toBe(first); /* eben gebraucht */ const second = figureModel('lost', null, 0.501), before = [...cachedModels()]; figureModel('thorn_beast', null, 0.5); releaseModels([], () => undefined);
    const now = new Set(cachedModels()); expect([...now].filter((m) => m.key === 'thorn_beast' || m.key === 'lost').length).toBeLessThanOrEqual(72); expect(before.length).toBeGreaterThan(88); expect(now.has(first)).toBe(true); expect(now.has(second)).toBe(true);
  }, 120000);
  it('lässt die Modelle der Sichtfenster los', () => {
    const scene = new THREE.Scene(), c = new SightContour(scene, createWorldUniforms()), geo = new THREE.BoxGeometry(), uses = () => scene.children.filter((o) => (o as THREE.Mesh).geometry === geo).length;
    c.show([{ geo, matrix: new THREE.Matrix4() }]); expect(uses()).toBe(2); c.show([]); expect(uses()).toBe(2); c.clear(); expect(uses()).toBe(0);
  });
  it('lädt nach dem Wechsel auch bekannte Netze wieder vorab hoch', () => { const u = new Uploads(new THREE.Scene()), g = new THREE.BufferGeometry(); u.add(g); expect(u.next()).toBe(true); u.add(g); expect(u.next()).toBe(false); u.clear(); u.add(g); expect(u.next()).toBe(true); });
});
describe('Ausschnitt der Sichtfenster', () => {
  it('enthält jeden Punkt, an dem Maske oder Linie etwas zeigen können, und bleibt im Bild', () => {
    const cam = new THREE.PerspectiveCamera(30, 852 / 393, 1, 160), u = createWorldUniforms(), W = 1917, H = 884, out = new THREE.Vector4(), tan = Math.tan(Math.PI / 12); cam.updateProjectionMatrix(); u.uWinB.value.forEach((b) => b.set(0, 0, 0, 0));
    expect(SightContour.frame(u, cam, W, H, 5, out).z * out.w).toBe(0); // kein Fenster offen
    for (const wins of [[[0, 0, 9, 7]], [[0.1, -0.05, 12, 10], [-0.3, 0.12, 8, 8]], [[0.56, 0.25, 5, 5]]]) {
      u.uWinB.value.forEach((b) => b.set(0, 0, 0, 0)); wins.forEach((w, i) => { u.uWinA.value[i]!.fromArray(w); u.uWinB.value[i]!.w = 0.6; }); SightContour.frame(u, cam, W, H, 0, out); let inside = 0;
      for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) { const tx = (((x + 0.5) / W) * 2 - 1) * tan * cam.aspect, ty = (((y + 0.5) / H) * 2 - 1) * tan; if (!wins.some(([cx, cy, kx, ky]) => Math.hypot((tx - cx!) * kx!, (ty - cy!) * ky!) < 1.05)) continue; inside++; expect(x >= out.x && x < out.x + out.z && y >= out.y && y < out.y + out.w, `${x},${y}`).toBe(true); }
      expect(inside).toBeGreaterThan(20); expect(out.x).toBeGreaterThanOrEqual(0); expect(out.x + out.z).toBeLessThanOrEqual(W); expect(out.y + out.w).toBeLessThanOrEqual(H);
    }
  });
});
