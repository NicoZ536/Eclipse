import { type DocHead, newDocId } from '../../core/docs';
import type { Ctx } from '../../core/module';
import { same } from '../../core/diff';
import type { Tape, TapeFile } from '../recorder/tape';
import { type Report, type TestDef, builtIn, newStep, newTest, readTest } from './shape';

export interface Kept { id: string; def: TestDef; own: boolean }
/** Prüfungen und Berichte in der Ablage. Änderungen an Prüfungen laufen über den gemeinsamen Verlauf und sichern sich von selbst. */
export class Store {
  own: Kept[] = []; readonly given: Kept[] = builtIn().map((t) => ({ ...t, own: false })); reports: DocHead[] = []; readonly changed = new Set<(what: 'tests' | 'reports') => void>(); private timers = new Map<string, number>();
  constructor(readonly ctx: Ctx) { void this.refresh(); }
  private tell(what: 'tests' | 'reports') { for (const f of this.changed) f(what); }
  get all(): Kept[] { return [...this.own, ...this.given]; } find(id: string) { return this.all.find((t) => t.id === id); }
  async refresh() {
    const { docs, logs } = this.ctx; void logs; const heads = await docs.list('test').catch(() => []), own: Kept[] = [];
    for (const h of heads) { try { const d = await docs.read(h.id); if (d) own.push({ id: h.id, def: readTest(d.body), own: true }); } catch (e) { this.ctx.log('warn', `Prüfung „${h.name}“: ${(e as Error).message}`); } }
    this.own = own.sort((a, b) => a.def.name.localeCompare(b.def.name, 'de')); this.reports = await docs.list('report').catch(() => []); this.tell('tests'); this.tell('reports');
  }
  private save(id: string) { clearTimeout(this.timers.get(id)); this.timers.set(id, window.setTimeout(() => { const t = this.find(id); if (t?.own) this.ctx.docs.save(id, 'test', t.def.name.slice(0, 80), t.def, { force: true }).catch((e) => this.ctx.log('warn', `„${t.def.name}“ liegt nur auf diesem Rechner: ${e.message}`)); }, 400)); }
  private put(id: string, def: TestDef | null) { const i = this.own.findIndex((t) => t.id === id); if (def) { const k: Kept = { id, def: structuredClone(def), own: true }; if (i < 0) this.own.push(k); else this.own[i] = k; this.save(id); } else { if (i >= 0) this.own.splice(i, 1); clearTimeout(this.timers.get(id)); void this.ctx.docs.remove(id).catch((e) => this.ctx.log('warn', e.message)); } this.tell('tests'); }
  add(def: TestDef): string { const id = newDocId('test'); this.ctx.history.do({ label: `Prüfung „${def.name}“ anlegen`, scope: 'tests', redo: () => this.put(id, def), undo: () => this.put(id, null) }); return id; }
  remove(id: string) { const t = this.find(id); if (!t?.own) return; const def = structuredClone(t.def); this.ctx.history.do({ label: `Prüfung „${def.name}“ löschen`, scope: 'tests', redo: () => this.put(id, null), undo: () => this.put(id, def) }); }
  edit(id: string, label: string, fn: (d: TestDef) => void, merge?: string) { const t = this.find(id); if (!t?.own) return; const from = structuredClone(t.def), to = structuredClone(t.def); fn(to); if (same(from, to)) return; this.put(id, to); this.ctx.history.record({ label, scope: 'tests', merge: merge && `tests/${id}/${merge}`, redo: () => this.put(id, to), undo: () => this.put(id, from) }); }
  /** Merkt ein Vergleichsbild; bei mitgelieferten Prüfungen gilt es bis zum Schließen. */
  learn(id: string, step: string, image: string) { const t = this.find(id), s = t?.def.steps.find((x) => x.id === step); if (!t || !s) return; if (t.own) this.edit(id, 'Vergleichsbild anlegen', (d) => { d.steps.find((x) => x.id === step)!.want = image; }); else s.want = image; }
  async keepReport(r: Report): Promise<string> { const id = newDocId('report'); try { await this.ctx.docs.save(id, 'report', r.name.slice(0, 80), r, { force: true }); } catch (e) { this.ctx.log('warn', `Der Bericht liegt nur auf diesem Rechner: ${(e as Error).message}`); } this.reports = await this.ctx.docs.list('report'); this.tell('reports'); return id; }
  async readReport(id: string): Promise<Report> { const d = await this.ctx.docs.read<Report>(id); if (d?.body?.app !== 'eclipse-report') throw new Error('Diesen Bericht gibt es nicht mehr.'); return d.body; }
  async dropReport(id: string) { const r = await this.readReport(id), kill = async () => { await this.ctx.docs.remove(id); this.reports = await this.ctx.docs.list('report'); this.tell('reports'); }; await kill(); this.ctx.history.record({ label: `Bericht „${r.name}“ löschen`, scope: 'tests', redo: kill, undo: async () => { await this.ctx.docs.save(id, 'report', r.name, r, { force: true }); this.reports = await this.ctx.docs.list('report'); this.tell('reports'); } }); }
  /** Aus einer Aufzeichnung wird eine Prüfung. Ereignisse, Orte und Bild braucht sie nicht. */
  fromTape(tape: Tape, name = tape.name || tape.place): string { const f: TapeFile = tape.toFile(); f.events = []; f.frames = []; f.logs = []; f.marks = []; delete f.picture; return this.add(newTest(`Nachspielen: ${name}`.slice(0, 80), [newStep('tape', { tape: f })], 'Aufgenommen', tape.note)); }
}
