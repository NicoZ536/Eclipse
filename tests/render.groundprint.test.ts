import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEAD, PAINT } from '../src/render/environment/ground';
import { densityFor, GroundPrint, PRINTED_GLSL } from '../src/render/environment/groundPrint';

interface Pass { rt: THREE.WebGLArrayRenderTarget; layer: number; cleared: boolean; at: [number, number] }
/** Grafikkarte, die nur mitschreibt, welche Kachel wohin gedruckt wird */
function desk(w = 1917, h = 884) {
  const passes: Pass[] = []; let rt: THREE.WebGLArrayRenderTarget | null = null, layer = 0, cleared = false;
  const gl = { domElement: { width: w, height: h }, autoClear: true, getRenderTarget: () => rt, setRenderTarget(t: THREE.WebGLArrayRenderTarget | null, l = 0) { rt = t; layer = l; cleared = false; }, clear() { cleared = true; }, render(scene: THREE.Scene) { const a = ((scene.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).uniforms.uAt!.value as THREE.Vector2; passes.push({ rt: rt!, layer, cleared, at: [a.x, a.y] }); } };
  return { gl: gl as unknown as THREE.WebGLRenderer, passes };
}
const kind = new THREE.Texture(), lay = (g: GroundPrint) => g.lay({}, kind, HEAD, PAINT), rect = (g: GroundPrint, k: 'uNear' | 'uFar') => (g.uniforms[k]!.value as THREE.Vector4).toArray() as [number, number, number, number];
/** rechnet den Shader nach: Liegt auf dem Platz, den er an jeder Stelle des gemeldeten Rechtecks liest, wirklich deren Boden? */
function honest(g: GroundPrint, held: Map<string, [number, number]>) {
  for (const k of ['uNear', 'uFar'] as const) {
    const [u, v, hu, hv] = rect(g, k); if (hu < 0) continue; const [pu, pv, nu] = (g.uniforms[`${k}Tile`]!.value as THREE.Vector4).toArray() as [number, number, number, number], nv = (g.uniforms[`${k}Tile`]!.value as THREE.Vector4).w, t = g.uniforms[`${k}A`]!.value as THREE.DataArrayTexture;
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const a = Math.floor((u - hu + (i / 12) * 2 * hu) * pu), b = Math.floor((v - hv + (j / 12) * 2 * hv) * pv), layer = a - nu * Math.floor(a / nu) + (b - nv * Math.floor(b / nv)) * nu; expect(held.get(`${t.uuid}/${layer}`)).toEqual([a * (t.image.width - 2), b * (t.image.height - 2)]); }
  }
}
const note = (held: Map<string, [number, number]>, passes: Pass[]) => { for (const p of passes.splice(0)) held.set(`${p.rt.texture.uuid}/${p.layer}`, p.at); };

describe('Vorabdruck des Bodens', () => {
  it('gelesen wird beim Gehen, Drehen und nach einem Sprung nie eine fremde Kachel', () => {
    const g = new GroundPrint(), { gl, passes } = desk(), held = new Map<string, [number, number]>(); lay(g); let x = -4, z = 6; g.aim(x, z); g.print(gl, 999); note(held, passes); expect(g.missing).toBe(0); honest(g, held);
    for (let i = 0; i < 500; i++) { const a = i < 200 ? 0.8 : i < 350 ? 3.3 : 5.1; x += Math.cos(a) * 0.09; z += Math.sin(a) * 0.09; if (i === 400) x += 70; /* versetzt */ g.aim(x, z); g.print(gl); note(held, passes); honest(g, held); }
    for (let i = 0; i < 90; i++) g.print(gl); expect(g.missing).toBe(0);
  });
  it('je Bild höchstens zwei kleine Durchgänge, jeder gelöscht statt geladen; im Stehen keiner', () => {
    const g = new GroundPrint(), { gl, passes } = desk(); lay(g); g.aim(50, 50); g.print(gl, 999); passes.length = 0; for (let i = 0; i < 20; i++) { g.aim(50 + (i % 2) * 0.02, 50); g.print(gl); } expect(passes.length).toBe(0); let most = 0, all = 0;
    for (let i = 1; i <= 600; i++) { passes.length = 0; g.aim(50 - i * 0.0636, 50 - i * 0.0636); /* 5,4 m je Sekunde bei 60 Bildern, im Bild nach oben */ g.print(gl); most = Math.max(most, passes.length); all += passes.length; expect(passes.every((p) => p.cleared)).toBe(true); expect(passes.reduce((n, p) => n + p.rt.width * p.rt.height * 8, 0)).toBeLessThan(0.8e6); }
    expect(most).toBe(2); expect(all / 600).toBeLessThan(1.1); expect(g.missing).toBeLessThan(20);
  });
  it('der Speicher bleibt unter 30 MB, und der Schärferegler ändert nichts', () => {
    const g = new GroundPrint(), { gl } = desk(); lay(g); g.aim(50, 50); g.print(gl, 999); const { uNearA, uFarA } = g.uniforms, size = (t: THREE.DataArrayTexture) => t.image.width * t.image.height * t.image.depth * 8; expect(size(uNearA!.value) + size(uFarA!.value)).toBeLessThan(30 * 1024 * 1024);
    expect([884, 813, 663, 600, 393, 200].map(densityFor)).toEqual([1, 1, 0.75, 0.75, 0.5, 0.375]); expect(densityFor(2160)).toBe(1); for (let h = 330; h < 3000; h += 7) { const fine = (densityFor(h) * 85) / (h / 13.24); expect(fine).toBeLessThan(1.27 * 1.52); if (h < 884) expect(fine).toBeGreaterThan(1.2); }
  });
  it('vier benachbarte Bildpunkte entscheiden immer gleich, auch wenn nur der schräg gegenüber anders liegt', () => {
    /* Ableitungen wie auf dem Gerät: Jeder Punkt kennt nur den neben und den über sich. Zerfällt eine Gruppe, stimmen ihre Ableitungen nicht, und an Rissen und Ufern stehen helle Punkte */
    const steps = PRINTED_GLSL.match(/off\+=fwidth\(off\);/g)?.length ?? 0; expect(PRINTED_GLSL).toContain('F.ready=off+fwidth(off)<=0.;');
    const widened = (q: number[]) => q.map((v, i) => v + Math.abs(q[i ^ 1]! - v) + Math.abs(q[i ^ 2]! - v));
    for (let bits = 0; bits < 16; bits++) { let q = [0, 1, 2, 3].map((i) => (bits >> i) & 1); for (let k = 0; k <= steps; k++) q = widened(q); const ready = q.map((v) => v <= 0); expect(new Set(ready).size, `Gruppe ${bits}`).toBe(1); expect(ready[0]).toBe(bits === 0); }
  });
  it('nach einem Kontextverlust liegt das Fenster, wo es lag', () => {
    const g = new GroundPrint(), { gl } = desk(); lay(g); g.aim(50, 50); g.print(gl, 999); g.aim(50.4, 50.2); g.print(gl, 999); const was = rect(g, 'uNear'); g.forget(); expect(rect(g, 'uNear')[2]).toBeLessThan(0); g.aim(50.4, 50.2); g.print(gl, 999); expect(rect(g, 'uNear')).toEqual(was);
  });
  it('ohne gültigen Druck hat kein Fenster eine Breite: Dann malt jeder Bildpunkt selbst', () => {
    const g = new GroundPrint(), { gl } = desk(), wide = () => [rect(g, 'uNear')[2] > 0, rect(g, 'uFar')[2] > 0]; expect(wide()).toEqual([false, false]); lay(g); g.aim(50, 50); g.print(gl, 999); expect(wide()).toEqual([true, true]);
    g.off = true; expect(wide()).toEqual([false, false]); g.print(gl, 999); expect(wide()).toEqual([false, false]); g.off = false; g.print(gl, 999); expect(wide()).toEqual([true, true]); g.drop(new THREE.Texture()); expect(wide()).toEqual([true, true]); g.drop(kind); expect(wide()).toEqual([false, false]); g.print(gl, 999); expect(wide()).toEqual([false, false]);
  });
});
