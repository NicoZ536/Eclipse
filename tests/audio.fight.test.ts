import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { BOSS_CUES, Danger } from '../src/audio/danger';
import type { Cue, Desk, Scene } from '../src/audio/desk';
import { Player } from '../src/audio/player';
import { bossSounds, planFor } from '../src/audio/preload';
import { disturber } from '../src/sim/ai/bosses/seals';
import { Combat } from '../src/audio/combat';
import { panOf } from '../src/audio/space';
import { node, param } from './audio.kit';
import { stage } from './audio.stage';

/** Ganze Bosskämpfe durch Klangregie, feste Plätze und echte Längen (docs/SOUNDDESIGN.md, 4 und 5.3). */
afterEach(() => { vi.restoreAllMocks(); });
const FOUR = ['guardian', 'shade', 'arcanist', 'soulcaller'] as const;

describe('Herzschlag', () => {
  it.each([[true, 1], [true, 4], [false, 4]])('setzt nur im Schadensfenster aus, nie zufällig (Handy %s, %i Helden)', (small, n) => {
    const frames: { t: number; phase: number }[] = [], r = stage({ region: 'citadel', party: FOUR.slice(0, n), seed: 42, small, seconds: 90, hp: [[25, 0.6], [55, 0.3]], each: ({ t, boss }) => { const b = boss!; frames.push({ t, phase: b.action?.id === 'stagger' || b.boss!.transition > 0 ? 0 : b.boss!.phase }); } });
    const main = r.sounds.filter((s) => s.cue.name === 'eh_beat' && !s.cue.db), bars = [0, 0, 0, 0];
    // Ganze Takte ohne Schadensfenster und Wandlung, auch der davor: Nach einer Pause beginnt der Puls mit dem nächsten Takt.
    for (let k = 1; (k + 1) * r.bar < 90; k++) {
      const from = k * r.bar - (10 % r.bar), f = frames.filter((x) => x.t >= from - r.bar && x.t < from + r.bar), phase = f[0]?.phase; if (!phase || f[0]!.t > from - r.bar + 0.1 || f.some((x) => x.phase !== phase)) continue; bars[phase]!++;
      const beats = main.filter((s) => s.at >= from - 0.03 && s.at < from + r.bar - 0.03 && s.until > s.at + 0.3); expect(beats.length, `Takt bei ${from.toFixed(1)} s, Phase ${phase}`).toBe(phase > 1 ? 2 : 1); expect(Math.abs(beats[0]!.at - from)).toBeLessThan(0.03);
    }
    for (const phase of [1, 2, 3]) expect(bars[phase], `Phase ${phase}`).toBeGreaterThan(4);
  }, 60_000);
});

describe('Der Sturm des Hirschs', () => {
  it('wandert mit ihm: Das Panorama stimmt noch, wenn der Klang endet', () => {
    const open = new Set<object>(); let n = 0, moved = 0; stage({ region: 'woods', party: ['guardian'], seed: 42, seconds: 80, hp: [[20, 0.6], [50, 0.3]], each: ({ t, sounds, me, boss }) => {
      for (const s of sounds.slice(-8)) if (s.cue.name === 'ab_hs_charge') open.add(s); for (const s of open as Set<(typeof sounds)[number]>) if (t > s.until - 0.06) { open.delete(s); if (s.until - s.at < 0.5) continue; n++; const want = panOf(boss!, me, Math.PI * 1.25); expect(Math.abs(s.pan() - want)).toBeLessThan(0.1); if (Math.abs(panOf(s.cue.at!, me, Math.PI * 1.25) - want) > 0.4) moved++; }
    } }); expect(n).toBeGreaterThan(5); expect(moved).toBeGreaterThan(2);
  }, 60_000);
});

describe('Ansagen', () => {
  it('jeder Bossangriff mit längerem Ausholen kündigt sich an', () => { for (const id of ['hs_vanish', 'eh_dusk']) expect(BOSS_CUES[id]![0], id).toBeTruthy(); });
  it('auch das leisere Zeichen eines Spiegelbilds wird nur einmal angehoben, nicht in jedem Bild', () => {
    const lifts: number[] = [], desk = { play() {}, loop() {}, stop() {}, retime() {}, lift: (_: string, db: number) => lifts.push(db), duck: { trigger() {}, hold() {} } } as unknown as Desk, me: any = { id: 1, team: 'heroes', x: 0, z: 0, radius: 0.5 }, image: any = { id: 9, kind: 'summon', team: 'foes', defId: 'mirror_image', x: 3, z: 0, facing: Math.PI / 2, statuses: [], action: { id: 'at_hammer', phase: 'windup', t: 0, windup: 1, active: 0.2, recover: 1, targetId: 2 } };
    const d = new Danger(), at = (t: number) => { image.action.t = t; d.update({ g: { state: { actors: [me, image], zones: [] } }, me, now: 5 + t } as unknown as Scene, desk); }; at(0.02); image.facing = -Math.PI / 2; for (let t = 0.1; t < 0.5; t += 1 / 60) at(t); expect(lifts).toEqual([8]);
  });
  it('gilt der Angriff erst einem Partner und dann mir, wird sein Zeichen laut', () => {
    const lifts: [string, number][] = [], heard: Cue[] = [], desk = { play: (c: Cue) => heard.push(c), loop() {}, stop() {}, retime() {}, lift: (id: string, db: number) => lifts.push([id, db]), duck: { trigger() {}, hold() {} } } as unknown as Desk, me: any = { id: 1, team: 'heroes', x: 0, z: 0, radius: 0.5 }, boss: any = { id: 9, team: 'foes', defId: 'ash_tyrant', boss: { id: 'ash_tyrant', phase: 1 }, x: 3, z: 0, facing: Math.PI / 2, statuses: [], action: { id: 'at_hammer', phase: 'windup', t: 0, windup: 1, active: 0.2, recover: 1, targetId: 2 } };
    const d = new Danger(), at = (t: number) => { boss.action.t = t; d.update({ g: { state: { actors: [me, boss], zones: [] } }, me, now: 5 + t } as unknown as Scene, desk); }; at(0.02); const red = heard.find((c) => c.name === 'dg_red')!; expect(red.db).toBe(-8); at(0.1); expect(lifts).toEqual([]);
    boss.facing = -Math.PI / 2; at(0.3); at(0.4); expect(lifts).toEqual([[red.id, 8]]); boss.facing = Math.PI / 2; at(0.5); boss.facing = -Math.PI / 2; at(0.6); expect(lifts).toHaveLength(1);
  });
});

describe('Player: Anheben und Rückwärts', () => {
  const lab = (data: Float32Array) => { const log: [string, number, number][] = [], offsets: [number, number][] = [], gain = () => { const p = param(1) as any; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) p[k] = (v: number, t: number) => log.push([k, v, t]); return p; }, ctx: any = { state: 'running', currentTime: 5, createGain: () => node({ gain: gain() }), createStereoPanner: () => node(), createBiquadFilter: () => node(), createBufferSource: () => node({ start: (at: number, off = 0) => offsets.push([at || 5, off]), stop() {} }), createBuffer: (_: number, n: number, sampleRate: number) => ({ length: n, duration: n / sampleRate, numberOfChannels: 1, sampleRate, getChannelData: () => new Float32Array(n) }) };
    const buffer = { duration: data.length / 1000, length: data.length, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => data }; vi.spyOn(Math, 'random').mockReturnValue(0.5); return { ctx, log, offsets, p: new Player(ctx, { input: () => node(), hall: node(), wet: () => 0 } as any, { has: () => true, weight: () => 0, pick: () => ({ take: 0, buffer }) } as any, () => 0) }; };
  it('hebt Laufendes in 50 ms an und blendet es trotzdem zur bestellten Zeit aus', () => {
    const { ctx, log, p } = lab(new Float32Array(2000).fill(1)); expect(p.play({ name: 'dg_red', bus: 'danger', prio: 3, len: 1, id: 'a', limits: [] })).toBe(true); const was = p.active[0]!.vol; ctx.currentTime = 5.4; log.length = 0; p.lift('b', 8); expect(log).toEqual([]); p.lift('a', 8); const loud = p.active[0]!.vol; expect(loud / was).toBeCloseTo(10 ** 0.4, 6);
    expect(log.map(([k]) => k)).toEqual(['cancelScheduledValues', 'setValueAtTime', 'linearRampToValueAtTime', 'setValueAtTime', 'linearRampToValueAtTime']); expect(log[1]).toEqual(['setValueAtTime', was, 5.4]); expect(log[2]![2]).toBeCloseTo(5.45, 6); expect(log[3]![1]).toBe(loud); expect(log[4]).toEqual(['linearRampToValueAtTime', 0, 6]);
  });
  it('rückwärts endet der Anschlag genau auf dem bestellten Zeitpunkt, der leise Ausklang davor entfällt', () => {
    const d = new Float32Array(1000).fill(0.001); d.fill(1, 0, 400); const { offsets, p } = lab(d), play = (end: number) => { offsets.length = 0; expect(p.play({ name: 'at_land', bus: 'boss', prio: 2, reverse: true, end, limits: [] })).toBe(true); const [at, off] = offsets[0]!; return at + (1 - off); }; expect(play(1)).toBeCloseTo(6, 2); expect(offsets[0]![1]).toBeCloseTo(0.6, 2); expect(play(0.2)).toBeCloseTo(5.2, 2);
  });
});

describe('Störer am Siegel', () => {
  const lot = (region: string, heroes: number, fight: boolean): any => { const who = Array.from({ length: heroes }, (_, i) => ({ id: i + 1, kind: 'player', team: 'heroes', defId: FOUR[i], level: 20, setup: null, look: {}, x: 0, z: 0 })), boss = fight ? { id: 9, boss: { id: region === 'citadel' ? 'eclipse_heart' : 'fallen_guardian', phase: 1 } } : null; return { me: who[0], boss, g: { localId: 1, map: { rooms: [{ id: 0, tags: ['key'] }] }, state: { spec: { regionId: region }, actors: who, run: { cleared: [0] } } } }; };
  it.each([['valtheris', 'fallen_guardian'], ['citadel', 'eclipse_heart']] as const)('%s: ab drei Helden liegen seine Laute im Bosskampf bereit, am Tor schon im Vorrat', (region, boss) => {
    const more = bossSounds(boss, 3).filter((n) => !bossSounds(boss, 2).includes(n)); expect(disturber(region)).toBeTruthy(); expect(more.filter((n) => /_(attack|hurt|death)$/.test(n))).toHaveLength(3);
    const of = (n: number, fight: boolean) => { const s = lot(region, n, fight); return planFor(s, [new Combat().wants(s)], null, false); }; expect(of(4, true).names).toEqual(expect.arrayContaining(more)); expect(of(2, true).names).not.toContain(more.find((n) => n.endsWith('_death'))); expect([...of(4, false).names, ...of(4, false).later]).toEqual(expect.arrayContaining(more));
  });
});
