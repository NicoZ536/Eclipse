import type { Applier, SimHost } from '../section';
import { shape, type DialogueData } from '../shape/dialogue';
import { settle } from './story/book';
import { hook } from './story/hook';
import { resettle } from './story/people';
import { stock } from './story/stock';

/** Gespräche, Bewohner, Läden, Schriftstücke */
export default { shape, mount: () => ({ set(data, w) { const was = JSON.stringify(stock.dialogue.people); stock.dialogue = data; settle(); if (!w) return; hook(w); if (JSON.stringify(data.people) !== was) resettle(w); }, world: hook }) } satisfies Applier<DialogueData, SimHost>;
