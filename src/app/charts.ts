/**
 * Karten im Voraus. Eine Karte samt Wegenetz zu erzeugen kostet einige Hundert Millisekunden, die beim Betreten im Stillstand stünden. Darum rechnet ein
 * Helfer sie schon, während der Spieler noch im Menü oder am Feuer steht. Der Generator ist deterministisch: Vorgebaut oder selbst gebaut ist dieselbe Karte.
 * Fehlt der Helfer, scheitert er oder ist er noch nicht so weit, entsteht die Karte wie bisher beim Betreten.
 */
import type { RegionId } from '../contracts/ids';
import type { MapSpec } from '../contracts/sim';
import { LOST, type Chart } from './chart';
import { Late } from '../core/late';
import { canMake } from '../sim/world/maker';
import type { ContentFile } from '../contracts/release';

/** Wovon die Karte abhängt: Gebiet, Startwert, Auftrag und vereiste Tür, in der Zuflucht Ausbau und abgeschlossene Kapitel. */
const keyOf = (s: MapSpec) => (s.scene ? `${s.scene}|${s.seed}` : s.regionId === 'hub' ? `hub|${s.seed}|${s.life ?? 0}${s.dawn ? '|tag' : ''}|${JSON.stringify(Object.entries(s.buildings).sort())}` : `${s.regionId}|${s.seed}${s.early ? '|frueh' : ''}${s.quest ? `|${s.quest.id}|${s.quest.site}${s.quest.long ? '|lang' : ''}` : ''}${s.door ? `|${s.door.id}${s.door.empty ? '|leer' : ''}` : ''}`);

/** Nur Programmteile dieser Karten holen, nichts bauen */ export interface ChartsAhead { ahead: MapSpec[] }
/** Eine fertige Karte; `pack` ist dieselbe Karte als Speicherstück für den Requisitenhelfer (./mapPack) */ interface Made { data: Chart; pack?: ArrayBuffer }
/** Was der Helfer können muss; Tests setzen einen eigenen ein. */
export interface ChartWorker { postMessage(s: MapSpec | ChartsAhead): void; terminate(): void; onmessage: ((e: Made) => void) | null; /** Die vorab gewünschten Teile sind da */ onahead?: (() => void) | null; onerror: ((e: unknown) => void) | null }
/** Regeln der veröffentlichten Fassung: Jeder neue Helfer bekommt sie vor seiner ersten Karte, damit sie dort genauso entsteht wie auf dem Spielserver. */
let charted: ContentFile['sections'] | null = null; export const chartWith = (sections: ContentFile['sections'] | null): void => { charted = sections; };
/** Fügt zusammen, was der Helfer nacheinander schickt. Gelesen wird nur das Speicherstück: Die Karte selbst bleibt verpackt, bis jemand `data` anfasst. */
export function browserWorker(make = () => (charted ? new Worker(new URL('./charts.content.worker.ts', import.meta.url), { type: 'module' }) : new Worker(new URL('./charts.worker.ts', import.meta.url), { type: 'module' }))): ChartWorker | null {
  if (typeof Worker === 'undefined') return null; const w = make(); let pack: ArrayBuffer | null = null;
  const own: ChartWorker = { postMessage: (m) => w.postMessage(m), terminate: () => { w.onmessage = w.onerror = null; w.terminate(); }, onmessage: null, onahead: null, onerror: null };
  w.onmessage = (e: MessageEvent) => { if (pack) { const made: Made = { get data() { return e.data as Chart; }, pack }; pack = null; own.onmessage?.(made); } else if (e.data === 'voraus') own.onahead?.(); else pack = e.data as ArrayBuffer; };
  w.onerror = (e) => own.onerror?.(e); if (charted) w.postMessage({ inhalt: charted }); return own;
}
/** Dem Helfer fehlte nur die Leitung: Er ist nicht kaputt und versucht es nach dieser Pause frisch, ms */ const AGAIN = 4000;
const lineLost = (e: unknown) => String((e as { message?: unknown } | null)?.message ?? '').includes(LOST);

export class Charts {
  /** Fertiges liegt noch verpackt im Ereignis: Der Browser packt es erst beim Lesen aus, also beim Betreten und nicht mitten in einem Bild. */
  private ready = new Map<string, { spec: MapSpec; e: Made }>(); private todo: MapSpec[] = []; private worker: ChartWorker | null = null; private busy: MapSpec | null = null; private broken = false;
  /** Gebiete, deren Teile nach getaner Arbeit noch vorauskommen sollen */ private ahead: MapSpec[] = []; private known = new Set<RegionId>(); private fetching = false; private again: ReturnType<typeof setTimeout> | undefined;
  /** Eine weitere Karte liegt bereit */ landed: () => void = () => {};
  constructor(/** Der Editor setzt einen Helfer ohne eingespielten Inhalt ein */ public spawn: () => ChartWorker | null = () => browserWorker()) {}
  /** Diese Karten vorbereiten, in dieser Reihenfolge. Fertige Gebiete bleiben bis zum Betreten liegen, eine Zuflucht nur im jetzigen Ausbau. `ahead`: Von diesen wird danach nur der Programmteil geholt. */
  plan(specs: MapSpec[], ahead: MapSpec[] = []) {
    this.ahead = ahead.filter((s) => !this.known.has(s.regionId));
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
  /** Dieselbe Karte für den Requisitenhelfer, solange sie bereitliegt */
  packOf(s: MapSpec): ArrayBuffer | null { return this.ready.get(keyOf(s))?.e.pack ?? null; }
  /** kein Helfer verfügbar */ get off() { return this.broken; }
  /** Karte zu dieser Welt oder `null`. Ein Gebiet wird nur einmal ausgegeben, die Zuflucht jedes Mal als eigene Fassung. */
  take(spec: MapSpec): Chart | null {
    const k = keyOf(spec), r = this.ready.get(k); if (!r) return null; if (spec.regionId === 'hub') return structuredClone(r.e.data); this.ready.delete(k); return r.e.data;
  }
  /** Der Inhalt hat sich geändert: Fertige Karten gelten nicht mehr (Editor) */
  renew() { this.stop(); this.ready.clear(); this.known.clear(); }
  /** Im Gefecht gehört die Rechenleistung dem Spiel. */
  stop() { this.todo = []; this.ahead = []; this.end(); }
  private end() { const w = this.worker; clearTimeout(this.again); this.worker = null; this.busy = null; this.fetching = false; if (w) { w.onmessage = w.onahead = w.onerror = null; w.terminate(); } }
  /** Nichts mehr zu bauen: noch Teile vorausholen, dann gibt der Helfer seinen Speicher frei */
  private rest() {
    const l = this.ahead; this.ahead = []; if (l.length) try { const w = (this.worker ??= this.spawn()); if (!w) { this.broken = true; return; } for (const s of l) this.known.add(s.regionId); this.fetching = true; this.listen(w); w.onahead = () => { this.fetching = false; if (!this.busy) this.next(); }; w.postMessage({ ahead: l }); } catch { this.broken = true; this.end(); }
    else if (!this.fetching) this.end();
  }
  private listen(w: ChartWorker) {
    w.onerror = (e) => { const spec = this.busy; this.end(); if (!lineLost(e)) { this.broken = true; return; } if (spec) this.todo.unshift(spec); this.again = setTimeout(() => this.next(), AGAIN); };
  }
  private next() {
    if (this.busy || this.broken) return; const spec = this.todo.shift(); if (!spec) return this.rest(); clearTimeout(this.again);
    try {
      const w = (this.worker ??= this.spawn()); if (!w) { this.broken = true; return; }
      this.busy = spec; w.onmessage = (e) => { this.ready.set(keyOf(spec), { spec, e }); this.known.add(spec.regionId); this.busy = null; this.next(); this.landed(); }; this.listen(w); w.postMessage(spec);
    } catch { this.broken = true; this.end(); }
  }
}
export const charts = new Charts();
/** Der Kartenbau selbst, falls der Helfer ausfällt oder zu lange braucht. Auch er holt je Karte nur ihre Teile */
export const mapMaker = new Late('Kartenbau', () => import('./maps'));
/** Gespräche der Bewohner: Jede Karte kann jemanden zum Reden haben, der Titel nicht */
export const folk = new Late('Gespräche', () => import('../data/npcs'));
/** Höhepunkte aller Aufträge, rund 40 kB, die erst in einem Auftrag gebraucht werden */
export const moments = new Late('Höhepunkte', () => import('../data/quests/moments'));
/** Was in den späteren Gebieten geschieht (data/events/late) und was es an Zielen und in Kettengliedern zu tun gibt (data/quests/late) */
export const laterEvents = new Late('Ereignisse', () => Promise.all([import('../data/events/late'), import('../data/quests/late')]));
/** Umrisse der Modelle: Daran erkennt ein Lauf, wo Truhe und Portal frei stehen */
export const outlines = new Late('Umrisse', () => import('../sim/world/gen/outlineData'));
/** Kann diese Karte jetzt ohne Warten entstehen, samt allem, was ihr Auftrag braucht? Holt sonst nach, was fehlt; den Kartenbau selbst nur, wenn auf den Helfer nicht mehr zu zählen ist (`self`). */
export const chartReady = (spec: MapSpec, self = true): boolean => { const told = (!spec.quest && spec.regionId !== 'morningland' /* Ereignisse, Schlussszene und Schlussfilm gehören auch zur freien Expedition */) || !!moments.fetch(), lively = spec.regionId === 'hub' || !!spec.scene || !!laterEvents.fetch(), shaped = !!outlines.fetch(), peopled = !!folk.fetch(); return (charts.has(spec) || canMake(spec) || (self && !!mapMaker.fetch()?.fetchParts(spec))) && told && lively && shaped && peopled; };
/** Dasselbe als Versprechen, für den Beitritt zu einer Gruppe; `null`, wenn nichts zu warten ist */
export function chartSoon(spec: MapSpec): Promise<void> | null {
  const from = performance.now(), ready = () => chartReady(spec, charts.off || performance.now() - from > HELPER_MS); if (ready()) return null; charts.want(spec);
  return (async () => { for (const end = from + MAKER_MS; !ready() && performance.now() < end; ) await new Promise((ok) => setTimeout(ok, 60)); })();
}
/** So lange bleibt die Karte Sache des Helfers, ehe die Seite den Kartenbau selbst holt, ms */ const HELPER_MS = 3000;
/** So lange wartet das Ladebild auf den Kartenbau, ms */ export const MAKER_MS = 60_000;
