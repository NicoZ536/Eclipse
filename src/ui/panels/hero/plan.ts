/** „Alles anlegen“, bevor es geschieht: was getauscht wird, was es bringt und was dabei verloren geht. Jedes Stück lässt sich herausnehmen. */
import { statSheet } from '../../../meta/actions';
import type { CharacterSave, ItemInstance } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h, redraw, type Child } from '../../core/dom';
import { SLOT_NAME, nbsp, num, num1 } from '../../core/format';
import { engraved, icon } from '../../icons/icon';
import { itemTitle, rarityStyle } from '../itemview';
import { ware } from '../wares';
import { NIL, planBest, type Change, type Plan, type Swap } from './better';
import { rarityMark } from './raritymark';
import { fold } from '../../core/fold';

const percent = (v: number) => (Math.abs(v) < NIL ? '±0' : (v > 0 ? '+' : '−') + num1(Math.abs(v))), tone = (v: number) => (Math.abs(v) < NIL ? '' : v > 0 ? 'good' : 'bad');
const picture = (it: ItemInstance | null, s: Swap) => (it ? h('span.cell.it', { class: 'q-' + it.rarity, style: rarityStyle(it) }, ware(it), rarityMark(it.rarity)) : h('span.cell.vacant', engraved(s.slot)));
const total = (ui: Ui, c: CharacterSave, id: string) => Number(statSheet(ui.app.profile, c).flatMap((g) => g.rows).find((r) => r.id === id)?.text.replace(/\./g, '') ?? 0);
const changes = (title: string, cls: string, l: Change[]): Child => (l.length ? h('section.plan-list', { class: cls }, h('h4', title), h('ul', l.map((c) => h('li', h('b', c.name, c.from && c.to && c.from !== '–' && c.to !== '–' ? h('em', nbsp(`${c.from} → ${c.to}`)) : null), h('span', nbsp(c.text)))))) : null);

/** Fragt nach und liefert den Plan, wie er zuletzt dastand; null = abgebrochen oder nichts übrig */
export async function askPlan(ui: Ui): Promise<Plan | null> {
  const p = ui.app.profile, c = ui.app.character!, skip = new Set<string>(), first = planBest(p, c); if (!first) return null;
  /** Herausgenommenes bleibt als Zeile stehen, damit ein zweiter Tipp es zurückholt */
  const left = new Map<string, Swap>(); let plan: Plan | null = first; const box = h('div.plan.scroll', { 'data-keep': 'plan' });
  const sum = (id: string, label: string, glyph: string) => { const a = total(ui, c, id), b = plan ? total(ui, plan.after, id) : a, v = a ? (b / a - 1) * 100 : 0; return h('div.plan-sum', icon(glyph), h('small', label), h('b', nbsp(`${num(a)} → ${num(b)}`)), h('em', { class: tone(v) }, nbsp(`${percent(v)} %`))); };
  const row = (s: Swap, on: boolean) => h('li', { class: on ? '' : 'out' }, h('button.plan-row', { type: 'button', role: 'switch', 'aria-checked': String(on), 'data-fk': 'plan-' + s.next.uid, 'aria-label': `${itemTitle(s.next)} statt ${s.prev ? itemTitle(s.prev) : 'leerem Platz'}, Schaden ${percent(s.damage)} %, Schutz ${percent(s.toughness)} %`,
    onclick: () => { ui.click(); if (on) { skip.add(s.next.uid); left.set(s.next.uid, s); } else { skip.delete(s.next.uid); left.delete(s.next.uid); } plan = planBest(p, c, skip); draw(); } },
    picture(s.prev, s), icon('arrow'), picture(s.next, s), h('span.plan-name', h('b', { style: rarityStyle(s.next) }, fold(itemTitle(s.next))), h('small', s.prev ? `statt ${fold(itemTitle(s.prev))}` : `${SLOT_NAME[s.slot]}, bisher leer`)),
    h('span.plan-gain', h('b', { class: tone(s.damage) }, icon('physical'), percent(s.damage)), h('b', { class: tone(s.toughness) }, icon('guardian'), percent(s.toughness))), h('i.plan-check', icon('check'))));
  const draw = () => redraw(box, [h('div.plan-sums', sum('damage', 'Angriff', 'physical'), sum('toughness', 'Schutz', 'guardian')),
    changes('Geht verloren oder wird schwächer', 'loses', plan?.lost ?? []), plan && !plan.lost.length ? h('p.dim', 'Keine Prägung, kein Set-Bonus und keine besondere Wirkung geht verloren.') : null,
    h('ul.plan-rows', plan?.swaps.map((s) => row(s, true)), [...left.values()].map((s) => row(s, false))),
    changes('Kommt dazu oder wird stärker', 'wins', plan?.won ?? [])]);
  draw(); const n = first.swaps.length;
  const ok = await ui.confirm({ title: n === 1 ? 'Ein Stück anlegen?' : 'Alles Stärkere anlegen?', text: `${n} Plätze ändern sich. Was du ablegst, kommt ins Gepäck.`, yes: 'Anlegen', body: box }); return ok ? plan : null;
}
