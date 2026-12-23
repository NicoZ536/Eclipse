/** Blatt „Werte“: Held, Attributpunkte verteilen, alle Werte in Gruppen. */
import { ATTRIBUTE_IDS, ATTRIBUTE_NAME, type AttributeId } from '../../../contracts/meta';
import { MAX_LEVEL, attributeHint, attributeResetCost, resetAttributes, spendAttribute, statSheet, xpForLevel } from '../../../meta/actions';
import { Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { nbsp, num, playtime } from '../../core/format';
import { bar, btn } from '../../core/widgets';
import { engraved } from '../../icons/icon';
import type { HeroPage } from '../character';
import { heroFigure, ownCloak } from './figure';
import { confirmReset, points } from './parts';

export function statsTab(ui: Ui): HeroPage {
  const { app } = ui, before = new Map<string, string>(); /** Punkte in rascher Folge klingen höher */ let row = 0, last = 0;
  const spend = (id: AttributeId, n: number) => { before.clear(); for (const g of statSheet(app.profile, app.character!)) for (const r of g.rows) before.set(r.id, r.text); 
    // Kein Hinweis je Punkt – die Zahl springt sichtbar. Nur erreichte Ziele werden genannt.
    const r = app.act(spendAttribute(id, n)); const now = performance.now(); row = now - last < 1200 ? Math.min(1, row + 0.1) : 0.4; last = now; if (r.ok) ui.audio.ui('ui_attribute', row); else ui.audio.ui('error'); if (!r.ok) ui.toast(r.message ?? 'Das geht gerade nicht.', 'bad'); else for (const x of (r.message ?? '').split(' · ').slice(1)) ui.toast(x, 'good');
  };
  const reset = async () => { const c = app.character!; if (await confirmReset(ui, 'Attribute', attributeResetCost(app.profile, c))) { before.clear(); ui.act(resetAttributes()); } };
  const view = () => {
    const c = app.character!, cls = Classes.get(c.classId), groups = statSheet(app.profile, c), total = new Map(groups[0]!.rows.map((r) => [r.id, r.text])), need = xpForLevel(c.level), top = c.level >= MAX_LEVEL;
    const spent = ATTRIBUTE_IDS.some((a) => c.attributes[a] > cls.startAttributes[a]), fact = (k: string, v: string) => h('div', h('dt', k), h('dd', v));
    const plus = (id: AttributeId, n: number) => h('button.plus', { type: 'button', disabled: c.attributePoints < n, 'aria-label': `${ATTRIBUTE_NAME[id]} um ${n} erhöhen`, 'data-fk': `${id}+${n}`, 'data-rapid': true, onclick: () => spend(id, n) }, `+${n}`);
    return [
      h('section.hero-card', { style: `--c:${cls.color}` }, heroFigure(c.classId, c.equipment.weapon?.weapon ?? cls.weapons[0]!.type, cls.color, ownCloak(app, c)),
        h('div.hero-id', h('p.eyebrow', cls.title), h('h3', c.name), h('p.dim', cls.name)),
        h('div.hero-xp', h('p', h('b', `Level ${c.level}`), h('span', top ? `Nachglut ${num(c.xp)} / ${num(need)}` : `${num(c.xp)} / ${num(need)} Erfahrung`)), bar(c.xp / need)),
        h('dl.hero-facts', fact('Läufe', num(c.stats.runs)), fact('Siege', num(c.stats.victories)), fact('Besiegt', num(c.stats.kills)), fact('Spielzeit', playtime(c.playTime)))),
      h('section.attr-col', h('header.col-head', points(c.attributePoints, 'Punkt', 'Punkte'), btn(ui, 'Zurücksetzen', () => void reset(), { tone: 'quiet', icon: 'refresh', disabled: !spent, fk: 'attr-reset' })),
        h('ul.attrs.scroll', { 'data-keep': 'attrs' }, ATTRIBUTE_IDS.map((id) => {
          const own = c.attributes[id], sum = total.get(id) ?? String(own), all = sum.split(' ')[0]!, lead = cls.primary === id;
          return h('li', { class: lead ? 'lead' : '' }, h('span.attr-icon', engraved(id)), h('div.attr-text', h('h4', ATTRIBUTE_NAME[id], lead ? h('small', 'Hauptattribut') : null), h('p', nbsp(attributeHint(c.classId, id).replace(/^Je Punkt: /, '')))),
            h('div.attr-value', h('b', all), all !== String(own) ? h('small', `${own} + Ausrüstung`) : null), h('div.attr-plus', plus(id, 1), plus(id, 5)));
        }))),
      h('section.stat-col.scroll', { 'data-keep': 'stats' }, groups.slice(1).map((g) => h('div.stat-group', { tabindex: 0 }, h('h4', g.title), h('dl', g.rows.map((r) => h('div', { class: before.size && before.get(r.id) !== r.text ? 'changed' : '' }, h('dt', r.label, r.hint ? h('small', r.hint) : null), h('dd', r.text))))))),
    ];
  };
  return { view };
}
