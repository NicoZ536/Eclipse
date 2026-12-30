import type { Ctx } from '../../core/module';
import { ChartLink, type Source } from '../../ui/chart';
import type { ProfilerPart } from './game';
import type { SceneReport } from './game/scene';
import { type ColumnKey, DEFAULT_LIMITS, type Frames, type Hitch, type Limits, type Recording, type SpanRow, framesOf, readRecording } from './stats';

export type TabId = 'live' | 'hitches' | 'frame' | 'scene' | 'tiers' | 'records';
/** Was die Ansichten zeigen: den laufenden Mitschnitt oder eine Aufnahme */
export interface Dataset { live: boolean; frames: Frames; hitches: readonly Hitch[]; limits: Limits; spans(i: number): SpanRow[] | null; notes: readonly { t: number; text: string }[]; record: Recording | null }
export interface SavedHead { id: string; name: string; savedAt: number }
const LIMIT_KEY = 'eclipse-editor-grenzwerte', PREFIX = 'profile-';

/** Gemeinsamer Stand aller Ansichten des Profilers */
export class Board {
  readonly link = new ChartLink(); tab: TabId = 'live'; /** untersuchtes Bild */ frame = -1; /** Aufnahme statt des laufenden Mitschnitts */ record: Recording | null = null; limits: Limits = { ...DEFAULT_LIMITS }; private ears = new Set<(what: 'data' | 'tab' | 'frame' | 'records' | 'limits' | 'scene') => void>();
  constructor(readonly ctx: Ctx) { try { const l = JSON.parse(localStorage.getItem(LIMIT_KEY) ?? 'null') as Partial<Limits> | null; for (const k of ['calls', 'tris', 'gap'] as const) if (typeof l?.[k] === 'number' && l[k]! > 0) this.limits[k] = l[k]!; } catch { /* unlesbar: Vorgabe */ } }
  on(fn: (what: 'data' | 'tab' | 'frame' | 'records' | 'limits' | 'scene') => void): () => void { this.ears.add(fn); return () => { this.ears.delete(fn); }; } tell(what: 'data' | 'tab' | 'frame' | 'records' | 'limits' | 'scene') { for (const f of this.ears) f(what); }
  /** Spielteil; null, solange das Spiel lädt */ get part(): ProfilerPart | null { try { return this.ctx.game.kit?.part<ProfilerPart>('profiler') ?? null; } catch { return null; } }
  need(): ProfilerPart { return this.ctx.game.need().part<ProfilerPart>('profiler'); }
  get data(): Dataset | null {
    const r = this.record; if (r) { const frames = this.kept?.of === r ? this.kept.frames : framesOf(r); this.kept = { of: r, frames }; return { live: false, frames, hitches: r.hitches, limits: r.limits, spans: (i) => r.spans[i] ?? null, notes: r.notes, record: r }; }
    const p = this.part; return p ? { live: true, frames: p.frames, hitches: p.hitches, limits: this.limits, spans: (i) => p.detail(i)?.spans ?? null, notes: [], record: null } : null;
  }
  private kept: { of: Recording; frames: Frames } | null = null;
  show(tab: TabId) { this.tab = tab; this.tell('tab'); }
  open(r: Recording | null) { this.record = r; this.frame = -1; this.link.reset(); this.tell('data'); }
  pick(i: number) { this.frame = i; this.tell('frame'); if (this.tab !== 'frame') this.show('frame'); }
  /** Grenzwerte gelten auf diesem Rechner; jede Änderung lässt sich rückgängig machen. */
  limit(k: keyof Limits, v: number) { const from = this.limits[k]; if (v === from) return; const set = (x: number) => { this.limits[k] = x; if (this.part) this.part.limits = { ...this.limits }; try { localStorage.setItem(LIMIT_KEY, JSON.stringify(this.limits)); } catch { /* gilt nur bis zum Schließen */ } this.tell('limits'); }; this.ctx.history.do({ label: 'Grenzwert ändern', scope: 'profiler', merge: `limit/${k}`, redo: () => set(v), undo: () => set(from) }); }

  // ---- Szene
  /** letzte Untersuchung der Szene */ scene: SceneReport | null = null; inspecting = false;
  async inspect(): Promise<SceneReport | null> { if (this.inspecting) return null; this.inspecting = true; this.tell('scene'); try { return (this.scene = await this.need().capture()); } finally { this.inspecting = false; this.tell('scene'); } }

  // ---- Aufnahmen
  get recording() { return this.part?.recording ?? null; }
  async toggle(): Promise<void> { if (this.recording) await this.finish(); else { this.need().start(); this.record = null; this.link.reset(); this.tell('data'); } }
  async finish(): Promise<Recording> { const r = this.need().stop(); r.id = `${PREFIX}${Date.now().toString(36)}`; await this.save(r); this.open(r); this.show('live'); return r; }
  async save(r: Recording) { try { await this.ctx.docs.save(r.id, 'recording', r.name, r, { force: true }); } catch (e) { this.ctx.log('warn', `Die Aufnahme liegt nur in diesem Fenster: ${(e as Error).message}`); } this.tell('records'); }
  async list(): Promise<SavedHead[]> { return (await this.ctx.docs.list('recording')).filter((d) => d.id.startsWith(PREFIX)).map((d) => ({ id: d.id, name: d.name, savedAt: d.savedAt })).sort((a, b) => b.savedAt - a.savedAt); }
  async load(id: string): Promise<Recording> { const d = await this.ctx.docs.read(id); if (!d) throw new Error('Diese Aufnahme gibt es nicht mehr.'); return readRecording(d.body); }
  async remove(id: string) { await this.ctx.docs.remove(id); if (this.record?.id === id) this.open(null); this.tell('records'); }
}
/** Verlauf einiger Spalten als Quelle eines Diagramms */
export const track = (get: () => Frames | null | undefined, keys: readonly ColumnKey[]): Source => ({ get first() { return get()?.first ?? 0; }, get end() { return get()?.end ?? 0; }, x: (i) => get()!.get('t', i), y: (s, i) => get()!.get(keys[s]!, i) });
/** Zeitachse als Minuten:Sekunden */
export const clock = (t: number): string => { const s = Math.max(0, t), m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 9.95 ? '0' : ''}${(Math.round(r * 10) / 10).toString().replace('.', ',')}`; };
export const bytes = (b: number): string => (b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace('.', ',')} MB` : `${Math.round(b / 1024)} KB`);
