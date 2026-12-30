import type { Ctx, PanelView } from '../../core/module';
import { button, clear, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { sceneKey } from '../../../pack/shape/scene';
import type { ScenePart } from '../scene/game';
import type { Lost } from '../scene/game/check';
import { shape as terrain } from '../../../pack/shape/terrain';
import { noScene } from './empty';
import { nameOf } from '../scene/sources';
import type { Store } from '../scene/store';

/** Prüft nach jeder Änderung an Karte oder Gelände, ob vom Start aus noch alles zu Fuß erreichbar ist. */
export class Ways {
  result: { lost: Lost[]; stuck: boolean } | null = null; readonly changed = new Set<() => void>(); private timer = 0; private warned = '';
  constructor(private ctx: Ctx, private store: Store) {
    const later = () => { clearTimeout(this.timer); this.timer = window.setTimeout(() => { if (ctx.game.kit?.world && !ctx.game.kit.part<ScenePart>('scene').gizmo.dragging) this.run(false); }, 900); }; ctx.project.bus.on('section', (e) => { if (e.id === 'scene' || e.id === terrain.id) later(); }); ctx.game.on('world', () => { this.result = null; this.warned = ''; for (const f of this.changed) f(); });
  }
  run(tell: boolean) {
    const kit = this.ctx.game.kit; if (!kit?.world) return null; const r = (this.result = kit.part<ScenePart>('scene').check()); for (const l of r?.lost ?? []) if (l.ref && this.store.exists(l.ref)) l.name = nameOf(this.store, l.ref); for (const f of this.changed) f(); const key = r ? `${r.stuck}/${r.lost.map((l) => l.name).join()}` : '';
    if (r && (r.stuck || r.lost.length) && (tell || key !== this.warned)) this.ctx.dialogs.toast(r.stuck ? 'Der Startplatz ist verstellt: Von dort kommt niemand weg.' : `${r.lost.every((l) => l.why) ? 'Nicht dicht' : 'Nicht erreichbar'}: ${r.lost.slice(0, 3).map((l) => l.name).join(', ')}${r.lost.length > 3 ? ` und ${r.lost.length - 3} weitere` : ''}`, 'bad'); else if (tell && r) this.ctx.dialogs.toast('Alle Orte sind erreichbar.', 'good'); this.warned = key; return r;
  }
}
export function waysTab(host: HTMLElement, view: PanelView, ctx: Ctx, store: Store, ways: Ways): void {
  const body = h('div.ed-scroll.wo-ways'); host.append(body); const go = (l: Lost) => ctx.game.need().view.focus(l.x, 0.5, l.z, 5);
  const draw = () => {
    const b = store.base; if (!b) { clear(body, noScene(ctx, 'Sobald eine Szene läuft, lassen sich ihre Wege prüfen.')); return; } const r = ways.result, e = store.edits, made = Object.keys(e.made).length, moved = new Set([...Object.keys(e.changed), ...Object.keys(e.about).filter((x) => !x.startsWith('made:'))]).size, scope = store.scope;
    clear(body, h('h3.wo-h', 'Wege'), r?.stuck ? h('p.wo-bad', icon('warn'), 'Der Startplatz ist verstellt. Von dort kommt niemand weg.') : null, ...(r?.lost ?? []).map((l) => h('button.wo-lost', { type: 'button', title: 'Hinsehen', onclick: () => go(l) }, icon('warn'), h('span', l.name, l.why ? h('small', ` ${l.why}`) : null), h('small', `${Math.round(l.x)}, ${Math.round(l.z)}`))), r && !r.stuck && !r.lost.length ? h('p.wo-good', icon('check'), 'Alles ist vom Start aus erreichbar.') : null, !r ? h('p.wo-note', 'Geprüft wird von selbst nach jeder Änderung. Geschlossene Tore zählen dabei als offen.') : null, h('div.wo-pad', button('Jetzt prüfen', () => { ways.run(true); }, { icon: 'reload' })),
      h('h3.wo-h', 'Diese Szene'), ...(e.blank ? [h('p.wo-note', `Eigene Karte „${e.blank.title}“, ${e.blank.w} × ${e.blank.h} m.`), h('div.wo-pad', button('Karte einstellen …', () => void ctx.commands.run('map.settings'), { icon: 'grid' }))] : []), h('p.wo-note', `${made === 1 ? '1 eigenes Objekt' : `${made} eigene Objekte`}, ${moved === 1 ? '1 geändertes Ding' : `${moved} geänderte Dinge`} der Karte.`), b.region === 'hub' || e.blank ? h('p.wo-note', e.blank ? 'Alles gehört zu dieser Karte.' : 'Die Zuflucht ist immer dieselbe Karte. Änderungen gelten überall.') : h('div.wo-scope', { role: 'radiogroup', 'aria-label': 'Neues gilt für' }, h('p.wo-note', 'Karten entstehen bei jedem Aufbruch neu aus einem Startwert. Neue Änderungen gelten für:'), ...([['seed', 'Nur diese Karte', `Startwert ${b.spec.seed}`], ['all', 'Jede Karte dieser Szene', 'Eigene Objekte hängen sich an Start, Boss oder den nächsten Raum']] as const).map(([v, label, hint]) => h('label', { title: hint }, h('input', { type: 'radio', name: 'wo-scope', checked: scope === v ? 'checked' : undefined, onchange: () => { store.scope = v; draw(); } }), h('span', label, h('small', hint))))), h('p.wo-note', `Kennung: ${sceneKey(b.spec, store.scope === 'seed')}`), h('div.wo-pad', button('Alle Änderungen dieser Szene verwerfen', () => void ctx.commands.run('scene.resetEdits'), { disabled: !made && !moved })));
  };
  ways.changed.add(draw); view.tidy.add(() => ways.changed.delete(draw)); view.tidy.add(store.section.watch(() => { if (view.visible) draw(); })); view.tidy.add(ctx.game.on('world', () => draw())); draw(); if (store.base && !ways.result) setTimeout(() => ways.run(false), 200);
}
