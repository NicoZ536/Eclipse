/** Funde der Reise in der Oberfläche: was als besser gilt, was an der Tasche steht, was wohin weicht. */
import { describe, expect, it } from 'vitest';
import type { AppApi } from '../src/contracts/app';
import type { ItemInstance } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { ITEM_BASES, generateItem } from '../src/data/items';
import { LEGENDARY_CLASSES } from '../src/data/legendaries';
import * as A from '../src/meta/actions';
import { itemModel } from '../src/render/fx/lootModels';
import { bestNews, findSeen, findStanding, gearKey, markFindSeen, news, newsKey, runFinds } from '../src/ui/core/finds';
import { itemIcon } from '../src/ui/core/format';
import { feedDrop } from '../src/ui/hud/logic';
import { GLYPHS } from '../src/ui/icons/glyphs';
import { toggleRarity } from '../src/ui/panels/buildings/goods';
import { asksFirst, isValuable, pickUpTo } from '../src/ui/panels/hero/bag';
import { isBetter, judge, verdictNotes, verdictOf } from '../src/ui/panels/hero/better';
import { hero, item, loot, runState } from './meta.helpers';

const rng = new Rng(31), make = (o: Partial<Parameters<typeof generateItem>[1]> = {}) => generateItem(rng, { itemLevel: 12, classId: 'guardian', ...o });
/** Eine Reise mit diesen Funden, so weit die Oberfläche sie sieht */
const trip = (items: ItemInstance[], claimed?: string[], cleared = 0) => {
  const h = hero({ level: 12 }), l = { ...loot({ items }), ...(claimed ? { claimed } : {}) }, run = { ...runState({ cleared }), loot: { 1: l } }; return { ...h, l, app: { session: { localId: 1, state: { run } }, character: h.c, profile: h.p } as unknown as AppApi };
};
describe('Funde der Reise in der Oberfläche', () => {
  it('zeigt lose Funde, Angelegtes nicht mehr; in der Zuflucht gibt es keine', () => {
    const a = make(), b = make(), t = trip([a, b], [a.uid]); expect(runFinds(t.app).map((i) => i.uid)).toEqual([b.uid]); (t.app.session as unknown as { state: { run: { phase: string } } }).state.run.phase = 'hub'; expect(runFinds(t.app)).toEqual([]);
  });
  it('zählt Ungesehenes aus Bündel und Gepäck, hebt Besseres hervor und führt zum besten Stück', () => {
    const small = make({ slot: 'ring', rarity: 'uncommon', itemLevel: 1 }), big = make({ slot: 'chest', rarity: 'epic', itemLevel: 20 }), foreign = make({ slot: 'weapon', classId: 'shade', rarity: 'mythic', itemLevel: 30 }), t = trip([small, big, foreign]); t.c.equipment.chest = make({ slot: 'chest', rarity: 'common', itemLevel: 1 }); t.c.inventory = [item({ slot: 'helm' })]; t.c.inventory[0]!.isNew = false;
    expect(news(t.app)).toEqual({ count: 3, up: true }); expect(bestNews(t.app)?.uid).toBe(big.uid); const key = newsKey(t.app); markFindSeen(big.uid); expect(findSeen(big.uid)).toBe(true); expect(newsKey(t.app)).not.toBe(key); expect(news(t.app).count).toBe(2); expect(bestNews(t.app)?.uid).toBe(small.uid);
    markFindSeen(small.uid); expect(news(t.app)).toEqual({ count: 1, up: false }); expect(bestNews(t.app)).toBeNull();
  });
  it('bewertet gemeldete Funde nach jedem Umrüsten neu und erkennt, was schon getragen wird', () => {
    const good = make({ slot: 'chest', rarity: 'epic', itemLevel: 14 }), best = make({ slot: 'chest', rarity: 'legendary', itemLevel: 30 }), t = trip([good, best]); t.c.equipment.chest = make({ slot: 'chest', rarity: 'common', itemLevel: 1 }); expect([good, best].map((i) => findStanding(t.app, i))).toEqual(['up', 'up']);
    const key = gearKey(t.app); expect(t.act(A.equipFind(best)).ok).toBe(true); expect(gearKey(t.app)).not.toBe(key); expect(findStanding(t.app, best)).toBe('own'); expect(findStanding(t.app, good)).not.toBe('up'); t.act(A.unequip('chest')); expect(findStanding(t.app, best)).toBe('own');
  });
  it('fragt ab Selten vor dem Zerlegen und Verkaufen eines einzelnen Stücks', () => {
    const plain = (rarity: 'common' | 'uncommon' | 'rare' | 'epic') => ({ ...item({ rarity }), setId: undefined, legendary: null, upgrade: 0 }) as ItemInstance; expect((['common', 'uncommon', 'rare', 'epic'] as const).map((r) => asksFirst(plain(r)))).toEqual([false, false, true, true]); expect(isValuable(plain('rare'))).toBe(false); expect(asksFirst({ ...plain('common'), upgrade: 4 })).toBe(true);
  });
  it('gibt keinen Pfeil, wenn dafür eine besondere Wirkung verloren ginge', () => {
    const h = hero({ level: 12 }), cmp = (it: ItemInstance) => verdictOf(it, A.compareItem(h.p, h.c, it)); h.c.equipment.gloves = make({ slot: 'gloves', legendary: 'lg_ember_oath', itemLevel: 3 }); const strong = make({ slot: 'gloves', rarity: 'epic', itemLevel: 30 }); expect(cmp(strong)).toBe('effect'); expect(isBetter(h.p, h.c, strong)).toBe(false);
    const c = A.compareItem(h.p, h.c, strong)!; expect(verdictNotes(strong, c).join()).toContain('Du verlierst die Wirkung von'); h.c.equipment.gloves = make({ slot: 'gloves', rarity: 'common', itemLevel: 1 }); expect(judge(h.p, h.c, strong)).toBe('up');
    const axe = make({ slot: 'weapon', weapon: 'hammer', rarity: 'epic' }); expect(verdictNotes(axe, A.compareItem(h.p, h.c, axe)!)[0]).toContain('Andere Waffenart'); expect(A.compareItem(h.p, h.c, axe)!.styleChange).toBe(true); expect(A.compareItem(h.p, h.c, make({ slot: 'weapon', weapon: 'sword_shield' }))!.styleChange).toBe(false);
  });
  it('findet für Ringe die bessere Hand', () => {
    const h = hero({ level: 12 }), good = make({ slot: 'ring', rarity: 'epic', itemLevel: 20 }), weak = make({ slot: 'ring', rarity: 'common', itemLevel: 1 }), it0 = make({ slot: 'ring', rarity: 'rare', itemLevel: 14 }); h.c.equipment.ring1 = good; h.c.equipment.ring2 = weak;
    expect(A.targetSlot(h.c, it0, undefined, h.p)).toBe('ring2'); expect(A.targetSlot(h.c, it0, 'ring1', h.p)).toBe('ring1'); expect(isBetter(h.p, h.c, it0)).toBe(true);
  });
  it('lässt beim Sammeln liegen, was besser ist als das Getragene', () => {
    const a = make({ rarity: 'common' }), b = make({ rarity: 'common' }), spare = (i: ItemInstance) => i === b; expect(pickUpTo([a, b], 'rare', spare)).toEqual([a.uid]); expect([...toggleRarity(new Set(), [a, b], 'common', spare)]).toEqual([a.uid]); expect([...toggleRarity(new Set([a.uid]), [a, b], 'common', spare)]).toEqual([]);
  });
  it('verdrängt Vorräte vor Funden und behält die neueste Zeile', () => {
    const r = (...l: number[]) => l.map((rank) => ({ rank })); expect(feedDrop(r(2, 1, 0, 0))).toBe(2); expect(feedDrop(r(1, 1, 1, 0))).toBe(0); expect(feedDrop(r(2, 2, 1, 2))).toBe(2); expect(feedDrop(r(0, 2, 2, 2))).toBe(0); expect(feedDrop(r(2, 0))).toBe(0);
  });
  it('kennt für jede Nebenhand ein eigenes Zeichen und ein eigenes Bodenmodell, Beinschutz ist kein Stiefel', () => {
    const kinds = [...new Set(ITEM_BASES.filter((b) => b.slot === 'offhand' && !b.from).map((b) => b.id.replace(/_\d+$/, '')))], of = (id: string) => ({ slot: 'offhand', baseId: id + '_2' }) as ItemInstance; expect(kinds).toHaveLength(8);
    expect(new Set(kinds.map((k) => itemIcon(of(k)))).size).toBe(8); for (const k of kinds) expect(GLYPHS[itemIcon(of(k))], k).toBeTruthy(); expect(new Set(kinds.map((k) => itemModel(of(k)))).size).toBe(8); expect(itemModel({ slot: 'legs', baseId: 'a_legs_heavy_1' } as ItemInstance)).toBe('legs');
  });
});
describe('Beute richtet sich nach dem Helden', () => {
  const many = (n: number, o: Partial<Parameters<typeof generateItem>[1]>) => Array.from({ length: n }, () => make(o)), share = (l: ItemInstance[], f: (i: ItemInstance) => boolean) => l.filter(f).length / l.length;
  it('bevorzugt die eigene Waffenart deutlich, ohne die anderen auszuschließen', () => { const s = share(many(600, { slot: 'weapon', prefer: 'hammer' }), (i) => i.weapon === 'hammer'); expect(s).toBeGreaterThan(0.6); expect(s).toBeLessThan(0.85); });
  it('gibt der Klasse öfter ihr Rüstungsgewicht', () => { const s = share(many(600, { slot: 'chest', classId: 'arcanist' }), (i) => i.baseId.includes('cloth')); expect(s).toBeGreaterThan(0.45); expect(s).toBeLessThan(0.7); });
  it('würfelt kaum Elemente, die niemand einsetzt', () => {
    const l = many(500, { slot: 'ring', classId: 'arcanist', rarity: 'epic', elements: ['fire'] }), n = (e: string) => l.filter((i) => i.affixes.some((a) => a.stat === `elem_${e}`)).length; expect(n('fire')).toBeGreaterThan(5 * n('ice')); expect(n('fire')).toBeGreaterThan(60);
  });
  it('Glutschwur fällt nur noch Arkanisten zu; wer ihn schon hat, behält ihn', () => { expect(LEGENDARY_CLASSES.lg_ember_oath).toEqual(['arcanist']); const h = hero({ level: 12 }), old = make({ slot: 'gloves', legendary: 'lg_ember_oath' }); h.c.inventory = [old]; expect(h.act(A.equip(old.uid)).ok).toBe(true); expect(h.c.equipment.gloves!.legendary!.id).toBe('lg_ember_oath'); });
  it('kennzeichnet Elementwerte, die nichts bringen', () => { const h = hero({ level: 12 }), it0 = make({ slot: 'ring', rarity: 'rare' }); it0.affixes = [{ stat: 'elem_poison', value: 0.05 }, { stat: 'power', value: 3 }]; expect(A.describeItem(it0, h.c).affixes.map((a) => !!a.idle)).toEqual([true, false]); });
});
