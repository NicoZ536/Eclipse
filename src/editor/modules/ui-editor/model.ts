import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { Bus } from '../../core/bus';
import { type InterfaceData, type PartKind, type UiDevice, type UiPart, shape, within } from '../../../pack/shape/interface';
import { SIZES } from '../../shell/viewport';
import { chooseFile } from '../../ui/dom';
import { pictureOf } from '../assets/picture';
import type { AssetItem } from '../assets/transfer';
import type { UiPartApi } from './game';
import { nameOf } from './labels';
import { type Choice, type Reach, type Rung, choices } from './selectors';

export interface Preset { id: string; label: string; size: string; device: 'mouse' | 'touch'; safe: { l: number; r: number; t: number; b: number } | null }
export const DEVICES: readonly Preset[] = [{ id: 'free', label: 'Computer, Fenstergröße', size: 'frei', device: 'mouse', safe: null }, { id: 'desk', label: 'Computer 1920 × 1080', size: 'hd', device: 'mouse', safe: null }, { id: 'laptop', label: 'Kleiner Computer 1366 × 768', size: 'laptopS', device: 'mouse', safe: null }, { id: 'tablet', label: 'Tablet quer', size: 'ipad', device: 'touch', safe: { l: 0, r: 0, t: 24, b: 20 } }, { id: 'phone', label: 'Telefon quer (iPhone 15 Pro)', size: 'iphone', device: 'touch', safe: { l: 59, r: 59, t: 0, b: 21 } }, { id: 'large', label: 'Großes Telefon quer', size: 'large', device: 'touch', safe: { l: 62, r: 62, t: 0, b: 21 } }, { id: 'small', label: 'Kleines Telefon quer', size: 'small', device: 'touch', safe: null }];
/** Woran eine Änderung hängt: Regel auf Merkmale oder eigenes Element */
export type Target = { part: string } | { sel: string };

/** Stand des UI-Editors: gewähltes Element, Reichweite der Änderung, Gerät. Elemente werden im Spiel laufend neu gebaut; wiedergefunden werden sie über ihre Merkmale. */
export class UiModel {
  readonly section: Section<InterfaceData>; readonly bus = new Bus<{ select: void; data: void; mode: boolean; tree: void }>(); el: HTMLElement | null = null; options: Choice[] = []; reach: Reach = 'one'; only: UiDevice | undefined; preset: Preset = DEVICES[0]!; private on_ = false; private rung: string | null = null;
  /** Klassen, die im laufenden Spiel kommen und gehen: Sie zeigen Zustände und taugen nicht als Merkmal */ readonly volatile = new Set<string>(); private spy: MutationObserver | null = null; private treeOwed = false;
  constructor(readonly ctx: Ctx) {
    this.section = ctx.project.section(shape); this.section.watch(() => { this.refind(); this.bus.emit('data', undefined); });
    ctx.game.bus.on('gone', () => { this.spy?.disconnect(); this.spy = null; this.el = null; this.options = []; this.bus.emit('select', undefined); }); ctx.game.bus.on('ready', () => { if (this.on_) this.part.pick(true); this.dress(); if (this.watching) this.watch(); }); ctx.game.bus.on('mode', (m) => { if (m === 'play') this.on = false; });
  }
  get root(): HTMLElement { return this.ctx.game.need().ui; } get part(): UiPartApi { return this.ctx.game.need().part<UiPartApi>('ui-editor'); } get data() { return this.section.data; } get win() { return this.ctx.game.need().window; } get ready() { return !!this.ctx.game.kit; }
  /** Bildpunkte je rem: Größen werden in rem gespeichert, damit sie auf jedem Gerät mitwachsen */ get rem(): number { return this.ready ? parseFloat(this.win.getComputedStyle(this.win.document.documentElement).fontSize) || 16 : 16; }
  toRem(px: number): string { return Math.abs(px) < 0.01 ? '0px' : `${Number((px / this.rem).toFixed(3))}rem`; }

  // ---- Bearbeiten im Bild
  get on() { return this.on_; } set on(v: boolean) { if (v === this.on_) return; this.on_ = v; /* Abgelegte Bilder gehören jetzt der Oberfläche, nicht der Szene */ if (this.ctx.viewport) this.ctx.viewport.stage.dataset.uiedit = v ? 'on' : 'off'; if (v) { this.ctx.game.mode = 'edit'; this.ctx.selection.set(null); this.ctx.dock.open('viewport'); const vp = this.ctx.viewport; if (vp && !vp.ui) vp.toggleUi(); } if (this.ready) this.part.pick(v); this.bus.emit('mode', v); this.ctx.refreshTools?.(); }
  private watching = false;
  /** Solange das Fenster offen ist, meldet die Oberfläche ihren Umbau. */
  watch(on = true) {
    this.watching = on; this.spy?.disconnect(); this.spy = null; if (!on || !this.ready) return; const w = this.win as Window & typeof globalThis;
    this.spy = new w.MutationObserver((l) => { let tree = false; for (const r of l) { if (r.type === 'childList') tree = true; else { const was = new Set((r.oldValue ?? '').split(/\s+/)), now = (r.target as Element).classList; for (const c of now) if (c && !was.has(c)) this.note(c); for (const c of was) if (c && !now.contains(c)) this.note(c); } } if (tree) { if (this.el && !this.el.isConnected) this.refind(); if (!this.treeOwed) { this.treeOwed = true; setTimeout(() => { this.treeOwed = false; this.bus.emit('tree', undefined); }, 300); } } });
    this.spy.observe(this.root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  }
  private note(c: string) { if (this.volatile.size < 400) this.volatile.add(c); }

  // ---- Auswahl
  rungOf(e: Element): Rung { const kids = e.parentElement ? [...e.parentElement.children] : [e], data: Record<string, string> = {}; for (const [k, v] of Object.entries((e as HTMLElement).dataset ?? {})) if (v) data[k] = v; return { tag: e.tagName.toLowerCase(), classes: [...e.classList], data, nth: kids.indexOf(e) + 1, of: kids.length }; }
  path(e: Element): Element[] { const out: Element[] = []; for (let n: Element | null = e; n && n !== this.root; n = n.parentElement) out.push(n); return out; }
  count = (sel: string): number => { try { return this.root.querySelectorAll(within(sel)).length; } catch { return 0; } };
  all(sel: string): HTMLElement[] { try { return [...this.root.querySelectorAll<HTMLElement>(within(sel))]; } catch { return []; } }
  choicesFor(e: Element): Choice[] { return choices(this.path(e).map((x) => this.rungOf(x)), this.count, this.volatile); }
  select(e: HTMLElement | null) { if (e === this.root) e = null; if (e?.closest('svg') && e.tagName.toLowerCase() !== 'svg') e = e.closest('svg') as unknown as HTMLElement; this.el = e; this.options = e ? this.choicesFor(e) : []; this.rung = this.options[0]?.sel ?? null; if (!this.options.some((o) => o.reach === this.reach)) this.reach = 'one'; this.bus.emit('select', undefined); }
  selectBy(sel: string) { const e = this.all(sel).find((x) => x.offsetWidth || x.getClientRects().length) ?? this.all(sel)[0]; if (e) { this.select(e); return true; } this.ctx.dialogs.toast('Das ist gerade nicht im Bild. Rufe den passenden Bildschirm auf.'); return false; }
  private refind() { if (!this.rung || !this.ready || this.el?.isConnected) return; const e = this.all(this.rung)[0] ?? null; if (e !== this.el) { this.el = e; this.bus.emit('select', undefined); } }
  get choice(): Choice | null { return this.options.find((o) => o.reach === this.reach) ?? this.options[0] ?? null; }
  /** Kennung des eigenen Elements, falls eines gewählt ist */ get own(): string | null { const id = this.el?.closest<HTMLElement>('[data-pack]')?.dataset.pack; return id && this.el?.dataset.pack === id && this.data.parts[id] ? id : null; }
  get target(): Target | null { const own = this.own; if (own) return { part: own }; const c = this.choice; return c ? { sel: c.sel } : null; } get label(): string { const own = this.own; return own ? this.data.parts[own]!.name : this.el ? nameOf(this.el) : ''; }
  /** Alle Elemente, die die nächste Änderung trifft */ get reached(): HTMLElement[] { const t = this.target; return !t ? [] : 'part' in t ? (this.el ? [this.el] : []) : this.all(t.sel); }

  // ---- Ändern
  ruleId(sel: string, on = this.only): string | null { return Object.entries(this.data.rules).find(([, r]) => r.sel === sel && r.on === on)?.[0] ?? null; }
  /** Angaben, die an diesem Ziel schon gesetzt sind */ css(t = this.target): Readonly<Record<string, string>> { if (!t) return {}; if ('part' in t) return this.data.parts[t.part]?.css ?? {}; const id = this.ruleId(t.sel); return id ? this.data.rules[id]!.css : {}; }
  put(values: Record<string, string | undefined>, label: string, merge?: string, t = this.target, name = this.label) {
    if (!t) return; const id = 'sel' in t ? this.ruleId(t.sel) ?? newId() : ''; this.section.edit(`${name}: ${label}`, (d) => { const at = 'part' in t ? d.parts[t.part]!.css : (d.rules[id] ??= { name, sel: t.sel, css: {}, ...(this.only ? { on: this.only } : {}) }).css; for (const [k, v] of Object.entries(values)) if (v === undefined || v === '') delete at[k]; else at[k] = v; if ('sel' in t && !Object.keys(at).length) delete d.rules[id]; }, merge && `${'part' in t ? t.part : t.sel}/${this.only ?? ''}/${merge}`);
  }
  /** Eigenes Element löschen oder ein Element des Spiels ausblenden */
  remove() { const own = this.own; if (own) { const n = this.data.parts[own]!.name; this.section.edit(`${n} löschen`, (d) => { delete d.parts[own]; }); this.select(null); return; } if (!this.el) return; this.put({ display: 'none' }, 'entfernen'); this.ctx.dialogs.toast('Entfernt. Unter „Änderungen“ oder mit Strg+Z kommt es zurück.'); }
  /** Fläche, in die Neues gehört: die gewählte, sonst die Spielanzeige, sonst die ganze Oberfläche */
  container(): { sel: string; free: boolean } { const e = this.el?.closest('[data-pack]') ? null : this.el, box = e ? (/^(button|svg|img|input|canvas|p|h\d|span|b|i|small)$/i.test(e.tagName) || !e.childElementCount ? e.parentElement : e) : null; if (box && box !== this.root) return { sel: this.choicesFor(box)[0]!.sel, free: /(^|\s)(hud|layer|hud-world)(\s|$)/.test(box.className) }; if (this.all('.hud').length) return { sel: '.hud', free: true }; const s = this.root.querySelector<HTMLElement>('[data-screen]'); return s ? { sel: `[data-screen="${s.dataset.screen}"]`, free: true } : { sel: '#ui', free: true }; }
  insert(kind: PartKind, more: Partial<UiPart> = {}) {
    const id = newId(), { sel, free } = this.container(), n = Object.keys(this.data.parts).length + 1, name: Record<PartKind, string> = { text: 'Text', image: 'Bild', button: 'Knopf', bar: 'Balken', copy: 'Kopie' };
    const css: Record<string, string> = { ...(free ? { position: 'absolute', left: '50%', top: '38%', 'z-index': '5' } : {}), ...(kind === 'image' ? { width: '6rem', height: '6rem' } : kind === 'bar' ? { width: '12rem', height: '1.2rem', color: '#a63d4c' } : {}) }, p: UiPart = { name: `${name[kind]} ${n}`, kind, into: sel, css, ...(kind === 'text' ? { text: 'Neuer Text' } : kind === 'button' ? { text: 'Gepäck', action: 'panel:inventory' } : kind === 'bar' ? { value: 'hp', text: '{wert}' } : {}), ...more };
    this.section.edit(`${p.name} einfügen`, (d) => { d.parts[id] = p; }); setTimeout(() => { const e = this.all(`[data-pack="${id}"]`)[0]; if (e) this.select(e); else this.ctx.dialogs.toast('Eingefügt; zu sehen, sobald seine Fläche wieder im Bild ist.'); }, 40); if (!this.on) this.on = true; return id;
  }
  duplicate() { const own = this.own; if (own && this.data.parts[own]!.kind !== 'copy') { const p = structuredClone(this.data.parts[own]!); this.insert(p.kind, { ...p, name: `${p.name} (Kopie)`, css: { ...p.css, translate: shift(p.css.translate, 1) } }); return; } const e = this.el; if (!e || !e.parentElement) return; const box = e.parentElement === this.root ? '#ui' : this.choicesFor(e.parentElement)[0]!.sel, r = e.getBoundingClientRect(), free = this.win.getComputedStyle(e).position === 'absolute' || this.win.getComputedStyle(e).position === 'fixed'; this.insert('copy', { of: this.options[0]!.sel, into: box, name: `${this.label} (Kopie)`, css: free ? { translate: `${this.toRem(Math.min(24, r.width / 4))} ${this.toRem(16)}` } : {} }); }

  // ---- Reihenfolge
  /** Setzt ein Element an Stelle `to` unter seinen Geschwistern. Ohne Reihe oder Raster wird die Fläche zur Spalte. */
  reorder(e: HTMLElement, to: number): boolean {
    const box = e.parentElement; if (!box || box === this.root) return false; const kids = this.siblings(e), from = kids.indexOf(e); to = Math.max(0, Math.min(kids.length - 1, to)); if (to === from || kids.length < 2) return false; if (kids.length > 60) { this.ctx.dialogs.toast('Diese Liste ist zu lang, um sie von Hand zu ordnen.', 'bad'); return false; } const st = this.win.getComputedStyle(box), line = /flex|grid/.test(st.display); kids.splice(to, 0, ...kids.splice(from, 1)); const name = nameOf(e);
    this.ctx.history.batch(`${name}: Reihenfolge`, () => { if (!line) this.put({ display: 'flex', 'flex-direction': 'column' }, 'als Spalte anordnen', undefined, this.targetOf(box as HTMLElement), nameOf(box)); kids.forEach((k, i) => this.put({ order: String(i + 1) }, 'Reihenfolge', undefined, this.targetOf(k), nameOf(k))); }, 'interface'); if (!line) this.ctx.dialogs.toast('Die Fläche wurde dafür zur Spalte.'); return true;
  }
  siblings(e: HTMLElement): HTMLElement[] { const l = [...(e.parentElement?.children ?? [])] as HTMLElement[], o = new Map(l.map((k, i) => [k, (parseInt(this.win.getComputedStyle(k).order, 10) || 0) * 1000 + i])); return l.sort((a, b) => o.get(a)! - o.get(b)!); }
  targetOf(e: HTMLElement): Target { const id = e.dataset.pack; return id && this.data.parts[id] ? { part: id } : { sel: this.choicesFor(e)[0]!.sel }; }

  // ---- Gerät und Bildschirme
  setPreset(id: string) { this.preset = DEVICES.find((d) => d.id === id) ?? DEVICES[0]!; const vp = this.ctx.viewport; if (vp && this.preset.size in SIZES) { vp.size = this.preset.size; vp.fit(); } this.dress(); this.bus.emit('select', undefined); }
  private dress() { if (!this.ready) return; if (this.preset.id !== 'free' || this.dressed) { this.part.device(this.preset.device); this.part.safe(this.preset.safe); this.dressed = this.preset.id !== 'free'; } } private dressed = false;
  async show(id: string) { await this.part.show(id); const panel = this.root.querySelector<HTMLElement>('[data-dialog],[data-panel]'); if (panel) this.select(panel); else this.select(null); this.bus.emit('tree', undefined); }

  /** Bild aus „Dateien“: auf ein gewähltes eigenes Bild gezogen ersetzt es dieses, sonst entsteht ein neues, mitten an der Stelle `at` des Spielbilds */
  async take(i: AssetItem, at?: { x: number; y: number }): Promise<void> { const id = await this.image(await pictureOf(this.ctx, i)); if (!id) return; const own = this.own; if (own && this.data.parts[own]?.kind === 'image') this.section.edit(`${this.data.parts[own]!.name}: Bild`, (d) => { d.parts[own]!.image = id; }); else { const { sel, free } = this.container(), r = free && at ? this.all(sel)[0]?.getBoundingClientRect() : undefined, pct = (v: number, of: number) => `${Math.round((v / Math.max(1, of)) * 1000) / 10}%`; this.insert('image', { image: id, name: i.name.slice(0, 60) || 'Bild', ...(r && at ? { css: { position: 'absolute', left: `calc(${pct(at.x - r.left, r.width)} - 3rem)`, top: `calc(${pct(at.y - r.top, r.height)} - 3rem)`, 'z-index': '5', width: '6rem', height: '6rem' } } : {}) }); } }
  async image(file?: File): Promise<string | null> {
    const f = file ?? await chooseFile('image/png,image/jpeg,image/webp'); if (!f) return null; let b: ImageBitmap; try { b = await createImageBitmap(f); } catch { this.ctx.dialogs.toast('Diese Datei ist kein lesbares Bild. Es gehen PNG, JPEG und WebP.', 'bad'); return null; }
    const k = Math.min(1, 1024 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); const webp = c.toDataURL('image/webp', 0.9), url = webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'); if (url.length > 1_900_000) { this.ctx.dialogs.toast('Dieses Bild ist zu groß.', 'bad'); return null; }
    const same = Object.entries(this.data.images).find(([, i]) => i.url === url)?.[0]; if (same) return same; const id = newId(); this.section.edit(`Bild „${f.name}“ hinzufügen`, (d) => { d.images[id] = { name: f.name.replace(/\.\w+$/, '').slice(0, 80) || 'Bild', url, w: c.width, h: c.height }; }); return id;
  }
}
let last = 0; /** Kurze Kennung, auch bei mehreren im selben Augenblick eindeutig */ export const newId = (): string => { last = Math.max(last + 1, Date.now()); return last.toString(36); };
const shift = (v: string | undefined, by: number) => { const [x = '0px', y = '0px'] = (v ?? '').split(' ').filter(Boolean); return `calc(${x} + ${by}rem) calc(${y} + ${by}rem)`; };
