import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { Classes } from '../../sim/registry';

/** Wortmarke: Schriftzug vor verfinsterter Sonne. */
export const wordmark = () => h('div.wordmark', { 'aria-label': 'Rogue Duo: Eclipse' }, h('span.wm-top', 'Rogue Duo'), h('span.wm-main', 'Eclipse'), h('div.wm-line'));

export function titleScreen(ui: Ui): View {
  const el = h('div.screen.title'); let left = false;
  ui.render.setBackdrop({ kind: 'title' });
  const entry = (label: string, sub: string, glyph: string, fn: () => void, main = false) => h('button.menu-entry', { type: 'button', class: main ? 'main' : '', 'data-fk': label, onclick: () => { ui.click(); fn(); } }, icon(glyph), h('span', h('b', label), sub ? h('small', sub) : null));
  const draw = () => {
    const { app } = ui, c = app.character, has = app.profile.characters.length > 0;
    if (left) return redraw(el, [h('div.title-left', wordmark(), h('div.farewell', h('h2', 'Das Feuer brennt weiter'), h('p.dim', 'Dein Spielstand ist gesichert. Du kannst dieses Fenster jetzt schließen.'), btn(ui, 'Zurück zum Feuer', () => { left = false; draw(); })))]);
    redraw(el, [h('div.title-left', wordmark(), h('nav.menu', { 'aria-label': 'Hauptmenü' },
      c ? entry('Fortsetzen', `${c.name} · ${Classes.get(c.classId).name} · Stufe ${c.level}`, 'campfire', () => app.enterHub(), true) : null,
      entry('Neues Spiel', has ? 'Einen weiteren Wanderer wecken' : 'Der erste Schritt aus der Finsternis', 'star', () => app.go('create'), !c),
      has ? entry('Wanderer', `${app.profile.characters.length} ${app.profile.characters.length === 1 ? 'Seele' : 'Seelen'} am Feuer`, 'character', () => app.go('select')) : null,
      entry('Koop', app.invite ? `Einladung ${app.invite} liegt bereit` : 'Zu zweit durch die Finsternis', 'duo', () => { if (!app.character) { ui.toast('Wähle zuerst deinen Wanderer.'); app.go('create'); } else app.go('lobby'); }),
      entry('Einstellungen', '', 'gear', () => ui.open('settings')),
      entry('Spiel verlassen', '', 'door', () => { ui.app.quitToTitle(); window.close(); left = true; draw(); })))]);
  };
  draw(); return { el, update: draw, back: () => { if (left) { left = false; draw(); } return true; } };
}
