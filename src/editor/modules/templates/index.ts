import './templates.css';
import type { Field } from '../../core/fields';
import type { EditorModule } from '../../core/module';
import { searchSources } from '../../core/search';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, type MenuItem, openMenu } from '../../ui/menu';
import { whenFree } from '../../ui/press';
import type { ViewTool } from '../../game/view';
import { type SceneEdits, emptyEdits, make, sceneKey } from '../../../pack/shape/scene';
import { menuHooks } from '../hierarchy/clip';
import { newId, split, storeOf } from '../scene/store';
import * as L from './logic';

const MIME = 'text/eclipse-template';
/** Vorlagen: eigene Objekte, die an vielen Stellen stehen und sich gemeinsam ändern */
export default { id: 'templates', title: 'Vorlagen', setup(ctx) {
  const store = storeOf(ctx), { scene, selection, dialogs, game } = ctx; store.after.add(L.spread); const list = () => Object.entries(store.data.templates ?? {}).sort((a, b) => a[1].name.localeCompare(b[1].name, 'de')), running = () => !!game.kit?.world, mine = () => { const b = store.base; return b ? new Set([sceneKey(b.spec), sceneKey(b.spec, true)]) : new Set<string>(); };
  const fresh = (kind: string) => newId(kind, (x) => Object.values(store.data.scenes).some((e) => !!e.made[x])), fail = (e: unknown) => dialogs.toast(e instanceof Error ? e.message : String(e), 'bad');
  /** Stelle, zu der ein Objekt gehört, in der laufenden Szene */
  const spot = (ref: string) => { const [s, id] = split(ref), keys = mine(); if (s !== 'made') return null; return L.instances(store.data).find((i) => keys.has(i.scene) && [...i.ids.values()].includes(id)) ?? null; };
  const usable = () => selection.all.filter((r) => /^(prop|light|gate|use|made):/.test(r) && store.exists(r)), can = () => running() && usable().length > 0 && !usable().some((r) => spot(r));

  const save = async (name?: string) => {
    const refs = usable(); if (!refs.length) throw new Error('Wähle zuerst die Objekte, aus denen die Vorlage entstehen soll.'); if (refs.some((r) => spot(r))) throw new Error('Ein gewähltes Objekt gehört schon zu einer Vorlage. Löse erst seine Verbindung.'); const single = refs.length === 1 ? refs[0]! : null, title = name ?? (await dialogs.prompt({ title: 'Als Vorlage sichern', label: 'Name', value: single ? scene.get(single)?.name ?? 'Vorlage' : 'Meine Vorlage', ok: 'Sichern' })); if (!title) return;
    const t = newId('v', (x) => !!store.data.templates?.[x]).slice(0, 40); let root = '';
    store.together(`Vorlage „${title}“ sichern`, () => {
      const top = single && split(single)[0] === 'made' ? single : null; if (top) root = split(top)[1]; else { // Dinge der Karte werden zu eigenen Objekten, mehrere hängen danach an einem gemeinsamen Kopf
        const ts = refs.map((r) => store.transform(r)!), at = { x: ts.reduce((s, q) => s + q.position.x, 0) / ts.length, z: ts.reduce((s, q) => s + q.position.z, 0) / ts.length }, clips = refs.map((r) => store.copyOf(r)); if (clips.some((c) => !c)) throw new Error('Ein gewähltes Ding hängt an einem Auftrag und lässt sich nicht kopieren.'); store.remove(refs); const made = store.insert(clips.map((c) => c!), { x: 0, y: 0, z: 0 });
        if (made.length === 1) root = split(made[0]!)[1]; else { const g = store.add('empty', [at.x, 0, at.z], {}, { name: title }); root = split(g)[1]; store.tell(made, '', { parent: g }); } }
      const d = store.working, key = Object.keys(d.scenes).find((k) => d.scenes[k]!.made[root]) as string, e = d.scenes[key] as SceneEdits; (d.templates ??= {})[t] = L.capture(e, root, t, title.trim().slice(0, 80));
    }); selection.set(`made:${root}`); ctx.dock.open('templates'); dialogs.toast(`„${title}“ ist jetzt eine Vorlage. Setze sie, so oft du willst.`, 'good'); return t;
  };
  const place = (t: string, at: { x: number; z: number }) => {
    const tpl = store.data.templates?.[t]; if (!tpl) throw new Error('Diese Vorlage gibt es nicht mehr.'); const base = store.need(); let root = '';
    store.together(`Vorlage „${tpl.name}“ setzen`, () => { const d = store.working, key = sceneKey(base.spec, store.scope === 'seed'), e = (d.scenes[key] ??= emptyEdits()), m = make('empty', [at.x, 0, at.z]); if (store.scope === 'all' && base.region !== 'hub') store.fasten(m, store.nearest(m.at)); root = L.plant(e, t, tpl, m, fresh); }); selection.set(`made:${root}`); return `made:${root}`;
  };
  // ---- Werkzeug: ins Bild klicken
  let placing: string | null = null; const refresh = new Set<() => void>(), said = () => { for (const f of refresh) f(); }, stop = () => { if (!placing) return; placing = null; attach(false); said(); };
  const tool: ViewTool = { cursor: 'copy', down(p) { if (p.button || !placing) return false; const g = p.ground; if (!g) return true; try { place(placing, g); } catch (e) { fail(e); } if (!p.shift) stop(); return true; } };
  const attach = (on: boolean) => { const l = game.kit?.view.tools; if (!l) return; const i = l.indexOf(tool); if (on && i < 0) l.unshift(tool); else if (!on && i >= 0) l.splice(i, 1); }; game.bus.on('gone', () => { placing = null; });
  const arm = (t: string) => { if (!running()) return fail(new Error('Dafür muss eine Szene laufen. Starte oben eine.')); game.mode = 'edit'; ctx.dock.open('viewport'); placing = placing === t ? null : t; attach(!!placing); said(); if (placing) dialogs.toast('Klicke ins Bild. Mit Umschalt setzt du mehrere, Esc beendet.'); };
  const drops = (w: Window) => { const is = (e: DragEvent) => !!e.dataTransfer?.types.includes(MIME); w.addEventListener('dragover', (e) => { if (is(e)) { e.preventDefault(); e.dataTransfer!.dropEffect = 'copy'; } }); w.addEventListener('drop', (e) => { if (!is(e)) return; e.preventDefault(); const g = game.kit?.view.groundAt(e.clientX, e.clientY); try { if (g) place(e.dataTransfer!.getData(MIME), g); } catch (x) { fail(x); } }); }; game.bus.on('ready', (k) => drops(k.window));

  // ---- An einem Objekt
  const unlink = (i: L.Instance) => store.together('Verbindung zur Vorlage lösen', () => { const e = store.working.scenes[i.scene]!; for (const id of i.ids.values()) delete e.about[`made:${id}`]?.link; });
  scene.extend('made', (ref): Field[] => {
    const i = spot(ref), tpl = i && store.data.templates?.[i.t]; if (!i || !tpl) return []; const all = L.instances(store.data, i.t), e = store.data.scenes[i.scene]!, link = () => store.about(ref).link, gap = L.differs(e, i, tpl), group = 'Vorlage', single = ref === `made:${i.root}` && i.ids.size === 1;
    return [{ kind: 'text', key: 'tpl', label: 'Vorlage', group, get: () => `${store.data.templates?.[i.t]?.name ?? ''}, ${all.length}-mal gesetzt` }, { kind: 'select', key: 'tplown', label: 'Änderung gilt', group, own: true, hint: 'An allen Stellen: Was du hier änderst, ändert sich überall. Nur hier: Dieses Teil geht eigene Wege.', options: [{ value: 'all', label: all.length > 1 ? `an allen ${all.length} Stellen` : 'überall' }, { value: 'own', label: 'nur hier' }], get: () => (link()?.own ? 'own' : 'all'), set: (v) => store.together(v === 'own' ? 'Änderungen nur hier' : 'Wieder wie die Vorlage', () => { const d = store.working, l = d.scenes[i.scene]!.about[ref]!.link!; if (v === 'own') l.own = true; else { const part = l.part; L.rejoin(d, { ...i, ids: new Map([[part, split(ref)[1]]]) }); } }) },
      ...(gap.more || gap.fewer ? [{ kind: 'action', key: 'tplbuild', label: 'Aufbau für alle übernehmen', group, hint: `Diese Stelle hat ${gap.more ? `${gap.more} Teile mehr` : ''}${gap.more && gap.fewer ? ' und ' : ''}${gap.fewer ? `${gap.fewer} weniger` : ''}. Danach sind alle ${all.length} so gebaut.`, run: () => store.together(`Vorlage „${tpl.name}“ umbauen`, () => L.rebuild(store.working, i, fresh)) } satisfies Field] : []),
      ...(single ? [] : [{ kind: 'action', key: 'tplroot', label: ref === `made:${i.root}` ? 'Alle Teile wählen' : 'Ganze Stelle wählen', group, run: () => selection.set(ref === `made:${i.root}` ? [...i.ids.values()].map((x) => `made:${x}`) : `made:${i.root}`) } satisfies Field]), { kind: 'action', key: 'tplcut', label: 'Verbindung lösen', group, hint: 'Die Objekte bleiben stehen, gehören aber nicht mehr zur Vorlage', run: () => unlink(i) }];
  });
  menuHooks.add(() => (running() && usable().length ? [LINE, { label: 'Als Vorlage sichern …', icon: 'copy', disabled: !can(), hint: can() ? 'Danach beliebig oft setzen; Änderungen gelten an allen Stellen' : 'Gehört schon zu einer Vorlage', run: () => void save().catch(fail) }] : []));
  const remove = async (t: string) => { const tpl = store.data.templates?.[t]; if (!tpl) return; const n = L.instances(store.data, t).length; if (n && !(await dialogs.confirm({ title: `Vorlage „${tpl.name}“ löschen?`, text: `Sie steht an ${n} ${n === 1 ? 'Stelle' : 'Stellen'}. Die Objekte bleiben, ändern sich danach aber einzeln.`, ok: 'Löschen', danger: true }))) return; store.together(`Vorlage „${tpl.name}“ löschen`, () => L.dropTemplate(store.working, t)); };
  const rename = async (t: string) => { const n = await dialogs.prompt({ title: 'Vorlage umbenennen', label: 'Name', value: store.data.templates?.[t]?.name }); if (n) store.together('Vorlage umbenennen', () => { store.working.templates![t]!.name = n.trim().slice(0, 80); }); };
  const pickAll = (t: string) => { const keys = mine(), l = L.instances(store.data, t).filter((i) => keys.has(i.scene)).map((i) => `made:${i.root}`); if (l.length) selection.set(l); else dialogs.toast('In dieser Szene steht sie noch nicht.'); };
  const menu = (t: string): MenuItem[] => [{ label: 'Setzen: ins Bild klicken', icon: 'pin', disabled: !running(), run: () => arm(t) }, { label: 'Alle in dieser Szene wählen', icon: 'select', disabled: !running(), run: () => pickAll(t) }, { label: 'Umbenennen …', icon: 'edit', run: () => void rename(t).catch(fail) }, LINE, { label: 'Löschen …', icon: 'trash', danger: true, run: () => void remove(t).catch(fail) }];
  searchSources.set('templates', () => list().map(([t, x]) => ({ label: x.name, note: 'Vorlage setzen', icon: 'copy', words: 'vorlage prefab baustein', run: () => arm(t) })));
  ctx.menu('Objekt/Vorlage', () => [{ label: 'Auswahl als Vorlage sichern …', icon: 'plus', disabled: !can(), run: () => void save().catch(fail) }, { label: 'Vorlagen ansehen', icon: 'copy', run: () => ctx.dock.open('templates') }, ...(list().length ? [LINE] : []), ...list().slice(0, 20).map(([t, x]): MenuItem => ({ label: `${x.name} setzen`, icon: 'pin', disabled: !running(), run: () => arm(t) }))]);

  return {
    panels: [{ id: 'templates', title: 'Vorlagen', icon: 'copy', group: 'scene', home: 'left', min: { w: 200, h: 140 }, mount(host, view) {
      const make = button('Auswahl als Vorlage sichern', () => void save().catch(fail), { icon: 'plus', primary: true }), body = h('div.ed-scroll'); host.append(h('div.ed-bar-row', make), body);
      const draw = () => {
        make.disabled = !can(); make.title = can() ? 'Danach beliebig oft setzen' : running() ? 'Wähle im Bild oder in der Hierarchie ein oder mehrere Objekte' : 'Starte zuerst eine Szene'; const l = list(), all = L.instances(store.data), keys = mine();
        clear(body, l.length ? l.map(([t, x]) => { const n = all.filter((i) => i.t === t), near = n.filter((i) => keys.has(i.scene)).length, parts = Object.keys(x.parts).length; return h('div.tp-row', { 'data-template': t, draggable: 'true', class: placing === t ? 'on' : '', title: `Ins Bild ziehen oder „Setzen“ und klicken`, ondragstart: (e: DragEvent) => { e.dataTransfer!.setData(MIME, t); e.dataTransfer!.effectAllowed = 'copy'; }, oncontextmenu: (e: MouseEvent) => { e.preventDefault(); openMenu(menu(t), e.clientX, e.clientY); } }, icon(parts > 1 ? 'folder' : 'cube'), h('div', h('b', x.name), h('small', `${parts} ${parts === 1 ? 'Teil' : 'Teile'} · ${n.length}-mal${near !== n.length ? `, ${near} hier` : ''}`)), button(placing === t ? 'Klicke ins Bild' : 'Setzen', () => arm(t), { disabled: !running() }), iconButton('more', 'Mehr', (e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(menu(t), r.left, r.bottom + 2); })); }) : h('div.tp-none', h('p', 'Eine Vorlage ist ein Objekt oder eine Gruppe, die an vielen Stellen steht. Änderst du sie an einer, ändert sie sich an allen, auch in anderen Szenen.'), h('ol', h('li', 'Wähle im Bild ein oder mehrere Objekte (Umschalt für weitere).'), h('li', 'Klicke oben auf „Auswahl als Vorlage sichern“.'), h('li', 'Setze sie, so oft du willst.'))));
      }; const later = () => whenFree(host, draw); draw(); refresh.add(later); view.tidy.add(() => refresh.delete(later)); view.tidy.add(store.section.watch(later)); view.tidy.add(selection.bus.on('change', later)); view.tidy.add(game.on('world', later)); view.tidy.add(game.bus.on('gone', later));
    } }],
    commands: [{ id: 'template.save', title: 'Auswahl als Vorlage sichern', group: 'Vorlagen', args: [{ name: 'name', type: 'string', optional: true }], when: can, run: (n?: string) => save(n) }, { id: 'template.place', title: 'Vorlage setzen', group: 'Vorlagen', args: [{ name: 'vorlage', type: 'string', options: () => list().map(([t]) => t), strict: true }, { name: 'x', type: 'number' }, { name: 'z', type: 'number' }], when: running, run: (t: string, x: number, z: number) => place(t, { x, z }) }, { id: 'template.stop', title: 'Vorlage weglegen', group: 'Vorlagen', key: 'Escape', local: true, when: () => !!placing, run: stop }],
  };
} } satisfies EditorModule;
