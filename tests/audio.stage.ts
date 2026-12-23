/** Spielt einen Bosskampf der echten Simulation durch Klangregie und Player, mit den festen Plätzen und echten Längen, ohne Browser. Schreibt mit, was wirklich erklingt. */
import '../src/sim/content';
import measured from '../tools/audio/messwerte.json';
import { Combat } from '../src/audio/combat';
import type { Cue, Desk, Scene } from '../src/audio/desk';
import { MANIFEST, PIECES } from '../src/audio/manifest';
import { WorldMood } from '../src/audio/mood';
import { Player } from '../src/audio/player';
import { gridOf } from '../src/audio/raster';
import { WorldPart } from '../src/audio/world';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { Regions } from '../src/sim/registry';
import { arenaWorld, drive, hero } from './ai.bot';
import { node } from './audio.kit';

const length = measured as unknown as Record<string, [number]>;
/** Ein bestellter Einzelklang: wann er beginnt, und bis wann er wirklich zu hören ist (gleich `at`: gar nicht) */
export interface Sound { cue: Cue; asked: number; at: number; until: number; pan: () => number; gain: () => number }
export interface Look { t: number; world: World; me: Actor; boss: Actor | null; sounds: Sound[] }
export interface StageOpts { region: RegionId; party: ClassId[]; seed: number; small?: boolean; seconds: number; /** Anteil Leben des Bosses, sobald die Zeit erreicht ist: führt durch die Phasen */ hp?: [t: number, share: number][]; each?(l: Look): void }

export function stage(o: StageOpts): { sounds: Sound[]; asked: { t: number; cue: Cue; ok: boolean }[]; bar: number } {
  const random = Math.random; let seed = o.seed * 7919; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    const level = Regions.get(o.region).level, w = arenaWorld({ region: o.region, seed: o.seed, r: 17 }), heroes = o.party.map((c) => hero(w, c, level)), me = heroes[0]!, a = w.map.arena!, boss = w.spawnEnemy(Regions.get(o.region).boss!, a.x, a.z - 4, { level, roomId: 0 }); w.state.run.bossId = boss.id;
    const live: any[] = [], sounds: Sound[] = [], asked: { t: number; cue: Cue; ok: boolean }[] = [], ctx: any = { state: 'running', currentTime: 10, createGain: () => node(), createBiquadFilter: () => node(), createStereoPanner: () => node() };
    ctx.createBufferSource = () => { const s: any = node({ onended: null, buffer: null, from: 0, end: 0, start(at: number, off = 0) { s.from = Math.max(at, ctx.currentTime); s.end = s.from + (s.buffer.duration - off) / s.playbackRate.value; live.push(s); }, stop(at = ctx.currentTime) { s.end = Math.min(s.end, Math.max(at, ctx.currentTime)); if (s.end <= s.from) s.end = s.from; } }); return s; };
    ctx.createBuffer = (_c: number, n: number, sampleRate: number) => { const data = new Float32Array(n); return { duration: n / sampleRate, length: n, numberOfChannels: 1, sampleRate, getChannelData: () => data }; };
    const buffers = new Map<string, any>(), take = (name: string, want?: number) => { const files = MANIFEST.sfx[name]; if (!files?.length) return null; const i = want ?? Math.floor(Math.random() * files.length), f = files[i]!; let b = buffers.get(f); if (!b) { const duration = length[f]![0], data = new Float32Array(Math.round(duration * 1000)).fill(1); buffers.set(f, (b = { duration, length: data.length, sampleRate: 1000, numberOfChannels: 1, getChannelData: () => data })); } return { take: i, buffer: b }; };
    const player = new Player(ctx, { input: () => node(), hall: node(), wet: () => 0 } as any, { has: (n: string) => !!MANIFEST.sfx[n]?.length, weight: () => 0, pick: take, load: async () => {} } as any, () => Math.PI * 1.25); player.small = !!o.small; player.key = 'd';
    const duck = { trigger: () => null, hold() {}, release() {}, level: () => 0 }, desk = { play: (cue: Cue) => { const n = live.length, ok = player.play(cue); asked.push({ t: w.state.time, cue, ok }); if (!ok) return; const s = live[n], v = (player as any).voices.at(-1); if (s) sounds.push({ cue, asked: w.state.time, get at() { return s.from - 10; }, get until() { return s.end - 10; }, pan: () => v.nodes.at(-1).pan.value, gain: () => v.gain.gain.value }); }, loop() {}, stop: (id: string, f?: number) => player.stop(id, f), retime: (id: string, end: number) => player.retime(id, end), ready: () => true, lift: (id: string, db: number) => (player as any).lift?.(id, db), duck } as unknown as Desk;
    const parts = [new Combat(), new WorldPart()], g = { localId: me.id, state: w.state, map: w.map } as unknown as Scene['g'], mood = new WorldMood(), grid = gridOf(PIECES[`boss_${Regions.get(o.region).boss}`]!), bar = grid.barTime, beat = (b?: boolean) => { const l = b ? bar : bar / 4, x = ctx.currentTime + 0.02; return Math.ceil(x / l) * l - ctx.currentTime; }, steps = [...(o.hp ?? [])];
    for (let i = 0; i < o.seconds * 60 && !boss.dead; i++) {
      if (steps[0] && w.state.time >= steps[0][0]) boss.hp = Math.min(boss.hp, boss.stats.maxHp * steps.shift()![1]); else if (o.hp) boss.hp = Math.max(boss.hp, boss.stats.maxHp * 0.12);
      heroes.forEach((h, k) => { if (!w.actor(h.id)) return; drive(w, h, { seed: o.seed + k * 50 }); h.hp = Math.max(h.hp, h.stats.maxHp * 0.6); }); w.step(); ctx.currentTime = 10 + w.state.time;
      for (let k = live.length - 1; k >= 0; k--) if (live[k].end <= ctx.currentTime) { const s = live[k]; live.splice(k, 1); s.onended?.(); }
      player.ear.x = me.x; player.ear.z = me.z; (player as any).follow?.(w.state.actors); for (const e of w.drain()) for (const p of parts) p.handle(e, g, desk);
      const s: Scene = { g, screen: 'game', me, boss: boss.dead ? null : boss, danger: w.state.mood.danger, eclipse: 0, now: ctx.currentTime, dt: 1 / 60, room: 'platz', roomIndex: 0, mood, phone: !!o.small, speaker: !!o.small, beat }; for (const p of parts) p.update(s, desk);
      o.each?.({ t: w.state.time, world: w, me, boss, sounds });
    }
    return { sounds, asked, bar };
  } finally { Math.random = random; }
}
