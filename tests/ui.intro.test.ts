/** Die Tafel des Bossauftritts ist ausgeblendet, bevor Bossleiste und Ortstitel erscheinen: Oben angebracht läge sie sonst kurz auf beiden. */
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { INTRO_FADE } from '../src/ui/hud/logic';
import type { HudFrame } from '../src/ui/hud/frame';
import type { BossIntro as Intro } from '../src/ui/hud/moments';

class Node { }
const node = (): any => { const on = new Set<string>(); return Object.assign(new Node(), { on, style: {}, textContent: '', animate() {}, classList: { contains: (k: string) => on.has(k), toggle: (k: string, v: boolean) => (v ? on.add(k) : on.delete(k)), add: (k: string) => on.add(k), remove: (k: string) => on.delete(k) }, setAttribute() {}, addEventListener() {}, append() {}, appendChild() {}, set className(_: string) {} }); };
let BossIntro: typeof Intro, pill: { left: number; top: number; width: number; height: number; bottom: number } | null = null;
beforeAll(async () => { vi.stubGlobal('Node', Node); vi.stubGlobal('document', { createElement: node, createTextNode: (t: string) => t, documentElement: {}, querySelector: () => (pill ? { getBoundingClientRect: () => pill } : null) }); vi.stubGlobal('addEventListener', () => {}); ({ BossIntro } = await import('../src/ui/hud/moments')); });
afterAll(() => { vi.unstubAllGlobals(); });
it('blendet innerhalb ihrer eigenen Zeit aus', () => { const css = readFileSync('src/ui/styles/hud.css', 'utf8'), sec = Number(/\.intro\{[^}]*transition:opacity (\.?[\d.]+)s/.exec(css)![1]); expect(sec).toBeGreaterThan(0); expect(INTRO_FADE).toBeGreaterThanOrEqual(sec); });
/** Bild 852 × 393, Held in der Mitte, Boss oben; die Tafel steht oben oder unten */
function placed(at: typeof pill, bossY: number) {
  pill = at;  const intro = new BossIntro() as any, high = () => intro.el.on.has('at-top'); intro.band.getBoundingClientRect = () => (high() ? { left: 170, right: 560, top: 20, bottom: 66 } : { left: 170, right: 560, top: 325, bottom: 372 });
  const actor = (y: number) => ({ id: y, x: 0, y: 0, z: y, px: 0, pz: y, scale: 1, state: {}, radius: 0.5, stats: { maxHp: 1 } }), boss = actor(bossY), me = actor(200);
  const f = { dt: 0.1, busy: false, boss, eye: me, me, s: { alpha: 1, state: { actors: [] } }, cam: { at: (_x: number, y: number, z: number, p: any) => Object.assign(p ?? {}, { x: 426, y: z - y * 20, visible: true }) } } as unknown as HudFrame;
  intro.event({ type: 'bossIntro', bossId: 'mill_warden' }); intro.frame(f); return high();
}
it('deckt weder den Boss noch die Taste zum Ansprechen zu', () => {
  expect(placed(null, 60)).toBe(false); expect(placed({ left: 350, top: 330, width: 200, height: 48, bottom: 378 }, 60)).toBe(true); expect(placed(null, 350)).toBe(true);
});
