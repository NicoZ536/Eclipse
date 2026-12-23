/** Heldenbuch: Gepäck und die vier Blätter des Charakters teilen sich eine Reiterleiste. */
import type { Ui } from '../../core/ctx';
import { news } from '../../core/finds';
import { tabs } from '../../core/widgets';

export type BookPage = 'bag' | 'stats' | 'abilities' | 'talents' | 'goals';
export function bookTabs(ui: Ui, at: BookPage, turn: (p: BookPage) => void): HTMLElement {
  const c = ui.app.character;
  return tabs<BookPage>(ui, [
    { id: 'bag', label: 'Gepäck', icon: 'bag', badge: at === 'bag' ? 0 : news(ui.app).count }, { id: 'stats', label: 'Werte', icon: 'character', badge: c?.attributePoints }, { id: 'abilities', label: ui.phone ? 'Können' : 'Fähigkeiten', icon: 'book' },
    { id: 'talents', label: 'Talente', icon: 'star', badge: c?.talentPoints }, { id: 'goals', label: 'Ziele', icon: 'trophy' },
  ], at, (p) => { if (p !== at) turn(p); });
}
