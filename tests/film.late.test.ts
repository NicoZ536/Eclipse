/** Filme an den Nahtstellen (docs/befunde/filme-auftrag.md): wann sie kommen, dass sie je Spielstand einmal laufen, dass Unfertiges nie erscheint, wo die Kater stehen. */
import './packs.all';
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { LATE_FILMS, filmFlag, type FilmApi, type FilmCast, type FilmEnd, type FilmId, type FilmPlay } from '../src/contracts/film';
import type { RegionId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { CHAPTERS } from '../src/data/chapters';
import { makeDeck } from '../src/film/deck';
import { FILM_PARTS, isFilm, scriptLost } from '../src/film/late';
import { filmLive, filmsByAddress, forceFilms, releasedFilms } from '../src/film/live';
import { SCRIPTS } from '../src/film/script';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { buildSetup } from '../src/meta/setup';
import { ClientSession } from '../src/net/ClientSession';
import { emptyInput } from '../src/sim/World';
import { DEPART_FILM, departFilm, filmDue, filmFits, homeFilm, resultFilm, talkFilm } from '../src/app/chapterFilm';
import { previewCast } from '../src/app/filmPreview';
import { FilmScene, filmSets } from '../src/render/film/film';
import { qualityFor } from '../src/render/quality';

const store = new Map<string, string>(), root = new URL('..', import.meta.url).pathname;
beforeEach(() => {
  usePace(true); forceFilms(LATE_FILMS); store.clear(); vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'https://spiel.example', pathname: '/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { addEventListener: () => {}, querySelectorAll: () => [], hidden: false });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
afterEach(() => { usePace(); forceFilms(); });
const { App } = await import('../src/app/App');
const calm = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((ok) => setTimeout(ok, 0)); };
class Reel implements FilmApi {
  playing: FilmId | null = null; seen: FilmId[] = []; ready: FilmId[] = []; cast: FilmCast | null = null; how: FilmPlay = {}; private done: ((e: FilmEnd) => void) | null = null;
  prepare(id: FilmId) { this.ready.push(id); } play(id: FilmId, cast: FilmCast, how: FilmPlay = {}) { this.playing = id; this.seen.push(id); this.cast = cast; this.how = how; return new Promise<FilmEnd>((ok) => { this.done = ok; }); }
  end(e: FilmEnd = 'done') { const d = this.done; this.playing = null; this.done = null; d?.(e); } stop() { this.end('skipped'); }
}
function app(reel: Reel): any {
  const n = () => {}, st = createSaveStore([]); st.save = async () => {};
  const a: any = new App(newProfile(), st, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality, onLost: n } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, undefined, undefined, reel);
  a.createCharacter('Neu', 'guardian'); a.profile.story.flags.prolog_done = 1; a.character.level = 40; return a;
}
const CORE = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const, FOE = { woods: 'hollow_stag', valtheris: 'fallen_guardian', sanctum: 'drowned_oracle', ashlands: 'ash_tyrant', citadel: 'eclipse_heart' } as const;
/** Das Kapitel dieses Gebiets steht vor dem Boss, alles davor ist geschafft */
function before(p: any, region: (typeof CORE)[number]) { p.story.unlockedRegions = [...CORE]; p.story.bosses = {}; for (const r of CORE.slice(0, CORE.indexOf(region))) p.story.bosses[FOE[r]] = 'wanderer'; p.story.chapters = { [region]: { stage: CHAPTERS[region]!.stages.length, free: 99, have: 0, fails: 0, n: 9, log: [] } }; }
async function fight(a: any, region: (typeof CORE)[number]) { a.enterHub(); await calm(); const r = a.startExpedition(region, 'wanderer', CHAPTERS[region]!.boss.id); expect(r.ok, r.message).toBe(true); await calm(); }
async function win(a: any, won = true) { const { run } = a.session.state; if (won) { Object.assign(run.quest, { done: run.quest.need, complete: true }); run.bossDown = true; } a.session.world.endRun(won); for (let i = 0; i < 260; i++) a.frame(1 / 60); await calm(); expect(a.screen).toBe('result'); }

describe('Freigabe', () => {
  it('ein Film, der nicht freigegeben ist, kommt nirgends, die älteren immer', () => {
    forceFilms(); const shut = LATE_FILMS.filter((id) => !releasedFilms().includes(id)); for (const id of shut) expect(filmLive(id), id).toBe(false); expect(filmLive('k_woods')).toBe(true);
    const p = newProfile(); before(p, 'woods'); if (shut.includes('b_woods')) expect(departFilm(p, { regionId: 'woods', difficulty: 'wanderer', quest: { step: 'boss' } as never })).toBeNull();
  });
  it('die Adresse öffnet sie nur beim Entwickeln oder mit ?debug', () => {
    forceFilms(); const open = () => LATE_FILMS.filter((id) => filmLive(id) && !releasedFilms().includes(id)), some = (n: number) => LATE_FILMS.filter((id) => !releasedFilms().includes(id)).length * n;
    filmsByAddress('?filme=alle', false); expect(open()).toEqual([]); filmsByAddress('?filme=alle&debug', false); expect(open()).toHaveLength(some(1)); forceFilms(); filmsByAddress('?filme=b_woods,unsinn', true); expect(filmLive('b_woods')).toBe(true); expect(open().length).toBeLessThanOrEqual(1);
  });
  it('kein freigegebener Film ist noch ein Gerüst', () => { for (const id of releasedFilms()) for (const f of [`src/film/${id}.ts`, `src/render/film/sets/${id}.ts`]) expect(readFileSync(root + f, 'utf8'), f).not.toMatch(/draft/); });
  it('jede Kennung hat Drehbuch und Schauplatz, beides baut und läuft; die Schnitte heißen nach ihrem Film', async () => {
    const { SET_PARTS } = await filmSets.whole(); expect([...LATE_FILMS]).toEqual([...LATE_FILMS].sort());
    for (const id of LATE_FILMS) {
      expect(isFilm(id)).toBe(true); expect(scriptLost(id)).toBe(false); const { SCRIPT, CAMS } = await FILM_PARTS[id].whole(); await SET_PARTS[id].whole(); expect(SCRIPTS[id]).toBe(SCRIPT); expect(SCRIPT.id).toBe(id);
      for (const c of SCRIPT.cuts) { expect(c.id.startsWith(`${id}_`), c.id).toBe(true); expect(CAMS[c.id], c.id).toBeTruthy(); }
      const s = new FilmScene(id, previewCast('guardian'), { q: qualityFor('low'), tex: { detail: { texture: new THREE.Texture() } } } as never); s.finish(); const k = makeDeck(id, previewCast('guardian')); for (const t of [0, SCRIPT.dur / 2, SCRIPT.dur]) { k.clock.seek(t); s.show(k, 1 / 30, 852 / 393); } expect(s.camera.matrix.elements.every(Number.isFinite)).toBe(true); s.dispose();
    }
  });
});

describe('Aufbruch zum Boss', () => {
  it.each(Object.entries(DEPART_FILM))('%s: Film, dahinter entsteht das Gebiet; einmal je Spielstand', async (region, id) => {
    const reel = new Reel(), a = app(reel); before(a.profile, region as 'woods'); await fight(a, region as 'woods'); expect(reel.seen).toEqual([id]); expect(a.screen).toBe('film'); expect(reel.cast!.hero.classId).toBe('guardian'); expect(reel.cast!.mate).toBeTruthy();
    await reel.how.next; expect(a.screen).toBe('film'); reel.how.handover!(); expect(a.screen).toBe('game'); expect(a.session.state.spec.regionId).toBe(region); reel.end(); await calm(); expect(a.profile.story.flags[filmFlag(id!)]).toBe(1);
    await win(a, false); const r = a.startExpedition(region as RegionId, 'wanderer', CHAPTERS[region as 'woods']!.boss.id); expect(r.ok).toBe(true); await calm(); expect(reel.seen).toEqual([id]); expect(a.screen).toBe('game');
  });
  it('schon die Wahl am Portal baut ihn vor', async () => { const reel = new Reel(), a = app(reel); before(a.profile, 'woods'); a.enterHub(); await calm(); a.aim('woods', CHAPTERS.woods!.boss.id); expect(reel.ready).toContain('b_woods'); });
  it('lässt er sich nicht zeigen, geht es ohne ihn los, und er kommt beim nächsten Mal wieder', async () => { const reel = new Reel(), a = app(reel); before(a.profile, 'woods'); await fight(a, 'woods'); reel.end('failed'); await calm(); expect(a.screen).toBe('game'); expect(a.profile.story.flags.film_b_woods).toBeUndefined(); });
  it('freie Aufträge, andere Etappen und fremde Kapitel zeigen nichts', () => {
    const p = newProfile(), at = (quest: object | undefined) => departFilm(p, { regionId: 'woods', difficulty: 'wanderer', quest: quest as never }); before(p, 'woods'); expect(at({ step: 'boss' })).toBe('b_woods'); for (const q of [undefined, { step: 'free' }, { step: 'story' }, { step: 'boss', chapter: 'doors' }]) expect(at(q)).toBeNull(); usePace(false); expect(at({ step: 'boss' })).toBeNull();
  });
  it('wer nur mitreist und noch nicht so weit ist, sieht ihn nicht; wer den Boss schon kennt, sieht ihn mit', () => {
    const p = newProfile(), at = () => departFilm(p, { regionId: 'valtheris', difficulty: 'wanderer', quest: { step: 'boss' } as never }); before(p, 'valtheris'); expect(at()).toBe('b_valtheris'); p.story.chapters!.valtheris!.stage = 1; expect(at()).toBeNull(); p.story.bosses.fallen_guardian = 'wanderer'; expect(at()).toBe('b_valtheris');
  });
  it('gemeinsam spielen alle mit, die der Server ansagt; der Merker wartet, bis der Spielstand wieder diesem Gerät gehört', async () => {
    const reel = new Reel(), a = app(reel); before(a.profile, 'woods'); a.enterHub(); await calm(); const spec = a.specOf('woods', 'wanderer', 7, a.questOf('woods', 'wanderer', CHAPTERS.woods!.boss.id)), s = new ClientSession(2, spec, 1, buildSetup(a.profile, a.character), null), look = (c: string) => previewCast(c as never).hero;
    s.crew = [look('shade'), look('guardian'), look('arcanist')]; let seated = true; Object.defineProperty(a.line, 'seated', { get: () => seated }); a.enterRoom(s); await calm(); expect(reel.seen).toEqual(['b_woods']); expect([reel.cast!.hero.classId, reel.cast!.mate!.defId, reel.cast!.more![0]!.classId]).toEqual(['shade', 'guardian', 'arcanist']);
    await reel.how.next; reel.how.handover!(); reel.end(); await calm(); expect(a.session).toBe(s); expect(a.profile.story.flags.film_b_woods).toBeUndefined(); expect(a.seen('b_woods')).toBe(true); seated = false; a.noteFilms(); expect(a.profile.story.flags.film_b_woods).toBe(1);
  });
  it('wer dazukommt oder zurückkehrt, steht sofort in der Welt', async () => { const reel = new Reel(), a = app(reel); before(a.profile, 'woods'); a.enterHub(); await calm(); a.enterRoom(new ClientSession(2, a.specOf('woods', 'wanderer', 7, a.questOf('woods', 'wanderer', CHAPTERS.woods!.boss.id)), 1, buildSetup(a.profile, a.character), null)); await calm(); expect(reel.seen).toEqual([]); expect(a.screen).toBe('game'); });
});
describe('Ergebnis', () => {
  it('nach dem Orakel folgt auf das Kapitelende gleich Maeras Film, erst danach der Hof', async () => {
    const reel = new Reel(), a = app(reel); before(a.profile, 'sanctum'); await fight(a, 'sanctum'); await win(a); a.returnToHub(); await calm(); expect(reel.seen).toEqual(['k_sanctum']); expect(reel.how.handover).toBeUndefined(); reel.end(); await calm(); expect(reel.seen).toEqual(['k_sanctum', 's_joren']); expect(a.screen).toBe('film');
    await reel.how.next; reel.how.handover!(); reel.end(); await calm(); expect(a.screen).toBe('game'); expect(a.session.state.run.phase).toBe('hub'); expect(a.profile.story.flags.film_s_joren).toBe(1);
  });
  it('bricht die Gruppe während des ersten auf, kommt der zweite nicht mehr', async () => { const reel = new Reel(), a = app(reel); before(a.profile, 'sanctum'); await fight(a, 'sanctum'); await win(a); a.returnToHub(); await calm(); const s = new ClientSession(2, a.specOf('woods', 'wanderer', 7), 1, buildSetup(a.profile, a.character), null); a.enterRoom(s); await calm(); expect(reel.seen).toEqual(['k_sanctum']); expect(a.session).toBe(s); });
  it('hat Maera schon davon erzählt, bleibt es beim Kapitelende', () => { const p = newProfile(), s = { state: { run: { phase: 'victory', regionId: 'sanctum', difficulty: 'wanderer', quest: { step: 'boss', complete: true } }, actors: [{ kind: 'player', id: 1, defId: 'shade', look: {} }] } } as never; before(p, 'sanctum'); p.story.bosses.drowned_oracle = 'wanderer'; expect(resultFilm(p, s)!.then!.id).toBe('s_joren'); p.story.flags.talk_maera_after_oracle = 1; expect(resultFilm(p, s)!.then).toBeUndefined(); });
  it('Kette und Nebelmeer enden mit ihrem Film, nur im eigenen letzten Auftrag', () => {
    const s = (regionId: string, quest: object | null) => ({ state: { run: { phase: 'victory', regionId, quest }, actors: [{ kind: 'player', id: 1, defId: 'shade', look: {} }] } }) as never, boss = { step: 'boss', complete: true };
    expect(filmDue(s('skychain', boss))?.id).toBe('c_close'); expect(filmDue(s('mistsea', boss))?.id).toBe('n_close'); for (const r of ['skychain', 'mistsea']) for (const q of [null, { step: 'story', complete: true }, { step: 'boss', complete: false }]) expect(filmDue(s(r, q))).toBeNull();
    const p = newProfile(); expect(filmFits('c_close', p.story)).toBe(false); expect(filmFits('n_close', p.story)).toBe(false); p.story.flags.boss_chain_father = 1; p.story.bosses.fleet_captain = 'wanderer'; expect(filmFits('c_close', p.story)).toBe(true); expect(filmFits('n_close', p.story)).toBe(true); forceFilms(); if (!releasedFilms().includes('c_close')) expect(filmDue(s('skychain', boss))).toBeNull();
  });
});
describe('Rückkehr und Gespräch', () => {
  it('die Kater kommen bei der ersten Rückkehr nach dem Kapitelende des Waldes, nie davor und nur einmal', async () => {
    const reel = new Reel(), a = app(reel), back = async () => { a.returnToHub(); await calm(); if (reel.playing) { await reel.how.next; reel.how.handover!(); reel.end(); await calm(); } expect(a.session.state.run.phase).toBe('hub'); };
    before(a.profile, 'woods'); a.profile.story.flags.film_b_woods = a.profile.story.flags.film_b_valtheris = 1; await fight(a, 'woods'); await win(a, false); await back(); expect(reel.seen).toEqual([]); await fight(a, 'woods'); await win(a); await back(); expect(reel.seen).toEqual(['k_woods']);
    before(a.profile, 'valtheris'); for (let i = 0; i < 2; i++) { await fight(a, 'valtheris'); await win(a, false); await back(); } expect(reel.seen).toEqual(['k_woods', 'h_kater']);
  });
  it('wer vom Titel kommt, kehrt nicht zurück; nach der Finsternis ist es für die Kater zu hell', () => { const p = newProfile(), s = { state: { run: { phase: 'failed' } } } as never; before(p, 'valtheris'); expect(homeFilm(p, s)).toBe('h_kater'); expect(homeFilm(p, null)).toBeNull(); expect(homeFilm(p, { state: { run: { phase: 'hub' } } } as never)).toBeNull(); p.story.bosses.eclipse_heart = 'wanderer'; expect(homeFilm(p, s)).toBeNull(); });
  it('Jorids Brett folgt auf ihr erstes Gespräch im Hof', async () => {
    expect(talkFilm('talk_guest_lodge_3')).toBe('j_open'); const reel = new Reel(), a = app(reel); a.enterHub(); await calm(); const tell = () => { a.onSim({ type: 'story', playerId: a.session.localId, flag: 'talk_guest_lodge' }, a.session); a.frame(1 / 60); };
    tell(); await calm(); expect(reel.seen).toEqual(['j_open']); expect(a.screen).toBe('film'); reel.end(); await calm(); expect(a.screen).toBe('game'); expect(a.profile.story.flags.film_j_open).toBe(1); tell(); await calm(); expect(reel.seen).toHaveLength(1);
  });
});
it('Kuschel und Gizmo kommen nur in der Zuflucht vor: in h_kater und b_citadel', () => {
  const cats = /kuschel|gizmo|catModels|npc_cat/i, hits = (dir: string) => readdirSync(root + dir).filter((f) => f.endsWith('.ts') && cats.test(readFileSync(`${root}${dir}/${f}`, 'utf8'))).map((f) => f.slice(0, -3)); const allowed = ['b_citadel', 'h_kater', /* gemeinsamer Bau der beiden Darsteller, falls sich Pakete einen teilen */ 'cats'];
  for (const d of ['src/film', 'src/render/film', 'src/render/film/sets', 'src/render/film/cast']) for (const f of hits(d)) expect(allowed, `${d}/${f}`).toContain(f);
});
