import type { Applier, SimHost } from '../section';
import { shape, type QuestsData } from '../shape/quests';
import { settle } from './story/book';
import { hook } from './story/hook';
import { stock } from './story/stock';

/** Eigene und geänderte Aufträge */
export default { shape, mount: () => ({ set(data, w) { stock.quests = data; settle(); if (w) hook(w); }, world: hook }) } satisfies Applier<QuestsData, SimHost>;
