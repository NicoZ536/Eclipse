import type { Applier, SimHost } from '../section';
import { shape, type CampaignData } from '../shape/campaign';
import { settle } from './story/book';
import { hook } from './story/hook';
import { stock } from './story/stock';

/** Kapitel, Filme dazwischen, Tempo der Erfahrung */
export default { shape, mount: () => ({ set(data, w) { stock.campaign = data; settle(); if (w) hook(w); }, world: hook }) } satisfies Applier<CampaignData, SimHost>;
