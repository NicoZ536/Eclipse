import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { Bus } from '../../core/bus';
import { type ImageEntry, type MatEdit, type MaterialsData, CAT_MATERIAL, editFor, isCatMaterial, shape } from '../../../pack/shape/materials';
import { chooseFile } from '../../ui/dom';
import { pictureOf } from '../assets/picture';
import type { AssetItem } from '../assets/transfer';
import type { MatInfo, MaterialsPart, MatRow } from './game';

const IMAGE_SIDE = 1024;
/** Gemeinsamer Stand der Fenster „Material“ und „Shader“: Auswahl, Bestand und Änderungen am Projektabschnitt. */
export class Model {
  readonly section: Section<MaterialsData>; readonly bus = new Bus<{ /** Auswahl oder Bestand */ change: void; /** Inhalt des Abschnitts */ data: void; pick: boolean }>(); key: string | null = null; private rows_: MatRow[] = []; private picking_ = false; private stack: { x: number; y: number; keys: string[]; at: number } | null = null; compare = false;
  constructor(readonly ctx: Ctx) {
    this.section = ctx.project.section(shape); this.section.watch(() => { this.scan(); this.bus.emit('data', undefined); });
    const { game, selection } = ctx; game.on('world', () => setTimeout(() => this.scan(), 400)); game.bus.on('gone', () => { this.rows_ = []; this.picking = false; this.bus.emit('change', undefined); });
    game.bus.on('ready', (k) => { k.view.tools.unshift({ down: (p) => { if (!this.picking_) return false; this.pickAt(p.x, p.y, p.shift); return true; }, up: () => {}, move: () => {} }); this.scan(); });
    selection.bus.on('change', () => { const ref = selection.main; if (!ref || !game.kit || !this.watched()) return; const b = ctx.scene.source(ref)?.bounds?.(ref) ?? null; try { const l = this.part.of(ref, b); if (l[0]) this.select(l[0]); } catch { /* das Objekt ist gerade verschwunden */ } });
  }
  /** Ist eines der Fenster offen? Nur dann folgt die Auswahl. */ watched = (): boolean => this.ctx.dock.isOpen('materials') || this.ctx.dock.isOpen('materials.shader');
  get part(): MaterialsPart { return this.ctx.game.need().part<MaterialsPart>('materials'); } get data() { return this.section.data; } get ready() { return !!this.ctx.game.kit; }
  get rows(): MatRow[] { return this.rows_; }
  /** Bestand der Szene neu lesen; eigene Materialien stehen auch darin, wenn noch nichts sie trägt */
  scan(): void {
    if (!this.ready) return; const l = this.part.rows().filter((r) => r.kind !== 'technik'), have = new Set(l.map((r) => r.key)); for (const [id, o] of Object.entries(this.data.own)) if (!have.has(`eigen.${id}`)) l.push({ key: `eigen.${id}`, label: o.name, kind: 'eigen', meshes: 0, count: 0 }); for (const key of Object.keys(this.data.swaps)) if (!have.has(key) && !key.startsWith('eigen.')) l.push({ key, label: this.nameOf(key), kind: key.split('.')[0] as MatRow['kind'], meshes: 0, count: 0 });
    for (const r of l) this.names.set(r.key, r.label); const sig = JSON.stringify(l); if (sig === this.sig) return; this.sig = sig; this.rows_ = l; this.bus.emit('change', undefined);
  }
  private sig = ''; private names = new Map<string, string>(); nameOf = (key: string): string => (key.endsWith('.*') ? `Alle: ${this.ready ? this.part.kinds[key.slice(0, -2) as never] ?? key : key}` : key.startsWith('eigen.') ? this.data.own[key.slice(6)]?.name ?? key : this.names.get(key) ?? key);
  select(key: string | null) { if (key === this.key) return; this.key = key; this.bus.emit('change', undefined); }
  info(): MatInfo | null { if (!this.key || !this.ready) return null; try { return this.part.info(this.key); } catch (e) { this.ctx.log('warn', `Material „${this.nameOf(this.key)}“: ${e instanceof Error ? e.message : e}`); return null; } }

  // ---- Pipette
  get picking() { return this.picking_; } set picking(on: boolean) { if (on === this.picking_) return; this.picking_ = on; const { game } = this.ctx; if (on) { game.mode = 'edit'; this.ctx.dock.open('viewport'); } const root = game.frame.contentDocument?.documentElement; if (root) root.style.cursor = on ? 'crosshair' : ''; this.bus.emit('pick', on); this.ctx.refreshTools?.(); }
  /** Derselbe Punkt noch einmal: das nächste Material dahinter */
  private pickAt(x: number, y: number, keep: boolean) { const s = this.stack, again = s && Math.hypot(s.x - x, s.y - y) < 5; const keys = again ? s.keys : this.part.pick(x, y), at = again ? (s.at + 1) % s.keys.length : 0; if (!keys.length) { this.ctx.dialogs.toast('Hier ist kein Material.'); return; } this.stack = { x, y, keys, at }; this.select(keys[at]!); if (!this.ctx.dock.isOpen('materials')) this.ctx.dock.open('materials'); if (keys.length > 1 && !again) this.ctx.dialogs.toast(`Noch ${keys.length - 1} dahinter: dieselbe Stelle noch einmal anklicken.`); if (!keep && keys.length < 2) this.picking = false; }

  // ---- Änderungen
  /** Gehört das Material einem der Kater? */ spared = (key: string): boolean => !key.startsWith('eigen.') && isCatMaterial(key);
  edit(key: string, label: string, fn: (e: MatEdit) => void, merge?: string) { if (this.spared(key)) { this.ctx.dialogs.toast(CAT_MATERIAL, 'bad'); return; } this.section.edit(`${this.nameOf(key)}: ${label}`, (d) => { const e = (d.edits[key] ??= {}); fn(e); for (const part of ['look', 'props', 'uniforms', 'textures', 'shaders'] as const) if (e[part] && !Object.keys(e[part]!).length) delete e[part]; if (!Object.keys(e).length) delete d.edits[key]; }, merge && `${key}/${merge}`); }
  /** Setzt einen Wert oder nimmt ihn mit `undefined` zurück. */
  put<P extends 'look' | 'props' | 'uniforms' | 'textures' | 'shaders'>(key: string, part: P, name: string, v: unknown, label: string) { this.edit(key, label, (e) => { const o = ((e[part] as Record<string, unknown> | undefined) ??= {} as never) as Record<string, unknown>; (e as Record<string, unknown>)[part] = o; if (v === undefined) delete o[name]; else o[name] = v; }, `${part}/${name}`); }
  effective(key: string): MatEdit { return editFor(this.data, key) ?? {}; } touched(key: string): boolean { return !!this.data.edits[key]; }
  reset(key: string) { this.section.edit(`${this.nameOf(key)}: zurücksetzen`, (d) => { delete d.edits[key]; delete d.swaps[key]; }); }
  duplicate(key: string): string {
    const id = Date.now().toString(36), own = this.data.own[key.slice(6)]; this.section.edit(`${this.nameOf(key)} verdoppeln`, (d) => { d.own[id] = { name: `${this.nameOf(key)} (Kopie)`, of: own && key.startsWith('eigen.') ? own.of : key }; const e = d.edits[key]; if (e) d.edits[`eigen.${id}`] = structuredClone(e); }); this.select(`eigen.${id}`); return id;
  }
  create(): string { const id = Date.now().toString(36); this.section.edit('Neues Material', (d) => { d.own[id] = { name: `Neues Material ${Object.keys(d.own).length + 1}`, of: '' }; d.edits[`eigen.${id}`] = { props: { color: { c: '#c9a35c', k: 1 } } }; }); this.select(`eigen.${id}`); return id; }
  removeOwn(id: string) { this.section.edit(`${this.nameOf(`eigen.${id}`)} löschen`, (d) => { delete d.own[id]; delete d.edits[`eigen.${id}`]; for (const [k, v] of Object.entries(d.swaps)) if (v === `eigen.${id}`) delete d.swaps[k]; }); this.select(null); }
  /** Warum sich `from` nicht durch `to` ersetzen lässt; null = geht */
  whyNot(from: string, to: string): string | null { if (from === to) return 'Das ist dasselbe Material.'; if (!this.ready) return 'Das Spiel lädt noch.'; const l = this.part.lacks(from, to); if (!l.length) return null; return l[0] === '' ? 'Eines der beiden Materialien ist gerade nicht in der Szene.' : `Das Netz von „${this.nameOf(from)}“ hat nicht, was dieses Material braucht (${l.join(', ')}).`; }
  swap(from: string, to: string | null): boolean { if (this.spared(from)) { this.ctx.dialogs.toast(CAT_MATERIAL, 'bad'); return false; } if (to) { const why = this.whyNot(from, to); if (why) { this.ctx.dialogs.toast(why, 'bad'); return false; } } this.section.edit(to ? `${this.nameOf(from)} durch ${this.nameOf(to)} ersetzen` : `${this.nameOf(from)}: Austausch aufheben`, (d) => { if (to) d.swaps[from] = to; else delete d.swaps[from]; }); return true; }

  // ---- Bilder
  /** `onto`: gleich auf dieses Material legen, als ein einziger Schritt im Verlauf */
  async addImage(file?: File | null, onto?: string): Promise<string | null> {
    if (onto && this.spared(onto)) { this.ctx.dialogs.toast(CAT_MATERIAL, 'bad'); return null; } const f = file ?? (await chooseFile('image/png,image/jpeg,image/webp')); if (!f) return null; let bmp: ImageBitmap; try { bmp = await createImageBitmap(f); } catch { this.ctx.dialogs.toast('Diese Datei ist kein lesbares Bild. Es gehen PNG, JPEG und WebP.', 'bad'); return null; }
    const k = Math.min(1, IMAGE_SIDE / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); let url = c.toDataURL('image/webp', 0.9); if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
    if (url.length > 2_900_000) { this.ctx.dialogs.toast('Dieses Bild ist zu groß. Verkleinere es auf höchstens 1024 Punkte Kantenlänge.', 'bad'); return null; } const same = Object.entries(this.data.images).find(([, i]) => i.url === url)?.[0]; if (same) { if (onto) this.lay(onto, same); return same; } const id = `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, e: ImageEntry = { name: f.name.replace(/\.\w+$/, '').slice(0, 80) || 'Bild', url, w: c.width, h: c.height };
    const keep = () => this.section.edit(`Bild „${e.name}“ hinzufügen`, (d) => { d.images[id] = e; }); if (onto) this.ctx.history.batch(`Bild „${e.name}“ auflegen`, () => { keep(); this.lay(onto, id); }, 'materials'); else keep(); if (k < 1) this.ctx.dialogs.toast(`„${e.name}“ auf ${c.width} × ${c.height} Punkte verkleinert`); return id;
  }
  /** Legt ein Bild auf ein Material */ lay(key: string, img: string) { this.edit(key, 'Bild auflegen', (e) => { e.overlay = { size: 2, k: 1, mode: 'multiply', ...e.overlay, tex: { img } }; }); }
  /** Holt Gezogenes aus „Dateien“ ins Projekt */ async take(i: AssetItem, onto?: string): Promise<string | null> { return this.addImage(await pictureOf(this.ctx, i), onto); }
  /** Wo wird ein Bild benutzt? */ usesOf(id: string): string[] { return Object.entries(this.data.edits).filter(([, e]) => (e.overlay && 'img' in e.overlay.tex && e.overlay.tex.img === id) || Object.values(e.textures ?? {}).some((t) => 'img' in t && t.img === id)).map(([k]) => this.nameOf(k)); }
  removeImage(id: string) { this.section.edit(`Bild „${this.data.images[id]?.name}“ löschen`, (d) => { delete d.images[id]; for (const [k, e] of Object.entries(d.edits)) { if (e.overlay && 'img' in e.overlay.tex && e.overlay.tex.img === id) delete e.overlay; for (const [n, t] of Object.entries(e.textures ?? {})) if ('img' in t && t.img === id) delete e.textures![n]; if (e.textures && !Object.keys(e.textures).length) delete e.textures; if (!Object.keys(e).length) delete d.edits[k]; } }); }
  /** Vorher und Nachher: nimmt alle Änderungen aus dem Bild, solange es gehalten wird */
  setCompare(on: boolean) { if (this.compare === on || !this.ready) return; this.compare = on; this.part.live.bypass = on; this.bus.emit('change', undefined); }
}
