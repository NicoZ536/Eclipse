import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
export const createHud = (_ui: Ui): View => ({ el: h('div') });
