/**
 * Die Kurve nach Kapitel 5 über alle neun Stellungen des Schalters (Etappen 0 bis 8). Ein Held spielt die Kapitel einmal, danach je Stellung alle eingeschalteten Etappen mit echten Beutewürfen und echten Spielstand-Aktionen.
 * Den Kampf selbst misst `e2e/etappenkurve.mjs` mit dem Laufbot, Zahlen in docs/befunde/fortschritt-etappen.md.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { ProfileSave } from '../src/contracts/meta';

/** Alle Module neu geladen, so wie das Spiel mit diesem Schalter startet */
async function game(stage: number) {
  vi.stubEnv('VITE_ETAPPEN', String(stage)); vi.resetModules(); const { usePace } = await import('../src/data/pace'); usePace(true);
  const [stages, after, passage, run, next, registry, sim, items, gates, prolog] = await Promise.all([import('../src/data/stages'), import('./meta.after'), import('./meta.passage'), import('../src/meta/run'), import('../src/meta/next'), import('../src/sim/registry'), import('../src/sim/ai'), import('../src/data/items'), import('../src/data/regions'), import('../src/meta/setup')]);
  return { stages, after, passage, run, next, registry, sim, items, gates, setup: prolog };
}
type Game = Awaited<ReturnType<typeof game>>;
const ORDER: RegionId[] = ['frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
const CLASS: ClassId = 'arcanist', heroes = new Map<number, ProfileSave>(); let base: ProfileSave;
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

beforeAll(async () => { const g = await game(0); base = copy(g.passage.passage({ cls: CLASS, seed: 1 }).p); }, 240_000);
afterAll(() => { vi.unstubAllEnvs(); vi.resetModules(); });

/** Stärke eines gewöhnlichen Gegners dort: Leben mal Schlag, wie der Ablauf und die KI ihn aufstellen */
const threat = (g: Game, r: RegionId) => { const l = g.registry.Regions.get(r).level, k = (1 + (l - 1) * 0.12) * g.sim.gearCurve(l), grit = g.stages.GRIT[r]; return { hp: k * (grit?.hp ?? 1), power: k * (grit?.power ?? 1) }; };

describe.each([0, 1, 2, 3, 4, 5, 6, 7, 8])('Etappen bis %i eingeschaltet', (stage) => {
  let g: Game; beforeAll(async () => { g = await game(stage); }, 120_000);
  const open = () => ORDER.filter((r) => g.gates.REGION_GATE[r] && g.registry.Regions.find(r));

  it('jedes neue Gebiet liegt höher als das davor, seine Gegner halten mehr aus und schlagen härter', () => {
    const list = open(), t = list.map((r) => threat(g, r)), last = (() => { const k = (1 + 25 * 0.12) * g.sim.gearCurve(26); return { hp: k, power: k }; })(); /* das Herz der Eclipse, Level 26 */
    list.forEach((r, i) => { const was = t[i - 1] ?? last; expect(t[i]!.hp, r).toBeGreaterThan(was.hp); expect(t[i]!.power, r).toBeGreaterThan(was.power); expect(t[i]!.power / was.power, `${r}: kein Sprung`).toBeLessThan(2.4); if (i) expect(g.registry.Regions.get(r).level).toBeGreaterThan(g.registry.Regions.get(list[i - 1]!).level); });
    for (const r of list) expect(g.stages.GRIT[r], `${r} braucht eine Zeile in GRIT`).toBeTruthy();
    for (const r of ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'] as const) expect(g.stages.GRIT[r], 'die Kapitel bleiben unverändert').toBeUndefined();
  });

  it('jede Etappe bringt den Helden weiter, macht das Alte nicht wertlos und nennt, was danach kommt', () => {
    const p = copy(base), r = g.after.sketch({ p, seed: 3 }), c = r.c; heroes.set(stage, copy(p)); if (!stage) { expect(r.log).toEqual([]); expect(g.next.onward(p, c)).toBeNull(); return; }
    let level = base.characters[0]!.level;
    for (const [i, s] of r.log.entries()) { const coming = r.log[i + 1];
      expect(s.might, `Etappe ${s.stage}: nicht schwächer, auch wenn eine besondere Wirkung reine Zahlen ersetzt`).toBeGreaterThan(0.9); expect(s.progress, `Etappe ${s.stage}: Level`).toBeGreaterThan(s.level < 30 ? 0.15 : 0); expect(s.to).toBeGreaterThanOrEqual(level); level = s.to; expect(s.to - s.level, 'überspringt nichts').toBeLessThanOrEqual(3);
      if (s.region && s.region !== 'skychain') expect(s.own, `Etappe ${s.stage}: ein Stück, das es nur dort gibt`).toBeGreaterThan(0);
      // Vorfreude: solange noch eine Etappe eingeschaltet ist, führt der nächste Schritt dorthin; danach verrät nichts eine fehlende
      const said = s.next ? `${s.next.title} ${s.next.text}` : ''; if (coming) expect(said, `nach Etappe ${s.stage}`).toMatch(coming.word); else for (const x of g.after.WORDS.slice(stage + 1)) expect(said).not.toMatch(x);
    }
    if (r.log.length > 2) expect(r.log.reduce((k, s) => k * s.might, 1), 'zusammen spürbar stärker').toBeGreaterThan(1 + 0.02 * r.log.length); expect(c.level).toBeLessThanOrEqual(30); expect(r.log.at(-1)!.old, 'Einzelstücke aus den Kapiteln trägt man noch').toBeGreaterThanOrEqual(2);
  }, 240_000);
});

it('mit weniger Etappen steht man nie weiter als mit mehr, und niemand erreicht Level 30 vor der sechsten', () => {
  const level = [...heroes].sort(([a], [b]) => a - b).map(([, p]) => p.characters[0]!.level); expect(level).toHaveLength(9); level.slice(1).forEach((l, i) => expect(l).toBeGreaterThanOrEqual(level[i]!)); expect(level[5]).toBeLessThan(30); expect(level[8]).toBeGreaterThanOrEqual(29);
});
it('die Kapitel spielen sich mit und ohne Etappen gleich', async () => { const go = async (n: number) => { const g = await game(n); return JSON.stringify(g.passage.passage({ cls: CLASS, seed: 2, runs: 14 }).log); }; expect(await go(8)).toBe(await go(0)); }, 240_000);
