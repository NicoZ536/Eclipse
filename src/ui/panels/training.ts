/** Trainingsplatz: Begleiter, Wanderer am Feuer, Kampflektionen. */
import type { WeaponType } from '../../contracts/ids';
import { Abilities, Classes, Companions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp, playtime } from '../core/format';
import { btn } from '../core/widgets';
import { ELEMENT_COLOR, engraved, icon } from '../icons/icon';
import { lessons, temper, type Device } from './buildings/lessons';
import { fellowRow, fellows, holder, onServer, restText, withOthers } from './buildings/partner';
import { shareLine } from '../screens/stand';
import { sharers } from '../../meta/worlds';
import { actBar, buildingView, detail, split, type BuildingView } from './buildings/shared';

export function trainingPanel(ui: Ui, arg?: string): View {
  const { app } = ui; let mate: string = app.settings.companion, hero = app.character?.id ?? '', weapon: WeaponType | null = null;
  const mates = () => {
    const all = Companions.all(), cur = all.find((c) => c.id === mate) ?? all[0]!, own = app.settings.companion === cur.id, coop = withOthers(ui), group = fellows(app);
    const list = h('div.tr-mates.scroll', { 'data-keep': 'mates' }, all.map((c) => h('button.tr-mate', { type: 'button', 'aria-pressed': String(c === cur), 'data-fk': c.id, style: `--c:${c.look?.tint ?? 'var(--line)'}`, onclick: () => { ui.click(); mate = c.id; view.redraw(); } }, h('span.tr-crest', engraved(c.id)), h('span', h('b', c.name), h('small', c.role), app.settings.companion === c.id ? h('small.with', coop ? 'Wartet am Feuer' : 'An deiner Seite') : null))));
    const kit = cur.abilities.map((id) => Abilities.find(id)).filter((a) => !!a);
    return split([fellowRow(group), list], detail('mate-' + cur.id, [h('div.al-head', h('span.tr-crest', { style: `--c:${cur.look?.tint ?? 'var(--line)'}` }, engraved(cur.id)), h('div', h('h3', cur.name), h('p.dim', cur.role))), h('p', nbsp(cur.desc)), kit.length ? [h('h4', 'Fähigkeiten'), h('ul.kit', kit.map((a) => h('li', { style: `--e:${ELEMENT_COLOR[a.element]}` }, h('span.rune', engraved(a.icon || a.id, a.element)), h('span', h('b', a.name), a.desc ? h('small', nbsp(a.desc)) : null))))] : null],
      actBar(ui, { label: own ? 'Begleitet dich' : 'Mitnehmen', icon: own ? 'check' : 'duo', block: coop ? restText(group.length) : null, settled: own, note: own ? 'Ist schon mit dir unterwegs.' : onServer(ui) ? 'Begleitet dich, solange du ohne Mitspieler unterwegs bist.' : 'Kommt in der Zuflucht sofort zu dir.', run: () => { ui.audio.ui('ui_join'); ui.keepOpen(() => app.setCompanion(cur.id)); ui.toast(`${cur.name} begleitet dich.`, 'good'); } })), 'mates');
  };
  const heroes = () => {
    const all = app.profile.characters, cur = all.find((c) => c.id === hero) ?? app.character!, cls = Classes.get(cur.classId), active = cur.id === app.character?.id, group = fellows(app), served = onServer(ui), coop = withOthers(ui), other = active ? undefined : holder(group, cur.classId);
    // Auf dem Spielserver wechselt der Raum den Wanderer; die Direktverbindung kann das nicht, dort muss die Gruppe erst auseinandergehen.
    const taken = other ? `Diese Klasse spielt schon ${other.name}. Jede gibt es in der Gruppe nur einmal.` : null, block = served ? taken : coop ? taken ?? (group.length > 1 ? 'In der Gruppe nicht möglich. Verlasse sie zuerst.' : 'Zu zweit nicht möglich. Trenne zuerst die Verbindung.') : null;
    const swap = () => { ui.click(); if (!served) { app.selectCharacter(cur.id); return app.enterHub(); } const r = app.coopHero(cur.id); if (r.ok) return ui.close(); ui.audio.ui('error'); ui.toast(r.message ?? 'Dieser Wanderer kann hier nicht mitspielen.', 'bad'); };
    const list = h('div.bl-grid.scroll', { 'data-keep': 'heroes' }, h('div.ar-rows', all.map((c) => h('button.bl-row', { type: 'button', 'aria-pressed': String(c === cur), 'data-fk': c.id, style: `--c:${Classes.get(c.classId).color}`, onclick: () => { ui.click(); hero = c.id; view.redraw(); } }, h('span.crest', engraved(c.classId)), h('span', h('b', c.name), h('small', Classes.get(c.classId).name.replace(/^(Der|Die) /, ''), c.id === app.character?.id ? h('span.gold', ', im Einsatz') : null)), h('span.tr-lvl', c.level))),
      h('button.bl-row.far', { type: 'button', disabled: coop || served, 'data-fk': 'new', onclick: () => { ui.click(); app.go('create'); } }, h('span.crest', icon('plus')), h('span', h('b', 'Neues Spiel'), h('small', coop || served ? 'Erst, wenn du den Raum verlässt' : 'Eigener Spielstand, alles von vorn')))));
    return split(list, detail('hero-' + cur.id, [h('div.al-head', { style: `--c:${cls.color}` }, h('span.crest.big', engraved(cur.classId)), h('div', h('h3', cur.name), h('p.dim', `${cls.name}, Level ${cur.level}`))), h('p', nbsp(cls.desc)), h('dl.facts', [['Spielzeit', playtime(cur.playTime)], ['Expeditionen', cur.stats.runs], ['Siege', cur.stats.victories], ['Bosse besiegt', cur.stats.bosses]].map(([k, v]) => [h('dt', k!), h('dd', v!)])), h('p.bl-note', active ? shareLine(app.profile, cur) ?? 'Zuflucht, Vorräte und Geschichte gehören nur diesem Wanderer.' : sharers(app.profile, app.character!).includes(cur) ? 'Lebt in derselben Zuflucht und nutzt dieselben Vorräte.' : 'Hat eine eigene Zuflucht mit eigenen Vorräten. Beim Wechseln kommst du dort an.')],
      actBar(ui, { label: active ? 'Im Einsatz' : 'Wechseln', icon: 'character', block, settled: active, note: active ? 'Mit diesem Wanderer bist du gerade hier.' : sharers(app.profile, app.character!).includes(cur) ? 'Kommt gleich ans Feuer.' : 'Du wechselst in die Zuflucht dieses Wanderers.', run: swap })));
  };
  const yard = () => {
    const c = app.character!, cls = Classes.get(c.classId), kinds = cls.weapons, held = c.equipment.weapon?.weapon, w = weapon && kinds.some((k) => k.type === weapon) ? weapon : kinds.some((k) => k.type === held) ? held! : kinds[0]!.type, device: Device = ui.input.device ?? (ui.input.touch ? 'touch' : 'mouse');
    return h('div.tr-yard.scroll', { 'data-keep': 'yard' }, h('header', h('p.bl-ask', `„${temper(c.classId)}“`), h('div.bl-quick', { role: 'radiogroup', 'aria-label': 'Waffe' }, kinds.map((k) => h('button.bl-chip', { type: 'button', role: 'radio', 'aria-checked': String(k.type === w), 'data-fk': 'yw-' + k.type, onclick: () => { ui.click(); weapon = k.type; view.redraw(); } }, icon(k.type), h('span', k.name))))),
      h('div.tr-lessons', lessons(c.classId, w, device, app.settings, fellows(app).length).map((l) => h('section', engraved(l.icon, l.element), h('div', h('h3', l.title), h('kbd', l.how), h('p', l.text))))), h('footer', h('p.dim', 'Die Puppen draußen auf dem Platz halten jeden Schlag aus. Dort kannst du gefahrlos üben.'), btn(ui, 'Zu den Puppen', () => ui.close(), { icon: 'training' })));
  };
  const view: BuildingView = buildingView(ui, 'training', [{ id: 'mates', label: 'Begleiter', icon: 'duo', draw: mates }, { id: 'heroes', label: 'Wanderer', icon: 'character', draw: heroes }, { id: 'yard', label: 'Übungsplatz', short: 'Übung', icon: 'training', draw: yard }], { start: arg });
  return view;
}
