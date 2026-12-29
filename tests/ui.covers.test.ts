import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { hidesAll, solidColor } from '../src/ui/core/covers';
import { Uploads } from '../src/render/warm';

/** Nachgestelltes Fenster in einer Hülle in der Wurzel, mit berechneten Stilen */
const box = (l: number, t: number, r: number, b: number) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
const plain = { opacity: '1', visibility: 'visible', display: 'block', clipPath: 'none', filter: 'none', mixBlendMode: 'normal', maskImage: 'none', backgroundColor: 'rgb(28, 24, 40)' };
function scene(own: Partial<typeof plain> = {}, wrap: Partial<typeof plain> = {}, rect = box(0, 0, 852, 393), moving = false) {
  const root = { getBoundingClientRect: () => box(0, 0, 852, 393), style: plain, parentElement: null }, hull = { style: { ...plain, ...wrap }, parentElement: root }, el = { getBoundingClientRect: () => rect, style: { ...plain, ...own }, parentElement: hull, getAnimations: () => (moving ? [1] : []) };
  vi.stubGlobal('getComputedStyle', (e: { style: unknown }) => e.style); const r = hidesAll(el as unknown as HTMLElement, root as unknown as HTMLElement); vi.unstubAllGlobals(); return r;
}
describe('Fenster deckt das Spielbild ab', () => {
  it('nur mit voller Fläche, deckender Farbe und ohne Blende oder Bewegung', () => {
    expect(scene()).toBe(true); expect(scene({}, {}, box(20, 0, 832, 393))).toBe(false); expect(scene({}, {}, box(0, 0, 852, 380))).toBe(false); expect(scene({ backgroundColor: 'rgba(28, 24, 40, 0.98)' })).toBe(false); expect(scene({ clipPath: 'inset(3px)' })).toBe(false); expect(scene({}, { opacity: '0.9' })).toBe(false); expect(scene({}, {}, undefined, true)).toBe(false);
  });
  it('hält unbekannte Farbangaben für durchsichtig', () => { for (const c of ['rgb(0, 0, 0)', 'rgb(1 2 3)']) expect(solidColor(c)).toBe(true); for (const c of ['rgba(0, 0, 0, 0)', 'transparent', 'color(srgb 0 0 0 / .5)', 'rgb(1 2 3 / 0.5)', '']) expect(solidColor(c)).toBe(false); });
  it('das Vorabladen wartet, solange nicht gezeichnet wird, und verliert nichts', () => {
    const scene = new THREE.Scene(), u = new Uploads(scene), g = new THREE.BufferGeometry(); u.add(g); u.held = true; expect(u.next()).toBe(false); expect(scene.children).toHaveLength(0); u.held = false; expect(u.next()).toBe(true); expect((scene.children[0] as THREE.Mesh).geometry).toBe(g); expect(u.next()).toBe(false);
  });
});
