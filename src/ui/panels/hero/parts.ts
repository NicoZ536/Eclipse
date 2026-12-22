/** Kleine Bausteine der Helden-Fenster: Vorräte, Preise, Platzsymbole. */
import type { Rarity } from '../../../contracts/ids';
import { RARITY_COLOR, RESOURCE_IDS, RESOURCE_NAME } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { canAfford, costText, type Cost } from '../../../meta/actions';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { num, short } from '../../core/format';
import { icon } from '../../icons/icon';
import { rarityMark } from './raritymark';

const entry = (id: keyof Cost, v: number, text = num(v)) => h('span.res', { class: 'res-' + id, title: `${num(v)} ${RESOURCE_NAME[id]}` }, icon(id), h('span', text), h('span.sr', RESOURCE_NAME[id]));
/** Preis oder Ertrag als Symbolreihe in fester Reihenfolge. */
export const costRow = (c: Cost): HTMLElement => h('span.res-row', RESOURCE_IDS.filter((r) => c[r]).map((r) => entry(r, c[r]!)));
/** Vorräte; Unentdecktes bleibt aus, damit die Zeile auf dem Telefon kurz bleibt. */
export const purse = (p: ProfileSave): HTMLElement => h('div.purse', { 'aria-label': 'Vorräte' }, RESOURCE_IDS.filter((r, i) => i < 2 || p.resources[r] > 0).map((r) => entry(r, p.resources[r], short(p.resources[r]))));
/** Fragt vor dem Zurücksetzen nach und nennt den Preis. */
export function confirmReset(ui: Ui, what: string, cost: Cost): Promise<boolean> {
  const free = !costText(cost), poor = !canAfford(ui.app.profile, cost);
  if (poor) { ui.audio.ui('error'); ui.toast(`Zurücksetzen kostet ${costText(cost)}.`, 'bad'); return Promise.resolve(false); }
  return ui.confirm({ title: `${what} zurücksetzen?`, text: free ? 'Alle Punkte kehren zu dir zurück. Der Trainingsplatz verlangt dafür nichts.' : `Alle Punkte kehren zu dir zurück.\nPreis: ${costText(cost)}`, yes: 'Zurücksetzen' });
}
/** Punktestand als Rauten, ab sieben als Zahl. */
export const points = (n: number, one: string, many: string): Child => h('p.points', { class: n ? 'has' : '' }, n && n <= 6 ? Array.from({ length: n }, () => h('i')) : n ? h('b', n) : null, h('span', n ? `${n <= 6 ? n + ' ' : ''}${n === 1 ? one : many} frei` : `Keine freien ${many}`));
/** Kleine Zelle in Seltenheitsfarbe mit Rangzeichen als Schalter. */
export const rarityGem = (ui: Ui, r: Rarity, pressed: boolean, label: string, onclick: () => void): HTMLElement =>
  h('button.gem-btn', { type: 'button', style: `--r:${RARITY_COLOR[r]}`, 'aria-pressed': String(pressed), 'aria-label': label, title: label, 'data-fk': 'gem-' + r, onclick: () => { ui.click(); onclick(); } }, h('i.rgem', rarityMark(r)));
