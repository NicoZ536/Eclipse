/** Probe eines Projekts am echten Spiel: Regeln anwenden, Verweise prüfen, Karten vergleichen. Läuft über Vite, damit alle Register geladen sind. */
import '../../src/sim/content';
import '../../src/sim/world/generator';
import '../../src/data/npcs';
import '../../src/data/quests/moments';
import { EXPEDITION_REGIONS } from '../../src/contracts/ids';
import type { LevelMap, MapSpec } from '../../src/contracts/sim';
import { fill } from '../../src/pack/live';
import { checkProject } from '../../src/pack/scripting/links';
import type { Applier, Finding, Shape, SimHost } from '../../src/pack/section';
import * as registry from '../../src/sim/registry';
import { World } from '../../src/sim/World';
import { makeLevel, setTouch } from '../../src/sim/world/maker';
import type { Known, ReadProject } from './plan';

const SHAPES = import.meta.glob<{ shape?: Shape }>('../../src/pack/shape/*.ts', { eager: true }), SIM = import.meta.glob<{ default: Applier<never, SimHost> }>('../../src/pack/sim/*.ts', { eager: true }), VIEW = import.meta.glob('../../src/pack/view/*.ts');
const idOf = (path: string) => /([\w-]+)\.ts$/.exec(path)![1]!, appliers = new Map(Object.entries(SIM).map(([p, m]) => [idOf(p), m.default]));

export function known(): Map<string, Known> {
  const views = new Set(Object.keys(VIEW).map(idOf)), out = new Map<string, Known>();
  for (const m of Object.values(SHAPES)) if (m.shape) out.set(m.shape.id, { shape: m.shape, sides: [...(appliers.has(m.shape.id) ? ['sim' as const] : []), ...(views.has(m.shape.id) ? ['view' as const] : [])] });
  return out;
}
export const spec = (regionId: MapSpec['regionId'], seed: number): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } });
/** Karten für den Vergleich: die Zuflucht und jedes Gebiet mit einem Startwert */ const SPECS = [spec('hub', 7), ...EXPEDITION_REGIONS.map((r) => spec(r, 5))];
const print = (m: LevelMap) => JSON.stringify(m, (_k, v: unknown) => (v instanceof Uint8Array ? Buffer.from(v).toString('base64') : v));

/** Karten des unveränderten Spiels, einmal gerechnet */ let plain: string[] | null = null;

/** Abschnitte der Geschichte: Sie legen Gebiete, Aufträge und Bewohner erst an */ const STORY = ['regions', 'quests', 'dialogue', 'campaign'];
export interface Probe { findings: Finding[]; maps: string[] }
/** Wendet die Regeln an, vergleicht Karten mit dem unveränderten Spiel und nimmt alles wieder zurück. */
export function probe(p: ReadProject): Probe {
  const findings: Finding[] = [], maps: string[] = [], sim = p.sections.filter((s) => s.sides.includes('sim')); if (!sim.length) return { findings, maps };
  const host: SimHost = { registry }, blame = (e: unknown, id: string) => findings.push({ level: 'error', text: `Abschnitt „${p.sections.find((s) => s.id === id)?.title ?? id}“ lässt sich nicht anwenden: ${e instanceof Error ? e.message : e}` });
  // Erst alle prüfen: `verify` soll die ursprünglichen Register sehen, nicht die schon veränderten.
  // Blaupausen dürfen eigene Gebiete, Aufträge und Gespräche nennen: Für ihre Prüfung liegt die Geschichte schon darunter.
  const tale = sim.filter((s) => STORY.includes(s.id)), base = tale.length ? fill<SimHost>(host, tale.map((s) => [appliers.get(s.id)!, s.data] as const), () => { /* meldet unten die eigentliche Probe */ }) : null, bare = () => { for (const s of tale) base?.set(s.id, appliers.get(s.id)!.shape.empty()); }; bare();
  for (const s of sim) { const told = s.id === 'scripts' && base; if (told) for (const t of tale) base.set(t.id, t.data); try { findings.push(...(appliers.get(s.id)!.verify?.(s.data as never, host) ?? []).map((f) => ({ ...f, text: `${s.title}: ${f.text}` }))); } catch (e) { blame(e, s.id); } finally { if (told) bare(); } }
  findings.push(...checkProject(Object.fromEntries(p.sections.map((s) => [s.id, s.data]))));
  // Mit kaputten Verweisen sagen Karten nichts aus: gleich melden, statt lange zu rechnen.
  if (findings.some((f) => f.level === 'error')) return { findings, maps }; setTouch(null); const before = (plain ??= SPECS.map((s) => print(makeLevel(s))));
  const pack = fill<SimHost>(host, sim.map((s) => [appliers.get(s.id)!, s.data] as const), blame); setTouch((map, sp) => pack.map(map, sp));
  try {
    const own = Object.keys((p.sections.find((s) => s.id === 'regions')?.data as { own?: object } | undefined)?.own ?? {}).map((r) => spec(r as MapSpec['regionId'], 5));
    [...SPECS, ...own].forEach((s, i) => { let one: string, map: LevelMap; try { map = makeLevel(s); one = print(map); } catch (e) { findings.push({ level: 'error', text: `Die Karte „${s.regionId}“ entsteht nicht mehr: ${e instanceof Error ? e.message : e}` }); return; } /* unverändert heißt schon zweimal gleich gerechnet */ if (one !== before[i] && one !== print(makeLevel(s))) findings.push({ level: 'error', text: `Die Karte „${s.regionId}“ kommt jedes Mal anders heraus. Gruppen liefen auseinander.` }); if (one !== before[i]) maps.push(s.regionId);
      try { const w = new World(s, map); pack.enter(w); pack.enter(null); for (let n = 0; n < 30; n++) w.step(); } catch (e) { findings.push({ level: 'error', text: `Im Gebiet „${s.regionId}“ hält die Welt an: ${e instanceof Error ? e.message : e}` }); } });
  } finally { setTouch(null); for (const s of sim) pack.set(s.id, appliers.get(s.id)!.shape.empty()); }
  return { findings, maps };
}
