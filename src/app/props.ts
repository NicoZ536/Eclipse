/**
 * Requisiten im Voraus: Rund zweihundert Modelle je Gebiet zu bauen ist der größte Brocken beim Betreten. Ein Helfer baut sie, während der Spieler im Menü oder am Feuer steht;
 * beim Betreten kommen sie nur noch in den Zwischenspeicher. Er liefert in Paketen: Wer aufbricht, bevor alles steht, bekommt, was schon da ist. Den Rest baut die Umgebung wie bisher.
 */
import type { RegionId } from '../contracts/ids';
import type { MapSpec } from '../contracts/sim';
import type { PropsQuality } from '../render/environment/propsOf';
import type { PackedProp } from '../render/props/pack';
import { theWorld } from '../render/world';

/** Die Karte erzeugt der Helfer selbst: So muss er auf keine andere Vorarbeit warten, und im Bild wird nichts ausgepackt. */
export interface PropsJob { spec: MapSpec; q: PropsQuality }
/** Kündigt ein Paket an: Es folgen weitere oder es ist das letzte. So bleibt das Paket selbst ungelesen, der Browser packt es erst beim Betreten aus. */
export type PropsNote = 'teil' | 'schluss';
interface Parcel { data: PropsNote | PackedProp[] }
export interface PropsWorker { postMessage(m: PropsJob): void; terminate(): void; onmessage: ((e: Parcel) => void) | null; onerror: ((e: unknown) => void) | null }
const browserWorker = (): PropsWorker | null => (typeof Worker === 'undefined' ? null : (new Worker(new URL('./props.worker.ts', import.meta.url), { type: 'module' }) as unknown as PropsWorker));

export class PropsAhead {
  /** angekommen, aber noch nicht übernommen */ private ready = new Map<RegionId, { parcels: Parcel[]; whole: boolean }>(); private worker: PropsWorker | null = null; private making: RegionId | null = null; private broken = false;
  constructor(private spawn: () => PropsWorker | null = browserWorker) {}
  /** vollständig vorbereitet */ has(region: RegionId) { return !!this.ready.get(region)?.whole; }
  get busy() { return !!this.worker; }
  /** kein Helfer verfügbar */ get off() { return this.broken || (this.spawn === browserWorker && typeof Worker === 'undefined'); }
  /** Nur diese Gebiete vorhalten, das erste zuerst: Anderes wird verworfen (je Gebiet einige Megabyte), eine nachrangige Arbeit abgebrochen. */
  focus(regions: readonly RegionId[]) {
    const first = regions.find((r) => !this.has(r)); if (this.making && this.making !== first) this.stop(); for (const r of this.ready.keys()) if (!regions.includes(r)) this.ready.delete(r);
  }
  /** Baut für diese Karte; danach endet der Helfer und gibt seinen Speicher frei. */
  build(job: PropsJob, done: () => void = () => {}) {
    const region = job.spec.regionId; if (this.worker || this.broken || this.has(region)) return;
    try {
      const w = (this.worker = this.spawn()); if (!w) { this.broken = true; return; } const got = { parcels: [] as Parcel[], whole: false }; let note: PropsNote | null = null; this.making = region; this.ready.set(region, got);
      w.onmessage = (e) => { if (!note) { note = e.data as PropsNote; return; } got.parcels.push(e); if (note === 'schluss') { got.whole = true; this.stop(); done(); } note = null; };
      w.onerror = () => { this.broken = true; this.stop(); }; w.postMessage(job);
    } catch { this.broken = true; this.stop(); }
  }
  /** Vor dem Aufbau dieser Karte: Angekommenes übernehmen, das übrige verwerfen. */
  settle(region: RegionId) { this.stop(); const l = this.ready.get(region); this.ready.clear(); for (const p of (theWorld.now && l?.parcels) || []) theWorld.now!.adoptProps(p.data as PackedProp[]); }
  stop() { const w = this.worker; this.worker = this.making = null; if (w) { w.onmessage = w.onerror = null; w.terminate(); } }
}
