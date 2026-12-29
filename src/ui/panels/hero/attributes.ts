/** Blatt „Werte“: vier Säulen, ihre Höhe ist das Attribut. Antippen zeigt vorher, was die nächsten Punkte bringen; das Plus darunter vergibt sie. */
import { ATTRIBUTE_IDS, ATTRIBUTE_NAME, type AttributeId } from '../../../contracts/meta';
import { MAX_LEVEL, attributeHint, attributeResetCost, resetAttributes, spendAttribute, statSheet, xpForLevel } from '../../../meta/actions';
import { Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h } from '../../core/dom';
import { nbsp, num, playtime } from '../../core/format';
import { bar, iconBtn } from '../../core/widgets';
import { engraved } from '../../icons/icon';
import type { HeroPage } from '../character';
import { plateImg } from '../stations/art/etch';
import { confirmReset, points } from './parts';
import { heights, PARTS, pointGain } from './pillars';
import { heroStill } from './still';

const STEPS = [1, 5, Infinity], stepName = (s: number) => (s === Infinity ? 'Alle' : `+${s}`), part = (id: keyof typeof PARTS) => plateImg('pillar-' + id, PARTS[id]);
/** Lange Namen brechen an der Fuge statt irgendwo */ const FOLD: Partial<Record<AttributeId, string>> = { dexterity: 'Geschick\u00adlichkeit' };

export function statsTab(ui: Ui, again: () => void): HeroPage {
  const { app } = ui, before = new Map<string, string>(); let step = 1, sel: AttributeId | null = null, /** Punkte in rascher Folge klingen höher */ row = 0, last = 0, raise: { id: AttributeId; from: number; n: number } | null = null;
  const amount = (s = step) => (s === Infinity ? app.character!.attributePoints : s);
  const spend = (id: AttributeId) => {
    const n = amount(), c = app.character!; before.clear(); for (const g of statSheet(app.profile, c)) for (const r of g.rows) before.set(r.id, r.text); sel = id; raise = { id, from: heights(c)[id].own, n };
    // Kein Hinweis je Punkt: Die Säule wächst sichtbar. Nur erreichte Ziele werden genannt.
    const r = app.act(spendAttribute(id, n)), now = performance.now(); row = now - last < 1200 ? Math.min(1, row + 0.1) : 0.4; last = now; if (r.ok) ui.audio.ui('ui_attribute', row); else ui.audio.ui('error'); if (!r.ok) { raise = null; ui.toast(r.message ?? 'Das geht gerade nicht.', 'bad'); } else for (const x of (r.message ?? '').split(' · ').slice(1)) ui.toast(x, 'good');
  };
  const reset = async () => { const c = app.character!; if (await confirmReset(ui, 'Attribute', attributeResetCost(app.profile, c))) { before.clear(); ui.act(resetAttributes()); } };
  /** Wächst erst nach dem Neuaufbau, sonst wäre die Bewegung sofort zu Ende */
  const grow = (own: HTMLElement, to: number, tag: HTMLElement) => { const r = raise!; raise = null; requestAnimationFrame(() => {
    if (ui.root.matches('.reduced')) return tag.remove(); own.animate?.([{ height: `${r.from}%` }, { height: `${to}%` }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.25)' }); const a = tag.animate?.([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-1.6rem)' }], { duration: 620, easing: 'ease-out' }); if (a) a.onfinish = a.oncancel = () => tag.remove(); else tag.remove();
  }); };

  const view = () => {
    const c = app.character!, cls = Classes.get(c.classId), groups = statSheet(app.profile, c), need = xpForLevel(c.level), top = c.level >= MAX_LEVEL, all = heights(c), free = c.attributePoints; if (step !== Infinity && step > free) step = 1;
    const at = sel ?? cls.primary, spent = ATTRIBUTE_IDS.some((a) => c.attributes[a] > cls.startAttributes[a]), fact = (k: string, v: string) => h('div', h('dt', k), h('dd', v)), n = Math.max(1, amount()), gains = pointGain(app.profile, c, at, n);
    const clear = iconBtn(ui, 'refresh', 'Attribute zurücksetzen', () => void reset(), 'reset'); (clear as HTMLButtonElement).disabled = !spent; clear.dataset.fk = 'attr-reset';
    const pillar = (id: AttributeId) => {
      const { own, gear, total } = all[id], lead = cls.primary === id, self = c.attributes[id], shaft = h('i.pl-own', { style: `height:${own.toFixed(1)}%` }, part('own')), tag = raise?.id === id ? h('b.pl-tag', `+${raise.n}`) : null; if (tag) grow(shaft, own, tag);
      return h('div.pl-col', { class: `${lead ? 'lead' : ''}${id === at ? ' sel' : ''}` },
        h('button.pl-pillar', { type: 'button', role: 'radio', 'aria-checked': String(id === at), 'data-fk': 'at-' + id, 'aria-label': `${ATTRIBUTE_NAME[id]}: ${num(total)}${lead ? ', Hauptattribut' : ''}${total > self ? `, davon ${num(total - self)} aus der Ausrüstung` : ''}`, onclick: () => { ui.click(); sel = id; before.clear(); again(); } },
          h('span.pl-hall', h('span.pl-top', engraved(id), h('i.pl-head', part(lead ? 'lead' : 'head'))), gear ? h('i.pl-gear', { style: `height:${gear.toFixed(1)}%` }, part('gear')) : null, shaft, tag), h('span.pl-foot', h('b', num(total))), h('span.pl-word', FOLD[id] ?? ATTRIBUTE_NAME[id])),
        h('button.plus.pl-plus', { type: 'button', disabled: !free || amount() > free, 'aria-label': `${ATTRIBUTE_NAME[id]} um ${n} erhöhen`, 'data-fk': id + '+', 'data-rapid': true, onclick: () => spend(id) }, `+${n}`));
    };
    return [
      h('section.hero-card', { style: `--c:${cls.color}` }, heroStill(ui, c),
        h('div.hero-id', h('p.eyebrow', cls.title), h('h3', c.name), h('p.dim', cls.name)),
        h('div.hero-xp', h('p', h('b', `Level ${c.level}`), h('span', top ? `Nachglut ${num(c.xp)} / ${num(need)}` : `${num(c.xp)} / ${num(need)} Erfahrung`)), bar(c.xp / need)),
        h('dl.hero-facts', fact('Läufe', num(c.stats.runs)), fact('Siege', num(c.stats.victories)), fact('Besiegt', num(c.stats.kills)), fact('Spielzeit', playtime(c.playTime)))),
      h('section.pl-main', h('header.col-head', points(free, 'Punkt', 'Punkte'), h('div.pl-tools', free > 1 ? h('div.segmented', { role: 'radiogroup', 'aria-label': 'Punkte je Schritt' }, STEPS.map((s) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(s === step), 'aria-label': s === Infinity ? 'Alle Punkte auf einmal' : `${s} ${s === 1 ? 'Punkt' : 'Punkte'} je Schritt`, disabled: s !== Infinity && s > free, 'data-fk': 'step-' + s, onclick: () => { ui.click(); step = s; before.clear(); again(); } }, stepName(s)))) : null, clear)),
        h('div.pl-row', { role: 'radiogroup', 'aria-label': 'Attribute' }, ATTRIBUTE_IDS.map(pillar))),
      h('section.pl-board', h('h4', ATTRIBUTE_NAME[at], at === cls.primary ? h('small', 'Am wichtigsten für dich') : null), h('p', nbsp(attributeHint(c.classId, at))),
        gains.length ? h('ul', gains.map((g) => h('li', h('span', g.label), h('small', g.from), h('i', '→'), h('b', g.to)))) : h('p.dim', `${n === 1 ? 'Ein einzelner Punkt ändert' : 'Diese Punkte ändern'} hier noch keine ganze Zahl.`), all[at].gear ? h('p.pl-note', h('i'), `${num(all[at].total - c.attributes[at])} von ${num(all[at].total)} kommen aus deiner Ausrüstung.`) : null),
      h('section.stat-col.scroll', { 'data-keep': 'stats' }, groups.slice(1).map((g) => h('div.stat-group', { tabindex: 0 }, h('h4', g.title), h('dl', g.rows.map((r) => h('div', { class: before.size && before.get(r.id) !== r.text ? 'changed' : '' }, h('dt', r.label, r.hint ? h('small', r.hint) : null), h('dd', r.text))))))),
    ];
  };
  return { view };
}
