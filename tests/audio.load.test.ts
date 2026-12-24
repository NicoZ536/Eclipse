import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { Combat } from '../src/audio/combat';
import { signOf } from '../src/audio/danger';
import type { Cue, Desk, LoopCue, Scene } from '../src/audio/desk';
import { MANIFEST } from '../src/audio/manifest';
import { levelOf } from '../src/audio/mix';
import { WorldMood } from '../src/audio/mood';
import { BUDGET, Player } from '../src/audio/player';
import { SAFE, SLOTS, SLOTS_SMALL, total } from '../src/audio/voices';
import { SMITH_IDS, CLASS_WEAPONS, COMPANION_IDS, EXPEDITION_REGIONS, type ClassId } from '../src/contracts/ids';
import { Abilities, Classes, Enemies, Regions } from '../src/sim/registry';
import { drive } from './combat.bot';
import { arena, setupFor } from './combat.kit';
import { factories } from './audio.kit';
import { record, type Recording } from './audio.scene';

const measured = JSON.parse(readFileSync(new URL('../tools/audio/messwerte.json', import.meta.url), 'utf8')) as Record<string, [number]>;
interface Shot { cue: Cue; t: number; ok: boolean; start: number; cut: number }
/** Spielt eine Aufnahme durch den echten Player; Klänge haben ihre wirkliche Länge. */
function replay(rec: Recording, small = false, budget = BUDGET.full) {
  let made: any = null; const ctx: any = { ...factories(), state: 'running', currentTime: 0, sampleRate: 48000 }; ctx.createBufferSource = () => (made = { disconnect() {}, playbackRate: { value: 1 }, connect: (n: any) => n, start(at: number) { this.at = at || ctx.currentTime; }, /** Ein geplantes Ende zählt nicht als Verdrängung */ stop(at = 0) { if (at - ctx.currentTime < 0.06) this.cut = ctx.currentTime; } });
  const bank: any = { has: (n: string) => !!MANIFEST.sfx[n]?.length, weight: () => 0, pick: (n: string) => { const f = MANIFEST.sfx[n]; return f?.length ? { take: 0, buffer: { duration: measured[f[0]!]![0], numberOfChannels: 1 } } : null; }, load: async () => null }, mixer: any = { input: () => ({}), hall: {}, wet: () => 0.1 };
  const p = new Player(ctx, mixer, bank, () => 0), shots: (Shot & { src: any })[] = []; p.small = small; p.budget = budget; let peak = 0; const groups: Record<string, number> = {};
  for (const w of rec.wishes) {
    ctx.currentTime = w.t; Object.assign(p.ear, w.ear); if (!('cue' in w)) continue; made = null; const ok = p.play(w.cue); shots.push({ cue: w.cue, t: w.t, ok, src: made, start: made?.at ?? 0, cut: Infinity });
    const live = p.active.filter((v: any) => v.until > w.t); peak = Math.max(peak, live.length); const n: Record<string, number> = {}; for (const v of live) n[v.group] = (n[v.group] ?? 0) + 1; for (const [k, x] of Object.entries(n)) groups[k] = Math.max(groups[k] ?? 0, x);
  }
  for (const s of shots) if (s.src?.cut !== undefined) s.cut = s.src.cut; return { shots, peak, groups, rate: shots.filter((s) => s.ok).length / rec.seconds, wished: shots.length / rec.seconds };
}
const BODY = /^(bd_light|bd_heavy|bd_kill|hit_metal|mt_ward)$/;
/** Auch der Einschlag einer Ultimate ist zu hören: Zündet sie im selben Takt, darf auf kleinen Geräten der Körperschlag dahinter wegfallen. */ const ULTIMATE = new RegExp(`^ab_(${Classes.all().flatMap((c) => c.ultimates.map((u) => u.id)).join('|')})$`);

describe('Last im Kampf', () => {
  const crowd = record('vier18'), solo = record('solo6');
  it.each([['groß', false], ['klein', true]] as const)('vier Helden gegen 18, %s: kein eigener Takt bleibt stumm, die Plätze halten', (_n, small) => {
    const r = replay(crowd, small), slots = small ? SLOTS_SMALL : SLOTS; expect(r.wished).toBeGreaterThan(50); expect(crowd.ownHits.length).toBeGreaterThan(20);
    const heard = crowd.ownHits.filter((t) => r.shots.some((s) => s.ok && s.cue.bus === 'own' && (BODY.test(s.cue.name) || ULTIMATE.test(s.cue.name)) && Math.abs(s.t - t) < 0.035)); expect(heard.length).toBe(crowd.ownHits.length);
    expect(r.peak).toBeLessThanOrEqual(total(slots)); for (const [g, n] of Object.entries(r.groups)) expect(n, g).toBeLessThanOrEqual(slots[g as keyof typeof slots]);
    expect(r.shots.filter((s) => s.ok && s.cut >= s.start && s.cut < s.start + SAFE - 1e-6).map((s) => s.cue.name)).toEqual([]);
  });
  it('höchstens 25 Klänge je Sekunde, Eigenes und Gefahr ohne Verzögerung', () => {
    for (const rec of [crowd, solo]) { const r = replay(rec); expect(r.rate, rec.name).toBeLessThanOrEqual(25); for (const s of r.shots) if (s.ok && (s.cue.bus === 'own' || s.cue.bus === 'danger')) { if (s.cue.end === undefined) expect(s.start, s.cue.name).toBeCloseTo(s.t + (s.cue.when ?? 0), 6); else expect(s.start, s.cue.name).toBeLessThanOrEqual(s.t + s.cue.end); if (/^(bd_|tx_|hurt_|pr_hit|guard_hit|dg_(?!.*_go)|dodge)/.test(s.cue.name)) expect(s.start, s.cue.name).toBe(s.t); } }
  });
  it('ruhige Klangdichte nimmt nur Fremdes weg', () => {
    const dice = vi.spyOn(Math, 'random').mockReturnValue(0.5), full = replay(crowd), calm = replay(crowd, false, BUDGET.calm), of = (r: typeof full, bus: string) => r.shots.filter((s) => s.ok && s.cue.bus === bus).length; expect(calm.rate).toBeLessThan(full.rate - 3);
    for (const bus of ['danger', 'own', 'boss']) expect(of(calm, bus), bus).toBeGreaterThanOrEqual(of(full, bus) * 0.99); /* ein einzelner Ton darf im Gedränge anders fallen */ expect(of(calm, 'foe') + of(calm, 'ally')).toBeLessThan((of(full, 'foe') + of(full, 'ally')) * 0.75); dice.mockRestore();
  });
  it('Parade, Warnung und Schaden an mir erklingen immer', () => { const r = replay(crowd); for (const s of r.shots) if (s.cue.prio === 3 && s.cue.bus === 'own') expect(s.ok || r.shots.some((o) => o.ok && o.cue.name === s.cue.name && s.t - o.t < 0.2 && s.t >= o.t), s.cue.name).toBe(true); });
  it('die Warnzeichen aller Gegner liegen schon in der Basis bereit: Der erste Kampf dekodiert nichts mehr', () => {
    const { w, p } = arena('guardian'); w.state.spec.regionId = 'hub'; const g = { localId: p.id, state: w.state, map: w.map } as unknown as Scene['g'];
    const ready = new Set(new Combat().wants({ g, screen: 'game', me: p, boss: null, danger: 0, eclipse: 0, now: 0, dt: 1 / 60, room: 'platz', roomIndex: 0, mood: new WorldMood(), phone: false }));
    for (const r of EXPEDITION_REGIONS) for (const id of Regions.get(r).enemies.map((e) => e.id)) for (const a of Enemies.get(id).abilities) { const sign = signOf(Abilities.get(a)); if (sign) expect(ready.has(sign), `${r}, ${id}, ${a}: ${sign}`).toBe(true); }
  });
  it('jeder gewünschte Klang hat einen Pegel im Verzeichnis', () => { for (const w of [...crowd.wishes, ...solo.wishes]) if ('cue' in w) expect(Number.isFinite(levelOf(w.cue.name)), w.cue.name).toBe(true); });
});

describe('Im Kampf muss nichts nachgeladen werden', () => {
  it.each(EXPEDITION_REGIONS)('%s: was Helden, Begleiter, Gegner und Boss hören lassen, steht auf der Wunschliste', { timeout: 60_000 }, (region) => {
    const classes = Object.keys(CLASS_WEAPONS) as ClassId[], missing = new Set<string>(), { boss, enemies } = Regions.get(region);
    for (const [v, mode] of (['solo', 'four', 'boss', 'solo'] as const).entries()) {
      const mine = classes[v]!, weapon = (c: ClassId) => CLASS_WEAPONS[c][v % CLASS_WEAPONS[c].length]!, { w, p } = arena(mine, { weapon: weapon(mine), level: 20, seed: 7 + v }), team = [p]; w.map.arena = { x: p.x, z: p.z, r: 13 }; w.state.spec.regionId = region;
      if (mode === 'solo') w.addCompanion(p.id, COMPANION_IDS[v]!, 20); else for (const c of classes) if (c !== mine) { const q = w.addPlayer(setupFor(c, { level: 20, weapon: weapon(c) })); q.x = q.px = p.x + team.length; q.z = q.pz = p.z + 1; team.push(q); }
      const g = { localId: p.id, state: w.state, map: w.map } as unknown as Scene['g'], combat = new Combat(), pool = mode === 'boss' ? (boss ? [boss] : SMITH_IDS) : enemies.map((e) => e.id); let ready: Set<string> | null = null;
      const heard = (n: string) => { if (ready && MANIFEST.sfx[n]?.length && !ready.has(n)) missing.add(`${n} (${mode}, ${mine})`); }, desk = { play: (c: Cue) => heard(c.name), loop: (_id: string, c: LoopCue) => heard(c.name), stop() {}, retime() {}, duck: { trigger() {}, hold() {}, release() {} } } as unknown as Desk;
      for (let i = 0; i < 12 * 60; i++) {
        if (i % 30 === 0) for (let k = w.state.actors.filter((a) => a.team === 'foes' && !a.dead).length; k < (mode === 'boss' ? 1 : 8); k++) { const e = w.spawnEnemy(pool[(k + i) % pool.length]!, p.x + Math.sin(i + k) * 6, p.z + Math.cos(i + k) * 6, { level: 20 }); e.mem.alert = true; }
        for (const q of team) { drive(w, q); q.hp = Math.max(q.hp, q.stats.maxHp * 0.6); if (i % 400 === 200) q.ult = 100; } w.step();
        const s: Scene = { g, screen: 'game', me: p, boss: w.state.actors.find((a) => a.boss && !a.dead) ?? null, danger: 1, eclipse: 0, now: w.state.time, dt: 1 / 60, room: 'platz', roomIndex: 0, mood: new WorldMood(), phone: false }; ready ??= new Set(combat.wants(s)); for (const e of w.drain()) combat.handle(e, g, desk); combat.update(s, desk);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
