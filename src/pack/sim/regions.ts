import type { World } from '../../sim/World';
import type { MapSpec } from '../../contracts/sim';
import { LANDS } from '../../data/lands';
import { makeLevel } from '../../sim/world/maker';
import type { Applier, Finding, SimHost } from '../section';
import { shape, type RegionsData } from '../shape/regions';
import { rebase } from './scene/work';
import { settle } from './story/book';
import { landFaults } from './story/faults';
import { hook } from './story/hook';
import { stock } from './story/stock';

/** Eigene Gebiete, Änderungen an denen des Spiels und am Ausbau der Zuflucht */
const landOf = (d: Readonly<RegionsData>, id: string): string => { const r = d.own[id]; return r ? JSON.stringify([r.base, r.hand, r.rolled, !!r.boss, !!r.safe]) : ''; };
export default {
  shape, mount: () => ({
    set(data, w: World | null) {
      const id = w?.state.spec.regionId ?? '', was = landOf(stock.regions, id); stock.regions = data; settle(); if (!w) return;
      /* Wird an der laufenden Karte gezeichnet, entsteht sie an Ort und Stelle neu */ if (LANDS.has(id) && was && landOf(data, id) !== was) rebase(w, rawOf(w.state.spec)); hook(w);
    },
    world: hook,
  }),
  verify: (data): Finding[] => Object.entries(data.own).flatMap(([, r]) => landFaults(r).map((f) => ({ level: f.level, text: `„${r.name}“: ${f.text}` }))),
} satisfies Applier<RegionsData, SimHost>;
/** Die Karte ohne die Eingriffe von Szene und Gelände: Die kommen gleich danach wieder darüber */
const rawOf = (spec: MapSpec) => makeLevel(spec);
