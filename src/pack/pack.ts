import type { LevelMap, MapSpec } from '../contracts/sim';
import type { World } from '../sim/World';
import type { Applied, Applier, SimHost } from './section';

/** Ein Abschnitt, der Regeln und Bild zugleich betrifft, hat zwei Anwendungen: Die zweite steht unter diesem Zusatz. */ const VIEW = '/bild';
/** Wendet Abschnitte an und hält ihren Stand. Ein fehlerhafter Abschnitt nimmt die anderen nicht mit. */
export class Pack<H extends SimHost> {
  private on = new Map<string, Applied<object>>(); private data = new Map<string, object>(); private world: World | null = null;
  constructor(host: H, appliers: Iterable<Applier<object, H>>, private fault: (e: unknown, id: string) => void) { for (const a of appliers) this.safe(a.shape.id, () => { const key = a.shape.id + (a.view ? VIEW : ''); if (this.on.has(key)) throw new Error('Diesen Abschnitt gibt es schon.'); this.on.set(key, a.mount(host)); }); }
  get ids(): string[] { return [...new Set([...this.on.keys()].map(plain))]; }
  private safe(id: string, work: () => void) { try { work(); } catch (e) { this.fault(e, id); } }
  /** Setzt einen Abschnitt; einer ohne Anwendung bleibt ohne Wirkung. */
  set(id: string, data: object): void { this.data.set(id, data); for (const key of [id, id + VIEW]) { const a = this.on.get(key); if (a) this.safe(id, () => a.set(data, this.world)); } }
  map(map: LevelMap, spec: MapSpec): void { for (const [key, a] of this.on) if (a.map && this.data.has(plain(key))) this.safe(plain(key), () => a.map!(map, spec)); }
  /** Neue Welt (oder null, wenn sie fort ist) */
  enter(w: World | null): void { this.world = w; if (w) for (const [key, a] of this.on) if (a.world && this.data.has(plain(key))) this.safe(plain(key), () => a.world!(w)); }
}
const plain = (key: string) => (key.endsWith(VIEW) ? key.slice(0, -VIEW.length) : key);
