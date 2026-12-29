import type { AppApi, ScreenId } from '../contracts/app';
import type { UpdateSign } from '../app/update';
import { h } from './core/dom';
import { loadRing } from './core/ring';
import './styles/update.css';

/** Sekunden, bis der Hinweis im Spiel von selbst verschwindet */ const STAY = 12;
/** Geladen und neu gestartet wird nur vom Titel aus; überall sonst im Menü wäre die Ansage falsch. */
export const signShown = (s: UpdateSign, screen: ScreenId) => (s === 'available' ? screen === 'game' : s === 'loading' && screen === 'title');
/**
 * Hinweis am oberen Bildschirmrand auf eine neue Fassung. Im Spiel erscheint er beim Fund und bei jeder Rückkehr in die Basis,
 * hält nichts an, wartet hinter Fenstern und Gesprächen (er läge auf ihren Reitern) und lässt sich wegtippen; im Hauptmenü steht er, solange geladen wird.
 */
export function updateSign(root: HTMLElement, app: AppApi, /** Klang des Schließens */ tap: () => void = () => {}): (s: UpdateSign) => void {
  const ring = loadRing(), title = h('b'), text = h('span'), close = h('button.us-x', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => { tap(); hide(); } }, '×'), el = h('div.update-sign', { role: 'status', 'aria-live': 'polite' }, ring, h('div.us-t', title, text), close);
  let state: UpdateSign = 'none', left = 0; ring.hidden = true; /* sonst dreht er sich unsichtbar das ganze Spiel lang, und die Anzeige kommt nie zur Ruhe */ root.append(el);
  const hide = () => { left = 0; ring.hidden = true; el.classList.remove('on'); root.classList.remove('renewing'); };
  const show = () => {
    const load = state === 'loading'; if (!signShown(state, app.screen)) return hide(); el.classList.toggle('load', load); close.hidden = load; ring.hidden = !load;
    title.textContent = load ? 'Update lädt' : 'Update verfügbar'; text.textContent = load ? 'Neustart folgt.' : app.social.outdated ? 'Geh zum Titel zurück, dort lädt es von selbst. Bis dahin spielst du allein.' : 'Es lädt, sobald du zum Titel zurückgehst.'; left = STAY; el.classList.add('on'); root.classList.toggle('renewing', load);
  };
  app.on('screen', show); app.on('session', (s) => { if (s?.state.run.phase === 'hub') show(); });
  let old = false; app.social.on('change', () => { const was = old; if ((old = !!app.social.outdated) && !was) show(); }); // die Leitung bricht erst nach dem Fund ab: noch einmal sagen, jetzt mit den Folgen
  app.on('frame', ({ dt }) => { if (left > 0 && state === 'available' && !root.classList.contains('busy') /* hinter Fenster und Gespräch wartet er */ && (left -= dt) <= 0) hide(); });
  return (s) => { state = s; show(); };
}
