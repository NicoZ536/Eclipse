/** Kapitel gehören zur Welt: Jeder Spielstand geht seinen eigenen Weg (src/meta/worlds.ts). */
import { expect, it } from 'vitest';
import { loot, runState } from './meta.helpers';
import { usePace } from '../src/data/pace';
import type { ChapterSave, CharacterSave, ProfileSave } from '../src/contracts/meta';
import { bookRun } from '../src/meta/booking';
import { chapterView, questFor } from '../src/meta/chapters';
import { worldFor } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { importText, seal } from '../src/meta/saving/envelope';
import { contentSum } from '../src/meta/saving/compare';
import { repairProfile } from '../src/meta/saving/repair';
import { buildSetup } from '../src/meta/setup';
import { activate, removeCharacter, startWorld } from '../src/meta/worlds';
import { heroOf } from '../server/rooms/hero';

usePace(true);
const load = (p: ProfileSave) => importText(seal(p, 1, 'x', 1)).profile, json = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const add = (p: ProfileSave, name: string) => { const c = newCharacter(name, 'guardian'); startWorld(p, c); activate(p, c.id); return c; };
const stand = (p: ProfileSave, c: CharacterSave) => { const v = chapterView(worldFor(p, c), 'woods')!; return [v.stage, v.free]; };
/** Alt auf Etappe 2, Neu ganz am Anfang und gerade gespielt */
function two() { const p = newProfile(), a = add(p, 'Alt'); p.story.chapters = { woods: { stage: 2, free: 1, have: 0, fails: 0, n: 5, log: [{ id: 'woods_fog', site: 'w_hang' }] } }; const b = add(p, 'Neu'); return { p, a, b }; }
const win = (p: ProfileSave, c: CharacterSave) => { const q = questFor(worldFor(p, c), 'woods', 'wanderer')!; return bookRun(p, c, { phase: 'victory', run: { ...runState({ cleared: 3 }), quest: { ...q, need: 3, done: 3, complete: true, marks: [], what: '' } }, loot: loot({ xp: 100 }), story: [] } as never); };

it('ein neues Spiel beginnt vorn, beim Wechsel kommt der eigene Stand mit', () => {
  const { p, a, b } = two(); expect([stand(p, a), stand(p, b)]).toEqual([[2, 1], [0, 0]]); expect(chapterView(p, 'woods')!.stage).toBe(0); activate(p, a.id); expect(chapterView(p, 'woods')!.stage).toBe(2); expect([stand(p, a), stand(p, b)]).toEqual([[2, 1], [0, 0]]);
});
it('eine Abrechnung zählt in der Welt ihres Charakters, auch wenn ein anderer aktiv ist', () => {
  const { p, a, b } = two(), before = json(p.story); expect(p.activeCharacter).toBe(b.id); expect(win(p, a).quest).toMatchObject({ complete: true }); expect(p.story).toEqual(before); expect(stand(p, a)[0]! * 10 + stand(p, a)[1]!).toBeGreaterThan(21); expect(stand(p, b)).toEqual([0, 0]); win(p, b); expect(stand(p, b)).toEqual([0, 1]);
});
it('Gespräche und Auftragswahl im Raum folgen der Welt des Charakters, nicht der offenen', () => {
  const { p, a, b } = two(), ids = (c: CharacterSave) => { const h = heroOf(p, c.id, 1); if (typeof h === 'string') throw new Error(h); return h.base.quests!.woods!.map((q) => q.stage); }; expect(new Set(ids(a))).toEqual(new Set([2])); expect(new Set(ids(b))).toEqual(new Set([0]));
  expect(buildSetup(p, a).story).toContain('done_woods_fog'); expect(buildSetup(p, b).story).not.toContain('done_woods_fog');
});
it('Laden und Reparieren prüft jede Welt für sich und ändert Heiles nicht', () => {
  const { p, a, b } = two(), back = load(p); expect(back.characters.map((c) => stand(back, c))).toEqual([[2, 1], [0, 0]]); expect(contentSum(back)).toBe(contentSum(p)); expect(json(load(back))).toEqual(json(back));
  const bad = json(p); (worldFor(bad, bad.characters[0]!).story.chapters as Record<string, unknown>).woods = { stage: 99, free: 'x', log: 7 }; const q = repairProfile(bad).profile; expect(q.characters.map((c) => stand(q, c)[0])).toEqual([4, 0]);
  // Stände aus der Zeit vor den Kapiteln: Übernommen wird je Welt nach ihren eigenen Bewohnern
  const old = json(p); for (const c of old.characters) { delete (worldFor(old, c).story as { chapters?: unknown }).chapters; if (c.id === a.id) { c.stats.runs = 5; c.level = 3; } } const r = repairProfile(old).profile; expect(r.characters.map((c) => stand(r, c)[0])).toEqual([2, 0]); void b;
});
it('Löschen nimmt nur das eigene Kapitel mit; ein leerer Stand beginnt neu', () => {
  const { p, a, b } = two(); removeCharacter(p, b.id); expect(p.worlds).toBeUndefined(); expect(stand(p, a)).toEqual([2, 1]); const c = add(p, 'Drei'); activate(p, a.id); removeCharacter(p, a.id); expect(p.activeCharacter).toBe(c.id); expect(stand(p, c)).toEqual([0, 0]); removeCharacter(p, c.id); expect(p.story.chapters).toEqual({});
});
it('eine verlassene Welt mit Kapitelstand geht nicht als leer verloren', () => { const { p, a } = two(), kept = worldFor(p, a).story.chapters as Record<string, ChapterSave>; p.characters = p.characters.filter((c) => c !== a); const back = load(p); expect(Object.values(back.worlds!).map((w) => w.story.chapters)).toEqual([kept]); });
