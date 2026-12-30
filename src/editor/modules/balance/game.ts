import { LISTED } from './labels';
import { balanceTables, boundsOf, leaves, type Bounds } from '../../../pack/sim/balance';
import type { Kit } from '../../game/kit';
import type { FightPlan, FightResult } from './game/fight';
import type { SimAnswer, SimJob } from './game/sim.worker';

export type { FightPlan, FightResult };
export interface TableInfo { id: string; title: string; hint: string; /** jede Zahl in einer eigenen Zeile */ listed: boolean; rows: { id: string; name: string; note?: string; /** ursprüngliche Werte je Pfad */ values: Record<string, number> }[]; /** alle Pfade, häufige zuerst */ paths: string[] }
export interface Series { results: FightResult[]; faults: string[] }
export interface BalancePart {
  tables(): readonly TableInfo[]; bounds(path: string, original: number): Bounds; /** Werte des eigenen Helden sofort neu rechnen */ refreshHero(): void;
  classes(): { id: string; name: string }[]; foes(): { id: string; name: string }[]; regions(): { id: string; name: string; level: number; boss: boolean }[]; companions(): { id: string; name: string }[];
  /** Rechnet viele Kämpfe in Nebenfäden; `null` als Abschnitte = Spiel ohne Änderungen */ simulate(plans: { plan: FightPlan; sections: Record<string, object> | null }[], seeds: number[], progress: (done: number, all: number) => void, stop: AbortSignal): Promise<Series[]>;
}
export default (kit: Kit): BalancePart => {
  // Spielteile entstehen, bevor das Projekt angewandt wird: Hier stehen die Werte noch so, wie das Spiel sie ausliefert.
  const { registry: r } = kit, tables = balanceTables(r).map((t): TableInfo => {
    const rows = t.rows().map((x) => ({ id: x.id, name: x.name, note: x.note, values: Object.fromEntries(leaves(x.root)) })), count = new Map<string, number>(); for (const x of rows) for (const p in x.values) count.set(p, (count.get(p) ?? 0) + 1); return { id: t.id, title: t.title, hint: t.hint, listed: LISTED.has(t.id), rows, paths: [...count].sort((a, b) => b[1] - a[1]).map(([p]) => p) };
  });
  return {
    tables: () => tables, bounds: boundsOf, refreshHero() { const a = kit.app as unknown as { sentSetup: string; syncSetup(): void }; if (kit.world) { a.sentSetup = ''; a.syncSetup(); } },
    classes: () => r.Classes.all().map((c) => ({ id: c.id, name: c.name.replace(/^(Der|Die|Das) /, '') })), foes: () => r.Enemies.all().filter((e) => !e.boss && !e.midboss && e.family !== 'dummy').map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name, 'de')), regions: () => r.Regions.all().filter((x) => (x.id as string) !== 'hub').map((x) => ({ id: x.id, name: x.name, level: x.level, boss: !!x.boss })), companions: () => r.Companions.all().map((c) => ({ id: c.id, name: `${c.name}, ${c.role}` })),
    simulate(plans, seeds, progress, stop) {
      const jobs: SimJob[] = [], out = plans.map((): Series => ({ results: [], faults: [] })), all = plans.length * seeds.length; let id = 0; for (const seed of seeds) for (const p of plans) jobs.push({ id: id++, plan: p.plan, seed, sections: p.sections });
      return new Promise((ok, no) => {
        let done = 0, next = 0, over = false; const crew: Worker[] = [], end = (e?: Error) => { if (over) return; over = true; for (const w of crew) w.terminate(); if (e) no(e); else ok(out); }; stop.addEventListener('abort', () => end(new DOMException('Abgebrochen', 'AbortError')));
        const feed = (w: Worker) => { const j = jobs[next++]; if (j) w.postMessage(j); };
        for (let i = 0; i < Math.min(jobs.length, 4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); i++) { const w = new Worker(new URL('./game/sim.worker.ts', import.meta.url), { type: 'module' }); crew.push(w); w.onerror = (e) => end(new Error(`Der Kampfrechner startet nicht: ${e.message || 'unbekannter Fehler'}`)); w.onmessage = ({ data }: MessageEvent<SimAnswer>) => { const s = out[data.id % plans.length]!; if ('fault' in data) { if (!s.faults.includes(data.fault)) s.faults.push(data.fault); } else s.results.push(data.result); progress(++done, all); if (done === all) end(); else feed(w); }; feed(w); } if (!jobs.length) end();
      });
    },
  };
};
