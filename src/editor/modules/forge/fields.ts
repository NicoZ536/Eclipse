/** Kurzschreibweise für Felder: Jede Karte der Werkbank besteht daraus. Ein Feld ohne Schreibrecht zeigt nur. */
import type { Field } from '../../core/fields';
import { button, h, iconButton } from '../../ui/dom';
import { type PickItem, pickInput } from '../../ui/picker';
import { type Card, type Desk, nameOfCard } from './model';
import type { ForgePart, KindId, ListName } from './game';

export interface More { group?: string; hint?: string; min?: number; max?: number; step?: number; unit?: string; slider?: boolean; lines?: number; placeholder?: string; /** Vorgabe, solange nichts eingetragen ist; eingetragen wird sie nicht */ usual?: unknown; empty?: string }
type Path = string;
const at = (c: unknown, path: Path): unknown => path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Card)[k] : undefined), c);
export function setAt(c: Card, path: Path, v: unknown): void {
  const keys = path.split('.'), last = keys.pop()!; let o = c; for (const [i, k] of keys.entries()) o = (o[k] ??= /^\d+$/.test(keys[i + 1] ?? last) ? [] : {}) as Card; if (v === undefined || v === '') delete o[last]; else o[last] = v;
}
/** Baut die Felder eines Eintrags. `ro` = nur ansehen */
export class Form {
  group = '';
  constructor(readonly desk: Desk, readonly kind: KindId, readonly id: string, readonly card: () => Card, readonly ro: boolean, /** öffnet einen anderen Eintrag */ readonly open: (kind: KindId, id: string) => void, /** legt einen neuen aus der einfachsten Vorlage an und nennt seine Kennung */ readonly fresh: (kind: KindId, hint?: Card) => string) {}
  get part(): ForgePart { return this.desk.part(); }
  in(group: string): this { this.group = group; return this; }
  write(label: string, fn: (c: Card) => void, merge?: string): void { this.desk.edit(this.kind, this.id, label, fn, merge); }
  private base(path: Path, label: string, o: More) { return { key: `${this.kind}.${path}`, label, group: o.group ?? this.group, own: true as const, ...(o.hint ? { hint: o.hint } : {}) }; }
  private put<T>(path: Path, label: string, usual?: unknown) { return this.ro ? {} : { set: (v: T) => this.write(label, (c) => setAt(c, path, v === usual ? undefined : v), path) }; }
  num(path: Path, label: string, o: More = {}): Field { return { kind: 'number', ...this.base(path, label, o), min: o.min, max: o.max, step: o.step, unit: o.unit, slider: o.slider, get: () => Number(at(this.card(), path) ?? o.usual ?? 0), ...this.put<number>(path, label, o.usual === undefined ? undefined : o.usual) }; }
  /** Wert, der als Anteil gespeichert und in Prozent gezeigt wird */ share(path: Path, label: string, o: More = {}): Field { const f = this.num(path, label, o) as Field & { kind: 'number' }, raw = f.get, set = f.set; return { ...f, unit: '%', min: (o.min ?? 0) * 100, max: (o.max ?? 1) * 100, step: o.step ?? 1, get: () => Math.round(raw() * 1e4) / 100, ...(set ? { set: (v: number) => set(Math.round(v * 100) / 1e4) } : {}) }; }
  text(path: Path, label: string, o: More = {}): Field { return { kind: 'text', ...this.base(path, label, o), lines: o.lines, placeholder: o.placeholder, get: () => String(at(this.card(), path) ?? ''), ...this.put<string>(path, label), ...(path === 'name' && !this.ro && this.desk.isNew(this.id) ? { set: (v: string) => { const before = nameOfCard(this.card()); this.write(label, (c) => setAt(c, path, v), path); this.desk.renamed(this.id, before, v); } } : {}) }; }
  yes(path: Path, label: string, o: More = {}): Field { return { kind: 'bool', ...this.base(path, label, o), get: () => at(this.card(), path) === true, ...(this.ro ? {} : { set: (v: boolean) => this.write(label, (c) => setAt(c, path, v || undefined), path) }) }; }
  color(path: Path, label: string, o: More = {}): Field { return { kind: 'color', ...this.base(path, label, o), get: () => String(at(this.card(), path) ?? o.usual ?? '#808080'), ...this.put<string>(path, label) }; }
  select(path: Path, label: string, options: readonly (readonly [string, string])[], o: More = {}): Field { return { kind: 'select', ...this.base(path, label, o), options: options.map(([value, l]) => ({ value, label: l })), get: () => String(at(this.card(), path) ?? o.usual ?? ''), ...this.put<string>(path, label, o.usual) }; }
  pick(path: Path, label: string, list: ListName | (() => readonly PickItem[]), o: More = {}): Field { return { kind: 'pick', ...this.base(path, label, o), empty: o.empty ?? 'wählen …', items: () => { const l = typeof list === 'string' ? this.part.list(list) : list(); return o.empty === undefined ? l : [{ value: '', label: o.empty }, ...l]; }, get: () => String(at(this.card(), path) ?? ''), ...this.put<string>(path, label) }; }
  /** Verweis auf einen anderen Eintrag der Werkbank: wählen, öffnen oder gleich neu anlegen. `strip` = Vorsatz im gespeicherten Wert */
  ref(path: Path, label: string, list: ListName | (() => readonly PickItem[]), kind: KindId, o: More & { make?: Card } = {}): Field {
    return { kind: 'custom', ...this.base(path, label, o), make: () => {
      const items = () => { const l = typeof list === 'string' ? this.part.list(list) : list(); return o.empty === undefined ? l : [{ value: '', label: o.empty }, ...l]; }, get = () => String(at(this.card(), path) ?? ''), set = this.ro ? undefined : (v: string) => this.write(label, (c) => setAt(c, path, v), path);
      const p = pickInput({ items, get, set, label, empty: o.empty ?? 'wählen …' }), go = iconButton('right', 'Öffnen und bearbeiten', () => { if (get()) this.open(kind, get()); }, { cls: 'small' }), make = o.make && set ? iconButton('plus', 'Neu anlegen und hier eintragen', () => { this.desk.ctx.history.batch(`${label}: neu anlegen`, () => set(this.fresh(kind, o.make))); }, { cls: 'small' }) : null, refresh = () => { p.refresh(); go.disabled = !get(); };
      refresh(); return { el: h('span.ed-row.fg-ref', p.el, go, make), refresh };
    } };
  }
  /** Bewegung einer Fähigkeit: wählen, eine eigene öffnen oder gleich eine neue anlegen */
  move(items: () => readonly PickItem[]): Field {
    const path = 'anim', get = () => String(at(this.card(), path) ?? ''), set = this.ro ? undefined : (v: string) => this.write('Bewegung', (c) => setAt(c, path, v), path), run = (id: string, ...a: string[]) => this.desk.ctx.commands.run(id, ...a), fail = (e: unknown) => this.desk.ctx.dialogs.toast(e instanceof Error ? e.message : String(e), 'bad');
    return { kind: 'custom', ...this.base(path, 'Bewegung', { hint: 'Wie sich die Figur dabei bewegt. „+“ legt eine eigene an und öffnet sie zum Animieren.' }), make: () => {
      const p = pickInput({ items, get, set, label: 'Bewegung', empty: 'wählen …' }), go = iconButton('right', 'Eigene Bewegung bearbeiten', () => void Promise.resolve(run('animation.edit', get().slice(4))).catch(fail), { cls: 'small' });
      const make = set ? iconButton('plus', 'Neue Bewegung …', () => void (async () => { const { dialogs } = this.desk.ctx, now = get(), like = now && !now.startsWith('own:') ? items().find((x) => x.value === now)?.label ?? '' : '', name = await dialogs.prompt({ title: 'Neue Bewegung', ...(like ? { text: `Sie beginnt als Kopie von „${like}“, mit wenigen Haltungen auf der Zeitleiste. Ändere, was anders sein soll.` } : {}), label: 'Name', value: nameOfCard(this.card()) }); if (!name) return; const id = await run('animation.new', this.desk.figureFor(this.id), name, like ? `act:${this.id}` : ''); if (typeof id === 'string') set(`own:${id}`); p.refresh(); })().catch(fail), { cls: 'small' }) : null;
      const refresh = () => { p.refresh(); go.hidden = !get().startsWith('own:'); }; refresh(); return { el: h('span.ed-row.fg-ref', p.el, go, make), refresh };
    } };
  }
  /** Zeichen aus dem Spiel oder ein eigenes Bild */
  icon(path = 'icon', o: More = {}): Field { return this.picture(path, 'Zeichen', () => [...ownImages(this.desk), ...this.part.list('icons')], { hint: 'Bild auf Knöpfen und in Listen. Eigene Bilder nimmst du unter „Dateien“ auf.', ...o }); }
  private picture(path: Path, label: string, list: () => readonly PickItem[], o: More): Field {
    const get = () => String(at(this.card(), path) ?? ''), set = this.ro ? undefined : (v: string) => this.write(label, (c) => setAt(c, path, v), path);
    return { kind: 'custom', ...this.base(path, label, o), make: () => { const img = h('span.fg-glyph'), known = () => { const l = list(), v = get(); return v && !l.some((x) => x.value === v) ? [{ value: v, label: 'Zeichen der Vorlage' }, ...l] : l; }, p = pickInput({ items: known, get, set, label }), refresh = () => { p.refresh(); img.innerHTML = get() ? this.part.icon(get(), String(this.card().element ?? '') || undefined) : ''; }; refresh(); return { el: h('span.ed-row', img, p.el), refresh }; } };
  }
  /** Fundstücke einer Waffenart: Dort stehen Aussehen und Werte, danach sucht man zuerst hier. */
  finds(): Field { return { kind: 'custom', key: 'finds', label: 'Aussehen und Werte', group: 'Fundstück', hint: 'Diese Waffe trägt man als Fundstück. Dort stellst du Form, Farben und Werte ein.', make: () => { const el = h('div.ed-row', { style: 'flex-wrap:wrap' }), refresh = () => { const l = this.desk.own('item').filter(([, c]) => c.weapon === this.id); el.replaceChildren(...(l.length ? l.map(([id, c]) => button(`„${nameOfCard(c)}“ gestalten`, () => this.open('item', id), { icon: 'edit' })) : [button('Fundstück anlegen', () => this.open('item', this.fresh('item', { name: nameOfCard(this.card()), slot: 'weapon', weapon: this.id, classId: this.card().classId })), { icon: 'plus', disabled: this.ro })])); }; refresh(); return { el, refresh }; } }; }
  /** Mehrere Einträge einer Liste als Kennzeichen, mit Namen */
  tags(path: Path, label: string, list: ListName, o: More = {}): Field { const items = () => this.part.list(list), nameOf = (id: string) => items().find((x) => x.value === id)?.label ?? id; return { kind: 'tags', ...this.base(path, label, o), suggestions: items().map((x) => x.label), get: () => ((at(this.card(), path) as string[] | undefined) ?? []).map(nameOf), ...(this.ro ? {} : { set: (l: readonly string[]) => this.write(label, (c) => { const ids = l.map((n) => { const e = items().find((x) => x.label === n || x.value === n); return e?.value ?? ''; }).filter(Boolean); setAt(c, path, ids.length ? [...new Set(ids)] : undefined); }, path) }) }; }
  words(path: Path, label: string, o: More = {}): Field { return { kind: 'text', ...this.base(path, label, o), get: () => ((at(this.card(), path) as string[] | undefined) ?? []).join(' '), ...(this.ro ? {} : { set: (v: string) => this.write(label, (c) => setAt(c, path, v.split(/[\s,]+/).filter(Boolean)), path) }) }; }
}
/** Eingeführte Dateien des Projekts nach Art */
export function ownFiles(desk: Desk, kind: 'image' | 'sound' | 'model'): PickItem[] { const files = (desk.sections().assets as { files?: Record<string, { name: string; kind: string }> } | undefined)?.files ?? {}; return Object.entries(files).filter(([, f]) => f.kind === kind).map(([id, f]) => ({ value: `asset:${id}`, label: f.name, group: 'Eigene Dateien' })); }
const ownImages = (desk: Desk) => ownFiles(desk, 'image');
export const ownClips = (desk: Desk): PickItem[] => Object.entries((desk.sections().clips as { clips?: Record<string, { name: string; target: { kind: string } }> } | undefined)?.clips ?? {}).filter(([, c]) => c.target.kind === 'figure').map(([id, c]) => ({ value: `own:${id}`, label: c.name, group: 'Eigene Animationen' }));
