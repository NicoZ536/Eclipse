import { type SoundEdit, type SoundsData, assetId, isAssetRef } from '../../../pack/shape/sounds';
import { Bus } from '../../core/bus';
import type { Section } from '../../core/project';
import type { Ctx } from '../../core/module';
import { type Dir, directory } from '../assets/directory';
import { type AssetStore, assetStore } from '../assets/store';
import type { AudioPart, SoundItem } from './game';
import { PEOPLE, groupOf, titleOf } from './names';
import { soundSection } from './section';

export interface SoundRow extends SoundItem { title: string; group: string; find: string; trigger: string }
export type Tab = 'sounds' | 'mixer' | 'heard' | 'log' | 'music' | 'rooms' | 'hints';
const hubs = new WeakMap<Ctx, Hub>();
/** Ein Klangverzeichnis je Editor: Audio, Animation und Cutscene nennen Klänge damit gleich. */ export function hubOf(ctx: Ctx): Hub { let x = hubs.get(ctx); if (!x) hubs.set(ctx, (x = new Hub(ctx))); return x; }
/** Gemeinsamer Stand aller Reiter des Audio-Fensters */
export class Hub {
  readonly bus = new Bus<{ select: string | null; rows: void; tab: Tab; edit: void }>(); readonly section: Section<SoundsData>; readonly store: AssetStore; rows: SoundRow[] = []; dir: Dir | null = null; selected: string | null = null; /** stumm und solo je Bus, nur zum Prüfen */ readonly mute = new Set<string>(); readonly solo = new Set<string>(); private byId = new Map<string, SoundRow>(); private loading = false;
  constructor(readonly ctx: Ctx) { this.section = soundSection(ctx); this.store = assetStore(ctx); ctx.game.bus.on('ready', () => { this.trial(); this.read(); }); this.section.watch(() => { this.read(); this.bus.emit('edit', undefined); }); /* Eigene Bosse und Gebiete bringen eigene Klänge mit und können umbenannt werden */ let due = 0; ctx.project.bus.on('section', (e) => { if (!this.loading || !['creatures', 'regions'].includes(e.id)) return; clearTimeout(due); due = window.setTimeout(() => this.read(), 300); }); }
  get part(): AudioPart | null { try { return this.ctx.game.kit?.part<AudioPart>('audio') ?? null; } catch { return null; } }
  need(): AudioPart { return this.ctx.game.need().part<AudioPart>('audio'); }
  /** Beim ersten Öffnen: Verzeichnis und Klangliste */
  async start() { if (this.loading) return; this.loading = true; try { this.dir = await directory(); } catch (e) { this.ctx.log('error', `Das Dateiverzeichnis fehlt: ${e instanceof Error ? e.message : e}`); } this.read(); }
  name = (id: string): string | undefined => { const c = this.ctx.game.kit?.catalog, find = (l: readonly { id: string; name: string }[] | undefined) => l?.find((x) => x.id === id)?.name; const own = (sec: string, part: string) => id.startsWith('x_') ? (this.ctx.project.raw<Record<string, Record<string, { name?: string }> | undefined>>(sec)?.[part]?.[id]?.name) : undefined; return PEOPLE[id] ?? own('regions', 'own') ?? own('creatures', 'made') ?? find(c?.regions) ?? find(c?.classes) ?? find(c?.enemies) ?? find(c?.companions) ?? find(c?.summons); };
  private read() { const p = this.part; if (!p || !this.loading) return; this.rows = p.list().map((s) => { const t = this.dir?.text(s.id), title = titleOf(s, p.nameOf(s.id) ?? t?.[0], this.name), group = groupOf(s, this.name); return { ...s, title, group, trigger: t?.[1] ?? '', find: `${s.id} ${title} ${group} ${t?.[1] ?? ''}`.toLowerCase() }; }); this.byId = new Map(this.rows.map((r) => [r.id, r])); p.looks.title = this.title.bind(this); this.bus.emit('rows', undefined); }
  row(id: string): SoundRow | undefined { return this.byId.get(id); }
  title(id: string): string { return this.row(id)?.title ?? id; }
  edit(id: string): Readonly<SoundEdit> { return this.section.data.sounds[id] ?? {}; }
  select(id: string | null, show = false) { this.selected = id; this.bus.emit('select', id); if (show) this.bus.emit('tab', 'sounds'); }
  /** Adresse einer Fassung: Datei des Spiels, ausgetauschte oder eingeführte */
  url(file: string): string | undefined { const own = file.startsWith('eigen/') ? file.slice(6) : isAssetRef(file) ? assetId(file) : null; if (own) return this.store.url(own); const swap = this.store.section.data.swaps[`public/audio/${file}`]; if (swap) return isAssetRef(swap) ? this.store.url(assetId(swap)) : new URL(swap.replace(/^public\//, ''), document.baseURI).href; return new URL(`audio/${file.replace(/#.*$/, '')}`, document.baseURI).href; }
  /** Anzeigename einer Datei */ fileName(file: string): string { const own = file.startsWith('eigen/') ? file.slice(6) : isAssetRef(file) ? assetId(file) : null; return own ? this.store.files[own]?.name ?? 'eigene Datei' : file.slice(file.lastIndexOf('/') + 1).replace(/#.*$/, ''); }
  play(id: string, o: Parameters<AudioPart['play']>[1] = {}) { this.need().play(id, o).catch((e) => this.ctx.log('error', e.message)); }
  toggle(id: string, o: Parameters<AudioPart['play']>[1] = {}) { const p = this.part?.preview(); if (p?.id === id) this.need().stop(); else this.play(id, o); }
  /** Stumm und solo an die Klangausgabe geben */ trial() { const g: Record<string, number> = {}; for (const b of ['own', 'danger', 'boss', 'foe', 'ally', 'world', 'air', 'ui', 'score', 'music', 'voice', 'hall']) g[b] = this.mute.has(b) || (this.solo.size > 0 && !this.solo.has(b)) ? 0 : 1; this.part?.trial(g); }
}
