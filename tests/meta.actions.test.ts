import { describe, expect, it } from 'vitest';
import { hero, item } from './meta.helpers';
import type { TalentDef } from '../src/contracts/defs';
import { BUILDING_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, RARITIES, RESOURCE_IDS } from '../src/contracts/ids';
import type { ResourceId } from '../src/contracts/ids';
import { Abilities, Talents } from '../src/sim/registry';
import * as A from '../src/meta/actions';
import { newCharacter } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { gainXp } from '../src/meta/progress';
import { buyPrice } from '../src/meta/hub';
import { GOALS } from '../src/data/goals';
import { SANCTUARY } from '../src/data/sanctuary';

const T = (id: string, row: number, maxRank: number, requires: string[] = []): TalentDef => ({ id, classId: 'guardian', spec: 'test_spec', name: id, icon: '', maxRank, row, col: 0, requires, kind: 'passive', desc: () => '', effects: (r) => [{ id: `fx_${id}`, value: r * 5 }] });
for (const t of [T('t_a', 0, 3), T('t_b', 1, 1, ['t_a']), T('t_c', 2, 1, ['t_b'])]) if (!Talents.find(t.id)) Talents.add(t.id, t);

describe('Ausrüstung', () => {
  it('legt an, tauscht zurück ins Gepäck und legt ab', () => {
    const { c, act } = hero(); const a = item({ slot: 'helm' }), b = item({ slot: 'helm' }); c.inventory.push(a, b);
    expect(act(A.equip(a.uid)).ok).toBe(true); expect(c.equipment.helm).toBe(a); expect(a.isNew).toBe(false);
    act(A.equip(b.uid)); expect(c.equipment.helm).toBe(b); expect(c.inventory).toEqual([a]);
    act(A.unequip('helm')); expect(c.equipment.helm).toBeUndefined(); expect(c.inventory).toHaveLength(2); expect(act(A.unequip('helm')).ok).toBe(false);
  });
  it('verteilt Ringe auf beide Hände und ersetzt danach den schwächeren', () => {
    const { c, act } = hero(); const weak = item({ slot: 'ring', rarity: 'common', itemLevel: 1 }), strong = item({ slot: 'ring', rarity: 'epic', itemLevel: 30 }), next = item({ slot: 'ring', rarity: 'rare', itemLevel: 20 }); c.inventory.push(strong, weak, next);
    for (const r of [strong, weak, next]) act(A.equip(r.uid)); expect(c.equipment.ring1).toBe(strong); expect(c.equipment.ring2).toBe(next); expect(c.inventory).toEqual([weak]);
    act(A.equip(next.uid, 'ring1')); expect(c.equipment.ring1).toBe(next); expect(c.equipment.ring2).toBe(strong);
  });
  it('weist fremde Klassen, falsche Plätze und Unbekanntes ab', () => {
    const { c, act } = hero(); const w = item({ slot: 'weapon', classId: 'shade' }), h = item({ slot: 'helm' }); c.inventory.push(w, h);
    expect(act(A.equip(w.uid)).ok).toBe(false); expect(act(A.equip(h.uid, 'boots')).ok).toBe(false); expect(act(A.equip('nix')).ok).toBe(false); expect(c.inventory).toHaveLength(2);
  });
  it('schützt Gesperrtes und Getragenes vor Zerlegen und Verkauf', () => {
    const { p, c, act } = hero(); const a = item({ rarity: 'rare' }), b = item({ rarity: 'rare' }); c.inventory.push(a, b); act(A.toggleLock(a.uid));
    const before = p.resources.essence, r = act(A.salvage([a.uid, b.uid, c.equipment.weapon!.uid])); expect(r.ok).toBe(true); expect(c.inventory).toEqual([a]); expect(c.equipment.weapon).toBeDefined(); expect(p.resources.essence - before).toBe(A.salvageValue(b).essence);
    expect(act(A.sell([a.uid])).ok).toBe(false); act(A.toggleLock(a.uid)); const gold = p.resources.gold; expect(act(A.sell([a.uid, a.uid])).ok).toBe(true); expect(p.resources.gold - gold).toBe(A.sellValue(a)); expect(c.inventory).toHaveLength(0);
  });
  it('hebt die Neu-Markierung einzeln und gesammelt auf', () => { const { c, act } = hero(); c.inventory.push(item(), item(), item()); act(A.markSeen(c.inventory[0]!.uid)); expect(c.inventory.filter((i) => i.isNew)).toHaveLength(2); act(A.markSeen('*')); expect(c.inventory.some((i) => i.isNew)).toBe(false); });
});

describe('Charakter', () => {
  it('steigt auf, vergibt Punkte und endet bei Level 30 mit Nachglut', () => {
    const { p, c } = hero(); expect(gainXp(p, c, A.xpForLevel(1) + A.xpForLevel(2) + 7).levels).toBe(2); expect(c).toMatchObject({ level: 3, xp: 7, attributePoints: 6, talentPoints: 2 });
    const r = gainXp(p, c, 1e7); expect(c.level).toBe(A.MAX_LEVEL); expect(r.afterglow).toBeGreaterThan(1); expect(c.attributePoints).toBe(87); expect(c.talentPoints).toBe(29); expect(p.resources.shards).toBeGreaterThan(0);
  });
  it('verlangt je Level mehr Erfahrung', () => { for (let l = 1; l < 30; l++) expect(A.xpForLevel(l + 1)).toBeGreaterThan(A.xpForLevel(l)); });
  it('verteilt Attribute mit messbarer Wirkung und setzt sie zurück', () => {
    const { p, c, act } = hero({ level: 10, rich: true }); const s0 = buildSetup(p, c).stats;
    expect(act(A.spendAttribute('strength', 10)).ok).toBe(true); const s1 = buildSetup(p, c).stats; expect(s1.power).toBeGreaterThan(s0.power); expect(s1.armor).toBeCloseTo(s0.armor + 15);
    act(A.spendAttribute('dexterity', 5)); act(A.spendAttribute('intelligence', 5)); act(A.spendAttribute('vitality', 7)); const s2 = buildSetup(p, c).stats;
    expect(s2.critChance).toBeCloseTo(s1.critChance + 0.0025); expect(s2.attackSpeed).toBeGreaterThan(s1.attackSpeed); expect(s2.maxEnergy).toBe(s1.maxEnergy + 5); expect(s2.maxHp).toBe(s1.maxHp + 49);
    expect(act(A.spendAttribute('vitality', 1)).ok).toBe(false); for (const n of [0, -3, 1.5, NaN]) expect(act(A.spendAttribute('vitality', n)).ok).toBe(false);
    expect(act(A.resetAttributes()).ok).toBe(true); expect(c.attributePoints).toBe(27); expect(buildSetup(p, c).stats).toEqual(s0); expect(act(A.resetAttributes()).ok).toBe(false);
  });
  it('erlernt Talente nur mit Voraussetzung, Reihenpunkten und freien Punkten', () => {
    const { p, c, act } = hero({ level: 6, rich: true }); expect(act(A.learnTalent('t_b')).message).toContain('t_a'); act(A.learnTalent('t_a')); expect(act(A.learnTalent('t_b')).message).toContain('1/2');
    act(A.learnTalent('t_a')); expect(act(A.learnTalent('t_b')).ok).toBe(true); expect(A.talentStatus(c, 't_a').state).toBe('learned'); expect(act(A.learnTalent('t_c')).ok).toBe(false); act(A.learnTalent('t_a')); expect(act(A.learnTalent('t_a')).message).toBe('Höchster Rang erreicht');
    expect(act(A.learnTalent('t_c')).ok).toBe(true); expect(c.talentPoints).toBe(0); expect(buildSetup(p, c).effects).toContainEqual({ id: 'fx_t_a', value: 15 });
    const gold = p.resources.gold; act(A.resetTalents()); expect(c.talents).toEqual({}); expect(c.talentPoints).toBe(5); expect(p.resources.gold).toBeLessThan(gold); c.talentPoints = 0; expect(act(A.learnTalent('t_a')).message).toBe('Keine Talentpunkte');
    const other = hero({ cls: 'shade', level: 5 }); expect(other.act(A.learnTalent('t_a')).ok).toBe(false);
  });
  it('schaltet Fähigkeiten im Archiv frei und belegt Plätze ohne Dopplung', () => {
    const { p, c, act } = hero({ level: 1 }); const [a, b, x, d] = c.loadout.abilities; act(A.setAbility(0, b)); expect(c.loadout.abilities).toEqual([b, a, x, d]);
    expect(act(A.setAbility(0, 'frost_nova')).ok).toBe(false); expect(act(A.setAbility(0, c.loadout.ultimate)).ok).toBe(false); expect(act(A.setUltimate(a)).ok).toBe(false); expect(act(A.setUltimate(c.loadout.ultimate)).ok).toBe(true);
    expect(act(A.unlockAbility('sp_firebomb')).message).toContain('Level'); c.level = 2; expect(act(A.unlockAbility('sp_firebomb')).message).toContain('Es fehlt'); expect(act(A.setSpecial('sp_firebomb')).ok).toBe(false);
    p.resources.gold = p.resources.essence = 500; expect(act(A.unlockAbility('sp_firebomb')).ok).toBe(true); expect(c.loadout.special).toBe('sp_firebomb'); expect(act(A.unlockAbility('sp_firebomb')).ok).toBe(false); expect(A.abilityCost(p, c, 'sp_firebomb')).toBeNull(); expect(act(A.setSpecial(null)).ok).toBe(true); expect(c.loadout.special).toBeNull();
  });
});

describe('Heimatbasis', () => {
  it('baut jedes Gebäude bis Stufe 3 aus und zieht genau die Vorschaukosten ab', () => {
    const { p, act } = hero({ rich: true }); p.story.goals = []; for (const b of BUILDING_IDS) for (let l = 1; l <= 3; l++) { const cost = A.buildingCost(p, b)!; expect(A.buildingInfo(p, b).next).toBeTruthy(); expect(Object.keys(cost).length).toBeGreaterThan(1); expect(act(A.upgradeBuilding(b)).ok).toBe(true); expect(p.hub.buildings[b]).toBe(l); }
    for (const b of BUILDING_IDS) { expect(A.buildingCost(p, b)).toBeNull(); expect(act(A.upgradeBuilding(b)).ok).toBe(false); }
  });
  it('lehnt ohne Rohstoffe alles ab, ohne etwas zu verändern', () => {
    const { p, c, act } = hero({ level: 20, hub: 1 }); const it0 = item({ rarity: 'epic' }); c.inventory.push(it0); const snap = JSON.stringify([p, c]);
    for (const a of [A.upgradeBuilding('smithy'), A.upgradeItem(it0.uid), A.rerollAffix(it0.uid, 0), A.craftItem({ slot: 'helm', rarity: 'rare' }), A.buyMarketItem(0), A.refreshMarket(), A.buySanctuary('sa_blood'), A.unlockAbility('sp_ward'), A.exchange('gold', 'essence', 100)]) expect(act(a).ok).toBe(false);
    expect(JSON.stringify([p, c])).toBe(snap);
  });
  it('wertet bis zur Grenze der Schmiede auf und stärkt den Gegenstand', () => {
    const { p, c, act } = hero({ rich: true, level: 10 }); const it0 = item({ slot: 'weapon', rarity: 'rare' }); c.inventory.push(it0); act(A.equip(it0.uid)); p.story.goals = GOALS.map((g) => g.id); const p0 = buildSetup(p, c).stats.power;
    let last = 0; for (let b = 0; b <= 3; b++) { p.hub.buildings.smithy = b; for (let cost; (cost = A.itemUpgradeCost(p, it0));) { expect(cost.gold!).toBeGreaterThan(last); last = cost.gold!; const g = p.resources.gold; expect(act(A.upgradeItem(it0.uid)).ok).toBe(true); expect(g - p.resources.gold).toBe(cost.gold); } expect(it0.upgrade).toBe([3, 5, 8, 10][b]); }
    expect(act(A.upgradeItem(it0.uid)).message).toBe('Höchste Schmiedestufe erreicht'); expect(buildSetup(p, c).stats.power).toBeGreaterThan(p0 * 1.05);
  });
  it('würfelt Affixe neu, ohne Dopplung und mit steigenden Kosten', () => {
    const { p, c, act } = hero({ rich: true }); const it0 = item({ slot: 'ring', rarity: 'epic' }); c.inventory.push(it0); expect(A.rerollCost(p, it0)).toBeNull(); expect(act(A.rerollAffix(it0.uid, 0)).ok).toBe(false); p.hub.buildings.smithy = 1; let cost = 0;
    for (let i = 0; i < 12; i++) { const keep = it0.affixes.filter((_, k) => k !== 1).map((a) => a.stat), old = it0.affixes[1]!.stat; expect(A.rerollCost(p, it0)!.gold!).toBeGreaterThan(cost); cost = A.rerollCost(p, it0)!.gold!; expect(act(A.rerollAffix(it0.uid, 1)).ok).toBe(true); expect(it0.affixes[1]!.stat).not.toBe(old); expect(keep).not.toContain(it0.affixes[1]!.stat); }
    expect(act(A.rerollAffix(it0.uid, 99)).ok).toBe(false);
  });
  it('stellt nach Gebäudestufe Gewünschtes her', () => {
    const { p, c, act } = hero({ rich: true, level: 12 }); expect(A.craftCost(p, 'rare')).toBeNull(); expect(act(A.craftItem({ slot: 'helm', rarity: 'rare' })).ok).toBe(false); p.hub.buildings.smithy = 3; expect(A.craftCost(p, 'mythic')).toBeNull();
    for (const s of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'] as const) for (const rarity of RARITIES.slice(0, 5)) { expect(act(A.craftItem({ slot: s, rarity })).ok).toBe(true); const got = c.inventory.pop()!; expect(got).toMatchObject({ slot: s, rarity, itemLevel: 15 }); if (rarity === 'legendary') expect(!!got.legendary || !!got.setId).toBe(true); }
    act(A.craftItem({ slot: 'weapon', weapon: 'hammer', rarity: 'epic' })); expect(c.inventory.pop()!.weapon).toBe('hammer'); expect(act(A.craftItem({ slot: 'weapon', weapon: 'staff', rarity: 'epic' })).ok).toBe(false);
  });
  it('handelt: Vorschau entspricht dem Kauf, Verkauftes bleibt weg, Erneuern bringt Neues', () => {
    const { p, c, act } = hero({ rich: true, level: 8 }); const seen = A.marketOffers(p, c); expect(seen).toHaveLength(4); expect(A.marketOffers(p, c)).toEqual(seen); const g = p.resources.gold;
    expect(act(A.buyMarketItem(2)).ok).toBe(true); expect(g - p.resources.gold).toBe(seen[2]!.price); expect(c.inventory[0]!.uid).toBe(seen[2]!.item.uid); expect(act(A.buyMarketItem(2)).ok).toBe(false); expect(act(A.buyMarketItem(44)).ok).toBe(false); expect(A.marketOffers(p, c)[2]!.sold).toBe(true);
    act(A.refreshMarket()); expect(A.marketOffers(p, c).some((o) => seen.some((s) => s.item.uid === o.item.uid))).toBe(false); p.hub.buildings.market = 3; act(A.refreshMarket()); expect(A.marketOffers(p, c)).toHaveLength(10);
  });
  it('stellt nach dem Ausbau sofort bessere Ware aus', () => { const { p, c, act } = hero({ rich: true, level: 20 }); act(A.refreshMarket()); expect(A.marketOffers(p, c)).toHaveLength(4); act(A.upgradeBuilding('market')); expect(A.marketOffers(p, c)).toHaveLength(6); });
  it('zeigt jedem Charakter passende Ware und verkauft nichts Unbrauchbares', () => {
    const { p, act } = hero({ rich: true, level: 30, hub: 3 }); act(A.refreshMarket()); const old = structuredClone(p.hub.market.items), two = newCharacter('Zwei', 'arcanist'); p.characters.push(two); const seen = A.marketOffers(p, two); expect(seen.every((o) => A.canEquip(two, o.item) && o.item.itemLevel <= 5)).toBe(true); expect(A.marketOffers(p, two)).toEqual(seen); expect(p.hub.market.items).toEqual(old);
    expect(A.buyMarketItem(1)(p, two).ok).toBe(true); expect(two.inventory[0]!.name).toBe(seen[1]!.item.name); expect(A.marketOffers(p, two)[1]!.sold).toBe(true); expect(p.hub.market.items).toEqual(old); expect(act(A.buyMarketItem(0)).ok).toBe(true); expect(A.buyMarketItem(1)(p, two).message).toBe('Bereits verkauft'); A.marketOffers(p, two)[2]!.item = item({ slot: 'weapon', classId: 'shade' }); expect(A.buyMarketItem(2)(p, two).message).toContain('Klasse');
  });
  it('verlangt nie Rohstoffe aus einer versiegelten Region', () => { const { p } = hero({ level: 25, hub: 3 }), it0 = item({ rarity: 'rare', itemLevel: 25 }); it0.upgrade = 5; expect(A.itemUpgradeCost(p, it0)!.moonwood).toBeGreaterThan(0); expect(A.craftCost(p, 'epic')).toHaveProperty('moonwood'); p.story.unlockedRegions.push('valtheris'); expect(A.craftCost(p, 'epic')).toHaveProperty('valtherite'); });
  it('erstattet beim Zerlegen einen Teil der Aufwertung', () => { const a = item({ rarity: 'epic', itemLevel: 20 }), b = { ...a, upgrade: 8 }; expect(A.salvageValue(b).gold).toBeGreaterThan(300); expect(A.salvageValue(b).essence!).toBeGreaterThan(A.salvageValue(a).essence!); expect(A.salvageValue(a).gold).toBeUndefined(); });
  it('kennt die Mehrzahl zählbarer Rohstoffe', () => { expect(A.costText({ tidepearl: 10, voidcore: 1, shards: 3 })).toBe('3 Eclipse-Splitter, 10 Gezeitenperlen, 1 Leerenkern'); });
  it('erweitert das Heiligtum stufenweise; Gelübde schließen sich aus', () => {
    const { p, c, act } = hero({ rich: true }); const hp = buildSetup(p, c).stats.maxHp; expect(act(A.buySanctuary('sa_blood')).ok).toBe(true); expect(buildSetup(p, c).stats.maxHp).toBeGreaterThan(hp); expect(act(A.buySanctuary('sa_blood')).message).toContain('Stufe 1'); expect(act(A.buySanctuary('vow_blood')).ok).toBe(false);
    p.hub.buildings.sanctuary = 3; for (const d of SANCTUARY) while (A.sanctuaryCost(p, d.id) && act(A.buySanctuary(d.id)).ok);
    for (const d of SANCTUARY) if (!d.group) expect(p.hub.sanctuary[d.id]).toBe(d.maxRank); expect(SANCTUARY.filter((d) => d.group && p.hub.sanctuary[d.id])).toHaveLength(1); expect(buildSetup(p, c).potions).toBe(5); expect(act(A.buySanctuary('sa_blood')).ok).toBe(false);
  });
  it('tauscht mit Verlust und nur gegen bekannte Rohstoffe', () => {
    const { p, act } = hero(); p.resources.gold = 1000; const y = A.exchangeYield(p, 'gold', 'essence', 1000); expect(y).toBeGreaterThan(0); expect(act(A.exchange('gold', 'essence', 1000)).ok).toBe(true); expect(p.resources).toMatchObject({ gold: 0, essence: y }); expect(A.exchangeYield(p, 'essence', 'gold', y)).toBeLessThan(500);
    p.resources.gold = 1000; expect(act(A.exchange('gold', 'voidcore', 500)).ok).toBe(false); expect(act(A.exchange('gold', 'gold', 5)).ok).toBe(false); expect(act(A.exchange('gold', 'essence', 1.5)).ok).toBe(false); expect(act(A.exchange('gold', 'shards', 5)).ok).toBe(false); expect(p.resources.gold).toBe(1000);
  });
  it('kennt keinen Geldkreislauf über Kauf, Herstellung, Zerlegen und Tausch', () => {
    const { p } = hero({ hub: 3, level: 30 }); p.story.unlockedRegions = [...EXPEDITION_REGIONS]; const toGold = (c: A.Cost) => RESOURCE_IDS.reduce((s, r) => s + (r === 'gold' ? c[r] ?? 0 : A.exchangeYield(p, r, 'gold', c[r] ?? 0)), 0);
    for (const rarity of RARITIES) for (let i = 0; i < 20; i++) { const x = item({ rarity, itemLevel: 1 + ((i * 7) % 40) }), best = Math.max(A.sellValue(x), toGold(A.salvageValue(x))); expect(best).toBeLessThan(buyPrice(x) * 0.8); }
    for (const level of [1, 10, 20, 30]) { p.characters[0]!.level = level; for (const rarity of RARITIES.slice(0, 5)) { const cost = A.craftCost(p, rarity)!, x = item({ rarity, itemLevel: level + 3 }), sv = A.salvageValue(x); expect(toGold(sv)).toBeLessThan(toGold(cost)); expect(A.sellValue(x)).toBeLessThan(toGold(cost)); for (const r in sv) expect(sv[r as ResourceId]!).toBeLessThanOrEqual((cost[r as ResourceId] ?? 0)); } }
  });
});

describe('Anzeige', () => {
  it('beschreibt und vergleicht jeden Platz in fertigem Deutsch', () => {
    const { p, c } = hero({ level: 20 }); for (const slot of ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring'] as const) for (const rarity of RARITIES) {
      const x = item({ slot, rarity, itemLevel: 25 }), d = A.describeItem(x, c), m = A.compareItem(p, c, x)!; expect(d.base.length).toBeGreaterThan(0); expect(d.affixes.every((a) => a.quality! >= 0 && a.quality! <= 1 && /[+−]/.test(a.text))).toBe(true); expect(JSON.stringify(d)).not.toMatch(/undefined|NaN|\{v\}/); expect(m.rows.length).toBeGreaterThan(0); expect(Number.isFinite(m.damage + m.toughness)).toBe(true);
    }
    expect(A.compareItem(p, c, item({ slot: 'weapon', classId: 'shade' }))).toBeNull();
  });
  it('gibt Wertebereiche einschließlich Schmiedestufe an', () => { for (let i = 0; i < 40; i++) { const x = item({ rarity: 'epic', slot: 'chest', itemLevel: 30 }); x.upgrade = 10; for (const a of A.describeItem(x).affixes) { const [lo, hi] = a.range!.split(' – ').map((t) => parseFloat(t.replace('.', '').replace(',', '.'))), v = parseFloat(a.text.slice(1).replace('.', '').replace(',', '.')); expect(v).toBeGreaterThanOrEqual(lo! - 0.11); expect(v).toBeLessThanOrEqual(hi! + 0.11); } } });
  it('bewertet Elemente danach, was der Charakter wirklich benutzt', () => { const { p, c } = hero({ level: 20 }); const ring = (stat: 'elem_physical' | 'elem_fire' | 'elem_arcane') => ({ ...item({ slot: 'ring', rarity: 'common' }), base: [], affixes: [{ stat, value: 0.3 }] }); expect(A.compareItem(p, c, ring('elem_physical'))!.damage).toBeGreaterThan(20); expect(A.compareItem(p, c, ring('elem_fire'))!.damage).toBeLessThan(3); });
  it('nennt Spezialgegenstände wie im Kampf', () => { for (const s of A.SPECIALS) expect(Abilities.get(s.id).name).toBe(s.name); });
  it('liefert einen vollständigen Wertebogen', () => { const { p, c } = hero(); c.equipment.ring1 = item({ slot: 'ring', rarity: 'epic' }); const g = A.statSheet(p, c); expect(g.map((x) => x.title)).toEqual(expect.arrayContaining(['Attribute', 'Angriff', 'Verteidigung', 'Energie und Tempo'])); expect(JSON.stringify(g)).not.toMatch(/undefined|NaN/); expect(EQUIP_SLOTS).toHaveLength(10); });
});
