/** Hafen auf der gemeinsamen Bühne: das Bild vom Alten Steg, daneben Swantjes Boot und Onnos Küche in einer Liste, dazu das Blatt zum Gewählten. */
import { BOAT_STEPS, MEALS } from '../../data/harbor';
import { canAfford, harborView, orderMeal, upgradeBoat } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp } from '../core/format';
import { icon } from '../icons/icon';
import { fellows } from './buildings/partner';
import { lackShort, listed } from './buildings/lack';
import { actBar, pips, purse } from './buildings/shared';
import { harborArt } from './stations/art/harbor';
import { plateImg } from './stations/art/etch';
import { portrait } from './stations/portrait';
import { listRow, sheetHead, stationView, type Sheet, type StageView } from './stations/stage';

const STEP_ICON = ['oar', 'shield', 'bag'];
export function harborPanel(ui: Ui): View {
  const { app } = ui, now = () => harborView(app.profile);
  const person = (id: string, name: string, role: string, said: string) => h('div.hf-one', h('span.hf-face', portrait(id)), h('div.st-say', h('h3', name, h('small', role)), h('p', nbsp(`„${said}“`))));
  const scene = () => { const v = now(); return [h('div.hf-scene', plateImg(`harbor-${v.level}`, harborArt(v.level), 'hf-plate')), h('div.hf-folk', person('npc_swantje', 'Swantje', 'Bootsbauerin', v.level < BOAT_STEPS.length ? 'Ein gutes Boot bringt euch auch wieder heim.' : 'Besser wird es nicht. Fahrt vorsichtig!'), person('npc_onno', 'Onno', 'Fischer und Koch', v.meal ? `${v.meal.name} ist fertig. Esst, solange es warm ist!` : 'Mit leerem Magen fährt hier keiner los!'))]; };
  const boat = () => { const v = now(); return { cls: 'harbor', list: h('div.st-entries.scroll', { 'data-keep': 'boat' }, h('section', h('h4', 'Euer Boot', pips(v.level, BOAT_STEPS.length)), BOAT_STEPS.map((s, i) => listRow(ui, { id: 'boat-' + i, icon: i < v.level ? 'check' : STEP_ICON[i]!, title: s.name, sub: s.desc, cls: i < v.level ? 'owned' : i > v.level ? 'far' : '', mark: i < v.level ? h('small', 'Fertig') : null, pick: (id) => view.pick(id) })))) }; };
  const food = () => { const v = now(); return { cls: 'harbor', list: h('div.st-entries.scroll', { 'data-keep': 'food' }, h('section', h('h4', 'Onnos Küche', h('small', 'Eine Mahlzeit je Expedition')), MEALS.map((m) => listRow(ui, { id: 'dish-' + m.id, icon: m.icon, title: m.name, sub: m.desc, mark: v.meal?.id === m.id ? h('em', 'Bestellt') : null, pick: (id) => view.pick(id) })))) }; };
  const within = (ids: string[]) => (by: 1 | -1) => view.pick(ids[(ids.indexOf(view.picked ?? '') + by + ids.length) % ids.length]!), stepBoat = within(BOAT_STEPS.map((_, i) => 'boat-' + i)), stepFood = within(MEALS.map((m) => 'dish-' + m.id));
  const sheet = (id: string | null): Sheet | null => {
    const v = now(), n = id?.startsWith('boat-') ? +id.slice(5) : -1, s = BOAT_STEPS[n], m = MEALS.find((x) => 'dish-' + x.id === id);
    if (s) return { key: id!, step: stepBoat, head: sheetHead(h('span.rune.big', icon(n < v.level ? 'check' : STEP_ICON[n]!)), s.name, `Ausbau ${n + 1} von ${BOAT_STEPS.length} · Swantje`), brief: [h('p', nbsp(s.desc)), h('p.bl-note', fellows(app).length > 1 ? 'In der Gruppe fahrt ihr mit dem besten Boot.' : 'Gilt auf jeder Fahrt und bleibt für immer.')],
      foot: actBar(ui, n < v.level ? { label: 'Fertig', icon: 'check', settled: true, run: () => {} } : { label: 'Ausbauen', icon: 'hammerup', cost: n === v.level ? v.cost : null, block: n > v.level ? `Zuerst ist das hier dran: ${BOAT_STEPS[v.level]!.name}.` : null, fk: 'boat', run: () => ui.act(upgradeBoat(), undefined, 'build_up') }) };
    if (!m) return null; const on = v.meal?.id === m.id;
    return { key: id!, step: stepFood, head: sheetHead(h('span.rune.big', icon(m.icon)), m.name, 'Mahlzeit · Onno'), brief: [h('p', nbsp(m.desc)), h('p.bl-note', on ? 'Gilt, sobald ihr aufbrecht.' : v.meal ? `Ersetzt: ${v.meal.name}` : 'Es gilt immer nur eine Mahlzeit.')],
      foot: actBar(ui, on ? { label: 'Steht bereit', icon: 'check', settled: true, run: () => {} } : { label: v.meal ? 'Umbestellen' : 'Bestellen', icon: 'check', cost: v.mealCost, fk: 'meal', run: () => ui.act(orderMeal(m.id)) }) };
  };
  const view: StageView = stationView(ui, { id: 'harbor', title: 'Hafen', icon: 'anchor', name: 'Swantje', role: 'Bootsbauerin', said: '', face: 'npc_swantje', purse: () => purse(ui, ui.phone ? ['gold', 'seaamber'] : ['gold', 'essence', 'seaamber']) },
    [{ id: 'boat', label: 'Boot ausbauen', icon: 'oar', eager: true, draw: boat, sheet, first: () => 'boat-' + Math.min(now().level, BOAT_STEPS.length - 1),
      choice: () => { const v = now(), s = BOAT_STEPS[v.level], ok = !!v.cost && canAfford(app.profile, v.cost); return { label: 'Boot ausbauen', text: 'Damit ihr schneller und sicherer fahrt.', good: ok, note: !s || !v.cost ? 'Euer Boot ist fertig ausgebaut.' : ok ? `${s.name}: ${listed(v.cost)}` : lackShort(app.profile, v.cost) }; } },
    { id: 'food', label: 'Essen bestellen', icon: 'heart', eager: true, draw: food, sheet, first: () => 'dish-' + (now().meal ?? MEALS[0]!).id,
      choice: () => { const v = now(); return { label: 'Essen bestellen', text: 'Stärkt euch auf der nächsten Expedition.', good: !v.meal && canAfford(app.profile, v.mealCost), note: v.meal ? `${v.meal.name} steht bereit.` : listed(v.mealCost) }; } }], { back: () => null, scene, purpose: 'Hier macht ihr euch bereit für die Fahrt übers Nebelmeer.' });
  return view;
}
