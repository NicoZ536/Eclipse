/** Erweiterte Beute: Jedes Stück ist vollständig, einmalig und fair, und der alte Bestand bleibt, wie er war. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { hero } from './meta.helpers';
import { world } from './helpers';
import { CLASS_IDS, CLASS_WEAPONS, DOOR_IDS, EXPEDITION_REGIONS, RARITIES, type ClassId } from '../src/contracts/ids';
import { GEAR_SLOTS } from '../src/contracts/sim';
import type { EquipSlot } from '../src/contracts/ids';
import type { ItemInstance } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { roundStat, statUnit } from '../src/data/affixes';
import { RARITY_DEF, findBase, generateItem, ITEM_BASES } from '../src/data/items';
import { localBases, visibleGear, type ItemBase } from '../src/data/items/bases';
import { SOURCE_LEVEL, SOURCE_TEXT, SOURCE_WORTH, type Source } from '../src/data/items/sources';
import { FAMILIES } from '../src/data/items/wardrobe';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { TRAIT_COUNT } from '../src/data/traits';
import { buildSetup, finalStats } from '../src/meta/setup';
import { BESIDE, rating } from '../src/meta/stats';
import { gearGeometry } from '../src/render/fx/lootGear';
import { figureModel } from '../src/render/figures';
import { DOORS } from '../src/data/doors';
import { rollChest, rollItem, sourcesOf } from '../src/sim/loot';
import { Effects } from '../src/sim/registry';
import { itemIcon } from '../src/ui/core/format';
import { GLYPHS } from '../src/ui/icons/glyphs';
import { gearGlyph } from '../src/ui/icons/gear';

const OLD = 123, before = ITEM_BASES.slice(0, OLD), added = ITEM_BASES.slice(OLD), hash = (o: unknown) => { let x = 2166136261; for (const c of JSON.stringify(o)) x = Math.imul(x ^ c.codePointAt(0)!, 16777619) >>> 0; return x; };
/** Grundform als epischer Gegenstand mit mittlerem Wurf, ohne Zufall */
const plain = (b: ItemBase, itemLevel = 30): ItemInstance => ({ uid: b.id, baseId: b.id, name: b.name, slot: b.slot, rarity: 'epic', itemLevel, classId: b.classId, base: b.stats.map(({ stat, k }) => ({ stat, value: roundStat(stat, statUnit(stat, itemLevel, b.slot === 'weapon') * k * RARITY_DEF.epic.base) })), affixes: [], legendary: null, upgrade: 0, locked: false, isNew: false, ...(b.weapon ? { weapon: b.weapon } : {}) });

describe('Alter Bestand', () => {
  it('Grundformen, Einzelstücke und Sets haben Kennung, Name und Werte behalten', () => {
    expect(before.every((b) => !b.from && !b.look)).toBe(true); expect(added.every((b) => !!b.from)).toBe(true);
    expect(hash(before.map((b) => [b.id, b.name, b.gender, b.slot, b.tier, b.minLevel, b.kind, b.classId, b.weapon ?? 0, b.weight ?? 0, b.stats]))).toBe(3916390961);
    const l = LEGENDARIES.filter((x) => !x.from), s = SETS.filter((x) => !x.from); expect([l.length, s.length]).toEqual([21, 3]);
    expect(hash(l.map((x) => [x.id, x.item, x.slot, x.value, !!x.mythic]))).toBe(598544475); expect(hash(s.map((x) => [x.id, x.name, x.pieces.map((p) => [p.slot, p.name]), x.bonuses.map((b) => [b.count, b.effect])]))).toBe(3276002046);
  });
  it('ein alter Gegenstand sieht aus wie zuvor: keine neue Gestalt, altes Zeichen', () => {
    for (const b of before) { const it = plain(b); expect(itemIcon(it), b.id).not.toMatch(/^gear:/); }
    const { p, c } = hero({ cls: 'guardian', level: 30 }); c.equipment.weapon = plain(findBase('w_hammer_2')!); expect(buildSetup(p, c).look.gear).toBeUndefined();
  });
});

describe('Neuer Bestand', () => {
  it('ist mehr als viermal so groß wie der alte, vor allem Waffen und Rüstung', () => {
    const pieces = (l: readonly ItemBase[], old: boolean) => l.filter((b) => !b.unique && !b.id.startsWith('s_')).length + LEGENDARIES.filter((x) => !old || !x.from).length + SETS.filter((x) => !old || !x.from).reduce((n, s) => n + s.pieces.length, 0);
    expect(pieces(before, true)).toBe(156); expect(pieces(ITEM_BASES, false)).toBeGreaterThanOrEqual(156 * 4);
    for (const c of CLASS_IDS) for (const w of CLASS_WEAPONS[c]) expect(ITEM_BASES.filter((b) => b.weapon === w && b.classId === c && !b.unique).length, w).toBeGreaterThanOrEqual(12);
    for (const w of ['heavy', 'light', 'cloth']) expect(FAMILIES.filter((f) => f.weight === w).length, w).toBeGreaterThanOrEqual(8);
    for (const f of FAMILIES) for (const s of ['helm', 'chest', 'gloves', 'legs', 'boots']) expect(findBase(`a_${s}_${f.id}`), `${f.id} ${s}`).toBeDefined();
  });
  it('jedes Stück hat eigenen Namen, eigene Gestalt, eigene Werte und einen Fundort', () => {
    expect(new Set(ITEM_BASES.map((b) => b.id)).size).toBe(ITEM_BASES.length);
    const names = new Map<string, string>(), forms = new Map<string, string>(), mixes = new Map<string, string>(), once = (m: Map<string, string>, k: string, id: string, what: string) => { expect(m.get(k), `${what} doppelt: ${id}`).toBeUndefined(); m.set(k, id); };
    for (const b of before) mixes.set(b.id.replace(/_\d$/, ''), b.id);
    for (const b of added) {
      expect(b.name, b.id).toMatch(/^[A-ZÄÖÜ][^_]+$/); expect(SOURCE_TEXT[b.from!], b.id).toBeTruthy(); expect(b.minLevel).toBe(SOURCE_LEVEL[b.from!]); expect(b.stats.length, b.id).toBeGreaterThan(0); for (const s of b.stats) expect(s.k, b.id).toBeGreaterThan(0);
      if (!b.id.startsWith('s_')) once(names, b.name, b.id, 'Name'); const l = b.look!(); once(forms, JSON.stringify([l.main, l.side ?? 0, l.spots ?? 0]), b.id, 'Form');
      if (!b.unique && !b.id.startsWith('s_')) once(mixes, [b.slot, b.weapon ?? b.classId ?? b.weight ?? '', ...b.stats.map((s) => `${s.stat}`).sort()].join('|') + (b.stats.length === 1 ? b.id : ''), b.id, 'Mischung');
    }
    for (const s of SETS.filter((x) => x.from)) for (const p of s.pieces) once(names, p.name, p.base!, 'Name');
    expect(added.some((b) => before.some((o) => o.name === b.name))).toBe(false);
  });
  it('jedes Stück hat ein eigenes Zeichen in der Bauweise der übrigen', () => {
    const seen = new Set<string>(); for (const b of added) { expect(itemIcon(plain(b))).toBe(`gear:${b.id}`); const g = gearGlyph(b.look!()); expect(g.length, b.id).toBeGreaterThan(60); expect(g, b.id).not.toMatch(/NaN|undefined|Infinity/); expect(seen.has(g), b.id).toBe(false); seen.add(g); }
    for (const b of before) expect(GLYPHS[itemIcon(plain(b))], b.id).toBeTruthy();
  });
  it('jedes Stück hat ein Bodenmodell, nicht schwerer als die vorhandenen', () => {
    let sum = 0; for (const b of added) { const g = gearGeometry(b.look!()), n = g.index!.count / 3; g.computeBoundingBox(); const s = g.boundingBox!; expect(Number.isFinite(s.max.x + s.min.y), b.id).toBe(true); expect(Math.max(s.max.x - s.min.x, s.max.y - s.min.y), b.id).toBeGreaterThan(0.4); expect(n, b.id).toBeGreaterThan(20); expect(n, b.id).toBeLessThan(1440); sum += n; g.dispose(); }
    expect(sum / added.length).toBeLessThan(500);
  });
  it('Einzelstücke und Sets: Grundform, Wirkung und Fundort passen zusammen', () => {
    for (const l of LEGENDARIES.filter((x) => x.from)) { const b = findBase(l.base!)!; expect(b, l.id).toBeDefined(); expect([b.unique, b.slot, b.name, b.from], l.id).toEqual([l.id, l.slot, l.item, l.from]); if (b.classId) expect(l.classes, l.id).toEqual([b.classId]); expect(Effects.find(l.id), l.id).toBeDefined(); expect(l.text).toContain('{v}'); }
    for (const s of SETS.filter((x) => x.from)) { expect(s.pieces.length).toBeGreaterThanOrEqual(4); for (const p of s.pieces) { const b = findBase(p.base!)!; expect(b, `${s.id} ${p.slot}`).toBeDefined(); expect([b.slot, b.from]).toEqual([p.slot, s.from]); } for (const b of s.bonuses) expect(Effects.find(b.effect.id), b.effect.id).toBeDefined(); }
  });
});

describe('Fundorte', () => {
  const REGIONS = EXPEDITION_REGIONS;
  it('jedes Stück lässt sich an seinem Fundort finden und nirgends sonst', () => {
    const places: { at: Source[]; level: number }[] = [...REGIONS.map((r) => ({ at: sourcesOf(r), level: 40 })), /* auch solange die Etappe aus ist */ ...(REGIONS.includes('morningland') ? [] : [{ at: sourcesOf('morningland'), level: 40 }]), { at: ['market', 'market2'], level: 40 }, { at: ['smithy', 'smithy2'], level: 40 }], missing = new Set(added.filter((b) => !b.unique && !b.id.startsWith('s_')).map((b) => b.id)), rng = new Rng(11);
    for (const { at, level } of places) for (const classId of CLASS_IDS) for (let i = 0; i < 5200; i++) { const it = generateItem(rng, { itemLevel: level, classId, rarity: 'common', at }), b = findBase(it.baseId)!; if (b.from) expect(at).toContain(b.from); missing.delete(b.id); }
    expect([...missing]).toEqual([]);
    for (let i = 0; i < 2000; i++) expect(findBase(generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]! }).baseId)!.from).toBeUndefined();
  });
  it('Stärkeres kommt später: Nichts fällt unter seiner Stufe, weiter hinten liegt mehr', () => {
    const rng = new Rng(3); for (let i = 0; i < 4000; i++) { const itemLevel = 1 + (i % 25), at = sourcesOf(REGIONS[i % REGIONS.length]!), it = generateItem(rng, { itemLevel, classId: CLASS_IDS[i % 4]!, at }), b = findBase(it.baseId)!; if (!b.unique && !it.setId) expect(b.minLevel, b.id).toBeLessThanOrEqual(Math.max(1, itemLevel)); }
    const way: Source[] = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; for (let i = 1; i < way.length; i++) { expect(SOURCE_LEVEL[way[i]!]).toBeGreaterThan(SOURCE_LEVEL[way[i - 1]!]); expect(SOURCE_WORTH[way[i]!]).toBeGreaterThan(SOURCE_WORTH[way[i - 1]!]); } expect(Math.max(...Object.values(SOURCE_WORTH))).toBeLessThanOrEqual(1.06);
  });
  it('im Lauf fällt Örtliches spürbar öfter, das Überallbekannte bleibt', () => {
    const { w, p } = world({ empty: true, setup: { level: 12 } }), at = sourcesOf('woods'); let own = 0; for (let i = 0; i < 600; i++) { const b = findBase(rollItem(w, p, { at: ['woods'] })!.baseId)!; if (b.from) { expect(b.from).toBe('woods'); own++; } } expect(at).toContain('hollow_stag'); expect(own / 600).toBeGreaterThan(0.35); expect(own / 600).toBeLessThan(0.85);
  });
  it('Frostkrone und Türen geben ihre Stücke nur dort her: nicht in alten Gebieten, nicht beim Händler, nicht in der Schmiede', () => {
    const NEW: Source[] = ['frostcrown', 'frost_nurse', 'doors'], own = added.filter((b) => NEW.includes(b.from!)), rng = new Rng(17); expect(own).toHaveLength(49); expect(REGIONS.filter((r) => sourcesOf(r).some((s) => NEW.includes(s)))).toEqual(['frostcrown']); expect(sourcesOf('frostcrown')).not.toContain('doors');
    const others: Source[][] = [...REGIONS.filter((r) => r !== 'frostcrown').map(sourcesOf), ['market', 'market2'], ['smithy', 'smithy2'], []]; for (const at of others) for (let i = 0; i < 1600; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: i % 2 ? 'legendary' : undefined, at }); expect(NEW, it.name).not.toContain(findBase(it.baseId)!.from); }
  });
  it('die Wüste gibt ihre dreißig Stücke nur dort her, und jede Klasse findet dort Waffen und eine Nebenhand', () => {
    const NEW: Source[] = ['lightsands', 'light_keeper'], own = added.filter((b) => NEW.includes(b.from!)), rng = new Rng(19); expect(own).toHaveLength(30); expect(own.filter((b) => b.unique && !b.id.startsWith('s_')).map((b) => b.id).sort()).toEqual(['u_last_daylight', 'u_marshal_chain', 'u_nesrin_lens']); expect(LEGENDARIES.filter((l) => NEW.includes(l.from!) && l.mythic).map((l) => l.id)).toEqual(['lg_last_daylight']);
    expect(REGIONS.filter((r) => sourcesOf(r).some((s) => NEW.includes(s)))).toEqual(['lightsands']); for (const c of CLASS_IDS) { expect(own.filter((b) => b.weapon && b.classId === c), c).toHaveLength(3); expect(own.filter((b) => b.slot === 'offhand' && b.classId === c), c).toHaveLength(1); }
    const others: Source[][] = [...REGIONS.filter((r) => r !== 'lightsands').map(sourcesOf), ['market', 'market2'], ['smithy', 'smithy2'], ['doors'], []]; for (const at of others) for (let i = 0; i < 1200; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: i % 2 ? 'legendary' : undefined, at }); expect(NEW, it.name).not.toContain(findBase(it.baseId)!.from); }
  });
  it('das Nebelmeer gibt seine Stücke nur dort her, je Klasse zwei Waffen und eine Nebenhand, dazu drei Einzelstücke', () => {
    const NEW: Source[] = ['mistsea', 'fleet_captain'], own = added.filter((b) => NEW.includes(b.from!)), rng = new Rng(19), n = (f: (b: ItemBase) => boolean) => own.filter(f).length; expect(own).toHaveLength(29); expect(n((b) => !!b.weapon && b.from === 'mistsea')).toBe(6); expect(n((b) => !!b.weapon && b.from === 'fleet_captain')).toBe(2); expect(n((b) => !!b.unique)).toBe(3);
    for (const c of CLASS_IDS) { expect(new Set(own.filter((b) => b.weapon && b.classId === c).map((b) => b.weapon)).size).toBe(2); expect(n((b) => b.slot === 'offhand' && b.classId === c)).toBe(1); } expect(REGIONS.filter((r) => sourcesOf(r).some((s) => NEW.includes(s)))).toEqual(['mistsea']);
    const others: Source[][] = [...REGIONS.filter((r) => r !== 'mistsea').map(sourcesOf), ['market', 'market2'], ['smithy', 'smithy2'], ['doors'], []]; for (const at of others) for (let i = 0; i < 1600; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, min: i % 2 ? 'legendary' : undefined, at }); expect(NEW, it.name).not.toContain(findBase(it.baseId)!.from); }
  });
  it('hinter einer Tür fällt bevorzugt das Stück des Wärters, der dort stand, und zwar für jede Klasse', () => {
    const l = LEGENDARIES.filter((x) => x.door); expect(l.map((x) => x.door).sort()).toEqual([...DOOR_IDS].sort()); for (const x of l) { expect([x.from, x.classes, x.mythic]).toEqual(['doors', undefined, undefined]); }
    for (const id of DOOR_IDS) {
      const { w, p } = world({ empty: true, region: DOORS[id].region, setup: { level: 27 } }); w.mem.door = { id }; w.mem.level = 26;
      for (const cls of CLASS_IDS) { p.setup!.classId = cls; let own = 0, all = 0; for (let i = 0; i < 160; i++) { const it = rollItem(w, p, { min: 'legendary' }); if (it.rarity !== 'legendary') continue; all++; if (LEGENDARIES.find((x) => x.id === it.legendary?.id)?.door === id) own++; } expect(own / all, `${id} ${cls}`).toBeGreaterThan(0.48); }
    }
    const { w, p } = world({ empty: true, region: 'woods', setup: { level: 27 } }); w.mem.door = { id: 'mill' }; w.mem.level = 26; const names = new Set<string>(); for (let i = 0; i < 700; i++) { rollChest(w, p.id, 3, p.x, p.z); for (const k of w.state.pickups) if (k.item?.legendary) names.add(k.item.legendary.id); w.state.pickups.length = 0; } expect(names).toContain('lg_millrun'); // die Truhe in der Mitte des Raums
    w.mem.door = null; for (let i = 0; i < 300; i++) expect(findBase(rollItem(w, p, { min: 'legendary' }).baseId)!.from).not.toBe('doors');
  });
  it('gleicher Zufall ergibt denselben Fund, und jede Seltenheit behält ihre Zahl an Prägungen', () => {
    for (let i = 0; i < 200; i++) { const o = { itemLevel: 30, classId: CLASS_IDS[i % 4]!, at: sourcesOf('citadel') }; expect(generateItem(new Rng(i), o)).toEqual(generateItem(new Rng(i), o)); }
    const rng = new Rng(8); for (const rarity of RARITIES) for (let i = 0; i < 120; i++) { const it = generateItem(rng, { itemLevel: 40, classId: CLASS_IDS[i % 4]!, rarity, at: sourcesOf('ashlands') }), n = it.traits?.length ?? 0, [lo, hi] = TRAIT_COUNT[rarity]; expect(n).toBeGreaterThanOrEqual(lo); expect(n).toBeLessThanOrEqual(hi); }
  });
  it('was ein Ort zeigt, ist auch dort zu Hause', () => { for (const c of CLASS_IDS) for (const b of localBases(['valtheris'], c)) { expect(b.from).toBe('valtheris'); expect(!b.classId || b.classId === c).toBe(true); } });
});

describe('Ausgewogenheit', () => {
  const WEIGHT: Record<ClassId, string> = { guardian: 'heavy', shade: 'light', arcanist: 'cloth', soulcaller: 'cloth' };
  /** Schaden und Zähigkeit zusammen, in Prozent (logarithmisch), wenn nur dieses Stück wechselt */
  function bench(c: ClassId) {
    const { p, c: h } = hero({ cls: c, level: 30 }), pick = (f: (b: ItemBase) => boolean) => plain(before.find((b) => b.tier === 2 && f(b))!), e = h.equipment;
    e.weapon = pick((b) => b.weapon === CLASS_WEAPONS[c][0]); e.offhand = pick((b) => b.slot === 'offhand' && b.classId === c); for (const s of ['helm', 'chest', 'gloves', 'legs', 'boots'] as const) e[s] = pick((b) => b.slot === s && b.weight === WEIGHT[c]); e.amulet = pick((b) => b.slot === 'amulet'); e.ring1 = pick((b) => b.slot === 'ring'); e.ring2 = pick((b) => b.slot === 'ring');
    return (slot: EquipSlot, x: ItemInstance | null) => { const was = e[slot]; if (x) e[slot] = x; else delete e[slot]; const s = buildSetup(p, h), r = rating(finalStats(s), 30, c, s); e[slot] = was; return (Math.log(r.damage) + Math.log(r.toughness)) * 100; };
  }
  const counts = (b: ItemBase) => b.stats.every((s) => !BESIDE.has(s.stat));
  for (const c of CLASS_IDS) it(`${c}: keine neue Grundform überholt den alten Bestand deutlich`, () => {
    const at = bench(c), mine = ITEM_BASES.filter((b) => !b.classId || b.classId === c), slotOf = (b: ItemBase): EquipSlot => (b.slot === 'ring' ? 'ring1' : b.slot);
    for (const key of new Set(mine.map((b) => b.weapon ?? b.slot))) {
      const l = mine.filter((b) => (b.weapon ?? b.slot) === key), score = (b: ItemBase) => at(slotOf(b), plain(b)), old = l.filter((b) => !b.from), full = old.filter(counts), best = Math.max(...(full.length ? full : old).map(score)), room = full.length ? 5 : 10; // Zahlt der alte Bestand nur in Werte ein, die hier nicht zählen, ist der Abstand größer
      for (const b of l.filter((x) => x.from)) { const d = score(b) - best; expect(d, b.id).toBeLessThan(room); if (b.weapon && counts(b)) expect(d, b.id).toBeGreaterThan(-5); }
    }
  });
  it('höhere Stufe und höhere Seltenheit sind in jeder Form stärker', () => {
    for (const b of added) { const v = (it: ItemInstance) => it.base.reduce((n, s) => n + s.value / statUnit(s.stat, 20, b.slot === 'weapon'), 0); expect(v(plain(b, 40)), b.id).toBeGreaterThan(v(plain(b, 20)) * 1.15); }
    const mean = (rarity: (typeof RARITIES)[number], itemLevel: number) => { const rng = new Rng(21), at = sourcesOf('citadel'); let n = 0; for (let i = 0; i < 400; i++) { const it = generateItem(rng, { itemLevel, classId: CLASS_IDS[i % 4]!, rarity, at }); for (const s of [...it.base, ...it.affixes]) n += s.value / statUnit(s.stat, 30, it.slot === 'weapon' && s.stat === 'power') / 400; } return n; };
    for (let i = 1; i < RARITIES.length; i++) expect(mean(RARITIES[i]!, 30), RARITIES[i]).toBeGreaterThan(mean(RARITIES[i - 1]!, 30) * 1.08); expect(mean('epic', 40)).toBeGreaterThan(mean('epic', 25) * 1.2);
  });
});

describe('Aussehen am Helden', () => {
  it('getragene Stücke mit eigener Gestalt erscheinen im Bild, fremde und falsche nicht', () => {
    const { p, c } = hero({ cls: 'guardian', level: 30 }); c.equipment.weapon = plain(findBase('w_hammer_emberkiln')!); c.equipment.helm = plain(findBase('a_helm_kiln')!); const look = buildSetup(p, c).look; expect(look.gear).toEqual({ weapon: 'w_hammer_emberkiln', helm: 'a_helm_kiln' });
    for (const s of GEAR_SLOTS) expect(typeof s).toBe('string'); expect(visibleGear((s) => ({ weapon: 'gibt es nicht', helm: 'w_hammer_emberkiln' })[s as 'weapon'], 'guardian', 'hammer')).toBeUndefined();
  });
  /** Höchstzahl der Spielansicht mit voller Ausrüstung am Körper der Modelldatei (`MOST` in figures/imported.ts); die alten Grenzen galten den Bauplänen */
  const BUDGET = 14_000, near = (g: { userData: Record<string, unknown>; index: { count: number } | null }) => ((g.userData.body as number | undefined) ?? g.index!.count) / 3;
  it.each([0, 1, 2])('volle Familien und Waffen halten die Dreieckszahl ein (Teil %i)', (part) => {
    const jobs = [...FAMILIES.map((f, i) => { const c: ClassId = f.favors ?? (f.weight === 'heavy' ? 'guardian' : f.weight === 'light' ? 'shade' : i % 2 ? 'arcanist' : 'soulcaller'); return { id: f.id, c, w: CLASS_WEAPONS[c][0]!, gear: Object.fromEntries(['helm', 'chest', 'gloves', 'legs', 'boots'].map((s) => [s, `a_${s}_${f.id}`])) }; }), ...added.filter((b, i) => b.weapon && i % 4 === 0).map((b) => ({ id: b.id, c: b.classId!, w: b.weapon!, gear: { weapon: b.id } }))].filter((_, i) => i % 3 === part);
    for (const j of jobs) { const m = figureModel(j.c, { weapon: j.w, armorTier: 5, weaponTier: 5, tint: '#5a3fa0', gear: j.gear }, 0.78); expect(near(m.geometry), j.id).toBeLessThanOrEqual(BUDGET); expect(near(m.far!), j.id).toBeLessThan(near(m.geometry)); }
  }, 60_000);
});
