/** Truhen und Kisten stehen frei: Gemessen wird an den gezeichneten Modellen, nicht am Mittelpunkt. */
import { describe, expect, it } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
import { generateLevel } from '../src/sim/world/generator';
import { at } from '../src/sim/world/gen/prolog_sites';
import { unstick } from '../src/sim/world/gen/validate';
import type { MapCanvas } from '../src/sim/world/gen/canvas';
import { boxesOf, type Box } from './boxes.kit';

const buildings = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, base = { difficulty: 'wanderer' as const, buildings };
const road = (seed: number): MapSpec => ({ ...base, regionId: 'woods', seed, scene: 'prolog' });
/** Bis zu dieser Tiefe (m) lehnt nur etwas an */ const TOUCH = 0.1;
const bad = (l: Box[], max = TOUCH) => l.filter((b) => b.deep > max || b.slope > 0.3 || !b.near).map((b) => `${b.name} #${b.index} ${b.x.toFixed(1)}/${b.z.toFixed(1)} ${b.deep.toFixed(2)} m: ${b.hits.join(', ')}${b.near ? '' : ' unerreichbar'}`);

describe('Truhen und Kisten stehen frei', () => {
  // Der Startwert streut den Bewuchs am Rand; 11 gilt im Spiel
  it.each([11, 1, 2, 3])('erste Mission (%i): keine Truhe, Kiste und kein Fass steckt in Wand, Fels oder Requisite', (seed) => {
    const l = boxesOf(generateLevel(road(seed))); expect(l.filter((b) => b.what === 'chest')).toHaveLength(2); expect(l.filter((b) => b.what === 'break')).toHaveLength(10); expect(l.filter((b) => b.what === 'crate').length).toBeGreaterThan(3); expect(bad(l)).toEqual([]);
  }, 60000);
  it('die Messung schlägt an: Am alten Platz steckte die Truhe in der Hauswand', () => {
    const m = generateLevel(road(11)), i = m.interactables.find((o) => o.data.event === 'prolog_chest')!; Object.assign(i, at(131.4, -6.4)); const b = boxesOf(m).find((o) => o.index === m.interactables.indexOf(i))!; expect(b.by).toBe('house_ruin'); expect(b.deep).toBeGreaterThan(0.4);
    // … und der allgemeine Schritt holt sie dort heraus, ohne die Reihenfolge anzutasten
    const kinds = m.interactables.map((o) => o.kind); unstick({ ...m, open: (x: number, z: number) => !m.solid[Math.floor(z) * m.w + Math.floor(x)], hidden: () => false } as unknown as MapCanvas, m.spawn); expect(m.interactables.map((o) => o.kind)).toEqual(kinds); expect(boxesOf(m).find((o) => o.index === b.index)!.deep).toBeLessThanOrEqual(TOUCH);
  }, 60000);
  it.each([['w_strasse', 1], ['w_strasse', 2], ['w_heimweg', 1], ['w_heimweg', 2], ['w_heimweg', 3]])('die Straße als Auftragsort %s (%i)', (site, seed) => {
    const l = boxesOf(generateLevel({ ...base, regionId: 'woods', seed, quest: { id: 'probe', kind: 'hold', step: 'free', stage: 0, level: 5, site } })).filter((b) => b.what !== 'crate'); expect(l.length).toBeGreaterThan(6); expect(bad(l)).toEqual([]);
  }, 60000);
  it('gewürfelte Gebiete: Nichts ist unerreichbar, und kaum etwas steckt noch in Festem', () => {
    // Vor `unstick` waren es 3 %, jetzt 1 %; übrig bleiben ausladende Äste und Randgeröll, von denen die Simulation nichts weiß
    let n = 0, deep = 0; for (const regionId of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const) for (let seed = 1; seed < 7; seed++) for (const b of boxesOf(generateLevel({ ...base, regionId, seed }))) { if (b.what === 'crate') continue; n++; expect(b.near, `${regionId}/${seed} ${b.name}`).toBe(true); if (b.hits.some((h) => !h.startsWith('i_break') && +h.split(' ').pop()! >= 0.25)) deep++; }
    expect(n).toBeGreaterThan(500); expect(deep / n).toBeLessThan(0.02);
  }, 240000);
});
