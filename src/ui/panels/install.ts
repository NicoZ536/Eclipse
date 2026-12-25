/** Spiel auf Home-Bildschirm oder Desktop bringen: Fenster beim Öffnen und Seite in den Einstellungen. Anleitungen und Zeichnungen lädt erst, wer sie sieht. */
import { here, memory, onInstall } from '../../app/install';
import { Late } from '../../core/late';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { loadLine } from '../core/ring';
import { frame } from '../core/widgets';
import { installDue } from './news';
import type { Page } from './settings/folio';
import '../styles/install.css';

const sheet = new Late('Anleitung', () => import('./install/sheet'));

export function installPanel(ui: Ui): View {
  const s = sheet.now; if (!s) return { el: frame(ui, { title: 'Als App einrichten', icon: 'install', cls: 'inst-window' }, h('p.dim', loadLine('Wird geladen …'))) };
  const p = s.popup(ui), off = onInstall(p.sync); return { el: frame(ui, { title: p.title, icon: 'install', cls: 'inst-window' }, p.body), update: p.sync, dispose: off };
}

/** Seite in den Einstellungen; bleibt auch, wenn das Spiel schon als App läuft */
export function installPage(ui: Ui): Page {
  const el = h('div', h('p.dim', loadLine('Wird geladen …'))); let body: { el: HTMLElement; sync(): void } | null = null, gone = false;
  const sync = () => { if (gone) return; if (body) return body.sync(); const s = sheet.fetch(); if (s) { body = s.pageBody(ui); el.replaceChildren(body.el); } else if (sheet.failed) el.firstElementChild!.textContent = 'Die Anleitung lässt sich gerade nicht laden. Prüfe deine Verbindung.'; };
  sync(); const off = onInstall(sync); return { el, sync, frame: () => { if (!body) sync(); }, dispose: () => { gone = true; off(); } };
}

/** So lange steht der Titel ruhig, und so lange ist das Spiel mindestens offen: Bis dahin weiß es, ob eine neue Fassung lädt. */ const CALM = 0.6, OPEN = 1.5;
/** Öffnet die Anleitung bei jedem Öffnen des Spiels einmal, sobald der Titel ruhig steht. */
export function followInstall(ui: Ui) {
  let calm = 0, age = 0; const { app } = here(); if (app || memory.hidden) return; ui.app.on('session', (s) => { if (s) memory.told = true; }); // Wer schon losgespielt hat, wird nach der Mission nicht mehr angehalten.
  const off = ui.app.on('frame', ({ dt }) => {
    if (memory.told) return off(); age += dt; if (ui.panel || !installDue(ui.app, ui.root.classList.contains('renewing'), { told: memory.told, hidden: memory.hidden, app })) { calm = 0; return; }
    if (!sheet.fetch() || (calm += dt) < CALM || age < OPEN) return; memory.told = true; ui.open('install');
  });
}
