import { afterEach, describe, expect, test } from 'vitest';
import { CLASS_IDS, CLASS_WEAPONS, RARITY_NAME, type ClassId, type EnemyId } from '../src/contracts/ids';
import type { CharacterSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { AFFIXES } from '../src/data/affixes';
import { ITEM_BASES, findBase, generateItem } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { SETS } from '../src/data/legendaries';
import { SPECIALS } from '../src/data/specials';
import { TRAITS } from '../src/data/traits';
import { newCharacter, newProfile } from '../src/meta/profile';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup, finalStats } from '../src/meta/setup';
import { sanitizeSetup } from '../src/net/validate';
import { Abilities, Boons, Classes, Companions, Effects, Specs, Statuses, Summons, Synergies, Talents } from '../src/sim/registry';
import { FIGHT } from '../src/sim/rules';
import { tryCast } from '../src/sim/combat/actions';
import { grantBoon } from '../src/sim/combat/effects';
import { BTN } from '../src/contracts/sim';
import abilities from '../src/pack/sim/forge/abilities';
import { type AbilityCard, shape as abilityShape } from '../src/pack/shape/abilities';
import classes, { cardOfBoon, cardOfClass, cardOfHelper, cardOfMate, cardOfStatus, cardOfSynergy, cardOfTalent } from '../src/pack/sim/forge/classes';
import { type ClassesData, shape as classShape } from '../src/pack/shape/classes';
import gear, { cardOfAffix, cardOfBase, cardOfLegend, cardOfSet, cardOfTrait } from '../src/pack/sim/forge/gear';
import { type GearData, shape as gearShape } from '../src/pack/shape/gear';
import { flowOf } from '../src/pack/shape/kit/flow';
import { field, hero, host, mount, sum } from './forge.kit';

const A = mount(abilities), C = mount(classes), G = mount(gear), skills = (made: Record<string, AbilityCard>) => A.set(abilityShape.check({ made, changed: {} }), null), rules = (d: Partial<ClassesData>) => C.set(classShape.check(JSON.parse(JSON.stringify({ ...classShape.empty(), ...d }))), null), wares = (d: Partial<GearData>) => G.set(gearShape.check(JSON.parse(JSON.stringify({ ...gearShape.empty(), ...d }))), null);
afterEach(() => { skills({}); rules({}); wares({}); });
const all = <T, C2>(l: readonly T[], id: (t: T) => string, card: (t: T) => C2) => Object.fromEntries(l.map((x) => [id(x), card(x)]));
/** Spielstand mit gewürfelter Ausrüstung und Talenten, dazu ein Kampf: alles, woran Gegenstände und Klassen hängen */
function snapshot(): string {
  const out: unknown[] = []; for (const cls of ['guardian', 'shade', 'arcanist', 'soulcaller'] as ClassId[]) {
    const c = newCharacter('Probe', cls), rng = new Rng(99); c.id = 'fest'; c.level = 25; for (const slot of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet'] as const) c.equipment[slot] = generateItem(rng, { itemLevel: 25, classId: cls, slot, rarity: slot === 'helm' ? 'legendary' : 'epic' }); for (const t of Talents.all().filter((x) => x.classId === cls).slice(0, 12)) c.talents[t.id] = t.maxRank;
    const s = buildSetup(newProfile(), c), w = field(3), p = w.addPlayer(s); for (const b of Boons.all().slice(0, 14)) grantBoon(w, p.id, b.id); w.addCompanion(p.id, 'c_healer', 20); for (let i = 0; i < 4; i++) { const e = w.spawnEnemy('lost' as EnemyId, p.x + i - 2, p.z - 3, { level: 5, roomId: 0 }); e.stats.maxHp = e.hp = 9e4; } p.stats.maxHp = p.hp = 9e5;
    out.push(c.equipment, s, finalStats(s), p.stats); let h = 0; const b = [BTN.attack, BTN.a1, BTN.a2, BTN.heavy, BTN.a3, BTN.a4, BTN.ult]; for (let i = 0; i < 360; i++) { p.energy = 100; p.ult = 100; w.inputs.set(p.id, { seq: i, mx: 0, mz: 0, aimX: p.x, aimZ: p.z - 3, buttons: i % 12 < 4 ? b[Math.floor(i / 24) % b.length]! : 0, targetId: 0 }); w.step(); if (i % 5 === 0) h = sum(w, h); w.drain(); } out.push(h);
  } return JSON.stringify(out, (k, v) => (k === 'uid' ? undefined : v));
}
describe('Einträge des Spiels', () => {
  test('alle Gegenstände, Klassen, Talente, Segen, Zustände und Synergien verhalten sich angepasst genau gleich', () => {
    const before = snapshot(), sizes = () => [ITEM_BASES.length, LEGENDARIES.length, SETS.length, TRAITS.length, AFFIXES.length, SPECIALS.length, Effects.ids().length, Talents.ids().length, Abilities.ids().length, CLASS_IDS.length], was = sizes(), bases = [...ITEM_BASES];
    wares({ items: all(ITEM_BASES, (b) => b.id, cardOfBase), legends: all(LEGENDARIES, (l) => l.id, cardOfLegend), sets: all(SETS, (s) => s.id, cardOfSet), traits: all(TRAITS, (t) => t.id, cardOfTrait), affixes: all(AFFIXES, (a) => a.stat, cardOfAffix), specials: all(SPECIALS, (s) => s.id, (s) => ({ ability: s.id, name: s.name, desc: s.desc, icon: s.icon, level: s.level, cost: { ...s.cost } as Record<string, number> })) });
    rules({ classes: all(Classes.all(), (c) => c.id, cardOfClass), talents: all(Talents.all(), (t) => t.id, cardOfTalent), boons: all(Boons.all(), (b) => b.id, cardOfBoon), synergies: all(Synergies.all(), (s) => s.id, cardOfSynergy), statuses: all(Statuses.all(), (s) => s.id, cardOfStatus), companions: all(Companions.all(), (c) => c.id, cardOfMate), summons: all(Summons.all(), (s) => s.id, cardOfHelper) });
    expect(snapshot()).toBe(before); for (const t of Talents.all()) expect(t.desc(1)).not.toMatch(/undefined|\{/); wares({}); rules({}); expect(sizes()).toEqual(was); ITEM_BASES.forEach((b, i) => expect(b).toBe(bases[i])); expect(snapshot()).toBe(before);
  });
});
const strike = (dmg: number, more: Partial<AbilityCard> = {}): AbilityCard => ({ name: 'Stich', desc: '', icon: 'w_greatsword', slot: 'light', element: 'physical', cooldown: 0, windup: 0.1, active: 0.1, recover: 0.1, anim: 'thrust', range: 3, aim: 'direction', tags: ['light', 'melee'], ...flowOf([['k_act'], ['k_strike', { shape: 'rect', r: 4, w: 1.5, dmg }]]), ...more });
const wear = (cls: string, set: (c: CharacterSave) => void) => { const c = newCharacter('Probe', cls as ClassId); set(c); return buildSetup(newProfile(), c); };
describe('eigene Gegenstände', () => {
  test('neue Waffenart mit eigener Angriffsfolge: finden, tragen, zuschlagen, speichern', () => {
    skills({ x_a: strike(100), x_b: strike(150), x_h: strike(300, { slot: 'heavy' }) }); wares({ weapons: { x_spear: { name: 'Speer', desc: '', like: 'greatsword', classId: 'guardian', chain: ['x_a', 'x_b'], heavy: 'x_h' } }, items: { x_reed: { name: 'Schilfspeer', gender: 'm', slot: 'weapon', kind: 'Speer', minLevel: 1, tier: 0, classId: 'guardian', weapon: 'x_spear', stats: [{ stat: 'power', k: 1 }], look: { from: ITEM_BASES.find((b) => b.weapon === 'greatsword' && b.look)!.id, colors: { steel: '#33ccaa' }, size: 1.2 } } } });
    expect(CLASS_WEAPONS.guardian).toContain('x_spear'); const it = generateItem(new Rng(4), { itemLevel: 3, classId: 'guardian', slot: 'weapon', weapon: 'x_spear' as never, rarity: 'rare' }); expect(it.baseId).toBe('x_reed'); expect(findBase('x_reed')!.look!().tint!.steel).toBe('#33ccaa');
    const s = wear('guardian', (c) => { c.equipment.weapon = it; }); expect(s.weapon).toBe('x_spear'); expect(s.look.weapon).toBe('greatsword'); expect(s.look.gear!.weapon).toBe('x_reed'); expect(sanitizeSetup(JSON.parse(JSON.stringify(s))).weapon).toBe('x_spear');
    const w = field(), p = w.addPlayer(s), e = w.spawnEnemy('lost', p.x, p.z - 2, { level: 1, roomId: 0 }); e.stats.maxHp = e.hp = 1e5; e.mem.brain = 'probe_still'; const used = new Set<string>(); for (let i = 0; i < 90; i++) { w.inputs.set(p.id, { seq: i, mx: 0, mz: 0, aimX: e.x, aimZ: e.z, buttons: BTN.attack, targetId: e.id }); w.step(); if (p.action) used.add(p.action.id); } expect([...used].filter((x) => x.startsWith('x_spear')).sort()).toEqual(['x_spear_l1', 'x_spear_l2']); expect(e.hp).toBeLessThan(1e5);
    const profile = newProfile(), c = newCharacter('Probe', 'guardian'); c.equipment.weapon = it; profile.characters.push(c); const back = repairProfile(JSON.parse(JSON.stringify(profile))); expect(back.profile.characters[0]!.equipment.weapon?.weapon).toBe('x_spear');
  });
  test('Einzelstück, Set, Prägung und Eigenschaft bringen ihre eigenen Wirkungen mit', () => {
    rules({ effects: { x_rage: { name: 'Wut', desc: '', mods: [{ what: 'out', pct: 1 }] }, x_vigor: { name: 'Kraft', desc: '', stats: [{ stat: 'maxHp', pct: 1 }] }, x_spark: { name: 'Funke', desc: '', flow: flowOf([['k_on', { on: 'hit' }], ['k_burst', { r: 3, dmg: 50 }]]) } } });
    wares({ legends: { x_crown: { item: 'Krone der Probe', slot: 'helm', value: 50, text: 'Du verursachst {v} % mehr Schaden.', effects: [{ id: 'x_rage', value: 1 }] } }, sets: { x_set: { name: 'Probe', lore: '', pieces: [{ slot: 'chest', name: 'Brust' }, { slot: 'legs', name: 'Beine' }], bonuses: [{ count: 2, text: '+20 % Leben', effects: [{ id: 'x_vigor', value: 20 }, { id: 'x_spark', value: 1 }] }] } }, traits: { x_trait: { name: 'Prüfung', group: 'offense', text: '{v} mehr', unit: '%', digits: 0, tiers: [5, 6, 7, 8, 9], cap: 20, slots: { boots: 10 }, effects: [{ id: 'x_rage', value: 1 }] } }, affixes: { x_luck: { label: 'Prüfglück', format: 'flat', base: 5, perLevel: 0, slots: ['gloves'], weight: 5, adj: 'geprüft', suffix: 'der Prüfung', effects: [{ id: 'x_vigor', value: 1 }] } } });
    const rng = new Rng(8), crown = generateItem(rng, { itemLevel: 20, classId: 'guardian', legendary: 'x_crown' }); expect(crown.name).toBe('Krone der Probe'); const s = wear('guardian', (c) => { c.equipment.helm = crown; c.equipment.chest = generateItem(rng, { itemLevel: 20, classId: 'guardian', set: 'x_set', slot: 'chest' }); c.equipment.legs = generateItem(rng, { itemLevel: 20, classId: 'guardian', set: 'x_set', slot: 'legs' }); c.equipment.gloves = { ...generateItem(rng, { itemLevel: 20, classId: 'guardian', slot: 'gloves', rarity: 'common' }), affixes: [{ stat: 'x_luck' as never, value: 5 }] }; });
    expect(s.effects.find((e) => e.id === 'x_crown')!.value).toBeGreaterThan(40); expect(s.effects).toContainEqual({ id: 'x_luck', value: 5 }); const w = field(), p = w.addPlayer(s), has = (id: string) => p.mem.fxv.get(id) as number; expect(has('x_rage')).toBeGreaterThan(40); expect(has('x_vigor')).toBe(25); expect(p.stats.maxHp / s.stats.maxHp).toBeCloseTo(1.25, 2);
    const foes = [0, 1].map((i) => { const e = w.spawnEnemy('lost', p.x + i, p.z - 1.5, { level: 1, roomId: 0 }); e.stats.maxHp = e.hp = 1e6; return e; }); w.step(); w.damage(p, foes[0]!, { amount: 1, element: 'physical' }); for (let i = 0; i < 3; i++) w.step(); expect(foes[1]!.hp).toBeLessThan(1e6);
  });
  test('Verbrauchbares, Seltenheiten', () => { skills({ x_brew: strike(1, { name: 'Trank', slot: 'special', aim: 'self', cooldown: 20, ...flowOf([['k_act'], ['k_mend', { whom: 'self', heal: 50 }]]) }) }); wares({ specials: { x_brew: { ability: 'x_brew', name: 'Trank', desc: '', icon: 'potion', level: 1, cost: { gold: 10 } } }, rarities: { epic: { name: 'Prächtig', weight: 999 } } }); expect(SPECIALS.at(-1)!.id).toBe('x_brew'); expect(RARITY_NAME.epic).toBe('Prächtig'); const w = field(), p = hero(w); p.hp = 100; w.step(); expect(tryCast(w, p, 'x_brew', p.x, p.z, 0)).toBe(true); for (let i = 0; i < 40; i++) w.step(); expect(p.hp).toBeGreaterThan(2000); wares({}); expect(RARITY_NAME.epic).not.toBe('Prächtig'); });
});
describe('eigene Klassen und Regeln', () => {
  test('neue Klasse aus einem Vorbild: Talentbaum, Ausrüstung, Spielstand, Netzprüfung', () => {
    const card = { ...cardOfClass(Classes.get('guardian')), name: 'Der Mönch', like: 'guardian' }; rules({ classes: { x_monk: card } }); expect(CLASS_IDS).toContain('x_monk'); expect(Specs.all().filter((s) => s.classId === ('x_monk' as ClassId)).length).toBe(3); const tal = Talents.all().find((t) => t.classId === ('x_monk' as ClassId))!; expect(tal.id).toMatch(/^x_monk__/);
    const it = generateItem(new Rng(5), { itemLevel: 5, classId: 'x_monk' as ClassId, slot: 'weapon' }); expect(CLASS_WEAPONS.guardian).toContain(it.weapon); const profile = newProfile(), c = newCharacter('Probe', 'x_monk' as ClassId); c.equipment.weapon = it; c.level = 10; c.talents[tal.id] = 1; profile.characters.push(c);
    const back = repairProfile(JSON.parse(JSON.stringify(profile))).profile.characters[0]!; expect(back.classId).toBe('x_monk'); expect(back.talents[tal.id]).toBe(1); const s = sanitizeSetup(JSON.parse(JSON.stringify(buildSetup(profile, c)))); expect(s.classId).toBe('x_monk'); const w = field(), p = w.addPlayer(s); for (let i = 0; i < 30; i++) w.step(); expect(p.maxPoise).toBeGreaterThan(80); expect(p.mem.fxv.get('cls_guardian')).toBe(1);
  });
  test('Zustand mit Schaden, Bremse und mitgebrachter Betäubung; Regeln, Schadensart, Segen, Synergie', () => {
    rules({ statuses: { x_rot: { name: 'Fäulnis', desc: '', icon: 'poison', element: 'poison', good: false, maxStacks: 3, tick: 0.5, dot: 50, speed: 50, taken: 200, also: ['stun'], flow: flowOf([['k_state', { on: 'off' }], ['k_boost', { whom: 'target', status: 'mark', dur: 9 }]]) } }, kinds: { x_holy: { name: 'Heilig', element: 'spirit', color: '#ffffff' } }, rules: { potion: 0.1 }, boons: { x_boon: { name: 'Gabe', icon: 'x', element: 'fire', rarity: 'common', text: '+{0} %', fx: [{ id: 'x_e', ranks: [10, 25] }] } }, effects: { x_e: { name: 'E', desc: '', stats: [{ stat: 'power', pct: 1 }] } }, synergies: { x_syn: { name: 'Zünden', desc: '', icon: 'x', element: 'fire', status: ['x_rot'], elements: ['fire'], coop: false, cooldown: 1, flow: flowOf([['k_act'], ['k_boost', { whom: 'target', status: 'slow', dur: 5 }]]) } } });
    expect(FIGHT.potion).toBe(0.1); expect(Boons.get('x_boon').desc(2)).toBe('+25 %'); const w = field(); C.world!(w); const p = hero(w), e = w.spawnEnemy('lost', p.x, p.z - 3, { level: 1, roomId: 0 }); e.stats.maxHp = e.hp = 1e6; const power = p.stats.power; grantBoon(w, p.id, 'x_boon'); grantBoon(w, p.id, 'x_boon'); expect(p.stats.power / power).toBeCloseTo(1.25, 3); w.step(); const hit = () => { const was = e.hp; w.damage(p, e, { amount: 100, flat: true, element: 'physical', canCrit: false }); return was - e.hp; }, plain = hit();
    w.status(e, 'x_rot' as never, 1.2, { src: p }); expect(w.has(e, 'stun')).toBe(true); expect(hit() / plain).toBeGreaterThan(1.7); w.damage(p, e, { amount: 1, element: 'fire' }); const before = e.hp; for (let i = 0; i < 100; i++) w.step(); expect(e.hp).toBeLessThan(before); expect(w.has(e, 'slow')).toBe(true); expect(w.has(e, 'mark')).toBe(true); rules({}); expect(FIGHT.potion).toBe(0.4); expect(Statuses.find('x_rot')).toBeUndefined();
  });
  test('eigener Begleiter folgt, kämpft nach seinem Baum und lässt sich wählen', () => { rules({ companions: { x_mate: { ...cardOfMate(Companions.get('c_guardian')), name: 'Falk', mind: { k: 'first', kids: [{ k: 'do', what: 'use', id: 'cg_strike' }, { k: 'do', what: 'approach' }] } } } }); const w = field(), p = hero(w), m = w.addCompanion(p.id, 'x_mate' as never, 10), e = w.spawnEnemy('lost', p.x, p.z - 5, { level: 1, roomId: 0 }); e.stats.maxHp = e.hp = 1e6; e.mem.alert = true; e.mem.threat = { [p.id]: 50 }; let hits = 0; for (let i = 0; i < 500; i++) { w.step(); for (const x of w.drain()) if (x.type === 'hit' && x.srcId === m.id) hits++; } expect(m.name).toBe('Falk'); expect(hits).toBeGreaterThan(1); });
});
describe('fremde Dateien', () => {
  test('Unbrauchbares wird abgewiesen', () => {
    expect(() => gearShape.check({ rarities: { gold: {} } })).toThrow(/gibt es nicht/); expect(() => gearShape.check({ weapons: { spear: { name: 'a' } } })).toThrow(/x_/); expect(() => gearShape.check({ items: { x_a: { name: 'A', slot: 'tasche' } } })).toThrow(/Platz/); expect(() => classShape.check({ rules: { allmacht: 1 } })).toThrow(/gibt es nicht/); expect(() => classShape.check({ classes: { x_a: { name: 'A', like: 'guardian', startAbilities: ['a'] } } })).toThrow(/vier/); expect(() => classShape.check({ effects: { st_power: { name: 'A' } } })).toThrow(/x_/); expect(() => gearShape.check(JSON.parse('{"items":{"__proto__":{"name":"a"}}}'))).toThrow();
    expect(classShape.check({ rules: { revive: -5 } }).rules.revive).toBe(0.2);
  });
  test('der Prüfbericht nennt fehlende Verweise', () => { const l = [...gear.verify(gearShape.check({ legends: { x_l: { item: 'L', slot: 'helm', value: 1, text: '', effects: [{ id: 'fehlt', value: 1 }] } } }), host), ...classes.verify(classShape.check({ boons: { x_b: { name: 'B', element: 'fire', fx: [{ id: 'fehlt', ranks: [1] }] } } }), host)].map((f) => f.text).join('\n'); expect(l).toMatch(/Einzelstück „L“: Die Wirkung „fehlt“/); expect(l).toMatch(/Segen „B“/); });
});
