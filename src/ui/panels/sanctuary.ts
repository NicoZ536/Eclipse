import type { Ui, View } from '../core/ctx';
import { frame } from '../core/widgets';

export function sanctuaryPanel(ui: Ui, _arg?: string): View { return { el: frame(ui, { title: 'Heiligtum', icon: 'sanctuary' }, '') }; }
