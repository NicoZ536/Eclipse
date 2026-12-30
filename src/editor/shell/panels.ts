import type { Entry, StepKind } from '../core/history';
import type { Ctx, PanelDef } from '../core/module';
import { plain, valueNames } from '../core/naming';
import { selectInput } from '../ui/controls';
import { fieldList } from '../ui/fieldlist';
import { clear, h, iconButton } from '../ui/dom';
import { icon } from '../ui/icons';
import { LINE, openMenu } from '../ui/menu';
import { whenFree } from '../ui/press';
import type { NodeSource } from '../core/scene';
import { manyFields } from './many';

/** So viele Objekte ändert der Inspektor zugleich */ const MOST = 500;
/** Inspektor: zeigt die Felder des gewählten Objekts, gleich aus welchem Modul es stammt. */
export const inspector = (ctx: Ctx): PanelDef => ({
  id: 'inspector', title: 'Inspektor', icon: 'inspect', group: 'scene', home: 'right', min: { w: 220, h: 120 },
  mount(host, view) {
    const { scene, selection, history } = ctx, head = h('div.ed-insp-head'), list = fieldList(history, { scope: 'inspector', here: () => /^(actor|thing):/.test(selection.main ?? ''), nameOf: (r) => scene.get(r)?.name ?? r, changed: () => { const r = selection.main; if (r) scene.changed(r); } }), empty = h('p.ed-empty', 'Wähle ein Objekt im Bild oder in der Hierarchie.'); host.append(head, empty, h('div.ed-scroll', list.el)); let shown: string | null = null, sig = '';
    const flag = (on: boolean, set: ((ref: string, on: boolean) => void) | undefined, src: NodeSource, ref: string, title: string, a: string, b: string) => (set ? iconButton(on ? b : a, title, () => { const all = selection.all.filter((r) => scene.get(r)); if (all.length > 1) history.batch(`${all.length} Objekte: ${title}`, () => { for (const r of all) { const s = scene.source(r), own = s && (set === src.setHidden ? s.setHidden : set === src.setLocked ? s.setLocked : s.setDisabled); own?.call(s, r, !on); } }); else set.call(src, ref, !on); draw(); }, { active: on }) : null);
    const draw = () => {
      const ref = selection.main, n = ref ? scene.get(ref) : null, src = ref ? scene.source(ref) : null; empty.hidden = !!n; if (!ref || !n || !src) { shown = null; sig = ''; clear(head); list.set([]); return; }
      const live = selection.all.filter((r) => scene.get(r)), several = live.length > 1, many = several ? manyFields(ctx, live.slice(-MOST)) : null, fields = many?.fields ?? scene.fields(ref), s = JSON.stringify([ref, n, several ? live : 1, fields.map((f) => [f.key, f.kind, f.group])]); if (s === sig) return list.refresh(); sig = s; shown = ref; const name = h<HTMLInputElement>('input.ed-in.big', { type: 'text', 'aria-label': 'Name', readonly: !src.rename }); name.value = n.name;
      if (several) name.hidden = true; name.onchange = () => { const to = name.value.trim(); if (to && to !== n.name) src.rename?.(ref, to); };
      clear(head, h('div.ed-row', icon(n.icon ?? 'cube'), name, flag(!!n.hidden, src.setHidden, src, ref, n.hidden ? 'Einblenden' : 'Ausblenden', 'eye', 'eyeoff'), flag(!!n.locked, src.setLocked, src, ref, n.locked ? 'Entsperren' : 'Sperren', 'unlock', 'lock'), flag(!!n.disabled, src.setDisabled, src, ref, n.disabled ? 'Aktivieren' : 'Deaktivieren', 'check', 'close')), several ? h('p.ed-many', h('b', `${live.length} Objekte gewählt.`), ` Änderungen gelten für alle.${many!.left ? ' Gezeigt sind die gemeinsamen Felder.' : ''}${live.length > MOST ? ` Höchstens ${MOST} auf einmal.` : ''}`) : h('small.ed-dim', ref)); list.set(fields, several ? `${live.length} Objekte` : n.name);
    };
    draw(); view.tidy.add(selection.bus.on('change', draw)); view.tidy.add(scene.bus.on('tree', draw)); view.tidy.add(scene.bus.on('node', (e) => { if (e.ref === shown) draw(); }));
    const t = setInterval(() => { if (view.visible && shown) { if (!scene.get(shown)) draw(); else list.refresh(); } }, 250); view.tidy.add(() => clearInterval(t));
  },
});

/** Module, die ihre Schritte nicht selbst einordnen */
const KIND_OF: Record<string, StepKind> = { entities: 'sandbox', ai: 'sandbox', physics: 'sandbox', console: 'sandbox', gameplay: 'sandbox', states: 'sandbox', inspector: 'sandbox', tests: 'store', recorder: 'store', saves: 'store' };
const KINDS: Record<StepKind, [label: string, title: string]> = { project: ['Projekt', 'Dauerhaft: steht im Projekt und bleibt mit ihm gespeichert'], sandbox: ['Sandkasten', 'Vorübergehend: gilt nur im laufenden Spiel des Editors, bis die Szene neu beginnt. „Testzustand sichern“ hält es fest'], store: ['Ablage', 'Gespeicherte Dokumente: Prüfungen, Aufzeichnungen, Spielstandkopien'] };

const brief = (v: unknown): string => (v === undefined || v === null ? '–' : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : typeof v === 'boolean' ? (v ? 'ja' : 'nein') : typeof v === 'string' && v.length <= 24 ? v : '…');
/** „40 → 99“; Listen und Objekte sagen in einer Zeile nichts */ const changeText = (v: Entry['values']): string => { const s = v ? `${brief(v.from)} → ${brief(v.to)}` : ''; return s.includes('…') ? '' : s; };
/** Verlauf mit Sprung an jede Stelle, auch auf Wege, die nach einem Rückgängig verlassen wurden */
export function historyPanel(ctx: Ctx): PanelDef { nameFromGame(ctx); return historyDef(ctx); }
/** Kennungen aus Eclipse: Gegner, Gebiete, Fähigkeiten … heißen im Verlauf, wie sie im Spiel heißen */
function nameFromGame(ctx: Ctx): void { valueNames.set('*', (_p, v) => { const r = ctx.game.kit?.registry; if (!r || plain(v)) return undefined; for (const t of [r.Abilities, r.Classes, r.Specs, r.Talents, r.Enemies, r.Companions, r.Summons, r.Regions, r.Statuses, r.Boons, r.EliteMods]) { const n = (t.find(v as never) as { name?: string } | undefined)?.name; if (n) return n; } return undefined; }); }
const historyDef = (ctx: Ctx): PanelDef => ({
  id: 'history', title: 'Verlauf', icon: 'history', group: 'project', home: 'right', min: { w: 180, h: 100 },
  mount(host, view) {
    const { history } = ctx, list = h('ol.ed-history'), ways = h('div.ed-ways'), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Schritte suchen …', 'aria-label': 'Schritte suchen' }), kindOf = (e: Entry) => e.kind ?? KIND_OF[e.scope]; let only: StepKind | '' = '';
    const run = (id: string) => () => void ctx.commands.run(id).catch((e) => ctx.log('error', e.message)), undo = iconButton('undo', 'Rückgängig (Strg+Z)', run('edit.undo')), redo = iconButton('redo', 'Wiederholen (Strg+Umschalt+Z)', run('edit.redo'));
    const empty = async () => { if (await ctx.dialogs.confirm({ title: 'Verlauf leeren?', text: 'Danach lässt sich nichts davon mehr rückgängig machen. Die Änderungen selbst bleiben.', ok: 'Leeren', danger: true })) history.clear(); };
    const kinds = selectInput([{ value: '', label: 'Alle Arten' }, ...(Object.keys(KINDS) as StepKind[]).map((k) => ({ value: k, label: KINDS[k][0] }))], () => only, (v) => { only = v as StepKind | ''; draw(); }, 'Art der Schritte');
    const more = iconButton('more', 'Stände und Verlauf leeren', () => { const r = more.getBoundingClientRect(); openMenu([{ label: 'Stand des Projekts festhalten …', icon: 'pin', disabled: !ctx.commands.get('project.snapshot'), run: run('project.snapshot') }, { label: 'Lage des Spiels sichern …', icon: 'save', disabled: !ctx.game.kit?.world, run: run('state.capture') }, LINE, { label: 'Verlauf leeren …', icon: 'trash', danger: true, disabled: !history.entries.length && !history.ways.length, run: () => void empty() }], r.left, r.bottom + 2); });
    host.append(h('div.ed-bar-row', undo, redo, find, h('span.ed-hkind', kinds.el), more), h('div.ed-scroll', list, ways));
    const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), go = (id: number) => void history.goTo(id).catch((e) => ctx.log('error', e.message));
    const hit = (e: Entry) => (!only || kindOf(e) === only) && (!find.value.trim() || e.label.toLowerCase().includes(find.value.trim().toLowerCase()));
    const row = (e: Entry, now: boolean, cls = '') => { const k = kindOf(e), why = e.failed ? 'Ließ sich nicht ausführen und wird übergangen. ' : e.away ? 'Gehört zu einer Szene, die nicht mehr läuft, und wird übergangen. ' : ''; return h('li', { class: `${cls || (e.done ? '' : 'undone')} ${now ? 'now' : ''} ${why ? 'skip' : ''}` }, h('button', { type: 'button', title: `${why}${k ? `${KINDS[k][0]}. ${KINDS[k][1]}. ` : ''}${now ? 'Hier stehst du.' : 'Klick: genau bis nach diesem Schritt gehen'}`, onclick: () => go(e.id) }, h('span', e.label, h('small', { title: changeText(e.values) }, changeText(e.values))), k ? h('i', { class: k }, KINDS[k][0]) : null, h('time', time.format(e.at)))); };
    const draw = () => {
      const l = history.entries, last = [...l].reverse().find((e) => e.done)?.id ?? 0, shown = l.filter(hit), side = history.ways.map((w) => w.filter(hit)).filter((w) => w.length); undo.disabled = !history.canUndo; redo.disabled = !history.canRedo;
      clear(list, h('li', { class: last ? '' : 'now' }, h('button', { type: 'button', title: 'Alles zurücknehmen', onclick: () => go(0) }, 'Anfang')), ...shown.map((e) => row(e, e.id === last)));
      if (!l.length && !side.length) list.append(h('li', h('p.ed-empty', 'Jede Änderung in jedem Fenster steht hier. Ein Klick bringt dich genau dorthin zurück.'))); else if (!shown.length && l.length) list.append(h('li', h('p.ed-empty', 'Kein Schritt passt zur Suche.')));
      clear(ways, side.length ? h('h3', { title: 'Nach einem Rückgängig ging es anders weiter. Der frühere Weg ist nicht verloren: Ein Klick führt dorthin.' }, 'Verlassene Wege') : null, ...side.map((w) => h('ol.ed-history', ...w.map((e) => row(e, false, 'other')))));
      list.querySelector('.now')?.scrollIntoView({ block: 'nearest' });
    };
    find.addEventListener('input', draw); draw(); const later = () => whenFree(host, draw); view.tidy.add(history.bus.on('change', later)); view.tidy.add(ctx.game.on('world', later)); view.tidy.add(ctx.game.bus.on('gone', later));
  },
});
