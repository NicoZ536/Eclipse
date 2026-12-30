import type { LevelMap, MapSpec } from '../contracts/sim';
import type { World } from '../sim/World';
import type { Applied, Applier, SimHost } from './section';

/** Wendet Abschnitte an und hält ihren Stand. Ein fehlerhafter Abschnitt nimmt die anderen nicht mit. */
export class Pack<H extends SimHost> {
  private on = new Map<string, Applied<object>>(); private data = new Map<string, object>(); private world: World | null = null;
  constructor(host: H, appliers: Iterable<Applier<object, H>>, private fault: (e: unknown, id: string) => void) { for (const a of appliers) this.safe(a.shape.id, () => { if (this.on.has(a.shape.id)) throw new Error('Diesen Abschnitt gibt es schon.'); this.on.set(a.shape.id, a.mount(host)); }); }
  get ids(): string[] { return [...this.on.keys()]; }
  private safe(id: string, work: () => void) { try { work(); } catch (e) { this.fault(e, id); } }
  /** Setzt einen Abschnitt; einer ohne Anwendung bleibt ohne Wirkung. */
  set(id: string, data: object): void { this.data.set(id, data); const a = this.on.get(id); if (a) this.safe(id, () => a.set(data, this.world)); }
  map(map: LevelMap, spec: MapSpec): void { for (const [id, a] of this.on) if (a.map && this.data.has(id)) this.safe(id, () => a.map!(map, spec)); }
  /** Neue Welt (oder null, wenn sie fort ist) */
  enter(w: World | null): void { this.world = w; if (w) for (const [id, a] of this.on) if (a.world && this.data.has(id)) this.safe(id, () => a.world!(w)); }
}
