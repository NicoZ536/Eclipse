/**
 * Requisiten im Voraus: Rund zweihundert Modelle je Gebiet zu bauen ist der größte Brocken beim Betreten. Ein Helfer baut sie, während der Spieler im Menü oder am Feuer steht;
 * beim Betreten kommen sie nur noch in den Zwischenspeicher. Er liefert in Paketen: Wer aufbricht, bevor alles steht, bekommt, was schon da ist. Den Rest baut die Umgebung wie bisher.
 * Weiterbauen lassen, während die Seite selbst lädt, lohnt nicht: In WebKit bremsen sich beide so sehr, dass es länger dauert (docs/befunde/opt3-p8.md). Anders, wenn sein Vorrat (./propStore) das Gebiet schon kennt: Dann ist er in einem Augenblick fertig (`rich`).
 */
import type { RegionId } from '../contracts/ids';
import type { PackedProp } from '../render/props/pack';
import { waitFor, type Steps } from '../render/figures/core/tables';
import { theWorld } from '../render/world';
import { areaOf, type PropsJob, type PropsNote, type PropsSoon } from './propsJob';

export type { PropsJob, PropsNote } from './propsJob';
interface Parcel { data: PropsNote | PackedProp[] }
export interface PropsWorker { postMessage(m: PropsJob | PropsSoon): void; terminate(): void; onmessage: ((e: Parcel) => void) | null; onerror: ((e: unknown) => void) | null }
const browserWorker = (): PropsWorker | null => (typeof Worker === 'undefined' ? null : (new Worker(new URL('./props.worker.ts', import.meta.url), { type: 'module' }) as unknown as PropsWorker));
const end = (w: PropsWorker | null) => { if (w) { w.onmessage = w.onerror = null; w.terminate(); } };

/** Fächer, die der Vorrat zuletzt kannte: nur ein Hinweis, ob es sich lohnt, ihn noch beim Betreten zu fragen */ const HINT = 'rd-vorrat';
const hinted = (): string[] => { try { return (localStorage.getItem(HINT) ?? '').split(' '); } catch { return []; } };
const hint = (area: string, on: boolean) => { const l = hinted(); if (l.includes(area) !== on) try { localStorage.setItem(HINT, (on ? [...l, area] : l.filter((a) => a !== area)).join(' ').trim()); } catch { /* gesperrt: dann ohne */ } };

/** Der Vorrat gehört dem gewöhnlichen Spiel. Editor und Testfassung schließen ihn: Ihr Speicher ist abgetrennt, der eines Helfers aber nicht, und beim Ablegen löschte er die Fächer des Spiels als fremden Stand. */
export const larder = { shut: false };

export class PropsAhead {
  /** angekommen, aber noch nicht übernommen */ private ready = new Map<RegionId, { parcels: Parcel[]; whole: boolean }>(); private worker: PropsWorker | null = null; private making: RegionId | null = null; private broken = false;
  /** siehe `storing` */ private filing: PropsWorker | null = null; /** Kennt der Vorrat das Gebiet, an dem er baut? null = noch keine Antwort */ private known: boolean | null = null;
  constructor(private spawn: () => PropsWorker | null = browserWorker) {}
  /** vollständig vorbereitet */ has(region: RegionId) { return !!this.ready.get(region)?.whole; }
  /** baut gerade */ get busy() { return !!this.making; }
  /** hat geliefert und legt noch in den Vorrat */ get storing() { return !!this.filing; }
  /** Lohnt es, hinter dem Ladebild auf ihn zu warten? */ rich(region: RegionId) { return this.making === region && this.known !== false; }
  /** Lag dieses Fach zuletzt im Vorrat? */ knows(area: string) { return hinted().includes(area); }
  /** kein Helfer verfügbar */ get off() { return this.broken || (this.spawn === browserWorker && typeof Worker === 'undefined'); }
  /** Nur diese Gebiete vorhalten, das erste zuerst: Anderes wird verworfen (je Gebiet einige Megabyte), eine nachrangige Arbeit abgebrochen. */
  focus(regions: readonly RegionId[]) {
    const first = regions.find((r) => !this.has(r)); if (this.making && this.making !== first) this.stop(); for (const r of this.ready.keys()) if (!regions.includes(r)) this.ready.delete(r);
  }
  /** Wird hier nicht gebraucht */ drop(region: RegionId) { this.ready.delete(region); }
  /** Gleich gibt es zu tun: Der Helfer lädt schon, während die Karte noch entsteht, und holt dieses Fach aus dem Vorrat. */
  wake(area = '') { if (this.worker || this.broken) return; try { const w = (this.worker = this.spawn()); if (w) { w.onerror = () => { this.broken = true; this.stop(); }; if (area && !larder.shut) w.postMessage({ soon: area }); } else this.broken = true; } catch { this.broken = true; } }
  /** Baut für diese Karte; danach endet der Helfer und gibt seinen Speicher frei. `done`: alles geliefert, und noch einmal, wenn auch der Vorrat liegt. */
  build(job: PropsJob, done: () => void = () => {}) {
    const region = job.spec.regionId; if (this.making || this.broken || this.has(region)) return; if (larder.shut) job = { ...job, keep: false }; this.wake(); const w = this.worker; if (!w) return;
    try {
      const got = { parcels: [] as Parcel[], whole: false }; const area = areaOf(job.spec, job.q); let note: PropsNote | null = null; this.making = region; this.known = job.keep ? null : false; this.ready.set(region, got);
      w.onmessage = (e) => {
        if (!note) { note = e.data as PropsNote; if (note === 'vorrat' || note === 'leer') { hint(area, (this.known = note === 'vorrat')); note = null; } else if (note === 'fertig' || note === 'voll') { hint(area, note === 'fertig'); end(w); if (this.filing === w) this.filing = null; done(); } return; }
        got.parcels.push(e); if (note !== 'teil') { got.whole = true; if (note === 'ablage') { this.worker = this.making = null; end(this.filing); this.filing = w; } else this.stop(); done(); } note = null;
      };
      w.postMessage(job);
    } catch { this.broken = true; this.stop(); }
  }
  /** Vor dem Aufbau dieser Karte: Angekommenes übernehmen, Paket für Paket, das übrige verwerfen. */
  *settling(region: RegionId): Generator<void, void, void> { this.stop(); const l = this.ready.get(region); this.ready.clear(); if (l && theWorld.now) for (let p = l.parcels.shift(); p; p = l.parcels.shift()) { theWorld.now.adoptProps(p.data as PackedProp[]); yield; } }
  /** Dasselbe, aber der Helfer darf erst fertig liefern: solange er aus dem Vorrat schöpft (`rich`), höchstens `ms` */
  *delivering(region: RegionId, ms: number): Steps { yield* waitFor(() => !this.rich(region), ms); yield* this.settling(region); }
  settle(region: RegionId) { for (const _ of this.settling(region)); }
  stop() { end(this.worker); end(this.filing); this.worker = this.filing = this.making = null; }
}
