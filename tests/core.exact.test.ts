/** Der Kartenbau rechnet mit eigenen Winkelfunktionen, damit jeder Browser und der Dienst dieselbe Karte bekommen (src/core/exact.ts). */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atan2, cos, sin } from '../src/core/exact';
import { Rng } from '../src/core/rng';

/** Prüfsumme über alle Bits */
const bits = (l: number[]) => { const u = new Uint32Array(new Float64Array(l).buffer); let h = 2166136261; for (const v of u) h = Math.imul(h ^ v, 16777619) >>> 0; return h; };
const values = () => { const r = new Rng(7), l: number[] = []; for (let i = 0; i < 40000; i++) l.push((r.next() - 0.5) * [2, 14, 200, 90000][i % 4]!); for (let n = -40; n <= 40; n++) for (const e of [0, 1e-17, 1e-9, -1e-9, 1e-4]) l.push((n * Math.PI) / 4 + e); return l; };
const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = `${d}/${n}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });

describe('Winkelfunktionen für den Kartenbau', () => {
  it('liegen höchstens in der letzten Stelle neben Math und ergeben überall dieselben Bits', () => {
    const v = values(), w = [...v].reverse(), near = (a: number, b: number) => Math.abs(a - b) <= 4.5e-16 * Math.max(1, Math.abs(b));
    for (const [i, x] of v.entries()) { expect(near(sin(x), Math.sin(x)), `sin ${x}`).toBe(true); expect(near(cos(x), Math.cos(x)), `cos ${x}`).toBe(true); expect(near(atan2(x, w[i]!), Math.atan2(x, w[i]!)), `atan2 ${x} ${w[i]}`).toBe(true); }
    expect([bits(v.map(sin)), bits(v.map(cos)), bits(v.map((x, i) => atan2(x, w[i]!)))]).toMatchInlineSnapshot(`
      [
        354849852,
        3653558576,
        3698978565,
      ]
    `);
  });
  it('Achsen und Vorzeichen wie bei Math', () => { for (const [y, x] of [[0, 1], [0, -1], [-0, -1], [1, 0], [-1, 0], [0, 0], [-0, 0], [0, -0], [-0, -0], [-0, 1], [5, -0], [-5, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [1e-300, 1e300], [1e300, -1e-300]] as const) expect(Object.is(atan2(y, x), Math.atan2(y, x)) || Math.abs(atan2(y, x) - Math.atan2(y, x)) < 5e-16, `${y} ${x}`).toBe(true); });
  it('alles, was an der Karte baut, rechnet damit', () => {
    const bad = [...files('src/sim/world/gen'), ...files('src/sim/world/quests'), ...files('src/data/quests'), ...files('src/data/events'), ...files('src/data/doors'), ...files('src/sim/world/climb'), ...files('src/sim/world/doors'), 'src/sim/world/placing.ts', 'src/sim/world/generator.ts', 'src/sim/colliders.ts', 'src/sim/world/early.ts'].filter((f) => { const t = readFileSync(f, 'utf8'); return /\bMath\.(sin|cos|tan|atan2?|exp|pow|log|hypot)\b/.test(t) && !t.includes('import { exact as Math }'); }); expect(bad, "import { exact as Math } from '…/core/exact'").toEqual([]);
  });
});
