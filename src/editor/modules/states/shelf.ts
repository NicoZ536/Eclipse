import { type Change, diff } from '../../core/diff';
import type { Ctx } from '../../core/module';
import { newDocId } from '../../core/docs';
import { keep } from './keep';
import type { LiveState, RestoreReport, StateFile, StateMeta, StatesPart } from './game';

export const SLOTS = 9;
export interface Card { id: string; name: string; note: string; savedAt: number; meta: StateMeta | null; image: string; /** liegt nur auf dem Server und ist noch nicht gelesen */ far: boolean }
interface Slot { live: LiveState | null; /** Rahmen, zu dem der schnelle Stand gehört */ kit: unknown; card: Card }
/** Abgelegter Stand mit Notiz */ export type StateBody = StateFile & { note?: string };
const slotDoc = (n: number) => `state-platz-${n}`;
/** Schnellplätze liegen in derselben Ablage, gehören aber nicht in die Listen. */ export const isSlot = (id: string) => /^state-platz-\d$/.test(id);

/** Testzustände: im Speicher (sofort), auf diesem Rechner und auf dem Server. Jedes Laden lässt sich rückgängig machen. */
export class States {
  readonly slots = new Map<number, Slot>(); cards: Card[] = []; busy = ''; private ears = new Set<() => void>(); private briefs = new Map<string, Pick<Card, 'meta' | 'image' | 'note'>>(); private reading = false;
  constructor(private ctx: Ctx) { void this.slotsBack(); void this.refresh(); }
  on(fn: () => void) { this.ears.add(fn); return () => void this.ears.delete(fn); } private tell() { for (const f of this.ears) f(); }
  part(): StatesPart { return this.ctx.game.need().part<StatesPart>('states'); }
  get ready() { return !!this.ctx.game.kit?.session; }
  suggest(m: StateMeta): string { const kit = this.ctx.game.need(), place = m.region === 'hub' ? 'Zuflucht' : kit.catalog.regions.find((r) => r.id === m.region)?.name ?? m.region, q = m.quest && kit.catalog.quests.find((x) => x.id === m.quest)?.name; return `${q ?? place}, ${clock(m.time)}`; }

  // ---- Schnellplätze
  private async slotsBack() { for (let n = 1; n <= SLOTS; n++) { const d = await this.ctx.docs.read<StateBody>(slotDoc(n)).catch(() => null); if (d && !this.slots.has(n)) this.slots.set(n, { live: null, kit: null, card: cardOf(d.head.id, d.head.name, d.head.savedAt, d.body) }); } this.tell(); }
  async quickSave(n: number): Promise<Card> {
    const live = this.part().capture(), kit = this.ctx.game.kit, old = this.slots.get(n), was = old ? await this.ctx.docs.read<StateBody>(slotDoc(n)).catch(() => null) : null;
    live.image = await this.part().picture(); const card: Card = { id: slotDoc(n), name: this.suggest(live.meta), note: '', savedAt: Date.now(), meta: live.meta, image: live.image, far: false }, file = this.part().toFile(live), now: Slot = { live, kit, card };
    this.slots.set(n, now); this.tell(); this.ctx.dialogs.toast(`Schnellplatz ${n} gesichert`, 'good');
    // Auf diesem Rechner ablegen, damit er ein Neuladen übersteht
    const put = (s: Slot, body: StateBody) => { this.slots.set(n, s); this.tell(); return this.ctx.docs.save(slotDoc(n), 'state', s.card.name, body, { local: true }).then(() => {}, (e) => this.ctx.log('warn', `Schnellplatz ${n} gilt nur bis zum Schließen: ${e.message}`)); };
    void put(now, file); if (old && was) this.ctx.history.record({ label: `Schnellplatz ${n} neu belegen`, scope: 'states', kind: 'store', redo: () => put(now, file), undo: () => put(old, was.body) }); return card;
  }
  async quickLoad(n: number): Promise<RestoreReport> {
    const s = this.slots.get(n); if (!s) throw new Error(`Schnellplatz ${n} ist leer. Mit Strg+${n} sicherst du dort die jetzige Lage.`); if (s.live && s.kit === this.ctx.game.kit) return this.apply(s.live, `Schnellplatz ${n}`);
    const d = await this.ctx.docs.read<StateBody>(slotDoc(n)); if (!d) throw new Error(`Schnellplatz ${n} ist nicht mehr da.`); return this.apply(d.body, `Schnellplatz ${n}`);
  }
  async clearSlot(n: number) {
    const old = this.slots.get(n); if (!old) return; const was = await this.ctx.docs.read<StateBody>(slotDoc(n)).catch(() => null), kill = async () => { this.slots.delete(n); this.tell(); await this.ctx.docs.remove(slotDoc(n)); };
    if (!was) return kill(); await this.ctx.history.perform({ label: `Schnellplatz ${n} leeren`, scope: 'states', kind: 'store', redo: kill, undo: async () => { this.slots.set(n, old); await this.ctx.docs.save(slotDoc(n), 'state', old.card.name, was.body, { local: true }); this.tell(); } });
  }

  // ---- Laden mit Rückweg
  private async restore(s: LiveState | StateFile): Promise<RestoreReport> { this.busy = 'Wird geladen …'; this.tell(); try { return await this.part().restore(s, (x) => { this.busy = `Wird nachgespielt: ${Math.round(x * 100)} %`; this.tell(); }); } finally { this.busy = ''; this.tell(); this.ctx.scene.changed(); } }
  async apply(s: LiveState | StateFile, name: string, record = true): Promise<RestoreReport> {
    const kit = this.ctx.game.need(), before = kit.session ? keep(this.ctx, this.part().capture()) : null, to = keep(this.ctx, s); let r!: RestoreReport;
    // Ein beschädigter oder fremder Zustand kann mittendrin scheitern: Dann steht die vorige Lage wieder da, statt einer halben Welt.
    const first = async () => { try { r = await this.restore(s); } catch (e) { if (before && this.ctx.game.kit === kit) await this.restore(before()).catch((x: Error) => this.ctx.log('error', `Die vorige Lage ließ sich nicht wiederherstellen: ${x.message}`)); throw new Error(`„${name}“ lässt sich nicht laden: ${e instanceof Error ? e.message : e}`); } };
    let again = false; if (!before || !record) await first(); else await this.ctx.history.perform({ label: `Testzustand laden: ${name}`, scope: 'states', kind: 'sandbox', redo: async () => { if (again) await this.restore(to()); else { again = true; await first(); } }, undo: async () => { await this.restore(before()); } });
    if (r.missing.length) this.ctx.log('warn', `„${name}“ ist geladen, aber ${r.missing.length} laufende Abläufe ließen sich nicht wieder anstoßen. Lade den Stand kurz vor dem Kampf, wenn es darauf ankommt.`); else if (!r.exact) this.ctx.log('warn', `„${name}“ ist geladen, weicht aber in Einzelheiten ab: Er stammt aus einer anderen Fassung des Spiels.`); else this.ctx.dialogs.toast(`„${name}“ geladen`, 'good'); return r;
  }

  // ---- Liste
  private asked = 0; private listed = 0;
  /** Antwortet eine ältere Abfrage erst nach einer neueren, gilt die neuere. */
  async refresh() { const mine = ++this.asked, heads = (await this.ctx.docs.list('state')).filter((d) => !isSlot(d.id)); if (mine < this.listed) return; this.listed = mine; this.cards = heads.map((d) => ({ id: d.id, name: d.name, savedAt: d.savedAt, far: !!d.remote, note: '', meta: null, image: '', ...this.briefs.get(d.id + d.savedAt) })); this.tell(); void this.look(); }
  /** Bilder und Angaben nacheinander nachlesen: Die Liste steht sofort. */
  private async look() { if (this.reading) return; this.reading = true; try { for (let c; (c = this.cards.find((x) => !x.meta && !this.briefs.has(x.id + x.savedAt))); ) { const d = await this.ctx.docs.read<StateBody>(c.id).catch(() => null), b = d ? cardOf(c.id, c.name, c.savedAt, d.body) : null; this.briefs.set(c.id + c.savedAt, { meta: b?.meta ?? null, image: b?.image ?? '', note: b?.note ?? '' }); Object.assign(c, this.briefs.get(c.id + c.savedAt), { far: false }); this.tell(); } } finally { this.reading = false; } }
  async read(id: string): Promise<StateBody> { const d = await this.ctx.docs.read<StateBody>(id); if (!d) throw new Error('Diesen Testzustand gibt es nicht mehr.'); return check(d.body); }
  /** Kennung oder Name */ find(what: string): Card { const c = this.cards.find((x) => x.id === what) ?? this.cards.find((x) => x.name.toLowerCase() === what.toLowerCase()); if (!c) throw new Error(`Den Testzustand „${what}“ gibt es nicht.`); return c; }
  async saveNew(name?: string, note = ''): Promise<string> {
    const live = this.part().capture(); live.image = await this.part().picture(); const title = name?.trim() || (await this.ctx.dialogs.prompt({ title: 'Lage sichern', label: 'Name', value: this.suggest(live.meta), ok: 'Sichern' })); if (!title) return '';
    const id = newDocId('state'), h = await this.write(id, title, { ...this.part().toFile(live), note }); if (live.sim.loose.length && !live.trace) this.ctx.log('warn', 'Dieser Kampf läuft schon zu lange für einen vollständigen Mitschnitt: Nach einem Neuladen fehlen einzelne Abläufe.');
    this.ctx.dialogs.toast(h.dirty && this.ctx.docs.remote ? 'Gesichert, vorerst nur auf diesem Rechner' : 'Lage gesichert', 'good'); return id;
  }
  private async write(id: string, name: string, body: StateBody) { const h = await this.ctx.docs.save(id, 'state', name, body, { force: true }); await this.refresh(); return h; }
  async load(id: string, record = true) { const c = this.find(id); return this.apply(await this.read(c.id), c.name, record); }
  /** Ersetzt Namen oder Inhalt; der alte Stand kommt mit Rückgängig wieder. */
  private async change(id: string, label: string, to: { name?: string; body?: StateBody }) {
    const c = this.find(id), was = { name: c.name, body: await this.read(id) }, now = { ...was, ...to }, go = (v: typeof was) => this.write(id, v.name, v.body).then(() => {});
    await this.ctx.history.perform({ label: `Testzustand „${c.name}“ ${label}`, scope: 'states', kind: 'store', redo: () => go(now), undo: () => go(was) });
  }
  async rename(id: string, name: string) { await this.change(id, 'umbenennen', { name: name.slice(0, 80) }); }
  async annotate(id: string, note: string) { await this.change(id, 'beschreiben', { body: { ...(await this.read(id)), note } }); }
  async duplicate(id: string) { const c = this.find(id); await this.write(newDocId('state'), `${c.name} (Kopie)`, await this.read(id)); }
  /** Überschreibt einen Stand mit der jetzigen Lage. */
  async overwrite(id: string) { const live = this.part().capture(), old = await this.read(id); live.image = await this.part().picture(); await this.change(id, 'überschreiben', { body: { ...this.part().toFile(live), note: old.note } }); }
  /** Löscht einen Stand. Lässt er sich noch lesen, holt Rückgängig ihn zurück. */
  async remove(id: string) {
    const { name } = this.find(id), body = await this.read(id).catch(() => null), kill = async () => { await this.ctx.docs.remove(id); await this.refresh(); };
    if (!body) return kill(); await this.ctx.history.perform({ label: `Testzustand „${name}“ löschen`, scope: 'states', kind: 'store', redo: kill, undo: () => this.write(id, name, body).then(() => {}) });
  }
  async keepSlot(n: number, name: string) { const d = await this.ctx.docs.read<StateBody>(slotDoc(n)); if (d) await this.write(newDocId('state'), name, d.body); }
  async import(text: string, fallback: string) { let raw: { app?: string; name?: string; body?: StateBody }; try { raw = JSON.parse(text); } catch { throw new Error('Das ist keine lesbare Datei.'); } if (raw.app !== 'eclipse-testzustand' || !raw.body) throw new Error('Diese Datei enthält keinen Testzustand.'); await this.write(newDocId('state'), String(raw.name ?? fallback).slice(0, 80), check(raw.body)); }
  async export(id: string) { const c = this.find(id); return { name: c.name, text: JSON.stringify({ app: 'eclipse-testzustand', name: c.name, body: await this.read(id) }) }; }

  /** Vergleicht zwei Lagen; ohne Kennung gilt die jetzige. */
  async compare(a: string | null, b: string | null): Promise<Change[]> { const see = async (id: string | null) => arrange(this.part().plain(id === null ? this.part().capture() : await this.read(id))); return diff(await see(a), await see(b)); }
}
function cardOf(id: string, name: string, savedAt: number, b: StateBody): Card { return { id, name, savedAt, note: b.note ?? '', meta: b.meta ?? null, image: /^data:image\/jpeg;base64,[\w+/=]+$/.test(b.image ?? '') ? b.image! : '', far: false }; }
function check(b: StateBody): StateBody { if (b?.format !== 1 || !b.sim?.graph?.nodes || !b.map?.graph?.nodes || !b.app?.profile || typeof b.meta?.region !== 'string' || typeof b.meta.hero !== 'string' || !Number.isFinite(b.meta.time)) throw new Error('Dieser Testzustand ist unvollständig oder stammt aus einer anderen Fassung des Editors.'); return b; }
export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
/** Listen mit Kennungen werden zu benannten Einträgen: So steht im Vergleich „Wolf #41“ statt einer verrutschten Nummer. */
export function arrange(v: unknown): unknown {
  if (Array.isArray(v)) { const ids = v.map((x) => (x && typeof x === 'object' ? (x as { id?: unknown; uid?: unknown }).id ?? (x as { uid?: unknown }).uid : undefined)); if (v.length && ids.every((i) => typeof i === 'number' || typeof i === 'string') && new Set(ids).size === v.length) return Object.fromEntries(v.map((x: { id?: string | number; uid?: string; name?: string; kind?: string }) => [`${x.name ?? x.kind ?? ''} #${String(x.id ?? x.uid).slice(0, 12)}`.trim(), arrange(x)])); return v.map(arrange); }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, arrange(x)])); return v;
}
