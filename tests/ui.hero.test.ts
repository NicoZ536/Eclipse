import { beforeEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { CharacterSave, ItemInstance } from '../src/contracts/meta';
import type { AbilityDef, TalentDef } from '../src/contracts/defs';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { RARITIES } from '../src/contracts/ids';
import { compareItem, itemScore, salvageValue, sellValue } from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { Abilities, Classes, Specs, Talents } from '../src/sim/registry';
import { activeFilters, arrange, defaultFilter, isValuable, pickUpTo, yieldOf } from '../src/ui/panels/hero/bag';
import { RARITY_MARK } from '../src/ui/panels/hero/raritymark';
import { keyLabel, nbsp } from '../src/ui/core/format';
import { isBetter, isGain } from '../src/ui/panels/hero/better';
import { castCost, comboOf, detour, effectSums, hitPercent, placeOf, sortGoals, specTrees, spentIn, tagWords, treeLinks } from '../src/ui/panels/hero/tree';

const rng = new Rng(4), make = (o: Partial<Parameters<typeof generateItem>[1]>, patch: Partial<ItemInstance> = {}): ItemInstance => Object.assign(generateItem(rng, { itemLevel: 8, classId: 'guardian', ...o }), { isNew: false }, patch);

describe('Gepäck ordnen', () => {
  let c: CharacterSave;
  beforeEach(() => {
    c = newCharacter('Torvald', 'guardian');
    c.inventory = [make({ slot: 'helm', rarity: 'common' }), make({ slot: 'ring', rarity: 'epic' }), make({ slot: 'weapon', rarity: 'rare' }, { isNew: true }), make({ slot: 'helm', set: 'last_oath' }), make({ slot: 'weapon', rarity: 'rare', classId: 'arcanist' }), make({ slot: 'boots', rarity: 'uncommon' }, { locked: true })];
  });
  it('filtert nach Gruppe, Platz, Seltenheit, Klasse, Neu und Set', () => {
    const f = defaultFilter(), uids = (o: object, fresh?: Set<string>) => arrange(c, { ...f, ...o }, fresh).map((i) => c.inventory.indexOf(i)).sort();
    expect(uids({})).toHaveLength(6); expect(uids({ group: 'arms' })).toEqual([2, 4]); expect(uids({ group: 'jewels' })).toEqual([1]); expect(uids({ slot: 'ring2', group: 'arms' })).toEqual([1]);
    expect(uids({ rarities: ['rare', 'epic'] })).toEqual([1, 2, 4]); expect(uids({ usable: true })).not.toContain(4); expect(uids({ set: true })).toEqual([3]);
    expect(uids({ fresh: true })).toEqual([2]); expect(uids({ fresh: true }, new Set([c.inventory[0]!.uid]))).toEqual([0, 2]);
    expect(activeFilters({ ...f, usable: true, rarities: ['rare'] })).toBe(2);
  });
  it('sortiert nach Wertung mit Untragbarem am Ende, nach Seltenheit und Eingang', () => {
    const score = arrange(c, defaultFilter()); expect(score.at(-1)!.classId).toBe('arcanist'); for (let i = 1; i < score.length - 1; i++) expect(itemScore(c, score[i - 1]!)).toBeGreaterThanOrEqual(itemScore(c, score[i]!));
    expect(arrange(c, { ...defaultFilter(), sort: 'rarity' })[0]!.rarity).toBe('legendary'); expect(arrange(c, { ...defaultFilter(), sort: 'newest' }).map((i) => c.inventory.indexOf(i))).toEqual([5, 4, 3, 2, 1, 0]);
  });
  it('Schnellauswahl verschont Gesperrtes und Selteneres', () => {
    const p = pickUpTo(c.inventory, 'rare'); expect(p).toHaveLength(3); expect(p).not.toContain(c.inventory[5]!.uid); expect(p).not.toContain(c.inventory[1]!.uid);
  });
  it('erkennt Wertvolles und summiert den Ertrag', () => {
    expect(c.inventory.map(isValuable)).toEqual([false, true, false, true, false, false]); expect(isValuable({ ...c.inventory[0]!, upgrade: 4 })).toBe(true);
    const y = yieldOf(c.inventory.slice(0, 2)); expect(y.gold).toBe(sellValue(c.inventory[0]!) + sellValue(c.inventory[1]!)); expect(y.salvage.essence).toBe(salvageValue(c.inventory[0]!).essence! + salvageValue(c.inventory[1]!).essence!); expect(yieldOf([])).toEqual({ salvage: {}, gold: 0 });
  });
});

describe('Talentbaum', () => {
  const t = (id: string, spec: string, row: number, col: number, requires: string[] = [], maxRank = 2): TalentDef => ({ id, classId: 'shade', spec, name: id, icon: id, maxRank, row, col, requires, kind: 'passive', desc: () => '', effects: () => [] });
  it('ordnet Bäume, Tore und Verbindungen', () => {
    const before = specTrees('shade').length; Specs.add('ui_spec', { id: 'ui_spec', classId: 'shade', name: 'Probe', desc: '', icon: 'star' });
    for (const x of [t('ui_c', 'ui_spec', 2, 1, ['ui_a']), t('ui_a', 'ui_spec', 0, 0), t('ui_b', 'ui_spec', 1, 2, ['ui_a']), t('ui_x', 'ui_ohne', 0, 1)]) Talents.add(x.id, x);
    const trees = specTrees('shade'), tree = trees.find((s) => s.spec.id === 'ui_spec')!; expect(trees).toHaveLength(before + 2); expect(tree.rows).toBe(3); expect(tree.gates).toEqual([0, 2, 4]); expect(tree.talents.map((x) => x.id)).toEqual(['ui_a', 'ui_b', 'ui_c']);
    const c = newCharacter('Nyx', 'shade'); expect(treeLinks(c, tree).every((l) => l.state === 'dark')).toBe(true); c.talents = { ui_a: 2, ui_b: 1 };
    expect(Object.fromEntries(treeLinks(c, tree).map((l) => [l.to.id, l.state]))).toEqual({ ui_b: 'lit', ui_c: 'open' }); expect(spentIn(c, tree)).toBe(3); expect(spentIn(c, tree, 1)).toBe(2);
  });
  it('führt Verbindungen um Talente herum, die im Weg liegen', () => {
    const a = t('a', 's', 0, 0), b = t('b', 's', 3, 0), all = (...x: TalentDef[]) => [a, b, ...x]; expect(detour({ from: a, to: b }, all(t('n', 's', 1, 1)))).toBe(0);
    expect(detour({ from: a, to: b }, all(t('n', 's', 1, 0)))).toBeGreaterThan(0); expect(detour({ from: t('x', 's', 0, 2), to: t('y', 's', 2, 2) }, [t('n', 's', 1, 2)])).toBeLessThan(0); expect(detour({ from: t('x', 's', 0, 2), to: t('y', 's', 4, 1) }, [t('n', 's', 1, 2)])).toBeLessThan(0);
  });
  it('zeigt jede echte Klasse mit drei vollständigen Bäumen', () => {
    for (const c of ['guardian', 'arcanist', 'soulcaller'] as const) { const l = specTrees(c); expect(l).toHaveLength(3); for (const s of l) { expect(s.talents).toHaveLength(10); expect(new Set(s.talents.map((x) => `${x.row}/${x.col}`)).size).toBe(10); } }
  });
  it('legt Felder hochkant und quer', () => { expect(placeOf({ row: 0, col: 2 }, 5, false)).toEqual({ x: 2.5 / 3, y: 0.1 }); expect(placeOf({ row: 0, col: 2 }, 5, true)).toEqual({ x: 0.1, y: 2.5 / 3 }); });
});

describe('Fähigkeiten und Ziele', () => {
  it('folgt der leichten Kette bis sie sich schließt', () => {
    const d = { a: { id: 'a', next: 'b', hits: [{ damage: 1 }] }, b: { id: 'b', next: 'a', hits: [{ damage: 0.5 }, { damage: 0.7 }] } } as unknown as Record<string, AbilityDef>;
    expect(comboOf('a', (id) => d[id]).map((x) => x.id)).toEqual(['a', 'b']); expect(comboOf('fehlt', (id) => d[id])).toEqual([]); expect(hitPercent(d.b!)).toBe(120);
  });
  it('rechnet Abklingzeit und Energie mit Talenten', () => {
    const d = { id: 'frost_nova', cooldown: 10, energy: 30 }, sum = effectSums([{ id: 'cd_frost_nova', value: 8 }, { id: 'cd_frost_nova', value: 8 }, { id: 'en_frost_nova', value: 10 }]);
    expect(castCost(d, 0.1, sum).cooldown).toBeCloseTo(10 * 0.9 * 0.84); expect(castCost(d, 0.1, sum).energy).toBe(27); expect(castCost(d, 0.9, new Map())).toEqual({ cooldown: 5, energy: 30 });
  });
  it('kennt zu jedem Schlagwort der Heldenfähigkeiten ein Wort', () => { for (const c of Classes.all()) for (const id of [...c.abilities, ...c.ultimates].map((x) => x.id)) for (const tag of Abilities.get(id).tags) expect(tagWords([tag]), `${id}: ${tag}`).toHaveLength(1); });
  it('übersetzt Schlagworte ohne Doppel und verschweigt Kennungen', () => expect(tagWords(['aoe', 'frost', 'ice', 'interner_haken'])).toEqual(['Fläche', 'Frost']));
  it('stellt weit Fortgeschrittenes nach oben, Erreichtes ans Ende', () => { const g = (progress: number, done = false) => ({ progress, target: 10, done }); expect(sortGoals([g(10, true), g(1), g(8)]).map((x) => x.progress)).toEqual([8, 1, 10]); });
});

describe('Pfeil „besser“ und Gegenüberstellung', () => {
  it('wertet einen Gewinn nur, wenn er den Verlust klar aufwiegt', () => {
    for (const [damage, toughness, want] of [[2, 0, true], [0, 2, true], [20, -4, true], [-0.8, -1.7, false], [4, -3, false], [0.02, 0.03, false], [3, -0.02, true]] as const) expect(isGain({ damage, toughness }), `${damage}/${toughness}`).toBe(want);
  });
  it('stimmt für gewürfelte Gegenstände immer mit compareItem überein und folgt der Ausrüstung', () => {
    const p = newProfile(), c = newCharacter('Torvald', 'guardian'); c.level = 8; for (const slot of ['weapon', 'helm', 'chest', 'boots', 'ring'] as const) c.equipment[slot === 'ring' ? 'ring1' : slot] = make({ slot, rarity: 'rare' }); c.equipment.ring2 = make({ slot: 'ring', rarity: 'uncommon' });
    let up = 0; for (let i = 0; i < 120; i++) { const it = make({ slot: (['weapon', 'helm', 'chest', 'boots', 'ring'] as const)[i % 5]!, rarity: RARITIES[i % 5]! }), v = compareItem(p, c, it)!, b = isBetter(p, c, it); expect(b).toBe(isGain(v)); if (b) { up++; expect(v.damage + v.toughness).toBeGreaterThan(0); } } expect(up).toBeGreaterThan(5); expect(up).toBeLessThan(115);
    const best = make({ slot: 'legs', rarity: 'epic' }); expect(isBetter(p, c, best)).toBe(true); c.equipment.legs = best; expect(isBetter(p, c, best)).toBe(false); expect(isBetter(p, c, { ...best, uid: 'gleich' })).toBe(false);
    expect(isBetter(p, c, make({ slot: 'weapon', classId: 'arcanist', rarity: 'mythic' }))).toBe(false);
  });
});

describe('Zeichen und Beschriftungen', () => {
  it('jede Seltenheit außer Gewöhnlich trägt ein eigenes Rangzeichen', () => { const m = RARITIES.map((r) => RARITY_MARK[r]?.join() ?? ''); expect(m[0]).toBe(''); expect(new Set(m).size).toBe(RARITIES.length); });
  it('hält Zahl und Zugehöriges zusammen', () => {
    const n = '\u00a0'; expect(nbsp('richtet 130 % Eisschaden an, 4 Schläge in 3 s, dann 2 sähe man')).toBe(`richtet 130${n}% Eisschaden an, 4${n}Schläge in 3${n}s, dann 2 sähe man`);
    expect(nbsp('Würfe übrig: 3.')).toBe(`Würfe übrig:${n}3.`); expect(nbsp('ab Level 12 und Stufe 3')).toBe(`ab Level${n}12 und Stufe${n}3`); expect(nbsp('Zeit: 3 schnelle Hiebe')).toBe('Zeit: 3 schnelle Hiebe');
    expect(nbsp('Noch 12 Min. oder 2 Std. und 30 Sek., 4,5 m weit; Rest: 12.400?')).toBe(`Noch 12${n}Min. oder 2${n}Std. und 30${n}Sek., 4,5${n}m weit; Rest:${n}12.400?`); for (const t of ['alle 3 nahen Gegner', 'um 12. Danach', '']) expect(nbsp(t)).toBe(t); const once = nbsp('Level 5: 30 % in 2 s'); expect(nbsp(once)).toBe(once);
  });
  it('nennt Tasten deutsch', () => { expect(['Delete', 'PageUp', 'Home', 'End', 'Insert', 'NumpadAdd', 'NumpadEnter', 'Numpad7', 'ShiftLeft', 'KeyZ', 'F4', undefined].map(keyLabel)).toEqual(['Entf', 'Bild ↑', 'Pos1', 'Ende', 'Einfg', 'Num +', 'Num Enter', 'Num 7', 'Umsch', 'Y', 'F4', '–']); });
});
