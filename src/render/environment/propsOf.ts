/** Baut alle Requisiten einer Karte, ohne sie aufzustellen. Läuft im Helfer (`props.worker.ts`), damit das Betreten sie fertig vorfindet. Was hier fehlt, baut die Umgebung wie bisher selbst. */
import * as THREE from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { QualitySettings } from '../quality';
import { THAWED } from '../../sim/world/gen/canvas';
import { createWorldUniforms } from '../core/world';
import { finishSteps } from '../figures/core/tables';
import { findDef, propGeometry, propShadow, propStages } from '../props';
import './beam';
import { borderSteps, createBorders } from './borders';
import { buildField } from './field';
import { createGates } from './gates';
import { createInteractables } from './interactables';
import { planOf } from './cover';
import { gridOf } from './grid';
import { themeOf } from './theme';
import type { EnvCtx, Placed } from './types';

/** Was die Auswahl der Modelle bestimmt; `detail` entscheidet über Bewuchs und Geröll am Rand */
export type PropsQuality = Pick<QualitySettings, 'tier' | 'shadows' | 'detail'>;
type Thing = Pick<Placed, 'kind' | 'variant'>;
/** Statt der Verdeckung (./occluders): Hier fragt keine Kamera, aber die Raumgitter beweglicher Dinge entstehen mit */
const aside = { add() {}, track: (m: THREE.Mesh) => { gridOf(m.geometry); }, untrack() {} };
/** Baustelle: `add` baut ein Ding samt seinen Fassungen, `late` Tore und Benutzbares */
function siteOf(map: LevelMap, q: PropsQuality, built: () => void) {
  const theme = themeOf(map), high = q.tier === 'high', done = new Set<THREE.BufferGeometry>();
  const add = (p: Thing) => { const d = findDef(p.kind); if (!d) return; const g = propGeometry(p.kind, p.variant, theme); if (done.has(g)) return; done.add(g); const l = propStages(g, q.tier); if (d.tall) gridOf(l); planOf(g); /* auch Weiches: Der Kartenrand misst daran, ob er Platz hat */ if (q.shadows) propShadow(g, high ? 1 : 2); built(); };
  const ctx = { root: new THREE.Group(), map, field: buildField(map), theme, q, u: createWorldUniforms(), occluders: aside, place: add, probe: add, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx;
  // Nur Zugabe: Diese Bauteile rechnen sonst beim Betreten
  const late = () => { try { createGates(ctx); createInteractables({ ...ctx, map: { ...map, interactables: map.interactables.map((i) => (i.kind === 'npc' ? { ...i, kind: 'building' } : i)) } }, true); } /* Bewohner sind Figuren, die baut die Bühne */ catch { /* dann eben dort */ } };
  const lens = () => { if (map.tower) { propGeometry('i_tower_lens', 0, theme); built(); } };
  return { theme, add, ctx, lens, late };
}
/** `built` nach jedem fertigen Modell samt seinen Fassungen */
export function buildPropsOf(map: LevelMap, q: PropsQuality, built: () => void = () => {}) {
  const { add, ctx, lens, late } = siteOf(map, q, built); for (const p of map.props) add(p); createBorders(ctx); lens(); late();
}

/** Modelldateien, soweit der Helfer sie lesen darf (./propsFiles) */ export type FileSide = typeof import('./propsFiles');
/** Ein Stück Arbeit und die Dateien, die es vorher braucht */ export interface Task { names: string[]; build(): void }
/**
 * Dieselbe Arbeit in einzelnen Stücken, jedes für sich und in beliebiger Reihenfolge zu bauen: So teilen sich zwei Helfer eine Karte. `rest` holt nach, was der Überschlag des Rands nicht erriet (eine Handvoll); ist dafür keine Zeit, baut es die Seite.
 * Dinge, die allein am Rand stehen, kommen doppelt: Beim ersten Besuch misst der Rand noch am Bauplan, weil ihre Datei erst danach geholt wird, gezeichnet wird das Modell aus der Datei. So bleibt jede Karte, wie sie immer war.
 */
export function propTasks(map: LevelMap, q: PropsQuality, files: FileSide | null, built: () => void = () => {}): { tasks: Task[]; rest(): void } {
  const { theme, add, ctx, lens, late } = siteOf(map, q, built), tasks: Task[] = [], known = new Set<string>(), rim: Thing[] = [], [things, useful] = files ? files.itemsOf(map, theme) : [[], []];
  const own = new Set(files?.filesFor([...things, ...useful], theme)), fresh = (p: Thing) => { const d = findDef(p.kind); if (!d) return false; const k = `${p.kind}/${p.variant >= THAWED ? p.variant : ((p.variant % d.n) + d.n) % d.n}`; if (known.has(k)) return false; known.add(k); return true; };
  const task = (p: Thing) => { const names = files?.filesFor([p], theme) ?? []; if (names.some((n) => !own.has(n))) tasks.push({ names: [], build: () => files!.planOnly(() => { planOf(propGeometry(p.kind, p.variant, theme)); }) }); tasks.push({ names, build: () => add(p) }); };
  for (const p of map.props) if (fresh(p)) task(p);
  finishSteps(borderSteps({ ...ctx, place: (p) => rim.push(p), probe: (p) => rim.push(p) }, true)); for (const p of rim) if (fresh(p)) task(p);
  tasks.push({ names: files?.filesFor(useful, theme) ?? [], build: () => { lens(); late(); } }); return { tasks, rest: () => { createBorders(ctx); } };
}
