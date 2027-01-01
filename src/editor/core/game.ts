import type { Kit, KitEvents, Start } from '../game/kit';
import { Bus } from './bus';
import { patiently } from './patience';

export interface GameEvents { /** Das Spiel steht bereit (auch nach jedem Neuladen) */ ready: Kit; /** Der Rahmen wird neu geladen, das alte Kit ist ungültig */ gone: void; mode: 'play' | 'edit' }
/** Hält den Rahmen mit dem laufenden Spiel und reicht dessen Ereignisse über Neuladen hinweg weiter. */
export class GameLink {
  readonly bus = new Bus<GameEvents>(); kit: Kit | null = null; private wired = new Map<keyof KitEvents, Set<(e: never) => void>>(); private offs: (() => void)[] = []; private mode_: 'play' | 'edit' = 'edit'; private nr = 0;
  constructor(readonly frame: HTMLIFrameElement, private url: string) {}
  /** play: Maus und Tasten gehen ans Spiel · edit: an die Werkzeuge des Editors */
  get mode() { return this.mode_; } set mode(m) { /* auch wenn es schon läuft: Nach „Ausprobieren“ sollen die Tasten sofort dem Spiel gehören */ if (m === 'play') { this.frame.contentWindow?.focus(); /* Ein Klick hier draußen gibt in Safari den Ton im Spielrahmen nicht frei */ if (navigator.userActivation?.isActive) this.kit?.audio.unlock(); } if (m === this.mode_) return; this.mode_ = m; this.dress(); this.bus.emit('mode', m); if (m === 'play') this.frame.contentWindow?.focus(); }
  private dress() { this.frame.contentDocument?.documentElement.classList.toggle('editing', this.mode_ === 'edit'); }
  /** Lädt den Rahmen neu; `again` stellt danach dieselbe Szene wieder her. */
  async load(again = false): Promise<Kit> {
    const nr = ++this.nr, was = again ? this.kit?.where() : undefined; if (this.kit) { this.kit = null; this.bus.emit('gone', undefined); } for (const f of this.offs.splice(0)) f();
    await new Promise<void>((ok, no) => { this.frame.onload = () => ok(); this.frame.onerror = () => no(new Error('Das Spiel ließ sich nicht laden.')); if (this.frame.src) this.frame.contentWindow!.location.reload(); else this.frame.src = this.url; });
    const w = this.frame.contentWindow as (Window & typeof globalThis) | null, files = () => w?.performance.getEntriesByType('resource').length; if (!w?.eclipseKit) await patiently({ done: () => !!w?.eclipseKit, sign: files, still: 20_000, every: 30, why: 'Das Spiel im Editor meldet sich nicht.' });
    const kit = await w!.eclipseKit!; if (nr !== this.nr) return this.ready(); this.kit = kit; for (const [type, set] of this.wired) for (const fn of set) this.offs.push(kit.on(type, fn as never)); this.dress(); this.bus.emit('ready', kit); if (was && was.place !== 'title') await kit.start(was); return kit;
  }
  ready(): Promise<Kit> { return this.kit ? Promise.resolve(this.kit) : new Promise((ok) => { const off = this.bus.on('ready', (k) => { off(); ok(k); }); }); }
  /** Lauscht auf das Spiel, gleich ob es schon läuft oder neu geladen wird. */
  on<K extends keyof KitEvents>(type: K, fn: (e: KitEvents[K]) => void): () => void {
    let l = this.wired.get(type); if (!l) this.wired.set(type, (l = new Set())); l.add(fn as never); if (this.kit) this.offs.push(this.kit.on(type, fn));
    return () => { l.delete(fn as never); this.rewire(); };
  }
  /** Meldet alle Empfänger am laufenden Spiel neu an, nachdem einer ging. */
  private rewire() { for (const f of this.offs.splice(0)) f(); if (this.kit) for (const [t, set] of this.wired) for (const fn of set) this.offs.push(this.kit.on(t, fn as never)); }
  /** Das laufende Spiel oder ein verständlicher Fehler */ need(): Kit { if (!this.kit) throw new Error('Das Spiel lädt noch.'); return this.kit; }
  /** Die laufende Welt oder ein verständlicher Fehler */ needWorld() { const w = this.need().world; if (!w) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); return w; }
  /** Läuft, bevor der Editor die Szene wechselt; was herauskommt, läuft danach. So entsteht der Weg zurück zur Lage davor. */ readonly leaving = new Set<() => () => void>();
  async start(s: Start): Promise<void> { const kit = this.need(), after = [...this.leaving].map((f) => f()); await kit.start(s); for (const f of after) f(); }
  /** Dieselbe Szene von vorn */ restart(): Promise<void> { return this.start(this.need().where()); }
}
/** Name des laufenden Gebiets für die Anzeige */
export const placeName = (kit: Kit): string => { const id = kit.world?.state.spec.regionId, own = id && kit.part<{ title(): string }>('scene').title(); return !id ? '' : own ? own : id === 'hub' ? 'Zuflucht' : kit.catalog.regions.find((r) => r.id === id)?.name ?? id; };
