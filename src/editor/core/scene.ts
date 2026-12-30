import { Bus } from './bus';
import type { Field } from './fields';

export interface Vec3 { x: number; y: number; z: number }
/** Drehung in Grad */ export interface Transform { position: Vec3; rotation: Vec3; scale: Vec3 }
/** Zweige der Hierarchie, in dieser Reihenfolge unter „World“ */
export const BRANCHES = { environment: 'Umgebung', terrain: 'Gelände', buildings: 'Gebäude', decorations: 'Requisiten', entities: 'Wesen', player: 'Spieler', npcs: 'Bewohner', enemies: 'Gegner', lights: 'Lichter', cameras: 'Kameras', effects: 'Effekte', triggers: 'Auslöser', audio: 'Klangquellen', helpers: 'Hilfsobjekte' } as const;
export type Branch = keyof typeof BRANCHES;
/** Ein Objekt der Szene. `ref` ist `<quelle>:<kennung>` und bleibt gleich, solange es das Objekt gibt. */
export interface SceneNode { ref: string; name: string; branch: Branch; /** übergeordnetes Objekt, sonst null */ parent: string | null; icon?: string; /** Kurzangabe neben dem Namen */ note?: string; /** Unterordner im Zweig, damit viele gleiche Dinge die Liste nicht fluten */ folder?: string; hidden?: boolean; locked?: boolean; disabled?: boolean; tags?: readonly string[] }
/**
 * Was eine Quelle mit einem Objekt kann; Fehlendes zeigt die Oberfläche gar nicht erst an.
 * Jede Änderung hier schreibt die Quelle selbst in den Verlauf (nur sie weiß, wie es zurückgeht) und meldet sie mit `SceneIndex.changed`.
 */
export interface NodeSource {
  /** Vorsatz in `ref` */ readonly id: string;
  list(): SceneNode[];
  get(ref: string): SceneNode | null;
  fields(ref: string): Field[];
  transform?(ref: string): Transform | null;
  /** `phase`: Während des Ziehens nur Vorschau, `end` schreibt einen Schritt in den Verlauf */ setTransform?(ref: string, t: Transform, phase: 'live' | 'end'): void;
  /** welche Achsen und Arten es wirklich gibt (Figuren: keine Höhe, nur Drehung um Y) */ freedom?(ref: string): { move: readonly ('x' | 'y' | 'z')[]; rotate: readonly ('x' | 'y' | 'z')[]; scale: 'none' | 'uniform' | 'free' };
  /** Mitte und Größe im Raum, für „Ins Bild rücken“ */ bounds?(ref: string): { center: Vec3; radius: number; /** genaue Maße und Drehung (Grad) für den Auswahlrahmen */ size?: Vec3; yaw?: number } | null;
  rename?(ref: string, name: string): void; remove?(refs: readonly string[]): void; duplicate?(refs: readonly string[]): string[];
  setHidden?(ref: string, on: boolean): void; setLocked?(ref: string, on: boolean): void; setDisabled?(ref: string, on: boolean): void; setParent?(ref: string, parent: string | null): void;
  /** JSON-Fassung für Kopieren und Einfügen, auch in eine andere Szene */ copy?(ref: string): unknown; paste?(data: unknown, at: Vec3 | null): string | null;
  /** Fasst alles, was `work` an dieser Quelle ändert, zu einer einzigen Änderung zusammen (viele Objekte auf einmal) */ together?(label: string, work: () => void): void;
  /** zusätzliche Einträge im Kontextmenü */ actions?(ref: string): { label: string; danger?: boolean; run(): void }[];
}
/** Eintrag im Kontextmenü eines Objekts */ export interface Offer { label: string; icon?: string; danger?: boolean; run(): void }
export const sourceOf = (ref: string) => ref.slice(0, ref.indexOf(':'));
export const keyOf = (ref: string) => ref.slice(ref.indexOf(':') + 1);

/** Alles, was in der Szene steht, aus allen Modulen zusammen. */
export class SceneIndex {
  readonly bus = new Bus<{ /** Aufbau hat sich geändert (Objekte kamen, gingen, zogen um) */ tree: void; /** Werte eines Objekts haben sich geändert */ node: { ref: string } }>(); private sources = new Map<string, NodeSource>(); private extras = new Map<string, Set<(ref: string) => Field[]>>();
  add(s: NodeSource): () => void { if (this.sources.has(s.id)) throw new Error(`Die Quelle „${s.id}“ gibt es schon.`); this.sources.set(s.id, s); this.bus.emit('tree', undefined); return () => { this.sources.delete(s.id); this.bus.emit('tree', undefined); }; }
  source(ref: string): NodeSource | null { return this.sources.get(sourceOf(ref)) ?? null; }
  get(ref: string): SceneNode | null { return this.source(ref)?.get(ref) ?? null; }
  list(): SceneNode[] { return [...this.sources.values()].flatMap((s) => { try { return s.list(); } catch (e) { console.error(`Szenenquelle ${s.id}`, e); return []; } }); }
  /** Ein Modul ergänzt Felder an Objekten einer fremden Quelle, z. B. das KI-Modul an `actor`. */
  extend(source: string, fields: (ref: string) => Field[]): () => void { let l = this.extras.get(source); if (!l) this.extras.set(source, (l = new Set())); l.add(fields); return () => { l.delete(fields); }; }
  fields(ref: string): Field[] { return [...(this.source(ref)?.fields(ref) ?? []), ...[...(this.extras.get(sourceOf(ref)) ?? [])].flatMap((f) => f(ref))]; }
  private offers = new Map<string, Set<(ref: string) => Offer[]>>();
  /** Ein Modul ergänzt Einträge im Kontextmenü von Objekten einer fremden Quelle. */
  offer(source: string, items: (ref: string) => Offer[]): () => void { let l = this.offers.get(source); if (!l) this.offers.set(source, (l = new Set())); l.add(items); return () => { l.delete(items); }; }
  actions(ref: string): Offer[] { return [...(this.source(ref)?.actions?.(ref) ?? []), ...[...(this.offers.get(sourceOf(ref)) ?? [])].flatMap((f) => f(ref))]; }
  transform(ref: string): Transform | null { return this.source(ref)?.transform?.(ref) ?? null; }
  changed(ref?: string) { if (ref) this.bus.emit('node', { ref }); else this.bus.emit('tree', undefined); }
}

/** Gemeinsame Auswahl aller Fenster. Das zuletzt gewählte Objekt führt (`main`). */
export class Selection {
  readonly bus = new Bus<{ change: readonly string[] }>(); private refs: string[] = [];
  get all(): readonly string[] { return this.refs; } get main(): string | null { return this.refs[this.refs.length - 1] ?? null; } has(ref: string) { return this.refs.includes(ref); }
  set(refs: readonly string[] | string | null): void { const l = refs === null ? [] : typeof refs === 'string' ? [refs] : [...new Set(refs)]; if (l.length === this.refs.length && l.every((r, i) => r === this.refs[i])) return; this.refs = l; this.bus.emit('change', l); }
  toggle(ref: string): void { this.set(this.has(ref) ? this.refs.filter((r) => r !== ref) : [...this.refs, ref]); }
}
