import type { Ctx, PanelDef } from '../core/module';
import { fieldList } from '../ui/fieldlist';
import { button, clear, h, iconButton } from '../ui/dom';
import { icon } from '../ui/icons';

/** Inspektor: zeigt die Felder des gewählten Objekts, gleich aus welchem Modul es stammt. */
export const inspector = (ctx: Ctx): PanelDef => ({
  id: 'inspector', title: 'Inspektor', icon: 'inspect', group: 'scene', home: 'right', min: { w: 220, h: 120 },
  mount(host, view) {
    const { scene, selection, history } = ctx, head = h('div.ed-insp-head'), list = fieldList(history, { scope: 'inspector', nameOf: (r) => scene.get(r)?.name ?? r, changed: () => { const r = selection.main; if (r) scene.changed(r); } }), empty = h('p.ed-empty', 'Wähle ein Objekt im Bild oder in der Hierarchie.'); host.append(head, empty, h('div.ed-scroll', list.el)); let shown: string | null = null, sig = '';
    const flag = (on: boolean, set: ((ref: string, on: boolean) => void) | undefined, src: object, ref: string, title: string, a: string, b: string) => (set ? iconButton(on ? b : a, title, () => { set.call(src, ref, !on); draw(); }, { active: on }) : null);
    const draw = () => {
      const ref = selection.main, n = ref ? scene.get(ref) : null, src = ref ? scene.source(ref) : null; empty.hidden = !!n; if (!ref || !n || !src) { shown = null; sig = ''; clear(head); list.set([]); return; }
      const fields = scene.fields(ref), s = JSON.stringify([ref, n, selection.all.length, fields.map((f) => [f.key, f.kind, f.group])]); if (s === sig) return list.refresh(); sig = s; shown = ref; const name = h<HTMLInputElement>('input.ed-in.big', { type: 'text', 'aria-label': 'Name', readonly: !src.rename }); name.value = n.name;
      name.onchange = () => { const to = name.value.trim(); if (to && to !== n.name) src.rename?.(ref, to); };
      clear(head, h('div.ed-row', icon(n.icon ?? 'cube'), name, flag(!!n.hidden, src.setHidden, src, ref, n.hidden ? 'Einblenden' : 'Ausblenden', 'eye', 'eyeoff'), flag(!!n.locked, src.setLocked, src, ref, n.locked ? 'Entsperren' : 'Sperren', 'unlock', 'lock'), flag(!!n.disabled, src.setDisabled, src, ref, n.disabled ? 'Aktivieren' : 'Deaktivieren', 'check', 'close')), h('small.ed-dim', `${ref}${selection.all.length > 1 ? ` · ${selection.all.length} gewählt` : ''}`)); list.set(fields, n.name);
    };
    draw(); view.tidy.add(selection.bus.on('change', draw)); view.tidy.add(scene.bus.on('tree', draw)); view.tidy.add(scene.bus.on('node', (e) => { if (e.ref === shown) draw(); }));
    const t = setInterval(() => { if (view.visible && shown) { if (!scene.get(shown)) draw(); else list.refresh(); } }, 250); view.tidy.add(() => clearInterval(t));
  },
});

/** Verlauf mit Sprung an jede Stelle */
export const historyPanel = (ctx: Ctx): PanelDef => ({
  id: 'history', title: 'Verlauf', icon: 'history', group: 'project', home: 'right', min: { w: 180, h: 100 },
  mount(host, view) {
    const list = h('ol.ed-history'); host.append(h('div.ed-bar-row', iconButton('undo', 'Rückgängig (Strg+Z)', () => void ctx.commands.run('edit.undo')), iconButton('redo', 'Wiederholen (Strg+Umschalt+Z)', () => void ctx.commands.run('edit.redo')), h('span.ed-grow'), button('Leeren', async () => { if (await ctx.dialogs.confirm({ title: 'Verlauf leeren?', text: 'Danach lässt sich nichts davon mehr rückgängig machen. Die Änderungen selbst bleiben.', ok: 'Leeren', danger: true })) ctx.history.clear(); })), h('div.ed-scroll', list));
    const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), draw = () => { const l = ctx.history.entries, last = [...l].reverse().find((e) => e.done)?.id ?? 0, go = (id: number) => ctx.history.goTo(id).catch((e) => ctx.log('error', e.message)); clear(list, h('li', { class: last ? '' : 'now' }, h('button', { type: 'button', onclick: () => go(0) }, 'Anfang')), ...l.map((e) => h('li', { class: `${e.done ? '' : 'undone'} ${e.id === last ? 'now' : ''}` }, h('button', { type: 'button', onclick: () => go(e.id) }, h('span', e.label), h('time', time.format(e.at)))))); list.querySelector('.now')?.scrollIntoView({ block: 'nearest' }); };
    draw(); view.tidy.add(ctx.history.bus.on('change', draw));
  },
});
