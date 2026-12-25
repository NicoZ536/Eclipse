import { describe, expect, it } from 'vitest';
import './helpers';
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import type { RegionId } from '../src/contracts/ids';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { CHAPTERS, questText } from '../src/data/chapters';
import { CHAPTER_QUESTS, QUEST_MERCY, usePace } from '../src/data/pace';
import { chapterRuns, chapterView, questFlags, questFor } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { applyRunResult } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { siteOf } from '../src/sim/world/gen/sites';
import { Rng } from '../src/core/rng';

usePace(true); // die neue Stellung, siehe CHAPTERS_LIVE

const hero = () => { const p = newProfile(), c = newCharacter('Test', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; return { p, c }; };
/** Ergebnis eines Auftrags verbuchen */
function book(p: ProfileSave, c: CharacterSave, q: QuestSpec, o: { done?: number; complete?: boolean } = {}) {
  const complete = o.complete ?? true, need = q.kind === 'boss' ? 1 : 3, run = { regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: o.done ?? (complete ? need : 0), complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState;
  return applyRunResult(p, c, run, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete);
}
const mapOf = (q: QuestSpec) => siteOf(q.site)!.map;

describe('Kapitel', () => {
  it('Kapitel 1 hat höchstens elf Läufe bis zum Hirsch, die späteren mehr', () => { expect(chapterRuns('woods')).toBeLessThanOrEqual(11); expect(CHAPTER_QUESTS.valtheris!.reduce((a, b) => a + b, 6)).toBeGreaterThan(chapterRuns('woods')); });
  it('führt über freie Aufträge und Schritte zum Boss; nie zweimal hintereinander dieselbe Art oder derselbe Grundriss, gleich wie man wählt', () => {
    for (let seed = 0; seed < 60; seed++) {
      const { p, c } = hero(), rng = new Rng(seed), played: QuestSpec[] = [];
      for (let i = 0; i < 20 && !chapterView(p, 'woods')!.done; i++) {
        const v = chapterView(p, 'woods')!, main = v.offers.filter((o) => !o.extra); expect(v.offers.length).toBeGreaterThanOrEqual(2); expect(new Set(v.offers.map((o) => o.spec.id)).size).toBe(v.offers.length); expect(v.step!.due).toBe(main.length === 1);
        const q = (seed ? rng.pick(main) : main[0]!).spec; expect(JSON.stringify(questFor(structuredClone(p), 'woods', 'wanderer', q.id))).toBe(JSON.stringify(q)); played.push(q); const s = book(p, c, q); expect(s.quest?.complete).toBe(true); if (q.kind !== 'boss') expect(s.quest?.next).not.toBe(''); expect(!!s.quest?.stageUp).toBe(q.step === 'story');
      }
      expect(played, `${seed}`).toHaveLength(chapterRuns('woods')); expect(p.story.bosses.hollow_stag).toBe('wanderer'); expect(played.filter((q) => q.step === 'story').map((q) => q.id)).toEqual(CHAPTERS.woods!.stages.map((s) => s.story.id));
      for (let i = 1; i < played.length; i++) { const a = played[i - 1]!, b = played[i]!, at = `${seed}: ${a.id} ${a.site} -> ${b.id} ${b.site}`; expect(mapOf(b), at).not.toBe(mapOf(a)); if (b.step !== 'boss') expect(b.kind, at).not.toBe(a.kind); expect(b.level).toBeGreaterThanOrEqual(a.level); }
      expect(new Set(played.map(mapOf)).size, `${seed}`).toBeGreaterThanOrEqual(3); expect(new Set(played.map((q) => `${q.id} ${q.site}`)).size, `${seed}: derselbe Auftrag nur an einem anderen Ort`).toBe(played.length); if (!seed) expect(new Set(played.map((q) => q.id)).size, 'das erste Angebot ist immer neu').toBe(played.length);
    }
  });
  it('Freiwilliges bringt die Etappe nicht voran, Niederlagen auch nicht; erledigte Teile bleiben, und nach zwei Niederlagen wird es leichter', () => {
    const { p, c } = hero(); book(p, c, chapterView(p, 'woods')!.offers[0]!.spec); let v = chapterView(p, 'woods')!; expect(v.step!.due).toBe(true); book(p, c, v.offers[1]!.spec); expect(chapterView(p, 'woods')).toMatchObject({ stage: 0, free: 1 });
    for (let i = 0; i < QUEST_MERCY; i++) { const q = chapterView(p, 'woods')!.offers[0]!.spec; expect(q.help).toBeUndefined(); book(p, c, q, { complete: false, done: i + 1 }); }
    v = chapterView(p, 'woods')!; expect(v.stage).toBe(0); expect(v.offers[0]!.spec).toMatchObject({ id: 'woods_fog', help: true, have: 2, level: 1 }); book(p, c, v.offers[0]!.spec); v = chapterView(p, 'woods')!; expect(v).toMatchObject({ stage: 1, free: 0 }); expect(v.offers.every((o) => !o.spec.help && !o.spec.have && o.spec.level === 2)).toBe(true);
  });
  it('ein Auftrag ohne Boss gilt nicht als Bosssieg; der Boss schließt das Kapitel ab, danach ist die Expedition frei', () => {
    const { p, c } = hero(); book(p, c, questFor(p, 'woods', 'wanderer')!); expect(p.story.bosses).toEqual({}); expect(c.stats).toMatchObject({ victories: 1, bosses: 0 });
    p.story.chapters = { woods: { stage: 4, free: 0, have: 0, fails: 0, n: 10, log: [] } }; const q = questFor(p, 'woods', 'wanderer')!; expect(q).toMatchObject({ id: 'woods_stag', step: 'boss', level: 5 }); book(p, c, q);
    expect(chapterView(p, 'woods')).toMatchObject({ done: true, offers: [], step: null }); expect(questFor(p, 'woods', 'wanderer')).toBeNull(); expect(questFor(p, 'woods', 'veteran')).toBeNull();
  });
  it('wer auf einer anderen Etappe mitreist, bekommt den Lohn, aber nicht den Schritt', () => { const { p, c } = hero(), other = { id: 'woods_thorns', kind: 'seals', step: 'story', stage: 3, level: 4, site: 'w_grat' } as const; book(p, c, other); expect(chapterView(p, 'woods')).toMatchObject({ stage: 0, free: 0 }); expect(c.xp).toBeGreaterThan(0); });
  it('wer beim Boss nur mitreist, behält sein Kapitel: Lohn und Zähler ja, besiegt gilt er erst im eigenen Bosskampf', () => {
    const stag = { id: 'woods_stag', kind: 'boss', step: 'boss', stage: 4, level: 5, site: 'w_grat' } as const;
    for (const stage of [0, 3]) {
      const { p, c } = hero(); p.story.chapters = { woods: { stage, free: 0, have: 0, fails: 0, n: 3, log: [] } }; p.story.flags.boss_hollow_stag = 1; // das Geschichts-Ereignis kommt vor der Abrechnung an
      const s = book(p, c, stag); expect(s).toMatchObject({ victory: true, quest: { complete: true } }); expect(s.quest!.next).not.toBe(''); expect(c.xp).toBeGreaterThan(0); expect(c.stats).toMatchObject({ victories: 1, bosses: 1 });
      expect(p.story.bosses).toEqual({}); expect(p.story.flags.boss_hollow_stag).toBeUndefined(); expect(chapterView(p, 'woods')).toMatchObject({ done: false, stage, free: 0 }); expect(chapterView(p, 'woods')!.offers.length).toBeGreaterThan(0);
      book(p, c, questFor(p, 'woods', 'wanderer')!); expect(p.story.bosses, 'auch der nächste Auftrag bucht ihn nicht nach').toEqual({});
      p.story.chapters.woods!.stage = 4; const own = book(p, c, questFor(p, 'woods', 'wanderer')!); expect(p.story.bosses.hollow_stag).toBe('wanderer'); expect(own.unlocked.some((u) => u.includes('Erster Sieg'))).toBe(true);
    }
  });
  it('freie Expeditionen: Zu einem noch verschlossenen Ziel mitgenommen, bleibt das Kapitel offen; was man selbst antreten darf, zählt', () => {
    const free = (p: ProfileSave, c: CharacterSave, regionId: 'woods' | 'valtheris', difficulty: 'wanderer' | 'veteran') => applyRunResult(p, c, { regionId, difficulty, seed: 1, time: 700, cleared: [1, 2], secrets: 0, bossDown: true } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, true);
    const guest = hero(); free(guest.p, guest.c, 'woods', 'veteran'); free(guest.p, guest.c, 'valtheris', 'wanderer'); expect(guest.p.story.bosses).toEqual({}); expect(guest.c.stats.bosses).toBe(2); expect(chapterView(guest.p, 'woods')).toMatchObject({ done: false, stage: 0 });
    const own = hero(); own.p.story.unlockedDifficulties.push('veteran'); free(own.p, own.c, 'woods', 'veteran'); expect(own.p.story.bosses).toEqual({ hollow_stag: 'veteran' }); expect(chapterView(own.p, 'woods')!.done).toBe(true);
  });
  it('leitet Gesprächsflags ab, statt sie zu speichern', () => { const { p, c } = hero(); expect(questFlags(p)).toEqual(['chapter_woods', 'open_woods_fog']); book(p, c, questFor(p, 'woods', 'wanderer')!); expect(questFlags(p)).toEqual(['chapter_woods', 'due_woods_fog']); book(p, c, questFor(p, 'woods', 'wanderer')!); expect(questFlags(p)).toEqual(['done_woods_fog', 'chapter_woods', 'open_woods_cutters']); for (const f of questFlags(p)) { expect(f).toMatch(/^[\w-]{1,48}$/); expect(p.story.flags[f]).toBeUndefined(); } });
  it('alte Stände: Offenes bleibt offen, neue beginnen vorn, Unfug fällt heraus', () => {
    const old = hero(); old.c.stats.runs = 3; old.c.level = 6; delete old.p.story.chapters; expect(chapterView(repairProfile(structuredClone(old.p)).profile, 'woods')).toMatchObject({ stage: 4, step: { id: 'woods_stag', due: true } });
    const fresh = hero(); delete fresh.p.story.chapters; expect(chapterView(repairProfile(structuredClone(fresh.p)).profile, 'woods')!.stage).toBe(0);
    const bad = hero(); bad.p.story.chapters = { woods: { stage: 99, free: -3, have: Number.NaN, fails: 'x', n: 2.5, log: [{ id: 5 }, null] }, nowhere: {} } as never; expect(repairProfile(structuredClone(bad.p)).profile.story.chapters).toEqual({ woods: { stage: 4, free: 0, have: 0, fails: 0, n: 2, log: [] } });
    const twice = repairProfile(structuredClone(old.p)).profile; expect(repairProfile(structuredClone(twice)).profile.story).toEqual(twice.story);
  });
  it('alte Stände mitten in der Geschichte: die Etappe folgt dem Level, Übersprungenes gilt nicht als erzählt, Besitz bleibt', () => {
    const load = (level: number, bosses: string[], regions: RegionId[]) => { const { p, c } = hero(); delete p.story.chapters; c.level = level; c.stats.runs = 20; p.resources.gold = 777; for (const b of bosses) (p.story.bosses as Record<string, string>)[b] = 'wanderer'; p.story.unlockedRegions = regions; return repairProfile(structuredClone(p)).profile; };
    const mid = load(9, ['hollow_stag', 'fallen_guardian'], ['woods', 'valtheris', 'sanctum']); expect(mid.characters[0]!.level).toBe(9); expect(mid.resources.gold).toBe(777); expect(chapterView(mid, 'woods')!.done).toBe(true); expect(chapterView(mid, 'valtheris')!.done).toBe(true); expect(chapterView(mid, 'sanctum')).toMatchObject({ stage: 0, done: false });
    expect(questFlags(mid).filter((f) => f.startsWith('done_'))).toEqual([]); expect(questFlags(mid)).toContain('open_sanctum_sluices');
    const near = load(9, ['hollow_stag'], ['woods', 'valtheris']); expect(chapterView(near, 'valtheris')).toMatchObject({ stage: 3, step: { due: false } }); const strong = load(20, ['hollow_stag'], ['woods', 'valtheris']); expect(chapterView(strong, 'valtheris')).toMatchObject({ stage: 5, step: { id: 'valtheris_guardian', due: true } });
    const all = load(30, ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'], ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']); for (const r of all.story.unlockedRegions.filter((q) => q in CHAPTERS && q !== 'frostcrown')) { expect(chapterView(all, r)).toMatchObject({ done: true, offers: [] }); expect(questFor(all, r, 'wanderer')).toBeNull(); } expect(questFlags(all).filter((f) => !f.includes('adopted') && !/_frost(crown|_)/.test(f))).toEqual([]); expect(chapterView(all, 'frostcrown'), 'das Kapitel nach dem Ende ist für alle neu').toMatchObject({ stage: 0, done: false }); expect(repairProfile(structuredClone(all)).profile.story).toEqual(all.story);
  });
  it('eine unterbrochene Reise behält ihren Auftrag', () => { const { p, c } = hero(), q = questFor(p, 'woods', 'wanderer')!; p.openRun = { id: 'r', characterId: c.id, savedAt: 1, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 60, cleared: [1], secrets: 0, loot: { xp: 1, resources: {}, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }, quest: { ...q, done: 2, need: 3, complete: false, marks: [], what: 'x' } }; expect(repairProfile(structuredClone(p)).profile.openRun!.quest).toMatchObject({ id: q.id, done: 2, need: 3, complete: false, site: q.site }); });
  it('Texte: ein Grund je Auftrag, kurz genug für die Karte', () => { for (const ch of Object.values(CHAPTERS)) for (const t of [...ch.stages.map((s) => s.story), ch.boss, ...ch.pool]) { expect(t.id).toMatch(/^\w{1,40}$/); expect(questText(t.id)).toBe(t); expect(t.why.length, t.id).toBeLessThanOrEqual(150); expect(t.goal.length, t.id).toBeLessThanOrEqual(40); if (t.kind !== 'boss') expect(t.won, t.id).not.toBe(''); if (t.kind !== 'boss' && t.kind !== 'hunt') expect(t.found, t.id).toHaveLength(t.kind === 'pilot' ? 4 /* dazu der Angriff im Hafen */ : 3); } });
});
