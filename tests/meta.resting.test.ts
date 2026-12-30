/** Ruheplatz: Was eine veröffentlichte Fassung mitbrachte, übersteht deren Rücknahme und kehrt mit ihr zurück. */
import { afterEach, describe, expect, it, vi } from 'vitest';
const extra = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../src/data/items/bases', async (load) => { const m = await load<typeof import('../src/data/items/bases')>(); return { ...m, findBase: (id: string) => extra.get(id) ?? m.findBase(id) }; });
import '../src/sim/content';
import { BOSS_IDS, CLASS_IDS, EXPEDITION_REGIONS, RESOURCE_IDS, type ClassId } from '../src/contracts/ids';
import type { ItemInstance, ProfileSave } from '../src/contracts/meta';
import { findBase } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { newCharacter, newProfile } from '../src/meta/profile';
import { exportText, importText, open, restoreRaw, seal } from '../src/meta/saving/envelope';
import { contentSum } from '../src/meta/saving/compare';
import { stampFormat } from '../src/meta/saving/format';
import { setContentRules } from '../src/pack/state';
import { Classes, Talents } from '../src/sim/registry';
import { checkEnvelope } from '../server/worker/saves';

const inner = (r: unknown) => (r as { m: Map<string, unknown> }).m, lists = [CLASS_IDS, RESOURCE_IDS, BOSS_IDS, EXPEDITION_REGIONS] as unknown as string[][], NEW = ['x_monk', 'x_dust', 'x_dragon', 'x_isle'];
/** Schaltet einen erfundenen Inhalt ein und aus, wie es eine Fassung täte: Klasse, Rohstoff, Boss, Gebiet, Grundform, Einzelstück, Talent, Fähigkeit */
let live = false;
function set(on: boolean) {
  if (on === live) return; live = on; setContentRules(on); const g = Classes.get('guardian');
  if (on) {
    lists.forEach((l, i) => l.push(NEW[i]!)); inner(Classes).set('x_monk', { ...g, id: 'x_monk' }); inner(Talents).set('x_calm', { ...Talents.all().find((t) => t.classId === 'guardian')!, id: 'x_calm', maxRank: 3 }); g.abilities.push({ ...g.abilities[0]!, id: 'x_wave' });
    extra.set('x_blade', { ...findBase(sword.baseId)!, id: 'x_blade' }); LEGENDARIES.push({ ...LEGENDARIES[0]!, id: 'x_lg', value: 10 } as never);
  } else { for (const l of lists) l.pop(); inner(Classes).delete('x_monk'); inner(Talents).delete('x_calm'); g.abilities.pop(); extra.clear(); LEGENDARIES.pop(); }
}
const sword = newCharacter('Probe', 'guardian').equipment.weapon!;
afterEach(() => set(false));

const item = (uid: string, o: Partial<ItemInstance> = {}): ItemInstance => ({ ...structuredClone(sword), uid, traits: [], ...o });
/** Stand, der alles davon enthält; nur bei eingeschaltetem Inhalt bauen */
function rich(): ProfileSave {
  const p = newProfile(), a = newCharacter('Alt', 'guardian'), m = newCharacter('Mönch', 'guardian'); m.classId = 'x_monk' as ClassId; m.equipment = {}; a.level = 12; p.characters.push(a, m); p.activeCharacter = m.id;
  a.equipment.weapon = item('w1', { baseId: 'x_blade', name: 'Neue Klinge' }); a.inventory.push(item('n1'), item('l1', { rarity: 'legendary', legendary: { id: 'x_lg', value: 11 } })); a.talents = { x_calm: 2 }; a.unlockedAbilities.push('x_wave'); a.loadout.abilities[1] = 'x_wave';
  (p.resources as Record<string, number>).x_dust = 7; (p.story.bosses as Record<string, string>).x_dragon = 'veteran'; (p.story.unlockedRegions as string[]).push('x_isle'); p.story.flags.x_met = 1; return load(p);
}
const load = (p: ProfileSave) => restoreRaw(JSON.parse(JSON.stringify(stampFormat(structuredClone(p)))), p.version).profile, /** ohne Ruheplatz und ohne die Abschrift für alte Fassungen (shelf.ts), die jedes Schreiben neu anlegt */ plain = (p: ProfileSave) => { const { resting: _r, updatedAt: _u, ...rest } = JSON.parse(JSON.stringify(p), (k, v) => (k === 'later' ? undefined : v)); return rest; };
const hero = (p: ProfileSave, name: string) => p.characters.find((c) => c.name === name);

describe('Ruheplatz', () => {
  it('ohne eigenen Inhalt ändert sich kein Stand und es entsteht kein Platz', () => { const p = newProfile(), c = newCharacter('Mira', 'shade'); p.characters.push(c); p.activeCharacter = c.id; const q = load(p); expect(q.resting).toBeUndefined(); expect(contentSum(load(q))).toBe(contentSum(q)); expect('resting' in q).toBe(false); });
  it('zurückgenommen ruht alles, wieder veröffentlicht ist es genau da, wo es war', () => {
    set(true); const p = rich(); expect(hero(p, 'Mönch')).toBeTruthy(); expect(hero(p, 'Alt')!.equipment.weapon!.baseId).toBe('x_blade'); expect(hero(p, 'Alt')!.talents.x_calm).toBe(2);
    set(false); const { profile: off, issues } = restoreRaw(JSON.parse(JSON.stringify(p)), p.version), a = hero(off, 'Alt')!; expect(issues, 'keine Meldung über Schäden').toEqual([]); expect(hero(off, 'Mönch')).toBeUndefined(); expect(off.activeCharacter).toBe(a.id); expect(a.equipment.weapon).toBeUndefined(); expect(a.inventory.map((i) => i.uid)).toEqual(['n1', 'l1']); expect(a.inventory[1]!.legendary).toBeNull(); expect(a.talents).toEqual({}); expect(a.loadout.abilities).not.toContain('x_wave'); expect(new Set(a.loadout.abilities).size).toBe(4); expect((off.resources as Record<string, number>).x_dust).toBeUndefined(); expect(off.story.unlockedRegions).not.toContain('x_isle'); expect(off.story.flags.x_met).toBe(1);
    // beliebig oft speichern und laden, auch als Text zum Mitnehmen und durch die Prüfung des Servers
    let q = off; for (let i = 0; i < 3; i++) q = load(q); q = importText(exportText(q)).profile; q = checkEnvelope(Buffer.from(seal(stampFormat(q), 1, 'x', 1))).profile; expect(plain(q)).toEqual(plain(off));
    set(true); expect(plain(load(q))).toEqual(plain(p)); expect(plain(load(load(q)))).toEqual(plain(p));
  });
  it('was inzwischen geschah, gilt: Verkauftes bleibt fort, vergebene Punkte bleiben vergeben, ein belegter Platz bleibt belegt', () => {
    set(true); const p = rich(); set(false); const q = load(p), a = hero(q, 'Alt')!; a.inventory = a.inventory.filter((i) => i.uid !== 'l1'); a.equipment.weapon = item('w2'); a.loadout.abilities[1] = a.unlockedAbilities.find((x) => !a.loadout.abilities.includes(x) && x !== a.loadout.ultimate) ?? a.loadout.abilities[1]; const slot = a.loadout.abilities[1];
    const t = Talents.all().filter((x) => x.classId === 'guardian'); let left = a.talentPoints; for (const x of t) { const n = Math.min(left, x.maxRank); if (n > 0) a.talents[x.id] = n; left -= n; } a.talentPoints = left; const spent = { ...a.talents };
    set(true); const r = load(q), b = hero(r, 'Alt')!; expect(b.inventory.map((i) => i.uid).sort()).toEqual(['n1', 'w1']); expect(b.equipment.weapon!.uid).toBe('w2'); expect(b.talents).toEqual(spent); expect(b.unlockedAbilities).toContain('x_wave'); if (slot !== q.characters[0]!.loadout.abilities[0]) expect([slot, 'x_wave']).toContain(b.loadout.abilities[1]);
  });
  it('ein umgeschmiedetes Stück bekommt keine alten Werte zurück', () => { set(true); const p = rich(); set(false); const q = load(p), i = hero(q, 'Alt')!.inventory.find((x) => x.uid === 'l1')!; i.rerolls = 1; i.affixes = [{ stat: 'armor', value: 3 }]; set(true); const b = hero(load(q), 'Alt')!.inventory.find((x) => x.uid === 'l1')!; expect(b.legendary).toBeNull(); expect(b.affixes[0]!.stat).toBe('armor'); });
  it('gelöschte Wanderer nehmen ihre ruhenden Stücke mit, andere behalten ihre', () => { set(true); const p = rich(); set(false); const q = load(p); q.characters = [newCharacter('Neu', 'shade')]; const r = load(q); expect(JSON.stringify(r.resting)).not.toContain('x_blade'); set(true); expect(load(r).characters.map((c) => c.name).sort()).toEqual(['Mönch', 'Neu']); });
  it('ein unterbrochener Lauf verliert keinen Fund und wartet, wenn es sein Gebiet nicht mehr gibt', () => {
    set(true); const p = rich(), a = hero(p, 'Alt')!, loot = { xp: 5, resources: {}, items: [item('f1', { baseId: 'x_blade' }), item('f2')], kills: 1, damage: 0, healing: 0, downs: 0 }; const run = (regionId: string) => ({ id: 'r1', characterId: a.id, savedAt: 1, phase: 'active', regionId, difficulty: 'wanderer', seed: 3, time: 9, cleared: [], secrets: 0, loot }) as never;
    p.openRun = run('woods'); const full = load(p); set(false); const q = load(full); expect(q.openRun!.loot.items.map((i) => i.uid)).toEqual(['f2']); delete q.openRun; set(true); expect(hero(load(q), 'Alt')!.inventory.map((i) => i.uid)).toContain('f1');
    p.openRun = run('x_isle'); const far = load(p); expect(far.openRun).toBeTruthy(); set(false); const gone = restoreRaw(JSON.parse(JSON.stringify(far)), far.version); expect([gone.profile.openRun, gone.issues]).toEqual([undefined, []]); set(true); expect(load(gone.profile).openRun).toEqual(far.openRun);
  });
  it('Werte, die eine Fassung nur begrenzt, kommen mit ihr zurück', () => { set(true); const p = rich(); set(false); setContentRules(true); const lg = LEGENDARIES[0]! as { value: number }, was = lg.value, a = hero(p, 'Alt')!; a.inventory.push(item('v1', { rarity: 'legendary', legendary: { id: LEGENDARIES[0]!.id, value: was } })); lg.value = was * 5; const high = load(p); lg.value = was; try { expect(hero(high, 'Alt')!.inventory.find((i) => i.uid === 'v1')!.legendary!.value).toBeGreaterThan(was); setContentRules(false); expect(hero(load(high), 'Alt')!.inventory.find((i) => i.uid === 'v1')!.legendary!.value).toBe(was); } finally { setContentRules(false); } });
  it('hält hundert zufällige Wechsel aus, ohne etwas zu verdoppeln oder zu verlieren', () => {
    set(true); const p = rich(); let q = p, s = 7; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 100; i++) { set(rnd() < 0.5); q = load(q); if (rnd() < 0.2) q = importText(exportText(q)).profile; } set(true); q = load(q); expect(plain(q)).toEqual(plain(p));
    set(false); const size = JSON.stringify(load(q)).length; let r = load(q); for (let i = 0; i < 20; i++) r = load(r); expect(JSON.stringify(r).length).toBe(size);
  });
  it('ein verdorbener Ruheplatz richtet nichts an', () => { const p = newProfile(), c = newCharacter('Mira', 'shade'); p.characters.push(c); p.activeCharacter = c.id; for (const bad of [5, 'x', [], { of: 5 }, { of: { [c.id]: { items: [null, 5, { item: 7 }, { item: { uid: 1 } }], talents: 'x', slots: { 9: 5, 0: { id: 'x_a' } }, paths: [] } } }, { heroes: [null, 5, {}], worlds: { '': { resources: 'x', 'story.unlockedRegions': 7, unfug: { a: 1 } } }, run: 5 }]) { const r = restoreRaw({ ...JSON.parse(JSON.stringify(p)), resting: bad }, p.version); expect(r.profile.characters.map((x) => x.name)).toEqual(['Mira']); expect(open(seal(stampFormat(r.profile), 1, 'x', 1)).state).toBe('ok'); } });
});
