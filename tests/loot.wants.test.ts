/** Beute im Kapiteltempo: Sie kennt den schwächsten Platz und begonnene Sets. Ohne den Schalter bleibt alles beim Alten. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import './meta.helpers';
import { runState, loot } from './meta.helpers';
import { spec } from './helpers';
import type { CharacterSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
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
    const { p, c } = hero(); expect(wantsOf(c).slot).toBe('offhand'); dress(c, 12); c.equipment.legs!.itemLevel = 4; expect(wantsOf(c)).toEqual({ slot: 'legs', pieces: [] });
    c.inventory.push(generateItem(new Rng(1), { itemLevel: 12, classId: 'guardian', set: 'last_oath', slot: 'helm' })); expect(wantsOf(c).pieces.sort()).toEqual(['last_oath:boots', 'last_oath:chest', 'last_oath:gloves']); expect(buildSetup(p, c).wants).toEqual(wantsOf(c));
  });
  it('reicht den Bedarf durch beide Prüfungen und verwirft Unsinn', () => {
    const { p, c } = hero(), s = buildSetup(p, c); expect(takeSetup(s)).toBe(s); expect(sanitizeSetup(structuredClone(s)).wants).toEqual(s.wants);
    const bad = { ...s, wants: { slot: 'nase', pieces: [1, 'x', 'last_oath:helm'] } } as never; expect(takeSetup(bad).wants!.slot).toBeNull(); expect(sanitizeSetup(bad).wants).toEqual({ slot: null, pieces: ['last_oath:helm'] });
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
    for (const region of ['woods', 'valtheris'] as const) { const { p, c } = hero(); const run = runState({ region }); run.bossDown = true; run.quest = { ...quest, id: `${region}.boss`, kind: 'boss', step: 'boss', done: 1, need: 1, complete: true, marks: [], what: '' }; const s = A.applyRunResult(p, c, run, loot({ xp: 10 }), true), gift = s.itemsKept[0]!; expect(gift.rarity).toBe('legendary'); expect(!!gift.legendary || SETS.some((x) => x.id === gift.setId)).toBe(true); }
  });
  it('ändert ohne den Schalter nichts', () => {
    withPace(false, () => { const { p, c } = hero(); expect(buildSetup(p, c)).not.toHaveProperty('wants'); const run = runState(); run.bossDown = true; expect(A.applyRunResult(p, c, run, loot({ xp: 10 }), true).itemsKept[0]!.rarity).toBe('epic'); });
  });
});
