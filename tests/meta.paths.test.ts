/** Altar der vier Wege: Beim Klassenwechsel geht nie etwas verloren, nichts vermehrt sich, und jeder Stand lässt sich speichern, laden und vom Server prüfen. */
import { describe, expect, it } from 'vitest';
import { hero, item } from './meta.helpers';
import { CLASS_IDS, EQUIP_SLOTS, type ClassId, type EquipSlot } from '../src/contracts/ids';
import type { CharacterSave, ItemInstance, OpenRun, ProfileSave } from '../src/contracts/meta';
import { ATTRIBUTE_IDS } from '../src/contracts/meta';
import * as A from '../src/meta/actions';
import { attributePointsAt, learnables, talentPointsAt } from '../src/meta/progress';
import { settleGoals } from '../src/meta/goals';
import { exportText, importText, restoreRaw, seal } from '../src/meta/saving/envelope';
import { contentSum, setbacks } from '../src/meta/saving/compare';
import { stampFormat } from '../src/meta/saving/format';
import { carryGear } from '../src/meta/saving/gear';
import { buildSetup } from '../src/meta/setup';
import { newCharacter } from '../src/meta/profile';
import { startWorld } from '../src/meta/worlds';
import { Classes, Talents } from '../src/sim/registry';
import { takeSetup } from '../src/sim/intake';
import { checkEnvelope } from '../server/worker/saves';

const PAIRS = CLASS_IDS.flatMap((a) => CLASS_IDS.filter((b) => b !== a).map((b) => [a, b] as const));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const owned = (c: CharacterSave): ItemInstance[] => [...Object.values(c.equipment), ...c.inventory], ids = (l: ItemInstance[]) => l.map((i) => i.uid).sort();
/** Alles außer Gaben, Neu-Marke und Reihenfolge: So sah jedes Stück vorher aus */
const goods = (c: CharacterSave) => owned(c).filter((i) => !i.gift).map((i) => ({ ...i, isNew: false })).sort((a, b) => (a.uid < b.uid ? -1 : 1));
const gifts = (c: CharacterSave) => owned(c).filter((i) => i.gift);
const gear = (c: CharacterSave) => Object.fromEntries(EQUIP_SLOTS.map((s) => [s, c.equipment[s]?.uid]));

/** Voll ausgerüsteter Held mit verteilten Punkten */
function veteran(cls: ClassId, o: { level?: number; bag?: number; gold?: number } = {}) {
  const level = o.level ?? 20, { p, c, act } = hero({ cls, level, rich: true }); p.resources.gold = o.gold ?? 100_000; c.equipment = {}; c.xp = 77; c.playTime = 4321; c.pity = 9; c.stats = { kills: 812, bosses: 9, runs: 31, victories: 22, deaths: 9 };
  const slot = (s: EquipSlot) => (s === 'ring1' || s === 'ring2' ? 'ring' : s); for (const s of EQUIP_SLOTS) c.equipment[s] = item({ classId: cls, slot: slot(s), itemLevel: level, rarity: 'epic' });
  c.equipment.weapon!.upgrade = 6; c.equipment.offhand!.locked = true; for (let i = 0; i < (o.bag ?? 12); i++) c.inventory.push(item({ classId: CLASS_IDS[i % 4]!, slot: 'chest', itemLevel: 9, rarity: 'rare' }));
  c.unlockedAbilities.push('sp_firebomb'); c.loadout.special = 'sp_firebomb'; Object.assign(p.story.flags, { prolog_done: 1, talk_x: 1 }); p.story.bosses.hollow_stag = 'veteran'; p.story.lore = ['a', 'b']; p.hub.buildings.smithy = 2;
  expect(act(A.spendAttribute('vitality', 11)).ok).toBe(true); expect(act(A.spendAttribute('dexterity', 7)).ok).toBe(true);
  for (let n = 0; n < 9; n++) { const t = Talents.all().find((x) => x.classId === cls && ['available', 'learned'].includes(A.talentStatus(c, x.id).state)); if (t) act(A.learnTalent(t.id)); }
  settleGoals(p, c); p.resources.gold = o.gold ?? 100_000; // Ziele zahlen sonst mitten in der Rechnung
  return { p, c, act };
}
/** Speichern und Laden wie im Browser, dazu die Prüfung des Servers. Beides darf nichts zu beanstanden haben. */
function roundTrip(p: ProfileSave): ProfileSave {
  const text = seal(stampFormat(clone(p)), 1, 'test', 1), seen = checkEnvelope(new TextEncoder().encode(text)); expect(seen.issues).toEqual([]);
  const { profile, issues } = restoreRaw(JSON.parse((JSON.parse(text) as { data: string }).data), seen.format); expect(issues).toEqual([]); const again = restoreRaw(clone(stampFormat(clone(profile))), profile.version).profile;
  expect(clone(profile.characters)).toEqual(clone(p.characters)); expect(contentSum(seen.profile)).toBe(contentSum(profile)); expect(contentSum(again)).toBe(contentSum(profile)); return profile; // das erste Laden ergänzt nur die Welt
}
/** Was für jeden Charakter immer gelten muss */
function sound(c: CharacterSave) {
  const cls = Classes.get(c.classId), all = owned(c), spent = ATTRIBUTE_IDS.reduce((s, a) => s + c.attributes[a] - cls.startAttributes[a], 0), ranks = Object.values(c.talents).reduce((a, b) => a + b, 0);
  expect(new Set(all.map((i) => i.uid)).size).toBe(all.length); for (const i of Object.values(c.equipment)) expect(A.canEquip(c, i)).toBe(true);
  expect(spent + c.attributePoints).toBe(attributePointsAt(c.level)); expect(ranks + c.talentPoints).toBe(talentPointsAt(c.level)); expect(c.attributePoints).toBeGreaterThanOrEqual(0); expect(c.talentPoints).toBeGreaterThanOrEqual(0);
  for (const id of Object.keys(c.talents)) expect(Talents.get(id).classId).toBe(c.classId);
  const known = learnables(c); expect(new Set(c.loadout.abilities).size).toBe(4); for (const a of [...c.loadout.abilities, c.loadout.ultimate]) { expect(c.unlockedAbilities).toContain(a); expect(known.some((l) => l.id === a)).toBe(true); }
  expect(c.equipment.weapon && c.equipment.offhand).toBeTruthy(); expect(c.paths?.[c.classId]).toBeUndefined(); for (const s of ['weapon', 'offhand'] as const) for (const id of CLASS_IDS) expect(gifts(c).filter((i) => i.slot === s && i.classId === id).length).toBeLessThan(2);
}

describe('Altar der vier Wege', () => {
  it.each(PAIRS)('%s → %s und zurück: nichts verschwindet, der alte Stand kehrt wieder', (from, to) => {
    const { p, c, act } = veteran(from), before = clone(c), world = clone({ story: p.story, buildings: p.hub.buildings, sanctuary: p.hub.sanctuary }), stock = clone(p.resources);
    const r = act(A.changePath(to)); expect(r).toMatchObject({ ok: true }); sound(c); expect(c.classId).toBe(to); expect(goods(c)).toEqual(goods(before)); expect(p.resources).toEqual({ ...stock, gold: stock.gold - A.PATH_PRICE });
    for (const k of ['id', 'name', 'createdAt', 'playTime', 'level', 'xp', 'stats', 'pity'] as const) expect(c[k]).toEqual(before[k]); expect({ story: p.story, buildings: p.hub.buildings, sanctuary: p.hub.sanctuary }).toEqual(world);
    expect(c.attributes).toEqual(Classes.get(to).startAttributes); expect(c.talents).toEqual({}); expect(c.loadout.abilities).toEqual(Classes.get(to).startAbilities); expect(c.loadout.special).toBe('sp_firebomb'); expect(c.tint).toBe(Classes.get(to).color);
    // was beide tragen, bleibt am Platz; Waffe und Nebenhand der alten Klasse liegen unbeschädigt im Gepäck
    for (const s of EQUIP_SLOTS) { const was = before.equipment[s]!; if (was.classId) expect(c.inventory.find((i) => i.uid === was.uid)).toEqual(was); else expect(c.equipment[s]).toEqual(was); }
    for (const l of learnables(c)) if (l.kind !== 'special') expect(c.unlockedAbilities.includes(l.id)).toBe(l.level <= c.level);
    expect(takeSetup(clone(buildSetup(p, c)))).toMatchObject({ classId: to, weapon: c.equipment.weapon!.weapon });
    const loaded = roundTrip(p); expect(loaded.characters[0]).toMatchObject({ classId: to, paths: clone(c.paths!) }); expect(setbacks(clone(p), loaded)).toBe(0);
    const d = loaded.characters[0]!; expect(A.changePath(from)(loaded, d).ok).toBe(true); sound(d); roundTrip(loaded);
    expect(d.attributes).toEqual(before.attributes); expect(d.talents).toEqual(before.talents); expect(d.loadout).toEqual(before.loadout); expect(gear(d)).toEqual(gear(before)); expect(goods(d)).toEqual(goods(before)); expect(loaded.resources.gold).toBe(stock.gold - 2 * A.PATH_PRICE);
  });
  it('kein Weg vermehrt Gaben: viele Runden durch alle Klassen', () => {
    const { p, c, act } = veteran('guardian', { gold: 1_000_000 }), start = goods(c); let most = 0;
    for (let round = 0; round < 6; round++) for (const id of ['shade', 'arcanist', 'soulcaller', 'guardian'] as const) { expect(act(A.changePath(id)).ok).toBe(true); sound(c); expect(goods(c)).toEqual(start); if (round === 0) most = Math.max(most, gifts(c).length); }
    expect(gifts(c).length).toBe(most); expect(most).toBe(6); /* drei fremde Klassen, je Waffe und Nebenhand */ expect(p.resources.gold).toBe(1_000_000 - 24 * A.PATH_PRICE); expect(ids(owned(roundTrip(p).characters[0]!))).toEqual(ids(owned(c)));
  });
  it.each([120, 180, 299, 300])('volles Gepäck (%i): Alles wandert hinein, auch über die Grenze', (bag) => {
    const { p, c, act } = veteran('guardian', { bag }), before = goods(c), view = A.pathPreview(p, c, 'arcanist'); expect(act(A.changePath('arcanist')).ok).toBe(true); expect(goods(c)).toEqual(before); expect(c.inventory).toHaveLength(bag + 2); expect(view.bag).toBe(bag + 2); expect(roundTrip(p).characters[0]!.inventory).toHaveLength(bag + 2);
    expect(act(A.changePath('guardian')).ok).toBe(true); expect(goods(c)).toEqual(before); roundTrip(p);
  });
  it('bucht genau einmal ab und sagt sonst, wie viel fehlt', () => {
    const { p, c, act } = veteran('shade', { gold: 2499 }), was = JSON.stringify(p); expect(act(A.changePath('guardian'))).toEqual({ ok: false, message: 'Es fehlt: 1 Gold' }); expect(JSON.stringify(p)).toBe(was); expect(A.pathPreview(p, c, 'guardian').short).toBe(1);
    p.resources.gold = 2500; expect(act(A.changePath('guardian')).ok).toBe(true); expect(p.resources.gold).toBe(0); expect(act(A.changePath('guardian'))).toEqual({ ok: false, message: 'Diesen Weg gehst du schon' }); expect(p.resources.gold).toBe(0); expect(act(A.changePath('mage' as ClassId)).ok).toBe(false);
  });
  it('wartet, solange eine Expedition offen ist', () => {
    const { p, c, act } = veteran('shade'); p.openRun = { characterId: c.id } as OpenRun; const was = JSON.stringify(p); expect(act(A.changePath('guardian')).ok).toBe(false); expect(JSON.stringify(p)).toBe(was); expect(A.pathPreview(p, c, 'guardian').block).toBeTruthy();
  });
  it('gibt inzwischen Dazugekommenes frei und vergisst Verkauftes', () => {
    const { p, c, act } = veteran('soulcaller', { level: 12 }), before = clone(c); act(A.changePath('guardian')); c.level = 16; c.attributePoints += 12; c.talentPoints += 4;
    const lost = before.equipment.weapon!.uid; expect(act(A.sell([lost])).ok).toBe(true); act(A.changePath('soulcaller')); sound(c); expect(c.attributes).toEqual(before.attributes); expect(c.attributePoints).toBe(before.attributePoints + 12); expect(c.talentPoints).toBe(before.talentPoints + 4);
    expect(c.equipment.weapon!.uid).not.toBe(lost); expect(c.equipment.offhand!.uid).toBe(before.equipment.offhand!.uid); expect(c.unlockedAbilities).toContain('grave_grasp'); roundTrip(p); // Level 13: inzwischen freigeschaltet
  });
  it('kommt mit einem neuen Charakter zurecht', () => {
    const { p, c, act } = hero(); p.resources.gold = 5000; act(A.changePath('arcanist')); sound(c); expect(c.inventory).toHaveLength(1); expect(gifts(c)).toHaveLength(2); expect(c.equipment.weapon!.itemLevel).toBe(1); act(A.changePath('guardian')); expect(c.equipment.weapon!.gift).toBeUndefined(); roundTrip(p);
  });
  it('nimmt die beste passende Waffe aus dem Gepäck, sonst eine Gabe im eigenen Level', () => {
    const good = item({ classId: 'shade', slot: 'weapon', itemLevel: 19, rarity: 'rare' }), weak = item({ classId: 'shade', slot: 'weapon', itemLevel: 3, rarity: 'common' });
    const a = veteran('guardian'); a.c.inventory.push(weak, good); a.act(A.changePath('shade')); expect(a.c.equipment.weapon!.uid).toBe(good.uid); expect(gifts(a.c).map((i) => i.slot)).toEqual(['offhand']);
    const b = veteran('guardian'); b.c.inventory.push(clone(weak)); b.act(A.changePath('shade')); expect(b.c.equipment.weapon).toMatchObject({ gift: true, itemLevel: 20, classId: 'shade' }); expect(b.c.inventory.some((i) => i.uid === weak.uid)).toBe(true);
  });
  it('lässt eine Gabe mitwachsen, statt eine zweite zu geben', () => {
    const { p, c, act } = veteran('guardian', { level: 8, gold: 50_000 }); act(A.changePath('shade')); const gift = c.equipment.weapon!; act(A.upgradeItem(gift.uid)); act(A.changePath('guardian')); c.level = 22; c.attributePoints += 42; c.talentPoints += 14; act(A.changePath('shade')); sound(c);
    expect(c.equipment.weapon).toMatchObject({ uid: gift.uid, itemLevel: 22, upgrade: 1, gift: true }); roundTrip(p);
  });
  it('macht Gaben beim Verkaufen und Zerlegen wertlos', () => {
    const { p, c, act } = veteran('guardian'); act(A.changePath('shade')); const stock = clone(p.resources), all = gifts(c); for (const i of all) { expect(A.sellValue(i)).toBe(0); expect(A.salvageValue(i)).toEqual({}); }
    act(A.changePath('guardian')); p.resources = clone(stock); expect(act(A.sell([all[0]!.uid]))).toMatchObject({ ok: true, message: expect.stringContaining('kein Gold') }); act(A.salvage([all[1]!.uid])); expect(p.resources).toEqual(stock); expect(A.describeItem(all[0]!, c).origin).toContain('Altar');
    const forged = { ...all[0]!, upgrade: 3 }; expect(Object.values(A.salvageValue(forged)).every((n) => n! < 1000)).toBe(true); expect(A.salvageValue(forged).gold).toBeGreaterThan(0); // was man selbst hineinsteckt, kommt wie bei jedem Stück zum Teil zurück
  });
  it('Vorschau und Wechsel sagen dasselbe und die Vorschau ändert nichts', () => {
    for (const [from, to] of PAIRS) { const { p, c, act } = veteran(from), was = JSON.stringify(p), v = A.pathPreview(p, c, to); expect(JSON.stringify(p)).toBe(was); act(A.changePath(to)); expect(v.stowed.map((i) => i.uid).sort()).toEqual(c.inventory.filter((i) => Object.values(JSON.parse(was).characters[0].equipment as Record<string, ItemInstance>).some((x) => x.uid === i.uid)).map((i) => i.uid).sort()); expect([v.attributePoints, v.talentPoints, v.bag, v.stay.length, v.gifts.length]).toEqual([c.attributePoints, c.talentPoints, c.inventory.length, 8, 2]); }
  });
  it('legt Corvins Ware für die neue Klasse aus und lässt die der Mitbewohner liegen', () => {
    const { p, c, act } = veteran('guardian'), d = newCharacter('Zwei', 'arcanist'); p.characters.push(d); act(A.refreshMarket()); expect(A.buyMarketItem(0)(p, d).ok).toBe(true); const theirs = clone(p.hub.market.others![d.id]!);
    act(A.changePath('shade')); const ware = A.marketOffers(p, c); expect(ware.length).toBeGreaterThan(0); expect(ware.every((o) => !o.item.classId || o.item.classId === 'shade')).toBe(true); expect(p.hub.market.others![d.id]).toEqual(theirs); expect(act(A.buyMarketItem(1)).ok).toBe(true); expect(A.marketOffers(p, c)[1]!.sold).toBe(true); roundTrip(p);
  });
  it('rechnet auch für Charaktere mit eigener Welt', () => {
    const { p, c } = veteran('guardian'), d = newCharacter('Zwei', 'arcanist'); startWorld(p, d); const other = clone(p.worlds![d.world!]!); expect(A.changePath('shade')(p, c).ok).toBe(true); expect(p.worlds![d.world!]).toEqual(other); expect(p.characters[1]).toEqual(d); roundTrip(p);
  });
});

describe('Altar: beschädigte, alte und geteilte Stände', () => {
  it('lädt Stände von vor dem Altar unverändert und in derselben Formatfassung', () => {
    const { p } = veteran('guardian'), text = JSON.stringify(stampFormat(p)), v = p.version; expect(text).not.toContain('"paths"'); expect(text).not.toContain('"gift"'); expect(JSON.stringify(roundTrip(p))).not.toContain('"paths"');
    const q = veteran('guardian'); q.act(A.changePath('shade')); expect(stampFormat(q.p).version).toBe(v); // auch danach liest ihn die vorige Fassung
  });
  it('repariert unsinnige Merklisten, ohne einen Gegenstand anzufassen', () => {
    const { p, c, act } = veteran('guardian'); act(A.changePath('shade')); const items = ids(owned(c));
    const bad: unknown[] = [null, 7, 'x', [], { guardian: null }, { guardian: { attributes: { strength: 1e9 }, talents: { quatsch: 5 }, abilities: ['x', 'x', 3], ultimate: 9, worn: { weapon: 5, helm: '', chest: 'fort', nase: 'a' } } }, { shade: { worn: {} } }, { guardian: { talents: Object.fromEntries(Talents.all().filter((t) => t.classId === 'guardian').map((t) => [t.id, 99])) } }, { mage: {} }];
    for (const paths of bad) { const raw = clone(p) as any; raw.characters[0].paths = paths; const { profile, issues } = restoreRaw(raw, 3), d = profile.characters[0]!; expect(issues).toEqual([]); expect(ids(owned(d))).toEqual(items); expect(A.changePath('guardian')(profile, d).ok).toBe(true); sound(d); expect(goods(d)).toEqual(goods(c)); roundTrip(profile); }
  });
  it('erkennt Gaben nur am echten Vermerk', () => { const { p, c } = veteran('guardian'), raw = clone(p) as any; raw.characters[0].inventory[0].gift = 'ja'; expect(restoreRaw(raw, 3).profile.characters[0]!.inventory[0]!.gift).toBeUndefined(); expect(c.inventory[0]!.gift).toBeUndefined(); });
  it('übersteht den Weg als Text', () => { const { p, c, act } = veteran('arcanist'); act(A.changePath('soulcaller')); const q = importText(exportText(p)); expect(q.issues).toEqual([]); expect(q.profile.characters[0]!.paths).toEqual(clone(c.paths)); });
  it('ein anderes Gerät rüstete um, während hier gewechselt wurde: Der Griff bleibt bei der alten Klasse', () => {
    const { p, c } = veteran('guardian'), spare = item({ classId: 'guardian', slot: 'weapon', itemLevel: 20, rarity: 'rare' }); c.inventory.push(spare); const base = clone(p), mine = clone(p), theirs = clone(p);
    expect(A.equip(spare.uid)(mine, mine.characters[0]!).ok).toBe(true); expect(A.changePath('shade')(theirs, theirs.characters[0]!).ok).toBe(true); const out = carryGear(base, mine, theirs)!, d = out.characters[0]!; sound(d); expect(d.classId).toBe('shade'); expect(gear(d)).toEqual(gear(theirs.characters[0]!)); expect(ids(owned(d))).toEqual(ids(owned(theirs.characters[0]!)));
    expect(A.changePath('guardian')(out, d).ok).toBe(true); expect(d.equipment.weapon!.uid).toBe(spare.uid); roundTrip(out);
  });
  it('hier gewechselt, dort weitergespielt: Das ist mehr als Umrüsten, also entscheidet der Spieler', () => { const { p } = veteran('guardian'), base = clone(p), mine = clone(p); A.changePath('shade')(mine, mine.characters[0]!); expect(carryGear(base, mine, clone(p))).toBeNull(); });
});
