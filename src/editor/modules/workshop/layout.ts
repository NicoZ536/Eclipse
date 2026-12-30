import { type Layout, split, tabs } from '../../core/layout';
/** Fenster der Werkstatt: links die Teile, in der Mitte der Gegenstand, rechts seine Eigenschaften */
export const LAYOUT: Layout = { root: split('row', [0.2, 0.55, 0.25], tabs(['workshop'], 'left'), tabs(['viewport'], 'center'), tabs(['workshop.cards', 'history'], 'right')), floats: [] };
