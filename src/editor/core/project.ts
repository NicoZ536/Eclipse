import { Bus } from './bus';
import { type Change, diff, invert, patch } from './diff';
import { type DocHead, type Docs, newDocId } from './docs';
import type { History } from './history';
import { saidChange } from './naming';

/** Projekt: alle Änderungen am Spiel, nach Modulen getrennt. Es ist reines JSON und beschreibt nur Abweichungen; das Spiel selbst bleibt unverändert. */
export interface ProjectBody { format: 1; note: string; createdAt: number; sections: Record<string, unknown>; /** Beim Öffnen aussortierte Abschnitte im Urzustand. Sie bleiben im Projekt, damit nichts verloren geht. */ damaged?: Damaged[] }
export interface Damaged { id: string; title: string; why: string; at: number; data: unknown }
/** Abschnitt eines Moduls. `empty` liefert den Anfangszustand, `check` weist Unbrauchbares ab (Import). */
export interface SectionDef<T> { id: string; title: string; empty(): T; check?(raw: unknown): T; /** Wie viele Änderungen stecken darin? Für die Übersicht */ count?(data: T): number }
export class Section<T extends object> {
  constructor(readonly def: SectionDef<T>, private home: Project) {}
  /** Nur lesen; ändern ausschließlich über `edit`. */ get data(): Readonly<T> { return this.home.raw<T>(this.def.id); }
  /** Ändert den Abschnitt als einen Schritt im Verlauf. `fn` arbeitet auf einer Kopie. `merge` fasst schnelle Folgen zusammen (Regler). */
  edit(label: string, fn: (draft: T) => void, merge?: string): void { this.home.edit(this.def.id, label, fn as (d: object) => void, merge); }
  /** Meldet jede Änderung, auch durch Rückgängig oder das Öffnen eines Projekts. */
  watch(fn: (data: Readonly<T>, changes: Change[] | null) => void): () => void { return this.home.bus.on('section', (e) => { if (e.id === this.def.id) fn(this.data, e.changes); }); }
}

export class Project {
  readonly bus = new Bus<{ /** `changes` null = ganz neuer Inhalt */ section: { id: string; changes: Change[] | null }; state: void; /** Beim Öffnen gerettet: Diese Abschnitte waren unbrauchbar */ damaged: Damaged[] }>();
  id = newDocId('project'); name = 'Unbenanntes Projekt'; private body: ProjectBody = blank(); private defs = new Map<string, Section<object>>(); /** seit dem letzten Speichern geändert */ dirty = false; savedAt = 0;
  /** Womit ein neues Projekt beginnt: der eingespielte Inhalt des Spiels (Modul settings) */ baseline: () => Record<string, unknown> = () => ({}); /** Läuft, bevor der ganze Inhalt ersetzt wird; hier entstehen Sicherungen */ readonly replacing = new Set<() => void>();
  /** Inhalt, den die Spieler gerade haben (Modul release); null = keiner oder kein Server */ published: Promise<{ name: string; sum: string; sections: Readonly<Record<string, object>> } | null> = Promise.resolve(null);
  constructor(private docs: Docs, private history: History) {}

  section<T extends object>(def: SectionDef<T>): Section<T> { if (this.defs.has(def.id)) throw new Error(`Der Projektabschnitt „${def.id}“ ist schon vergeben.`); const s = new Section(def, this); this.defs.set(def.id, s as unknown as Section<object>); return s; }
  get sections(): { id: string; title: string; count: number }[] { return [...this.defs.values()].map((s) => ({ id: s.def.id, title: s.def.title, count: s.def.count?.(s.data) ?? 0 })); }
  /** Kennungen aller angemeldeten Abschnitte */ get ids(): string[] { return [...this.defs.keys()]; }
  /** Leerer Anfangszustand eines Abschnitts; null = kein Modul kennt ihn */ emptyOf(id: string): object | null { return this.defs.get(id)?.def.empty() ?? null; } titleOf(id: string): string { return this.defs.get(id)?.def.title ?? id; }
  raw<T>(id: string): T { const d = this.defs.get(id); return (this.body.sections[id] ??= d!.def.empty()) as T; }
  edit(id: string, label: string, fn: (d: object) => void, merge?: string): void {
    const before = structuredClone(this.raw<object>(id)), draft = structuredClone(before); fn(draft); const changes = diff(before, draft); if (!changes.length) return; const back = merge ? diff(draft, before) : invert(changes);
    const to = draft, put = (v: object, l: Change[]) => { this.body.sections[id] = structuredClone(v); this.touch(); this.bus.emit('section', { id, changes: l }); };
    // Verschmelzbare Schritte müssen den Endzustand ganz setzen, die übrigen merken sich nur den Unterschied.
    const go = (l: Change[]) => put(patch(structuredClone(this.raw<object>(id)), l), l); this.history.record({ label, scope: id, kind: 'project', values: saidChange(id, changes, before, draft), merge: merge && `${id}:${merge}`, redo: () => (merge ? put(to, changes) : go(changes)), undo: () => (merge ? put(before, back) : go(back)) }); put(draft, changes);
  }
  private touch() { this.dirty = true; this.bus.emit('state', undefined); }
  get note() { return this.body.note; } set note(v: string) { this.body.note = v; this.touch(); }
  rename(name: string) { this.name = name.trim() || 'Unbenanntes Projekt'; this.touch(); }

  toJSON(): ProjectBody { return structuredClone(this.body); }
  /** Prüft fremde Abschnitte einzeln: Brauchbares kommt durch, zu jedem beschädigten steht in `faults`, was ihm fehlt. */
  sift(sections: Record<string, unknown>): { sections: Record<string, unknown>; faults: string[]; damaged: Damaged[] } {
    const out: Record<string, unknown> = {}, faults: string[] = [], damaged: Damaged[] = [];
    for (const [id, data] of Object.entries(sections)) { if (id === '__proto__') { faults.push('Das Projekt enthält einen unzulässigen Abschnitt.'); continue; } const d = this.defs.get(id); try { out[id] = d?.def.check ? d.def.check(structuredClone(data)) : structuredClone(data); } catch (e) { const why = e instanceof Error ? e.message : String(e), { title } = d!.def; faults.push(`Abschnitt „${title}“: ${why}`); damaged.push({ id, title, why, at: Date.now(), data: structuredClone(data) }); } } return { sections: out, faults, damaged };
  }
  /** Prüft fremden Inhalt, ohne etwas zu ändern. Jeder Abschnitt wird geprüft; unbekannte Abschnitte bleiben erhalten. */
  read(raw: unknown): ProjectBody {
    const b = raw as Partial<ProjectBody> | null; if (!b || b.format !== 1 || typeof b.sections !== 'object' || !b.sections) throw new Error('Das ist kein Projekt dieses Editors.'); const { sections, faults } = this.sift(b.sections); if (faults.length) throw new Error(faults.join(' '));
    return { format: 1, note: String(b.note ?? ''), createdAt: Number(b.createdAt) || Date.now(), sections, ...(Array.isArray(b.damaged) && b.damaged.length ? { damaged: structuredClone(b.damaged) } : {}) };
  }
  /** Übernimmt fremden Inhalt (Import, älterer Stand). */
  use(raw: unknown): void {
    const body = this.read(raw);
    for (const f of this.replacing) { try { f(); } catch (e) { console.error('Sicherung vor dem Ersetzen', e); } }
    this.body = body; this.history.clear(); this.touch(); for (const id of this.defs.keys()) this.bus.emit('section', { id, changes: null });
  }
  create(name = 'Unbenanntes Projekt') { for (const f of this.replacing) { try { f(); } catch (e) { console.error('Sicherung vor dem Ersetzen', e); } } this.id = newDocId('project'); this.name = name; this.savedAt = 0; this.body = blank(); this.use({ ...blank(), sections: structuredClone(this.baseline()) }); this.dirty = false; this.bus.emit('state', undefined); }
  /** Derselbe Inhalt unter eigener Kennung („Speichern unter“). Verlauf und Inhalt bleiben, das alte Projekt behält seinen gespeicherten Stand. */
  fork(name: string) { this.id = newDocId('project'); this.savedAt = 0; this.rename(name); }
  /** Inhalt aus einer Datei als eigenes Projekt. Ist er unbrauchbar, bleibt alles, wie es war. */
  adopt(raw: unknown, name: string) { this.use(raw); this.fork(name); }
  /** Ein eigenes Projekt soll sich auch dann öffnen, wenn ein Abschnitt beschädigt ist: Der Rest kommt durch, der beschädigte Teil liegt unverändert daneben. */
  private rescue(raw: ProjectBody): { body: ProjectBody; lost: Damaged[] } {
    if (raw?.format !== 1 || typeof raw.sections !== 'object' || !raw.sections) return { body: raw, lost: [] }; const { sections, damaged } = this.sift(raw.sections);
    return { body: damaged.length ? { ...raw, sections, damaged: [...(Array.isArray(raw.damaged) ? raw.damaged : []), ...damaged] } : raw, lost: damaged };
  }
  /** Setzt ungespeicherte Arbeit an einem Projekt fort; sie bleibt ungespeichert. */
  resume(id: string, name: string, raw: ProjectBody, savedAt = 0): void { const { body, lost } = this.rescue(raw); this.use(body); this.id = id; this.name = name; this.savedAt = savedAt; this.dirty = true; this.bus.emit('state', undefined); if (lost.length) this.bus.emit('damaged', lost); }
  /** `still` fragt nach dem Lesen, ob es noch passt: Wer inzwischen angefangen hat zu arbeiten, verlöre es sonst. Ergebnis: geöffnet? */
  async open(id: string, still?: () => boolean): Promise<boolean> { const d = await this.docs.read<ProjectBody>(id); if (still && !still()) return false; if (!d) throw new Error('Dieses Projekt gibt es nicht mehr.'); const { body, lost } = this.rescue(d.body); this.use(body); this.id = id; this.name = d.head.name; this.savedAt = d.head.savedAt; this.dirty = false; this.bus.emit('state', undefined); if (lost.length) this.bus.emit('damaged', lost); return true; }
  async save(o: { local?: boolean; force?: boolean } = {}): Promise<DocHead> { const at = JSON.stringify(this.body), h = await this.docs.save(this.id, 'project', this.name, this.toJSON(), o); this.savedAt = h.savedAt; if (!o.local && JSON.stringify(this.body) === at) this.dirty = false; this.bus.emit('state', undefined); return h; }
}
function blank(): ProjectBody { return { format: 1, note: '', createdAt: Date.now(), sections: {} }; }
