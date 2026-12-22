import type { DialogSpec } from '../../contracts/sim';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
export const dialogView = (_ui: Ui, d: DialogSpec): View => ({ el: h('div', d.title) });
