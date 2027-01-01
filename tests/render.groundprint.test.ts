import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEAD, PAINT } from '../src/render/environment/ground';
import { densityFor, GroundPrint } from '../src/render/environment/groundPrint';

interface Pass { rt: THREE.WebGLRenderTarget; box: [number, number, number, number] | null; at: [number, number] }
/** Grafikkarte, die nur mitschreibt, welcher Ausschnitt gedruckt wird */
function desk() {
  const passes: Pass[] = []; let rt: THREE.WebGLRenderTarget | null = null, mat: THREE.RawShaderMaterial | null = null;
  const gl = { autoClear: true, getRenderTarget: () => rt, setRenderTarget(t: THREE.WebGLRenderTarget | null) { rt = t; }, clear() {}, render(scene: THREE.Scene) { mat = (scene.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial; const s = rt!.scissor, a = mat.uniforms.uAt!.value as THREE.Vector2; passes.push({ rt: rt!, box: rt!.scissorTest ? [s.x, s.y, s.z, s.w] : null, at: [a.x, a.y] }); } };
  return { gl: gl as unknown as THREE.WebGLRenderer, passes };
}
/** Was zuletzt an jeder Stelle einer Lage liegt: die Ecke des Fensters, für das gedruckt wurde, in Texeln des Bodens */
class Mirror {
  private u: Int32Array; private v: Int32Array;
  constructor(private w: number, private h: number, private every: number) { this.u = new Int32Array(w * h).fill(1e9); this.v = new Int32Array(w * h).fill(1e9); }
  put(p: Pass) { const [x, y, w, h] = p.box ?? [0, 0, this.w, this.h], wrap = (t: number, a: number, n: number) => a + ((((t - a) % n) + n) % n); for (let j = y; j < y + h; j += 1) { if (j % this.every) continue; for (let i = x; i < x + w; i++) { if (i % this.every) continue; this.u[j * this.w + i] = wrap(i, p.at[0], this.w); this.v[j * this.w + i] = wrap(j, p.at[1], this.h); } } }
  /** Liegt überall im Fenster ab `at` der richtige Boden? */
  holds(at: [number, number]) { const wrap = (t: number, a: number, n: number) => a + ((((t - a) % n) + n) % n); for (let j = 0; j < this.h; j += this.every) for (let i = 0; i < this.w; i += this.every) if (this.u[j * this.w + i] !== wrap(i, at[0], this.w) || this.v[j * this.w + i] !== wrap(j, at[1], this.h)) return false; return true; }
}
const kind = new THREE.Texture(), lay = (g: GroundPrint) => g.lay({}, kind, HEAD, PAINT);

describe('Vorabdruck des Bodens', () => {
  it('beim Gehen liegt im Fenster immer der richtige Boden, auch über den Rand der Textur und quer', () => {
    const g = new GroundPrint(), { gl, passes } = desk(), mirrors = new Map<THREE.WebGLRenderTarget, Mirror>(), last = new Map<THREE.WebGLRenderTarget, [number, number]>(); lay(g); let x = 40, z = 60, seen = 0, whole = 0;
    for (let i = 0; i < 260; i++) {
      const a = i < 120 ? 0.4 : i < 200 ? 3.3 : 5.1; x += Math.cos(a) * 0.35; z += Math.sin(a) * 0.35; if (i === 230) x += 70; /* versetzt: alles neu */ g.aim(x, z); g.print(gl);
      for (; seen < passes.length; seen++) { const p = passes[seen]!; if (!p.box) whole++; let m = mirrors.get(p.rt); if (!m) mirrors.set(p.rt, (m = new Mirror(p.rt.width, p.rt.height, 16))); m.put(p); last.set(p.rt, p.at); }
      if (i % 10 === 9) for (const [rt, m] of mirrors) expect(m.holds(last.get(rt)!)).toBe(true);
    }
    expect(mirrors.size).toBe(2); expect(whole).toBe(4); // zwei Lagen am Anfang, zwei nach dem Versetzen
  });
  it('druckt nur, wenn der Blickpunkt weit genug gewandert ist, und nie beide Lagen in einem Bild', () => {
    const g = new GroundPrint(), { gl, passes } = desk(); lay(g); g.aim(50, 50); g.print(gl); passes.length = 0; for (let i = 0; i < 10; i++) { g.aim(50 + i * 0.05, 50); g.print(gl); } expect(passes).toHaveLength(0);
    for (let i = 0; i < 60; i++) { passes.length = 0; g.aim(51 + i * 0.1, 50 + i * 0.1); g.print(gl); expect(new Set(passes.map((p) => p.rt)).size).toBeLessThanOrEqual(1); }
  });
  it('druckt nie feiner als das Anderthalbfache des Bildes und höchstens in voller Dichte', () => {
    // kurze Bildseite: iPhone voll, mit gesenkter Schärfe, kleine Fenster, großer Bildschirm
    expect([884, 813, 663, 600, 393, 200].map(densityFor)).toEqual([1, 1, 0.75, 0.75, 0.5, 0.375]); expect(densityFor(2160)).toBe(1); for (let h = 330; h < 3000; h += 7) { const fine = (densityFor(h) * 85) / (h / 13.24); expect(fine).toBeLessThan(1.27 * 1.52); if (h < 884) expect(fine).toBeGreaterThan(1.2); }
  });
  it('nach einem Kontextverlust liegt das Fenster, wo es lag', () => {
    const g = new GroundPrint(), { gl } = desk(), where = () => (g.uniforms.uNear!.value as THREE.Vector4).toArray(); lay(g); g.aim(50, 50); g.print(gl); g.aim(50.4, 50.2); g.print(gl); const was = where(); g.forget(); g.aim(50.4, 50.2); g.print(gl); expect(where()).toEqual(was);
  });
  it('ohne gültigen Druck hat kein Fenster eine Breite: Dann malt jeder Bildpunkt selbst', () => {
    const g = new GroundPrint(), { gl } = desk(), wide = () => [g.uniforms.uNear!, g.uniforms.uFar!].map((u) => (u.value as THREE.Vector4).z > 0); expect(wide()).toEqual([false, false]); lay(g); g.aim(50, 50); g.print(gl); expect(wide()).toEqual([true, true]);
    g.off = true; expect(wide()).toEqual([false, false]); g.print(gl); expect(wide()).toEqual([false, false]); g.off = false; g.print(gl); expect(wide()).toEqual([true, true]); g.drop(new THREE.Texture()); expect(wide()).toEqual([true, true]); g.drop(kind); expect(wide()).toEqual([false, false]); g.print(gl); expect(wide()).toEqual([false, false]);
  });
});
