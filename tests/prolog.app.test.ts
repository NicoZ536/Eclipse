import { charts } from '../src/app/charts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { CLASS_IDS } from '../src/contracts/ids';
import { idleFilm, type FilmApi, type FilmEnd, type FilmPlay } from '../src/contracts/film';
import { newCharacter, newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { theDeck } from '../src/film/deck';
import { completeProlog, prologState } from '../src/meta/prolog';
import { PROLOG_RESOURCES, foundId } from '../src/data/prolog/reward';
import { repairProfile } from '../src/meta/saving/repair';
import { DialogHandlers } from '../src/sim/registry';
import { emptyInput } from '../src/sim/World';
import { upgradeStepCost } from '../src/meta/inventory';
import { openTalk, openVision } from '../src/sim/world/talk';
import { STEPS } from '../src/sim/world/prolog/steps';
import { flowOf } from '../src/sim/world/prolog/flow';
import { RoomWorld } from '../server/rooms/RoomWorld';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear(); vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'https://spiel.example', pathname: '/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', () => {}); vi.stubGlobal('document', { addEventListener: () => {}, querySelectorAll: () => [], hidden: false });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
const { App } = await import('../src/app/App');
const calm = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((ok) => setTimeout(ok, 0)); };
/** Film, den der Test selbst zu Ende bringt */
class Reel implements FilmApi {
  playing: FilmApi['playing'] = null; seen: string[] = []; how: FilmPlay = {}; private done: ((e: FilmEnd) => void) | null = null;
  prepare() {} play(id: 'kette' | 'laterne', _c: unknown, how: FilmPlay = {}) { this.playing = id; this.seen.push(id); this.how = how; return new Promise<FilmEnd>((ok) => { this.done = ok; }); }
  end(e: FilmEnd = 'done') { this.playing = null; this.done?.(e); this.done = null; } stop() { this.end('skipped'); }
}
function make(film: FilmApi | null = idleFilm(), profile = newProfile()): any {
  const n = () => {}, st = createSaveStore([]), saves: any[] = []; st.save = async (p) => void saves.push(structuredClone(p));
  const a: any = new App(profile, st, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality, onLost: n } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, undefined, undefined, film); a.saves = saves; a.toasts = []; a.on('toast', (t: any) => a.toasts.push(t.text)); return a;
}
const fresh = (cls = 'guardian', film: FilmApi | null = idleFilm()) => { const a = make(film); a.createCharacter('Neu', cls); return a; };
const scene = (a: any) => a.session?.map.scene ?? a.session?.map.regionId;
const win = async (a: any) => { a.session.world.endRun(true); for (let i = 0; i < 80; i++) a.frame(1 / 60); await calm(); };

describe('Der Anfang: Ablauf', () => {
  it('kurz vor dem Ende des Films tut die Zuflucht dahinter ihren ersten Schritt und probt ihr Bild, je Bild ein Teil; vorher und nach dem Überspringen nicht', async () => {
    const film = new Reel(), a = fresh('guardian', film), did: string[] = [], deck = { rolling: true, clock: { t: 0 }, script: { handover: 10 } } as any; a.render.rehearse = function* () { try { for (let i = 0; i < 3; i++) { did.push(`Teil ${i}`); yield; } } finally { did.push('aus'); } }; a.render.raiseLevel = function* () {};
    a.setOut(); await calm(); film.end('skipped'); await calm(); await win(a); await calm(); expect(film.playing).toBe('laterne'); await calm(); expect(a.standby).toBeTruthy(); theDeck.now = deck;
    try {
      deck.clock.t = 5; for (let i = 0; i < 5; i++) a.frame(1 / 60); expect(did).toEqual([]); deck.clock.t = 9.2; a.frame(1 / 60); expect(did, 'erst der Schritt der Welt').toEqual([]); a.frame(1 / 60); expect(did).toEqual(['Teil 0']); a.frame(1 / 60); expect(did).toEqual(['Teil 0', 'Teil 1']);
      film.how.handover!(); expect(did, 'der Schnitt wartet nicht auf die Probe').toEqual(['Teil 0', 'Teil 1', 'aus']); expect([a.screen, a.standby, scene(a)]).toEqual(['game', null, 'hub']); expect(a.session.state.tick).toBe(1); a.frame(1 / 60); expect(a.session.state.tick).toBeGreaterThan(1);
    } finally { theDeck.now = null; }
  });
  it('ein älterer Stand ohne Merker geht ans Feuer: Was dabei vermerkt wird, ist sofort gespeichert', () => {
    // Ungesichert sähe es nach der ersten gemeinsamen Mission aus wie ein eigener, abweichender Stand, und das Spiel fragte, welcher gelten soll.
    for (const runs of [0, 5]) { const a = fresh('shade'); a.profile.story.flags = {}; a.character.stats.runs = runs; a.touch(); a.save(); const n = a.saves.length, flag = runs ? 'prolog_done' : 'prolog_open'; a.enterHub(); expect(a.profile.story.flags[flag]).toBe(1); expect(a.saves.length).toBeGreaterThan(n); expect(a.saves.at(-1).story.flags[flag]).toBe(1); }
  });
  it('hinter dem Titel entstehen die Requisiten des Gebiets, in das es zuerst geht', () => {
    const packs = vi.spyOn(charts, 'packOf').mockReturnValue(new ArrayBuffer(0)); // ihre Karten liegen schon bereit
    const jobs: any[] = [], look = (a: any) => { a.render.perf = { tier: 'high' }; a.props = { focus() {}, has: () => false, off: false, busy: false, build: (j: any) => jobs.push(j.spec) }; a.scoutIn = 0.01; a.frame(1 / 60); };
    look(make()); look(fresh()); expect(jobs.map((s) => [s.regionId, s.scene])).toEqual([['woods', 'prolog'], ['woods', 'prolog']]); // auch ohne Wanderer: Er beginnt mit der Mission
    const a = fresh(); completeProlog(a.profile, a.character); look(a); expect([jobs[2].regionId, jobs[2].scene]).toEqual(['hub', undefined]); packs.mockRestore();
  });
  it('neuer Wanderer: Mission, dann mit Lohn ans Feuer, wo Reesa ihn anspricht', async () => {
    for (const cls of CLASS_IDS) {
      const a = fresh(cls); a.setOut(); await calm(); expect(scene(a)).toBe('prolog'); expect(a.prolog.active).toBe(true); expect(a.session.state.actors.find((x: any) => x.kind === 'companion').defId).toBe(cls === 'guardian' ? 'c_arcanist' : 'c_guardian');
      await win(a); expect(scene(a)).toBe('hub'); expect(a.screen).toBe('game'); const c = a.character; expect([c.level, c.xp, c.talentPoints > 0, c.attributePoints > 0]).toEqual([2, 0, true, true]); expect(c.inventory.map((i: any) => i.uid)).toEqual([foundId(cls as any)]); expect(a.profile.resources.gold).toBe(PROLOG_RESOURCES.gold); expect(c.stats.runs).toBe(0); expect(a.settings.companion).toBe(cls === 'guardian' ? 'c_arcanist' : 'c_guardian');
      const talks: any[] = []; a.on('dialog', (d: any) => talks.push(d)); for (let i = 0; i < 200; i++) a.frame(1 / 60); expect(talks[0].speaker).toBe('Reesa'); a.setOut(); await calm(); expect(scene(a)).toBe('hub');
    }
  });
  it('ohne Film im Konstruktor beginnt jeder am Feuer', () => { const a = fresh('shade', null); a.setOut(); expect(scene(a)).toBe('hub'); });
  it('der Film deckt den Aufbau, die Übergabe wechselt in die Welt, erst danach endet er', async () => {
    const reel = new Reel(), a = fresh('arcanist', reel); a.setOut(); expect(a.screen).toBe('film'); expect(a.session).toBeNull(); await calm(); await reel.how.next; expect(a.session).toBeNull(); a.frame(0.016);
    reel.how.handover!(); expect(scene(a)).toBe('prolog'); expect(a.screen).toBe('game'); reel.end(); await calm(); expect(scene(a)).toBe('prolog'); const s = a.session; await win(a); expect(reel.seen).toEqual(['kette', 'laterne']); expect(a.screen).toBe('film'); expect(a.session).toBe(s); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); expect(scene(a)).toBe('hub');
  });
  it.each(['skipped', 'failed'] as const)('endet der Film ohne Übergabe (%s), geht es trotzdem weiter', async (end) => { const reel = new Reel(), a = fresh('shade', reel); a.setOut(); reel.end(end); await calm(12); expect(scene(a)).toBe('prolog'); expect(a.screen).toBe('game'); });
  it('Überspringen gibt denselben Lohn', async () => {
    const a = fresh('soulcaller'); a.setOut(); await calm(); a.prolog.skip(); await calm(); expect(scene(a)).toBe('hub'); const b = fresh('soulcaller'); b.setOut(); await calm(); await win(b); const view = (x: any) => [x.character.level, x.character.xp, x.profile.resources, x.character.inventory, x.profile.story.flags.prolog_done]; expect(view(a)).toEqual(view(b));
  });
});

describe('Der Anfang: Unterbrechungen', () => {
  it('Titel und Neustart: weiter am letzten Rastpunkt, ohne Abrechnung', async () => {
    const reel = new Reel(), a = fresh('guardian', reel); a.setOut(); await calm(); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); a.session.state.run.prolog.rest = 2; a.frame(0.016); a.quitToTitle(); expect(a.screen).toBe('title'); expect(a.summary).toBeNull(); expect(a.character.stats.runs).toBe(0);
    const saved = structuredClone(a.saves.at(-1)); expect(saved.openRun).toBeUndefined(); expect(saved.story.flags.prolog_rest).toBe(2); expect(saved.story.flags.prolog_done).toBeUndefined();
    const again = new Reel(), b = make(again, saved); b.setOut(); await calm(); expect(again.seen).toEqual([]); expect(scene(b)).toBe('prolog'); expect(b.session.state.run.prolog.rest).toBe(2); expect(STEPS[flowOf(b.session.world).i]!.rest).toBe(2); await win(b); again.end(); await calm(); expect(b.character.level).toBe(2);
  });
  it('schließt jemand die Seite nach dem Schluss, ist der Lohn schon sicher und kommt nur einmal', async () => { const a = fresh(); a.setOut(); await calm(); a.session.world.endRun(true); a.frame(0.016); const saved = structuredClone(a.saves.at(-1)); expect(saved.story.flags.prolog_done).toBe(1); expect(saved.characters[0].inventory.length).toBe(1); const b = make(idleFilm(), saved); b.setOut(); await calm(); expect(scene(b)).toBe('hub'); expect(b.profile.resources.gold).toBe(PROLOG_RESOURCES.gold); });
  it('wer die gefundene Waffe schon trägt, bekommt keine zweite', async () => {
    const a = fresh('shade'), c = a.character; completeProlog(a.profile, c); const w = c.inventory.pop(); c.equipment.weapon = w; delete a.profile.story.flags.prolog_done; completeProlog(a.profile, c); expect(c.inventory).toEqual([]);
  });
  /** Zusage zu einer Einladung in eine laufende Mission; der Server ist gestellt */
  const accept = async (a: any) => { a.upload = async () => ({ rev: 1 }); const then = vi.fn(); expect(a.follow('run', then)).toBe(true); await calm(12); expect(then).toHaveBeenCalledTimes(1); };
  it('Einladung während des Films: sofort weg, später wird der Anfang nur angeboten', async () => {
    const reel = new Reel(), a = fresh('arcanist', reel); a.setOut(); await calm(); await accept(a); expect(reel.playing).toBeNull(); expect(a.prolog.going).toBe(false); expect([scene(a), a.screen]).toEqual(['hub', 'game']);
    a.character.stats.runs = 1; const asked = vi.fn(), here = a.session; a.on('prologOffer', asked); a.setOut(); await calm(); expect(asked).toHaveBeenCalledTimes(1); expect(a.session).toBe(here); a.prolog.accept(); expect(reel.playing).toBe('kette'); await calm(); await reel.how.next; reel.how.handover!(); reel.end(); expect(scene(a)).toBe('prolog');
    const b = fresh('arcanist'); b.setOut(); await calm(); b.quitToTitle(); b.character.stats.runs = 1; b.on('prologOffer', () => b.prolog.decline()); b.setOut(); await calm(); expect(scene(b)).toBe('hub'); expect(b.character.level).toBe(2);
  });
  it('Einladung während der Mission: Die Welt schließt, der Rastpunkt bleibt', async () => { const a = fresh('shade'); a.setOut(); await calm(); a.session.state.run.prolog.rest = 1; a.frame(0.016); await accept(a); expect(scene(a)).toBe('hub'); expect(a.summary).toBeNull(); expect(a.character.stats.runs).toBe(0); expect(a.profile.story.flags.prolog_rest).toBe(1); });
  it('nur in die Gruppe zu kommen unterbricht weder Film noch Mission', async () => { const reel = new Reel(), a = fresh('shade', reel), then = vi.fn(); a.setOut(); await calm(); a.follow('party', then); expect(then).toHaveBeenCalled(); expect(reel.playing).toBe('kette'); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); a.follow('party', then); expect(scene(a)).toBe('prolog'); });
  it('wer als Neuer gleich einer Einladung folgt, bekommt den Anfang später angeboten', async () => { const a = fresh('shade'), asked = vi.fn(); a.on('prologOffer', asked); a.enterHub(); await calm(); a.character.stats.runs = 2; a.quitToTitle(); a.setOut(); await calm(); expect(asked).toHaveBeenCalledTimes(1); });
  it('die erste Mission bleibt beim Spieler: Andere erfahren davon nichts, der Server bekommt sie nie', async () => {
    const a = fresh('guardian'); a.setOut(); await calm(); expect(a.whereabouts()).toMatchObject({ where: 'menu' }); a.offered('ticket'); expect(a.hand).toBeNull(); expect(a.openRun()).toBeNull(); a.prolog.skip(); await calm(); expect(a.whereabouts()).toMatchObject({ where: 'hub' });
  });
  it('Film noch einmal ansehen führt dorthin zurück, wo man war; die Mission lässt sich ohne Lohn wiederholen', async () => {
    const reel = new Reel(), a = fresh('shade', reel); completeProlog(a.profile, a.character); a.setOut(); await calm(); expect(scene(a)).toBe('hub'); const s = a.session, before = structuredClone([a.profile.resources, a.character.inventory, a.character.level]);
    openVision(s.world, s.localId); const d = s.world.events.find((e: any) => e.type === 'dialog'); expect(d).toBeDefined(); DialogHandlers.get('story_begin')(s.world, s.localId, 'film', {}); a.frame(1 / 30); expect(reel.playing).toBe('kette'); expect(a.screen).toBe('film'); reel.end(); await calm(); expect(a.screen).toBe('game'); expect(a.session).toBe(s);
    DialogHandlers.get('story_begin')(s.world, s.localId, 'prolog', {}); a.frame(1 / 30); await calm(); expect(scene(a)).toBe('prolog'); await win(a); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); expect(scene(a)).toBe('hub'); expect([a.profile.resources, a.character.inventory, a.character.level]).toEqual(before);
  });
});

describe('Der Anfang: Anschluss in der Zuflucht', () => {
  it('Reesa, Talla, Brannoc und das Portal der Reihe nach; die Gespräche münden in Punkte und Schmiede', async () => {
    const a = fresh('arcanist'); a.setOut(); await calm(); a.prolog.skip(); await calm(); const panels: string[] = [], who: string[] = []; let d: any = null; a.on('dialog', (x: any) => { d = x; who.push(x.speaker); }); a.on('panel', (x: string) => panels.push(x));
    const run = (n: number) => { for (let i = 0; i < n; i++) a.frame(1 / 60); }, goal = () => a.session.state.run.objective, chat = () => { for (let i = 0; i < 12 && d; i++) { const x = d; d = null; a.command({ cmd: 'dialog', dialogId: x.id, option: x.options[0].id }); run(5); } run(60); };
    run(130); expect(who[0]).toBe('Reesa'); expect(goal()).toMatch(/Reesa/); chat(); expect(goal()).toMatch(/Talla/); expect(panels).toEqual([]);
    openTalk(a.session.world, a.session.localId, 'talla'); run(5); chat(); expect(panels).toEqual(['character']); expect(goal()).toMatch(/Brannoc/); openTalk(a.session.world, a.session.localId, 'brannoc'); run(5); chat(); expect(panels).toEqual(['character', 'smithy']); expect(goal()).toMatch(/Portal/);
  });
  it('der Lohn reicht, um die gefundene Waffe zu verstärken', () => { for (const cls of CLASS_IDS) { const p = newProfile(), c = newCharacter('N', cls); completeProlog(p, c); for (const n of [1, 2]) for (const [k, v] of Object.entries(upgradeStepCost(c.inventory[0]!, n))) expect((p.resources as any)[k] -= v!, `${cls} ${n} ${k}`).toBeGreaterThanOrEqual(0); } });
});

describe('Der Anfang: Spielstände', () => {
  it('Fortschritt gilt still als fertig, nichts sonst ändert sich', async () => {
    for (const touch of [(p: any) => { p.characters[0].stats.runs = 3; }, (p: any) => { p.characters[0].level = 5; }, (p: any) => { p.story.bosses.hollow_stag = { wanderer: 1 }; }, (p: any) => { p.hub.buildings.smithy = 1; }]) {
      const p: any = newProfile(); p.characters.push(newCharacter('Alt', 'guardian')); p.activeCharacter = p.characters[0].id; touch(p); const want = structuredClone(p); want.story.flags.prolog_done = 1; expect(prologState(p)).toBe('none'); expect(p).toEqual(want);
    }
    const p = newProfile(); p.characters.push(newCharacter('Alt', 'guardian')); p.activeCharacter = p.characters[0]!.id; expect(prologState(p)).toBe('new'); // angelegt, aber nie losgezogen
  });
  it('jedes neue Spiel beginnt mit Film und Mission, auch wenn das Konto beides kennt', async () => {
    const reel = new Reel(), a = fresh('guardian', reel); a.setOut(); await calm(); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); a.prolog.skip(); await calm(); expect(scene(a)).toBe('hub'); const first = a.character.id, gold = a.profile.resources.gold; expect(gold).toBeGreaterThan(0);
    a.createCharacter('Zwei', 'guardian'); expect(a.profile.resources.gold).toBe(0); a.setOut(); await calm(); expect(reel.seen).toEqual(['kette', 'kette']); await reel.how.next; reel.how.handover!(); reel.end(); await calm(); expect(scene(a)).toBe('prolog'); expect(a.character.level).toBe(1); a.session.state.run.prolog.rest = 2; a.frame(0.016); a.quitToTitle();
    a.selectCharacter(first); expect(a.profile.resources.gold).toBe(gold); expect(a.profile.story.flags.prolog_rest).toBeUndefined(); a.setOut(); await calm(); expect(scene(a)).toBe('hub'); a.quitToTitle();
    a.selectCharacter(a.profile.characters[1].id); a.setOut(); await calm(); expect(reel.seen).toEqual(['kette', 'kette']); expect(a.session.state.run.prolog.rest).toBe(2); a.prolog.skip(); await calm(); expect(scene(a)).toBe('hub');
    // beide tragen dieselbe gefundene Waffe: Das Prüfen beim Laden lässt sie in jeder Welt, wie sie ist
    const r = repairProfile(JSON.parse(JSON.stringify(a.profile))); expect(r.issues).toEqual([]); expect(r.profile.characters.map((c) => c.inventory.map((i) => i.uid))).toEqual([[foundId('guardian')], [foundId('guardian')]]);
  });
  it('wer als neuer Wanderer zuerst im Raum spielte, bekommt den Anfang danach angeboten', async () => { const a = fresh('shade'), asked = vi.fn(); a.on('prologOffer', asked); a.character.stats.runs = 1; a.setOut(); await calm(); expect(asked).toHaveBeenCalledTimes(1); a.prolog.accept(); await calm(); expect(scene(a)).toBe('prolog'); });
  it('die Prüfung des Spielstands lässt Merker und Lohn unverändert durch', () => { for (const cls of CLASS_IDS) { const p = newProfile(), c = newCharacter('N', cls); p.characters.push(c); p.activeCharacter = c.id; p.story.flags.prolog_rest = 3; completeProlog(p, c); p.story.flags.film_seen = 1; const r: any = repairProfile(structuredClone(p)); expect(r.profile ?? r).toEqual(p); } });
  it('gemeinsame Missionen lehnen die Szene ab', () => { expect(() => new RoomWorld(1, { regionId: 'woods', seed: 1, difficulty: 'wanderer', buildings: newProfile().hub.buildings, scene: 'prolog' })).toThrow(/allein/); });
});
