import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { type Directory, buildDirectory, patternOf, wordsIn } from '../tools/editor/verzeichnis';

const ROOT = resolve(import.meta.dirname, '..');
describe('Verzeichnis der Dateien', () => {
  let d: Directory; beforeAll(() => { d = buildDirectory(ROOT); }); const file = (p: string) => d.files.find((f) => f.p === p)!;
  it('nennt jede Datei mit echten Maßen', () => {
    expect(d.files.length).toBeGreaterThan(1800); for (const f of d.files.filter((_, i) => i % 97 === 0)) expect(existsSync(resolve(ROOT, f.p)), f.p).toBe(true);
    expect(file('public/icons/icon-512.png').i).toEqual([512, 512]); expect(file('public/icons/emblem.svg').i).toHaveLength(2); const m = file('src/render/imported/data/lost.bin').m!; expect(m.k).toBe('figure'); expect(m.t[0]).toBeGreaterThan(m.t[1]); expect(m.t[1]).toBeGreaterThan(m.t[2]); expect(m.b).toBeGreaterThan(10); expect(m.y).toBeGreaterThan(0.5); expect(m.y).toBeLessThan(4);
    for (const f of d.files) if (f.p.startsWith('public/audio/') && f.p.endsWith('.mp3')) expect(f.s?.[0], f.p).toBeGreaterThan(0); for (const f of d.files) if (/portraits|public\/gegner/.test(f.p)) expect(f.i?.[0], f.p).toBeGreaterThan(10);
  });
  it('findet Namen dort, wo sie stehen', () => { const at = d.words.em_fire!, s = d.sources[at[0]!]!; expect(at.length % 2).toBe(0); expect([...Array(at.length / 2)].map((_, i) => d.sources[at[i * 2]!])).toContain('src/audio/sources.ts'); expect(s.startsWith('src/')).toBe(true); expect(d.words.campfire).toBeDefined(); expect(d.sources.some((x) => x.startsWith('src/editor'))).toBe(false); });
  it('erkennt zusammengesetzte Namen', () => { expect(patternOf('ak_boss_tod_${id}')!.test('ak_boss_tod_ash_tyrant')).toBe(true); expect(patternOf('${a}${b}')).toBeNull(); expect(patternOf('Text mit ${x} darin')).toBeNull(); expect(d.patterns.ak_boss_tod_ash_tyrant).toBeDefined(); });
  it('überspringt Kommentare und zählt Zeilen', () => { const w = wordsIn("// 'nein'\nconst a = { feuer: 'eins zwei' };\n/* \"nein\" */ f(`drei\nvier`)"); expect(w.words).toEqual([['feuer', 2], ['eins', 2], ['zwei', 2], ['drei', 3], ['vier', 4]]); });
});
