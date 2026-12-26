/**
 * Karten im Voraus. Eine Karte samt Wegenetz zu erzeugen kostet einige Hundert Millisekunden, die beim Betreten im Stillstand stünden. Darum rechnet ein
 * Helfer sie schon, während der Spieler noch im Menü oder am Feuer steht. Der Generator ist deterministisch: Vorgebaut oder selbst gebaut ist dieselbe Karte.
 * Fehlt der Helfer, scheitert er oder ist er noch nicht so weit, entsteht die Karte wie bisher beim Betreten.
 */
import type { RegionId } from '../contracts/ids';
import type { MapSpec } from '../contracts/sim';
import type { Chart } from './chart';
import { gearShapes } from '../ui/icons/outline';
import { Late } from '../core/late';
import { canMake } from '../sim/world/maker';

/** Wovon die Karte abhängt: Gebiet, Startwert, Auftrag und vereiste Tür, in der Zuflucht Ausbau und abgeschlossene Kapitel. */
const keyOf = (s: MapSpec) => (s.scene ? `${s.scene}|${s.seed}` : s.regionId === 'hub' ? `hub|${s.seed}|${s.life ?? 0}${s.dawn ? '|tag' : ''}|${JSON.stringify(Object.entries(s.buildings).sort())}` : `${s.regionId}|${s.seed}${s.early ? '|frueh' : ''}${s.quest ? `|${s.quest.id}|${s.quest.site}${s.quest.long ? '|lang' : ''}` : ''}${s.door ? `|${s.door.id}${s.door.empty ? '|leer' : ''}` : ''}`);

/** Was der Helfer können muss; Tests setzen einen eigenen ein. */
export interface ChartWorker { postMessage(s: MapSpec): void; terminate(): void; onmessage: ((e: { data: Chart }) => void) | null; onerror: ((e: unknown) => void) | null }
const browserWorker = (): ChartWorker | null => (typeof Worker === 'undefined' ? null : (new Worker(new URL('./charts.worker.ts', import.meta.url), { type: 'module' }) as unknown as ChartWorker));

export class Charts {
  /** Fertiges liegt noch verpackt im Ereignis: Der Browser packt es erst beim Lesen aus, also beim Betreten und nicht mitten in einem Bild. */
  private ready = new Map<string, { spec: MapSpec; e: { data: Chart } }>(); private todo: MapSpec[] = []; private worker: ChartWorker | null = null; private busy: MapSpec | null = null; private broken = false;
  constructor(private spawn: () => ChartWorker | null = browserWorker) {}
  /** Diese Karten vorbereiten, in dieser Reihenfolge. Fertige Gebiete bleiben bis zum Betreten liegen, eine Zuflucht nur im jetzigen Ausbau. */
  plan(specs: MapSpec[]) {
    for (const s of specs) if (s.regionId === 'hub') for (const [k, r] of this.ready) if (r.spec.regionId === 'hub' && k !== keyOf(s)) this.ready.delete(k);
    // Ein anderer Auftrag im selben Gebiet braucht eine andere Karte: Die nicht mehr passende gibt ihren Speicher frei.
    const keys = new Set(specs.map(keyOf)); for (const [k, r] of this.ready) if ((r.spec.quest || r.spec.door) && !keys.has(k) && specs.some((s) => s.regionId === r.spec.regionId && !s.scene)) this.ready.delete(k);
    this.todo = specs.filter((s) => { const k = keyOf(s); return !this.ready.has(k) && (!this.busy || k !== keyOf(this.busy)); }); this.next();
  }
  /** Startwert eines vorbereiteten, begonnenen oder vorgemerkten Gebiets, sonst ein frischer */
  seed(region: RegionId): number { for (const s of [...[...this.ready.values()].map((r) => r.spec), this.busy, ...this.todo]) if (s?.regionId === region && !s.scene) return s.seed; return (Math.random() * 2 ** 31) | 0; }
  /** Diese Karte zuerst, alles Übrige danach */
  want(s: MapSpec) { const k = keyOf(s); if (!this.has(s) && !(this.busy && keyOf(this.busy) === k)) { this.todo = [s, ...this.todo.filter((t) => keyOf(t) !== k)]; this.next(); } }
  has(s: MapSpec) { return this.ready.has(keyOf(s)); }
  /** kein Helfer verfügbar */ get off() { return this.broken; }
  /** Karte zu dieser Welt oder `null`. Ein Gebiet wird nur einmal ausgegeben, die Zuflucht jedes Mal als eigene Fassung. */
  take(spec: MapSpec): Chart | null {
    const k = keyOf(spec), r = this.ready.get(k); if (!r) return null; if (spec.regionId === 'hub') return structuredClone(r.e.data); this.ready.delete(k); return r.e.data;
  }
  /** Im Gefecht gehört die Rechenleistung dem Spiel. */
  stop() { this.todo = []; this.end(); }
  private end() { const w = this.worker; this.worker = null; this.busy = null; if (w) { w.onmessage = w.onerror = null; w.terminate(); } }
  private next() {
    if (this.busy || this.broken) return; const spec = this.todo.shift(); if (!spec) return this.end(); // fertig: Der Helfer gibt seinen Speicher frei
    try {
      const w = (this.worker ??= this.spawn()); if (!w) { this.broken = true; return; }
      this.busy = spec; w.onmessage = (e) => { this.ready.set(keyOf(spec), { spec, e }); this.busy = null; this.next(); }; w.onerror = () => { this.broken = true; this.end(); }; w.postMessage(spec);
    } catch { this.broken = true; this.end(); }
  }
}
export const charts = new Charts();
/** Der Kartenbau selbst, falls der Helfer ausfällt oder zu lange braucht */
export const mapMaker = new Late('Kartenbau', () => import('../sim/world/generator'));
/** Gespräche der Bewohner: Jede Karte kann jemanden zum Reden haben, der Titel nicht */
export const folk = new Late('Gespräche', () => import('../data/npcs'));
/** Höhepunkte aller Aufträge, rund 40 kB, die erst in einem Auftrag gebraucht werden */
export const moments = new Late('Höhepunkte', () => import('../data/quests/moments'));
/** Was in den späteren Gebieten geschieht (data/events/late) und was es an Zielen und in Kettengliedern zu tun gibt (data/quests/late) */
export const laterEvents = new Late('Ereignisse', () => Promise.all([import('../data/events/late'), import('../data/quests/late')]));
/** Umrisse der Modelle: Daran erkennt ein Lauf, wo Truhe und Portal frei stehen */
export const outlines = new Late('Umrisse', () => import('../sim/world/gen/outlineData'));
/** Kann diese Karte jetzt ohne Warten entstehen, samt allem, was ihr Auftrag braucht? Holt sonst nach, was fehlt. */
export const chartReady = (spec: MapSpec): boolean => { const told = (!spec.quest && spec.regionId !== 'morningland' /* Ereignisse, Schlussszene und Schlussfilm gehören auch zur freien Expedition */) || !!moments.fetch(), lively = spec.regionId === 'hub' || !!spec.scene || !!laterEvents.fetch(), shaped = !!outlines.fetch(), peopled = !!folk.fetch(), /* Zeichen sind Zierde: Bleiben sie aus, vertritt sie der Bauplan */ drawn = !!gearShapes.fetch() || gearShapes.failed; return (charts.has(spec) || canMake() || !!mapMaker.fetch()) && told && lively && shaped && peopled && drawn; };
/** Dasselbe als Versprechen, für den Beitritt zu einer Gruppe; `null`, wenn nichts zu warten ist */
export function chartSoon(spec: MapSpec): Promise<void> | null {
  if (chartReady(spec)) return null; charts.want(spec);
  return (async () => { for (const end = performance.now() + MAKER_MS; !chartReady(spec) && performance.now() < end; ) await new Promise((ok) => setTimeout(ok, 60)); })();
}
/** So lange wartet das Ladebild auf den Kartenbau, ms */ export const MAKER_MS = 60_000;
