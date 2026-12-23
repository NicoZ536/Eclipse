/** Trainingsplatz: Die Begleiter stehen in einer Reihe, daneben die eigenen Wanderer und Tallas Lektionen für Klasse und Waffe. */
import type { WeaponType } from '../../contracts/ids';
import { sharers } from '../../meta/worlds';
import { Abilities, Classes, Companions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp, playtime } from '../core/format';
import { btn } from '../core/widgets';
import { ELEMENT_COLOR, engraved, icon } from '../icons/icon';
import { shareLine } from '../screens/stand';
import { chainLength, finisher, lessons, temper, type Device } from './buildings/lessons';
import { fellowRow, fellows, holder, onServer, restText, withOthers } from './buildings/partner';
import { actBar } from './buildings/shared';
import { heroFigure } from './hero/figure';
import { plateImg } from './stations/art/etch';
import { lineup, yardBack, yardFront } from './stations/art/yard';
import { portrait } from './stations/portrait';
import { stationView, type Sheet, type StageView } from './stations/stage';

/** Wo auf dem Bildnis das Gesicht sitzt, in Prozent von links und oben: Bögen und Stäbe ragen über den Kopf hinaus */
const FACE: Record<string, [x: number, y: number]> = { c_guardian: [42, 11], c_arcanist: [69, 30], c_hunter: [32, 17], c_healer: [62, 28] };

export function trainingPanel(ui: Ui, arg?: string): View {
  const { app } = ui; let weapon: WeaponType | null = null; const choose = (id: string) => () => { ui.click(); view.pick(id); }, tintOf = (c: { look?: { tint?: string } | null }) => c.look?.tint ?? 'var(--line)';

  // ---- Begleiter
  const mates = () => {
    const coop = withOthers(ui), own = app.settings.companion;
    return { cls: 'mates', list: [fellowRow(fellows(app)), h('div.yard-line', plateImg('lineup', lineup), Companions.all().map((c) => h('button.yard-mate', { type: 'button', 'data-pick': c.id, 'data-fk': c.id, 'aria-pressed': 'false', class: own === c.id ? 'own' : '', style: `--c:${tintOf(c)}`, onclick: choose(c.id) },
      h('span.yard-body', portrait(c.id) ?? engraved(c.id)), h('span.yard-plate', h('b', c.name), h('small', c.role), own === c.id ? h('small.with', icon(coop ? 'campfire' : 'check'), coop ? 'Wartet' : 'Dabei') : null))))] };
  };
  const mate = (id: string | null): Sheet | null => {
    const c = Companions.all().find((x) => x.id === id); if (!c) return null; const own = app.settings.companion === c.id, coop = withOthers(ui), kit = c.abilities.map((x) => Abilities.find(x)).filter((a) => !!a), ids = Companions.all().map((x) => x.id as string);
    return { key: 'mate-' + c.id, step: (by) => view.pick(ids[(ids.indexOf(c.id) + by + ids.length) % ids.length]!), head: h('div.yard-intro', { style: `--c:${tintOf(c)}` }, h('span.yard-face', { style: `--fx:-${(FACE[c.id] ?? [50, 14])[0]}%;--fy:-${(FACE[c.id] ?? [50, 14])[1]}%` }, portrait(c.id) ?? engraved(c.id)), h('div', h('h3', c.name), h('p', c.role))), brief: h('p.lib-text', nbsp(c.desc)),
      more: kit.length ? h('div', h('h4', 'Fähigkeiten'), h('ul.yard-kit', kit.map((a) => h('li', { style: `--e:${ELEMENT_COLOR[a.element]}` }, h('span.rune', engraved(a.icon || a.id, a.element)), h('span', h('b', a.name), a.desc ? h('small', nbsp(a.desc)) : null))))) : null,
      foot: actBar(ui, { label: own ? 'Begleitet dich' : 'Mitnehmen', icon: own ? 'check' : 'duo', block: coop ? restText(fellows(app).length) : null, settled: own, note: own ? 'Ist schon mit dir unterwegs.' : onServer(ui) ? 'Begleitet dich, solange du ohne Mitspieler unterwegs bist.' : 'Kommt in der Zuflucht sofort zu dir.', run: () => { ui.audio.ui('ui_join'); ui.keepOpen(() => app.setCompanion(c.id)); ui.toast(`${c.name} begleitet dich.`, 'good'); } }) };
  };

  // ---- Wanderer
  const heroes = () => {
    const held = withOthers(ui) || onServer(ui); return { cls: 'heroes', list: h('div.yard-heroes.scroll', { 'data-keep': 'heroes' }, app.profile.characters.map((c) => { const cls = Classes.get(c.classId), here = c.id === app.character?.id; return h('button.yard-hero', { type: 'button', 'data-pick': c.id, 'data-fk': c.id, 'aria-pressed': 'false', class: here ? 'own' : '', style: `--c:${cls.color}`, onclick: choose(c.id) }, h('span.yard-body', heroFigure(c.classId, c.equipment.weapon?.weapon ?? cls.weapons[0]!.type, cls.color, c.tint)), h('span.yard-plate', h('b', c.name), h('small', cls.name.replace(/^(Der|Die) /, '')), here ? h('small.gold', 'Im Einsatz') : null), h('i.yard-level', c.level)); }),
      h('button.yard-hero.fresh', { type: 'button', disabled: held, 'data-fk': 'new', onclick: () => { ui.click(); app.go('create'); } }, h('span.yard-body', icon('plus')), h('span.yard-plate', h('b', 'Neues Spiel'), h('small', held ? 'Erst, wenn du den Raum verlässt' : 'Eigener Spielstand, alles von vorn')))) };
  };
  const hero = (id: string | null): Sheet | null => {
    const c = app.profile.characters.find((x) => x.id === id); if (!c) return null; const cls = Classes.get(c.classId), active = c.id === app.character?.id, group = fellows(app), served = onServer(ui), coop = withOthers(ui), other = active ? undefined : holder(group, c.classId), shared = sharers(app.profile, app.character!).includes(c);
    // Auf dem Spielserver wechselt der Raum den Wanderer; die Direktverbindung kann das nicht, dort muss die Gruppe erst auseinandergehen.
    const taken = other ? `Diese Klasse spielt schon ${other.name}. Jede gibt es in der Gruppe nur einmal.` : null, block = served ? taken : coop ? taken ?? (group.length > 1 ? 'In der Gruppe nicht möglich. Verlasse sie zuerst.' : 'Zu zweit nicht möglich. Trenne zuerst die Verbindung.') : null;
    const swap = () => { ui.click(); if (!served) { app.selectCharacter(c.id); return app.enterHub(); } const r = app.coopHero(c.id); if (r.ok) return ui.close(); ui.audio.ui('error'); ui.toast(r.message ?? 'Dieser Wanderer kann hier nicht mitspielen.', 'bad'); };
    return { key: 'hero-' + c.id, head: h('div.yard-intro', { style: `--c:${cls.color}` }, h('span.crest.yard-crest', engraved(c.classId)), h('div', h('h3', c.name), h('p', `${cls.name}, Level ${c.level}`))),
      brief: [h('ul.yard-facts', ([['Expeditionen', c.stats.runs], ['Siege', c.stats.victories], ['Bosse', c.stats.bosses], ['Spielzeit', playtime(c.playTime)]] as const).map(([k, v]) => h('li', h('b', v), h('small', k)))), h('p.bl-note', active ? shareLine(app.profile, c) ?? 'Zuflucht, Vorräte und Geschichte gehören nur diesem Wanderer.' : shared ? 'Lebt in derselben Zuflucht und nutzt dieselben Vorräte.' : 'Hat eine eigene Zuflucht mit eigenen Vorräten. Beim Wechseln kommst du dort an.')], more: h('p.lib-text', nbsp(cls.desc)),
      foot: actBar(ui, { label: active ? 'Im Einsatz' : 'Wechseln', icon: 'character', block, settled: active, note: active ? 'Mit diesem Wanderer bist du gerade hier.' : shared ? 'Kommt gleich ans Feuer.' : 'Du wechselst in die Zuflucht dieses Wanderers.', run: swap }) };
  };

  // ---- Übungsplatz
  const yard = () => {
    const c = app.character!, cls = Classes.get(c.classId), kinds = cls.weapons, held = c.equipment.weapon?.weapon, w = weapon && kinds.some((k) => k.type === weapon) ? weapon : kinds.some((k) => k.type === held) ? held! : kinds[0]!.type, device: Device = ui.input.device ?? (ui.input.touch ? 'touch' : 'mouse'), kind = kinds.find((k) => k.type === w)!, n = chainLength(kind.light), last = finisher(kind.light);
    return { cls: 'yard', list: h('div.yard-drill.scroll', { 'data-keep': 'yard' },
      h('div.yard-bout', portrait('training_dummy', 'yard-dummy') ?? icon('training'), h('div', h('p.yard-shout', `„${temper(c.classId)}“`), h('div.yard-arms', { role: 'radiogroup', 'aria-label': 'Waffe' }, kinds.map((k) => h('button.bl-chip', { type: 'button', role: 'radio', 'aria-checked': String(k.type === w), 'data-fk': 'yw-' + k.type, onclick: () => { ui.click(); weapon = k.type; view.redraw(); } }, icon(k.type), h('span', k.name)))),
        n > 1 ? h('div.yard-chain', { role: 'img', 'aria-label': `Angriffskette mit ${n} Schlägen` }, Array.from({ length: n }, (_, i) => h('i', { class: i === n - 1 && last ? 'last' : '' }, i + 1))) : null)),
      h('div.yard-lessons', lessons(c.classId, w, device, app.settings, fellows(app).length).map((l) => h('section.yard-lesson', h('span.yard-sign', engraved(l.icon, l.element)), h('h3', l.title), h('kbd', l.how), h('p', l.text))))),
      foot: h('footer.st-foot', h('p', h('b', 'Probier es aus!'), ' Die Puppen im Hof halten jeden Schlag aus.'), btn(ui, 'Zu den Puppen', () => ui.close(), { icon: 'training', cls: 'quiet', fk: 'dummies' })) };
  };
  const view: StageView = stationView(ui, 'training', [
    { id: 'mates', label: 'Begleiter', icon: 'duo', draw: mates, sheet: mate, first: () => (Companions.find(app.settings.companion) ?? Companions.all()[0])?.id ?? null },
    { id: 'heroes', label: 'Wanderer', icon: 'character', draw: heroes, sheet: hero, first: () => app.character?.id ?? null },
    { id: 'yard', label: 'Übungsplatz', short: 'Übung', icon: 'training', draw: yard },
  ], { start: arg, back: () => plateImg('yard-back', yardBack), front: () => plateImg('yard-front', yardFront, 'front') });
  return view;
}
