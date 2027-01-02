import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import './packs.all';
import { figureModel } from '../src/render/figures';
import { createFigureMaterial } from '../src/render/figures/core/material';
import { FlatMesh } from '../src/render/figures/core/bonePalette';
import { shadowGeometry } from '../src/render/figures/core/shadow';
import { thinGeometry } from '../src/render/figures/core/lod';
import { slim, SlimColor, SlimHatch, SlimNormal } from '../src/render/figures/core/slim';
import { wide } from '../src/render/figures/wide';

type Attr = THREE.BufferAttribute;
/** Punkte mit Werten, wie Figuren sie tragen: Richtungen rundum, Farben etwas über 1, Hülle, Innenseiten und alle Flächenarten */
function sample(n: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), hat = new Float32Array(n * 3), wei = new Float32Array(n * 4), KIND = [0, 10, 20, 30, 40, 50, 60]; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); if (i < 6) v.set(0, 0, 0).setComponent(i >> 1, i % 2 ? -1 : 1); v.toArray(nor, i * 3);
    for (let k = 0; k < 3; k++) col[i * 3 + k] = rnd() ** 2 * 1.06; const far = 10 ** (rnd() * 3 - 2.2); hat[i * 3] = (rnd() * 2 - 1) * far; hat[i * 3 + 1] = (rnd() * 2 - 1) * far; hat[i * 3 + 2] = i % 9 === 7 ? -9 : i % 9 === 8 ? -11 : KIND[i % 9]! + (rnd() * 2 - 1) * 3.2;
    const w = [rnd(), rnd() * (i % 2), rnd() * (i % 3 ? 0 : 1), 0], sum = w.reduce((a, b) => a + b); w.forEach((x, k) => { wei[i * 4 + k] = x / sum; });
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('hatchDir', new THREE.BufferAttribute(hat, 3)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wei, 4)); return g;
}
/** Byte je Punkt, wie die Grafikkarte sie liest */
const bytes = (g: THREE.BufferGeometry) => Object.values(g.attributes).reduce((s, a) => s + (a as Attr).itemSize * (a as Attr).array.BYTES_PER_ELEMENT, 0);

describe('enges Format der Figurennetze', () => {
  const n = 20000, was = sample(n), now = slim(was.clone());
  const gap = (name: string, k: number) => { const a = was.getAttribute(name), b = now.getAttribute(name); let most = 0; for (let i = 0; i < n; i++) most = Math.max(most, Math.abs(a.getComponent(i, k) - b.getComponent(i, k))); return most; };
  it('hält Richtungen auf unter 0,01 Grad', () => { for (let k = 0; k < 3; k++) expect(gap('normal', k)).toBeLessThan(1e-4); });
  it('hält Farben auf eine halbe Stufe des fertigen Bilds', () => {
    const a = was.getAttribute('color'), b = now.getAttribute('color'), screen = (v: number) => 255 * Math.min(1, v) ** (1 / 2.2); let most = 0;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) if (a.getComponent(i, k) > 0.002) most = Math.max(most, Math.abs(screen(a.getComponent(i, k)) - screen(b.getComponent(i, k)))); expect(most).toBeLessThan(0.8);
  });
  it('hält Lage, Winkel und Art der Schraffur', () => {
    const a = was.getAttribute('hatchDir'), b = now.getAttribute('hatchDir');
    for (let i = 0; i < n; i++) { const far = Math.max(Math.abs(a.getX(i)), Math.abs(a.getY(i)), 1e-3); if (Math.abs(a.getX(i) - b.getX(i)) > far / 30000 || Math.abs(a.getY(i) - b.getY(i)) > far / 30000) throw new Error(`Punkt ${i}: Lage`); if (Math.abs(a.getZ(i) - b.getZ(i)) > 2e-4) throw new Error(`Punkt ${i}: ${a.getZ(i)} wird ${b.getZ(i)}`); }
  });
  it('lässt die Summe der Gewichte genau 1', () => { const w = now.getAttribute('skinWeight').array; for (let i = 0; i < n * 4; i += 4) if (w[i]! + w[i + 1]! + w[i + 2]! + w[i + 3]! !== 255) throw new Error(`Punkt ${i / 4}`); for (let k = 0; k < 4; k++) expect(gap('skinWeight', k)).toBeLessThan(0.009); });
  it('liefert mit `wide` wieder Gleitkomma und lässt das Netz dabei eng', () => { const w = wide(now), a = w.getAttribute('normal'); expect(a.itemSize).toBe(3); expect(a.array).toBeInstanceOf(Float32Array); expect(a.getY(7)).toBeCloseTo(was.getAttribute('normal').getY(7), 4); expect(now.getAttribute('normal')).toBeInstanceOf(SlimNormal); expect(w.getAttribute('position')).toBe(now.getAttribute('position')); });
  it('nimmt geänderte Punkte an (Filmhände)', () => {
    const g = now.clone(); (g.getAttribute('normal') as Attr).setXYZ(3, 0, -0.6, 0.8); (g.getAttribute('color') as Attr).setXYZ(3, 0.2, 0.5, 1); (g.getAttribute('hatchDir') as Attr).setXYZ(3, 0.31, -1.7, 11.5); (g.getAttribute('hatchDir') as Attr).setZ(4, -11);
    expect(g.getAttribute('normal').getY(3)).toBeCloseTo(-0.6, 4); expect(g.getAttribute('color').getY(3)).toBeCloseTo(0.5, 2); expect(g.getAttribute('hatchDir').getX(3)).toBeCloseTo(0.31, 4); expect(g.getAttribute('hatchDir').getZ(3)).toBeCloseTo(11.5, 3); expect(g.getAttribute('hatchDir').getZ(4)).toBeCloseTo(-11, 3);
  });
  it('gilt für alle Netze eines Modells, 40 Byte je Punkt und 20 im Schatten, auf vier Byte ausgerichtet', () => {
    for (const id of ['husk', 'guardian', 'npc_cat_kuschel']) {
      const m = figureModel(id, null, 0.65); for (const g of [m.geometry, m.far, m.solid]) if (g) { expect(bytes(g)).toBe(40); for (const a of Object.values(g.attributes)) { expect((a.itemSize * (a as Attr).array.BYTES_PER_ELEMENT) % 4).toBe(0); expect(a.count).toBe(g.getAttribute('position').count); } }
      expect(bytes(shadowGeometry(m.solid ?? m.geometry, m.height))).toBe(20);
    }
  });
  it('wird gepackt genauso weit ausgedünnt wie in Gleitkomma (Gruppennetze, Geister)', () => {
    for (const id of ['husk', 'guardian']) {
      const m = figureModel(id, null, 0.65), g = m.solid ?? m.geometry, o = { body: 0.08, keep: 0.5, hull: 0.15 }, packed = thinGeometry(g, o), loose = thinGeometry(wide(g), o);
      expect(packed.getAttribute('position').count).toBe(loose.getAttribute('position').count); expect(packed.index!.count).toBe(loose.index!.count);
    }
  });
  it('bringt jedes Netz ins enge Format, das eine Figur trägt', () => { const g = sample(30), m = new FlatMesh(g, createFigureMaterial().material); expect(m.geometry).toBe(g); expect(g.getAttribute('color')).toBeInstanceOf(SlimColor); expect(g.getAttribute('hatchDir')).toBeInstanceOf(SlimHatch); });
});
