/** Filme am Ende der Kapitel: wann sie kommen, wer mitspielt, wie es danach ans Feuer geht. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { filmFlag, type FilmApi, type FilmCast, type FilmEnd, type FilmId, type FilmPlay } from '../src/contracts/film';
import type { RegionId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { CHAPTERS } from '../src/data/chapters';
import '../src/film/morning';
import { cutAt, SCRIPTS } from '../src/film/script';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { buildSetup } from '../src/meta/setup';
import { emptyInput } from '../src/sim/World';
import { ClientSession } from '../src/net/ClientSession';
import { DEPART_FILM, filmDue, filmFits, talkFilm } from '../src/app/chapterFilm';
import { npcById } from '../src/data/npcs';
import { updateUnlocks } from '../src/meta/run';
import { openTalk } from '../src/sim/world/talk';

const store = new Map<string, string>();
beforeEach(() => {
  usePace(true); store.clear(); vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'https://spiel.example', pathname: '/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { addEventListener: () => {}, querySelectorAll: () => [], hidden: false });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
afterEach(() => usePace());
const { App } = await import('../src/app/App');
const calm = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((ok) => setTimeout(ok, 0)); };
/** Film, den der Test selbst zu Ende bringt */
class Reel implements FilmApi {
  playing: FilmId | null = null; seen: FilmId[] = []; ready: FilmId[] = []; cast: FilmCast | null = null; how: FilmPlay = {}; private done: ((e: FilmEnd) => void) | null = null;
  prepare(id: FilmId) { this.ready.push(id); } play(id: FilmId, cast: FilmCast, how: FilmPlay = {}) { this.playing = id; this.seen.push(id); this.cast = cast; this.how = how; return new Promise<FilmEnd>((ok) => { this.done = ok; }); }
  end(e: FilmEnd = 'done') { this.playing = null; this.done?.(e); this.done = null; } stop() { this.end('skipped'); }
}
function app(reel: Reel): any {
  const n = () => {}, st = createSaveStore([]); st.save = async () => {};
  const a: any = new App(newProfile(), st, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality, onLost: n } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, undefined, undefined, reel);
  a.createCharacter('Neu', 'guardian'); a.profile.story.flags.prolog_done = 1; return a;
}
/** Kapitelstand kurz vor dem Boss, dann hinein und gewinnen */
async function boss(a: any, region: RegionId, o: { win?: boolean; free?: boolean } = {}) {
  const c = CHAPTERS[region]!, last = c.stages.length; a.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; a.profile.story.chapters = { [region]: { stage: o.free ? 0 : last, free: o.free ? 0 : 99, have: 0, fails: 0, n: 9, log: [] } }; a.character.level = 40;
  /* Hier geht es um das Kapitelende; die Filme beim Aufbruch prüft film.late.test.ts */ for (const id of Object.values(DEPART_FILM)) a.profile.story.flags[filmFlag(id)] = 1;
  a.enterHub(); await calm(); const offers = a.startExpedition(region, 'wanderer', o.free ? undefined : c.boss.id); expect(offers.ok, offers.message).toBe(true); await calm(); const run = a.session.state.run;
  expect(run.quest.step).toBe(o.free ? 'free' : 'boss'); if (run.quest) Object.assign(run.quest, { done: run.quest.need, complete: o.win !== false }); run.bossDown = !o.free && o.win !== false; a.session.world.endRun(o.win !== false); for (let i = 0; i < 260; i++) a.frame(1 / 60); await calm(); expect(a.screen).toBe('result'); return a.session;
}

describe('Kapitelende', () => {
  it.each(['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const)('%s: nach dem Boss läuft der Film, dahinter entsteht die Zuflucht', async (region) => {
    const reel = new Reel(), a = app(reel), id = `k_${region}` as FilmId; await boss(a, region); expect(reel.ready).toContain(id); expect(reel.seen).toEqual([]);
    a.returnToHub(); await calm(); expect(reel.seen).toEqual([id]); expect(a.screen).toBe('film'); expect(reel.cast!.hero.classId).toBe('guardian'); expect(reel.cast!.mate).toBeTruthy();
    if (region === 'sanctum') { /* gleich danach geht Maera zu Joren; erst dieser Film übergibt an die Zuflucht */ expect(reel.how.handover).toBeUndefined(); reel.end(); await calm(); expect(reel.seen).toEqual([id, 's_joren']); }
    await reel.how.next; expect(a.screen).toBe('film'); reel.how.handover!(); expect(a.screen).toBe('game'); expect(a.session.state.run.phase).toBe('hub'); reel.end(); await calm(); expect(a.screen).toBe('game');
  });
  it('übersprungen geht es genauso ans Feuer, und der Film kommt nicht wieder', async () => { const reel = new Reel(), a = app(reel); await boss(a, 'woods'); a.returnToHub(); await calm(); reel.end('skipped'); await calm(); expect(a.screen).toBe('game'); expect(a.session.state.run.phase).toBe('hub'); a.enterHub(); await calm(); expect(reel.seen).toEqual(['k_woods']); });
  it('lässt sich der Film nicht zeigen, geht es ohne ihn weiter', async () => { const reel = new Reel(), a = app(reel); await boss(a, 'woods'); a.returnToHub(); await calm(); reel.end('failed'); await calm(); expect(a.session.state.run.phase).toBe('hub'); });
  it('Niederlage und gewöhnliche Aufträge zeigen nichts', async () => { for (const o of [{ win: false }, { free: true }]) { const reel = new Reel(), a = app(reel); await boss(a, 'woods', o); a.returnToHub(); await calm(); expect(reel.seen).toEqual([]); expect(a.session.state.run.phase).toBe('hub'); } });
  it('wer beim Boss nur mitgereist ist, kommt gleich ans Feuer; wer ihn schon besiegt hatte, sieht den Film mit', async () => {
    for (const [stage, beaten, seen] of [[1, false, []], [1, true, ['k_woods']], [CHAPTERS.woods!.stages.length, false, ['k_woods']]] as const) {
      const reel = new Reel(), a = app(reel), s = await boss(a, 'woods'); a.closing = null; a.profile.story.chapters.woods.stage = stage; if (beaten) a.profile.story.bosses.hollow_stag = 'wanderer'; else delete a.profile.story.bosses.hollow_stag; a.announceFilm(s); a.returnToHub(); await calm(); expect(reel.seen, `${stage} ${beaten}`).toEqual(seen);
    }
  });
  it('ohne Kapitel läuft kein Film', async () => { const reel = new Reel(), a = app(reel), s = await boss(a, 'woods'); expect(filmDue(s)).toBeTruthy(); usePace(false); expect(filmDue(s)).toBeNull(); });
  it('wer zum Titel geht, hat danach keinen Film offen', async () => { const reel = new Reel(), a = app(reel); await boss(a, 'woods'); a.quitToTitle(); a.enterHub(); await calm(); expect(reel.seen).toEqual([]); });
});
describe('Frostkrone', () => {
  /** Zuflucht am Morgen nach dem Herz der Eclipse */
  const morning = async (a: any) => { for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart']) { a.profile.story.bosses[b] = 'wanderer'; a.profile.story.flags[`boss_${b}`] = 1; } for (const t of npcById('veyra')!.talks) if (!/frost/.test(t.id)) a.profile.story.flags[t.id] = 1; a.character.level = 27; updateUnlocks(a.profile, 27); a.enterHub(); await calm(); };
  const ask = async (a: any, onStep: () => void = () => {}) => { const w = a.session.world, id = a.session.localId; openTalk(w, id, 'veyra'); for (let i = 0; i < 8; i++) { a.frame(1 / 60); const d = Object.values<any>(w.mem.dialogs ?? {}).find((x) => x.playerId === id)?.dialog; if (!d) break; onStep(); w.command(id, { cmd: 'dialog', dialogId: d.id, option: d.options[0].id }); } a.frame(1 / 60); await calm(); };
  it('der Auftakt folgt auf Reesas Bitte, erst nach dem letzten Satz, und führt zurück in dieselbe Zuflucht', async () => {
    const reel = new Reel(), a = app(reel); await morning(a); const hub = a.session; let steps = 0; await ask(a, () => { steps++; expect(reel.seen).toEqual([]); }); expect(steps).toBe(3); expect(a.profile.story.flags.talk_veyra_frostway).toBeTruthy(); expect(reel.seen).toEqual(['f_open']); expect(a.screen).toBe('film');
    reel.end(); await calm(); expect(a.screen).toBe('game'); expect(a.session).toBe(hub); for (let i = 0; i < 5; i++) a.frame(1 / 60); expect(reel.seen).toHaveLength(1);
  });
  it('der Abschluss kommt nach dem ersten Sieg über Edda und nur dann', async () => {
    const reel = new Reel(), a = app(reel); await morning(a); a.profile.story.chapters!.frostcrown = { stage: 5, free: 0, have: 0, fails: 0, n: 0, log: [] }; // alle Abschnitte geschafft, Edda wartet
    for (const seen of [['f_close'], ['f_close']]) { expect(a.startExpedition('frostcrown', 'wanderer').ok).toBe(true); await calm(); const w = a.session.world; w.damage(null, w.spawnEnemy('frost_nurse', w.map.arena.x, w.map.arena.z, { level: 27 }), { amount: 1e9, flat: true, element: 'arcane' }); for (let i = 0; i < 30; i++) a.frame(1 / 60); w.endRun(true); for (let i = 0; i < 260; i++) a.frame(1 / 60); await calm(); expect(a.screen).toBe('result'); a.returnToHub(); await calm(); reel.end('skipped'); await calm(); expect(a.session.state.run.phase).toBe('hub'); expect(reel.seen).toEqual(seen); }
  });
});
describe('im Raum', () => {
  /** Ein gemeinsamer Lauf zu viert, wie ihn der Server allen gleich schickt */
  const shared = async (a: any) => { const s = await boss(a, 'valtheris'), w = s.world; for (const cls of ['shade', 'arcanist', 'soulcaller'] as const) { const c = structuredClone(a.character); c.classId = cls; c.equipment = {}; w.addPlayer(buildSetup(a.profile, c)); } return s; };
  const world = (a: any) => new ClientSession(2, a.specOf('woods', 'wanderer', 7), 1, buildSetup(a.profile, a.character), null);
  it('alle sehen denselben Film mit derselben Gruppe in derselben Reihenfolge', async () => {
    const a = app(new Reel()), s = await shared(a), one = filmDue(s)!, two = filmDue({ ...s, state: { ...s.state, actors: [...s.state.actors].reverse() }, localId: 3 } as never)!; expect(one).toEqual(two); expect([one.cast.hero.classId, one.cast.mate!.defId, ...one.cast.more!.map((m) => m.classId)]).toEqual(['guardian', 'shade', 'arcanist', 'soulcaller']);
  });
  it('der Film führt jeden in die eigene Zuflucht; bricht die Gruppe schon wieder auf, endet er sofort', async () => {
    const reel = new Reel(), a = app(reel); await shared(a); a.enterHub(); await calm(); expect(reel.seen).toEqual(['k_valtheris']); expect(a.screen).toBe('film'); await reel.how.next; const next = world(a); a.enterRoom(next); await calm(); expect(reel.playing).toBeNull(); expect(a.session).toBe(next); expect(a.screen).toBe('game'); expect(reel.seen).toHaveLength(1);
  });
  it('verschwindet der Raum während des Films, endet auch der Film', async () => { const reel = new Reel(), a = app(reel); await shared(a); a.enterHub(); await calm(); expect(reel.playing).not.toBeNull(); a.session = world(a); a.roomGone('stopped', 'weg', false); await calm(); expect(reel.playing).toBeNull(); expect(a.screen).toBe('title'); expect(a.session).toBeNull(); });
});
describe('Drehbuch der Kapitelfilme', () => {
  const close = (['k_woods', 'k_valtheris', 'k_sanctum', 'k_ashlands'] as const).map((k) => SCRIPTS[k]);
  it('hält die verabredeten Längen', () => { for (const s of close) { expect(s.dur).toBeGreaterThanOrEqual(20); expect(s.dur).toBeLessThanOrEqual(28); } expect(SCRIPTS.k_citadel.dur).toBeGreaterThanOrEqual(45); expect(SCRIPTS.k_citadel.dur).toBeLessThanOrEqual(75); });
  it('Reesa spricht jeden Satz selbst: keine Zeile ohne Stimme, keine über einen Ortswechsel oder den Haltepunkt hinaus', () => {
    for (const s of [...close, SCRIPTS.k_citadel]) { expect(s.voice.length).toBeGreaterThanOrEqual(3); for (const c of s.captions) { expect(s.voice.some((v) => c.from < v.at + v.dur && c.to > v.at), c.text).toBe(true); expect(c.text).not.toMatch(/Reesa/); } for (const v of s.voice) { expect(cutAt(s, v.at).set, v.name).toBe(cutAt(s, v.at + v.dur).set); expect(v.at + v.dur, v.name).toBeLessThan(s.hold); } }
  });
  it('Auftakt und Abschluss der Frostkrone ebenso', async () => { const { readFileSync } = await import('node:fs'), plan = readFileSync(new URL('../docs/FROSTKRONE.md', import.meta.url), 'utf8').replace(/\s+/g, ' '); for (const s of [SCRIPTS.f_open, SCRIPTS.f_close]) { expect(s.dur).toBeGreaterThanOrEqual(15); expect(s.dur).toBeLessThanOrEqual(25); expect(s.voice).toEqual([]); for (const c of s.captions) expect(plan, c.text).toContain(c.text); } });
  it('Abschluss der Unterstadt ebenso', async () => { const { readFileSync } = await import('node:fs'), plan = readFileSync(new URL('../docs/UNTERSTADT.md', import.meta.url), 'utf8').replace(/\s+/g, ' '), s = SCRIPTS.u_close; expect(s.dur).toBeLessThanOrEqual(25); expect(s.voice).toEqual([]); for (const c of s.captions) expect(plan, c.text).toContain(c.text); });
  it('jeder Satz steht so im Bauplan', async () => { const { readFileSync } = await import('node:fs'), plan = readFileSync(new URL('../docs/KAPITELFILME.md', import.meta.url), 'utf8').replace(/\s+/g, ' '); for (const s of [...close, SCRIPTS.k_citadel]) for (const c of s.captions) expect(plan, c.text).toContain(c.text); });
});
it('der Auftakt baut vor, sobald Reesas Bitte offen ist, und bei keinem anderen Gespräch', () => {
  expect(talkFilm('talk_veyra_frostway_7')).toBe('f_open'); expect(npcById('veyra')!.talks.some((t) => t.id === 'talk_veyra_frostway')).toBe(true); for (const id of ['talk_veyra_after_heart_7', 'idle_veyra_2', 'rest_1']) expect(talkFilm(id)).toBeUndefined();
});
it('wer vor dem Ende als Gast in der Frostkrone war, sieht den Morgen danach noch nicht', () => { const p = newProfile(); expect(filmFits('f_close', p.story)).toBe(false); expect(filmFits('k_woods', p.story)).toBe(true); p.story.bosses.eclipse_heart = 'wanderer'; expect(filmFits('f_close', p.story)).toBe(true); });
