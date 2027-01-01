/** Blatt „Fähigkeiten“: Belegung, alle erlernbaren Fähigkeiten, Einzelansicht und Waffenkette. */
import { specialShown } from '../../../meta/aside';
import type { AbilityDef } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { ActionId } from '../../../contracts/meta';
import { SPECIALS, abilityCost, learnBlock, learnables, setAbility, setSpecial, setUltimate, type Learnable } from '../../../meta/actions';
import { buildSetup, finalStats } from '../../../meta/setup';
import { Abilities, Classes } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { keyLabel, nbsp, num1 } from '../../core/format';
import { btn, iconBtn } from '../../core/widgets';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../../icons/icon';
import type { HeroPage } from '../character';
import { draggable } from './dragdrop';
import { costRow } from './parts';
import { castCost, comboOf, effectSums, hitPercent, tagWords } from './tree';
import { fold } from '../../core/fold';

type Slot = '0' | '1' | '2' | '3' | 'ultimate' | 'special';
interface Entry extends Learnable { icon: string; element: Element; desc: string; learned: boolean }
const SLOTS: Slot[] = ['0', '1', '2', '3', 'ultimate', 'special'], KIND: Record<Learnable['kind'], string> = { ability: 'Fähigkeiten', ultimate: 'Ultimative Fähigkeiten', special: 'Spezialgegenstände' };
const SLOT_KEY: Record<Slot, ActionId> = { 0: 'ability1', 1: 'ability2', 2: 'ability3', 3: 'ability4', ultimate: 'ultimate', special: 'special' };
const slotTitle = (s: Slot) => (s === 'ultimate' ? 'Ultimative' : s === 'special' ? 'Gegenstand' : `Platz ${+s + 1}`);
const fits = (s: Slot, e: Entry) => (s === 'ultimate' || s === 'special' ? e.kind === s : e.kind === 'ability');

export function abilitiesTab(ui: Ui, again: () => void): HeroPage {
  const { app } = ui; let active: Slot | null = null, sel: string | null = null, list: Entry[] = [];
  const hero = () => app.character!, inSlot = (s: Slot): string | null => (s === 'ultimate' ? hero().loadout.ultimate : s === 'special' ? hero().loadout.special : hero().loadout.abilities[+s] ?? null);
  const collect = (): Entry[] => { const c = hero(); return learnables(c).filter((l) => specialShown(app.profile, c, l.id)).map((l) => { const s = l.kind === 'special' ? SPECIALS.find((x) => x.id === l.id) : undefined; return { ...l, icon: l.def?.icon || s?.icon || l.id, element: l.def?.element ?? 'physical', desc: l.def?.desc || s?.desc || '', learned: c.unlockedAbilities.includes(l.id) }; }); };
  const assign = (s: Slot, e: Entry) => {
    if (!e.learned) { ui.audio.ui('error'); return ui.toast(learnBlock(app.profile, hero(), e.id) ?? 'Erst im Archiv erlernen.', 'bad'); }
    active = null; sel = e.id; ui.act(s === 'ultimate' ? setUltimate(e.id) : s === 'special' ? setSpecial(e.id) : setAbility(+s as 0 | 1 | 2 | 3, e.id), undefined, s === 'special' ? 'ui_potion_slot' : 'equip');
  };
  const tapSlot = (s: Slot) => { ui.click(); const id = inSlot(s); if (active === s) active = null; else { active = s; if (id) sel = id; } again(); };
  const tapEntry = (e: Entry) => { if (active && fits(active, e) && e.learned && inSlot(active) !== e.id) return assign(active, e); ui.click(); active = null; sel = e.id; again(); };
  const tint = (e: Element) => `--e:${ELEMENT_COLOR[e]}`;

  const slotCell = (s: Slot): Child => {
    const e = list.find((x) => x.id === inSlot(s)), rune = h('span.rune', { class: s === 'ultimate' ? 'ult' : e ? '' : 'vacant' }, engraved(e?.icon ?? (s === 'special' ? 'sp_firebomb' : 'diamond'), e?.element));
    if (e) draggable(ui, rune, (t) => fits(t as Slot, e) && t !== s, (t) => assign(t as Slot, e));
    return h('button.load-slot', { type: 'button', style: e ? tint(e.element) : '', class: active === s ? 'active' : '', 'data-drop': s, 'data-fk': 'slot-' + s, 'aria-pressed': String(active === s), 'aria-label': `${slotTitle(s)}: ${e?.name ?? 'leer'}`, onclick: () => tapSlot(s) }, rune, +s >= 0 ? h('i.slot-no', +s + 1) : null,
      h('span.load-text', h('b', fold(e?.name ?? 'Leer')), h('small', slotTitle(s))), h('kbd', keyLabel(app.settings.keys[SLOT_KEY[s]])));
  };
  const entryCard = (e: Entry): Child => {
    const at = SLOTS.find((s) => inSlot(s) === e.id), block = e.learned ? null : learnBlock(app.profile, hero(), e.id), rune = h('span.rune', { class: e.kind === 'ultimate' ? 'ult' : '' }, engraved(e.icon, e.element), e.learned ? null : h('i.rune-lock', icon('lock')));
    if (e.learned) draggable(ui, rune, (t) => fits(t as Slot, e), (t) => assign(t as Slot, e));
    return h('button.ab-card', { type: 'button', style: tint(e.element), class: [at ? 'placed' : '', sel === e.id ? 'sel' : '', e.learned ? '' : 'sealed', active && !fits(active, e) ? 'mute' : active && e.learned ? 'offer' : ''].join(' '), 'data-fk': 'ab-' + e.id, onclick: () => tapEntry(e) }, rune,
      h('span.ab-text', h('b', fold(e.name)), h('small', e.learned ? brief(e) : block ?? 'Im Archiv erlernbar')), at ? h('i.ab-at', at === 'ultimate' || at === 'special' ? icon('check') : `${+at + 1}`) : null);
  };
  /** Noch nicht Gelerntes erst auf Wunsch */ let ahead = false;
  let cdr = 0, sums: ReadonlyMap<string, number> = new Map();
  const brief = (e: Entry) => { const d = e.def; return !d ? ELEMENT_NAME[e.element] : d.slot === 'ultimate' ? 'Lädt im Kampf' : costText(d) || ELEMENT_NAME[e.element]; };
  const costText = (d: AbilityDef) => { const k = castCost(d, cdr, sums); return [d.cooldown ? `${num1(k.cooldown)} s` : '', k.energy ? `${k.energy} Energie` : ''].filter(Boolean).join(' · '); };
  const facts = (d: AbilityDef | undefined): [string, string][] => {
    // Schaden steht in der Beschreibung: Die meisten Fähigkeiten rechnen ihn erst im Kampf, eine Zahl hier wäre lückenhaft.
    if (!d) return []; const out: [string, string][] = [], k = castCost(d, cdr, sums);
    if (d.slot === 'ultimate') out.push(['Aufladung', 'durch Treffer im Kampf']); else if (d.cooldown) out.push(['Abklingzeit', `${num1(k.cooldown)} s`]);
    if (k.energy) out.push(['Energie', `${k.energy}`]); if (d.range && d.aim !== 'self') out.push(['Reichweite', `${num1(d.range)} m`]); return out;
  };
  const weaponView = (): Child => {
    const c = hero(), cls = Classes.get(c.classId), type = c.equipment.weapon?.weapon ?? cls.weapons[0]!.type, w = cls.weapons.find((x) => x.type === type); if (!w) return null;
    const chain = comboOf(w.light, (id) => Abilities.find(id)), heavy = Abilities.find(w.heavy), most = Math.max(1, ...chain.map(hitPercent), heavy ? hitPercent(heavy) : 0);
    const known = chain.some(hitPercent), blow = (d: AbilityDef, label: string, cls_ = '') => { const p = hitPercent(d); return h('li', { class: cls_, style: `--p:${p ? (p / most).toFixed(2) : '.6'};${tint(d.element)}` }, h('i'), p ? h('b', `${p} %`) : null, h('small', label)); };
    return [h('header.ab-head', h('span.rune.big', engraved(type)), h('div', h('h3', fold(w.name)), h('p.dim', c.equipment.weapon?.name ?? 'Keine Waffe angelegt')), sheetClose()), h('div.detail-scroll.scroll', h('p', nbsp(w.desc)),
      h('h4.sub', 'Leichte Kette'), h('ol.chain', chain.map((d, i) => blow(d, `${i + 1}. Schlag`))), known ? h('p.dim.small', 'Schaden je Schlag in Prozent deiner Kraft.') : null,
      heavy ? [h('h4.sub', 'Schwerer Angriff'), h('ol.chain', blow(heavy, heavy.stamina ? `${heavy.stamina} Ausdauer` : 'Wucht', 'heavy')), h('p', nbsp(heavy.desc))] : null)];
  };
  const sheetClose = () => iconBtn(ui, 'close', 'Schließen', () => { sel = active = null; again(); }, 'sheet-close');
  const detail = (e: Entry): Child => {
    const words = [...new Set([ELEMENT_NAME[e.element], ...tagWords(e.def?.tags ?? [])])], block = learnBlock(app.profile, hero(), e.id), cost = abilityCost(app.profile, hero(), e.id), used = inSlot(e.kind === 'special' ? 'special' : 'ultimate') === e.id;
    return [h('header.ab-head', { style: tint(e.element) }, h('span.rune.big', { class: e.kind === 'ultimate' ? 'ult' : '' }, engraved(e.icon, e.element)), h('div', h('h3', fold(e.name)), h('p.words', words.map((w, i) => h('span', { class: i ? '' : 'el' }, w)))), sheetClose()),
      h('div.detail-scroll.scroll', { 'data-keep': 'ab-' + e.id }, h('p.ab-desc', nbsp(e.desc)), h('dl.mini-stats', facts(e.def).map(([k, v]) => [h('dt', k), h('dd', v)]))),
      h('footer.detail-foot', !e.learned ? h('div.sealed-note', icon('lock'), h('span', block ?? 'Im Archiv erlernbar', cost && !block ? costRow(cost) : null, block && !block.startsWith('Ab Level') ? null : h('small.dim', `Freigabe ab Level ${e.level}`)))
        : e.kind === 'ability' ? [h('small.dim', 'Auf Platz legen'), h('div.place-row', (['0', '1', '2', '3'] as const).map((s) => { const on = inSlot(s) === e.id; return h('button.place', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), 'aria-label': `${e.name} auf Platz ${+s + 1} legen`, 'data-fk': 'place-' + s, onclick: () => { if (!on) assign(s, e); } }, `${+s + 1}`); }))]
          : btn(ui, used ? (e.kind === 'special' ? 'Ablegen' : 'Gewählt') : e.kind === 'special' ? 'Einstecken' : 'Auswählen', () => { if (used) { if (e.kind === 'special') ui.act(setSpecial(null), undefined, 'equip'); } else assign(e.kind as Slot, e); }, { tone: used ? undefined : 'primary', disabled: used && e.kind === 'ultimate', fk: 'ab-use', sound: false }))];
  };
  const view = () => {
    const c = hero(); list = collect(); const setup = buildSetup(app.profile, c); cdr = finalStats(setup).cdr; sums = effectSums(setup.effects); if (sel === null && !ui.portrait) sel = c.loadout.abilities[0];
    const chosen = list.find((e) => e.id === sel), weapon = c.equipment.weapon?.weapon ?? Classes.get(c.classId).weapons[0]!.type;
    return [
      h('section.loadout.scroll', { 'data-keep': 'loadout' }, h('h3', 'Belegung'), h('div.load-slots', SLOTS.map(slotCell), h('button.load-slot.weapon', { type: 'button', class: sel === '@weapon' ? 'active' : '', 'data-fk': 'slot-weapon', 'aria-label': 'Waffe und Angriffskette', onclick: () => { ui.click(); active = null; sel = '@weapon'; again(); } }, h('span.rune', engraved(weapon)), h('span.load-text', h('b', 'Waffe'), h('small', 'Angriffskette'))))),
      h('section.ab-list.scroll', { 'data-keep': 'abilities' }, active ? h('p.pick-hint', icon('hand'), active === 'ultimate' ? 'Wähle deine ultimative Fähigkeit.' : active === 'special' ? 'Wähle einen Gegenstand.' : `Wähle eine Fähigkeit für Platz ${+active + 1}.`) : null,
        (['ability', 'ultimate', 'special'] as const).map((k) => { const l = list.filter((e) => e.kind === k); const l2 = l.filter((e) => e.learned || ahead); return l2.length ? [h('h3', KIND[k]), h('div.ab-grid', l2.map(entryCard))] : null; }),
        list.some((e) => !e.learned) ? h('button.lib-later', { type: 'button', 'aria-expanded': String(ahead), 'data-fk': 'later', onclick: () => { ui.click(); ahead = !ahead; again(); } }, icon('book'), h('span', ahead ? 'Noch nicht Gelerntes ausblenden' : `${list.filter((e) => !e.learned).length} weitere lernst du im Archiv`), icon('next')) : null),
      h('aside.ab-detail', { class: (chosen || sel === '@weapon') && !(ui.portrait && active) ? 'open' : '' }, sel === '@weapon' ? weaponView() : chosen ? detail(chosen) : h('div.detail-empty', h('p.dim', 'Wähle einen Platz und dann die Fähigkeit dafür.'))),
    ];
  };
  return { view, back: () => { if (active) { active = null; again(); return true; } if (sel && ui.portrait) { sel = null; again(); return true; } return false; } };
}
