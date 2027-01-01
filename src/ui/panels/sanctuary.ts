/** Heiligtum: Jede dauerhafte Verbesserung ist eine Scheibe im Rosenfenster und füllt sich je Rang mit Farbe. Daneben der Tausch am Altar. */
import { RESOURCE_NAME, type ResourceId } from '../../contracts/ids';
import { buySanctuary, canAfford, exchange, exchangeable, exchangeYield, sanctuaryList, type SanctuaryEntry } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp, num, short } from '../core/format';
import { btn, slider } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { leanAmount } from './buildings/altar';
import { actBar, knownResources, pips, toWorks } from './buildings/shared';
import { chapelBack, chapelFront, offering, rose, type Pane } from './stations/art/chapel';
import { plateImg } from './stations/art/etch';
import { beforeAfter, sheetHead, stationView, type Sheet, type StageView } from './stations/stage';
import { fold } from '../core/fold';

/** Zeichen und Glasfarbe; Verbesserungen ohne Eintrag bekommen das Zeichen aus den Daten und die nächste freie Farbe. */
const GLASS: Record<string, [sign: string, color: string]> = { sa_blood: ['heart', '#c4607c'], sa_might: ['empower', '#e09a45'], sa_stone: ['fortify', '#7f96c4'], sa_flow: ['essence', '#3fb8a6'], sa_breath: ['dodge', '#8cbf66'], sa_flask: ['potion', '#5b9fdc'], sa_coin: ['gold', '#e3bf58'], sa_memory: ['book', '#a487dc'], sa_omen: ['star', '#d583bd'], sa_return: ['campfire', '#e07f4c'], vow_blood: ['bleed', '#b06be0'], vow_stone: ['unyielding', '#8f7bea'], vow_silence: ['silence', '#6f86ea'] };
const SPARE = ['#6bb7c9', '#c98f6b', '#9fc06a', '#b98ad6'], sign = (e: SanctuaryEntry) => GLASS[e.def.id]?.[0] ?? e.def.icon;

export function sanctuaryPanel(ui: Ui, arg?: string): View {
  const { app } = ui, all = () => sanctuaryList(app.profile), color = (e: SanctuaryEntry) => GLASS[e.def.id]?.[1] ?? SPARE[all().findIndex((x) => x.def.id === e.def.id) % SPARE.length]!, ripe = (e: SanctuaryEntry) => !e.blocked && !!e.cost && canAfford(app.profile, e.cost), done = (e: SanctuaryEntry) => e.rank >= e.def.maxRank;
  let flare = '';

  // ---- Rosenfenster
  const window_ = () => {
    const list = all(), outer = list.filter((e) => !e.def.group), inner = list.filter((e) => e.def.group), pane = (e: SanctuaryEntry): Pane => ({ id: e.def.id, color: color(e), rank: e.rank, max: e.def.maxRank }), plan = rose(outer.map(pane), inner.map(pane)), lit = list.filter((e) => e.rank).length;
    const light = (e: SanctuaryEntry) => { const s = plan.at[e.def.id]!, shut = !!e.blocked && !done(e); return h('button.rose-light', { type: 'button', 'data-pick': e.def.id, 'data-fk': e.def.id, 'aria-pressed': 'false', style: `left:${s.x.toFixed(2)}%;top:${s.y.toFixed(2)}%;--g:${color(e)}`, class: [e.def.group ? 'vow' : '', e.rank ? 'lit' : '', done(e) ? 'full' : '', shut ? 'shut' : '', ripe(e) ? 'ripe' : ''].join(' '), 'aria-label': `${e.def.name}, Rang ${e.rank} von ${e.def.maxRank}${shut ? ', ' + e.blocked : ''}`, onclick: () => { ui.click(); view.pick(e.def.id); } },
      h('span.rose-sign', engraved(sign(e)), shut ? h('i.rose-lock', icon('lock')) : null), h('b', e.def.group ? 'Gelübde' : e.def.name), e.def.group || e.rank ? h('small', e.def.group ? (e.rank ? 'gilt' : e.def.name.replace(/^Gelübde /, '')) : `${e.rank} / ${e.def.maxRank}`) : null); };
    const glass = h('div.rose-glass', { html: plan.svg }); glass.addEventListener('click', (e) => { const id = (e.target as Element).closest<SVGElement>('[data-pane]')?.dataset.pane; if (id) { ui.click(); view.pick(id); } }); if (flare) { glass.querySelector(`[data-pane="${flare}"]`)?.classList.add('flare'); flare = ''; }
    return { cls: 'altar', list: h('div.rose-room', h('div.rose', glass, outer.map(light), inner.map(light))), foot: ui.phone ? null : h('p.rose-note', 'Jedes Licht stärkt dich für immer.', lit ? ` ${lit} von ${list.length} brennen.` : '') };
  };
  const light = (id: string | null): Sheet | null => {
    const e = all().find((x) => x.def.id === id); if (!e) return null; const vow = !!e.def.group, bond = vow && !e.rank ? all().find((x) => x.def.group && x.rank && x !== e) : undefined, max = done(e);
    requestAnimationFrame(() => view.el.querySelectorAll('.rose-glass [data-pane]').forEach((g) => g.classList.toggle('chosen', (g as SVGElement).dataset.pane === e.def.id)));
    const swear = async () => {
      if (bond && !(await ui.confirm({ title: 'Gelübde wechseln?', text: `Du schwörst „${e.def.name}“.\n„${bond.def.name}“ gilt dann nicht mehr, und die Kosten dafür bekommst du nicht zurück.`, yes: 'Schwören', danger: true }))) return;
      flare = e.def.id; if (!ui.act(buySanctuary(e.def.id), undefined, 'ui_vow').ok) flare = '';
    };
    return { key: 'al-' + e.def.id, head: sheetHead(h('span.rose-orb', { class: vow ? 'vow' : '', style: `--g:${color(e)}` }, engraved(sign(e))), e.def.name, vow ? 'Es gilt immer nur ein Gelübde.' : null, vow ? null : pips(e.rank, e.def.maxRank, 'big')),
      brief: [max ? beforeAfter(nbsp(e.current ?? ''), null, [vow ? 'Gilt gerade' : 'Höchster Rang', '']) : beforeAfter(nbsp(e.current ?? 'Noch keine Wirkung.'), nbsp(e.next ?? ''), ['Jetzt', vow ? 'Mit diesem Gelübde' : `Mit Rang ${e.rank + 1}`]), h('p.bl-note', bond ? [icon('warn'), `„${bond.def.name}“ gilt dann nicht mehr. Du bekommst dafür nichts zurück.`] : 'Gilt für alle Wanderer dieses Spielstands und bleibt für immer.')],
      foot: actBar(ui, { label: max ? 'Vollendet' : vow ? 'Schwören' : 'Verstärken', icon: 'sanctuary', cost: e.cost, block: max ? null : e.blocked, way: toWorks(ui, e.blocked, () => view), settled: max, note: max ? (vow ? 'Dieses Gelübde gilt schon.' : 'Heller kann dieses Licht nicht brennen.') : null, run: () => void swear() }) };
  };

  // ---- Tausch
  let from: ResourceId = 'gold', to: ResourceId = 'essence', share = 0.25; const again = () => view.redraw();
  const stock = () => {
    const p = app.profile, known = knownResources(p); if (!p.resources[from]) from = known.find((r) => p.resources[r]) ?? from; if (from === to) to = known.find((r) => r !== from)!;
    const side = (cap: string, value: ResourceId, off: (r: ResourceId) => boolean, set: (r: ResourceId) => void) => h('section', h('h4', cap), h('div.alms-row', { role: 'radiogroup', 'aria-label': cap }, known.map((r) => h('button.alms-good', { type: 'button', role: 'radio', class: 'res-' + r, 'aria-checked': String(r === value), disabled: off(r), 'data-fk': cap + r, onclick: () => { ui.click(); set(r); again(); } }, engraved(r), h('span', fold(RESOURCE_NAME[r])), h('b', short(p.resources[r]))))));
    return { cls: 'barter', list: h('div.alms-list.scroll', { 'data-keep': 'barter' }, side('Du gibst', from, (r) => !p.resources[r], (r) => { if (r === to) to = from; from = r; }), side('Du erhältst', to, (r) => r === from || !exchangeable(p, r), (r) => { to = r; })) };
  };
  const altar = (): Sheet => {
    const p = app.profile, have = p.resources[from], amount = Math.max(have ? 1 : 0, Math.round(have * share)), give = h('b'), get = h('b'), note = h('p.bl-note'); let lean = 0;
    const picture = h('div.alms-altar', plateImg('offering', offering), h('span.alms-side.from', { class: 'res-' + from }, engraved(from)), h('span.alms-side.to', { class: 'res-' + to }, engraved(to))), sums = h('div.alms-sums', h('div', h('small', fold(RESOURCE_NAME[from])), give), icon('next'), h('div', h('small', fold(RESOURCE_NAME[to])), get));
    if (!have) return { key: 'ex', fixed: true, head: picture, brief: h('p.lib-hint', icon('lock'), 'Du hast noch keine Vorräte zum Tauschen. Bring zuerst welche von einer Expedition mit.') };
    const act = btn(ui, 'Tauschen', () => { ui.act(exchange(from, to, lean), undefined, 'ui_coin_pay'); }, { tone: 'primary', icon: 'swap', fk: 'act', sound: false });
    const show = (v: number) => { const out = exchangeYield(p, from, to, v); lean = out ? leanAmount(p, from, to, v) : v; give.textContent = `−${num(lean)}`; get.textContent = `+${num(out)}`; act.disabled = out < 1; picture.style.setProperty('--n', String(Math.min(1, 0.45 + (v / have) * 0.55))); note.textContent = out < 1 ? `Für ${RESOURCE_NAME[to]} ist das zu wenig.` : lean < v ? `${num(v - lean)} behältst du, weil sie nichts mehr einbringen.` : 'Ein Teil verbrennt im Altarfeuer. Ein ausgebautes Heiligtum tauscht besser.'; };
    const jump = (label: string, f: number) => btn(ui, label, () => { share = f; again(); }, { cls: 'quiet', fk: 'jump' + f }), bar = slider(amount, { min: 1, max: Math.max(1, have), step: 1, label: 'Menge', show: (v) => num(v) }, (v) => { share = v / have; ui.audio.ui('ui_slide', share); show(v); }); show(amount);
    return { key: 'ex', fixed: true, head: picture, brief: [sums, bar, note], foot: h('footer.bl-act.alms-act', h('div.alms-jumps', jump('¼', 0.25), jump('½', 0.5), jump('Alles', 1)), act) };
  };
  const view: StageView = stationView(ui, 'sanctuary', [
    { id: 'altar', label: 'Seelenlichter', short: 'Lichter', icon: 'sanctuary', eager: true, hint: 'Wähle ein Licht, dann siehst du, was es bringt.', choice: () => { const e = all().find((x) => !x.def.group && ripe(x)); return { label: 'Dauerhaft stärken', text: 'Entzünde Lichter, die dich in jedem Kampf stärken.', good: !!e, note: e ? `${e.def.name}: ${(e.next ?? '').replace(/\.$/, '')}` : null }; }, draw: window_, sheet: light, first: () => (all().find(ripe) ?? all()[0])?.def.id ?? null, badge: () => all().filter((e) => !e.def.group && ripe(e)).length },
    { id: 'barter', label: 'Vorräte tauschen', icon: 'swap', choice: () => ({ label: 'Vorräte tauschen', text: 'Gib, was du zu viel hast, für das, was dir fehlt.' }), draw: stock, sheet: altar },
  ], { start: arg, purpose: 'Hier wirst du für immer stärker.', back: () => plateImg('chapel-back', chapelBack), front: () => plateImg('chapel-front', chapelFront, 'front') });
  return view;
}
