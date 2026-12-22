import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { castSound, cuesFor } from '../src/audio/cues';
import { DeckBus } from '../src/audio/decks';
import { MANIFEST } from '../src/audio/manifest';
import { MAX_VOICES, PRIO, Player, TALK_DUCK, admit, type Cue, type Prio, type Running } from '../src/audio/player';
import { CORE, Preloader } from '../src/audio/preload';
import { SoundCache, onset } from '../src/audio/sounds';
import { Speech, voiceKey } from '../src/audio/speech';
import { stepSound } from '../src/audio/steps';
import { ZoneWatch } from '../src/audio/zones';
import { GROUND } from '../src/contracts/ids';
import { Abilities } from '../src/sim/registry';

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const v = (prio: Prio, vol = 0.5, start = 0, name = `n${Math.random()}`): Running => ({ name, prio, vol, start });
const many = (n: number, prio: Prio) => Array.from({ length: n }, (_, i) => v(prio, 0.5, i));
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });

describe('Vorrang der Stimmen', () => {
  it('Beiwerk belegt nur einen Teil und lässt Platz für Wichtiges', () => {
    const run: Running[] = []; for (let i = 0; i < 50; i++) { const c = v(PRIO.back); if (admit(run, c) === true) run.push(c); } expect(run.length).toBeLessThan(MAX_VOICES / 2); expect(admit(run, v(PRIO.normal))).toBe(true); expect(admit(run, v(PRIO.key))).toBe(true);
  });
  it('ist alles belegt, weicht der unwichtigste Klang', () => {
    const run = [...many(6, PRIO.own), ...many(13, PRIO.normal), ...many(6, PRIO.back), v(PRIO.back, 0.1, 5, 'leise')]; expect(run).toHaveLength(MAX_VOICES);
    expect((admit(run, v(PRIO.key)) as Running).name).toBe('leise'); expect(admit(run, v(PRIO.back, 1))).toBe(false);
  });
  it('Warnung, eigener Treffer und Parade kommen immer durch', () => { for (const p of [PRIO.back, PRIO.normal, PRIO.own, PRIO.key]) expect(admit(many(MAX_VOICES, p), v(PRIO.key, 0.2))).not.toBe(false); });
  it('Beiwerk verdrängt nie Wichtigeres', () => { expect(admit([...many(MAX_VOICES, PRIO.own)], v(PRIO.normal, 9))).toBe(false); });
  it('derselbe Klang stapelt sich höchstens viermal', () => { const run = [1, 2, 3, 4].map((t) => v(PRIO.own, 0.5, t, 'hit')); expect((admit(run, v(PRIO.own, 0.5, 9, 'hit')) as Running).start).toBe(1); expect(admit(run, v(PRIO.normal, 0.5, 9, 'hit'))).toBe(false); });
});

describe('Platz für die Sprechstimme', () => {
  /** folgt den Verbindungen von der Quelle zum Ausgang und multipliziert die Regler */
  const setup = () => {
    const srcs: any[] = [], out = { out: true }, gain = () => { const g: any = { gain: { value: 1, setTargetAtTime(v: number) { this.value = v; } }, connect: (n: any) => (g.next = n), disconnect() {} }; return g; };
    const ctx: any = { state: 'running', currentTime: 1, sampleRate: 8000, createGain: gain, createBuffer: (_c: number, n: number) => ({ duration: 1, getChannelData: () => new Float32Array(n) }), createBufferSource: () => { const s: any = { disconnect() {}, playbackRate: {}, connect: (n: any) => (s.next = n), start() {}, stop() {} }; srcs.push(s); return s; } };
    const p = new Player(ctx, out as any, '', () => 0), level = (name: string, prio: Prio) => { ctx.currentTime += 1; p.play({ name, vol: 1, prio }); let k = 1, n = srcs.at(-1).next.next; while (n !== out) { k *= n.gain.value; n = n.next; } return k; }; return { p, level };
  };
  it('senkt Beiwerk und Normales um 4 bis 6 dB, Eigenes, Warnung und Parade nicht', () => {
    const { p, level } = setup(), db = 20 * Math.log10(TALK_DUCK); expect(db).toBeLessThan(-4); expect(db).toBeGreaterThan(-6); expect(level('step', PRIO.back)).toBe(1);
    p.talk(true); expect(level('step', PRIO.back)).toBeCloseTo(TALK_DUCK); expect(level('slam', PRIO.normal)).toBeCloseTo(TALK_DUCK); expect(level('hit', PRIO.own)).toBe(1); expect(level('warn', PRIO.key)).toBe(1); expect(level('parry', PRIO.key)).toBe(1); expect(level('step', PRIO.back)).toBeCloseTo(TALK_DUCK);
    p.talk(false); expect(level('step', PRIO.back)).toBe(1);
  });
});

describe('Nichts bleibt am Bus hängen', () => {
  it('nach dem Abspielen ist jeder Knoten des Klangs abgehängt, auch das Panorama', () => {
    const wired = new Set<object>(), srcs: any[] = [], node = (o: object = {}) => { const n: any = { gain: { value: 1, setTargetAtTime() {} }, pan: { value: 0 }, connect: (to: any) => { wired.add(n); return to; }, disconnect: () => { wired.delete(n); }, ...o }; return n; };
    const ctx: any = { state: 'running', currentTime: 1, sampleRate: 8000, createGain: () => node(), createStereoPanner: () => node(), createBuffer: (_c: number, n: number) => ({ duration: 1, getChannelData: () => new Float32Array(n) }), createBufferSource: () => { const s = node({ playbackRate: {}, start() {}, stop() {} }); srcs.push(s); return s; } };
    const p = new Player(ctx, node(), '', () => 0), idle = wired.size;
    for (let i = 0; i < 20; i++) { ctx.currentTime += 1; p.play({ name: 'slam', vol: 1, prio: PRIO.normal, at: { x: 5, z: -3 } }); expect(wired.size).toBeGreaterThan(idle + 2); srcs.at(-1).onended(); }
    expect(srcs).toHaveLength(20); expect(wired.size).toBe(idle);
  });
});

describe('Vorladen und Speicher', () => {
  const cache = (o: { sec?: number; max?: number } = {}) => {
    const asked: string[] = [], open: (() => void)[] = []; vi.stubGlobal('fetch', (u: string) => new Promise((r) => { asked.push(u); open.push(() => r({ ok: true, status: 200, arrayBuffer: async () => u })); }));
    const c = new SoundCache('', { decodeAudioData: async () => ({ length: (o.sec ?? 1) * 1000, numberOfChannels: 1, sampleRate: 1000, getChannelData: () => new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5]) }) } as any, Infinity, o.max); return { c, asked, open };
  };
  const drain = async (p: Preloader, open: (() => void)[]) => { for (let i = 0; i < 400 && p.pending; i++) { p.pump(); open.splice(0).forEach((f) => f()); await flush(); } };
  it('lädt höchstens zwei zugleich, in der gewünschten Reihenfolge und nichts doppelt', async () => {
    const { c, asked, open } = cache(), p = new Preloader(c); p.want('a', () => CORE); p.pump(); p.pump(); expect(asked).toEqual([MANIFEST.sfx[CORE[0]!]![0], CORE.flatMap((n) => MANIFEST.sfx[n]!)[1]]);
    await drain(p, open); expect(asked).toHaveLength(new Set(CORE.flatMap((n) => MANIFEST.sfx[n]!)).size); p.want('a', () => { throw new Error('gleicher Schlüssel'); }); p.want('b', () => CORE); await drain(p, open); expect(new Set(asked).size).toBe(asked.length);
  });
  it('gibt bei vollem Speicher die am längsten unbenutzte Datei frei', async () => {
    const { c, open } = cache({ max: 3 * 4000 }); const get = async (f: string) => { const p = c.load(f); open.splice(0).forEach((x) => x()); await p; }; for (const f of ['a', 'b', 'c']) await get(f); expect(c.bytes).toBe(12000); c.get('a'); await get('d'); expect(['a', 'b', 'c', 'd'].map((f) => c.has(f))).toEqual([true, false, true, true]); expect(c.bytes).toBe(12000);
  });
  it('behält eine einzelne übergroße Datei und überspringt den MP3-Vorlauf', async () => { const { c, open } = cache({ sec: 9, max: 100 }); const p = c.load('x'); open.splice(0).forEach((f) => f()); const b = (await p)!; expect(c.has('x')).toBe(true); expect(onset(b)).toBeCloseTo(0.008, 3); });
});

describe('Ereignisse zu Klängen', () => {
  const act = (id: number, o: any = {}) => ({ id, kind: 'enemy', defId: 'lost', x: 1, z: 1, boss: null, ...o }), g = (...a: any[]) => ({ localId: 1, state: { actors: [{ id: 1, kind: 'player', defId: 'guardian', x: 0, z: 0 }, ...a] } }) as unknown as GameSession;
  const cues = (e: any, s: GameSession) => { const l: Cue[] = []; cuesFor(e as SimEvent, s, (c) => l.push(c)); return l; }, names = (e: any, s: GameSession) => cues(e, s).map((c) => c.name);
  const hit = { type: 'hit', srcId: 2, dstId: 1, x: 0, z: 0, amount: 5, element: 'physical' };
  it('eigener Treffer, Parade und Warnung haben höchsten Vorrang', () => {
    expect(cues(hit, g(act(2)))).toMatchObject([{ name: 'hurt', prio: PRIO.key }]); expect(cues({ type: 'parry', srcId: 1, dstId: 2, x: 0, z: 0 }, g(act(2)))[0]).toMatchObject({ name: 'parry', prio: PRIO.key });
    const d = Abilities.all().find((a) => a.slot === 'enemy' && a.unblockable)!; expect(cues({ type: 'cast', actorId: 2, ability: d.id, phase: 'windup' }, g(act(2)))).toMatchObject([{ name: 'warn', prio: PRIO.key }, { name: 'en_lost_attack' }]);
  });
  it('Gegner klagen je Familie, Puppen und Beschwörungen nicht', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); expect(names({ ...hit, srcId: 1, dstId: 2 }, g(act(2)))).toEqual(['hit', 'en_lost_hurt']); expect(names({ ...hit, srcId: 1, dstId: 2 }, g(act(2, { defId: 'training_dummy' })))).toEqual(['hit']); vi.restoreAllMocks();
    const death = { type: 'death', actorId: 2, kind: 'enemy', defId: 'colossus', x: 0, z: 0, boss: false }; expect(names(death, g())).toEqual(['en_giant_death']); expect(names({ ...death, kind: 'summon', defId: 'spirit_guard' }, g())).toEqual(['death']); expect(names({ ...death, boss: true, defId: 'ash_tyrant' }, g())).toEqual(['boss_ash_tyrant_death']);
  });
  it('leichte Hiebe klingen nach der Waffe, Verwandtes teilt sich eine Datei', () => {
    const of = (id: string) => castSound(Abilities.get(id)).name; expect(of('hammer_l1')).toBe('wp_hammer'); expect(of('cursedbook_l2')).toBe('wp_cursedbook'); expect(of('hs_stampede')).toBe('ab_hs_charge'); expect(of('hs_charge')).toBe('ab_hs_charge'); expect(of('eh_echo_guardian')).toBe('ab_fg_wave');
  });
  it('Effekte: eigener Klang, Zerbrochenes, Geschosse nach Element', () => { const fx = (n: string, element = 'fire') => names({ type: 'fx', fx: n, x: 0, z: 0, r: 1, element }, g()); expect(fx('meteor_impact')).toEqual(['meteor_impact']); expect(fx('break_urn')).toEqual(['break_object']); expect(fx('impact_ice_bolt', 'ice')).toEqual(['imp_ice']); expect(fx('explosion')).toEqual(['imp_fire']); expect(fx('rune_on')).toEqual([]); });
  it('Beute klingt nach Seltenheit', () => { const n = (rarity: string) => names({ type: 'pickup', playerId: 1, kind: 'item', item: { rarity } }, g())[0]; expect(['common', 'rare', 'epic', 'legendary', 'mythic'].map(n)).toEqual(['item', 'item_rare', 'item_epic', 'legendary', 'item_mythic']); });
  it('Schritte folgen dem Boden', () => { const map = { w: 2, ground: new Uint8Array([GROUND.grass, GROUND.shallow, GROUND.ember, GROUND.wood]) }; expect([[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]].map(([x, z]) => stepSound(map, x!, z!))).toEqual(['step_grass', 'step_water', 'step_ash', 'step_wood']); expect(stepSound(undefined, 0, 0)).toBe('step'); });
});

describe('Verzögerte Einschläge', () => {
  const zone = (t: number, o: any = {}) => ({ id: 1, look: 'ash_meteor', x: 3, z: 4, t, arm: 1, ...o }), run = (...f: [number, any[]][]) => { const w = new ZoneWatch(), l: string[] = []; for (const [time, zones] of f) w.update({ time, zones }, (c) => l.push(c.name)); return l; };
  it('einmal beim Scharfwerden', () => { expect(run([0, [zone(0.5)]], [0.5, [zone(0.95)]], [0.6, [zone(1.05)]], [0.7, [zone(1.15)]])).toEqual(['meteor_impact']); });
  it('auch wenn die Zone im selben Schritt verschwindet', () => { expect(run([1, [zone(0.99)]], [1.02, []])).toEqual(['meteor_impact']); });
  it('nicht bei Abbruch, unbekannter Zone oder schon scharfer Zone', () => { expect(run([0, [zone(0.2)]], [0.02, []])).toEqual([]); expect(run([0, [zone(0.9, { look: 'fire_pool' })]], [0.2, [zone(1.1, { look: 'fire_pool' })]])).toEqual([]); expect(run([0, [zone(2)]], [0.1, [zone(2.1)]])).toEqual([]); });
});

describe('Stimmen', () => {
  const setup = () => {
    const played: { f: string; src: any }[] = [], ctx: any = { currentTime: 1, createGain: () => ({ gain: { value: 1, setTargetAtTime() {} }, connect: (n: any) => n, disconnect() {} }), decodeAudioData: async (f: string) => ({ f }), createBufferSource() { const s: any = { disconnect() {}, connect: (n: any) => n, stopAt: 0, start() { played.push({ f: s.buffer.f, src: s }); }, stop(t: number) { s.stopAt = t; } }; return s; } };
    vi.stubGlobal('fetch', async (u: string) => ({ ok: true, status: 200, arrayBuffer: async () => u })); for (const t of ['A', 'B', 'Z']) MANIFEST.voice[voiceKey(t)] = t; return { s: new Speech(ctx, {} as any, ''), played, ctx };
  };
  it('Weiterklicken blendet kurz aus statt abzuhacken', async () => { const { s, played, ctx } = setup(); s.say('A', 'd'); await flush(); s.say('B', 'e'); await flush(); expect(played.map((p) => p.f)).toEqual(['A', 'B']); expect(played[0]!.src.stopAt).toBeGreaterThan(ctx.currentTime); expect(played[0]!.src.stopAt).toBeLessThan(ctx.currentTime + 0.15); });
  it('Zurufe stören weder Gespräch noch laufenden Zuruf, nur der Boss fällt Begleitern ins Wort', async () => {
    const { s, played } = setup(); s.say('A', 'd'); await flush(); s.call('Z', 1, true); await flush(); expect(played).toHaveLength(1); s.stop(); s.call('B', 1, false); await flush(); s.call('Z', 1, false); await flush(); expect(played.map((p) => p.f)).toEqual(['A', 'B']); s.call('Z', 1, true); await flush(); expect(played.map((p) => p.f)).toEqual(['A', 'B', 'Z']); expect(s.active).toBe(true); played[2]!.src.onended(); expect(s.active).toBe(false);
  });
  it('dieselbe Zeile wiederholt sich nicht nach jedem Kauf, später aber schon', async () => { const { s, played, ctx } = setup(); s.say('A', 'd1'); await flush(); s.stop(); s.say('A', 'd2'); await flush(); expect(played).toHaveLength(1); ctx.currentTime += 60; s.say('A', 'd3'); await flush(); expect(played).toHaveLength(2); });
  it('ein zu spät geladener Zuruf entfällt', async () => { const { s, played, ctx } = setup(); s.call('Z', 1, true); ctx.currentTime += 9; await flush(); expect(played).toHaveLength(0); s.call('Z', 1, false); await flush(); expect(played).toHaveLength(1); });
});

describe('Schleifennaht der Umgebung', () => {
  const setup = (blend: number) => {
    const els: any[] = []; vi.stubGlobal('window', { Audio: class { url = ''; paused = true; ended = false; loop = false; readyState = 4; currentTime = 0; duration = 25; get src() { return this.url; } set src(s: string) { this.url = s; this.currentTime = 0; this.ended = false; } constructor(s: string) { this.src = s; els.push(this); } addEventListener() {} async play() { this.paused = false; } pause() { this.paused = true; } } }); vi.stubGlobal('document', { hidden: false });
    const gains: any[] = [], n = () => { const g = { gain: { value: 1 }, connect: (x: any) => x }; return g; }; const bus = new DeckBus({ state: 'running', createGain: () => { const g = n(); gains.push(g); return g; }, createMediaElementSource: n } as any, {} as any, '', blend); return { bus, els, gains };
  };
  const live = (els: any[]) => els.filter((e) => !e.paused && e.src === 'w.mp3');
  it('das zweite Element übernimmt vor dem Ende, beide zusammen bleiben gleich laut', async () => {
    const { bus, els, gains } = setup(2.5), step = (t: number) => { for (const e of live(els)) { e.currentTime += t; if (e.currentTime >= e.duration) { e.ended = true; e.paused = true; } } bus.want('w.mp3', true, 1, t); };
    bus.want('w.mp3', true, 1, 0.1); await flush(); for (let i = 0; i < 230; i++) step(0.1); expect(live(els).length).toBe(2); let low = 9;
    for (let i = 0; i < 20; i++) { await flush(); step(0.1); low = Math.min(low, Math.hypot(gains[0].gain.value, gains[1].gain.value)); } expect(low).toBeGreaterThan(0.9); for (let i = 0; i < 10; i++) step(0.1); expect(live(els).length).toBe(1); expect(live(els)[0]).toBe(els[1]);
    for (let i = 0; i < 450; i++) { step(0.1); await flush(); } expect(live(els).length).toBeGreaterThanOrEqual(1); bus.want(undefined, true, 1, 0.1); for (let i = 0; i < 60; i++) bus.want(undefined, true, 1, 0.1); expect(live(els)).toEqual([]);
  });
  it('Musik läuft weiter über el.loop', async () => { const { bus, els } = setup(0); bus.want('w.mp3', true, 1, 0.1); await flush(); els[0].currentTime = 24; bus.want('w.mp3', true, 1, 0.1); expect(live(els)).toHaveLength(1); expect(els[0].loop).toBe(true); });
});
