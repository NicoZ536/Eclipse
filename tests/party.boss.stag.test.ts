import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { dist } from '../src/core/math';
import { quarry } from '../src/data/bosses/hollow_stag';
import { knockDown } from '../src/sim/combat/downed';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

/** Hohler Hirsch und Gefallener Wächter zu dritt und zu viert: Zielwahl, Getrennte, Stapeln, Abgänge mitten in der Mechanik. */
const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], CX = 40, CZ = 35, SEEDS = [1, 2, 3, 4, 5];
type Lair = { w: World; all: Actor[]; b: Actor };
/** Boss in seiner letzten verlangten Phase vor n zähen Helden */
function lair(id: 'hollow_stag' | 'fallen_guardian', n: number, seed: number, phase: number, hp = 1e6): Lair {
  const region = id === 'hollow_stag' ? 'woods' : 'valtheris', level = region === 'woods' ? 1 : 6, w = arenaWorld({ region, seed, r: 17 }), all = CLASSES.slice(0, n).map((c) => hero(w, c, level));
  for (const h of all) h.stats.maxHp = h.hp = hp; const b = w.spawnEnemy(id, CX, CZ - 4, { level, roomId: 0 }); w.state.run.bossId = b.id; run(w, 3);
  for (let k = 2; k <= phase; k++) { b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.4); } return { w, all, b };
}
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
/** wie der Netz-Host: Wer getrennt ist, bleibt geschützt stehen */
const absent = (w: World, h: Actor, on = true) => { h.mem.absent = on; if (on) { w.inputs.delete(h.id); w.status(h, 'invulnerable', 0.8); } };
/** Ziele (Platz in der Gruppe) aller Ansagen einer Fähigkeit über `sec` Sekunden */
function aims({ w, all, b }: Lair, ability: string, sec: number, each: () => void): number[] {
  const out: number[] = []; for (let i = 0; i < sec * 60; i++) { each(); w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.actorId === b.id && e.ability === ability && e.phase === 'windup') out.push(all.findIndex((h) => h.id === b.action?.targetId)); } return out;
}
const tough = (l: Lair) => { for (const h of l.all) if (l.w.isAlive(h)) h.hp = h.stats.maxHp; };
const RUNS = [['hs_mistrun', 2, 0.5, 80], ['hs_stampede', 3, 0.3, 50]] as const;

describe.each([3, 4])('Hohler Hirsch zu %i', (n) => {
  it.each(RUNS)('%s: jeder kommt gleich oft an die Reihe', (id, phase, share, sec) => {
    for (const seed of SEEDS) { const l = lair('hollow_stag', n, seed, phase), hit = aims(l, id, sec, () => { tough(l); l.b.hp = l.b.stats.maxHp * share; }), per = l.all.map((_, k) => hit.filter((t) => t === k).length); expect(hit.length, `${seed}`).toBeGreaterThanOrEqual(6); expect(Math.min(...per), `${seed}: ${per}`).toBeGreaterThan(0); expect(Math.max(...per) - Math.min(...per), `${seed}: ${per}`).toBeLessThanOrEqual(1); }
  });
  it.each(RUNS)('%s: gilt nie einem Getrennten, nach seiner Rückkehr wieder', (id, phase, share, sec) => {
    for (const seed of SEEDS) {
      const l = lair('hollow_stag', n, seed, phase), away = l.all[seed % n]!, keep = () => { tough(l); l.b.hp = l.b.stats.maxHp * share; }; const gone = aims(l, id, sec, () => { keep(); absent(l.w, away); }); expect(gone.length, `${seed}`).toBeGreaterThanOrEqual(6); expect(gone, `${seed}`).not.toContain(seed % n);
      absent(l.w, away, false); expect(aims(l, id, sec, keep), `${seed}`).toContain(seed % n);
    }
  });
  it('Dornensturm: trennt sich das Ziel zwischen Wahl und Ansage, gilt der Lauf einem anderen', () => {
    for (const seed of SEEDS) {
      const l = lair('hollow_stag', n, seed, 3); let gone: Actor | undefined; const hit = aims(l, 'hs_stampede', 30, () => { tough(l); l.b.hp = l.b.stats.maxHp * 0.3; const c = l.b.mem.chain; if (!gone && c?.at > 0) gone = l.w.actor(c.to); if (gone) absent(l.w, gone); });
      expect(gone, `${seed}`).toBeDefined(); expect(hit.length, `${seed}`).toBeGreaterThanOrEqual(3); expect(hit, `${seed}`).not.toContain(l.all.indexOf(gone!));
    }
  });
  it('sind alle getrennt, läuft die Jagd blind zu Ende, statt zu stocken', () => {
    for (const seed of SEEDS) { const l = lair('hollow_stag', n, seed, 2); let hunted = false; const hit = aims(l, 'hs_mistrun', 30, () => { tough(l); hunted ||= !!l.b.mem.hunt; if (hunted) for (const h of l.all) absent(l.w, h); }); expect(hit, `${seed}`).toEqual([-1, -1, -1]); expect(l.b.mem.hunt).toBeUndefined(); expect(l.w.has(l.b, 'invisible')).toBe(false); }
  });
  it('keilt nicht nach einem Getrennten aus, der in seinem Rücken steht', () => {
    const kicks = (off: boolean) => SEEDS.reduce((sum, seed) => {
      const l = lair('hollow_stag', n, seed, 1), { all, b, w } = l, back = all[n - 1]!; return sum + aims(l, 'hs_kick', 25, () => { tough(l); b.hp = b.stats.maxHp; if (off) absent(w, back); if (!b.action) all.forEach((h, k) => { const an = b.facing + (h === back ? Math.PI : (k - (n - 2) / 2) * 0.5); put(h, b.x + Math.sin(an) * 3, b.z + Math.cos(an) * 3); }); }).length;
    }, 0); expect(kicks(true)).toBe(0); expect(kicks(false)).toBeGreaterThan(SEEDS.length);
  });
});
it('Hohler Hirsch zu zweit: Reihenfolge der Läufe wie eh und je, nur ein Getrennter fällt heraus', () => { const l = lair('hollow_stag', 2, 1, 1), order = () => [0, 1, 2, 3].map((k) => l.all.findIndex((h) => h.id === quarry(l.w, l.b, k)!.id)); expect(order()).toEqual([0, 1, 0, 1]); l.all[0]!.mem.absent = true; expect(order()).toEqual([1, 1, 1, 1]); expect(l.b.mem.turns?.run).toBeUndefined(); });

describe.each([3, 4])('Gefallener Wächter zu %i, Regen im Urteil', (n) => {
  /** Spielt ein Urteil durch, ohne dass jemand Siegel hält; `at` stellt die Helden jeden Tick. `worst`: meiste Treffer im selben Augenblick je Held */
  function judged(seed: number, at: (k: number) => { x: number; z: number }, off?: number) {
    const l = lair('fallen_guardian', n, seed, 3), { w, all, b } = l; for (let i = 0; i < 900 && b.action?.id !== 'fg_judgement'; i++) { tough(l); w.step(); w.drain(); } expect(b.action?.id).toBe('fg_judgement'); const drops: { x: number; z: number }[] = [], seen = new Set<number>(), worst = all.map(() => 0);
    while (b.action?.id === 'fg_judgement' && b.action.phase === 'windup') {
      for (const a of w.state.actors) if (a.ownerId === b.id) a.dead = true; all.forEach((h, k) => { const p = at(k); put(h, p.x, p.z); h.shield = 0; if (k === off) absent(w, h); }); tough(l); w.step(); const hits = w.drain().filter((e) => e.type === 'hit' && e.srcId === b.id); if (b.action?.phase !== 'windup') break;
      for (const z of w.state.zones) if (z.look === 'eclipse_burst' && z.ownerId === b.id && !seen.has(z.id)) { seen.add(z.id); drops.push({ x: z.x, z: z.z }); } all.forEach((h, k) => { worst[k] = Math.max(worst[k]!, hits.filter((e) => e.type === 'hit' && e.dstId === h.id).length); });
    } return { drops, worst };
  }
  const seals = (x: number, z: number) => ({ x: CX + x, z: CZ + z });
  it('trifft dicht Beisammenstehende nicht mehrfach', () => { for (const seed of SEEDS) { const { drops, worst } = judged(seed, (k) => seals((k % 2) * 1.1 - 0.5, 2.6 + (k >> 1) * 1.1)); expect(drops.length, `${seed}`).toBeGreaterThanOrEqual(4); expect(worst, `${seed}`).toEqual(worst.map(() => 1)); } });
  it('fällt auf jeden, der für sich steht, aber nicht auf Getrennte', () => { for (const seed of SEEDS) { const spot = (k: number) => seals(Math.sin(k * 1.57 + seed) * 3.6, Math.cos(k * 1.57 + seed) * 3.6), off = seed % n, { drops } = judged(seed, spot, off), on = (k: number) => drops.filter((d) => dist(d.x, d.z, spot(k).x, spot(k).z) < 0.6).length; for (let k = 0; k < n; k++) if (k === off) expect(on(k), `${seed}`).toBe(0); else expect(on(k), `${seed}: Platz ${k}`).toBeGreaterThanOrEqual(3); } });
});

describe.each([3, 4])('Abgänge mitten in der Mechanik zu %i', (n) => {
  const CASES = [['hollow_stag', 2, 'hs_vanish'], ['hollow_stag', 2, 'hs_mistrun'], ['hollow_stag', 3, 'hs_stampede'], ['fallen_guardian', 3, 'fg_judgement'], ['fallen_guardian', 3, 'fg_crescent']] as const;
  it.each(CASES)('%s, Phase %i, %s: Sturz, Trennung und Verlassen stocken nichts und hinterlassen nichts', (id, phase, ability) => {
    for (const how of ['down', 'absent', 'leave', 'leaveAll'] as const) for (const [seed, at] of [[1, 0.1], [2, 1.2]] as const) {
      const name = `${how} ${seed}`, l = lair(id, n, seed, phase, 1e5), { w, all, b } = l; for (let i = 0; i < 60 * 60 && b.action?.id !== ability; i++) { tough(l); if (ability === 'fg_crescent' && !b.action) b.mem.queue = [ability]; /* sonst käme die Sichel nur zufällig */ w.step(); w.drain(); } expect(b.action?.id, name).toBe(ability); run(w, at);
      const t = w.players.find((h) => h.id === b.action?.targetId) ?? all[0]!, others = w.players.filter((h) => h !== t); if (how === 'down') knockDown(w, t); if (how === 'leave') w.playerLeft(t.id, 'c_healer'); if (how === 'leaveAll') for (const h of [t, ...others.slice(1)]) w.playerLeft(h.id, 'c_healer');
      let idle = 0, longest = 0; const group = () => w.players.length > 2; for (let i = 0; i < 20 * 60; i++) { for (const h of w.players) if (how === 'absent' && h === t && i < 600) absent(w, h); else { h.mem.absent = false; if (w.isAlive(h)) { h.hp = h.stats.maxHp; drive(w, h, { seed: seed + h.id }); } } b.hp = Math.max(b.hp, b.stats.maxHp * (phase === 2 ? 0.5 : 0.2)); w.step(); for (const e of w.drain()) if (group() && e.type === 'cast' && e.actorId === b.id && e.phase === 'windup') expect(w.actor(b.action?.targetId ?? 0)?.mem.absent ?? false, `${name} ${e.ability}`).toBe(false); idle = b.action ? 0 : idle + 1; longest = Math.max(longest, idle); }
      expect(longest / 60, name).toBeLessThan(7); expect(w.state.run.phase, name).toBe('active'); expect([b.x, b.z, b.hp, b.stats.maxHp].every(Number.isFinite)).toBe(true); expect(() => JSON.stringify(b.mem)).not.toThrow();
      w.clearStatus(b, 'invulnerable'); b.boss!.phase = 3; w.damage(w.players.find((h) => w.isAlive(h))!, b, { amount: 1e7, flat: true, element: 'physical' }); run(w, 0.1); expect(b.dead, name).toBe(true); expect(w.state.zones.filter((z) => z.team === 'foes' || z.tags.includes('seal')), name).toHaveLength(0); expect(w.mem.order, name).toBeUndefined();
    }
  });
});
