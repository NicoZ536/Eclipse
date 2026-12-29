/** Inhalt von Fenster und Einstellungsseite; kommt erst beim ersten Öffnen dazu (panels/install.ts). */
import { canInstall, here, install, installed, memory, type Browser, type Device, type Place } from '../../../app/install';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { btn } from '../../core/widgets';
import { icon } from '../../icons/icon';
import { heading } from '../settings/fields';
import { artSvg } from './art';
import { BROWSER, DEVICES, browsersOf, moveNote, placeName, recipe, type Recipe } from './recipes';

const siteUrl = () => location.origin + location.pathname;
/** Knopf, der den echten Dialog des Browsers öffnet */
const installBtn = (ui: Ui) => btn(ui, 'Installieren', () => void install().then((yes) => { if (yes) ui.audio.ui('success'); }), { icon: 'install', tone: 'primary', fk: 'install-now' });

/** Kurze Menünamen brechen nicht um. */
const words = (t: string) => t.split(/(„[^“]{1,22}“[.,]?)/).map((x, i) => (i % 2 ? h('span.inst-word', x) : x));
/** Schritte, Zusatz und Hinweis zum Spielstand */
function lesson(ui: Ui, r: Recipe): Child[] {
  const move = r.moves ? moveNote(ui.app.account.state.status, !!ui.app.character) : null;
  return [h('ol.inst-steps', r.steps.map((s, i) => h('li', h('span.inst-art', { html: artSvg(s.art) }), h('b.inst-nr', { 'aria-hidden': 'true' }, i + 1), h('p', words(s.text))))),
    r.note || r.link ? h('div.inst-more', r.note ? h('p', words(r.note)) : null, r.link ? btn(ui, 'Adresse kopieren', () => void ui.copy(siteUrl(), 'Adresse kopiert.'), { icon: 'copy', tone: 'quiet', fk: 'install-link' }) : null) : null,
    move ? h('div.inst-move', icon('save'), h('p', words(move.text)), move.copy ? btn(ui, 'Stand kopieren', () => void ui.copy(ui.app.exportSave(), 'Spielstand kopiert.'), { icon: 'copy', tone: 'quiet', fk: 'install-copy' }) : null) : null];
}
const ready = () => h('p.inst-ready', { role: 'status' }, icon('check'), h('span', 'Eclipse ist eingerichtet. Starte es ab jetzt über das neue Symbol.'));
/** Alles, wovon der Inhalt abhängt: Nur wenn sich davon etwas ändert, wird neu gezeichnet. */
const stateKey = (ui: Ui) => JSON.stringify([canInstall(), installed(), ui.app.account.state.status, !!ui.app.character]);

/** Fenster beim Öffnen des Spiels */
export function popup(ui: Ui): { title: string; body: HTMLElement; sync(): void } {
  const r = recipe(here()), main = h('div.inst-main.scroll'), row = h('div.inst-go'); let key = '';
  const box = h<HTMLInputElement>('input', { type: 'checkbox', checked: memory.hidden, 'data-fk': 'install-hide', onchange: () => { memory.hidden = box.checked; ui.audio.ui(box.checked ? 'ui_toggle_on' : 'ui_toggle_off'); } });
  const sync = () => {
    const k = stateKey(ui); if (k === key) return; key = k; const ask = canInstall(), done = installed();
    main.replaceChildren(...(done ? [ready()] : [h('p.inst-lead', r.lead), ...lesson(ui, r)]).filter((x): x is HTMLElement => x instanceof HTMLElement));
    const ok = btn(ui, 'Alles klar', () => ui.close(), { sound: false, tone: ask ? 'quiet' : 'primary', fk: 'install-ok' }), go = ask ? installBtn(ui) : null; (go ?? ok).toggleAttribute('data-autofocus', true); row.replaceChildren(...(go ? [ok, go] : [ok]));
  };
  sync(); return { title: r.title, sync, body: h('div.inst', main, h('footer.inst-foot', h('label.acc-check', box, h('span.acc-tick', icon('check')), h('span', 'Nicht mehr anzeigen')), row)) };
}

/** Seite in den Einstellungen */
export function pageBody(ui: Ui): { el: HTMLElement; sync(): void } {
  const mine = here(); let at: Place = mine, key = ''; const own = h('section.set-group.inst-own'), pick = h('section.set-group.inst-pick');
  const shown = h<HTMLButtonElement>('button.toggle', { type: 'button', role: 'switch', 'aria-label': 'Anleitung beim Öffnen zeigen', 'data-fk': 'install-show' }, h('i')), paint = () => shown.setAttribute('aria-checked', String(!memory.hidden));
  const line = h('div.set-row.is-toggle', { onclick: () => { memory.hidden = !memory.hidden; ui.audio.ui(memory.hidden ? 'ui_toggle_off' : 'ui_toggle_on'); paint(); } }, h('div.set-label', h('span', 'Anleitung beim Öffnen zeigen'), h('small', 'Gilt nur für diesen Browser auf diesem Gerät.')), shown);
  const same = () => at.device === mine.device && at.browser === mine.browser;
  const choose = (device: Device, browser: Browser) => { at = device === mine.device && browser === mine.browser ? mine : { device, browser, version: 0, app: false }; draw(); };
  const chips = <T extends string>(label: string, list: { id: T; label: string }[], value: T, set: (v: T) => void) => h('div.inst-chips', { role: 'radiogroup', 'aria-label': label }, list.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(x.id === value), 'data-fk': `inst-${x.id}`, onclick: (e: MouseEvent) => { ui.audio.ui('ui_tab'); set(x.id); if ((e.currentTarget as HTMLElement).matches(':focus-visible')) pick.querySelector<HTMLElement>(`[data-fk="inst-${x.id}"]`)?.focus(); } }, x.label)));
  const keep = (l: Child[]) => l.filter((x): x is HTMLElement => x instanceof HTMLElement);
  const draw = () => {
    const r = recipe(at), done = mine.app || installed();
    own.replaceChildren(...keep([heading(same() ? r.title : placeName(at), same() ? `Dein Gerät: ${placeName(mine)}.` : r.lead), same() && done ? h('p.inst-ready', icon('check'), h('span', mine.app ? 'Alles eingerichtet: Du spielst Eclipse gerade als App.' : 'Eclipse ist eingerichtet. Starte es ab jetzt über das neue Symbol.')) : null,
      ...(same() && done ? [] : [same() ? h('p.inst-lead', r.lead) : null, same() && canInstall() ? h('div.set-actions', installBtn(ui)) : null, ...lesson(ui, r)])]));
    const list = browsersOf(at.device);
    pick.replaceChildren(heading('Anderes Gerät'), chips('Gerät', DEVICES, at.device, (d) => { const l = browsersOf(d); choose(d, l.includes(at.browser) ? at.browser : l[0]!); }), chips('Browser', list.map((id) => ({ id, label: BROWSER[id] })), at.browser, (b) => choose(at.device, b)));
  };
  const sync = () => { paint(); const k = stateKey(ui); if (k !== key) { key = k; draw(); } };
  sync(); return { el: h('div.inst-page', own, pick, mine.app && recipe(mine).moves /* die App hat dort einen eigenen Speicher, der Schalter träfe den Browser nicht */ ? null : h('section.set-group', line)), sync };
}
