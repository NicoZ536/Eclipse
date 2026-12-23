/** Heiligtum: dauerhafte Verbesserungen als Sternbild um den Altar, dazu der Tausch von Rohstoffen. */
import { RESOURCE_NAME, type ResourceId } from '../../contracts/ids';
import { buySanctuary, canAfford, exchange, exchangeable, exchangeYield, sanctuaryList, type SanctuaryEntry } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp, num, short } from '../core/format';
import { btn, slider } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { constellation, leanAmount, links, skySvg } from './buildings/altar';
import { actBar, buildingView, detail, hush, knownResources, pips, split, type BuildingView } from './buildings/shared';

/** Zeichen für Verbesserungen, deren ID keinen Hinweis auf ein Symbol gibt */
const SIGN: Record<string, string> = { sa_blood: 'heart', sa_might: 'empower', sa_stone: 'fortify', sa_flow: 'essence', sa_breath: 'dodge', sa_flask: 'potion', sa_coin: 'gold', sa_memory: 'book', sa_omen: 'star', sa_return: 'campfire', vow_blood: 'bleed', vow_stone: 'unyielding', vow_silence: 'silence' };
const sign = (e: SanctuaryEntry) => SIGN[e.def.id] ?? e.def.icon;

export function sanctuaryPanel(ui: Ui, arg?: string): View {
  const { app } = ui; let picked: string | null = null, lit = { id: '', at: 0 }, from: ResourceId = 'gold', to: ResourceId = 'essence', share = 0.25;
  const altar = () => {
    const p = app.profile, all = sanctuaryList(p), outer = all.filter((e) => !e.def.group), inner = all.filter((e) => e.def.group), at = constellation(outer.length, inner.length), net = links(outer.length, inner.length), cur = all.find((e) => e.def.id === picked), bond = inner.find((e) => e.rank && e !== cur);
    const node = (e: SanctuaryEntry, s: { x: number; y: number }) => h('button.al-star', { type: 'button', 'data-fk': e.def.id, style: `left:${s.x.toFixed(2)}%;top:${s.y.toFixed(2)}%`, 'aria-pressed': String(e.def.id === picked), 'aria-label': `${e.def.name}, Rang ${e.rank} von ${e.def.maxRank}${e.blocked ? ', ' + e.blocked : ''}`,
      class: [e.def.group ? 'vow' : '', e.rank ? 'lit' : '', e.rank >= e.def.maxRank ? 'full' : '', e.blocked && e.rank < e.def.maxRank ? 'shut' : '', !e.blocked && e.cost && canAfford(p, e.cost) ? 'ripe' : '', lit.id === e.def.id && performance.now() - lit.at < 700 ? 'flare' : ''].join(' '), onclick: () => { ui.click(); picked = e.def.id; view.redraw(); } },
      h('span.al-orb', engraved(sign(e)), e.blocked && e.rank < e.def.maxRank ? h('i.al-lock', icon('lock')) : null), pips(e.rank, e.def.maxRank), h('b', e.def.name));
    const line = (a: { x: number; y: number }, b: { x: number; y: number }, on: boolean) => `<path class="${on ? 'on' : ''}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
    const web = net.ring.map(([a, b]) => line(at.outer[a]!, at.outer[b]!, !!outer[a]!.rank && !!outer[b]!.rank)).join('') + net.vow.map(([a, b]) => line(at.inner[a]!, at.inner[b]!, false)).join('');
    const stage = h('div.al-stage', h('div.al-sky', { html: skySvg() }), h('div.al-web', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${web}</svg>` }), h('span.al-flame', engraved('sanctuary')), outer.map((e, i) => node(e, at.outer[i]!)), inner.map((e, i) => node(e, at.inner[i]!)));
    if (!cur) return split(stage, hush('sanctuary', 'Jedes Licht ist eine Seele, die Ruhe gefunden hat. Such dir eine aus, dann macht sie dich dauerhaft stärker.', 'Wähle ein Licht. Jede Verbesserung gilt in diesem ganzen Spielstand.'), 'altar');
    const max = cur.rank >= cur.def.maxRank, sworn = cur.def.group ? bond : undefined;
    return split(stage, detail('al-' + cur.def.id, [h('div.al-head', h('span.al-orb', engraved(sign(cur))), h('div', h('h3', cur.def.name), h('p.dim', cur.def.group ? 'Gelübde. Es gilt immer nur eines.' : 'Gilt im ganzen Spielstand.'), pips(cur.rank, cur.def.maxRank, 'big'))),
      h('dl.bl-steps', h('dt', cur.rank ? (cur.def.group ? 'Abgelegt' : `Rang ${cur.rank}`) : 'Jetzt'), h('dd', nbsp(cur.current ?? 'Noch keine Wirkung.')), cur.next ? [h('dt.next', cur.def.group ? 'Der Schwur' : `Rang ${cur.rank + 1}`), h('dd.next', nbsp(cur.next))] : null), sworn ? h('p.bl-note', icon('warn'), `„${sworn.def.name}“ gilt dann nicht mehr. Du bekommst dafür nichts zurück.`) : null],
    actBar(ui, { label: max ? 'Vollendet' : cur.def.group ? 'Schwören' : cur.rank ? 'Verstärken' : 'Entzünden', icon: 'sanctuary', cost: cur.cost, block: cur.blocked, run: async () => {
      if (sworn && !(await ui.confirm({ title: 'Gelübde wechseln?', text: `Du schwörst „${cur.def.name}“.\n„${sworn.def.name}“ gilt dann nicht mehr, und die Kosten dafür bekommst du nicht zurück.`, yes: 'Schwören', danger: true }))) return;
      if (ui.act(buySanctuary(cur.def.id), undefined, 'ui_vow').ok) { lit = { id: cur.def.id, at: performance.now() }; view.redraw(); }
    } })), 'altar');
  };
  const barter = () => {
    const p = app.profile, known = knownResources(p); if (from === to) to = known.find((r) => r !== from)!; const have = p.resources[from], amount = Math.max(have ? 1 : 0, Math.round(have * share));
    const chips = (cap: string, value: ResourceId, off: (r: ResourceId) => boolean, set: (r: ResourceId) => void) => [h('h4', cap), h('div.ex-chips', { role: 'radiogroup', 'aria-label': cap }, known.map((r) => h('button', { type: 'button', role: 'radio', class: 'res-' + r, 'aria-checked': String(r === value), disabled: off(r), 'data-fk': cap + r, onclick: () => { ui.click(); set(r); view.redraw(); } }, icon(r), h('span', RESOURCE_NAME[r]), h('b', short(p.resources[r])))))];
    const list = h('div.bl-grid.scroll', { 'data-keep': 'barter' }, chips('Du gibst', from, (r) => !p.resources[r], (r) => { if (r === to) to = from; from = r; }), chips('Du erhältst', to, (r) => r === from || !exchangeable(p, r), (r) => { to = r; }));
    if (!have) return split(list, hush('sanctuary', 'Du hast noch keine Vorräte, die ich tauschen kann.', 'Bring zuerst Vorräte von einer Expedition mit.'));
    const give = h('b'), get = h('b'), note = h('p.bl-note'); let lean = 0;
    const act = btn(ui, 'Tauschen', () => { ui.act(exchange(from, to, lean), undefined, 'ui_coin_pay'); }, { tone: 'primary', icon: 'swap', fk: 'act', sound: false });
    const show = (v: number) => { const out = exchangeYield(p, from, to, v); lean = out ? leanAmount(p, from, to, v) : v; give.textContent = num(lean); get.textContent = num(out); act.disabled = out < 1; note.textContent = out < 1 ? `Für ${RESOURCE_NAME[to]} ist das zu wenig.` : lean < v ? `${num(v - lean)} behältst du, weil sie nichts mehr einbringen.` : 'Beim Tausch verbrennt ein Teil im Altarfeuer. Ein ausgebautes Heiligtum tauscht besser.'; };
    const bar = slider(amount, { min: 1, max: Math.max(1, have), step: 1, label: 'Menge', show: (v) => num(v) }, (v) => { share = v / have; show(v); }); show(amount);
    const jump = (label: string, f: number) => btn(ui, label, () => { share = f; view.redraw(); }, { cls: 'quiet', fk: 'jump' + f });
    return split(list, detail('ex', [h('div.ex-scale', h('div', { class: 'res-' + from }, engraved(from), give, h('span', RESOURCE_NAME[from])), icon('next', undefined, 'ex-arrow'), h('div', { class: 'res-' + to }, engraved(to), get, h('span', RESOURCE_NAME[to]))), bar, h('div.ex-jumps', jump('Ein Viertel', 0.25), jump('Hälfte', 0.5), jump('Alles', 1)), note], h('footer.bl-act', h('div.bl-act-info'), act)));
  };
  const view: BuildingView = buildingView(ui, 'sanctuary', [
    { id: 'altar', label: 'Seelenlichter', icon: 'sanctuary', draw: altar, badge: () => sanctuaryList(app.profile).filter((e) => !e.def.group && !e.blocked && e.cost && canAfford(app.profile, e.cost)).length },
    { id: 'barter', label: 'Tausch', icon: 'swap', draw: barter },
  ], { start: arg });
  return view;
}
