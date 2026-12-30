import type { EditorModule, PanelView } from '../../core/module';
import type { Command } from '../../core/commands';
import { clear, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { shape as envShape } from '../../../pack/shape/environment';
import { shape as terrainShape } from '../../../pack/shape/terrain';
import { libraryOf } from '../scene';
import { storeOf } from '../scene/store';
import { Air, airTab } from './air';
import { searchSources } from '../../core/search';
import { flatCreations } from '../scene/create';
import { Placer, createInView, objectsTab } from './objects';
import { Ground, groundTab } from './ground';
import { Ways, waysTab } from './ways';
import './world.css';

const TABS = [['objects', 'Objekte', 'cube'], ['ground', 'Gelände', 'grid'], ['air', 'Licht', 'light'], ['ways', 'Prüfen', 'check']] as const;
type Tab = (typeof TABS)[number][0];
/** Welt-Editor: Requisiten platzieren und streuen, Gelände malen, Licht und Wetter einstellen, Wege prüfen. */
export default { id: 'world', title: 'Welt', setup(ctx) {
  const store = storeOf(ctx), lib = libraryOf(ctx), placer = new Placer(ctx, store), ground = new Ground(ctx, store, ctx.project.section(terrainShape)), air = new Air(ctx, store, ctx.project.section(envShape)), ways = new Ways(ctx, store); let tab: Tab = 'objects', show: ((t: Tab) => void) | null = null;
  const open = (t: Tab) => { tab = t; ctx.dock.open('world'); show?.(t); }, running = () => !!ctx.game.kit?.world;
  // Zwei Pinsel zugleich gibt es nicht: Wer einen nimmt, legt den anderen weg
  placer.taken = () => ground.stop(); ground.taken = () => placer.stop();
  const commands: Command[] = [
    { id: 'world.objects', title: 'Requisiten platzieren', group: 'Welt', key: 'Shift+P', run: () => open('objects') }, { id: 'world.ground', title: 'Gelände bearbeiten', group: 'Welt', key: 'Shift+B', run: () => open('ground') }, { id: 'world.air', title: 'Licht und Wetter einstellen', group: 'Welt', run: () => open('air') }, { id: 'world.roomAir', title: 'Licht nur für einen Raum einstellen', group: 'Welt', when: running, run: () => { if (air.room < 0) throw new Error('Stelle den Helden in einen Raum, oder wähle einen in der Hierarchie unter „Gelände“.'); air.reach = 'room'; open('air'); air.look(true); } },
    { id: 'world.check', title: 'Wege prüfen', group: 'Welt', when: running, run: () => { open('ways'); return ways.run(true); } },
    { id: 'world.setTime', title: 'Tageszeit setzen', group: 'Welt', when: running, args: [{ name: 'Stunde', type: 'number', min: 0, max: 24 }], run: (v: number) => air.time(v, false) }, { id: 'world.mood', title: 'Stimmung setzen', group: 'Welt', when: running, args: [{ name: 'Vorlage', type: 'string', options: () => air.moods }], run: (id: string) => air.mood(id) },
    { id: 'world.resetAir', title: 'Licht und Wetter wie im Spiel', group: 'Welt', when: running, run: () => air.reset() }, { id: 'world.resetGround', title: 'Gelände dieser Szene zurücksetzen', group: 'Welt', when: running, run: () => ground.reset() },
    { id: 'world.put', title: 'Requisite setzen', group: 'Welt', when: running, args: [{ name: 'Art', type: 'string', options: () => lib.kinds.map((k) => k.kind) }, { name: 'x', type: 'number' }, { name: 'z', type: 'number' }, { name: 'Drehung', type: 'number', optional: true }, { name: 'Größe', type: 'number', optional: true, min: 0.05, max: 20 }, { name: 'Spielart', type: 'integer', optional: true }], run: (kind: string, x: number, z: number, turn = 0, scale = 1, variant = 0) => placer.put([{ kind, x, z, turn, scale, variant }]) },
    { id: 'brush.end', title: 'Pinsel weglegen', group: 'Welt', key: 'Escape', local: true, when: () => placer.active || ground.active, run: () => { placer.stop(); ground.stop(); } },
  ];
  searchSources.set('create', () => (running() ? flatCreations().map((c) => ({ label: `${c.label} erstellen`, note: c.hint ?? 'setzt es in die Bildmitte', icon: 'plus', lead: 3, run: () => createInView(ctx, store, c) })) : []));
  ctx.tool({ id: 'place', title: 'Requisiten platzieren', icon: 'plus', group: 'world', command: 'world.objects', active: () => placer.active }); ctx.tool({ id: 'paint', title: 'Gelände bearbeiten', icon: 'grid', group: 'world', command: 'world.ground', active: () => ground.active });
  ctx.menu('Szene/Welt', () => TABS.map(([t, label, i]) => ({ label, icon: i, run: () => open(t) })));
  return { commands, panels: [{ id: 'world', title: 'Welt', icon: 'world', group: 'create', home: 'right', min: { w: 240, h: 220 }, mount(host, view) {
    const bar = h('div.wo-tabs', { role: 'tablist' }), body = h('div.wo-body'); host.append(bar, body); const pages = new Map<Tab, HTMLElement>(), build: Record<Tab, (el: HTMLElement, v: PanelView) => void> = { objects: (el, v) => objectsTab(el, v, ctx, store, lib, placer), ground: (el, v) => groundTab(el, v, ctx, ground), air: (el, v) => airTab(el, v, ctx, air), ways: (el, v) => waysTab(el, v, ctx, store, ways) };
    const draw = (t: Tab) => { if (t !== 'objects') placer.stop(); if (t !== 'ground') ground.stop(); tab = t; clear(bar, ...TABS.map(([id, label, i]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === t), title: id === 'air' ? 'Licht, Himmel und Wetter' : label, onclick: () => draw(id) }, icon(i), h('span', label)))); let p = pages.get(t); if (!p) { p = h('div.wo-page'); pages.set(t, p); body.append(p); build[t](p, view); } for (const [id, el] of pages) el.hidden = id !== t; };
    show = draw; draw(tab); view.tidy.add(() => { show = null; placer.stop(); ground.stop(); }); view.onVisible((on) => { if (!on) { placer.stop(); ground.stop(); } });
  } }] };
} } satisfies EditorModule;
