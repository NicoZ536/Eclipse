import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLASS_IDS, CLASS_WEAPONS } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { figureBox, stillTurn } from '../src/render/still';

afterEach(() => { vi.restoreAllMocks(); });
describe('Standbild des Helden', () => {
  const W = 40, H = 30, image = (dots: readonly (readonly [number, number])[]) => { const px = new Uint8Array(W * H * 4); for (const [x, y] of dots) px[(y * W + x) * 4 + 3] = 255; return px; };
  it('ist auf die ganze Figur zugeschnitten: Waffe, Kranz und Füße liegen innen', () => {
    const b = figureBox(image([[5, 8], [33, 10], [20, 27]]), W, H); expect(b).toEqual({ x0: 3, y0: 6, x1: 36, y1: 30 });
  });
  it('bleibt am Rand im Bild und lässt ein leeres Bild ganz', () => {
    expect(figureBox(image([[0, 0], [39, 29]]), W, H)).toEqual({ x0: 0, y0: 0, x1: 40, y1: 30 }); expect(figureBox(image([]), W, H)).toEqual({ x0: 0, y0: 0, x1: 40, y1: 30 });
  });
  it('zeigt den Helden mit jeder Waffenart groß: Ausladende Klingen machen ihn nicht klein', () => {
    /* Der Platz im Gepäck ist am Telefon gut so breit wie hoch; ist die Figur viel breiter als hoch, schrumpft sie darin. Der Atem beginnt sonst gewürfelt: Mit Schattenklingen schwankt das Verhältnis um 1,31. */ const r = new Rng(7); vi.spyOn(Math, 'random').mockImplementation(() => r.next());
    const wide: string[] = [], v = new THREE.Vector3();
    for (const id of CLASS_IDS) for (const weapon of CLASS_WEAPONS[id]) {
      const look = { weapon, armorTier: 2, weaponTier: 2, tint: '#5a3fa0' }, a = { ...IDLE_ACTOR, kind: 'player', defId: id, look } as any, fig = createFigure(a, qualityFor('low')) as any; fig.root.rotation.y = stillTurn(id, weapon); for (let i = 0; i < 26; i++) fig.tick(1 / 20, a); fig.root.updateMatrixWorld(true);
      const m = fig.mesh as THREE.Mesh, g = m.geometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), T = fig.skel.boneMatrices as Float32Array, used = new Set(Array.from(g.index!.array as ArrayLike<number>)); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const i of used) { v.set(0, 0, 0); const x = P.getX(i), y = P.getY(i), z = P.getZ(i); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k), o = J.getComponent(i, k) * 12 /* je Knochen drei Zeilen zu vier Zahlen */, row = (r: number) => w * (T[o + r]! * x + T[o + r + 1]! * y + T[o + r + 2]! * z + T[o + r + 3]!); if (w) { v.x += row(0); v.y += row(4); v.z += row(8); } } v.applyMatrix4(m.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const k = (x1 - x0) / (y1 - y0); expect(k).toBeGreaterThan(0.2); if (k > 1.33) wide.push(`${id} ${weapon}: ${k.toFixed(2)}`); if (process.env.ZEIGEN) process.stderr.write(`${id} ${weapon} ${k.toFixed(2)} ${(x1 - x0).toFixed(2)}×${(y1 - y0).toFixed(2)}\n`); fig.dispose();
    }
    expect(wide).toEqual([]);
  });
});
