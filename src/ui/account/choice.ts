/** Entscheidung zwischen zwei ganzen Ständen. Beide Karten sind gleich groß und gleich betont; nichts ist vorgewählt. */
import type { SaveChoice } from '../../contracts/app';
import type { SaveBrief } from '../../contracts/net';
import type { Ui } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { loadLine } from '../core/ring';
import { btn, longName } from '../core/widgets';
import { engraved } from '../icons/icon';
import { Classes } from '../../sim/registry';
import { brief, choiceFace, choiceKey, choiceText } from './logic';
import { plate, type Desk, type Sheet } from './desk';
import { keepFocus } from './focus';

type Pick = 'local' | 'server' | 'later';
const DONE: Record<Pick, string> = { local: 'Dieser Stand liegt jetzt in deinem Konto.', server: 'Du spielst mit dem Stand aus deinem Konto weiter.', later: 'Dein Stand bleibt hier. Du findest ihn in den Einstellungen unter Konto.' };
/** „Später“ kam nicht an: Die Wahl steht noch aus, aufhalten darf sie niemanden. */ const LEFT_OPEN = 'Es wurde nichts übertragen. Du kannst dich später auf dem Titel entscheiden.';

export function choiceSheet(ui: Ui, desk: Desk, first: SaveChoice): Sheet & { /** zuletzt gezeigte Entscheidung */ shown(): SaveChoice } {
  const { account } = ui.app, host = h('div.acc-swap'); let c = first, busy: Pick | null = null, view!: Cards;
  const draw = (next: SaveChoice) => { c = next; keepFocus(ui, host, () => { view = cards(ui, c, (p) => void pick(p), () => desk.back()); host.replaceChildren(view.el); }); };
  /** Ein neuerer Stand ersetzt die Karten. Der Finger war noch für die alten gemeint, darum ruht das Blatt kurz. */
  const renew = (next: SaveChoice, error = '') => { draw(next); desk.calm(); if (error) requestAnimationFrame(() => view.rest(error)); };
  const pick = async (p: Pick) => {
    if (busy) return; busy = p; view.wait(p); const { kind } = c, r = await account.choose(p).catch(() => ({ ok: false as const, message: 'Das hat nicht geklappt. Versuche es noch einmal.' })); busy = null;
    if (r.ok) { if (host.isConnected) { ui.audio.ui('success'); desk.close(); } return ui.toast(kind === 'conflict' && p === 'local' ? 'Du spielst mit dem Stand dieses Geräts weiter.' : DONE[p], 'good'); }
    if (!host.isConnected) return; const now = account.state.choice; ui.audio.ui('error');
    if (!now) { desk.close(); return ui.toast(r.message, 'bad'); }
    if (p === 'later' && choiceKey(now) === choiceKey(c)) { desk.close(); return ui.toast(LEFT_OPEN); }
    if (choiceFace(now) !== choiceFace(c)) renew(now, r.message); else view.rest(r.message);
  };
  draw(first);
  return {
    el: host, sudden: true, shown: () => c,
    /** Ein Konflikt bleibt beim Schließen offen. Bei den anderen beiden heißt Schließen „Später“; antwortet der Server nicht, schließt das Blatt trotzdem. */
    back: () => { if (busy) return busy === 'later'; if (c.kind === 'conflict') return true; void pick('later'); return false; },
    sync: () => { if (busy) return; const now = account.state.choice; if (!now) desk.close(); else if (choiceFace(now) !== choiceFace(c)) renew(now); },
  };
}

interface Cards { el: HTMLElement; /** gesperrt, bis die Antwort da ist */ wait(p: Pick): void; /** wieder frei, mit dem Grund */ rest(error: string): void }
function cards(ui: Ui, c: SaveChoice, pick: (p: Pick) => void, close: () => void): Cards {
  const t = choiceText(c.kind), note = h('p.acc-note', { role: 'alert' }), buttons = new Map<Pick, { b: HTMLButtonElement; text: string }>();
  const lock = (on: boolean, busy?: Pick) => { for (const [p, { b, text }] of buttons) { b.querySelector('span')!.replaceChildren(on && p === busy ? loadLine('Einen Moment …') : text); b.toggleAttribute('data-off', on); if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); } };
  const knob = (p: Pick, text: string, tone?: 'ghost') => { const b = btn(ui, text, () => pick(p), { tone, fk: 'choice-' + p }); buttons.set(p, { b, text }); return b; };
  const card = (b: SaveBrief, side: 'local' | 'server'): Child => {
    const v = brief(b, Date.now()), id = 'acc-card-' + side;
    return h('article.acc-card', { 'aria-labelledby': id }, h('header', h('h3', { id }, t[side].head), h('p', v.device === 'Unbekanntes Gerät' ? null : h('b', v.device), h('span', v.when))),
      h('div.acc-heroes.scroll', v.heroes.length ? h('ul', { class: v.heroes.length > 3 ? 'many' : '' }, v.heroes.map((x) => h('li', { style: `--c:${Classes.find(x.classId)?.color ?? 'var(--moon)'}` }, engraved(x.classId), h('b', { class: longName(x.name) }, x.name), h('small', h('span', 'Level\u00a0'), x.level)))) : h('p.dim', 'Noch kein Wanderer')),
      h('p.acc-sum', h('span', `Spielzeit ${v.play}`), h('span', v.regions)), knob(side, t[side].pick));
  };
  const el = plate(ui, { title: t.title, glyph: 'swap', cls: 'acc-choice', close, about: 'acc-choice-text' }, h('div.acc-choose', h('p.acc-lead', { id: 'acc-choice-text' }, t.text),
    h('div.acc-cards.scroll', { class: c.server ? '' : 'one' }, card(c.local, 'local'), c.server ? card(c.server, 'server') : null), note, t.later ? h('footer.acc-foot', knob('later', t.later, 'ghost')) : null));
  return { el, wait: (p) => { note.textContent = ''; lock(true, p); }, rest: (error) => { lock(false); note.textContent = error; } };
}
