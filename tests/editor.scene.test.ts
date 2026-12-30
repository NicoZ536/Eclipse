import { describe, expect, it } from 'vitest';
import type { Transform } from '../src/editor/core/scene';
import { FREE, align, common, distribute, follow, middle, moved, onAxis, onPlane, scaled, scatter, snapTo, toSegment, turned, wrap } from '../src/editor/modules/scene/math';
import { CATEGORIES, propCategory, propName } from '../src/editor/modules/scene/names';
import { rowChange, rowTransform, tidy } from '../src/editor/modules/scene/store';
import { dayAt, envOf, ENV_FIELDS, MOODS, shape as env } from '../src/pack/shape/environment';
import { brush, cellOf, fillOf, groundOf, region, shape as terrain } from '../src/pack/shape/terrain';
import { loadAllPlans } from '../src/render/props/plans';
import { PropDefs } from '../src/render/props/kit';

const t = (x = 0, y = 0, z = 0, turn = 0, k = 1): Transform => ({ position: { x, y, z }, rotation: { x: 0, y: turn, z: 0 }, scale: { x: k, y: k, z: k } });
const FLAT = { move: ['x', 'z'] as const, rotate: ['y'] as const, scale: 'uniform' as const };

describe('Anfasser', () => {
  it('rastet sauber ein und hält Winkel in ±180°', () => { expect(snapTo(1.26, 0.5)).toBe(1.5); expect(snapTo(1.26, 0)).toBe(1.26); expect(snapTo(0.30000000000000004, 0.1)).toBe(0.3); expect(wrap(270)).toBe(-90); expect(wrap(-540)).toBe(-180); });
  it('bewegt nur, was sich bewegen darf', () => { expect(moved(t(1, 0, 1), { x: 1, y: 5, z: 2 }, FLAT).position).toEqual({ x: 2, y: 0, z: 3 }); expect(common([FREE, FLAT]).scale).toBe('uniform'); expect(common([FLAT, FLAT]).rotate).toEqual(['y']); expect(common([])).toEqual({ move: [], rotate: [], scale: 'none' }); });
  it('dreht mehrere um ihre Mitte, einzelne auf der Stelle', () => { const o = turned(t(1), 'y', 90, { x: 0, y: 0, z: 0 }, FLAT); expect(o.position.x).toBeCloseTo(0); expect(o.position.z).toBeCloseTo(-1); expect(o.rotation.y).toBe(90); expect(turned(t(1), 'y', 90, null, FLAT).position.x).toBe(1); });
  it('vergrößert gleichmäßig oder je Achse, nie auf null', () => { expect(scaled(t(), { x: 2, y: 1, z: 1 }, null, FLAT).scale).toEqual({ x: 2, y: 2, z: 2 }); expect(scaled(t(), { x: 2, y: 1, z: 1 }, null, FREE).scale).toEqual({ x: 2, y: 1, z: 1 }); expect(scaled(t(), { x: 0, y: 0, z: 0 }, null, FREE).scale.x).toBe(0.05); });
  it('Kinder folgen Lage, Drehung und Größe der Gruppe und kommen genau zurück', () => { const a = t(10, 0, 10), b = t(12, 0, 9, 90, 2), c = t(11, 0, 10), d = follow(c, a, b, FREE); expect(d.position.x).toBeCloseTo(12); expect(d.position.z).toBeCloseTo(7); expect(d.scale.x).toBe(2); const back = follow(d, b, a, FREE); expect(back.position.x).toBeCloseTo(11, 3); expect(back.position.z).toBeCloseTo(10, 3); });
  it('richtet aus und verteilt', () => { const l = [t(0), t(1), t(10)]; expect(align(l, 'x', 'max').map((q) => q.position.x)).toEqual([10, 10, 10]); expect(distribute(l, 'x').map((q) => q.position.x)).toEqual([0, 5, 10]); expect(middle(l.map((q) => q.position)).x).toBeCloseTo(11 / 3); });
  it('liest den Zeiger auf Achse und Ebene', () => { const r = { origin: { x: 3, y: 5, z: 0 }, direction: { x: 0, y: -1, z: 0 } }; expect(onPlane(r, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toEqual({ x: 3, y: 0, z: 0 }); expect(onAxis(r, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).toBeCloseTo(3); expect(onAxis(r, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toBeNull(); expect(toSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3); });
  it('streut mit Abstand', () => { let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), l = scatter(0, 0, 5, 12, 1, [{ x: 0, z: 0 }], rnd); expect(l.length).toBeGreaterThan(8); for (const [i, p] of l.entries()) { expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(5); expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(1); for (const q of l.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(1); } });
});

describe('Ablage der Szene', () => {
  it('rechnet Lage und Werte ohne Verlust um', () => { const row = { x: 3, z: 4, rot: Math.PI / 2, scale: 1.4 }, q = rowTransform('prop', row); expect(q.rotation.y).toBe(90); const c = rowChange('prop', q); expect(c.rot).toBeCloseTo(row.rot, 6); expect(c.scale).toBe(1.4); expect(rowChange('spot', q)).toHaveProperty('facing'); });
  it('behält nur echte Änderungen', () => { const d = { scenes: { a: { changed: { x: {} }, made: {}, about: { y: {} } }, b: { changed: { x: { x: 1 } }, made: {}, about: {} } }, layers: {} }; tidy(d); expect(Object.keys(d.scenes)).toEqual(['b']); });
  it('jede Requisite des Spiels hat einen deutschen Namen und eine Gruppe', async () => { await loadAllPlans(); const bare = Object.keys(PropDefs).filter((k) => propName(k) === k); expect(bare).toEqual([]); for (const k of Object.keys(PropDefs)) expect(CATEGORIES).toContain(propCategory(k)); });
});

describe('Abschnitt terrain', () => {
  it('packt Bodenart und Füllung in eine Zahl', () => { for (const [g, f] of [[0, 0], [15, 7], [4, 5]] as const) { const c = cellOf(g, f); expect([groundOf(c), fillOf(c)]).toEqual([g, f]); } });
  it('Pinsel und Füllen', () => { expect(brush(5.5, 5.5, 0.5).length).toBe(1); expect(brush(5.5, 5.5, 1.5, true).length).toBe(9); const m = [0, 0, 1, 0, 1, 1, 0, 0, 0]; expect(region(3, 3, 0, 0, (i) => m[i]!).length).toBe(6); expect(region(3, 3, 2, 0, (i) => m[i]!).length).toBe(3); });
  it('prüft fremde Daten', () => { expect(terrain.check({ scenes: { a: { '3,4': 11 } } }).scenes.a).toEqual({ '3,4': 11 }); expect(() => terrain.check({ scenes: { a: { 'x': 1 } } })).toThrow(/unlesbar/); expect(() => terrain.check({ scenes: { a: { '1,1': 9999 } } })).toThrow(/unlesbar/); });
});

describe('Abschnitt environment', () => {
  it('Tageszeit läuft ohne Sprung rund', () => { expect(dayAt(24)).toEqual(dayAt(0)); let last = Number(dayAt(0).moonI); for (let h = 0.05; h <= 24; h += 0.05) { const now = Number(dayAt(h).moonI); expect(Math.abs(now - last)).toBeLessThan(0.1); last = now; expect(String(dayAt(h).fog)).toMatch(/^#[0-9a-f]{6}$/); } });
  it('Vorlagen und Tageszeit nennen nur bekannte Felder in ihren Grenzen', () => { for (const v of [...MOODS.map((m) => m.v), dayAt(5), dayAt(18)]) for (const [k, x] of Object.entries(v)) { if (k === 'hour') continue; const f = ENV_FIELDS.find((q) => q.key === k); expect(f, k).toBeTruthy(); if (f!.type === 'number') expect(Number(x) >= f!.min! && Number(x) <= f!.max!, `${k} ${x}`).toBe(true); } for (const m of MOODS) expect(env.check({ scenes: { woods: m.v } }).scenes.woods).toEqual(m.v); });
  it('der Auftrag geht dem Gebiet vor', () => { const d = { scenes: { woods: { fogNear: 1, fogFar: 9 }, 'woods/q': { fogFar: 5 } } }; expect(envOf(d, { regionId: 'woods', seed: 1, quest: { id: 'q' } })).toEqual({ fogNear: 1, fogFar: 5 }); expect(envOf(d, { regionId: 'woods', seed: 1 })).toEqual({ fogNear: 1, fogFar: 9 }); });
  it('weist Unbrauchbares ab', () => { expect(() => env.check({ scenes: { a: { fog: 'rot' } } })).toThrow(/Nebelfarbe/); expect(() => env.check({ scenes: { a: { weather: 'hagel' } } })).toThrow(/Wetter/); expect(env.check({ scenes: { a: { quatsch: 1 } } }).scenes.a).toEqual({}); });
});

describe('Werkzeugleiste', () => {
  it('hält Bewegen offen und ordnet den Rest in Gruppen, auch Unbekanntes', async () => { const { sortTools } = await import('../src/editor/shell/toolbar'), b = (group: string, id = group) => ({ id, title: id, icon: 'cube', group, command: `x.${id}` }), r = sortTools([b('ai'), b('transform'), b('how'), b('physics'), b('neu')]); expect(r.fixed.map((t) => t.id)).toEqual(['transform']); expect(r.sets.map((s) => [s.title, s.tools.length])).toEqual([['Hilfen', 1], ['Figuren', 2], ['Weitere', 1]]); });
});
