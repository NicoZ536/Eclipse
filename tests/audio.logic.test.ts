import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { SimEvent } from '../src/contracts/sim';
import { Combat } from '../src/audio/combat';
import { lightSound } from '../src/audio/kits';
import { worldCues } from '../src/audio/worldCues';
import { DeckBus } from '../src/audio/decks';
import { MANIFEST } from '../src/audio/manifest';
import { Bank } from '../src/audio/bank';
import { PRIO, type Cue, type Desk, type Scene } from '../src/audio/desk';
import { CORE, Preloader, RARE } from '../src/audio/preload';
import { Player } from '../src/audio/player';
import { SoundCache, onset } from '../src/audio/sounds';
import { ALERT, Mixer } from '../src/audio/mixer';
import { GAP, NEAREST, Utter, peopleFor, personOf, takesOf } from '../src/audio/utter';
import { stepSound } from '../src/audio/steps';
import { ZoneWatch } from '../src/audio/zones';
import { WorldMood } from '../src/audio/mood';
import { BOSS_IDS, GROUND, MINI_BOSS_IDS, STORY_BOSSES } from '../src/contracts/ids';
import { Abilities } from '../src/sim/registry';

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
beforeEach(() => { vi.spyOn(console, 'warn').mockImplementation(() => {}); });

describe('Nichts bleibt am Bus hängen', () => {
  it('nach dem Abspielen ist jeder Knoten des Klangs abgehängt, auch Quelle, Hallzubringer und Panorama', () => {
    const wired = new Set<object>(), srcs: any[] = [], param = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), node = (o: object = {}) => { const n: any = { gain: param(), pan: param(), frequency: param(), Q: param(), connect: (to: any) => { wired.add(n); return to; }, disconnect: () => { wired.delete(n); }, ...o }; return n; };
    const ctx: any = { state: 'running', currentTime: 1, sampleRate: 8000, createGain: () => node(), createStereoPanner: () => node(), createBiquadFilter: () => node(), createBufferSource: () => { const s = node({ playbackRate: param(), start() {}, stop() {} }); srcs.push(s); return s; } }, data = new Float32Array(8000).fill(0.5);
    const p = new Player(ctx, { input: () => node(), hall: node(), wet: () => 0.1 } as any, { has: () => true, pick: () => ({ take: 0, buffer: { duration: 1, length: 8000, sampleRate: 8000, numberOfChannels: 1, getChannelData: () => data } }) } as any, () => 0);
    for (let i = 0; i < 20; i++) { ctx.currentTime += 1; expect(p.play({ name: 'slam', bus: 'foe', prio: PRIO.normal, at: { x: 5, z: -3 } })).toBe(true); expect(wired.size).toBeGreaterThan(3); srcs.at(-1).onended(); expect(wired.size).toBe(0); }
    expect(srcs).toHaveLength(20); expect(p.active).toHaveLength(0);
  });
  it('auch ein Laut löst seinen Weg zum Hall, ob ausgeklungen oder weitergeklickt', async () => {
    const wired = new Set<object>(), srcs: any[] = [], node = (o: object = {}) => { const p = () => ({ value: 1, setTargetAtTime() {} }), n: any = { gain: p(), delayTime: p(), pan: p(), frequency: p(), Q: p(), playbackRate: p(), connect: (to: any) => { wired.add(n); return to; }, disconnect: () => { wired.delete(n); }, ...o }; return n; };
    vi.stubGlobal('fetch', async (u: string) => ({ ok: true, status: 200, arrayBuffer: async () => u })); const ctx: any = { currentTime: 1, createGain: () => node(), createDelay: () => node(), createStereoPanner: () => node(), createBiquadFilter: () => node(), decodeAudioData: async (f: string) => ({ f }), createBufferSource: () => { const s = node({ start() {}, stop() {} }); srcs.push(s); return s; } }, u = new Utter(ctx, node(), '', node());
    for (let i = 0; i < 6; i++) { if (i % 3 === 2) { u.close(); u.call('hollow_stag', 'threat', { x: 9, z: 9 }, true); } else u.say('veyra', 'neutral', `A${i}`, `d${i}`); await flush(); expect(srcs).toHaveLength(i + 1); expect(wired.size).toBeGreaterThan(3); if (i % 2) u.stop(); srcs.at(-1).onended(); expect(wired.size).toBe(0); ctx.currentTime += 60; }
  });
});

describe('Vorrang der Warnzeichen', () => {
  it('nur Warnzeichen, die mir gelten, öffnen die Lücke, und zwar zu ihrem Einsatz', () => {
    const param = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), node = (o: object = {}) => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {}, ...o }), at: number[] = [];
    const ctx: any = { state: 'running', currentTime: 1, sampleRate: 8000, createGain: () => node(), createStereoPanner: () => node(), createBiquadFilter: () => node(), createBufferSource: () => node() }, data = new Float32Array(1600).fill(0.5);
    const p = new Player(ctx, { input: () => node(), hall: node(), wet: () => 0, alert: (t: number) => at.push(t) } as any, { has: () => true, pick: () => ({ take: 0, buffer: { duration: 0.2, length: 1600, sampleRate: 8000, numberOfChannels: 1, getChannelData: () => data } }) } as any, () => 0), say = (o: object) => { ctx.currentTime += 1; return p.play({ name: 'dg_blade', bus: 'danger', prio: PRIO.key, limits: [], ...o } as any); };
    expect(say({ db: 0 })).toBe(true); expect(at).toEqual([2]); say({ db: -9 }); say({ name: 'by_sharp' }); say({ name: 'slam', bus: 'foe' }); expect(at).toHaveLength(1); say({ name: 'dg_blade_go', end: 0.6 }); expect(at[1]).toBeGreaterThan(6.3); expect(at[1]).toBeLessThan(6.6);
  });
  it('die Lücke ist schmal, trifft Gefahr nie und schließt erst nach dem letzten Zeichen', () => {
    const plan: [number, number][] = [], gap = () => ({ gain: { cancelScheduledValues: (t: number) => { while (plan.length && plan.at(-1)![1] >= t) plan.pop(); }, setTargetAtTime: (v: number, t: number) => plan.push([v, t]) } }), m = { alerted: 0, gaps: [gap(), { gain: { cancelScheduledValues() {}, setTargetAtTime() {} } }] };
    Mixer.prototype.alert.call(m as any, 5); Mixer.prototype.alert.call(m as any, 5.2); expect(plan).toEqual([[ALERT.own, 5], [ALERT.own, 5.2], [0, 5.2 + ALERT.hold]]); Mixer.prototype.alert.call(m as any, 5.1); expect(plan.at(-1)).toEqual([0, 5.2 + ALERT.hold]); expect(ALERT.own).toBeGreaterThan(ALERT.rest);
  });
});

describe('Vorladen und Speicher', () => {
  const cache = (o: { sec?: number; max?: number } = {}) => {
    const asked: string[] = [], open: (() => void)[] = []; vi.stubGlobal('fetch', (u: string) => new Promise((r) => { asked.push(u); open.push(() => r({ ok: true, status: 200, arrayBuffer: async () => u })); }));
    const c = new SoundCache('', { decodeAudioData: async () => ({ length: (o.sec ?? 1) * 1000, numberOfChannels: 1, sampleRate: 1000, getChannelData: () => new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5]) }) } as any, Infinity, o.max); return { c, asked, open, bank: new Bank('', { decodeAudioData: async () => ({ length: 10, numberOfChannels: 1, sampleRate: 1000, getChannelData: () => new Float32Array(10) }) } as any) };
  };
  const drain = async (p: Preloader, open: (() => void)[]) => { for (let i = 0; i < 400 && p.pending; i++) { p.pump(); open.splice(0).forEach((f) => f()); await flush(); } };
  it('lädt höchstens zwei zugleich, in der gewünschten Reihenfolge und nichts doppelt', async () => {
    const { asked, open, bank } = cache(), p = new Preloader(bank); p.want('a', () => CORE); p.pump(); p.pump(); expect(asked).toEqual([MANIFEST.sfx[CORE[0]!]![0], CORE.flatMap((n) => MANIFEST.sfx[n]!)[1]]);
    await drain(p, open); expect(asked).toHaveLength(new Set(CORE.flatMap((n) => MANIFEST.sfx[n]!)).size); p.want('a', () => { throw new Error('gleicher Schlüssel'); }); p.want('b', () => CORE); await drain(p, open); expect(new Set(asked).size).toBe(asked.length);
  });
  it('ruht im Kampf; fehlt dort noch Nötiges, kommt es einzeln und mit Pausen, Seltenes gar nicht', async () => {
    const { asked, open, bank } = cache(), p = new Preloader(bank), step = async (n: number, hold: boolean) => { for (let i = 0; i < n; i++) { p.pump(1 / 60, hold); open.splice(0).forEach((f) => f()); await flush(); } };
    p.want('a', () => ['legendary', 'bd_light', 'bd_crit']); await step(60, true); expect(asked.length).toBeGreaterThanOrEqual(1); expect(asked.length).toBeLessThanOrEqual(3); await step(600, true); expect(asked.some((f) => f.includes('legendary'))).toBe(false);
    await step(5, false); expect(asked.some((f) => f.includes('legendary'))).toBe(true); expect(RARE).toContain('legendary');
  });
  it('beginnt der Kampf, während das Netz noch liefert, wird erst danach dekodiert und nichts doppelt geholt', async () => {
    const { asked, open, bank } = cache(), get = async () => { const p = bank.load('ak_puls_e'); await flush(); open.splice(0).forEach((f) => f()); await p; };
    const p = bank.load('ak_puls_e'); await flush(); bank.held = true; open.splice(0).forEach((f) => f()); await p; expect(bank.has('ak_puls_e')).toBe(false); expect(bank.stocked(MANIFEST.sfx.ak_puls_e![0]!)).toBe(true);
    bank.held = false; await get(); expect(bank.has('ak_puls_e')).toBe(true); expect(asked).toHaveLength(1);
  });
  it('gibt bei vollem Speicher die am längsten unbenutzte Datei frei', async () => {
    const { c, open } = cache({ max: 3 * 4000 }); const get = async (f: string) => { const p = c.load(f); open.splice(0).forEach((x) => x()); await p; }; for (const f of ['a', 'b', 'c']) await get(f); expect(c.bytes).toBe(12000); c.get('a'); await get('d'); expect(['a', 'b', 'c', 'd'].map((f) => c.has(f))).toEqual([true, false, true, true]); expect(c.bytes).toBe(12000);
  });
  it('behält eine einzelne übergroße Datei und überspringt den MP3-Vorlauf', async () => { const { c, open } = cache({ sec: 9, max: 100 }); const p = c.load('x'); open.splice(0).forEach((f) => f()); const b = (await p)!; expect(c.has('x')).toBe(true); expect(onset(b)).toBeCloseTo(0.008, 3); });
});

const scene = (g: GameSession, o: Partial<Scene> = {}): Scene => ({ g, screen: 'game', me: g.state.actors.find((a) => a.id === g.localId), boss: null, danger: 0, eclipse: 0, now: 1, dt: 1 / 60, room: 'platz', roomIndex: -1, mood: new WorldMood(), phone: false, ...o });
const deskOf = (l: Cue[]) => ({ play: (c: Cue) => l.push(c), loop() {}, stop() {}, retime() {}, duck: { trigger() {}, hold() {}, release() {} } }) as unknown as Desk;
describe('Ereignisse zu Klängen', () => {
  const stats = { maxHp: 100, maxStamina: 100 }, act = (id: number, o: any = {}): any => ({ id, kind: 'enemy', team: 'foes', defId: 'lost', x: 1, z: 1, facing: 0, radius: 0.5, boss: null, statuses: [], cooldowns: {}, stats, hp: 100, stamina: 100, ult: 0, shield: 0, ...o }), g = (...a: any[]) => ({ localId: 1, state: { spec: { regionId: 'woods' }, zones: [], projectiles: [], actors: [act(1, { kind: 'player', team: 'heroes', defId: 'guardian', x: 0, z: 0 }), ...a] } }) as unknown as GameSession;
  /** Ein Bild: die Regie sammelt das Ereignis und ordnet danach. */
  const cues = (e: any, s: GameSession) => { const l: Cue[] = [], c = new Combat(), d = deskOf(l), x = scene(s); c.update(x, d); l.length = 0; c.handle(e as SimEvent, s, d); c.update(x, d); worldCues(e as SimEvent, s, (q) => l.push(q)); return l; }, names = (e: any, s: GameSession) => cues(e, s).map((c) => c.name);
  const hit = { type: 'hit', srcId: 2, dstId: 1, x: 0, z: 0, amount: 5, element: 'physical', heavy: false, crit: false, stop: 0.03 };
  it('eigener Schaden und Parade haben höchsten Vorrang', () => {
    expect(cues(hit, g(act(2)))).toMatchObject([{ name: 'hurt_body', prio: PRIO.key }]); expect(names({ ...hit, amount: 40 }, g(act(2)))).toEqual(['hurt_heavy']); expect(cues({ type: 'parry', srcId: 2, dstId: 1, x: 0, z: 0 }, g(act(2))).slice(0, 2)).toMatchObject([{ name: 'pr_hit', prio: PRIO.key }, { name: 'pr_gold', prio: PRIO.key }]);
  });
  it('Gegner klagen je Familie, Puppen und Beschwörungen nicht', () => {
    const own = { ...hit, srcId: 1, dstId: 2 }; expect(cues(own, g(act(2))).find((c) => c.name === 'en_lost_hurt')!.limits).toEqual([{ key: 'hurt', every: 0.35 }, { key: 'hurt:2', calm: 0.8 }]); expect(names(own, g(act(2, { defId: 'training_dummy' }))).filter((n) => n.startsWith('en_'))).toEqual([]);
    const death = { type: 'death', actorId: 2, kind: 'enemy', defId: 'colossus', x: 0, z: 0, boss: false }; expect(names(death, g())).toEqual(['en_giant_death']); expect(names({ ...death, kind: 'summon', defId: 'spirit_guard' }, g())).toEqual([]);
  });
  it('leichte Hiebe klingen nach der Waffe', () => { const of = (id: string) => lightSound(Abilities.get(id)); expect(of('hammer_l1')).toBe('wp_hammer'); expect(of('cursedbook_l2')).toBe('wp_cursedbook'); expect(of('crystal_l1')).toBe('wp_crystal2'); });
  it('Effekte: eigener Klang, Zerbrochenes, Geschosse nach Element', () => { const fx = (n: string, element = 'fire') => names({ type: 'fx', fx: n, x: 3, z: 0, r: 1, element }, g()); expect(fx('meteor_impact')).toEqual(['meteor_impact']); expect(fx('break_urn')).toEqual(['break_urn']); expect(fx('break_crate')).toEqual(['break_object']); expect(fx('impact_ice_bolt', 'ice')).toEqual(['imp_ice']); expect(fx('explosion')).toEqual(['ex_small']); expect(fx('rune_on')).toEqual(['rune_on']); });
  it('Segen, Legendäres und Wunder klingen; wer dem Tod entgeht, hört es selbst', () => {
    for (const n of ['bursting_husk', 'prism_tear', 'echo_blade', 'grave_choir', 'set_ash_voices', 'portal_pull']) { const l = names({ type: 'fx', fx: n, x: 3, z: 0, r: 1, element: 'shadow' }, g()); expect(l, n).toHaveLength(1); expect([...CORE, ...RARE], n).toContain(l[0]); }
    for (const n of ['last_stand', 'last_watch']) { expect(cues({ type: 'fx', fx: n, x: 0, z: 0, r: 3, element: 'spirit' }, g())).toMatchObject([{ name: 'revive', bus: 'own', prio: PRIO.key }]); expect(cues({ type: 'fx', fx: n, x: 5, z: 0, r: 3, element: 'spirit' }, g())).toMatchObject([{ name: 'revive', bus: 'ally' }]); }
  });
  it('eine Ablehnung klingt einmal', () => { for (const reason of ['stamina', 'energy', 'cooldown', 'range', 'none']) expect(names({ type: 'denied', playerId: 1, reason }, g()), reason).toHaveLength(1); });
  it('Spiegelbilder des Orakels kündigen sich an und werfen hörbar', () => {
    const image = act(7, { kind: 'summon', defId: 'mirror_image', x: 4, action: { id: 'do_echo', phase: 'windup', t: 0.1, windup: 0.9, active: 0.1, targetId: 1 } }), s = g(image), l: Cue[] = [], c = new Combat(), d = deskOf(l); c.update(scene(s), d); expect(l.map((x) => x.name)).toEqual(['dg_magic']); expect(l[0]!.db!).toBeLessThan(0);
    l.length = 0; image.action = null; for (let i = 0; i < 3; i++) (s.state.projectiles as any[]).push({ id: i, team: 'foes', ownerId: 7, look: 'echo_tear', element: 'ice', speed: 5.5, x: 4, z: 0 }); c.update(scene(s, { now: 2 }), d); expect(l.filter((x) => x.name === 'do_tear').length).toBeGreaterThan(0); expect(l.every((x) => x.name !== 'do_tear' || x.limits![0]!.every === 0.2)).toBe(true);
  });
  it('Beute klingt nach Seltenheit', () => { const n = (rarity: string) => names({ type: 'pickup', playerId: 1, kind: 'item', item: { rarity } }, g())[0]; expect(['common', 'rare', 'epic', 'legendary', 'mythic'].map(n)).toEqual(['item', 'item_rare', 'item_epic', 'legendary', 'item_mythic']); });
  it('jeder Bus bekommt, was zu ihm gehört: Eigenes, Partner, Gegner, Boss, Gefahr', () => {
    const ally = act(3, { kind: 'companion', team: 'heroes', defId: 'c_hunter' }), s = g(act(2), ally, act(4, { boss: { id: 'ash_tyrant', phase: 1, transition: 0 }, defId: 'ash_tyrant' })), bus = (e: any) => cues(e, s).map((c) => `${c.name}:${c.bus}`);
    const mine = bus({ ...hit, srcId: 1, dstId: 2, element: 'fire' }); expect(mine).toContain('bd_light:own'); expect(mine).toContain('imp_fire:own'); expect(mine).toContain('mt_bone:own'); expect(bus({ ...hit, srcId: 3, dstId: 2, crit: true })).toContain('pt_light:ally'); expect(bus({ ...hit, srcId: 3, dstId: 2, heavy: true })).toContain('pt_heavy:ally'); expect(bus({ ...hit, dstId: 3 })).toEqual(['bd_light:foe']);
    (s.state.actors[0] as any).downed = true; expect(bus({ type: 'dodge', actorId: 9 })).toEqual(['dodge:ally']); expect(bus({ type: 'cast', actorId: 4, ability: 'at_hammer', phase: 'active' })).toEqual(['at_blow:boss']);
  });
  it('Laufende: Die Musik übernimmt, keine zweite Fanfare', () => { expect(names({ type: 'runEnd', victory: true }, g())).toEqual([]); expect(names({ type: 'runEnd', victory: false }, g())).toEqual([]); });
  it('Tore klingen an ihrem Ort und nach ihrer Art, Geheimwände melden sich selbst', () => {
    const s = g(); (s.state as any).gates = [{ id: 5, look: 'thorns', x: -9, z: 3 }, { id: 6, look: 'hidden', x: 0, z: 0 }]; expect(cues({ type: 'gate', gateId: 5, closed: true }, s)).toMatchObject([{ name: 'gate_thorns_close', at: { x: -9, z: 3 } }]); expect(names({ type: 'gate', gateId: 5, closed: false }, s)).toEqual(['gate_thorns_open']); expect(names({ type: 'gate', gateId: 6, closed: false }, s)).toEqual([]);
  });
  it('Schritte folgen dem Boden', () => { const map = { w: 2, ground: new Uint8Array([GROUND.grass, GROUND.shallow, GROUND.ember, GROUND.wood]) }; expect([[0.5, 0.5], [1.5, 0.5], [0.5, 1.5], [1.5, 1.5]].map(([x, z]) => stepSound(map, x!, z!))).toEqual(['foot_grass', 'step_water', 'step_ash', 'foot_wood']); expect(stepSound(undefined, 0, 0)).toBe('foot_dirt'); });
});

describe('Verzögerte Einschläge', () => {
  const zone = (t: number, o: any = {}) => ({ id: 1, look: 'ash_meteor', x: 3, z: 4, rot: 0, t, arm: 1, life: 1, team: 'foes', ownerId: 9, shape: { k: 'circle', r: 2 }, tags: [], ...o }), run = (...f: [number, any[]][]) => { const w = new ZoneWatch(), l: Cue[] = []; for (const [time, zones] of f) w.update(scene({ localId: 1, state: { time, zones, actors: [] } } as any), deskOf(l)); return l.filter((c) => !c.id?.startsWith('rise:')).map((c) => c.name); };
  it('eine Zone, die beim Warten ihr Aussehen wechselt, bricht die Tonrunde nicht ab', () => { const z = zone(0.95), w = new ZoneWatch(), desk = { play: () => true, stop() {}, loop() {} } as never, at = (time: number, zones: any[]) => ({ g: { state: { zones, time, actors: [] } }, me: { id: 1, x: 0, z: 0 }, now: time }) as never; w.update(at(0, [z]), desk); z.look = 'trap_shut'; expect(() => w.update(at(0.05, []), desk)).not.toThrow(); });
  it('einmal beim Scharfwerden', () => { expect(run([0, [zone(0.5)]], [0.5, [zone(0.95)]], [0.6, [zone(1.05)]], [0.7, [zone(1.15)]])).toEqual(['meteor_impact']); });
  it('auch wenn die Zone im selben Schritt verschwindet', () => { expect(run([1, [zone(0.99)]], [1.02, []])).toEqual(['meteor_impact']); });
  it('nicht bei Abbruch, unbekannter Zone oder schon scharfer Zone', () => { expect(run([0, [zone(0.2)]], [0.02, []])).toEqual([]); expect(run([0, [zone(0.9, { look: 'burning_ground' })]], [0.2, [zone(1.1, { look: 'burning_ground' })]])).toEqual([]); expect(run([0, [zone(2)]], [0.1, [zone(2.1)]])).toEqual([]); });
});

describe('Laute', () => {
  const setup = () => {
    const played: { f: string; at: number; pan: number; gain: any; src: any }[] = [], ctx: any = { currentTime: 1 }; let pan: any = null, gain: any = null; const node = (o: object = {}) => ({ gain: { value: 1, setTargetAtTime() {} }, delayTime: {}, frequency: {}, Q: {}, connect: (n: any) => n, disconnect() {}, ...o });
    Object.assign(ctx, { createGain: () => { const g = node(); gain ??= g; return g; }, createDelay: () => node(), createBiquadFilter: () => node(), createStereoPanner: () => (pan = node({ pan: { value: 0 } })), decodeAudioData: async (f: string) => ({ f }), createBufferSource() { pan = gain = null; const s: any = { ...node(), playbackRate: { value: 1 }, stopAt: 0, start(at: number) { played.push({ f: s.buffer.f, at, pan: pan?.pan.value ?? 0, gain: gain.gain.value, src: s }); }, stop(t: number) { s.stopAt = t; } }; return s; } });
    vi.stubGlobal('fetch', async (u: string) => ({ ok: true, status: 200, arrayBuffer: async () => u })); const u = new Utter(ctx, {} as any, '', null, { x: 0, z: 0 }, () => Math.PI); return { u, played, ctx, who: () => played.map((p) => p.f.split('/')[1]) };
  };
  const here = { x: 2, z: 2 };
  it('jede Zeile macht genau einen Laut der Person in ihrer Stimmung; der alte klingt weich aus', async () => {
    const { u, played, ctx } = setup(); u.say('brannoc', 'laugh', 'A', 'd'); await flush(); expect(played.map((p) => p.f)).toEqual([expect.stringMatching(/^voice\/brannoc\/laugh_\d\.mp3$/)]); ctx.currentTime += 1; u.say('brannoc', 'sad', 'B', 'e'); await flush();
    expect(played).toHaveLength(2); expect(played[1]!.f).toContain('brannoc/sad_'); expect(played[0]!.src.stopAt).toBeGreaterThan(ctx.currentTime); expect(played[0]!.src.stopAt).toBeLessThan(ctx.currentTime + 0.2); expect(u.active).toBe(true); played[1]!.src.onended(); expect(u.active).toBe(false);
  });
  it('nie zweimal dieselbe Fassung hintereinander, jede kommt vor, die Tonhöhe schwankt leicht', async () => {
    const { u, played, ctx } = setup(); for (let i = 0; i < 40; i++) { u.say('talla', 'neutral', `Z${i}`, 'd'); await flush(); ctx.currentTime += 2; } expect(played).toHaveLength(40); for (let i = 1; i < 40; i++) expect(played[i]!.f).not.toBe(played[i - 1]!.f); expect(new Set(played.map((p) => p.f)).size).toBe(3);
    const rates = played.map((p) => p.src.playbackRate.value as number); expect(new Set(rates).size).toBeGreaterThan(20); expect(Math.max(...rates)).toBeLessThan(1.05); expect(Math.min(...rates)).toBeGreaterThan(0.95);
  });
  it('schnelles Weiterklicken plappert nicht: Zwischen zwei Lauten liegt ein Mindestabstand, Übersprungenes erklingt nie', async () => {
    const { u, played, ctx } = setup(); for (let i = 0; i < 5; i++) { u.say('maera', 'neutral', `Z${i}`, 'd'); await flush(); ctx.currentTime += 0.05; } const heard = played.filter((p) => !p.src.stopAt || p.src.stopAt > p.at + 0.1); expect(played[0]!.at).toBe(1); expect(heard).toHaveLength(1 + (played[0]!.src.stopAt > 1.1 ? 1 : 0)); expect(heard.at(-1)!.at).toBeCloseTo(1 + GAP, 5);
  });
  it('Zurufe stören kein Gespräch; Begleiter warten auf den Boss, er verdrängt sie', async () => {
    const { u, played, ctx, who } = setup(); u.say('veyra', 'neutral', 'A', 'd'); await flush(); played[0]!.src.onended(); u.call('hollow_stag', 'threat', here, true); u.call('c_hunter', 'happy', here, false); await flush(); expect(who()).toEqual(['veyra']); // das Gespräch ist noch offen
    u.close('anderes'); expect(u.dialog).toBe('d'); u.close('d'); ctx.currentTime += 3; u.call('c_hunter', 'happy', here, false); await flush(); u.call('hollow_stag', 'threat', here, true); await flush(); expect(who()).toEqual(['veyra', 'c_hunter', 'hollow_stag']); expect(played[1]!.src.stopAt).toBeGreaterThan(0);
    u.call('c_healer', 'sad', here, false); await flush(); expect(who()).toHaveLength(3); played[2]!.src.onended(); await flush(); expect(who().at(-1)).toBe('c_healer');
  });
  it('steht im Raum: links und rechts, leiser in der Ferne, außer Hörweite gar nicht; ein Boss bleibt hörbar', async () => {
    const { u, played, ctx } = setup(), at = async (x: number, boss = false) => { u.stop(); ctx.currentTime += 3; u.call(boss ? 'ash_tyrant' : 'c_healer', 'neutral', { x, z: 0 }, boss); await flush(); return played.at(-1)!; };
    const a = await at(8), b = await at(-8); expect(Math.sign(a.pan)).toBe(-Math.sign(b.pan)); expect(Math.abs(a.pan)).toBeGreaterThan(0.2); expect((await at(25)).gain).toBeLessThan(a.gain * 0.7); const n = played.length; await at(60); expect(played).toHaveLength(n); expect((await at(60, true)).gain).toBeGreaterThan(0.5);
  });
  it('dieselbe Zeile wiederholt ihren Laut nicht nach jedem Kauf, später aber schon', async () => { const { u, played, ctx } = setup(); u.say('corvin', 'happy', 'A', 'd1'); await flush(); u.say('corvin', 'happy', 'A', 'd2'); await flush(); expect(played).toHaveLength(1); expect(u.dialog).toBe('d2'); ctx.currentTime += 60; u.say('corvin', 'happy', 'A', 'd3'); await flush(); expect(played).toHaveLength(2); });
  it('ein zu spät geladener Laut entfällt', async () => { const { u, played, ctx } = setup(); u.call('ash_tyrant', 'angry', here, true); ctx.currentTime += 9; await flush(); expect(played).toHaveLength(0); u.call('ash_tyrant', 'angry', here, true); await flush(); expect(played).toHaveLength(1); });
  it('fehlt eine Stimmung, kommt die nächstliegende, nie Stille; Erzähler und Schriftstücke schweigen', async () => {
    for (const b of [...BOSS_IDS, ...MINI_BOSS_IDS].filter((id) => !(STORY_BOSSES as string[]).includes(id))) { const lent = personOf(b)!; expect(takesOf(lent, 'hurt').length, b).toBeGreaterThan(1); expect(lent).not.toBe(b); expect(peopleFor('woods', [], b)[0]).toBe(lent); } /* Ohne eigene Laute leiht man sie sich */
    for (const b of STORY_BOSSES) for (const t of Object.keys(NEAREST) as (keyof typeof NEAREST)[]) expect(takesOf(b, t).length, `${b}/${t}`).toBeGreaterThan(1); expect(takesOf('hollow_stag', 'surprised')).toEqual(MANIFEST.voice.hollow_stag!.hurt);
    expect(personOf('talla')).toBe('talla'); expect(personOf(undefined, 'Händler ohne Gesicht')).toBe('merchant'); expect(personOf(undefined, 'Obelisk')).toBeNull(); expect(personOf('guardian', 'Wer auch immer')).toBeNull(); const { u, played } = setup(); u.say(null, 'neutral', 'Es war einmal', 'd'); await flush(); expect(played).toHaveLength(0); expect(u.dialog).toBe('d');
  });
  it('der Vorrat kommt in der Reihenfolge der Lage und ruht im Kampf', async () => {
    expect(peopleFor('hub', ['c_healer'], null).slice(0, 9)).toEqual(['veyra', 'brannoc', 'talla', 'maera', 'corvin', 'ysolde', 'merchant', 'lost_soul', 'c_healer']); expect(peopleFor('hub', [], null)).toHaveLength(17); expect(peopleFor('woods', ['c_healer'], 'hollow_stag')).toEqual(['c_healer', 'hollow_stag', 'merchant', 'lost_soul']);
    const { u } = setup(), got: string[] = []; vi.stubGlobal('fetch', async (f: string) => { got.push(f); return { ok: true, status: 200, arrayBuffer: async () => f }; }); u.want(['talla']); u.pump(true); await flush(); expect(got).toEqual([]); u.pump(false); for (let i = 0; i < 40; i++) await flush(); expect(got).toHaveLength(23); expect(new Set(got.slice(0, 10).map((f) => f.split('/')[2]!.split('_')[0])).size).toBe(10);
  });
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
