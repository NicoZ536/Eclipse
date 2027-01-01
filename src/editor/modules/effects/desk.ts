import { Bus } from '../../core/bus';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { type Change, type Effect, type EffectsData, type Layer, type LayerKind, type Use, type Value, type Whole, GROUNDS, IMAGES, KINDS, LIMITS, MARKS, NORMAL, SHOTS, SOLIDS, TEMPLATES, WALLS, BODIES, endOf, isNormal, isOwn, layer, lengthOf, shape } from '../../../pack/shape/effects';
import { EFFECTS, plain } from '../assets/labels';
import type { EffectPart, Known, Recorded, Shown, Trigger } from './game';

export interface Row { ids: string[]; title: string; kind: LayerKind; t: number; end: number; /** wie viele davon ausgeblendet sind */ off: number }
export interface Entry { id: string; name: string; group: string; words: string; changed: boolean }
const nameIn = (l: readonly (readonly [number | string, string])[], v: Value | undefined) => l.find(([id]) => id === v)?.[1];
/** Was eine Schicht zeigt, in einem Wort */
export function titleOf(l: Layer): string { if (l.name) return l.name; switch (l.kind) { case 'burst': return nameIn(IMAGES, l.p.img as number) ?? 'Teilchen'; case 'decal': return `${nameIn(MARKS, l.p.img as number) ?? 'Zeichen'} am Boden`; case 'debris': return `${nameIn(BODIES, l.p.shape)}, fliegend`; case 'rise': return `${nameIn(BODIES, l.p.shape)} aus dem Boden`; case 'form': return nameIn(WALLS, l.p.form) ?? 'Große Zeichnung'; case 'solid': return nameIn(SOLIDS, l.p.form) ?? 'Großer Körper'; case 'zone': return nameIn(GROUNDS, l.p.look) ?? 'Bodenfläche'; case 'shot': return nameIn(SHOTS, l.p.look) ?? 'Geschoss'; default: return KINDS[l.kind].title; } }
/** Schichten, die ein Rezept in einer Schleife zeichnet, stehen als eine Zeile da und lassen sich gemeinsam ändern. */
export function rowsOf(layers: readonly Layer[], join: boolean): Row[] {
  const out: Row[] = [], by = new Map<string, Row>(); for (const l of layers) { const key = `${l.kind}|${l.name ?? ''}|${String(l.p.img ?? l.p.shape ?? l.p.form ?? '')}`, had = join ? by.get(key) : undefined; if (had) { had.ids.push(l.id); had.t = Math.min(had.t, l.t); had.end = Math.max(had.end, endOf(l)); if (l.off) had.off++; continue; } const r: Row = { ids: [l.id], title: titleOf(l), kind: l.kind, t: l.t, end: endOf(l), off: l.off ? 1 : 0 }; by.set(key, r); out.push(r); } return out;
}

/** Der geöffnete Effekt, die gewählten Schichten und alle Änderungen daran. Alles läuft über den Projektabschnitt, also mit Verlauf. */
export class Desk {
  readonly bus = new Bus<{ /** anderer Effekt */ open: void; /** Werte oder Schichten geändert */ change: void; pick: void; /** jedes Bild der Bühne */ tick: void }>(); readonly sec: Section<EffectsData>; private at: { kind: 'own' | 'game'; id: string } | null = null; private picks = new Set<string>(); private known: Known[] | null = null; private off: (() => void) | null = null; trigger: Partial<Trigger> = {}; private clip: Layer[] = []; /** Effekt des Spiels gerade ohne Änderungen zeigen */ bare = false;
  constructor(readonly ctx: Ctx) {
    this.sec = ctx.project.section(shape); this.sec.watch(() => { const { at } = this; if (at?.kind === 'own' && !this.sec.data.own[at.id]) { this.close(); return; } this.keep(); if (at && ctx.game.kit) this.part.update(this.shown()!); this.bus.emit('change', undefined); });
    ctx.game.bus.on('gone', () => { this.known = null; this.off = null; this.at = null; this.picks.clear(); this.bus.emit('open', undefined); }); ctx.game.bus.on('ready', () => this.bus.emit('open', undefined));
  }
  get part(): EffectPart { return this.ctx.game.need().part<EffectPart>('effects'); } get ready() { return !!this.ctx.game.kit; }
  get open() { return this.at; } get id() { return this.at?.id ?? ''; } get own(): Effect | null { return this.at?.kind === 'own' ? this.sec.data.own[this.at.id] ?? null : null; } get change(): Change | null { return this.at?.kind === 'game' ? this.sec.data.changed[this.at.id] ?? null : null; }
  recorded(): Recorded | null { return this.at?.kind === 'game' ? this.part.record(this.at.id, this.trigger) : null; }
  get layers(): readonly Layer[] { return this.own?.layers ?? this.change?.layers ?? this.recorded()?.layers ?? []; }
  get whole(): Readonly<Whole> { return this.own?.all ?? this.change?.all ?? NORMAL; }
  rows(): Row[] { return rowsOf(this.layers, this.at?.kind === 'game'); }
  get length() { return Math.max(0.5, lengthOf(this.layers)); }
  nameOf(id: string): string { if (isOwn(id)) return this.sec.data.own[id]?.name ?? 'Gelöschter Effekt'; const k = this.list().find((e) => e.id === id); return k?.name ?? plain(id); }
  private shown(): Shown | null { const { at } = this; return !at ? null : at.kind === 'own' ? { kind: 'own', id: at.id, effect: this.sec.data.own[at.id]! } : { kind: 'game', id: at.id, change: this.bare ? null : this.change }; }
  setBare(on: boolean) { if (this.bare === on) return; this.bare = on; const x = this.shown(); if (x) this.part.update(x); this.bus.emit('change', undefined); }
  setTrigger(t: Partial<Trigger>) { this.trigger = { ...this.trigger, ...t }; const x = this.shown(); if (x) this.part.show(x, this.trigger); this.keep(); this.bus.emit('change', undefined); }

  /** Alle Effekte des Spiels mit Namen; Fähigkeiten tragen den aus den Spieldaten */
  list(): Entry[] { if (!this.ready) return []; const k = (this.known ??= this.part.known()); return k.map((e) => ({ id: e.id, name: e.name || EFFECTS[e.id] || plain(e.id), group: e.group, words: `${e.id} ${e.words ?? ''}`, changed: e.id in this.sec.data.changed })); }
  show(id: string) {
    const kind = isOwn(id) ? 'own' : 'game'; if (kind === 'own' && !this.sec.data.own[id]) throw new Error('Diesen Effekt gibt es nicht mehr.'); if (kind === 'game' && !this.list().some((e) => e.id === id)) throw new Error(`Einen Effekt „${id}“ kennt das Spiel nicht.`);
    if (!this.off) this.off = this.part.on((n) => { if (n === 'tick') this.bus.emit('tick', undefined); else if (this.at) { this.at = null; this.picks.clear(); this.bus.emit('open', undefined); } }); this.at = { kind, id }; this.trigger = {}; this.bare = false; this.picks.clear(); this.ctx.dock.open('viewport'); this.ctx.game.mode = 'edit'; this.part.show(this.shown()!); this.bus.emit('open', undefined);
  }
  close() { if (!this.at) return; this.at = null; this.picks.clear(); if (this.ready) this.part.close(); this.bus.emit('open', undefined); }

  // ---- Auswahl
  get picked(): Layer[] { return this.layers.filter((l) => this.picks.has(l.id)); } isPicked(r: Row) { return r.ids.every((id) => this.picks.has(id)); }
  pick(ids: readonly string[], add = false) { if (add) { const all = ids.every((i) => this.picks.has(i)); for (const i of ids) if (all) this.picks.delete(i); else this.picks.add(i); } else this.picks = new Set(ids); this.bus.emit('pick', undefined); }
  private keep() { const ids = new Set(this.layers.map((l) => l.id)); for (const i of [...this.picks]) if (!ids.has(i)) this.picks.delete(i); }

  // ---- Ändern
  /** Ändert die Schichten. Bei einem Effekt des Spiels werden dabei aus dem Mitschnitt eigene Schichten, im selben Schritt. */
  edit(label: string, fn: (layers: Layer[]) => void, merge?: string) {
    const { at } = this; if (!at) return; const rec = this.recorded(); this.sec.edit(`${this.nameOf(at.id)}: ${label}`, (d) => {
      if (at.kind === 'own') { fn(d.own[at.id]!.layers); return; } const c = (d.changed[at.id] ??= { all: { ...NORMAL } }); if (!c.layers) { c.layers = structuredClone(rec!.layers); c.r = rec!.r; if (rec!.reach) c.reach = rec!.reach; } fn(c.layers);
    }, merge && `${at.id}/${merge}`);
  }
  setWhole(key: keyof Whole, v: number) { const { at } = this; if (!at) return; this.sec.edit(`${this.nameOf(at.id)}: ganzer Effekt`, (d) => { if (at.kind === 'own') { d.own[at.id]!.all[key] = v; return; } const c = (d.changed[at.id] ??= { all: { ...NORMAL } }); c.all[key] = v; if (!c.layers && isNormal(c.all)) delete d.changed[at.id]; }, `${at.id}/all/${key}`); }
  /** Setzt eine Angabe bei allen gewählten Schichten, die sie kennen. */
  set(key: string, label: string, v: Value) { const ids = new Set(this.picks); this.edit(label, (l) => { for (const x of l) if (ids.has(x.id) && key in x.p) x.p[key] = structuredClone(v); }, `${[...ids].slice(0, 3).join()}/${key}`); }
  place(axis: 0 | 1 | 2, by: number) { const ids = new Set(this.picks); this.edit('Schicht verschieben', (l) => { for (const x of l) if (ids.has(x.id)) x.at[axis] = Math.min(60, Math.max(-60, Math.round((x.at[axis] + by) * 1000) / 1000)); }, `${[...ids].slice(0, 3).join()}/at${axis}`); }
  setLayer(label: string, fn: (l: Layer) => void, merge?: string) { const ids = new Set(this.picks); this.edit(label, (l) => { for (const x of l) if (ids.has(x.id)) fn(x); }, merge); }
  /** Verschiebt Schichten in der Zeit; `from` = Beginn vor dem Ziehen */
  shift(from: ReadonlyMap<string, number>, by: number) { const low = Math.min(...from.values()), d = Math.max(-low, by); this.edit('Schicht verschieben (Zeit)', (l) => { for (const x of l) { const t = from.get(x.id); if (t !== undefined) x.t = Math.min(LIMITS.dur, Math.round((t + d) * 100) / 100); } }, 'zeit'); }
  private free(l: readonly Layer[]): string { const n = l.reduce((m, x) => Math.max(m, Number(/^s(\d+)$/.exec(x.id)?.[1] ?? 0)), 0); return `s${n + 1}`; }
  add(kind: LayerKind) { if (this.layers.length >= LIMITS.layers) throw new Error(`Mehr als ${LIMITS.layers} Schichten trägt ein Effekt nicht.`); let id = ''; this.edit(`${KINDS[kind].title} hinzufügen`, (l) => { id = this.free(l); l.push(layer(kind, kind === 'sound' ? { name: 'slam' } : {}, { id, at: KINDS[kind].place && !['decal', 'rise', 'pillar', 'form', 'solid', 'shock', 'zone'].includes(kind) ? [0, 0.8, 0] : [0, 0, 0] })); }); this.pick([id]); }
  duplicate(ids = [...this.picks]) { const made: string[] = []; this.edit('Schicht verdoppeln', (l) => { for (const i of ids) { const x = l.find((q) => q.id === i); if (x && l.length < LIMITS.layers) { const id = this.free(l); made.push(id); l.push({ ...structuredClone(x), id }); } } }); this.pick(made); }
  remove(ids = [...this.picks]) { if (!ids.length) return; this.edit(ids.length > 1 ? 'Schichten entfernen' : 'Schicht entfernen', (l) => { for (let i = l.length - 1; i >= 0; i--) if (ids.includes(l[i]!.id)) l.splice(i, 1); }); }
  hide(ids: readonly string[], off: boolean) { this.edit(off ? 'Schicht ausblenden' : 'Schicht einblenden', (l) => { for (const x of l) if (ids.includes(x.id)) { if (off) x.off = true; else delete x.off; } }); }
  /** Nur diese Schichten zeigen, oder wieder alle */
  solo(ids: readonly string[]) { const alone = this.layers.every((x) => !!x.off !== ids.includes(x.id)); this.edit(alone ? 'Alle Schichten zeigen' : 'Nur diese Schicht zeigen', (l) => { for (const x of l) { if (alone || ids.includes(x.id)) delete x.off; else x.off = true; } }); }
  rename(ids: readonly string[], name: string) { this.edit('Schicht umbenennen', (l) => { for (const x of l) if (ids.includes(x.id)) x.name = name.slice(0, LIMITS.name); }); }
  copy(ids = [...this.picks]) { this.clip = structuredClone(this.layers.filter((l) => ids.includes(l.id))); } get canPaste() { return this.clip.length > 0; }
  paste() { const made: string[] = []; this.edit('Schichten einfügen', (l) => { for (const x of this.clip) if (l.length < LIMITS.layers) { const id = this.free(l); made.push(id); l.push({ ...structuredClone(x), id }); } }); this.pick(made); }

  // ---- Ganze Effekte
  private newId(d: Readonly<EffectsData>) { let id = ''; do id = `x_${Math.random().toString(36).slice(2, 9).padEnd(7, '0')}`; while (id in d.own); return id; }
  private unused(name: string) { const l = new Set(Object.values(this.sec.data.own).map((e) => e.name)); if (!l.has(name)) return name; let n = 2; while (l.has(`${name} ${n}`)) n++; return `${name} ${n}`; }
  put(e: Effect, label = 'Effekt anlegen'): string { const id = this.newId(this.sec.data), name = this.unused(e.name); this.sec.edit(`${label}: ${name}`, (d) => { d.own[id] = { ...structuredClone(e), name }; }); this.show(id); return id; }
  create(template: string): string { const t = TEMPLATES.find((x) => x.id === template); if (!t) throw new Error(`Die Vorlage „${template}“ gibt es nicht.`); return this.put(t.make()); }
  /** Kopie des geöffneten Effekts als eigener, auch von einem des Spiels */
  fork(): string { const { own } = this; if (own) return this.put({ ...structuredClone(own) as Effect }, 'Effekt verdoppeln'); const rec = this.recorded()!, l = structuredClone([...this.layers]); if (!l.length) throw new Error('Dieser Effekt zeichnet auf der Bühne nichts, was sich kopieren ließe.'); return this.put({ name: this.nameOf(this.id).slice(0, LIMITS.name), r: rec.r, ...(rec.reach ? { reach: rec.reach } : {}), every: Math.max(1, Math.round((this.length + 0.4) * 10) / 10), all: { ...this.whole }, layers: l }, 'Effekt übernehmen'); }
  title(name: string) { const { at } = this; if (at?.kind === 'own') this.sec.edit('Effekt umbenennen', (d) => { d.own[at.id]!.name = name.trim().slice(0, LIMITS.name) || 'Effekt'; }); }
  value(key: 'r' | 'every', v: number) { const { at } = this; if (at?.kind === 'own') this.sec.edit(key === 'r' ? 'Größe im Spiel' : 'Runde', (d) => { d.own[at.id]![key] = v; }, `${at.id}/${key}`); }
  /** Nimmt alle Änderungen an einem Effekt des Spiels zurück. */
  reset(id = this.id) { if (id in this.sec.data.changed) this.sec.edit(`${this.nameOf(id)}: wie im Spiel`, (d) => { delete d.changed[id]; }); }
  delete(id = this.id) { const name = this.nameOf(id); this.sec.edit(`Effekt löschen: ${name}`, (d) => { delete d.own[id]; for (const [a, u] of Object.entries(d.abilities)) { for (const m of ['windup', 'active', 'hit'] as const) if (u[m] === id) delete u[m]; if (!u.windup && !u.active && !u.hit) delete d.abilities[a]; } }); }
  use(ability: string, moment: 'windup' | 'active' | 'hit', id: string | null, instead?: boolean) { this.sec.edit(id ? 'Effekt an Fähigkeit' : 'Effekt von Fähigkeit lösen', (d) => { const u: Use = (d.abilities[ability] ??= {}); if (id) u[moment] = id; else delete u[moment]; if (instead !== undefined) { if (instead) u.instead = true; else delete u.instead; } if (!u.windup && !u.active && !u.hit) delete d.abilities[ability]; }); }
  /** Wo ein eigener Effekt vorkommt: Fähigkeiten und alle Projektabschnitte, die ihn nennen */
  uses(id: string): { ability?: string; moment?: 'windup' | 'active' | 'hit'; text: string }[] {
    const out: ReturnType<Desk['uses']> = [], names = this.ready ? new Map(this.part.abilities().map((a) => [a.id, a.name])) : new Map<string, string>(); for (const [a, u] of Object.entries(this.sec.data.abilities)) for (const [m, w] of [['windup', 'beim Ausholen'], ['active', 'beim Auslösen'], ['hit', 'beim Treffer']] as const) if (u[m] === id) out.push({ ability: a, moment: m, text: `${names.get(a) ?? a}, ${w}${u.instead ? ' (statt des Spieleffekts)' : ''}` });
    for (const [sec, label] of [['scene', 'Objekt in der Szene'], ['clips', 'Animation'], ['cutscenes', 'Film'], ['scripts', 'Skript']] as const) { if (!this.ctx.project.ids.includes(sec)) continue; const n = JSON.stringify(this.ctx.project.raw(sec)).split(`"${id}"`).length - 1; if (n) out.push({ text: n > 1 ? `${label}, ${n}-mal` : label }); } return out;
  }
}
