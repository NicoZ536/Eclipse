import { spoken } from '../audio/choices';
import { hubOf } from '../audio/hub';
import { type CampaignData, shape as campaign } from '../../../pack/shape/campaign';
import { type DialogueData, shape as dialogue } from '../../../pack/shape/dialogue';
import { type QuestsData, shape as quests } from '../../../pack/shape/quests';
import { type RegionsData, shape as regions } from '../../../pack/shape/regions';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import type { PickItem } from '../../ui/picker';
import type { ScenePart } from '../scene/game';
import type { StoryPart } from './game';

/** Gemeinsamer Tisch aller Reiter: die vier Abschnitte, der Spielteil, Namen und Auswahllisten */
export type Tab = 'map' | 'regions' | 'quests' | 'talks' | 'people' | 'shops' | 'papers' | 'home';
interface Scripting { list(id: string): { value: string; label: string }[] }
export class Desk {
  readonly regions: Section<RegionsData>; readonly quests: Section<QuestsData>; readonly dialogue: Section<DialogueData>; readonly campaign: Section<CampaignData>;
  /** Öffnet einen Eintrag in seinem Reiter; setzt das Fenster */ go: (tab: Tab, id?: string) => void = () => {};
  /** Meldet jede Änderung an Inhalt oder Spiel */ readonly ears = new Set<() => void>();
  constructor(readonly ctx: Ctx) {
    this.regions = ctx.project.section(regions); this.quests = ctx.project.section(quests); this.dialogue = ctx.project.section(dialogue); this.campaign = ctx.project.section(campaign); let due = false;
    const told = () => { if (due) return; due = true; queueMicrotask(() => { due = false; for (const f of [...this.ears]) f(); }); }; /* Auch fremde Abschnitte: Ein in der Werkbank umbenannter Gegner oder ein neuer Film steht hier sofort richtig */ ctx.project.bus.on('section', told); hubOf(ctx).bus.on('rows', told); ctx.game.bus.on('ready', told); ctx.game.bus.on('gone', told);
  }
  get ready() { return !!this.ctx.game.kit; }
  get part(): StoryPart { return this.ctx.game.need().part<StoryPart>('story'); }
  /** Alles, worauf die Geschichte verweist: Fehlt hier ein Abschnitt, hält die Prüfung dessen Einträge für gelöscht. */
  get facts(): Record<string, unknown> { const more = ['entities', 'cutscenes', 'creatures', 'classes', 'gear'].map((id) => [id, this.ctx.project.raw(id)]); return { regions: this.regions.data, quests: this.quests.data, dialogue: this.dialogue.data, campaign: this.campaign.data, ...Object.fromEntries(more) }; }
  get scene(): ScenePart { return this.ctx.game.need().part<ScenePart>('scene'); }
  private listOf(id: string): PickItem[] { return spoken(this.ctx, id, this.ctx.game.need().part<Scripting>('scripting').list(id)); }

  // ---- Auswahl
  private plus(own: Record<string, { name?: string; title?: string }>, rest: PickItem[], group = 'Aus dem Spiel'): PickItem[] { const mine = Object.entries(own).map(([value, d]) => ({ value, label: d.name ?? d.title ?? value, group: 'Eigene' })), ids = new Set(mine.map((m) => m.value)); return [...mine, ...rest.filter((r) => !ids.has(r.value)).map((r) => ({ ...r, group: r.group ?? group }))]; }
  items(what: List): PickItem[] {
    if (!this.ready) return []; const p = this.part, none = (label: string): PickItem => ({ value: '', label });
    switch (what) {
      case 'places': return [...p.regions().map((r) => ({ value: r.id, label: r.name, group: r.own ? 'Eigene' : 'Aus dem Spiel' }))]; case 'lands': return this.items('places').filter((r) => r.value !== 'hub'); case 'ownLands': return Object.entries(this.regions.data.own).map(([value, r]) => ({ value, label: r.name }));
      case 'foes': return [...p.lists.foes]; case 'anyFoe': return [none('Jeder Gegner'), ...p.lists.foes]; case 'bosses': return [...p.lists.bosses]; case 'maybeBoss': return [none('Kein Boss'), ...p.lists.bosses];
      case 'quests': return this.plus(this.quests.data.own, p.quests().map((q) => ({ value: q.id, label: q.name, note: q.kindName, group: p.regions().find((r) => r.id === q.chapter)?.name ?? 'Jagden' }))); case 'ownQuests': return Object.entries(this.quests.data.own).map(([value, q]) => ({ value, label: q.name }));
      case 'talks': return this.plus(this.dialogue.data.talks, p.folk().filter((n) => !n.own).flatMap((n) => n.talks.filter((t) => !t.id.startsWith('x_')).map((t) => ({ value: t.id, label: t.title || shortly(t.first), group: n.name })))); case 'ownTalks': return Object.entries(this.dialogue.data.talks).map(([value, t]) => ({ value, label: t.title || value }));
      case 'folk': return p.folk().filter((n) => !n.guarded).map((n) => ({ value: n.id, label: n.name, note: n.role, group: n.own ? 'Eigene' : 'Aus dem Spiel' })); case 'maybeFolk': return [none('Niemand'), ...this.items('folk')]; case 'figures': return p.lists.figures.map((c) => ({ ...c }));
      case 'shops': return Object.entries(this.dialogue.data.shops).map(([value, s]) => ({ value, label: s.name })); case 'maybeShop': return [none('Kein Laden'), ...this.items('shops')];
      case 'films': return [...Object.entries(this.ctx.project.raw<{ films?: Record<string, { name?: string; title?: string }> }>('cutscenes').films ?? {}).filter(([id]) => id.startsWith('x_')).map(([value, f]) => ({ value, label: f.title ?? f.name ?? value, group: 'Eigene' })), ...this.listOf('films').map((c) => ({ ...c, group: 'Aus dem Spiel' }))]; case 'maybeFilm': return [none('Kein Film'), ...this.items('films')];
      case 'classes': return [...p.lists.classes]; case 'grades': return [...p.lists.grades]; case 'rarities': return [...p.lists.rarities]; case 'resources': return [...p.lists.resources]; case 'goods': return [...p.lists.resources, { value: 'potion', label: 'Trank' }, { value: 'xp', label: 'Erfahrung' }]; case 'bases': return [none('Etwas, das zum Helden passt'), ...p.lists.bases];
      case 'elites': return [none('Ohne'), ...this.listOf('elites')]; case 'sounds': return this.listOf('sounds'); case 'music': return [none('Wie im Gebiet'), ...this.listOf('music')];
    }
  }
  /** Legt jemanden oder ein Gespräch nur mit Namen an, für „Neu …“ in einer Auswahl. Alles Weitere steht im Reiter dazu. */
  quick(what: Fresh, name: string): string {
    if (what === 'folk') { const id = this.fresh(name, this.dialogue.data.people), figure = this.items('figures')[0]?.value ?? 'talla'; this.dialogue.edit(`Bewohner „${name}“ anlegen`, (d) => { d.people[id] = { name: name.slice(0, 40), role: 'Neu hier', bye: 'Bis bald.', figure, voice: '', spots: [], talks: [], idle: [{ text: 'Schön, euch zu sehen!' }], shop: '', needs: [] }; }); return id; }
    const id = this.fresh(name, this.dialogue.data.talks); this.dialogue.edit(`Gespräch „${name}“ anlegen`, (d) => { d.talks[id] = { title: name.slice(0, 60), start: 'anfang', steps: { anfang: { text: 'Gut, dass ihr da seid.', options: [{ label: 'Weiter', to: '' }] } } }; }); return id;
  }
  nameOf(what: List, id: string): string { return this.items(what).find((i) => i.value === id)?.label ?? id; }
  /** Freie Kennung zu einem Namen */
  fresh(name: string, taken: object): string {
    const base = `x_${name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 26) || 'neu'}`; let id = base; for (let n = 2; Object.hasOwn(taken, id); n++) id = `${base}_${n}`; return id;
  }
  /** Führt etwas aus und nennt den Grund, wenn es nicht geht */
  try(run: () => unknown): void { try { const r = run(); if (r instanceof Promise) r.catch((e: unknown) => this.sorry(e)); } catch (e) { this.sorry(e); } }
  private sorry(e: unknown) { this.ctx.dialogs.toast(e instanceof Error ? e.message : String(e), 'bad'); }
  /** Zeigt das Spiel, damit man sieht, was geschieht */
  async play(start: () => Promise<unknown> | unknown): Promise<void> { this.ctx.dock.open('viewport'); await start(); this.ctx.game.mode = 'play'; }
  async inScene(): Promise<void> { this.ctx.dock.open('viewport'); const kit = await this.ctx.game.ready(); if (!kit.world) await this.ctx.game.start({ place: 'hub' }); }
}
export type Fresh = 'folk' | 'talks';
export type List = 'places' | 'lands' | 'ownLands' | 'foes' | 'anyFoe' | 'bosses' | 'maybeBoss' | 'quests' | 'ownQuests' | 'talks' | 'ownTalks' | 'folk' | 'maybeFolk' | 'figures' | 'shops' | 'maybeShop' | 'films' | 'maybeFilm' | 'classes' | 'grades' | 'rarities' | 'resources' | 'goods' | 'bases' | 'elites' | 'sounds' | 'music';
export const shortly = (t: string, n = 44) => { const s = t.replace(/\s+/g, ' ').trim(); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
