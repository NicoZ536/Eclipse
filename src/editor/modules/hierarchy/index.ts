import type { Ctx, EditorModule } from '../../core/module';
import { BRANCHES, type Branch, type SceneNode, sourceOf } from '../../core/scene';
import { placeName } from '../../core/game';
import type { Command } from '../../core/commands';
import { h, iconButton } from '../../ui/dom';
import { LINE, type MenuItem, openMenu } from '../../ui/menu';
import { type TreeRow, tree } from '../../ui/tree';
import { copyNodes, pasteNodes } from './clip';

/** Hierarchie der Szene und die Befehle, die auf jedes Objekt passen: umbenennen, verdoppeln, kopieren, löschen, ausblenden, sperren. */
export default { id: 'hierarchy', title: 'Hierarchie', setup(ctx) {
  const { scene, selection, dialogs, history } = ctx, chosen = () => selection.all.filter((r) => scene.get(r)), able = (what: 'remove' | 'duplicate' | 'copy' | 'rename' | 'setHidden' | 'setLocked' | 'setDisabled') => chosen().some((r) => !!scene.source(r)?.[what] && !(what === 'remove' && scene.get(r)!.locked));
  /** Fasst die Auswahl je Quelle zusammen, damit jede ihren Teil in einem Schritt erledigt. */
  const each = (label: string, fn: (source: string, refs: string[]) => void) => history.batch(label, () => { const by = new Map<string, string[]>(); for (const r of chosen()) by.set(sourceOf(r), [...(by.get(sourceOf(r)) ?? []), r]); for (const [s, l] of by) fn(s, l); }, 'hierarchy');
  const flag = (id: string, title: string, key: 'setHidden' | 'setLocked' | 'setDisabled', now: 'hidden' | 'locked' | 'disabled', chord?: string): Command => ({ id, title, group: 'Objekt', key: chord, when: () => able(key), run: () => { const on = !scene.get(selection.main!)?.[now]; each(title, (_s, l) => { for (const r of l) scene.source(r)?.[key]?.(r, on); }); } });
  const commands: Command[] = [
    { id: 'object.rename', title: 'Umbenennen', group: 'Objekt', key: 'F2', when: () => able('rename'), run: async () => { const r = selection.main!, n = scene.get(r)!, name = await dialogs.prompt({ title: 'Umbenennen', label: 'Name', value: n.name }); if (name) scene.source(r)!.rename!(r, name); } },
    { id: 'object.duplicate', title: 'Verdoppeln', group: 'Objekt', key: 'Ctrl+D', when: () => able('duplicate'), run: () => { const made: string[] = []; each('Verdoppeln', (_s, l) => made.push(...(scene.source(l[0]!)?.duplicate?.(l) ?? []))); if (made.length) selection.set(made); } },
    { id: 'object.copy', title: 'Kopieren', group: 'Objekt', key: 'Ctrl+C', when: () => able('copy'), run: () => { const n = copyNodes(ctx, chosen()); dialogs.toast(n === 1 ? 'Objekt kopiert' : `${n} Objekte kopiert`); } },
    { id: 'object.paste', title: 'Einfügen', group: 'Objekt', key: 'Ctrl+V', run: () => { const made = pasteNodes(ctx, null); if (made.length) selection.set(made); else dialogs.toast('Es ist nichts kopiert, was hierher passt.'); } },
    { id: 'object.remove', title: 'Löschen', group: 'Objekt', key: 'Delete', when: () => able('remove'), run: () => { const kept = chosen().filter((r) => scene.get(r)!.locked).length; each('Löschen', (_s, l) => { const go = l.filter((r) => !scene.get(r)!.locked); if (go.length) scene.source(l[0]!)?.remove?.(go); }); selection.set(null); if (kept) dialogs.toast(`${kept} gesperrte Objekte blieben stehen.`); } },
    flag('object.toggleHidden', 'Ein- oder ausblenden', 'setHidden', 'hidden', 'H'), flag('object.toggleLocked', 'Sperren oder entsperren', 'setLocked', 'locked', 'L'), flag('object.toggleDisabled', 'Aktivieren oder deaktivieren', 'setDisabled', 'disabled', 'Shift+H'),
  ];
  const item = (id: string, icon?: string): MenuItem => { const c = ctx.commands.get(id)!; return { label: c.title, icon, key: ctx.keys.of(c), disabled: c.when ? !c.when() : false, run: () => void ctx.commands.run(id).catch((e) => ctx.log('error', e.message)) }; };
  const menu = (): MenuItem[] => { const r = selection.main, own = r ? scene.source(r)?.actions?.(r) ?? [] : []; return [item('view.focus', 'search'), LINE, item('object.rename', 'edit'), item('object.duplicate', 'copy'), item('object.copy'), item('object.paste'), LINE, item('object.toggleHidden', 'eye'), item('object.toggleLocked', 'lock'), item('object.toggleDisabled'), ...(own.length ? [LINE, ...own] : []), LINE, { ...item('object.remove', 'trash'), danger: true }]; };
  ctx.menu('Objekt', menu);
  ctx.viewport!.onMenu = (e) => openMenu(menu(), e.x, e.y);
  return { commands, panels: [{ id: 'hierarchy', title: 'Hierarchie', icon: 'scene', group: 'scene', home: 'left', min: { w: 180, h: 120 }, mount(host, view) {
    const expanded = new Set<string>(['world', 'branch/player', 'branch/enemies', 'branch/npcs', 'branch/entities']), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Suchen … (auch Art und Kennzeichen)', 'aria-label': 'Hierarchie durchsuchen' }); let only: Branch | null = null, stale = true;
    const t = tree({ expanded, select: (ids) => selection.set(ids.filter((i) => i.includes(':'))), open: (id) => { if (id.includes(':')) { selection.set(id); void ctx.commands.run('view.focus'); } else { if (!expanded.delete(id)) expanded.add(id); draw(); } }, menu: (_id, e) => openMenu(menu(), e.clientX, e.clientY), rename: (id, name) => scene.source(id)?.rename?.(id, name), canDrop: (ids, onto) => ids.every((r) => r.includes(':') && r !== onto && !!scene.source(r)?.setParent) && (onto.includes(':') || onto.startsWith('branch/')), drop: (ids, onto, where) => { const parent = onto.includes(':') ? (where === 'into' ? onto : scene.get(onto)?.parent ?? null) : null; history.batch('Umhängen', () => { for (const r of ids) scene.source(r)?.setParent?.(r, parent); }, 'hierarchy'); return true; } });
    const tail = (n: SceneNode) => () => { const s = scene.source(n.ref), out: HTMLElement[] = []; if (s?.setLocked && n.locked) out.push(iconButton('lock', 'Entsperren', () => s.setLocked!(n.ref, false))); if (s?.setHidden) out.push(iconButton(n.hidden ? 'eyeoff' : 'eye', n.hidden ? 'Einblenden' : 'Ausblenden', () => s.setHidden!(n.ref, !n.hidden))); return out; };
    const draw = () => {
      stale = false; const q = find.value.trim().toLowerCase(), all = scene.list(), kids = new Map<string | null, SceneNode[]>(), known = new Set(all.map((n) => n.ref)); for (const n of all) { const p = n.parent && known.has(n.parent) ? n.parent : null; let l = kids.get(p); if (!l) kids.set(p, (l = [])); l.push(n); }
      const hit = (n: SceneNode) => !q || `${n.name} ${n.note ?? ''} ${n.tags?.join(' ') ?? ''} ${n.ref}`.toLowerCase().includes(q), row = (n: SceneNode): TreeRow | null => { const under = (kids.get(n.ref) ?? []).map(row).filter((x): x is TreeRow => !!x); if (!under.length && !hit(n)) return null; return { id: n.ref, label: n.name, icon: n.icon, note: n.note, kids: under.length ? under : undefined, draggable: true, cls: n.hidden || n.disabled ? 'off' : '', tail: tail(n) }; };
      const branches = (Object.entries(BRANCHES) as [Branch, string][]).filter(([b]) => !only || b === only).flatMap(([b, label]): TreeRow[] => { const l = (kids.get(null) ?? []).filter((n) => n.branch === b), rows = l.map(row).filter((x): x is TreeRow => !!x); return rows.length || (!q && l.length) ? [{ id: `branch/${b}`, label, icon: 'folder', note: String(rows.length), kids: rows, cls: 'branch' }] : []; });
      if (q) for (const b of branches) expanded.add(b.id); t.set([{ id: 'world', label: ctx.game.kit?.world ? placeName(ctx.game.kit) : 'Keine Szene', icon: 'world', kids: branches, cls: 'branch' }]); t.mark(selection.all, false);
    };
    host.append(h('div.ed-bar-row', find, iconButton('filter', 'Nur einen Zweig zeigen', (e) => openMenu([{ label: 'Alles', checked: !only, run: () => { only = null; draw(); } }, LINE, ...(Object.entries(BRANCHES) as [Branch, string][]).map(([b, label]) => ({ label, checked: only === b, run: () => { only = b; expanded.add(`branch/${b}`); draw(); } }))], e.clientX, e.clientY)), iconButton('minus', 'Alles einklappen', () => { expanded.clear(); expanded.add('world'); draw(); })), t.el);
    find.addEventListener('input', draw); view.onVisible((on) => { if (on && stale) draw(); }); view.tidy.add(scene.bus.on('tree', () => { stale = true; })); view.tidy.add(scene.bus.on('node', () => { stale = true; })); view.tidy.add(selection.bus.on('change', (l) => t.mark(l)));
    // Kämpfe ändern die Szene oft: höchstens viermal je Sekunde zeichnen
    const timer = setInterval(() => { if (stale && view.visible) draw(); }, 250); view.tidy.add(() => clearInterval(timer)); draw();
  } }] };
} } satisfies EditorModule;
