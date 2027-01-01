/** Schwebende Zahlen und Wörter: gleichzeitige Treffer liegen nebeneinander, und was abprallt, sagt es einmal. */
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { SimEvent } from '../src/contracts/sim';
import { Numbers } from '../src/ui/hud/numbers';
import { Space } from '../src/ui/hud/space';
import type { HudFrame } from '../src/ui/hud/frame';

const node = (): any => ({ style: { setProperty() {}, removeProperty() {} }, className: '', textContent: '', offsetWidth: 80, children: [] as any[], classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, append(...x: any[]) { this.children.push(...x); }, appendChild(x: any) { this.children.push(x); } });
beforeAll(() => { vi.stubGlobal('Node', class {}); vi.stubGlobal('document', { createElement: node, createTextNode: (t: string) => t, documentElement: {} }); vi.stubGlobal('getComputedStyle', () => ({ fontSize: '16px' })); });
afterAll(() => { vi.unstubAllGlobals(); });
const ui = { app: { settings: { damageNumbers: true, reducedMotion: false } } } as any, me = { id: 1, team: 'heroes', x: 4, y: 0, z: 0, scale: 1, stats: { maxHp: 500 } }, foe = { id: 2, team: 'foes', x: 0, y: 0, z: 0, scale: 2, stats: { maxHp: 9000 } };
const frame = { busy: false, dt: 1 / 60, me, byId: new Map<number, any>([[1, me], [2, foe]]), cam: { at: (x: number, _y: number, z: number, p: any) => Object.assign(p, { x: 400 + x * 30, y: 200 + z * 25, visible: true }) }, space: { fit: () => true, claim() {} } } as unknown as HudFrame;
const hit = (amount: number, element: string, crit = false) => ({ type: 'hit', srcId: 1, dstId: 2, x: 0, z: 0, amount, crit, element, heavy: false, blocked: false, shielded: false, dot: false, dir: 0 }) as SimEvent;
const pool = (n: Numbers) => (n as any).pool.filter((p: any) => p.t < p.life) as { dx: number; dy: number; w: number; h: number; el: any }[];

it('„Immun“ steht einmal da, auch wenn jeder Schlag abprallt', () => {
  const n = new Numbers(ui, 24); for (let i = 0; i < 20; i++) { n.event({ type: 'miss', dstId: 2, reason: 'invulnerable' }, frame); n.event(hit(0, 'physical'), frame); n.frame(frame); }
  expect(pool(n)).toHaveLength(1);
});
it('sechs Treffer zugleich überdecken einander nicht', () => {
  const n = new Numbers(ui, 24); [['physical', 1714], ['shadow', 616], ['fire', 1273], ['ice', 184], ['arcane', 1262], ['nature', 200]].forEach(([e, v]) => n.event(hit(v as number, e as string), frame));
  const l = pool(n); expect(l).toHaveLength(6); for (const a of l) for (const b of l) if (a !== b) expect(Math.abs(a.dx - b.dx) >= (a.w + b.w) / 2 - 1 || Math.abs(a.dy - b.dy) >= (a.h + b.h) / 2 - 1).toBe(true);
});
it('auch im dichtesten Kampf liegt nie eine Zahl auf einer anderen: Ist alles belegt, weicht die älteste', () => {
  const n = new Numbers(ui, 40), kinds = ['physical', 'shadow', 'fire', 'ice', 'arcane', 'nature', 'lightning', 'spirit', 'holy']; for (let i = 0; i < 90; i++) {
    n.event(hit(100 + i * 37, kinds[i % 9]!, i % 5 === 0), frame); n.frame(frame); const l = pool(n).filter((p: any) => p.t > 1e-3) as any[], rise = (p: any) => (1 - (1 - p.t / p.life) ** 3) * 24;
    for (const a of l) for (const b of l) if (a !== b) expect(Math.abs(a.dx - b.dx) >= (a.w + b.w) / 2 - 1 || Math.abs(a.dy - rise(a) - b.dy + rise(b)) >= (a.h + b.h) / 2 - 1).toBe(true);
  }
});
it('auch neben einer wandernden Figur', () => {
  const n = new Numbers(ui, 24); ['physical', 'shadow', 'fire', 'ice'].forEach((e, i) => { foe.x = i * 0.8; n.event(hit(1500, e), frame); n.frame(frame); }); const l = pool(n) as any[]; foe.x = 0;
  for (const a of l) for (const b of l) if (a !== b) expect(Math.abs(a.x * 30 + a.dx - b.x * 30 - b.dx) >= (a.w + b.w) / 2 - 1 || Math.abs(a.dy - b.dy) >= (a.h + b.h) / 2 - 1).toBe(true);
});
it('der Name eines gemeinsamen Angriffs weicht einer Ansage im nächsten Bild aus', () => {
  const space = new Space(); space.w = 852; space.h = 393; const f = { ...frame, space } as unknown as HudFrame, n = new Numbers(ui, 24), title = { x0: 300, x1: 620, y0: 150, y1: 215, text: true };
  n.event({ type: 'synergy', id: 'bulwark', name: 'Bollwerk-Aufladung', x: 1, z: 0 } as never, f); space.begin(); n.frame(f); const at = () => { const [p] = pool(n) as any[], m = /translate(?:3d)?\(([-\d.]+)px,\s*([-\d.]+)px/.exec(p.el.style.transform ?? ''); return { x: Number(m?.[1]), y: Number(m?.[2]), w: p.w, h: p.h, seen: p.el.style.opacity !== '0' }; };
  const over = (q: ReturnType<typeof at>) => q.seen && Math.abs(q.x - 460) < (q.w + 320) / 2 && q.y - q.h / 2 < title.y1 && q.y + q.h / 2 > title.y0; expect(over(at())).toBe(true);
  space.rects.push(title); space.begin(); n.frame(f); expect(over(at())).toBe(false);
});
