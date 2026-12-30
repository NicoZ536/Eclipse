import type { Command } from '../../core/commands';
import type { Ctx } from '../../core/module';
import { numberInput, selectInput } from '../../ui/controls';
import { button, h } from '../../ui/dom';
import { LINE, type MenuItem } from '../../ui/menu';
import { type Blank, LARGEST, OWN_SEED, SMALLEST, blankOf, blanksOf, emptyEdits, sceneKey } from '../../../pack/shape/scene';
import { shape as environment } from '../../../pack/shape/environment';
import { shape as terrain } from '../../../pack/shape/terrain';
import { FILLS, GROUNDS } from './names';
import type { Store } from './store';

/** Eigene leere Karten: anlegen, starten, einstellen, kopieren, löschen. Eine Karte ist eine Szene mit eigenem Startwert; Räume, Gelände, Licht und Objekte hängen wie überall an ihrer Kennung. */
const SIZES = [['48', 'Klein, 48 × 48 m'], ['80', 'Mittel, 80 × 80 m'], ['140', 'Groß, 140 × 140 m'], ['', 'Eigene Maße']] as const;
/** Gebiete, deren Regeln eine feste Karte brauchen (Meer, Kette) */ const UNFIT = new Set(['hub', 'mistsea', 'skychain']);
type Own = ReturnType<typeof blanksOf>[number];

export function ownMaps(ctx: Ctx, store: Store): { commands: Command[]; menu(): MenuItem[] } {
  const list = () => blanksOf(store.section.data).sort((a, b) => a.blank.title.localeCompare(b.blank.title, 'de')), regions = () => ctx.game.need().catalog.regions.filter((r) => !UNFIT.has(r.id)), running = (): Own | undefined => { const b = store.base; return b ? list().find((m) => m.key === sceneKey(b.spec, true)) : undefined; };
  const start = (m: Pick<Own, 'region' | 'seed'>) => ctx.commands.run('scene.start', m.region, '', 'wanderer', m.seed), others = [terrain.id, environment.id], scenesOf = (id: string) => ctx.project.raw<{ scenes: Record<string, object> }>(id).scenes, change = (id: string, fn: (l: Record<string, object>) => void) => ctx.project.edit(id, '', (d) => fn((d as { scenes: Record<string, object> }).scenes));
  const must = (key?: string): Own => { const m = key ? list().find((q) => q.key === key) : running(); if (!m) throw new Error(key ? `Die Karte „${key}“ gibt es nicht.` : 'Gerade läuft keine eigene Karte.'); return m; };
  const seedFree = () => Math.max(OWN_SEED, ...list().map((m) => m.seed)) + 1;
  /** Formular für neue und vorhandene Karten; null = abgebrochen */
  const form = async (title: string, ok: string, from: Blank & { region?: string }): Promise<(Blank & { region: string }) | null> => {
    let out: (Blank & { region: string }) | null = null; const v = { ...from, region: from.region ?? regions()[0]!.id }, whole = { on: !from.room };
    await ctx.dialogs.show(title, (close) => {
      const name = h<HTMLInputElement>('input.ed-in', { type: 'text', autofocus: true, 'aria-label': 'Name', maxlength: '80' }); name.value = v.title; const n = (label: string, get: () => number, set: (x: number) => void, min: number, max: number) => numberInput({ get, set, min, max, step: 1, unit: 'm', label }), w = n('Breite', () => v.w, (x) => { v.w = x; size.refresh(); }, SMALLEST, LARGEST), d = n('Tiefe', () => v.h, (x) => { v.h = x; size.refresh(); }, SMALLEST, LARGEST), r = n('Halbmesser', () => v.room || 10, (x) => { v.room = x; }, 4, 100);
      const row = (label: string, ...el: HTMLElement[]) => h('div.ed-field', { style: 'padding:3px 0' }, h('span.ed-lab', label), h('div.ed-row', { style: 'flex:1' }, ...el)), own = row('Breite × Tiefe', w.el, d.el), start = row('Halbmesser', r.el), size = selectInput(() => SIZES.map(([value, label]) => ({ value, label })), () => (v.w === v.h && SIZES.some(([s]) => s === String(v.w)) ? String(v.w) : ''), (x) => { if (x) v.w = v.h = Number(x); own.hidden = !!x; w.refresh(); d.refresh(); }, 'Größe'); own.hidden = size.el instanceof HTMLSelectElement ? size.el.value !== '' : false; start.hidden = whole.on;
      const look = selectInput(regions().map((q) => ({ value: q.id, label: q.name })), () => v.region, from.region ? undefined : (x) => { v.region = x; }, 'Gebiet'), ground = selectInput(GROUNDS.map((label, i) => ({ value: String(i), label })), () => String(v.ground), (x) => { v.ground = Number(x); }, 'Boden'), fill = selectInput(FILLS.map((q) => ({ value: String(q.id), label: q.name })), () => String(v.fill), (x) => { v.fill = Number(x); }, 'Ringsum'), open = selectInput([{ value: 'all', label: 'Ganze Fläche offen' }, { value: 'room', label: 'Nur ein Startraum, Räume kommen dazu' }], () => (whole.on ? 'all' : 'room'), (x) => { whole.on = x === 'all'; start.hidden = whole.on; if (!whole.on && !v.room) v.room = 10; r.refresh(); }, 'Fläche');
      const go = () => { if (!name.value.trim()) { name.focus(); ctx.dialogs.toast('Die Karte braucht einen Namen.', 'bad'); return; } out = { ...blankOf({ ...v, title: name.value, room: whole.on ? 0 : v.room }), region: v.region }; close(); }; name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      return [row('Name', name), row('Aussehen wie', look.el), row('Größe', size.el), own, row('Boden', ground.el), row('Ringsum', fill.el), row('Fläche', open.el), start, h('p.ed-dim', 'Das Aussehen bestimmt Licht, Bewuchs, Musik und Gegner. Räume, Gelände und Objekte lassen sich danach wie auf jeder Karte bauen.'), h('div.ed-row.end', button('Abbrechen', close), button(ok, go, { primary: true }))];
    }); return out;
  };
  const save = (key: string, b: Blank, label: string) => store.section.edit(label, (d) => { (d.scenes[key] ??= emptyEdits()).blank = b; });
  const create = async (title?: string, region?: string, w?: number, d?: number) => {
    let b: (Blank & { region: string }) | null; if (title) { const r = region ?? regions()[0]!.id; if (!regions().some((q) => q.id === r)) throw new Error('In diesem Gebiet geht keine eigene Karte.'); b = { ...blankOf({ title, w, h: d ?? w }), region: r }; } else b = await form('Neue leere Karte', 'Anlegen und starten', blankOf({ title: `Testgelände ${list().length + 1}` })); if (!b) return null;
    const { region: at, ...blank } = b, seed = seedFree(), key = `${at}#${seed}`; save(key, blank, `Karte „${blank.title}“ anlegen`); await start({ region: at, seed }); return key;
  };
  const args = [{ name: 'Karte', type: 'string' as const, optional: true, options: () => list().map((m) => m.key) }], on = () => !!running();
  return {
    commands: [
      { id: 'map.new', title: 'Neue leere Karte …', group: 'Szene', key: 'Ctrl+Shift+N', when: () => !!ctx.game.kit, args: [{ name: 'Name', type: 'string', optional: true }, { name: 'Gebiet', type: 'string', optional: true, options: () => regions().map((r) => r.id) }, { name: 'Breite', type: 'integer', optional: true, min: SMALLEST, max: LARGEST }, { name: 'Tiefe', type: 'integer', optional: true, min: SMALLEST, max: LARGEST }], run: create },
      { id: 'map.start', title: 'Eigene Karte starten', group: 'Szene', when: () => list().length > 0, args, run: async (key?: string) => { const l = list(), m = key ? must(key) : l.length === 1 ? l[0]! : must((await ctx.dialogs.choose({ title: 'Eigene Karte starten', options: l.map((q) => ({ value: q.key, label: q.blank.title })) })) ?? running()?.key); await start(m); } },
      { id: 'map.settings', title: 'Karte einstellen …', group: 'Szene', when: on, args, run: async (key?: string) => { const m = must(key), b = await form(`Karte „${m.blank.title}“`, 'Übernehmen', { ...m.blank, region: m.region }); if (b) { const { region: _r, ...blank } = b; save(m.key, blank, 'Karte einstellen'); } } },
      { id: 'map.copy', title: 'Karte kopieren', group: 'Szene', when: on, args, run: async (key?: string) => { const m = must(key), seed = seedFree(), to = `${m.region}#${seed}`; ctx.history.batch('Karte kopieren', () => { store.section.edit('Karte kopieren', (d) => { const c = structuredClone(d.scenes[m.key]!); c.blank!.title = `${c.blank!.title} (Kopie)`; d.scenes[to] = c; }); for (const id of others) if (scenesOf(id)[m.key]) change(id, (l) => { l[to] = structuredClone(l[m.key]!); }); }, 'scene'); await start({ region: m.region, seed }); } },
      { id: 'map.delete', title: 'Karte löschen …', group: 'Szene', when: on, args, run: async (key?: string) => { const m = must(key), here = running()?.key === m.key; if (!(await ctx.dialogs.confirm({ title: 'Karte löschen?', text: `„${m.blank.title}“ mit allem, was darauf steht. Rückgängig bringt sie zurück.`, ok: 'Löschen', danger: true }))) return; if (here) await ctx.commands.run('scene.hub'); ctx.history.batch('Karte löschen', () => { store.section.edit('Karte löschen', (d) => { delete d.scenes[m.key]; }); for (const id of others) if (scenesOf(id)[m.key]) change(id, (l) => { delete l[m.key]; }); }, 'scene'); } },
    ],
    menu() { const run = (id: string, ...a: unknown[]) => () => void ctx.commands.run(id, ...a).catch((e) => ctx.log('error', e.message)), now = running()?.key, l = list(); return [{ label: 'Neue leere Karte …', icon: 'plus', key: 'Strg+Umschalt+N', run: run('map.new') }, ...(l.length ? [LINE, ...l.map((m): MenuItem => ({ label: m.blank.title, checked: m.key === now, items: [{ label: 'Starten', icon: 'play', run: run('map.start', m.key) }, { label: 'Einstellen …', run: run('map.settings', m.key) }, { label: 'Kopieren', run: run('map.copy', m.key) }, LINE, { label: 'Löschen …', danger: true, run: run('map.delete', m.key) }] }))] : [])]; },
  };
}
