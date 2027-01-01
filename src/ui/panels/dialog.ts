import { figureOf, npcById } from '../../data/npcs/book';
import type { Element } from '../../contracts/ids';
import { ELEMENTS, RARITY_COLOR, RARITY_NAME, RESOURCE_IDS, RESOURCE_NAME, type ResourceId } from '../../contracts/ids';
import type { BoonDef } from '../../contracts/defs';
import type { DialogOption, DialogSpec } from '../../contracts/sim';
import { Boons, Classes } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, setText, type Child } from '../core/dom';
import { nbsp, num } from '../core/format';
import { worldRests } from '../core/room';
import { btn, iconBtn } from '../core/widgets';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';
import { fold } from '../core/fold';

/**
 * Eingaben beim Öffnen gelten noch dem Kampf: Die Segenswahl erscheint mit dem letzten Gegner genau unter der Angriffstaste.
 * Gewählt wird frühestens `min` ms nach dem Öffnen und erst, wenn `quiet` ms lang nichts gedrückt wurde.
 */
const PAUSE_MS: Record<DialogSpec['kind'], [min: number, quiet: number]> = { boon: [900, 500], choice: [420, 300], merchant: [420, 300], talk: [160, 0], lore: [160, 0] };
/** Ruhe vor der Antwort. Wer weiterdrückt, verlängert sie; ein Druck, der davor begann, zählt auch nach dem Loslassen nicht. */
export class Lull {
  private last = -Infinity; private early = false;
  constructor(private born: number, private min: number, private quiet: number) {}
  /** Millisekunden, bis die Wahl offen ist */ left(now: number) { return Math.max(0, this.born + this.min - now, this.last + this.quiet - now); }
  /** Taste oder Finger geht nieder. */ press(now: number) { this.early = this.left(now) > 0; if (this.early) this.last = now; }
  /** Gehaltener Gamepad-Knopf: verlängert nur, sein Druck selbst kommt ohne Ereignis. */ hold(now: number) { if (this.left(now) > 0) this.last = now; else this.early = false; }
  accepts(now: number) { return !this.early && this.left(now) <= 0; }
}
/** So lange wird auf die Bestätigung der Simulation gewartet, bevor die Wahl erneut möglich ist (gemeinsame Welt über das Netz). */
const ANSWER_TIMEOUT = 2500;
const LETTERS_PER_SECOND = 85;

// ---- reine Hilfen (getestet)
const SPEAKERS: [RegExp, string][] = [
  [/^Nesrin/, 'lighthouse'], [/^Swantje/, 'oar'], [/^Onno/, 'potion'], [/^(Kapitänin Runa|Sönke|Gesche|Harm)/, 'anchor'],
  [/^Albrecht/, 'candelabra'], [/^Halvar/, 'horseshoe'], [/^Edda/, 'mitten'], [/^Berta/, 'pan'],
  [/^Greta/, 'loaf'], [/^Osric/, 'keyring'], [/^(Arnulf|Frauke)/, 'hammer'], [/brannoc/i, 'smithy'], [/ysolde/i, 'archive'], [/maera/i, 'sanctuary'], [/corvin|händler|stand ohne hüter/i, 'market'], [/talla/i, 'training'], [/reesa/i, 'portal'],
  [/^vision: der weiße hirsch/i, 'root'], [/^vision|spiegel|obelisk/i, 'eye'], [/orakel/i, 'eye'], [/schrein/i, 'curse'], [/altar|blut/i, 'bleed'], [/würfel/i, 'dice'], [/waage/i, 'market'], [/karawane|feuer|glut|stille/i, 'campfire'], [/brunnen|becken/i, 'wet'],
  [/bote|kette/i, 'lock'], [/schwur/i, 'guardian'], [/seele|geist/i, 'spirit'], [/sonnenhüter|echo|zwei/i, 'duo'], [/eclipse|herz/i, 'eclipse'],
];
/** Siegel eines Sprechers; unbekannte Namen erhalten ein Zeichen passend zur Art des Dialogs. */
export function speakerGlyph(speaker: string | undefined, kind: DialogSpec['kind']): string {
  for (const [re, glyph] of SPEAKERS) if (speaker && re.test(speaker)) return glyph;
  return { talk: 'person', lore: 'scroll', choice: 'curse', merchant: 'market', boon: 'eclipse' }[kind];
}
export type Ware = ResourceId | 'potion';
export interface Price { amount: number; what: Ware }
const WARES = new Map<string, Ware>([...RESOURCE_IDS.map((r): [string, Ware] => [RESOURCE_NAME[r], r]), ['Trank', 'potion'], ['Tränke', 'potion']]), WARE = `(\\d[\\d.]*)\\s+(${[...WARES.keys()].join('|')})`;
const LABEL_PRICE = new RegExp(`(?:\\s*[(–—:·,]\\s*|\\s+für\\s+)${WARE}\\)?$`, 'u'), WHOLE_PRICE = new RegExp(`^${WARE}$`, 'u');
const toPrice = (m: RegExpExecArray): Price => ({ amount: Number(m[1]!.replace(/\./g, '')), what: WARES.get(m[2]!)! });
/** Löst einen Einsatz am Ende der Beschriftung heraus: „Gerade Zahl: 30 Gold“ → Gerade Zahl + 30 Gold. */
export function splitLabel(label: string): { rest: string; price: Price | null } { const t = label.trim(), m = LABEL_PRICE.exec(t); return m ? { rest: t.slice(0, m.index).trim(), price: toPrice(m) } : { rest: t, price: null }; }

/** Ein Angebot, zerlegt in Gabe, Preis und Hinderungsgrund. */
export interface Offer { gift: string; /** Preis in Worten, wenn er keine Ware ist */ cost: string; price: Price | null; why: string }
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Ereignisse nennen Preis und Gabe in festen Sätzen: „Preis: 45 Gold. Dafür: 1 Trank. (du hast nur 12 Gold)“. Alles andere bleibt unverändert die Gabe. */
export function readOffer(desc: string, disabled = false): Offer {
  let gift = desc.trim(), cost = '', why = ''; const reason = disabled ? /\s*\(([^()]+)\)$/.exec(gift) : null; if (reason) { why = upper(reason[1]!) + '.'; gift = gift.slice(0, reason.index); }
  const paid = /^(?:Preis: (.+?)|Lege (.+?) in die \p{L}+)\.\s+(.+)$/su.exec(gift);
  if (paid) { cost = (paid[1] ?? paid[2])!; const rest = paid[3]!, lasting = /^Dafür bis Laufende: (.+?)\.?$/s.exec(rest); gift = upper(lasting ? `${lasting[1]} bis Laufende.` : rest.replace(/^Dafür: /, '')); }
  const whole = WHOLE_PRICE.exec(cost); return { gift, cost: whole ? '' : cost, price: whole ? toPrice(whole) : null, why };
}
/** Zeichen einer Zeile ohne eigenes Symbol: zeigt, was man bekommt. */
const GIFT_SIGNS: [RegExp, string][] = [[/Segen/, 'eclipse'], [/Truhe/, 'chestbox'], [/Trank/, 'potion'], [/Eclipse-Splitter/, 'shards'], [/Rüstung/, 'fortify'], [/Heil|geheilt|Höchstleben/, 'heart'], [/Gold/, 'gold'], [/Erfahrung/, 'level'], [/tempo|schneller/, 'haste'], [/Schaden|Treffer/, 'physical']];
export const giftSign = (gift: string) => GIFT_SIGNS.find(([re]) => re.test(gift))?.[1] ?? 'diamond';
/** Was man liest, wenn man eine Pflichtwahl schließen will; leer = sie lässt sich schließen */
export const mustPick = (s: Pick<DialogSpec, 'kind' | 'options' | 'must'>): string => s.must ?? (s.kind === 'boon' && !s.options.some((o) => o.id === 'close') ? 'Wähle einen Segen.' : '');
const DECLINE = new Set(['close', 'skip', 'leave', 'decline', 'none', 'no', 'reroll']);
/** Segenkarten sind Angebote mit Inhalt; Verzichten, Neuwürfeln und Ähnliches steht klein darunter. */
export const splitBoonOptions = (options: DialogOption[]) => { const minor = (o: DialogOption) => DECLINE.has(o.id) || (!o.icon && !o.desc && !Boons.find(o.id)); return { cards: options.filter((o) => !minor(o)), rest: options.filter(minor) }; };
/** 1..9 → Listenplatz, sonst -1. */
export const digitIndex = (code: string) => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(code); return m ? Number(m[1]) - 1 : -1; };
export const boonOf = (o: DialogOption): BoonDef | undefined => Boons.find(o.id) ?? Boons.all().find((b) => b.name === o.label);
/** Die Simulation hängt den künftigen Rang als römische Ziffer an den Namen: „Eidbrecher II“. */
export const boonRank = (label: string) => { const m = /^(.+) (I{2,3})$/.exec(label); return m ? { name: m[1]!, rank: m[2]!.length } : { name: label, rank: 1 }; };

const elementOf = (tone: DialogOption['tone']): Element | undefined => (tone && (ELEMENTS as string[]).includes(tone) ? (tone as Element) : undefined);
const toneColor = (tone: DialogOption['tone']) => { const e = elementOf(tone); return e ? ELEMENT_COLOR[e] : tone === 'good' ? 'var(--heal)' : tone === 'bad' ? 'var(--blood)' : undefined; };
const toneVar = (o: DialogOption) => { const c = toneColor(o.tone); return c ? `--c:${c}` : undefined; };
const toneIcon = (o: DialogOption) => o.icon ?? (o.tone === 'bad' ? 'curse' : elementOf(o.tone) && o.tone !== 'physical' ? o.tone! : null);

/** Dialoge der Simulation: Gespräch, Fundstück, Entscheidung, Handel und Segenwahl. */
export function dialogView(ui: Ui, spec: DialogSpec): View {
  const { app } = ui, lull = new Lull(performance.now(), ...PAUSE_MS[spec.kind]), body = nbsp(spec.text), cleanup: (() => void)[] = [], bargain = spec.kind === 'merchant' || spec.kind === 'choice'; let sent = 0, timer = 0, unheard = false;
  /** Reihenfolge der Zifferntasten */ const choices: { option: DialogOption; el: HTMLElement }[] = [];
  /** Tasten, die schon beim Öffnen gedrückt waren */ const stale = new Set<string>();

  /** erscheint nur, wenn eine Antwort ausbleibt */
  const lost = h('div.talk-lost', { role: 'alert', hidden: true }, h('span', 'Deine Antwort kommt nicht an. Versuche es noch einmal oder schließe das Fenster.'), btn(ui, 'Schließen', () => ui.dismissDialog(), { tone: 'quiet' }));
  const send = (option: string) => {
    app.command({ cmd: 'dialog', dialogId: spec.id, option });
    // Nur eine Welt auf diesem Gerät ohne weitere Menschen steht hinter dem Dialog still. Sie muss einen Schritt laufen, um die Antwort zu
    // bestätigen. In Räumen und zu mehreren hält sie nie an, dort ist der Aufruf folgenlos.
    app.setPaused(false);
    timer = window.setTimeout(() => { sent = 0; unheard = true; lost.hidden = false; el.classList.remove('answered'); choices.forEach((c) => c.el.classList.remove('picked')); ui.audio.ui('error'); app.setPaused(worldRests(app.session)); }, ANSWER_TIMEOUT);
  };
  const answer = (option: string, picked?: HTMLElement) => {
    if (sent || !lull.accepts(performance.now())) return; sent = performance.now(); lost.hidden = true;
    el.classList.add('answered'); picked?.classList.add('picked');
    if (spec.kind === 'boon' && picked) { ui.audio.ui('success'); timer = window.setTimeout(() => send(option), app.settings.reducedMotion ? 60 : 260); }
    else { ui.audio.ui('ui_dialog_next'); send(option); }
  };
  const onPick = (o: DialogOption, el: () => HTMLElement) => (e: MouseEvent) => { if ((e.detail === 0 && stale.size) || !lull.accepts(performance.now())) return; if (o.disabled) { ui.audio.ui('error'); return; } answer(o.id, el()); };
  const close = () => {
    if (unheard) return ui.dismissDialog();
    // Ein Segen lässt sich nicht ausschlagen: Ohne Wahl entscheidet die Simulation für den ersten.
    const must = mustPick(spec); if (must) { ui.audio.ui('error'); return ui.toast(must); }
    answer('close');
  };

  const priceTag = (p: Price) => h('span.talk-price', icon(p.what), h('b', num(p.amount)), h('small', p.what === 'potion' ? (p.amount === 1 ? 'Trank' : 'Tränke') : RESOURCE_NAME[p.what]));
  /** Wählbare Zeile mit Ziffer, Zeichen, Gabe und Preis. */
  const row = (o: DialogOption): HTMLElement => {
    const n = choices.length + 1, label = bargain ? splitLabel(o.label) : { rest: o.label, price: null }, deal = bargain && o.desc ? readOffer(o.desc, o.disabled) : null, price = deal?.price ?? label.price, glyph = toneIcon(o) ?? (deal ? giftSign(deal.gift) : null);
    const why = o.disabled ? deal?.why || (o.desc ? '' : 'Das geht gerade nicht.') : '';
    const b: HTMLElement = h('button.talk-row', { type: 'button', 'data-option': o.id, class: o.disabled ? 'off' : '', style: toneVar(o), 'aria-disabled': o.disabled ? 'true' : undefined, onclick: onPick(o, () => b) },
      h('kbd', n), glyph ? h('span.talk-sign', engraved(glyph, elementOf(o.tone))) : null,
      h('span.talk-label', h('b', label.rest), deal ? h('small', nbsp(deal.gift)) : o.desc ? h('small', nbsp(o.desc)) : null, deal?.cost ? h('small.talk-cost', nbsp(`Preis: ${deal.cost}`)) : null, why ? h('small.talk-why', nbsp(why)) : null), price ? priceTag(price) : null);
    choices.push({ option: o, el: b }); return b;
  };
  const card = (o: DialogOption): HTMLElement => {
    const n = choices.length + 1, def = boonOf(o), e = elementOf(o.tone) ?? def?.element, rarity = def?.rarity ?? 'common', { name, rank } = boonRank(o.label), cls = def?.classId ? Classes.find(def.classId)?.name.replace(/^(Der|Die|Das) /, '') : null;
    const b: HTMLElement = h('button.gift', { type: 'button', 'data-option': o.id, class: `${rarity} ${o.disabled ? 'off' : ''}`, style: `--c:${e ? ELEMENT_COLOR[e] : 'var(--gold)'};--r:${RARITY_COLOR[rarity]}`, 'aria-disabled': o.disabled ? 'true' : undefined, onclick: onPick(o, () => b) },
      h('kbd', n), h('span.gift-art', h('i.gift-rays'), engraved(o.icon ?? def?.icon ?? 'eclipse', e)),
      h('b', fold(name)), h('small.gift-marks', h('em', RARITY_NAME[rarity]), e ? h('i', ELEMENT_NAME[e]) : null, cls ? h('span', cls) : null, rank > 1 ? h('strong', `Rang ${rank}`) : null), h('span.gift-desc', nbsp(o.desc ?? def?.desc(rank) ?? '')));
    choices.push({ option: o, el: b }); return b;
  };

  // ---- Text, der sich schreibt; der Rest steht unsichtbar da, damit nichts springt
  const shown = h('span'), hidden = h('span.unwritten', { 'aria-hidden': 'true' }), text = h('p.talk-text', { 'aria-label': body }, shown, hidden);
  let written = spec.kind === 'talk' && !app.settings.reducedMotion ? 0 : body.length, writtenAt = -1e9;
  const paint = () => { const n = Math.floor(written); setText(shown, body.slice(0, n)); setText(hidden, body.slice(n)); };
  const finishText = () => { if (written >= body.length) return false; written = body.length; paint(); el.classList.remove('writing'); return true; };

  /** eigenes Kreuz nur, wenn keine der Antworten schon hinausführt */
  const closeBtn = () => (mustPick(spec) || spec.options.length < 2 || spec.options.some((o) => o.id === 'close') || spec.kind === 'lore' ? null : iconBtn(ui, 'close', 'Schließen', close, 'talk-close'));
  const list = (options: DialogOption[]): Child => h('div.talk-options.scroll', { 'data-keep': 'options' }, options.map(row));
  const only = (label: string): DialogOption[] => (spec.options.length ? spec.options : [{ id: 'close', label }]);
  /** schlichter Knopf für Antworten ohne Inhalt: gehen, einstecken, neu würfeln */
  const plain = (o: DialogOption, cls = ''): HTMLElement => { const b: HTMLElement = h('button.btn.quiet', { type: 'button', 'data-option': o.id, class: cls, disabled: o.disabled, onclick: onPick(o, () => b) }, h('span', o.label.replace(/\.$/, ''))); choices.push({ option: o, el: b }); return b; };
  const build = (): HTMLElement => {
    const glyph = speakerGlyph(bargain ? spec.title : /* eigene Bewohner tragen das Zeichen ihrer Gestalt */ (spec.who && figureOf(spec.who) !== spec.who ? npcById(figureOf(spec.who))?.name : undefined) ?? spec.speaker ?? spec.title, spec.kind), seal = () => h('span.dlg-seal', h('i.dlg-seal-rays'), engraved(glyph)), paper = () => h('div.talk-scroll.scroll', { 'data-keep': 'text', tabindex: spec.kind === 'lore' ? '0' : undefined }, text);
    const twice = !spec.speaker || spec.title.toLowerCase().includes(spec.speaker.toLowerCase());
    switch (spec.kind) {
      case 'boon': { const { cards, rest } = splitBoonOptions(spec.options);
        return h('section.dlg-gifts', h('header', h('h2', spec.title), spec.text ? h('p', text) : null), h('div.gift-row.scroll', { 'data-keep': 'boons', style: `--n:${cards.length}` }, cards.map(card)), lost, rest.length ? h('footer', rest.map((o) => plain(o))) : null); }
      case 'lore': return h('section.dlg-found.dlg-slab', h('header', seal(), h('h2', fold(spec.title)), spec.speaker ? h('p.dim', spec.speaker) : null), h('div.dlg-sheet.sheet.paper', paper()), h('footer', only('Einstecken').map((o) => plain(o)), lost));
      case 'talk': return h('section.dlg-talk.dlg-slab', closeBtn(), seal(), h('div.talk-body', h('h2', spec.speaker ?? spec.title), spec.speaker && spec.speaker !== spec.title ? h('p.talk-title', spec.title) : null, paper(), lost), list(only('Weiter')));
      default: { const all = only('Weitergehen'), leave = all.filter((o) => o.id === 'close'), deals = all.filter((o) => o.id !== 'close');
        return h('section.dlg-fate.dlg-slab', closeBtn(), h('header', seal(), h('div', h('h2', spec.title), twice ? null : h('p.dim', spec.speaker))), paper(), deals.length ? list(deals) : null, h('footer', leave.map((o) => plain(o)), lost)); }
    }
  };
  const el = build(); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', spec.title); el.classList.add('dialog', `is-${spec.kind}`);
  if (written < body.length) el.classList.add('writing'); paint();
  // Bis zur Freigabe liegen die Angebote sichtbar gesperrt da; danach steht der Tastaturfokus auf dem ersten.
  const held = PAUSE_MS[spec.kind][1] > 0, byKeys = ui.input.device !== 'touch' && !ui.input.touch; let lock = 0;
  const focusFirst = () => { if (byKeys && el.isConnected && !el.contains(document.activeElement)) (choices.find((c) => !c.option.disabled)?.el ?? el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }); };
  const settle = () => { clearTimeout(lock); const left = lull.left(performance.now()); if (left > 0) { lock = window.setTimeout(settle, left + 5); return; } if (!el.classList.contains('dlg-hold')) return; el.classList.remove('dlg-hold'); choices.forEach((c) => { if (!c.option.disabled) c.el.removeAttribute('aria-disabled'); }); focusFirst(); };
  if (held) { el.classList.add('dlg-hold'); choices.forEach((c) => c.el.setAttribute('aria-disabled', 'true')); settle(); cleanup.push(() => clearTimeout(lock)); }
  // Zeitpunkt des Drucks, nicht der Verarbeitung: Nach einem Ruckler kämen gestaute Tipps sonst wie eine bewusste Wahl an.
  const onPress = (e: Event) => { if (!(e as KeyboardEvent).repeat) lull.press(e.timeStamp || performance.now()); };
  for (const t of ['pointerdown', 'keydown'] as const) { addEventListener(t, onPress, true); cleanup.push(() => removeEventListener(t, onPress, true)); }

  // ---- Steuerung
  const onKey = (e: KeyboardEvent) => {
    if (ui.root.querySelector('.ask-veil')) return;
    if (e.repeat) { stale.add(e.code); if (e.code === 'Enter' || e.code === 'Space') e.preventDefault(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && finishText()) { e.preventDefault(); e.stopPropagation(); stale.add(e.code); return; }
    // Wer eben noch weiterblättern wollte, soll nicht im selben Augenblick antworten.
    if ((e.code === 'Enter' || e.code === 'Space') && performance.now() - writtenAt < 300) { e.preventDefault(); e.stopPropagation(); stale.add(e.code); return; }
    const pick = choices[digitIndex(e.code)]; if (!pick) return; e.preventDefault(); if (finishText()) return;
    if (!lull.accepts(performance.now())) return; if (pick.option.disabled) ui.audio.ui('error'); else answer(pick.option.id, pick.el);
  };
  const onKeyUp = (e: KeyboardEvent) => { if (stale.has(e.code)) { if (e.code === 'Space') e.preventDefault(); setTimeout(() => stale.delete(e.code), 0); } };
  // Tippen auf das Blatt schreibt den Text zu Ende, ohne schon eine Antwort auszulösen.
  const onTap = (e: MouseEvent) => { const direct = (e.target as HTMLElement).closest(e.detail > 0 ? '.talk-row,.talk-close,.btn' : '.talk-close,.btn'); if (finishText() && !direct) { e.stopPropagation(); e.preventDefault(); } };
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKeyUp, true); el.addEventListener('click', onTap, true);
  cleanup.push(() => removeEventListener('keydown', onKey, true), () => removeEventListener('keyup', onKeyUp, true));
  cleanup.push(app.on('frame', () => { if (navigator.getGamepads?.().some((g) => g?.buttons.some((b) => b.pressed))) lull.hold(performance.now()); }));
  if (written < body.length) cleanup.push(app.on('frame', ({ dt }) => { if (written >= body.length) return; const last = body[Math.floor(written)]; written = Math.min(body.length, written + dt * LETTERS_PER_SECOND * (last && '.!?…'.includes(last) ? 0.25 : 1)); paint(); if (written >= body.length) { writtenAt = performance.now(); el.classList.remove('writing'); } }));
  if (!held) requestAnimationFrame(focusFirst);
  return { el, back: () => { if (!finishText()) close(); return true; }, dispose: () => { clearTimeout(timer); cleanup.forEach((f) => f()); } };
}
