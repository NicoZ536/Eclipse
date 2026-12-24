/** Osric und Wenzel mit ein bis vier Bots: Stille, Glocken und die Leute an der Tür. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: true }));
import type { Actor } from '../src/contracts/sim';
import type { BossId, ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Enemies } from '../src/sim/registry';
import { angleTo, dist } from '../src/core/math';
import { chimes, ringChime } from '../src/sim/world/noise';
import { needed } from '../src/sim/ai/bosses/councilman';
import { arenaWorld, drive, hero } from './ai.bot';
import { input, run } from './helpers';

const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES = [1, 2, 3, 4], LEVEL = 25;
/** Bots kämpfen; ruft jemand nach Ruhe, stehen sie still, und in den Mechaniken läuten sie. */
function battle(id: BossId, n: number, seed: number, o: { max?: number; clever?: boolean } = {}) {
  const w = arenaWorld({ region: 'undercity', seed, r: 17 }), team = ALL.slice(0, n).map((c) => hero(w, c, LEVEL)); if (n === 1) w.addCompanion(team[0]!.id, 'c_healer', LEVEL);
  const b = w.spawnEnemy(id, 40, 31, { level: LEVEL, roomId: 0 }); if (id === 'councilman') w.state.run.bossId = b.id; const casts = new Set<string>(), phases: number[] = []; let t = 0, downs = 0, shuts = 0, opened = 0, was = false;
  for (; t < (o.max ?? 480) && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    const act = b.action?.id, clever = o.clever !== false, listen = (act === 'os_hush' || act === 'wz_proclaim') && (b.action!.phase === 'active' || b.action!.t > b.action!.windup - 0.5), call = !!b.mem.shut || (act === 'os_crowd' && b.action!.phase === 'windup');
    team.forEach((h, k) => {
      if (!w.actor(h.id)) return; if (clever && listen && seed % 5 !== 4) { input(w, h.id, {}); return; } drive(w, h, { seed: seed + k * 50, orders: !b.mem.shut }); if (!clever || !w.isAlive(h) || !call) return;
      const l = chimes(w).filter((i) => i.state === 0).sort((p, q) => dist(p.x, p.z, h.x, h.z) - dist(q.x, q.z, h.x, h.z)); if (!l.length || (!b.mem.shut && (k || chimes(w).some((i) => i.state === 1)))) return; const mine = l[Math.min(b.mem.shut ? k : 0, l.length - 1)]!;
      if (dist(mine.x, mine.z, h.x, h.z) > 1.5) { const an = angleTo(h.x, h.z, mine.x, mine.z), inp = w.inputs.get(h.id)!; if (!(inp.buttons & 4)) input(w, h.id, { mx: Math.sin(an), mz: Math.cos(an) }); } else input(w, h.id, { buttons: 512 });
    });
    w.step(); if (b.mem.shut && !was) shuts++; if (was && !b.mem.shut && b.action?.id === 'stagger') opened++; was = !!b.mem.shut;
    for (const e of w.drain()) { if (e.type === 'cast' && (e.phase === 'active' || e.ability === 'os_shut')) casts.add(e.ability); if (e.type === 'bossPhase') phases.push(e.phase); if (e.type === 'downed') downs++; }
  }
  return { w, b, t, won: b.dead, casts, phases, downs, shuts, opened, team };
}
const toPhase = (w: World, b: Actor, phase: number) => { for (let k = b.boss!.phase + 1; k <= phase; k++) { b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); } };
const strong = (n: number) => { const w = arenaWorld({ region: 'undercity', r: 17 }), team = ALL.slice(0, n).map((c) => hero(w, c, LEVEL)); for (const h of team) h.stats.maxHp = h.hp = 1e6; const b = w.spawnEnemy('councilman', 40, 31, { level: LEVEL }); w.state.run.bossId = b.id; run(w, 3); return { w, team, b }; };
const force = (w: World, b: Actor, id: string) => { for (let i = 0; i < 30 * 60 && b.action; i++) w.step(); b.mem.queue = [id]; for (let i = 0; i < 10 && b.action?.id !== id; i++) w.step(); b.mem.queue = []; b.mem.next = w.state.time + 60; expect(b.action?.id).toBe(id); };

describe.each(SIZES)('Osric zu %i', (n) => {
  const fights = [1, 2, 3].map((s) => battle('councilman', n, s));
  it('fällt meist, nach allen Phasen, in vernünftiger Zeit', () => {
    console.log('Osric', n, fights.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs} Ketten ${f.opened}/${f.shuts} Leute ${f.w.state.run.tricked ?? 0}`).join(' | '));
    const won = fights.filter((f) => f.won); expect(won.length).toBeGreaterThanOrEqual(2); for (const f of won) { expect(f.phases).toEqual([2, 3]); expect(f.t).toBeGreaterThan(80); expect(f.t).toBeLessThan(330); } expect(fights.reduce((s, f) => s + f.opened, 0)).toBeGreaterThan(0);
  });
  it('hinter Ketten: Genug Glocken zugleich holen ihn heraus', () => {
    const { w, team, b } = strong(n); toPhase(w, b, 3); for (let i = 0; i < 20 * 60 && !b.mem.shut; i++) w.step(); expect(b.mem.shut).toBeTruthy(); expect(chimes(w)).toHaveLength(4); expect(w.damage(team[0]!, b, { amount: 5, element: 'physical' })).toBe(0);
    const k = needed(w); expect(k).toBe([2, 3, 4, 4][n - 1]); for (const i of chimes(w)) i.state = 0; for (const i of chimes(w).slice(0, k - 1)) ringChime(w, i); run(w, 0.5); expect(b.action?.id).toBe('os_shut'); ringChime(w, chimes(w)[k - 1]!); run(w, 0.1); expect(b.action?.id).toBe('stagger'); expect(w.has(b, 'invulnerable')).toBe(false);
  });
});
describe('Osric', () => {
  it('„Ruhe im Saal!“: Wer stillsteht, bleibt unverletzt und bekommt eine Gelegenheit; wer läuft, wird getroffen', () => {
    for (const still of [true, false]) { const { w, team: [h], b } = strong(1); w.state.zones = []; force(w, b, 'os_hush'); const hp = h!.hp; for (let t = 0; t < 5.2 * 60 && b.action?.id === 'os_hush'; t++) { input(w, h!.id, still ? {} : { mx: Math.sin(t / 40), mz: Math.cos(t / 40) }); w.step(); } if (still) { expect(h!.hp).toBe(hp); expect(b.action?.id).toBe('stagger'); expect(w.state.run.heard).toBeUndefined(); } else { expect(w.state.run.heard).toBe(true); expect(b.action?.id).not.toBe('stagger'); } }
  });
  it('„Ruhe im Saal!“: Eine läutende Glocke zieht den Hammer auf sich', () => { const { w, team: [h], b } = strong(1); force(w, b, 'os_hush'); for (let t = 0; t < 1.4 * 60; t++) { input(w, h!.id, {}); w.step(); } ringChime(w, chimes(w)[0]!); for (let t = 0; t < 2 * 60; t++) { input(w, h!.id, { mx: Math.sin(t / 40), mz: Math.cos(t / 40) }); w.step(); } expect(w.state.run.heard).toBeUndefined(); expect(w.state.zones.filter((z) => z.look === 'gavel_fall').every((z) => dist(z.x, z.z, chimes(w)[0]!.x, chimes(w)[0]!.z) < 0.1)).toBe(true); });
  it('Die Leute laufen zur Glocke: Steht Osric im Weg, rennen sie ihn um', () => { const { w, b } = strong(1); toPhase(w, b, 2); force(w, b, 'os_crowd'); const far = [...chimes(w)].sort((p, q) => q.x + q.z - p.x - p.z)[0]!, d = { x: 40 - 17 * 0.95 * Math.SQRT1_2, z: 40 - 17 * 0.95 * Math.SQRT1_2 }; b.stats.moveSpeed = 0; const c = w.map.arena ?? { x: 40, z: 40 }; d.x = c.x - 17 * 0.95 * Math.SQRT1_2; d.z = c.z - 17 * 0.95 * Math.SQRT1_2; b.x = b.px = (d.x + far.x) / 2; b.z = b.pz = (d.z + far.z) / 2; for (const i of chimes(w)) i.state = 0; ringChime(w, far); const hp = b.hp; run(w, 4.2); expect(b.hp).toBeLessThan(hp); expect(w.state.run.tricked).toBe(1); });
  it('setzt alles ein, was er kann, und räumt am Ende auf', () => { const l = [battle('councilman', 2, 5), battle('councilman', 2, 6), battle('councilman', 1, 7)], used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get('councilman').abilities) expect([...used], a).toContain(a); for (const f of l.filter((x) => x.won)) { run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); } });
  it('verläuft bei gleichem Startwert gleich', () => { const go = () => battle('councilman', 1, 9, { max: 100 }).w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); expect(go()).toEqual(go()); });
  it('hält nur JSON-fähigen Zustand', () => { const { b } = battle('councilman', 2, 4, { max: 150 }), { fx: _fx, ...mem } = b.mem; expect(() => JSON.stringify(mem)).not.toThrow(); });
});
describe.each(SIZES)('Wenzel zu %i', (n) => {
  it('fällt schneller als ein Boss, nutzt alles, und Schweigen bringt ihn zu Fall', () => {
    const l = [1, 2, 3].map((s) => battle('town_crier', n, s)); console.log('Wenzel', n, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs} still ${f.w.state.run.tricked ?? 0}`).join(' | ')); expect(l.filter((f) => f.won).length).toBe(3); expect(l.some((f) => (f.w.state.run.tricked ?? 0) > 0)).toBe(true);
    for (const f of l) { expect(f.phases).toEqual([2]); expect(f.t).toBeGreaterThan(30); expect(f.t).toBeLessThan(170); } const used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get('town_crier').abilities) expect([...used], a).toContain(a);
  });
});
