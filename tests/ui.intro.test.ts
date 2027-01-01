/** Die Tafel des Bossauftritts ist ausgeblendet, bevor Bossleiste und Ortstitel erscheinen: Oben angebracht läge sie sonst kurz auf beiden. */
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { INTRO_FADE } from '../src/ui/hud/logic';
import { Herald } from '../src/ui/hud/herald';
import type { HudFrame } from '../src/ui/hud/frame';
import type { BossIntro as Intro } from '../src/ui/hud/moments';

class Node { }
const node = (): any => { const on = new Set<string>(); return Object.assign(new Node(), { on, style: {}, textContent: '', animate() {}, classList: { contains: (k: string) => on.has(k), toggle: (k: string, v: boolean) => (v ? on.add(k) : on.delete(k)), add: (k: string) => on.add(k), remove: (k: string) => on.delete(k) }, setAttribute() {}, addEventListener() {}, append() {}, appendChild() {}, set className(_: string) {} }); };
let BossIntro: typeof Intro, Titles: any, Feed: any, pill: { left: number; top: number; width: number; height: number; bottom: number } | null = null;
beforeAll(async () => { vi.stubGlobal('Node', Node); vi.stubGlobal('Element', Node); vi.stubGlobal('document', { createElement: node, createTextNode: (t: string) => t, documentElement: {}, querySelector: () => (pill ? { getBoundingClientRect: () => pill } : null) }); vi.stubGlobal('addEventListener', () => {}); ({ BossIntro, Titles } = await import('../src/ui/hud/moments')); ({ Feed } = await import('../src/ui/hud/feed')); });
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
it('meldet „Alle Gegner besiegt“ nicht, solange ein Zwischengegner steht oder gerade antritt', () => {
  const says = new Herald<any>(), t = new Titles({ says }), cleared = { type: 'room', roomId: 1, what: 'cleared' }, f = (boss: unknown) => ({ busy: false, boss, s: { map: { rooms: [] } } }), boss = { hp: 10, dead: false, downed: false };
  t.event(cleared, f(boss)); expect(says.waiting).toHaveLength(0); t.event(cleared, f({ ...boss, dead: true })); expect(says.waiting).toHaveLength(1);
  t.event({ type: 'midboss', midboss: 'raven_hunter', what: 'intro' }, f(null)); expect(says.waiting).toHaveLength(0);
});
it('Funde, die neben den Joystick rücken, gehen auch dort unter die Meldung', () => {
  const feed = new Feed({}, 3) as any, box = { left: 10, right: 210, top: 110, bottom: 140 }; feed.el = { style: {}, getBoundingClientRect: () => box }; feed.rows = [{ el: { style: {}, offsetHeight: 30, getBoundingClientRect: () => box } }];
  feed.trim({ rects: [{ x0: 240, y0: 90, x1: 560, y1: 130, text: true }], discs: [{ x: 60, y: 170, r: 52 }], thumbs: [{ x0: 0, x1: 130, y0: 118, y1: 283 }], talk: null, w: 852, h: 283 });
  expect(feed.dx).toBeGreaterThan(40); expect(box.top + feed.dy).toBeGreaterThanOrEqual(130);
});
