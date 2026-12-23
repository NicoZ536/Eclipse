/** Raumbausteine der vier Inseln. Jeder Name sagt, was hier geschehen ist oder wozu der Platz dient. */
import type { IsleId } from '../../../../contracts/ids';
import type { RoomType } from '../../../../contracts/sim';
import { GROUND as G, SOLID } from '../canvas';
import type { RoomModule } from '../regions/types';
import type { RoomCtx } from '../stage';
import * as S from './scenes';
import { mod } from './scenes';

export interface Isle {
  /** Boden, Kern zwischen den Räumen und dessen Rauheit */ ground: number; core: number; rough: number; path: number;
  start: RoomModule; fights: RoomModule[]; key?: RoomModule; boss?: RoomModule; camp?: RoomModule;
  /** Nebenräume in fester Mischung, damit jede Insel etwas anderes bietet */ mix: RoomType[]; sides: Partial<Record<RoomType, RoomModule[]>>;
}
/** Vier brennbare Plätze am Rand: Hier hält Runa im Kampf Abstand zum Licht */
const deck = (x: RoomCtx) => { x.mid().paint(x.room.r * 0.92, G.wood, 0.4); x.mid().paint(3, G.tile, 0.2); };

export const ISLE: Record<IsleId, Isle> = {
  holm: {
    ground: G.grass, core: SOLID.forest, rough: 1.4, path: G.path, mix: ['merchant', 'event', 'treasure', 'shrine'],
    start: mod('Steg von Heringsholm', [S.slipway], { floor: 5, ground: G.wood, rim: ['mooring', 'barrel', null, 'crate'], n: 9 }),
    fights: [
      mod('Platz der leeren Netze', [S.netYard, S.drying, S.netYard, S.hut], { floor: 5, rim: ['fish_rack', 'reeds', null, 'barrel', 'rock'] }),
      mod('Gasse der Räucherhütten', [S.smokehouse, S.smokehouse, S.drying], { floor: 6, ground: G.path, rim: ['firewood', 'fence', null, 'barrel'] }),
      mod('Bootswerft im Schilf', [S.boatShed, S.slipway, S.boatShed], { floor: 5, ground: G.wood, pool: 3, rim: ['reeds', 'reeds', 'driftwood', null] }),
      mod('Wiese hinter den Häusern', [S.hut, S.memorial, S.drying], { rim: ['fence', 'bush', null, 'rock', 'fence'], n: 16 }),
      mod('Fischmarkt ohne Kunden', [S.market, S.market, S.kitchen], { floor: 7, ground: G.wood, rim: ['crate', 'barrel', null, 'mooring'] }),
      mod('Priel am Dorfrand', [S.netYard, S.hut, S.tidepool], { pool: 4.4, floor: 4, rim: ['reeds', 'kelp', 'rock', null] }),
    ],
    key: mod('Tjarks Netzhof', [S.netYard, S.memorial, S.netYard, S.boatShed], { floor: 8, ground: G.dirt, pool: 3.4, rim: ['net_rack', 'mooring', null, 'driftwood', 'net_rack', null], n: 18 }),
    sides: {
      merchant: [mod('Stand am Pfahlhaus', [S.market, S.hut], { floor: 4, ground: G.wood, rim: ['barrel', 'lantern', null, 'crate'], n: 10 })],
      event: [mod('Dorfplatz mit dem Suppentopf', [S.kitchen, S.hut], { floor: 4.4, ground: G.path, rim: ['fence', 'barrel', null], n: 11 }), mod('Haus der alten Seekarten', [S.hut, S.chartTable], { floor: 3.6, ground: G.wood, rim: ['crate', null, 'fish_rack'], n: 10 })],
      treasure: [mod('Vorratskeller unter den Pfählen', [S.cargo, S.smokehouse], { floor: 4, rim: ['barrel', 'crate', null], n: 11 }), mod('Verlassenes Bootshaus', [S.boatShed, S.cargo], { floor: 4, ground: G.wood, rim: ['driftwood', null, 'mooring'], n: 10 })],
      shrine: [mod('Gedenkplatz der Seeleute', [S.memorial], { floor: 3.4, ground: G.stone, rim: ['candles', 'rock', null, 'bush'], n: 11 })],
    },
  },
  reef: {
    ground: G.stone, core: SOLID.cliff, rough: 2.2, path: G.dirt, mix: ['event', 'puzzle', 'treasure', 'shrine'],
    start: mod('Anleger zwischen den Felsen', [S.bellBuoy], { floor: 4, ground: G.wood, rim: ['rock', 'kelp', null, 'rock'], n: 9 }),
    fights: [
      mod('Brandung am Rückgrat', [S.stacks, S.tidepool, S.stacks], { pool: 3.4, rim: ['rock', 'kelp', 'shells', null, 'rock_large'] }),
      mod('Höhle der leuchtenden Quallen', [S.cave, S.cave, S.tidepool], { floor: 5, ground: G.shallow, rim: ['rock_large', 'coral', null, 'crystal_blue'] }),
      mod('Nester der Sturmmöwen', [S.nests, S.stacks, S.nests], { rim: ['bones', 'rock', null, 'driftwood'] }),
      mod('Zerbrochene Glockenboje', [S.bellBuoy, S.driftCross, S.stacks], { floor: 4, rim: ['rock', 'driftwood', null, 'kelp'] }),
      mod('Stufen zum Glockenturm', [S.ropes, S.signalStones, S.stacks], { floor: 6, ground: G.tile, rim: ['rock', 'lantern', null, 'rubble'] }),
      mod('Muschelbank', [S.tidepool, S.tidepool, S.driftCross], { floor: 7, ground: G.dirt, pool: 3, rim: ['shells', 'shells', 'coral', null, 'rock'] }),
    ],
    key: mod('Immes Glockenplatz', [S.ropes, S.stacks, S.signalStones, S.stacks], { floor: 8, ground: G.tile, rim: ['sea_stack', null, 'rock', 'lantern', null, 'rock_large'], n: 16, mid: (x) => { const a = x.spot(); if (a !== undefined) x.at(a, x.room.r - 1.2).put('bell_tower', 0, 0, 0, { tall: true }); } }),
    sides: {
      event: [mod('Kammer hinter dem Wasserfall', [S.cave, S.tidepool], { pool: 2.4, rim: ['rock', 'coral', null], n: 11 }), mod('Strandplatz der Schiffbrüchigen', [S.survivorCamp, S.driftCross], { floor: 4, rim: ['driftwood', 'shells', null], n: 11 })],
      puzzle: [mod('Steinkreis der Lotsen', [S.signalStones], { floor: 4.4, ground: G.tile, rim: ['rune_stone', null, 'rock'], n: 10 })],
      treasure: [mod('Felsspalte mit Strandgut', [S.cargo, S.cave], { rim: ['rock', 'rock_large', null], n: 11 }), mod('Lotsenversteck', [S.survivorCamp, S.cargo], { floor: 4, rim: ['rock', 'barrel', null], n: 10 })],
      shrine: [mod('Kapelle der Lotsen', [S.memorial, S.ropes], { floor: 4, ground: G.tile, rim: ['candles', 'rock', null], n: 10 })],
    },
  },
  wrecks: {
    ground: G.dirt, core: SOLID.ruin, rough: 1.8, path: G.wood, mix: ['treasure', 'event', 'shrine', 'treasure'],
    start: mod('Strand der hundert Kiele', [S.ribs], { floor: 4, ground: G.wood, rim: ['driftwood', 'shells', null, 'driftwood'], n: 9 }),
    fights: [
      mod('Bauch der „Seeschwalbe“', [S.ribs, S.ribs, S.cargo], { floor: 6, ground: G.wood, rim: ['ship_rib', null, 'driftwood', 'barrel'] }),
      mod('Mastenwald', [S.fallenMast, S.fallenMast, S.anchors], { rim: ['mast', null, 'driftwood', 'shells', 'mast'] }),
      mod('Ruriks Holzplatz', [S.breakers, S.breakers, S.sternwreck], { floor: 5, rim: ['woodpile', 'stump', null, 'driftwood'] }),
      mod('Heck der „Guten Hoffnung“', [S.sternwreck, S.cargo, S.figureheads], { floor: 5, ground: G.wood, rim: ['driftwood', 'crate', null, 'barrel'] }),
      mod('Bucht der Anker', [S.anchors, S.anchors, S.fallenMast], { pool: 4, rim: ['anchor', null, 'kelp', 'driftwood', 'rock'] }),
      mod('Lager der Gestrandeten', [S.survivorCamp, S.survivorCamp, S.breakers], { floor: 5, rim: ['driftwood', 'barrel', null, 'crate'] }),
    ],
    key: mod('Ruriks Abwrackplatz', [S.breakers, S.sternwreck, S.ribs, S.breakers], { floor: 8.4, ground: G.dirt, rim: ['driftwood', null, 'woodpile', 'ship_rib', null, 'driftwood'], n: 18 }),
    sides: {
      treasure: [mod('Laderaum voller Kisten', [S.cargo, S.cargo], { floor: 4.4, ground: G.wood, rim: ['crate', 'barrel', null], n: 12 }), mod('Kapitänskajüte im Sand', [S.chartTable, S.sternwreck], { floor: 4, ground: G.wood, rim: ['crate', null, 'driftwood'], n: 10 }), mod('Zerbrochenes Ruderboot', [S.slipway, S.fallenMast], { rim: ['driftwood', 'shells', null], n: 11 })],
      event: [mod('Reihe der Galionsfiguren', [S.figureheads], { floor: 4, ground: G.wood, rim: ['driftwood', null, 'candles'], n: 11 }), mod('Unter dem umgedrehten Rumpf', [S.ribs, S.survivorCamp], { floor: 4.4, ground: G.wood, rim: ['ship_rib', null, 'barrel'], n: 10 })],
      shrine: [mod('Altar aus Planken', [S.memorial, S.fallenMast], { floor: 3.6, ground: G.wood, rim: ['candles', 'driftwood', null], n: 10 })],
    },
  },
  watch: {
    ground: G.dirt, core: SOLID.cliff, rough: 1.8, path: G.wood, mix: ['event', 'treasure'],
    start: mod('Anleger vor Runas Wacht', [S.flagStaff], { floor: 4.6, ground: G.wood, rim: ['mooring', 'lantern', null], n: 9 }),
    fights: [
      mod('Wache vor dem Flaggschiff', [S.flagStaff, S.powderStore, S.deckRail], { floor: 6, ground: G.wood, rim: ['banner', null, 'barrel', 'driftwood'] }),
      mod('Quartier der Mannschaft', [S.crewHammocks, S.crewHammocks, S.cargo], { floor: 7, ground: G.wood, rim: ['crate', 'mast', null, 'barrel'] }),
      mod('Gräber der Flotte', [S.graves, S.graves, S.memorial], { floor: 4, ground: G.stone, rim: ['gravestone', null, 'candles', 'driftwood'] }),
      mod('Pulverdeck', [S.powderStore, S.deckRail, S.powderStore], { floor: 7, ground: G.wood, rim: ['barrel', null, 'bridge_rail', 'crate'] }),
    ],
    camp: mod('Letztes Feuer vor der „Morgenstern“', [S.survivorCamp, S.cargo], { floor: 4, rim: ['driftwood', 'rock', null], n: 11 }),
    boss: { name: 'Deck der „Morgenstern“', shape: deck, dress: (x) => { const r = x.room.r; for (const [a, k] of [[Math.PI + 0.78, 'ship_stern'], [Math.PI - 0.5, 'mast'], [Math.PI + 1.9, 'mast']] as const) x.at(a, r - 1.4).put(k, 0, 0, 0, { tall: true, inSolid: true }); x.rim(22, r - 0.7, (s, i) => { s.put(i % 3 ? 'bridge_rail' : 'lantern', 0, 0, 0, { onLane: false }); }, 0.34); } },
    sides: {
      event: [mod('Runas Kartenraum', [S.chartTable, S.chartTable], { floor: 5, ground: G.wood, rim: ['crate', null, 'lantern'], n: 10 }), mod('Bordküche', [S.kitchen, S.crewHammocks], { floor: 5, ground: G.wood, rim: ['barrel', 'sacks', null], n: 10 })],
      treasure: [mod('Zahlmeisterei', [S.cargo, S.chartTable], { floor: 5, ground: G.wood, rim: ['crate', null, 'barrel'], n: 11 }), mod('Segelkammer', [S.crewHammocks, S.cargo], { floor: 5, ground: G.wood, rim: ['sacks', 'mast', null], n: 10 })],
    },
  },
};
export const PIER: RoomModule = mod('Steg an der Küste', [S.slipway, S.netYard], { floor: 6, ground: G.wood, rim: ['mooring', 'lantern', null, 'barrel', 'reeds'], n: 12 });
