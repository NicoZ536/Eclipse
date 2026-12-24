/** Beute aus dem Land im Morgen: vollständig, nur dort zu finden, solange die Etappe aus ist nirgends, und jede Wirkung löst auch außerhalb des Tals aus. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), MORNING_READY: false }));
import { hero as holder } from './meta.helpers';
import { CLASS_IDS, CLASS_WEAPONS, EXPEDITION_REGIONS } from '../src/contracts/ids';
import { findBase, generateItem, ITEM_BASES } from '../src/data/items';
import { PALETTES, colorsOf } from '../src/data/items/looks/solids';
import { SOURCE_LEVEL, type Source } from '../src/data/items/sources';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { Rng } from '../src/core/rng';
import * as A from '../src/meta/actions';
import { restockMarket } from '../src/meta/hub';
import { sourcesOf } from '../src/sim/loot';
import { isLit, updateLight } from '../src/sim/world/light';
import { arenaWorld, hero } from './ai.bot';
import { cast, foe, run } from './combat.kit';
import { factor, fx, hit, power, put, stage } from './combat.relics.kit';

const NEW: Source[] = ['morningland', 'house_steward'], own = ITEM_BASES.filter((b) => NEW.includes(b.from!)), uniques = LEGENDARIES.filter((l) => NEW.includes(l.from!)), set = SETS.find((s) => s.from === 'house_steward')!;
const val = (id: string) => LEGENDARIES.find((l) => l.id === id)!.value;

describe('Bestand', () => {
  it('ist so groß wie der der Frostkrone', () => {
    const count = (from: Source[]) => { const l = ITEM_BASES.filter((b) => from.includes(b.from!)), n = (f: (b: (typeof l)[number]) => boolean) => l.filter(f).length; return { waffen: n((b) => !b.unique && !!b.weapon), nebenhand: n((b) => !b.unique && b.slot === 'offhand'), ruestung: n((b) => b.id.startsWith('a_')), schmuck: n((b) => !b.unique && ['amulet', 'ring'].includes(b.slot)), einzeln: n((b) => b.id.startsWith('u_')), set: n((b) => b.id.startsWith('s_')) }; };
    expect(count(NEW)).toEqual({ waffen: 12, nebenhand: 8, ruestung: 10, schmuck: 4, einzeln: 3, set: 4 }); expect(count(NEW)).toEqual(count(['frostcrown', 'frost_nurse']));
    for (const c of CLASS_IDS) { for (const w of CLASS_WEAPONS[c]) expect(own.filter((b) => b.weapon === w && !b.unique), w).toHaveLength(1); expect(own.filter((b) => b.slot === 'offhand' && b.classId === c), c).toHaveLength(2); }
    expect([...new Set(own.filter((b) => b.id.startsWith('a_')).map((b) => b.weight))].sort()).toEqual(['heavy', 'light']);
  });
  it('kommt ab Level 24 aus dem Tal und ab Level 25 von Albrecht', () => { for (const b of own) expect(b.minLevel, b.id).toBe(SOURCE_LEVEL[b.from!]); expect([SOURCE_LEVEL.morningland, SOURCE_LEVEL.house_steward]).toEqual([24, 25]); });
  it('trägt die Farben des Tals, kein Rot', () => {
    const red = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], hi = Math.max(r, g, b), lo = Math.min(r, g, b); return r === hi && hi - lo > hi * 0.45 && g - lo < (hi - lo) * 0.25; };
    for (const b of own) { const l = b.look!(); expect(l.pal, b.id).toBe('morning'); for (const c of Object.values(colorsOf(l))) expect(red(c), `${b.id} ${c}`).toBe(false); } expect(red('#d03030')).toBe(true); expect(new Set(Object.values(PALETTES.morning)).size).toBe(10);
  });
});

describe('Fundort', () => {
  it('im Tal ist alles zu finden, für jede Klasse auch die drei Einzelstücke und das Set', () => {
    const at = sourcesOf('morningland'), rng = new Rng(9), seen = new Set<string>(); expect(at).toEqual(['morningland', 'chest', 'house_steward']);
    for (const classId of CLASS_IDS) for (let i = 0; i < 6000; i++) seen.add(generateItem(rng, { itemLevel: 32, classId, at, ...(i % 3 ? { rarity: i % 3 === 1 ? 'epic' : 'legendary' } : { rarity: 'mythic' }) }).baseId);
    expect(own.filter((b) => !seen.has(b.id)).map((b) => b.id)).toEqual([]);
  });
  it('unter Level 24 fällt dort noch nichts davon', () => { const rng = new Rng(2); for (let i = 0; i < 3000; i++) { const it = generateItem(rng, { itemLevel: 23, classId: CLASS_IDS[i % 4]!, at: sourcesOf('morningland'), rarity: 'epic' }); expect(NEW, it.name).not.toContain(findBase(it.baseId)!.from); } });
  it('ist die Etappe aus, fällt nirgends ein Stück davon, und niemand bietet eines an', () => {
    expect(EXPEDITION_REGIONS).not.toContain('morningland'); const rng = new Rng(5), foreign = (id: string) => NEW.includes(findBase(id)!.from!), places: Source[][] = [...EXPEDITION_REGIONS.map(sourcesOf), ...EXPEDITION_REGIONS.map((r): Source[] => [...sourcesOf(r), 'doors']), ['market', 'market2'], ['smithy', 'smithy2'], ['doors'], []];
    for (const at of places) { expect(at.some((s) => NEW.includes(s))).toBe(false); for (let i = 0; i < 1500; i++) expect(foreign(generateItem(rng, { itemLevel: 45, classId: CLASS_IDS[i % 4]!, at, min: i % 2 ? 'legendary' : undefined }).baseId)).toBe(false); }
    for (const cls of CLASS_IDS) { const { p, c } = holder({ cls, level: 30 }); for (const b in p.hub.buildings) (p.hub.buildings as Record<string, number>)[b] = 3; for (let n = 1; n < 40; n++) { restockMarket(p, c); expect(p.hub.market.items.length).toBeGreaterThan(0); for (const o of p.hub.market.items) expect(foreign(o.item.baseId)).toBe(false); } expect(A.commissions(p, c).some((x) => x.set.id === set.id)).toBe(false); }
  });
});

describe('Wirkung', () => {
  it('jedes Stück nennt seine Stärke im Text', () => { expect(uniques.map((l) => l.id)).toEqual(['lg_shuttle', 'lg_straw_hat', 'lg_key_bunch']); for (const l of uniques) expect(l.text).toContain('{v}'); expect(set.pieces.map((p) => p.slot)).toEqual(['helm', 'chest', 'gloves', 'amulet']); });
  it('Schiffchen: Der Faden spannt sich zwischen zwei Fähigkeiten', () => {
    const s = stage([{ id: 'lg_shuttle', value: val('lg_shuttle') }]), x = s.p.x, t = foe(s.w, s.p, 4), use = () => { s.p.cooldowns = {}; return cast(s.w, s.p, 'warding_banner', { x: s.p.x, z: s.p.z + 1 }, 0.8); }; use(); expect(power(s, t)).toBe(0); s.p.x = s.p.px = x + 8; const ev = use(); expect(fx(ev, 'thread_pull')).toBe(1); expect(power(s, t)).toBeGreaterThan(1);
  });
  it('Strohhut: Der Fleck wirkt überall und zählt im Tal als Tageslicht', () => {
    const e = { id: 'lg_straw_hat', value: val('lg_straw_hat') }, s = stage([e]), t = foe(s.w, s.p, 2); hit(s, t, { heavy: true, amount: 0.001 }); expect(factor(s, e.id, t, e.value)).toBeCloseTo(1.16); put(s, t, 9); expect(factor(s, e.id, t, e.value)).toBe(1);
    const w = arenaWorld({ region: 'morningland', seed: 4, r: 17 }), p = hero(w, 'guardian', 25), b = w.spawnEnemy('veil_walker', p.x + 2, p.z, { level: 25, roomId: 0 }); p.setup!.effects = [e]; p.mem.fx = undefined; expect(isLit(w, b.x, b.z)).toBe(false); w.damage(p, b, { amount: 0.001, element: 'physical', heavy: true }); expect(isLit(w, b.x, b.z)).toBe(true); expect(() => updateLight(w, 1 / 60)).not.toThrow();
  });
  it('Schlüsselbund: Vier verschiedene Fähigkeiten öffnen die Schlösser, höchstens alle 20 s', () => {
    const s = stage([{ id: 'lg_key_bunch', value: val('lg_key_bunch') }]), all = s.p.setup!.abilities; foe(s.w, s.p, 0, 5, 1e9); let opened = 0; const from = s.w.state.time;
    while (s.w.state.time - from < 38) for (const id of all) { s.p.cooldowns = {}; s.p.energy = s.p.stats.maxEnergy; opened += fx(cast(s.w, s.p, id, { x: s.p.x, z: s.p.z + 1 }, 0.9), 'locks_open'); } expect(opened).toBe(2); // auch ohne Abklingzeiten keine Kette
  });
  it('Sommergarten: Der Apfel liegt nur im Kampf im Gras', () => {
    const s = stage(set.bonuses.map((b) => b.effect)); run(s.w, 12); expect(s.w.state.zones).toHaveLength(0); foe(s.w, s.p, 6); run(s.w, 1); const z = s.w.state.zones.find((q) => q.look === 'windfall')!; expect(z).toBeDefined(); s.p.hp *= 0.5; const was = s.p.hp; s.p.x = s.p.px = z.x; s.p.z = s.p.pz = z.z; expect(fx(run(s.w, 0.2), 'apple_found')).toBe(1); expect(s.p.hp).toBeGreaterThan(was);
  });
});
