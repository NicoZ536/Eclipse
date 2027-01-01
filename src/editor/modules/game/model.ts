import type { AssetsData } from '../../../pack/shape/assets';
import { neededFiles } from '../../../pack/shape/assets';
import { type ControlsData, shape as controlsShape } from '../../../pack/shape/controls';
import { BUILT_IN, type Card, GAME_LIMITS, type GameData, type Level, type Thing, shape as gameShape, validName } from '../../../pack/shape/game';
import { compileCard } from '../../../pack/shape/game/cards';
import { ALONE, type Block, type Menu, type MenusData, block, blocksOf, counter, personCounter, personId, playerButtons, shape as menusShape, winnerLine } from '../../../pack/shape/menus';
import { type Script, type ScriptsData, checkScript } from '../../../pack/shape/scripts';
import { type TextsData, released, shape as textsShape } from '../../../pack/shape/texts';
import { Bus } from '../../core/bus';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { assetStore } from '../assets/store';
import type { OwnPack } from '../../../pack/view/game/pack';
import type { Workshop } from './game/werkstatt';

let nr = 0; /** Kennung, auch bei mehreren im selben Augenblick eindeutig */ export const freshId = (p: string): string => `${p}${Date.now().toString(36)}${(nr = (nr + 1) % 1296).toString(36)}`;
/** Fenster, die auch in einem eigenen Spiel ihren Sinn haben. Alles andere gehört zu Eclipse und ist dort nicht zu sehen. */
export const OWN_PANELS: ReadonlySet<string> = new Set(['start', 'game', 'game.thing', 'game.rules', 'game.menus', 'game.controls', 'game.texts', 'game.motions', 'game.export', 'scripting', 'assets', 'history', 'console', 'settings', 'release']);

/** Befehle, die in einem eigenen Spiel etwas bewirken: für Suche und Kürzel */ export const OWN_COMMANDS = /^(edit\.(undo|redo)|editor\.(search|leave)|project\.|window\.|help\.(start|what)|game\.(new|play|playAll|newScript|export|leave)|script\.|settings\.|assets\.(import|show|refresh)|console\.|release\.)/;

/** Gemeinsamer Stand der Fenster für Spielrahmen, Oberfläche, Steuerung, Texte und Ausgabe */
export class Desk {
  readonly game: Section<GameData>; readonly menus: Section<MenusData>; readonly controls: Section<ControlsData>; readonly texts: Section<TextsData>;
  readonly bus = new Bus<{ /** irgendein Abschnitt hat sich geändert */ data: void; /** Auswahl im Spielfeld oder Ding */ pick: void; /** eigenes Spiel ↔ Eclipse */ kind: boolean; /** zeigt den Kopf des Spiels */ head: void }>();
  /** Holt die innere Seite, die sonst erst mit dem Spielfeld entsteht (./index) */ open: () => Promise<Workshop> = () => Promise.reject(new Error('Die Werkstatt fehlt.')); /** Gibt das Spiel aus, sobald das Fenster dafür offen ist (./export) */ export: (() => Promise<void>) | null = null; /** Spielt oder bearbeitet (./field) */ play: ((how: 'edit' | 'level' | 'game') => Promise<void>) | null = null;
  level = ''; picked: readonly string[] = []; /** gewähltes Ding */ thing = ''; menu = ''; block: string | null = null; /** Innere Seite der Werkstatt, sobald eines ihrer Fenster offen war */ shop: Workshop | null = null; /** zweite innere Seite für den Fensterbaukasten */ shop2: Workshop | null = null; /** dritte für das Fenster „Bewegungen“ */ shop3: Workshop | null = null; /** gewählte Bewegung */ move = ''; /** Zeigt eine Bewegung in ihrem Fenster (./motions) */ showMove: (id: string, who?: string) => void = (id, who) => { this.move = id; this.shownAt = who ?? ''; this.ctx.dock.open('game.motions'); }; /** Figur oder Ding, an dem das Fenster beim Öffnen beginnt */ shownAt = ''; private was = false;
  private get history() { return this.ctx.history; }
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
  /** Ein Ding aus der Liste wählen. Ein gewähltes Exemplar eines anderen Dings gilt dann nicht mehr: Sonst stünde sein Platz unter fremdem Namen. */
  choose(thing: string) { const keep = this.picked.length > 0 && this.picked.every((p) => this.lv?.items.find((i) => i.id === p)?.thing === thing); this.thing = thing; if (keep) this.bus.emit('pick', undefined); else if (this.picked.length) { this.pick([]); } else this.bus.emit('pick', undefined); }
  // ---- Eigene Werte und die Anzeige im Spiel
  valueName(name: string): string { return (BUILT_IN as Record<string, string>)[name] ?? this.game.data.values.find((v) => v.name === name)?.label ?? name; }
  /** Warum dieser Name für einen eigenen Wert nicht geht; null = geht */
  valueFault(text: string): string | null { const name = text.trim().toLowerCase(); return !validName(name) ? 'Buchstaben, Ziffern und Leerzeichen, höchstens 30. Punkte, Leben, Zeit und Runde gibt es schon.' : this.game.data.values.some((x) => x.name === name) ? 'Diesen Wert gibt es schon.' : this.game.data.values.length >= GAME_LIMITS.values ? `Mehr als ${GAME_LIMITS.values} Werte sind nicht möglich.` : null; }
  /** Legt einen eigenen Wert an und gibt seinen Namen zurück; geht es nicht, sagt eine Meldung warum */
  newValue(text: string): string | null { const no = this.valueFault(text); if (no) { this.ctx.dialogs.toast(no, 'bad'); return null; } const label = text.trim(), name = label.toLowerCase(); this.game.edit(`Wert „${label}“ anlegen`, (g) => { g.values.push({ name, label, type: 'number', value: 0, save: false }); }); return name; }
  private get hud(): Menu | undefined { return this.menus.data.menus.find((m) => m.role === 'hud'); }
  /** Nennt die Anzeige im Spiel diesen Wert schon? */
  onScreen(name: string): boolean { const m = this.hud; if (this.game.data.each && (name === 'punkte' || name === 'leben')) name += '1'; return !!m && [...blocksOf(m.root)].some(({ block: b }) => b.value === name || `${b.text ?? ''}\n${b.items ?? ''}`.includes(`{${name}}`)); }
  /** Setzt einen Zähler in die Anzeige, an die erste freie Ecke */
  showValue(name: string): void {
    const label = this.valueName(name), { hud } = this; if (!hud) { this.ctx.dialogs.toast('Dieses Spiel hat kein Fenster „Anzeige“. Lege es unter „Menüs bauen → Neues Fenster“ an.', 'bad'); return; }
    /* Je Person: Der Wert gehört in ihre Felder */ if (this.game.data.each && (name === 'punkte' || name === 'leben')) { this.menus.edit(`„${label}“ je Person anzeigen`, (d) => { const kids = (d.menus.find((m) => m.id === hud.id)!.root.kids ??= []); for (let p = 0; p < this.game.data.players; p++) { const b = kids.find((x) => x.id === personId(p)), t = `${label} {${name}${p + 1}}`; if (b) b.text = `${b.text ?? ''} · ${t}`; else kids.push({ ...personCounter(p, p ? this.game.data.hero.tints[p]! : this.game.data.hero.look.color, { points: name === 'punkte', lives: name === 'leben' }) }); } }); return; }
    this.menus.edit(`„${label}“ anzeigen`, (d) => { const root = d.menus.find((m) => m.id === hud.id)!.root, used = new Set((root.kids ?? []).map((k) => k.style.anchor)), free = (['top-left', 'top-right', 'top', 'bottom-left', 'bottom-right', 'bottom'] as const).find((a) => !used.has(a)) ?? 'top-left', b = counter(`${label}: {${name}}`, free), ids = new Set([...blocksOf(root)].map((x) => x.block.id)); let id = `z_${freshId('b')}`; while (ids.has(id)) id += 'x'; (root.kids ??= []).push({ ...b, id }); }); this.ctx.dialogs.toast(`„${label}“ steht jetzt im Spiel. Aussehen und Platz änderst du unter „Menüs bauen“.`, 'good');
  }
  /** Mitspieler an einem Gerät. Ohne Knopf auf dem Titelbild käme niemand an das Spiel zu zweit, darum entsteht er gleich mit; ebenso die Zeile im Sieg-Fenster, die den Sieger nennt. */
  setPlayers(n: number): void {
    const { history, game, menus } = this, { menus: l } = this.menus.data, title = l.find((m) => m.role === 'title'), won = l.find((m) => m.role === 'won'), has = (m: Menu, fn: (b: Block) => boolean) => [...blocksOf(m.root)].some(({ block: b }) => fn(b)), made: string[] = [];
    history.batch('Spielerzahl', () => {
      game.edit('Spielerzahl', (g) => { g.players = n; if (n < 2) delete g.each; }); if (n < 2) { this.shareScreen(false); return; }
      if (title) for (const w of playerButtons(n)) { if (has(title, (b) => b.task === 'players' && (b.with || '2') === w.with)) continue; made.push(w.text!); menus.edit(`Knopf „${w.text}“`, (d) => { const m = d.menus.find((x) => x.id === title.id)!, all = [...blocksOf(m.root)], at = all.filter(({ block: b }) => b.task === 'players').at(-1) ?? all.find(({ block: b }) => b.task === 'start'), into = at?.up ?? m.root, kids = (into.kids ??= []), b: Block = { ...(at ? structuredClone(at.block) : block('button')), id: freshId('b'), name: w.name, text: w.text, task: 'players', with: w.with, phone: { ...at?.block.phone, ...w.phone } }; delete b.phoneText; kids.splice(at ? kids.indexOf(at.block) + 1 : kids.length, 0, b); }); }
      if (won && !has(won, (b) => !!b.text?.includes('{sieger}'))) menus.edit('Sieger nennen', (d) => { const m = d.menus.find((x) => x.id === won.id)!, first = [...blocksOf(m.root)].find(({ block: b }) => b.kind === 'text'), into = first?.up ?? m.root, kids = (into.kids ??= []), line: Block = { ...winnerLine(), id: freshId('b'), ...(first ? { style: { ...first.block.style, text: 'center' } } : {}) }; if (first && !first.block.show && !first.block.text?.includes('{')) first.block.show = { value: 'sieger', op: 'eq', than: '' }; kids.splice(first ? kids.indexOf(first.block) + 1 : 0, 0, line); });
      if (this.game.data.each) this.shareScreen(true);
    }, 'game'); if (made.length) this.ctx.dialogs.toast(made.length > 1 ? `Auf dem Titelbild stehen jetzt Knöpfe für bis zu ${n} Personen.` : `Auf dem Titelbild steht jetzt der Knopf „${made[0]}“.`, 'good');
  }
  /** Punkte und Leben gemeinsam oder je Person; die Anzeige im Spiel zieht mit */
  setEach(on: boolean): void { this.history.batch('Punkte und Leben', () => { this.game.edit('Punkte und Leben', (g) => { if (on) g.each = true; else delete g.each; }); this.shareScreen(on); }, 'game'); if (on && this.hud) this.ctx.dialogs.toast('In der Anzeige hat jetzt jede Person ihr eigenes Feld. Aussehen und Platz änderst du unter „Menüs bauen“.', 'good'); }
  /** Setzt oder entfernt die Felder je Person. Zähler für alle zeigen sich dann nur noch, wenn einer allein spielt. */
  private shareScreen(on: boolean): void {
    const { hud } = this, { players, cards, hero } = this.game.data; if (!hud) return; const points = [...blocksOf(hud.root)].some(({ block: b }) => /\{punkte\d?\}/.test(b.text ?? ''));
    this.menus.edit(on ? 'Felder je Person' : 'Felder je Person entfernen', (d) => {
      const root = d.menus.find((m) => m.id === hud.id)!.root, kids = (root.kids ??= []), ids = [0, 1, 2, 3].map(personId), had = new Set(kids.map((b) => b.id)); root.kids = kids.filter((b) => { const i = ids.indexOf(b.id); return i < 0 || (on && i < players); });
      for (const { block: b } of blocksOf(root)) { const alone = b.show?.value === ALONE.value && b.show.op === ALONE.op && b.show.than === ALONE.than; if (!on && alone) delete b.show; else if (on && !b.show && /\{(punkte|leben)\}/.test(b.text ?? '')) b.show = { ...ALONE }; }
      if (on) for (let p = 0; p < players; p++) if (!had.has(personId(p))) root.kids!.push(personCounter(p, p ? hero.tints[p]! : hero.look.color, { points, lives: cards.some((c) => c.on && c.card === 'lives') }));
    });
  }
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
  async pack(/** für die Ausgabe: nur freigegebene Sprachen */ out = false): Promise<{ pack: OwnPack; missing: string[] }> {
    const s = this.sections(), { game, menus, controls, texts } = this, assets = s.assets as AssetsData | undefined, files: OwnPack['files'] = {}, missing: string[] = [], used = { game: s.game, menus: s.menus, scripts: s.scripts }, need = neededFiles({ ...used, ...(assets ? { assets: { files: assets.files, swaps: {} } } : {}) }); for (const m of need.missing) missing.push(m.id);
    for (const f of need.files) { const had = this.bytes.get(f.id); if (had) { files[f.id] = had; continue; } try { const b = await assetStore(this.ctx).bytes(f.id); let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode(...b.subarray(i, i + 0x8000)); const o = { name: f.entry.name, mime: f.entry.mime, data: btoa(t) }; this.bytes.set(f.id, o); files[f.id] = o; } catch { missing.push(f.entry.name); } }
    return { missing, pack: { game: structuredClone(game.data) as GameData, menus: structuredClone(menus.data) as MenusData, controls: structuredClone(controls.data) as ControlsData, texts: structuredClone(out ? released(texts.data) : { ...texts.data, langs: texts.data.langs.map(({ id, name }) => ({ id, name })) }) as TextsData, scripts: (s.scripts as ScriptsData | undefined) ?? { scripts: [] }, files } };
  }
  private bytes = new Map<string, OwnPack['files'][string]>();
}
