import type { AssetsData } from '../../../pack/shape/assets';
import { neededFiles } from '../../../pack/shape/assets';
import { type ControlsData, shape as controlsShape } from '../../../pack/shape/controls';
import { type Card, type GameData, type Level, type Thing, shape as gameShape } from '../../../pack/shape/game';
import { compileCard } from '../../../pack/shape/game/cards';
import { type Menu, type MenusData, shape as menusShape } from '../../../pack/shape/menus';
import { type Script, type ScriptsData, checkScript } from '../../../pack/shape/scripts';
import { type TextsData, shape as textsShape } from '../../../pack/shape/texts';
import { Bus } from '../../core/bus';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { assetStore } from '../assets/store';
import type { OwnPack } from '../../../pack/view/game/pack';
import type { Workshop } from './game/werkstatt';

let nr = 0; /** Kennung, auch bei mehreren im selben Augenblick eindeutig */ export const freshId = (p: string): string => `${p}${Date.now().toString(36)}${(nr = (nr + 1) % 1296).toString(36)}`;
/** Fenster, die auch in einem eigenen Spiel ihren Sinn haben. Alles andere gehört zu Eclipse und ist dort nicht zu sehen. */
export const OWN_PANELS: ReadonlySet<string> = new Set(['start', 'game', 'game.thing', 'game.rules', 'game.menus', 'game.controls', 'game.texts', 'game.export', 'scripting', 'assets', 'history', 'console', 'settings', 'release']);

/** Gemeinsamer Stand der Fenster für Spielrahmen, Oberfläche, Steuerung, Texte und Ausgabe */
export class Desk {
  readonly game: Section<GameData>; readonly menus: Section<MenusData>; readonly controls: Section<ControlsData>; readonly texts: Section<TextsData>;
  readonly bus = new Bus<{ /** irgendein Abschnitt hat sich geändert */ data: void; /** Auswahl im Spielfeld oder Ding */ pick: void; /** eigenes Spiel ↔ Eclipse */ kind: boolean; /** zeigt den Kopf des Spiels */ head: void }>();
  /** Holt die innere Seite, die sonst erst mit dem Spielfeld entsteht (./index) */ open: () => Promise<Workshop> = () => Promise.reject(new Error('Die Werkstatt fehlt.')); /** Gibt das Spiel aus, sobald das Fenster dafür offen ist (./export) */ export: (() => Promise<void>) | null = null; /** Spielt oder bearbeitet (./field) */ play: ((how: 'edit' | 'level' | 'game') => Promise<void>) | null = null;
  level = ''; picked: readonly string[] = []; /** gewähltes Ding */ thing = ''; menu = ''; block: string | null = null; /** Innere Seite der Werkstatt, sobald eines ihrer Fenster offen war */ shop: Workshop | null = null; /** zweite innere Seite für den Fensterbaukasten */ shop2: Workshop | null = null; private was = false;
  constructor(readonly ctx: Ctx) {
    const { project } = ctx; this.game = project.section(gameShape); this.menus = project.section(menusShape); this.controls = project.section(controlsShape); this.texts = project.section(textsShape);
    project.bus.on('section', () => { this.settle(); this.bus.emit('data', undefined); });
  }
  get own(): boolean { return this.game.data.kind === 'own'; }
  private settle() { const g = this.game.data; if (!g.levels.some((l) => l.id === this.level)) { this.level = g.levels[0]?.id ?? ''; this.picked = []; } if (!g.things.some((t) => t.id === this.thing)) this.thing = ''; const m = this.menus.data.menus; if (!m.some((x) => x.id === this.menu)) { this.menu = m[0]?.id ?? ''; this.block = null; } if (this.own !== this.was) { this.was = this.own; this.bus.emit('kind', this.own); } }
  get lv(): Level | undefined { return this.game.data.levels.find((l) => l.id === this.level); } get th(): Thing | undefined { return this.game.data.things.find((t) => t.id === this.thing); } get mn(): Menu | undefined { return this.menus.data.menus.find((m) => m.id === this.menu); }
  /** Ändert das offene Spielfeld */ editLevel(label: string, fn: (l: Level) => void, merge?: string) { const { level } = this; this.game.edit(label, (d) => { const l = d.levels.find((x) => x.id === level); if (l) fn(l); }, merge && `${level}/${merge}`); }
  editThing(label: string, fn: (t: Thing) => void, merge?: string, id = this.thing) { this.game.edit(label, (d) => { const t = d.things.find((x) => x.id === id); if (t) fn(t); }, merge && `${id}/${merge}`); }
  pick(ids: readonly string[]) { this.picked = ids; const i = this.lv?.items.find((x) => x.id === ids[0]); if (i) this.thing = i.thing; this.shop?.select(ids); this.bus.emit('pick', undefined); }
  sections(): Record<string, unknown> { const s = this.ctx.project.toJSON().sections; for (const x of [this.game, this.menus, this.controls, this.texts]) s[x.def.id] = structuredClone(x.data); return s; }
  get scripts(): readonly Script[] { return (this.ctx.project.toJSON().sections.scripts as ScriptsData | undefined)?.scripts ?? []; }

  // ---- Karten
  /** Macht aus einer Karte eine eigene Blaupause. Die Karte bleibt stehen und lässt sich jederzeit wiederherstellen. */
  adapt(c: Card, thing?: Thing): void {
    const s = compileCard(c, thing); if (!s) return; const id = freshId('s'), own = checkScript({ ...structuredClone(s), id, name: s.name, on: true }), { history, project } = this.ctx;
    history.batch(`„${s.name}“ als Blaupause anpassen`, () => { project.edit('scripts', 'Blaupause anlegen', (d) => { const l = d as ScriptsData; (l.scripts ??= []).push(own); }); this.editCard(c, thing, `„${s.name}“ übernehmen`, (x) => { x.on = false; x.own = id; }); }, 'game'); void this.ctx.commands.run('script.open', id).catch((e: Error) => this.ctx.log('error', e.message));
  }
  restore(c: Card, thing?: Thing): void { const { history, project } = this.ctx; history.batch('Karte wiederherstellen', () => { if (c.own) project.edit('scripts', 'Blaupause entfernen', (d) => { const l = d as ScriptsData; l.scripts = l.scripts.filter((s) => s.id !== c.own); }); this.editCard(c, thing, 'Karte wiederherstellen', (x) => { x.on = true; delete x.own; }); }, 'game'); }
  editCard(c: Card, thing: Thing | undefined, label: string, fn: (c: Card) => void, merge?: string) { this.game.edit(label, (d) => { const l = thing ? d.things.find((t) => t.id === thing.id)?.cards : d.cards, x = l?.find((y) => y.id === c.id); if (x) fn(x); }, merge && `${thing?.id ?? 'spiel'}/${c.id}/${merge}`); }

  // ---- Paket
  /** Alles, was das Spiel zum Laufen braucht, samt eingeführten Dateien. `missing` nennt, was fehlt. */
  async pack(): Promise<{ pack: OwnPack; missing: string[] }> {
    const s = this.sections(), { game, menus, controls, texts } = this, assets = s.assets as AssetsData | undefined, files: OwnPack['files'] = {}, missing: string[] = [], used = { game: s.game, menus: s.menus, scripts: s.scripts }, need = neededFiles({ ...used, ...(assets ? { assets: { files: assets.files, swaps: {} } } : {}) }); for (const m of need.missing) missing.push(m.id);
    for (const f of need.files) { const had = this.bytes.get(f.id); if (had) { files[f.id] = had; continue; } try { const b = await assetStore(this.ctx).bytes(f.id); let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode(...b.subarray(i, i + 0x8000)); const o = { name: f.entry.name, mime: f.entry.mime, data: btoa(t) }; this.bytes.set(f.id, o); files[f.id] = o; } catch { missing.push(f.entry.name); } }
    return { missing, pack: { game: structuredClone(game.data) as GameData, menus: structuredClone(menus.data) as MenusData, controls: structuredClone(controls.data) as ControlsData, texts: structuredClone(texts.data) as TextsData, scripts: (s.scripts as ScriptsData | undefined) ?? { scripts: [] }, files } };
  }
  private bytes = new Map<string, OwnPack['files'][string]>();
}
