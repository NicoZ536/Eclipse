/**
 * Requisiten im Voraus: Rund zweihundert Modelle je Gebiet zu bauen ist der größte Brocken beim Betreten. Ein Helfer baut sie, während der Spieler im Menü oder am Feuer steht;
 * beim Betreten kommen sie nur noch in den Zwischenspeicher. Ohne Helfer, nach einem Fehler oder auf anderer Stufe baut die Umgebung sie wie bisher.
 */
import type { LevelMap } from '../contracts/sim';
import type { QualitySettings } from '../render/quality';
import { adoptProps, type PackedProp } from '../render/props/pack';

export interface PropsJob { map: LevelMap; q: Pick<QualitySettings, 'tier' | 'shadows'> }
export interface PropsWorker { postMessage(m: PropsJob): void; terminate(): void; onmessage: ((e: { data: PackedProp[] }) => void) | null; onerror: ((e: unknown) => void) | null }
const browserWorker = (): PropsWorker | null => (typeof Worker === 'undefined' ? null : (new Worker(new URL('./props.worker.ts', import.meta.url), { type: 'module' }) as unknown as PropsWorker));

export class PropsAhead {
  /** fertig, aber noch nicht übernommen */ private ready = new Map<LevelMap['regionId'], PackedProp[]>(); private worker: PropsWorker | null = null; private broken = false;
  constructor(private spawn: () => PropsWorker | null = browserWorker) {}
  has(region: LevelMap['regionId']) { return this.ready.has(region); }
  get busy() { return !!this.worker; }
  /** kein Helfer verfügbar */ get off() { return this.broken; }
  /** Baut für diese Karte; danach endet der Helfer und gibt seinen Speicher frei. */
  build(job: PropsJob, done: () => void = () => {}) {
    if (this.worker || this.broken || this.ready.has(job.map.regionId)) return;
    try {
      const w = (this.worker = this.spawn()); if (!w) { this.broken = true; return; }
      w.onmessage = (e) => { this.stop(); this.ready.set(job.map.regionId, e.data); done(); }; w.onerror = () => { this.broken = true; this.stop(); }; w.postMessage(job);
    } catch { this.broken = true; this.stop(); }
  }
  /** Vor dem Aufbau dieser Karte: Vorgebautes übernehmen, das übrige verwerfen (es belegt je Gebiet einige Megabyte). */
  settle(region: LevelMap['regionId']) { this.stop(); const l = this.ready.get(region); this.ready.clear(); if (l) adoptProps(l); }
  stop() { const w = this.worker; this.worker = null; if (w) { w.onmessage = w.onerror = null; w.terminate(); } }
}
