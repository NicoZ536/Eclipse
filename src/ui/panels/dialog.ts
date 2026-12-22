import type { Element } from '../../contracts/ids';
import { ELEMENTS, RESOURCE_IDS, RESOURCE_NAME, type ResourceId } from '../../contracts/ids';
import type { BoonDef } from '../../contracts/defs';
import type { DialogOption, DialogSpec } from '../../contracts/sim';
import { Boons, Classes } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, setText, type Child } from '../core/dom';
import { num } from '../core/format';
import { iconBtn } from '../core/widgets';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';

/** Eingaben kurz nach dem Öffnen gelten noch dem Kampf, nicht dem Dialog. */
const GUARD_MS = { boon: 360, choice: 260, merchant: 220, talk: 160, lore: 160 } as const;
/** So lange wird auf die Bestätigung der Simulation gewartet, bevor die Wahl erneut möglich ist (Koop über das Netz). */
const ANSWER_TIMEOUT = 2500;
const LETTERS_PER_SECOND = 85;

// ---- reine Hilfen (getestet)
const SPEAKERS: [RegExp, string][] = [
  [/brannoc|schmied/i, 'smithy'], [/ysolde|archiv/i, 'archive'], [/maera|priester/i, 'sanctuary'], [/corvin|händler/i, 'market'], [/talla|ausbild/i, 'training'], [/veyra|portal/i, 'portal'],
  [/hirsch/i, 'root'], [/orakel/i, 'eye'], [/karhaz|asche/i, 'fire'], [/seele|geist/i, 'spirit'], [/eclipse|herz/i, 'eclipse'], [/wächter/i, 'guardian'], [/altar|blut/i, 'bleed'], [/schrein/i, 'sanctuary'], [/feuer|glut/i, 'campfire'],
];
/** Siegel eines Sprechers; unbekannte Namen erhalten ein Zeichen passend zur Art des Dialogs. */
export function speakerGlyph(speaker: string | undefined, kind: DialogSpec['kind']): string {
  for (const [re, glyph] of SPEAKERS) if (speaker && re.test(speaker)) return glyph;
  return { talk: 'person', lore: 'scroll', choice: 'curse', merchant: 'market', boon: 'eclipse' }[kind];
}
export interface Price { amount: number; resource: ResourceId }
const PRICE = new RegExp(`(?:^|\\s*[(–—:·,+]\\s*|\\s+(?:für|und)\\s+)(\\d[\\d.]*)\\s+(${RESOURCE_IDS.map((r) => RESOURCE_NAME[r]).join('|')})\\)?\\.?$`, 'u');
/** Löst Preise am Ende eines Textes heraus: „Phiole (120 Gold)“ → Phiole + 120 Gold. */
export function splitPrice(text: string): { rest: string; prices: Price[] } {
  const prices: Price[] = []; let rest = text.trim();
  for (let m = PRICE.exec(rest); m; m = PRICE.exec(rest)) { prices.unshift({ amount: Number(m[1]!.replace(/\./g, '')), resource: RESOURCE_IDS.find((r) => RESOURCE_NAME[r] === m![2])! }); rest = rest.slice(0, m.index).trim(); }
  return { rest, prices };
}
const DECLINE = new Set(['close', 'skip', 'leave', 'decline', 'none', 'no', 'reroll']);
/** Segenkarten sind Angebote mit Inhalt; Verzichten, Neuwürfeln und Ähnliches steht klein darunter. */
export const splitBoonOptions = (options: DialogOption[]) => { const minor = (o: DialogOption) => DECLINE.has(o.id) || (!o.icon && !o.desc && !Boons.find(o.id)); return { cards: options.filter((o) => !minor(o)), rest: options.filter(minor) }; };
/** 1..9 → Listenplatz, sonst -1. */
export const digitIndex = (code: string) => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(code); return m ? Number(m[1]) - 1 : -1; };
export const boonOf = (o: DialogOption): BoonDef | undefined => Boons.find(o.id) ?? Boons.find(o.id.replace(/^boon[:_]/, '')) ?? Boons.all().find((b) => b.name === o.label);

const RARITY_TEXT = { common: '', rare: 'Selten', epic: 'Episch' } as const;
const elementOf = (tone: DialogOption['tone']): Element | undefined => (tone && (ELEMENTS as string[]).includes(tone) ? (tone as Element) : undefined);
const toneColor = (tone: DialogOption['tone']) => { const e = elementOf(tone); return e ? ELEMENT_COLOR[e] : tone === 'good' ? '#9fd08a' : tone === 'bad' ? '#e4485c' : undefined; };
const toneVar = (o: DialogOption) => { const c = toneColor(o.tone); return c ? `--c:${c}` : undefined; };
const toneIcon = (o: DialogOption) => o.icon ?? (elementOf(o.tone) ? o.tone! : o.tone === 'bad' ? 'curse' : o.tone === 'good' ? 'sanctuary' : null);

/** Dialoge der Simulation: Gespräch, Fundstück, Entscheidung, Handel und Segenwahl. */
export function dialogView(ui: Ui, spec: DialogSpec): View {
  const { app } = ui, born = performance.now(), cleanup: (() => void)[] = [], trade = spec.kind === 'merchant'; let sent = 0, timer = 0;
  /** Reihenfolge der Zifferntasten */ const choices: { option: DialogOption; el: HTMLElement }[] = [];
  /** Tasten, die schon beim Öffnen gedrückt waren */ const stale = new Set<string>();

  const send = (option: string) => {
    app.command({ cmd: 'dialog', dialogId: spec.id, option });
    // Allein steht die Welt hinter dem Dialog still; sie muss einen Schritt laufen, um die Antwort zu bestätigen.
    if (app.session?.role === 'solo') app.setPaused(false);
    timer = window.setTimeout(() => { sent = 0; el.classList.remove('answered'); choices.forEach((c) => c.el.classList.remove('picked')); ui.toast('Keine Antwort. Versuche es noch einmal.', 'bad'); }, ANSWER_TIMEOUT);
  };
  const answer = (option: string, picked?: HTMLElement) => {
    if (sent || performance.now() - born < GUARD_MS[spec.kind]) return; sent = performance.now();
    el.classList.add('answered'); picked?.classList.add('picked');
    if (spec.kind === 'boon' && picked) { ui.audio.ui('success'); timer = window.setTimeout(() => send(option), app.settings.reducedMotion ? 60 : 420); }
    else { ui.click(); send(option); }
  };
  const onPick = (o: DialogOption, el: () => HTMLElement) => (e: MouseEvent) => { if (e.detail === 0 && stale.size) return; if (o.disabled) { ui.audio.ui('error'); return; } answer(o.id, el()); };
  const close = () => {
    if (spec.kind !== 'boon') return answer('close');
    void ui.confirm({ title: 'Auf den Segen verzichten?', text: 'Das Angebot verlischt. Es kommt nicht zurück.', yes: 'Verzichten', no: 'Weiter wählen', danger: true }).then((ok) => { if (ok) answer('close'); });
  };

  /** Wählbare Zeile mit Ziffer, Zeichen, Text und Folge. */
  const row = (o: DialogOption): HTMLElement => {
    const n = choices.length + 1, label = trade ? splitPrice(o.label) : null, info = trade && o.desc ? splitPrice(o.desc) : null, prices = label?.prices.length ? label.prices : info?.prices ?? [], desc = info && !label?.prices.length ? info.rest : o.desc, glyph = toneIcon(o);
    const b: HTMLElement = h('button.talk-row', { type: 'button', class: o.disabled ? 'off' : '', style: toneVar(o), 'aria-disabled': o.disabled ? 'true' : undefined, onclick: onPick(o, () => b) },
      h('kbd', n), glyph ? h('span.talk-sign', engraved(glyph, elementOf(o.tone))) : null, h('span.talk-label', h('b', label?.rest || o.label), desc ? h('small', desc) : null, o.disabled && (prices.length || !desc) ? h('small.talk-why', prices.length ? 'Dafür reichen deine Vorräte nicht.' : 'Das ist dir gerade verwehrt.') : null),
      prices.length ? h('span.talk-price', prices.map((p) => h('span', icon(p.resource), h('b', num(p.amount)), h('small', RESOURCE_NAME[p.resource])))) : null);
    choices.push({ option: o, el: b }); return b;
  };
  const card = (o: DialogOption): HTMLElement => {
    const n = choices.length + 1, def = boonOf(o), e = elementOf(o.tone) ?? def?.element, rarity = def?.rarity ?? 'common', own = def ? app.session?.state.run.boons[app.session.localId]?.find((b) => b.id === def.id)?.rank ?? 0 : 0;
    const marks = [def?.classId ? Classes.find(def.classId)?.name.replace(/^(Der|Die|Das) /, '') : null, e && e !== 'physical' ? ELEMENT_NAME[e] : null, RARITY_TEXT[rarity]].filter(Boolean).join(' · ');
    const b: HTMLElement = h('button.gift.sheet.paper', { type: 'button', class: `${rarity} ${o.disabled ? 'off' : ''}`, style: `--c:${e ? ELEMENT_COLOR[e] : toneColor(o.tone) ?? '#ffb45e'};--i:${n}`, 'aria-disabled': o.disabled ? 'true' : undefined, onclick: onPick(o, () => b) },
      h('kbd', n), h('span.gift-art', h('i.gift-rays'), engraved(o.icon ?? def?.icon ?? 'eclipse', e)), h('span.gift-text', h('b', o.label), marks || own ? h('small.gift-marks', marks, own ? h('em', `${marks ? ' · ' : ''}verstärkt auf Rang ${own + 1}`) : null) : null, h('span.gift-desc', o.desc ?? def?.desc(own + 1) ?? '')));
    choices.push({ option: o, el: b }); return b;
  };

  // ---- Text, der sich schreibt; der Rest steht unsichtbar da, damit nichts springt
  const shown = h('span'), hidden = h('span.unwritten', { 'aria-hidden': 'true' }), text = h('p.talk-text', { 'aria-label': spec.text }, shown, hidden);
  let written = spec.kind === 'talk' && !app.settings.reducedMotion ? 0 : spec.text.length, writtenAt = -1e9;
  const paint = () => { const n = Math.floor(written); setText(shown, spec.text.slice(0, n)); setText(hidden, spec.text.slice(n)); };
  const finishText = () => { if (written >= spec.text.length) return false; written = spec.text.length; paint(); el.classList.remove('writing'); return true; };

  /** eigenes Kreuz nur, wenn keine der Antworten schon hinausführt */
  const closeBtn = () => (!spec.options.length || spec.options.some((o) => o.id === 'close') ? null : iconBtn(ui, 'close', 'Schließen', close, 'talk-close'));
  const list = (options: DialogOption[]): Child => h('div.talk-options.scroll', { 'data-keep': 'options', class: options.length > 3 ? 'many' : '' }, options.map(row));
  const only = (label: string): DialogOption[] => (spec.options.length ? spec.options : [{ id: 'close', label }]);
  const build = (): HTMLElement => {
    const glyph = speakerGlyph(spec.speaker ?? spec.title, spec.kind), seal = () => h('span.seal', h('i.seal-rays'), engraved(glyph)), who = spec.speaker && spec.speaker !== spec.title ? h('p.talk-title', spec.title) : null;
    switch (spec.kind) {
      case 'boon': { const { cards, rest } = splitBoonOptions(spec.options);
        return h('section.gifts', h('header', h('h2', spec.title), spec.text ? h('p', text) : null), h('div.gift-row.scroll', { 'data-keep': 'boons', style: `--n:${cards.length}` }, cards.map(card)),
          h('footer', rest.filter((o) => o.id !== 'close').map((o) => { const b: HTMLElement = h('button.btn.quiet', { type: 'button', disabled: o.disabled, onclick: onPick(o, () => b) }, h('span', o.label)); return b; }), h('button.btn.ghost.quiet', { type: 'button', onclick: () => { ui.click(); close(); } }, h('span', rest.find((o) => o.id === 'close')?.label ?? 'Verzichten')))); }
      case 'lore': return h('section.found.sheet.paper', closeBtn(), h('header', engraved(glyph), h('h2', spec.title), spec.speaker ? h('p.dim', spec.speaker) : null, h('div.ink-rule')), h('div.found-text.scroll', { 'data-keep': 'text', tabindex: '0' }, text), list(only('Aufbewahren')));
      case 'choice': return h('section.fate', closeBtn(), h('header', seal(), h('h2', spec.title), spec.speaker ? h('p.dim', spec.speaker) : null), h('div.fate-text.scroll', { 'data-keep': 'text' }, text), list(only('Weitergehen')));
      default: return h('section.talk.sheet.paper', { class: spec.kind }, closeBtn(), seal(), h('div.talk-body', h('h2', spec.speaker ?? spec.title), who, h('div.talk-scroll.scroll', { 'data-keep': 'text' }, text)), list(only(spec.kind === 'merchant' ? 'Weiterziehen' : 'Weiter')));
    }
  };
  const el = build(); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', spec.title); el.classList.add('dialog', `is-${spec.kind}`);
  if (written < spec.text.length) el.classList.add('writing'); paint();

  // ---- Steuerung
  const onKey = (e: KeyboardEvent) => {
    if (ui.root.querySelector('.ask-veil')) return;
    if (e.repeat) { stale.add(e.code); if (e.code === 'Enter' || e.code === 'Space') e.preventDefault(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && finishText()) { e.preventDefault(); e.stopPropagation(); stale.add(e.code); return; }
    // Wer eben noch weiterblättern wollte, soll nicht im selben Augenblick antworten.
    if ((e.code === 'Enter' || e.code === 'Space') && performance.now() - writtenAt < 300) { e.preventDefault(); e.stopPropagation(); stale.add(e.code); return; }
    const pick = choices[digitIndex(e.code)]; if (!pick) return; e.preventDefault(); if (finishText()) return;
    if (pick.option.disabled) ui.audio.ui('error'); else answer(pick.option.id, pick.el);
  };
  const onKeyUp = (e: KeyboardEvent) => { if (stale.has(e.code)) { if (e.code === 'Space') e.preventDefault(); setTimeout(() => stale.delete(e.code), 0); } };
  // Tippen auf das Blatt schreibt den Text zu Ende, ohne schon eine Antwort auszulösen.
  const onTap = (e: MouseEvent) => { const direct = (e.target as HTMLElement).closest(e.detail > 0 ? '.talk-row,.talk-close' : '.talk-close'); if (finishText() && !direct) { e.stopPropagation(); e.preventDefault(); } };
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKeyUp, true); el.addEventListener('click', onTap, true);
  cleanup.push(() => removeEventListener('keydown', onKey, true), () => removeEventListener('keyup', onKeyUp, true));
  if (written < spec.text.length) cleanup.push(app.on('frame', ({ dt }) => { if (written >= spec.text.length) return; const last = spec.text[Math.floor(written)]; written = Math.min(spec.text.length, written + dt * LETTERS_PER_SECOND * (last && '.!?…'.includes(last) ? 0.25 : 1)); paint(); if (written >= spec.text.length) { writtenAt = performance.now(); el.classList.remove('writing'); } }));
  if (ui.input.device !== 'touch' && !ui.input.touch) requestAnimationFrame(() => (choices.find((c) => !c.option.disabled)?.el ?? el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }));
  return { el, back: () => { if (!finishText()) close(); return true; }, dispose: () => { clearTimeout(timer); cleanup.forEach((f) => f()); } };
}
