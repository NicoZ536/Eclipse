import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { BossBody, PAIN, bodySounds } from '../src/audio/bossBody';
import { bossSounds } from '../src/audio/preload';
import { lendBoss } from '../src/audio/standIns';
import { BossClock } from '../src/audio/bossClock';
import { Combat } from '../src/audio/combat';
import type { Cue, Desk, LoopCue, Scene } from '../src/audio/desk';
import { SOUNDS } from '../src/audio/manifest';
import { AMBUSH, worldCues } from '../src/audio/worldCues';
import { RISE, ZoneWatch } from '../src/audio/zones';

/** Eigene Aufnahmen der Bosse: Auslöser am Zustand (so hört der Koop-Gast dasselbe), Timing zur Simulation, sauberes Ende (docs/SOUNDDESIGN.md, 4). */
interface Log { cues: (Cue & { t: number })[]; stops: string[]; loops: Set<string> }
const bench = () => {
  const log: Log = { cues: [], stops: [], loops: new Set() }, clock = { t: 0 };
  const desk = { play: (c: Cue) => { log.cues.push({ ...c, t: clock.t }); return true; }, loop: (_: string, l: LoopCue) => log.loops.add(l.name), stop: (id: string) => log.stops.push(id), retime() {}, lift() {}, duck: { trigger() {}, hold() {}, release() {} } } as unknown as Desk;
  return { log, desk, clock, names: () => log.cues.map((c) => c.name) };
};
const me: any = { id: 1, kind: 'player', team: 'heroes', defId: 'guardian', x: 0, z: 0, radius: 0.5, hp: 100, stats: { maxHp: 100 }, statuses: [], look: {} };
const bossOf = (id: string, o: object = {}): any => ({ id: 9, kind: 'enemy', team: 'foes', defId: id, x: 6, z: 0, vx: 0, vz: 0, radius: 1.5, facing: 0, shield: 0, hp: 100, stats: { maxHp: 100 }, statuses: [], action: null, boss: { id, phase: 1, transition: 0 }, ...o });
const sceneOf = (o: { boss?: any; zones?: any[]; actors?: any[]; t?: number }): Scene => ({ g: { localId: 1, state: { time: o.t ?? 0, zones: o.zones ?? [], actors: o.actors ?? [me, ...(o.boss ? [o.boss] : [])] } }, screen: 'game', me, boss: o.boss ?? null, now: o.t ?? 0, dt: 1 / 60 }) as unknown as Scene;
const act = (id: string, phase: string, t = 0): any => ({ id, phase, t, windup: 1, active: 1, recover: 1, targetId: 1 });

describe('Zonen im Kommen', () => {
  const zone = (look: string, o: object = {}) => ({ id: 1, look, x: 3, z: 4, rot: 0, t: 0, arm: 1.2, life: 1, team: 'foes', ownerId: 9, shape: { k: 'circle', r: 2 }, tags: [], ...o }), boss = bossOf('ash_tyrant');
  const run = (steps: [number, any[]][], b: any = boss) => { const x = bench(), w = new ZoneWatch(); for (const [t, zones] of steps) { x.clock.t = t; w.update(sceneOf({ boss: b, zones, t }), x.desk); } return x; };
  it.each(Object.entries(RISE).filter(([, r]) => !r.lead && !r.laid))('%s: der Klang endet auf dem Einschlag', (look, rise) => {
    const x = run([[0, [zone(look)]], [0.5, [zone(look, { t: 0.5 })]]]), heard = x.log.cues.filter((c) => c.id === 'rise:1'); expect(heard).toHaveLength(1); expect(heard[0]).toMatchObject({ name: rise.name, end: 1.2, bus: 'boss' }); expect(x.log.stops).toEqual([]);
  });
  it('wird abgebrochen, bricht er ab; schlägt es ein, klingt er aus', () => {
    expect(run([[0, [zone('leap_landing')]], [0.5, []]]).log.stops).toEqual(['rise:1']); expect(run([[0, [zone('leap_landing')]], [1.19, [zone('leap_landing', { t: 1.19 })]], [1.21, []]]).log.stops).toEqual([]);
  });
  it('eigene Zonen und schon scharfe kommen nicht mehr', () => { expect(run([[0, [zone('ash_meteor', { team: 'heroes' })]]]).names()).toEqual([]); expect(run([[0, [zone('ash_meteor', { t: 1.3 })]]]).names()).toEqual([]); });
  it('von vielen Meteoren die nächsten, höchstens drei zugleich', () => {
    const many = (t: number, n: number) => Array.from({ length: n }, (_, i) => zone('ash_meteor', { id: i + 1, x: 20 - i, t: Math.max(0, t - i * 0.25), arm: 3 })); const x = run([0, 0.25, 0.5, 0.75, 1].map((t, i) => [t, many(t, i + 1)])); expect(x.log.cues.filter((c) => c.name === 'at_meteor_fall')).toHaveLength(RISE.ash_meteor!.most);
    const near = run([[0, [zone('ash_meteor', { id: 1, x: 18 }), zone('ash_meteor', { id: 2, x: 2 })]]]); expect(near.log.cues.map((c) => c.id)).toEqual(['rise:2']);
  });
  it('eine Flutwand aus vielen Bahnen rollt einmal los und rauscht, solange sie da ist', () => {
    const lanes = (t: number) => Array.from({ length: 6 }, (_, i) => zone('tidal_wave', { id: i + 1, x: i * 3, t, shape: { k: 'rect', w: 3, l: 6 } })), x = run([0, 0.3, 0.6, 0.9, 1.3].map((t) => [t, lanes(t)]), bossOf('drowned_oracle'));
    expect(x.log.cues.filter((c) => c.name === 'do_wave_go')).toHaveLength(1); expect(x.log.cues.find((c) => c.name === 'do_wave_go')!.t).toBe(0.6); expect([...x.log.loops]).toEqual(['do_wave_loop']); expect(run([[0, lanes(0)]]).log.loops.size).toBe(0);
  });
  it('das Wasser läuft ab, wenn die Flut gewirkt hat und das Orakel lebt', () => {
    const b = bossOf('drowned_oracle'), flood = (t: number) => zone('drowning_flood', { t }), names = (steps: [number, any[]][], who: any) => run(steps, who).names(); expect(names([[2, [flood(2)]], [2.1, []]], b)).toEqual(['do_drain']);
    expect(names([[0.5, [flood(0.5)]], [0.6, []]], b)).toEqual([]); expect(names([[2, [flood(2)]], [2.1, []]], { ...b, dead: true })).toEqual([]);
  });
});

describe('Bosszustand', () => {
  /** Folge von Zuständen, dazwischen Ereignisse */
  const play = (id: string, steps: ({ o?: object; e?: any; zones?: any[] })[], gap = 0.1) => { const x = bench(), c = new BossClock(); let b = bossOf(id); c.update(sceneOf({ boss: b }), false, x.desk); x.log.cues.length = 0; steps.forEach((s, i) => { x.clock.t = (i + 1) * gap; if (s.e) c.handle(s.e, (n) => (n === 9 ? b : undefined), x.desk); b = bossOf(id, s.o); c.update(sceneOf({ boss: b, zones: s.zones, t: x.clock.t }), false, x.desk); }); return x; };
  const has = (x: ReturnType<typeof bench>, n: string) => x.names().filter((k) => k === n).length;
  it('der Hirsch landet nach dem Satz; ein Lauf ins Leere rutscht, gegen die Wand nicht', () => {
    expect(has(play('hollow_stag', [{ o: { action: act('hs_bound', 'active') } }, { o: { action: act('hs_bound', 'recover') } }]), 'hs_land')).toBe(1);
    expect(has(play('hollow_stag', [{ o: { action: act('hs_charge', 'active') } }, { o: { action: act('hs_charge', 'recover') } }]), 'hs_skid')).toBe(1);
    const wall = play('hollow_stag', [{ o: { action: act('hs_charge', 'active') } }, { e: { type: 'fx', fx: 'wall_crash', x: 6, z: 0 }, o: { action: act('stagger', 'active') } }]); expect(has(wall, 'hs_skid')).toBe(0);
    expect(has(play('hollow_stag', [{ o: { action: act('hs_bound', 'active') } }, { o: { boss: { id: 'hollow_stag', phase: 2, transition: 2 } } }]), 'hs_land')).toBe(0);
  });
  it.each([['hollow_stag', 'mist_step', 'hs_mist_out'], ['fallen_guardian', 'shadowstep', 'fg_fade_in'], ['drowned_oracle', 'tide_step', 'do_fade_in'], ['eclipse_heart', 'heart_fold', 'eh_fold_in']])('%s taucht am neuen Ort auf', (id, fx, name) => {
    const at = (x: number, x2: number) => play(id, [{ e: { type: 'fx', fx, x, z: 0, x2, z2: 0 } }]).log.cues.filter((c) => c.name === name); expect(at(-8, 6)).toMatchObject([{ at: { x: 6, z: 0 } }]); expect(at(-8, -3), 'fremder Schritt').toEqual([]);
  });
  it('jeder Boss hat genau einen Todesschrei: Zwischenbosse fallen ohne `bossDown`, beim Gebietsboss kommt beides', () => {
    const death = { type: 'death', actorId: 9, kind: 'enemy', defId: 'snow_warden', boss: true, x: 6, z: 0 }, down = { type: 'bossDown', bossId: 'snow_warden' };
    for (const events of [[death], [death, down], [down, death]]) { const x = bench(), c = new BossClock(); c.update(sceneOf({ boss: bossOf('snow_warden') }), false, x.desk); for (const e of events) c.handle(e as any, () => undefined, x.desk); for (let i = 0; i < 3; i++) c.update(sceneOf({ t: 1 + i / 60 }), true, x.desk); expect(has(x, 'boss_snow_warden_death')).toBe(1); }
  });
  it('wieder verwundbar: öffnet sich, außer der Sturz sagt es schon', () => {
    const e = { type: 'status', actorId: 9, status: 'invulnerable', on: false }; expect(has(play('ash_tyrant', [{ e }]), 'boss_open')).toBe(1); expect(has(play('ash_tyrant', [{ e, o: { action: act('stagger', 'active') } }]), 'boss_open')).toBe(0);
  });
  it('gestärkt klingt einmal, auch wenn Raserei dazukommt; anderes am Boss bleibt den übrigen', () => {
    const x = play('eclipse_heart', [{ e: { type: 'status', actorId: 9, status: 'empower', on: true } }]); expect(x.log.cues.find((c) => c.name === 'boss_empower')!.limits).toEqual([{ key: 'boss_empower', every: 1 }]); const c = new BossClock(), y = bench(); expect(c.handle({ type: 'status', actorId: 9, status: 'freeze', on: true } as any, () => bossOf('ash_tyrant'), y.desk)).toBe(false);
  });
  it('der Panzer schließt sich; bricht er sofort, bleibt es still', () => { const x = play('ash_tyrant', [{ o: { shield: 50 } }, { o: { shield: 40 } }, { o: { shield: 0 } }]); expect(has(x, 'at_ward_on')).toBe(1); expect(x.log.stops).toContain('plate'); });
  it('jedes neue Siegel meldet sich einmal, nacheinander', () => {
    const seal = (id: number) => ({ id, look: 'seal', x: id, z: 0, rot: 0, t: 0, arm: 0, life: 20, progress: 0, team: 'foes', ownerId: 9, shape: { k: 'circle', r: 2 }, tags: [] }), x = play('fallen_guardian', Array.from({ length: 12 }, () => ({ zones: [seal(1), seal(2)] }))), heard = x.log.cues.filter((c) => c.name === 'seal_appear');
    expect(heard.map((c) => [c.at!.x, c.prio])).toEqual([[1, 3], [2, 2]]); expect(heard[1]!.t).toBeGreaterThan(heard[0]!.t);
  });
  it('das Orakel gleitet hörbar, solange es sich bewegt, nicht im Angriff und nicht nach dem Tod', () => {
    const still = (o: object) => { const x = bench(), c = new BossClock(); for (let i = 0; i < 30; i++) c.update(sceneOf({ boss: bossOf('drowned_oracle', o), t: i / 60 }), false, x.desk); return x.log.loops.has('do_glide'); };
    expect(still({ vx: 3 })).toBe(true); expect(still({})).toBe(false); expect(still({ vx: 3, action: act('do_tears', 'windup') })).toBe(false);
    const x = bench(), c = new BossClock(); for (let i = 0; i < 30; i++) c.update(sceneOf({ boss: bossOf('drowned_oracle', { vx: 3 }), t: i / 60 }), false, x.desk); x.log.loops.clear(); c.update(sceneOf({ t: 1 }), true, x.desk); expect(x.log.loops.size).toBe(0);
  });
  it('holt er aus, bricht sein Atem ab', () => {
    const x = bench(), body = new BossBody(); body.update(bossOf('hollow_stag'), sceneOf({ t: 1 }), false, x.desk); expect(x.names()).toEqual(['hs_breath']); body.update(bossOf('hollow_stag', { action: act('hs_charge', 'windup') }), sceneOf({ t: 1.2 }), false, x.desk); body.update(bossOf('hollow_stag', { action: act('hs_charge', 'windup') }), sceneOf({ t: 1.3 }), false, x.desk); expect(x.log.stops).toEqual(['sigh']);
  });
  it('was über den Augenblick hinaus läuft, ist eine echte Schleife', () => { for (const n of ['hs_strain_loop', 'do_strain_loop', 'at_strain_loop', 'do_glide', 'do_wave_loop']) expect(SOUNDS[n]!.loop, n).toBeTruthy(); });
});

describe('Gegner und Eliten', () => {
  const foe = (o: object = {}): any => ({ ...bossOf('shadow_hunter'), boss: undefined, id: 20, x: 5, ...o });
  const combat = (events: any[], actors: any[]) => { const x = bench(), c = new Combat(), s = sceneOf({ actors: [me, ...actors] }); for (const e of events) c.handle(e, s.g, x.desk); return { ...x, c, s }; };
  it('ein Gegner blinzelt an seinen neuen Ort, geheilt wird, wer die Heilung bekommt', () => {
    expect(combat([{ type: 'fx', fx: 'shadowstep', x: 5, z: 0, x2: -2, z2: 1 }], [foe()]).log.cues).toMatchObject([{ name: 'foe_blink', at: { x: -2, z: 1 } }]); expect(combat([{ type: 'fx', fx: 'mend_beam', x: 5, z: 0, x2: 7, z2: 1 }], [foe()]).log.cues).toMatchObject([{ name: 'foe_heal', at: { x: 7, z: 1 } }]);
  });
  it('Festgelaufenes taucht leise auf, der Sprung eines Helden bleibt dessen eigenem Klang', () => { expect(combat([{ type: 'fx', fx: 'blink', x: 5, z: 0 }], [foe()]).log.cues).toMatchObject([{ name: 'foe_blink', db: -10 }]); expect(combat([{ type: 'fx', fx: 'blink', x: 5, z: 0, x2: 8, z2: 0, dir: 0 }], []).names()).not.toContain('foe_blink'); });
  it('eine Elite meldet sich einmal, wenn sie nah genug ist, und fällt schwerer', () => {
    const x = combat([], []), see = (px: number) => x.c.update(sceneOf({ actors: [me, foe({ x: px, elite: ['vampiric'] })] }), x.desk); see(30); expect(x.names()).not.toContain('elite_mark'); see(10); see(9); see(30); see(10); expect(x.names().filter((n) => n === 'elite_mark')).toHaveLength(1);
    const fall = (elite: boolean) => combat([{ type: 'death', actorId: 20, defId: 'shadow_hunter', kind: 'enemy', x: 5, z: 0, boss: false, elite }], [foe()]).names(); expect(fall(true)).toContain('elite_death'); expect(fall(false)).not.toContain('elite_death');
  });
  it('den Hinterhalt hört jeder einmal: Die Meldung geht an jeden einzeln', () => { const of = (playerId: number, text = AMBUSH) => { const l: string[] = []; worldCues({ type: 'toast', playerId, text } as any, sceneOf({}).g, (c) => l.push(c.name)); return l; }; expect(of(1)).toEqual(['ambush_hit']); expect(of(2)).toEqual([]); expect(of(1, 'Etwas anderes')).toEqual([]); });
});

describe('Eigener Boss aus dem Editor', () => {
  const ALLE = ['hollow_stag', 'ash_tyrant', null] as const;
  it.each(ALLE)('klingt vollständig wie sein Vorbild (%s) und bringt die Klangausgabe nie zum Stehen', (as) => {
    const id = `x_probe_${as ?? 'ohne'}` as never; if (as) lendBoss(id, as); const like = as ?? 'fallen_guardian', b = bossOf(id), x = bench(), body = new BossBody();
    expect(bodySounds(id)).toEqual(bodySounds(like)); expect(bossSounds(id).filter((n) => n === undefined)).toEqual([]); expect(bossSounds(id)).toEqual(expect.arrayContaining(bodySounds(like)));
    body.hurt(b, 5, x.desk); expect(x.names()).toEqual([PAIN[like].name]); for (let t = 6; t < 12; t += 0.5) body.update(b, sceneOf({ boss: b, t }), t > 9, x.desk); expect(x.names().length).toBeGreaterThan(1);
  });
});
