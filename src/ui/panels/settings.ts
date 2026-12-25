import type { Ui, View } from '../core/ctx';
import { folio, type PageDef } from './settings/folio';
import { displayPage, graphicsPage, soundPage } from './settings/look';
import { controlsPage } from './settings/keys';
import { aimPage } from './settings/aim';
import { touchPage } from './settings/touch';
import { vaultPage } from './settings/vault';
import { accountPage } from '../account/page';
import { newsPage } from './news';
import { installPage } from './install';

const TOUCH: PageDef = { id: 'touch', label: 'Touch', icon: 'touch', make: touchPage }, KEYS: PageDef = { id: 'keys', label: 'Steuerung', icon: 'keyboard', make: controlsPage };

/** Einstellungen. Alles wirkt sofort; die Seiten gleichen nur ihre Werte an und werden nie unter dem Finger neu gebaut. */
export function settingsPanel(ui: Ui, arg?: string): View {
  const byTouch = ui.input.device ? ui.input.device === 'touch' : ui.input.touch;
  return folio(ui, { title: 'Einstellungen', icon: 'gear', cls: 'settings', start: arg, pages: [
    { id: 'graphics', label: 'Grafik', icon: 'monitor', make: graphicsPage }, { id: 'sound', label: 'Klang', icon: 'sound', make: soundPage }, ...(byTouch ? [TOUCH] : [KEYS]), { id: 'aim', label: 'Ziel', icon: 'target', make: aimPage }, ...(byTouch ? [KEYS] : [TOUCH]),
    { id: 'display', label: 'Darstellung', icon: 'eye', make: displayPage }, { id: 'save', label: 'Spielstand', icon: 'save', make: vaultPage }, { id: 'account', label: 'Konto', icon: 'character', make: accountPage }, { id: 'install', label: 'Als App', icon: 'install', make: installPage }, { id: 'news', label: 'Patchnotes', icon: 'scroll', make: newsPage } ] });
}
