import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { BossBody, IDLE, KNEEL, KNEEL_LOOP, PAIN, SLOW, bodySounds } from '../src/audio/bossBody';
import { BOSS_HOW } from '../src/audio/danger';
import { PRIO, type Cue, type Desk, type LoopCue, type Scene } from '../src/audio/desk';
import { BUDGET, Player } from '../src/audio/player';
import { bossSounds } from '../src/audio/preload';
import { BOSS_IDS } from '../src/contracts/ids';
import { LENDERS } from '../src/audio/wardens';

/** Kleine Gegner bleiben hörbar, Bosse schweigen nie lange (docs/SOUNDDESIGN.md, 4 und 5.3). */
const node = (): any => { const p = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }), n: any = { gain: p(), pan: p(), frequency: p(), Q: p(), playbackRate: p(), connect: (x: any) => x, disconnect() {}, start() {}, stop() {} }; return n; };
const stage = () => { const ctx: any = { state: 'running', currentTime: 5, createGain: node, createStereoPanner: node, createBiquadFilter: node, createBufferSource: node }, bank: any = { has: () => true, weight: () => 0, pick: () => ({ take: 0, buffer: { duration: 0.01, numberOfChannels: 1 } }) }; return { ctx, p: new Player(ctx, { input: node, hall: node(), wet: () => 0 } as any, bank, () => 0) }; };
const foe = (name: string, x: number, prio: Cue['prio'] = PRIO.normal): Cue => ({ name, bus: 'foe', prio, at: { x, z: 0 }, limits: [] });

describe('Dichte', () => {
  it('Schichten eines Ereignisses zählen als ein Anschlag, getrennte Orte und Zeiten einzeln', () => {
    const count = (layered: boolean) => { const { ctx, p } = stage(); let n = 0; for (let i = 0; i < 30; i++) { ctx.currentTime += 0.031; for (const [k, name] of ['fw_beast', 'mt_hide'].entries()) if (p.play(foe(name, layered ? 3 : 3 + k * 4))) n++; for (const v of [...p.active]) (v as any).src.onended(); } return n; };
    const one = count(true), two = count(false); expect(one).toBe(BUDGET.full.sounds); expect(two).toBeLessThan(one); expect(two).toBe(BUDGET.full.events);
  });
  it('ist es voll, schweigt fremdes Normales, aber nie ein Tod oder naher Angriff; was schweigt, sperrt nichts', () => {
    const { ctx, p } = stage(); for (let i = 0; i < 40; i++) { ctx.currentTime += 0.02; p.play(foe('fw_beast', i)); for (const v of [...p.active]) (v as any).src.onended(); } const lock = [{ key: 'x', every: 9 }];
    expect(p.play({ ...foe('en_lost_hurt', 1), limits: lock })).toBe(false); expect(p.play({ ...foe('en_lost_death', 1, PRIO.key), limits: lock })).toBe(true); expect(p.play(foe('fw_beast', 2, PRIO.own))).toBe(true);
  });
});

describe('Bosskörper', () => {
  const act = (id: string, o: object = {}): any => ({ id: 9, x: 3, z: 0, action: null, boss: { id, phase: 1, transition: 0 }, ...o });
  const watch = (id: string, open: boolean, o: object = {}) => { const heard: { t: number; c: Cue }[] = [], loops = new Set<string>(), s = { now: 0 } as Scene, desk = { play: (c: Cue) => heard.push({ t: s.now, c }), loop: (_: string, l: LoopCue) => loops.add(l.name), stop: () => {} } as unknown as Desk, body = new BossBody(), a = act(id, o); for (let i = 0; i < 1200; i++) { s.now = i / 60; body.update(a, s, open, desk); } return { heard, loops, body, desk, a }; };
  it.each(BOSS_IDS.map((id) => [id]))('%s: kniet hörbar, und zwischen den Angriffen liegen höchstens 1,6 s ohne Lebenszeichen', (id) => {
    const down = watch(id, true); expect(down.heard.length + down.loops.size).toBeGreaterThan(0); if (KNEEL_LOOP[id]) expect([...down.loops]).toEqual([KNEEL_LOOP[id]!.name]); else for (let i = 1; i < down.heard.length; i++) expect(down.heard[i]!.t - down.heard[i - 1]!.t).toBeLessThan(1.6);
    const up = watch(id, false).heard; /* das Herz schlägt; seine Haut spannt sich nur ab und zu */ if (!IDLE[id]) { expect(new Set(up.map((h) => h.c.name))).toEqual(new Set([SLOW[id]!.name])); return expect(up.slice(1).every((h, i) => h.t - up[i]!.t >= 3.9 && h.t - up[i]!.t < 5)).toBe(true); } const gaps = up.slice(1).map((h, i) => h.t - up[i]!.t); expect(Math.max(...gaps)).toBeLessThan(1.6); expect(new Set(gaps.map((g) => g.toFixed(1))).size).toBeGreaterThan(2); // nie im Gleichmaß
  });
  it('schweigt in Angriff und Wandlung; ein Schmerzlaut kommt höchstens alle 1,6 s', () => {
    expect(watch('hollow_stag', false, { action: { phase: 'windup' } }).heard).toEqual([]); expect(watch('hollow_stag', false, { boss: { id: 'hollow_stag', phase: 2, transition: 1 } }).heard).toEqual([]);
    const x = watch('ash_tyrant', false), n = x.heard.length; for (let t = 30; t < 34; t += 0.1) x.body.hurt(x.a, t, x.desk); expect(x.heard.slice(n).every((h) => h.c.name === PAIN.ash_tyrant.name)).toBe(true); expect(x.heard.length - n).toBe(3); const own = Object.entries(PAIN).filter(([id]) => !(LENDERS as string[]).includes(id)); expect(new Set(own.map(([, p]) => p.name)).size).toBe(own.length); /* jeder hat seinen eigenen, nur Wärter und Hauptleute leihen ihn und klingen tiefer oder höher */ expect(new Set(LENDERS.map((id) => JSON.stringify(PAIN[id]))).size).toBe(LENDERS.length);
  });
  it('alles davon liegt im Kampf bereit', () => { for (const id of BOSS_IDS) { expect(bossSounds(id)).toEqual(expect.arrayContaining(bodySounds(id))); for (const x of KNEEL[id] ?? []) expect(bodySounds(id)).toContain(x.name); } });
  it('jede Erinnerung des Herzens hat ihren festen Ton', () => { expect(['stag', 'guardian', 'oracle', 'tyrant'].map((n) => BOSS_HOW[`eh_echo_${n}`]?.say?.take)).toEqual([0, 1, 2, 3]); });
});
