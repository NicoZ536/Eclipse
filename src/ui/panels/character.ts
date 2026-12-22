import type { Ui, View } from '../core/ctx';
import { frame } from '../core/widgets';

export function characterPanel(ui: Ui, _arg?: string): View { return { el: frame(ui, { title: 'Charakter', icon: 'character' }, '') }; }
