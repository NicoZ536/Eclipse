/** Hafen der Zuflucht: links Swantjes Boot mit drei Ausbauten, rechts Onnos Speisetafel. Alles auf einen Blick, ohne Reiter. */
import { BOAT_STEPS, MEALS } from '../../data/harbor';
import { harborView, orderMeal, upgradeBoat } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { nbsp } from '../core/format';
import { frame } from '../core/widgets';
import { icon } from '../icons/icon';
import { actBar, pips, purse } from './buildings/shared';
import { harborArt } from './stations/art/harbor';
import { plateImg } from './stations/art/etch';
import { fellows } from './buildings/partner';

const STEP_ICON = ['oar', 'shield', 'bag'];
export function harborPanel(ui: Ui): View {
  const { app } = ui; let dish = harborView(app.profile).meal?.id ?? MEALS[0]!.id;
  const tools = h('div.bl-tools'), scene = h('section.hf-scene'), boat = h('section.hf-boat'), table = h('section.hf-table'), el = frame(ui, { title: 'Hafen', icon: 'anchor', cls: 'building b-harbor solo-keeper', tools }, [h('div.hf-all.scroll', { 'data-keep': 'harbor' }, scene, boat, table)]);
  const draw = () => {
    const v = harborView(app.profile), next = BOAT_STEPS[v.level], cur = MEALS.find((m) => m.id === dish)!;
    redraw(tools, [purse(ui, ui.phone ? ['gold', 'seaamber'] : ['gold', 'essence', 'seaamber'])]); redraw(scene, [plateImg(`harbor-${v.level}`, harborArt(v.level), 'hf-plate')]);
    redraw(boat, [h('header.hf-head', h('div', h('h3', 'Euer Boot'), h('small', 'Swantje, Bootsbauerin')), pips(v.level, BOAT_STEPS.length, 'big')),
      h('ol.hf-steps', BOAT_STEPS.map((s, i) => h('li', { class: i < v.level ? 'done' : i === v.level ? 'next' : 'later' }, h('span.rune', icon(i < v.level ? 'check' : STEP_ICON[i]!)), h('span', h('b', s.name), h('small', nbsp(s.desc)))))),
      actBar(ui, next ? { label: 'Einbauen', icon: 'hammerup', cost: v.cost, fk: 'boat', note: fellows(app).length > 1 ? 'In der Gruppe fahrt ihr mit dem besten Boot.' : null, run: () => ui.act(upgradeBoat(), undefined, 'build_up') } : { label: 'Fertig ausgebaut', icon: 'check', settled: true, note: '„Besser wird es nicht. Fahrt vorsichtig!“', run: () => {} })]);
    redraw(table, [h('header.hf-head', h('div', h('h3', 'Onnos Küche'), h('small', 'Eine Mahlzeit für die nächste Expedition'))),
      h('div.hf-menu', { role: 'radiogroup', 'aria-label': 'Mahlzeit' }, MEALS.map((m) => h('button.hf-dish', { type: 'button', role: 'radio', 'aria-checked': String(m.id === dish), 'data-fk': 'dish-' + m.id, onclick: () => { ui.click(); dish = m.id; draw(); } }, h('span.rune', icon(m.icon)), h('span', h('b', m.name), h('small', nbsp(m.desc))), v.meal?.id === m.id ? h('em', 'Bestellt') : null))),
      actBar(ui, v.meal?.id === dish ? { label: 'Steht bereit', icon: 'check', settled: true, note: 'Gilt, sobald ihr aufbrecht.', run: () => {} } : { label: v.meal ? 'Umbestellen' : 'Bestellen', icon: 'check', cost: v.mealCost, fk: 'meal', note: v.meal ? `Ersetzt: ${v.meal.name}` : cur.name, run: () => ui.act(orderMeal(dish)) })]);
  };
  draw(); return { el, update: draw };
}
