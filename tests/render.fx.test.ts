import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Abilities, Synergies } from '../src/sim/registry';
import type { Zone } from '../src/contracts/sim';
import { hasShotLook } from '../src/render/fx/projectiles';
import { hasZoneLook } from '../src/render/fx/zonesLooks';
import { ZoneMotion } from '../src/render/fx/zoneMotion';
import { hasRecipe, shapeOf } from '../src/render/fx/recipes/named';
const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
/** alle Effektnamen, die Simulation und Inhalte senden */
function names() {
  const out = new Set<string>(), add = (s: string) => { for (const m of s.matchAll(/'([a-z]+(?:_[a-z]+)*)'/g)) out.add(m[1]!); };
  for (const f of [...files('src/sim'), ...files('src/data')]) {
    const t = readFileSync(f, 'utf8'); if (!/talents|affixes|items/.test(f)) for (const m of t.matchAll(/\bfx: ('[^,}\n]+|[a-z.]+ \? [^,}\n]+)/g)) add(m[1]!.replace(/^.*\?/, ''));
    for (const m of t.matchAll(/\b(?:burst|blast)\([^;\n]*?\}(?:\))?, '([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\b(?:beam|escapeBlink)\([^;\n]*?'([a-z_]+)'/g)) out.add(m[1]!);
    for (const m of t.matchAll(/\bblink\([^;\n]*?'([a-z_]+_step)'/g)) out.add(m[1]!);
    if (f.includes('/events/')) for (const m of t.matchAll(/\bfx\((?:[a-z]+\.)?w, [a-z.]+, ([^)]*)\)/g)) for (const q of (m[1]!.split(/, '(?:fire|ice|shadow|arcane|spirit)'|, [a-z]+ \?/)[0]!).matchAll(/'([a-z_]+)'/g)) out.add(q[1]!);
  }
  for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx) out.add(h.fx); return [...out].sort();
}
describe('Effektnamen', () => {
  it('jeder gesendete Name hat ein eigenes Rezept', () => { const l = names(); expect(l.length).toBeGreaterThan(110); expect(l.filter((n) => !hasRecipe(n))).toEqual([]); });
  it('jede Synergie hat eine eigene Geste', () => { expect(Synergies.ids().filter((id) => !hasRecipe(`syn_${id}`))).toEqual([]); });
  it('Kegel und Bahnen werden nie als Kreis gezeichnet', () => {
    const st = { s: null } as never, k = (fx: string, r: number) => shapeOf(st, { type: 'fx', fx, x: 0, z: 0, r, element: 'physical', dir: 0 }).k;
    expect(['earthsplitter', 'aftershock', 'lament', 'shield_bash', 'deathblades'].map((n) => k(n, 5))).toEqual(['rect', 'rect', 'cone', 'cone', 'cone']);
    for (const d of Abilities.all()) for (const h of d.hits ?? []) if (h.fx && (h.shape.k === 'rect' || h.shape.k === 'cone')) expect([h.fx, k(h.fx, h.shape.k === 'rect' ? h.shape.l : h.shape.r)]).toEqual([h.fx, h.shape.k]);
  });
});

/** Objektliteral um eine Fundstelle */
function literal(t: string, i: number) { let a = i, b = i, d = 0; while (a > 0) { a--; if (t[a] === '}') d++; else if (t[a] === '{' && d-- === 0) break; } d = 0; while (b < t.length) { if (t[b] === '{') d++; else if (t[b] === '}' && d-- === 0) break; b++; } return t.slice(a, b); }
/** Namen, die keine Zonen/Geschosse sind: Auftrittsarten, Tore, Waffen der Figuren */
const OTHER = new Set(['none', 'summon', 'emerge', 'portal', 'thorns', 'portcullis', 'veil', 'fire', 'sword_shield', 'staff', 'soulstaff', 'bow', 'look']);
describe('Darstellungsnamen', () => {
  it('jede Zone und jedes Geschoss hat eine eigene Zuordnung', () => {
    const zones = new Set<string>(), shots = new Set<string>(), either = new Set<string>();
    for (const f of [...files('src/sim'), ...files('src/data')]) { const t = readFileSync(f, 'utf8'); for (const m of t.matchAll(/\blook: ([^,}\n]+)/g)) for (const q of m[1]!.matchAll(/'([a-z_0-9]+)'/g)) { const x = literal(t, m.index), n = q[1]!; if (OTHER.has(n)) continue; (/\bshape\b/.test(x) ? zones : /\b(speed|pierce|homing|explode)\b/.test(x) ? shots : either).add(n); } }
    expect(zones.size).toBeGreaterThan(40); expect([...zones].filter((n) => !hasZoneLook(n)).sort()).toEqual([]); expect([...shots].filter((n) => !hasShotLook(n)).sort()).toEqual([]); expect([...either].filter((n) => !hasZoneLook(n) && !hasShotLook(n)).sort()).toEqual([]);
  });
  it('rotierende und wandernde Zonen laufen zwischen den Schritten weich, Sprünge bleiben Sprünge', () => {
    const m = new ZoneMotion(), z = { id: 1, x: 0, z: 0, rot: 3.1 } as Zone; m.at(z, 10, 1); z.rot = -3.1; z.x = 0.2; const a = { ...m.at(z, 11, 0.5) }; expect(Math.abs(Math.abs(a.rot) - Math.PI)).toBeLessThan(0.05); expect(a.x).toBeCloseTo(0.1); expect(m.at(z, 11, 1).x).toBeCloseTo(0.2); z.x = 9; expect(m.at(z, 12, 0.1).x).toBe(9);
  });
});
