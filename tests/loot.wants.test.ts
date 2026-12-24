/** Beute im Kapiteltempo: Sie kennt den schwächsten Platz und begonnene Sets. Ohne den Schalter bleibt alles beim Alten. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import './meta.helpers';
import { runState, loot } from './meta.helpers';
import { spec } from './helpers';
import type { CharacterSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { CHAPTERS } from '../src/data/chapters';
import { generateItem, rank } from '../src/data/items';
import { usePace, withPace } from '../src/data/pace';
import { SETS } from '../src/data/legendaries';
import * as A from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup, wantsOf } from '../src/meta/setup';
import { sanitizeSetup } from '../src/net/validate';
import { World } from '../src/sim/World';
import { takeSetup } from '../src/sim/intake';
import { rollChest } from '../src/sim/loot';

const hero = () => { const p = newProfile(), c = newCharacter('Test', 'guardian'); c.level = 12; p.characters.push(c); p.activeCharacter = c.id; return { p, c }; };
const SLOTS = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring1', 'ring2'] as const;
const dress = (c: CharacterSave, level: number) => SLOTS.forEach((s, i) => { c.equipment[s] = generateItem(new Rng(i + 1), { itemLevel: level, classId: c.classId, rarity: 'epic', slot: s.startsWith('ring') ? 'ring' : (s as 'helm') }); });
const quest = { id: 'valtheris.x', kind: 'seals' as const, step: 'free' as const, stage: 0, level: 12, site: 'v_garten' };
/** erster Fund der Truhe am Ziel, vielmals geöffnet */
const goals = (setup: ReturnType<typeof buildSetup>, on: boolean, level = 12) => { const w = new World({ ...spec('valtheris', 3), ...(on ? { quest: { ...quest, level } } : {}) }), a = w.addPlayer(setup); return Array.from({ length: 40 }, () => { w.state.pickups = []; rollChest(w, a.id, 3, a.x, a.z); return w.state.pickups.find((k) => k.item)!.item!; }); };

describe('Beute nach Bedarf', () => {
  beforeEach(() => usePace(true)); afterEach(() => usePace());
  it('nennt den schwächsten Platz und die fehlenden Teile begonnener Sets', () => {
    const { p, c } = hero(); expect(wantsOf(c).slot).toBe('offhand'); dress(c, 12); c.equipment.legs!.itemLevel = 4; expect(wantsOf(c)).toMatchObject({ slot: 'legs', pieces: [] }); expect(wantsOf(c).plain).toHaveLength(9);
    c.inventory.push(generateItem(new Rng(1), { itemLevel: 12, classId: 'guardian', set: 'last_oath', slot: 'helm' })); expect(wantsOf(c).pieces.sort()).toEqual(['last_oath:boots', 'last_oath:chest', 'last_oath:gloves']); expect(buildSetup(p, c).wants).toEqual(wantsOf(c));
  });
  it('reicht den Bedarf durch beide Prüfungen und verwirft Unsinn', () => {
    const { p, c } = hero(), s = buildSetup(p, c); expect(takeSetup(s)).toBe(s); expect(sanitizeSetup(structuredClone(s)).wants).toEqual(s.wants);
    const bad = { ...s, wants: { slot: 'nase', pieces: [1, 'x', 'last_oath:helm'] } } as never; expect(takeSetup(bad).wants!.slot).toBeNull(); expect(sanitizeSetup(bad).wants).toMatchObject({ slot: null, pieces: ['last_oath:helm'] });
  });
  it('gibt am Ziel eines Auftrags etwas für den schwächsten Platz, ab Kapitel 2 mindestens Episches', () => {
    const { p, c } = hero(); dress(c, 12); c.equipment.boots!.itemLevel = 5; const setup = buildSetup(p, c), found = goals(setup, true); expect(found.every((i) => i.slot === 'boots' && rank(i.rarity) >= rank('epic'))).toBe(true);
    expect(goals(setup, true, 4).some((i) => i.rarity === 'rare')).toBe(true); expect(new Set(goals(setup, false).map((i) => i.slot)).size).toBeGreaterThan(4); // ohne Auftrag wie immer
  });
  it('bringt begonnene Sets voran, ohne sie zu erzwingen', () => {
    const share = (begun?: string[]) => { const rng = new Rng(5); let n = 0; for (let i = 0; i < 400; i++) if (generateItem(rng, { itemLevel: 15, classId: 'shade', rarity: 'legendary', slot: 'helm', begun }).setId === 'last_oath') n++; return n / 400; };
    expect(share(['last_oath:helm'])).toBeGreaterThan(share() * 2.5); expect(share(['last_oath:helm'])).toBeLessThan(0.65); expect(share(['last_oath:chest'])).toBe(share());
  });
  it('schenkt zum Abschluss jedes Kapitels ein Einzelstück oder Set-Teil', () => {
    for (const region of ['woods', 'valtheris'] as const) { const { p, c } = hero(); p.story.chapters = { [region]: { stage: CHAPTERS[region]!.stages.length, free: 0, have: 0, fails: 0, n: 9, log: [] } }; const run = runState({ region }); run.bossDown = true; run.quest = { ...quest, id: `${region}.boss`, kind: 'boss', step: 'boss', done: 1, need: 1, complete: true, marks: [], what: '' }; const s = A.applyRunResult(p, c, run, loot({ xp: 10 }), true), gift = s.itemsKept[0]!; expect(gift.rarity).toBe('legendary'); expect(!!gift.legendary || SETS.some((x) => x.id === gift.setId)).toBe(true); }
  });
  it('gibt gezielten Funden nur passende Eigenschaften und öfter eigene Prägungen', () => {
    const roll = (fit?: string[]) => Array.from({ length: 200 }, (_, i) => generateItem(new Rng(i), { itemLevel: 20, classId: 'shade', rarity: 'epic', slot: 'gloves', fit })), alien = (l: ReturnType<typeof roll>) => l.flatMap((i) => i.affixes).filter((a) => ['strength', 'intelligence'].includes(a.stat)).length, own = (l: ReturnType<typeof roll>) => l.filter((i) => i.traits?.some((x) => x.id === 'tr_mercy')).length;
    expect(alien(roll())).toBeGreaterThan(10); expect(alien(roll([]))).toBe(0); expect(own(roll(['tr_mercy']))).toBeGreaterThan(own(roll([])) * 1.5);
  });
  it('lenkt Einzelstücke an Plätze ohne besondere Wirkung', () => { let n = 0; for (let i = 0; i < 200; i++) if (generateItem(new Rng(i), { itemLevel: 20, classId: 'shade', rarity: 'legendary', plain: ['boots'] }).slot === 'boots') n++; expect(n).toBeGreaterThan(150); expect(n).toBeLessThan(195); });
  it('legt ans Ende jeder Etappe der Zitadelle ein Einzelstück oder Set-Teil', () => {
    const { p, c } = hero(); c.level = 22; dress(c, 20); const at = (step: 'story' | 'free') => { const w = new World({ ...spec('citadel', 3), quest: { ...quest, step, level: 22, site: 'z_turm' } }), a = w.addPlayer(buildSetup(p, c)); return Array.from({ length: 12 }, () => { w.state.pickups = []; rollChest(w, a.id, 3, a.x, a.z); return rank(w.state.pickups.find((k) => k.item)!.item!.rarity); }); };
    expect(Math.min(...at('story'))).toBeGreaterThanOrEqual(rank('legendary')); expect(Math.min(...at('free'))).toBe(rank('epic'));
  });
  it('fertigt Teile begonnener Sets auf Bestellung, bezahlt mit Rohstoffen aller bereisten Gebiete', () => {
    const { p, c } = hero(), o = { set: 'ash_chain', slot: 'legs' as const }; c.inventory.push(generateItem(new Rng(1), { itemLevel: 12, classId: 'guardian', set: 'ash_chain', slot: 'gloves' })); p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum'];
    expect(A.commissions(p, c).map((x) => x.slot).sort()).toEqual(['amulet', 'boots', 'legs']); expect(A.commissionCost(p)).toBeNull(); p.hub.buildings.smithy = 2; const cost = A.commissionCost(p)!; expect(cost).toMatchObject({ moonwood: 90, valtherite: 180, tidepearl: 270 }); expect(cost.emberglass).toBeUndefined();
    expect(A.commissionPiece(o)(p, c).ok).toBe(false); Object.assign(p.resources, { gold: 9000, shards: 50, moonwood: 100, valtherite: 200, tidepearl: 300 }); expect(A.commissionPiece({ set: 'last_oath', slot: 'helm' })(p, c).ok).toBe(false); expect(A.commissionPiece(o)(p, c).ok).toBe(true);
    const it = c.inventory.at(-1)!; expect([it.setId, it.slot, it.rarity, it.itemLevel]).toEqual(['ash_chain', 'legs', 'legendary', A.craftLevel(p, c)]); expect(p.resources.valtherite).toBe(20); expect(A.commissions(p, c).some((x) => x.slot === 'legs')).toBe(false);
    c.level += 4; expect(A.commissions(p, c).find((x) => x.slot === 'legs')!.own).toBe(it.itemLevel); // veraltet: wieder zu haben
    withPace(false, () => { expect(A.commissions(p, c)).toEqual([]); expect(A.commissionPiece(o)(p, c).ok).toBe(false); });
  });
  it('ändert ohne den Schalter nichts', () => {
    withPace(false, () => { const { p, c } = hero(); expect(buildSetup(p, c)).not.toHaveProperty('wants'); const run = runState(); run.bossDown = true; expect(A.applyRunResult(p, c, run, loot({ xp: 10 }), true).itemsKept[0]!.rarity).toBe('epic'); });
  });
});
