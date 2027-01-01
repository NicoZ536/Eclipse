import type { Applier, SimHost } from '../section';
import { shape, type QuestsData } from '../shape/quests';
import { settle } from './story/book';
import { hook } from './story/hook';
import { storyCarry } from './story/quest';
import { stock } from './story/stock';
import { addCarry } from '../../sim/world/carry';
import { folkCarry } from './scene/folk';

/** Eigene und geänderte Aufträge */
export default { shape, mount() { addCarry(folkCarry); addCarry(storyCarry); return { set(data, w) { stock.quests = data; settle(); if (w) hook(w); }, world: hook }; } } satisfies Applier<QuestsData, SimHost>;
