/** Ladeweg im Spiel: Format, Netze am Skelett, Ausrüstung, Rückfall aufs bisherige Modell (src/render/imported) */
import './packs.all';
import '../src/data/items';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FigureLook } from '../src/contracts/sim';
import { MOVE } from '../src/render/core/move';
import { THEMES } from '../src/render/environment/theme';
import { figureModel, figureModelSteps } from '../src/render/figures';
import { RiggedFigure } from '../src/render/figures/figure';
import type { FigureModel } from '../src/render/figures/model';
import { groundSize } from '../src/render/fx/lootGear';
import { stagedGeometry, stagePlan } from '../src/render/geo/stages';
import { OUTLINE_KINDS, stepped, unstepped } from '../src/data/items/looks/outlines';
import { allShapes, gearShapes, settled } from '../src/ui/icons/outline';
import { wareArt } from '../src/ui/icons/ware';
import { allOutlines, packed } from '../tools/modelle/umriss';
import { importedFile, whenImported } from '../src/render/imported';
import { groundMesh } from '../src/render/imported/build';
import { decodeModel } from '../src/render/imported/format';
import { IMPORTED, importedName } from '../src/render/imported/table';
import { qualityFor } from '../src/render/quality';
import { propGeometry } from '../src/render/props';
import '../src/render/props/imported';
import type { Settings } from '../tools/modelle/angaben';
import { convert } from '../tools/modelle/umwandler';
import { man, read, tubes } from './modelle.kit';

/** Einträge des Spiels, bevor die Tests ihre eigenen setzen und wieder löschen */
const DRAWN = allOutlines();
const ENTRIES = Object.values(IMPORTED).flatMap((list) => Object.values(list)).filter(Boolean);
/** Dateien, die der nachgemachte Lader kennt; fehlt eine, scheitert er wie im Netz */
const store = vi.hoisted(() => new Map<string, Uint8Array>());
vi.mock('../src/render/imported/loader', async () => {
  const make = await vi.importActual('../src/render/imported/build'), { decodeModel: decode } = await vi.importActual<typeof import('../src/render/imported/format')>('../src/render/imported/format');
  return { loadModel: async (name: string) => { const f = store.get(name); if (!f) throw new Error('fehlt'); return { name, data: decode(f.slice().buffer), make }; } };
});

const HERO: FigureLook = { weapon: 'greatsword', armorTier: 2, weaponTier: 2, tint: '#2f5fb0' }, SWORD = 'w_greatsword_briar';
/** grober Mensch: Rumpf, Kopf, Arme, Beine */
const doll = () => tubes([{ a: [0, 0.85, 0], b: [0, 1.5, 0], r: 0.15, swatch: 0 }, { a: [0, 1.5, 0], b: [0, 1.9, 0], r: 0.1, swatch: 2 }, ...[1, -1].flatMap((m) => [{ a: [m * 0.24, 1.43, 0] as [number, number, number], b: [m * 0.45, 0.85, 0] as [number, number, number], r: 0.05, swatch: 1 }, { a: [m * 0.11, 0.92, 0] as [number, number, number], b: [m * 0.11, 0, 0] as [number, number, number], r: 0.07, swatch: 3 }])]);
let hero: Uint8Array, item: Uint8Array, prop: Uint8Array;
beforeAll(async () => {
  hero = (await convert(doll(), { kind: 'figure', id: 'guardian', center: 'none' })).file; item = (await convert(tubes([{ a: [0, 0, 0], b: [0, 1.4, 0], r: 0.05, swatch: 1 }]), { kind: 'item', id: SWORD })).file;
  prop = (await convert(tubes([{ a: [0, 0, 0], b: [0, 1, 0], r: 0.3, swatch: 2 }]), { kind: 'prop', id: 'crate' })).file;
});
afterEach(() => { for (const list of Object.values(IMPORTED)) for (const id of Object.keys(list)) delete list[id]; vi.restoreAllMocks(); });
/** Aufbau in Schritten, wie ihn die Bühne geht: Er wartet auf seine Dateien */
async function build(id: string, look: FigureLook | null, detail: number): Promise<FigureModel> { const steps = figureModelSteps(id, look, detail); for (;;) { const r = steps.next(); if (r.done) return r.value; if (r.value === 'wait') await new Promise((ok) => setTimeout(ok, 5)); } }
const tris = (g: THREE.BufferGeometry) => (g.userData.body as number) / 3;

describe('Anfordern', () => {
  it('holt alle Dateien zugleich, nicht eine nach der anderen', async () => {
    const names = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6']; for (const n of names) store.set(n, item);
    const since = performance.now(); await new Promise<void>((done) => whenImported(names, done)); expect(performance.now() - since).toBeLessThan(names.length * 200 * 0.6); expect(names.every((n) => importedFile(n))).toBe(true);
  });
});
describe('Format', () => {
  it('liest, was der Umwandler schrieb: Gewichte, Richtungen, Punktnummern', () => {
    const d = read(hero); expect(d.kind).toBe('figure'); expect(hero.length).toBeLessThan(150_000); expect(Math.max(...d.lists.flatMap((l) => [l.reduce((m, v) => Math.max(m, v), 0)]))).toBe(d.n - 1);
    for (let v = 0; v < d.n; v++) { expect([0, 1, 2, 3].reduce((s, k) => s + d.skinWeight[v * 4 + k]!, 0)).toBeCloseTo(1, 5); expect(Math.hypot(...d.normal.subarray(v * 3, v * 3 + 3))).toBeCloseTo(1, 4); }
  });
  it('Beschädigtes wirft, statt Unsinn zu zeigen', () => { expect(() => decodeModel(new ArrayBuffer(4))).toThrow('Format'); expect(() => decodeModel(hero.slice(0, hero.length >> 1).buffer)).toThrow(); const bad = hero.slice(); bad[0] = 0; expect(() => decodeModel(bad.buffer)).toThrow('Format'); });
});

describe('Figur', () => {
  it('trägt den neuen Körper und behält Skelett, Haltung und Waffe', async () => {
    const old = figureModel('guardian', HERO, 0.78); store.set('t_hero', hero); IMPORTED.figures.guardian = 't_hero'; const m = await build('guardian', { ...HERO, tint: '#2f5fb0', weaponTier: 3 }, 0.78);
    expect(m.rig.names).toEqual(old.rig.names); expect(m.style).toBe(old.style); expect(m.far && m.solid && m.limits).toBeTruthy(); expect(tris(m.geometry)).toBeLessThan(tris(old.geometry)); expect(tris(m.far!)).toBeLessThanOrEqual(tris(m.geometry)); expect(tris(m.geometry)).toBeLessThanOrEqual(tris(m.solid!));
    const hand = m.rig.id('wpnR'), skin = m.geometry.getAttribute('skinIndex'); let armed = 0; for (let v = 0; v < skin.count; v++) if (skin.getX(v) === hand) armed++; expect(armed, 'Waffe aus dem Baukasten').toBeGreaterThan(50);
    for (const [name, at] of Object.entries(old.geometry.attributes)) { const b = m.geometry.getAttribute(name); expect([name, b.itemSize, b.normalized, b.array.constructor]).toEqual([name, at.itemSize, at.normalized, at.array.constructor]); }
    expect(m.geometry.index!.count, 'Hülle im selben Netz').toBeGreaterThan(m.geometry.userData.body);
  });
  it('ab einer Rüstungsstufe gilt eine eigene Datei', () => { IMPORTED.figures.guardian = 'a'; IMPORTED.figures['guardian@3'] = 'b'; const name = (t: number) => importedName('figures', ...[5, 4, 3, 2, 1].filter((x) => x <= t).map((x) => `guardian@${x}`), 'guardian'); expect([name(0), name(2), name(3), name(5)]).toEqual(['a', 'a', 'b', 'b']); });
  it('fehlt die Datei, erscheint das bisherige Modell', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {}); const old = figureModel('guardian', { ...HERO, weaponTier: 1 }, 1); IMPORTED.figures.guardian = 't_none'; const m = await build('guardian', { ...HERO, weaponTier: 1, armorTier: 1 }, 1); expect(tris(m.geometry)).toBeGreaterThan(8000); expect(m.key).not.toBe(old.key);
  }, 40_000);
  it('passt ein Knochen nicht, erscheint das bisherige Modell', async () => { const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); store.set('t_wrong', hero); IMPORTED.figures.war_hound = 't_wrong'; const m = await build('war_hound', null, 0.5); expect(warn.mock.calls.flat().join(' ')).toContain('t_wrong'); expect(tris(m.geometry)).toBeGreaterThan(300); });
  it('am Stück gebaut gilt erst das alte, dann tauscht dasselbe Modell seine Netze', async () => {
    store.set('t_later', hero); IMPORTED.figures.guardian = 't_later'; const look = { ...HERO, weaponTier: 4, armorTier: 4 }, m = figureModel('guardian', look, 0.78), before = m.geometry; expect(tris(before)).toBeGreaterThan(5000);
    await vi.waitFor(() => expect(m.geometry).not.toBe(before), { timeout: 5000 }); expect(figureModel('guardian', look, 0.78)).toBe(m); expect(tris(m.geometry)).toBeLessThan(tris(before));
  });
});

describe('Figur mit eigenen Maßen', () => {
  /** Mitte der Waffe gegen ihren Knochen */
  const grip = (m: FigureModel) => { const g = m.solid!, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), w = m.rig.id('wpnR'), sum = new THREE.Vector3(); let n = 0; for (let v = 0; v < P.count; v++) if (J.getX(v) === w) { sum.add(new THREE.Vector3().fromBufferAttribute(P, v)); n++; } return sum.divideScalar(n).sub(new THREE.Vector3(...m.rig.at('wpnR'))); };
  it('Skelett und Waffe folgen dem Modell; eine schon stehende Figur zieht nach, wenn die Datei später kommt', async () => {
    store.set('t_fit', (await convert(man(), { kind: 'figure', id: 'guardian', without: ['x_*', 'cape*'] })).file); const look = { ...HERO, weaponTier: 1, armorTier: 3 }, m = figureModel('guardian', look, 0.77), old = m.rig, before = m.geometry;
    const was = grip(m);
    IMPORTED.figures.guardian = 't_fit'; const late = await build('guardian', { ...look, weaponTier: 2 }, 0.77); expect(late.rig.body.legU).not.toBeCloseTo(old.body.legU, 2);
    const second = { ...look, weaponTier: 3 }; IMPORTED.figures.guardian = 't_fit2'; store.set('t_fit2', store.get('t_fit')!); const s = figureModel('guardian', second, 0.77), stands = new RiggedFigure(s, { ...qualityFor('low'), shadows: false }), first = s.rig; stands.tick(1 / 30); expect(first.body.legU).toBeCloseTo(old.body.legU, 5);
    await vi.waitFor(() => expect(s.rig).not.toBe(first), { timeout: 5000 }); for (let i = 0; i < 40; i++) stands.tick(1 / 30); expect(stands.S.rig).toBe(s.rig); const foot = (side: string) => stands.S.p[s.rig.id('foot' + side)]!.y; expect(foot('L')).toBeCloseTo(s.rig.body.ankle, 1); expect(foot('R')).toBeCloseTo(s.rig.body.ankle, 1);
    expect(m.geometry).toBe(before); expect(grip(late).distanceTo(was)).toBeLessThan(0.05);
  }, 40_000);
});

describe('Gegenstände und Requisiten', () => {
  it('die Waffe kommt aus ihrer Datei, in der Hand und am Boden', async () => {
    store.set('t_sword', item); const gear = { weapon: SWORD }, old = figureModel('guardian', { ...HERO, gear }, 0.79); IMPORTED.items[SWORD] = 't_sword'; const m = await build('guardian', { ...HERO, gear }, 0.8); expect(tris(m.solid!)).not.toBe(tris(old.solid!)); expect(m.tip).toEqual(old.tip);
    const g = groundMesh(read(item), 1, groundSize), box = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute); expect(Math.max(...box.getSize(new THREE.Vector3()).toArray())).toBeCloseTo(1.18, 1);
  });
  it('die Requisite hat dieselben Felder und bekommt ihre Netzstufen', async () => {
    const old = propGeometry('crate', 0, THEMES.woods); store.set('t_crate', prop); IMPORTED.props.crate = 't_crate'; expect(propGeometry('crate', 0, THEMES.woods), 'solange sie unterwegs ist').toBe(old);
    await vi.waitFor(() => expect(propGeometry('crate', 0, THEMES.woods)).not.toBe(old)); const g = propGeometry('crate', 0, THEMES.woods); expect(Object.keys(g.attributes).sort()).toEqual(Object.keys(old.attributes).sort()); expect(g.boundingBox!.max.y).toBeCloseTo(old.boundingBox!.max.y, 1);
    expect(stagedGeometry(g, stagePlan('medium')).userData.stages.count.length).toBe(3); delete IMPORTED.props.crate; expect(propGeometry('crate', 0, THEMES.woods), 'zurückgeholt').toBe(old);
  });
  it('`live`: Flammen, Rauch und Funken des Bauplans bleiben an ihrem Platz, alles Übrige kommt aus der Datei', async () => {
    const old = propGeometry('fire_bowl', 0, THEMES.woods), head = { kind: 'prop', id: 'fire_bowl/0', live: ['flame', 'smoke', 'spark'] } as Settings;
    store.set('t_bowl', (await convert(tubes([{ a: [0, 0, 0], b: [0, 1, 0], r: 0.3, swatch: 2 }]), head)).file); IMPORTED.props['fire_bowl/0'] = 't_bowl'; propGeometry('fire_bowl', 0, THEMES.woods);
    await vi.waitFor(() => expect(propGeometry('fire_bowl', 0, THEMES.woods)).not.toBe(old)); const g = propGeometry('fire_bowl', 0, THEMES.woods); delete IMPORTED.props['fire_bowl/0'];
    const moving = (q: THREE.BufferGeometry) => { const m = q.getAttribute('aMove').array, p = q.getAttribute('position'), out: string[] = []; for (let i = 0; i < p.count; i++) if ([MOVE.flame, MOVE.smoke, MOVE.spark].includes(m[i * 4] as 1)) out.push([p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join()); return out; };
    expect(moving(old).length).toBeGreaterThan(100); expect(moving(g)).toEqual(moving(old)); expect(g.getAttribute('position').count).toBeGreaterThan(moving(g).length);
  });
});

describe('Tabelle', () => {
  it('die Zeichen im Gepäck zeigen den Stand der Modelle (sonst: node tools/modelle/umrisse.mjs)', async () => {
    IMPORTED.items[SWORD] = SWORD; const plan = wareArt(SWORD); expect(settled(SWORD)).toBe(false); await allShapes(); expect(wareArt(SWORD)).toContain('<path'); expect(wareArt(SWORD)).not.toBe(plan);
    for (const kind of OUTLINE_KINDS) {
      const stored = gearShapes[kind].now!; expect(Object.keys(stored), kind).toEqual(Object.keys(DRAWN[kind]));
      for (const [name, list] of Object.entries(DRAWN[kind])) { expect(stored[name], name).toEqual(packed(list)); expect(list.length, name).toBeGreaterThan(0); for (const o of list) expect(o.pts.length, name).toBeGreaterThanOrEqual(6); }
    }
  });
  it('Schritte statt Lagen verlieren nichts', () => { const flat = [3, -4, 10, 0, -7, 12]; expect(stepped(flat)).toEqual([3, -4, 7, 4, -17, 12]); expect(unstepped(stepped(flat))).toEqual(flat); });
  it('jede eingetragene Datei liegt bei', () => {
    const files = Object.keys(import.meta.glob('../src/render/imported/data/*.bin', { query: '?url', eager: true }));
    expect(ENTRIES.length).toBeGreaterThan(130);
    expect(ENTRIES.filter((name) => !files.some((f) => f.endsWith(`/${name}.bin`)))).toEqual([]);
  });
});
