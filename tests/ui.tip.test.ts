import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

describe('Kurzinfo: Platz neben dem Element', () => {
  // iPhone 15 Pro quer: Aussparung links und rechts 59 px, Home-Leiste 21 px, dazu 8 px Luft
  const area = { left: 67, top: 8, right: 785, bottom: 364 }, cell = (left: number, top: number) => ({ left, top, right: left + 48, bottom: top + 48 });
  it('liegt nie unter Aussparung oder Home-Leiste', async () => {
    vi.stubGlobal('addEventListener', () => {}); const { placeTip } = await import('../src/ui/core/tip');
    for (let x = 67; x < 740; x += 13) for (let y = 8; y < 320; y += 17) for (const size of [{ width: 300, height: 120 }, { width: 560, height: 320 }]) {
      const p = placeTip(cell(x, y), size, area); expect(p.x).toBeGreaterThanOrEqual(area.left); expect(p.x + size.width).toBeLessThanOrEqual(area.right); expect(p.y).toBeGreaterThanOrEqual(area.top); expect(p.y + size.height).toBeLessThanOrEqual(area.bottom);
    }
    expect(placeTip(cell(100, 50), { width: 200, height: 100 }, area)).toEqual({ x: 158, y: 50 }); // rechts daneben
    expect(placeTip(cell(700, 50), { width: 200, height: 100 }, area)).toEqual({ x: 490, y: 50 }); // links daneben
    expect(placeTip(cell(100, 50), { width: 200, height: 500 }, area).y).toBe(8); // zu hoch: oben beginnt es
    vi.unstubAllGlobals();
  });
  it('Kurzinfos der Anzeige trennen nie Zahl und Einheit: Jede Beschreibung geht durch nbsp', () => {
    const raw = globSync('src/ui/hud/*.ts').flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => [...l.matchAll(/h\('p\.dim', (?!nbsp\()[^)]*\.desc\b/g)].map(() => `${f}:${i + 1}`))); expect(raw).toEqual([]);
  });
  it('die Liste der eigenen Segen rollt unter dem Finger, statt unten abgeschnitten zu sein', () => {
    expect(readFileSync('src/ui/hud/vitals.ts', 'utf8')).toContain("h('div.boon-list.scroll'"); const css = readFileSync('src/ui/styles/hud.css', 'utf8'), rule = /\.boon-list\{([^}]*)\}/.exec(css)![1]!; expect(rule).toContain('pointer-events:auto'); expect(rule).not.toContain('overflow:hidden');
  });
});
