/** Freie Expeditionen in der Wüste: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die meisten stammen aus den Karten der Aufträge, die übrigen gibt es nur hier (lightsands_frei). */
import type { RoomType } from '../../../../contracts/sim';
import type { Piece, Pool } from './free_kit';
import * as F from './lightsands_frei';
import type { SandLook, SandRoom } from './lightsands_kit';
import { LAMPERS, MIRRORS, TRAIL } from './lightsands_orte1';
import { LAMPS, MARSHAL, NESRIN } from './lightsands_orte2';
import { CHAINS, POLISH, VILLAGE, WELL } from './lightsands_orte3';
import { COLORS, DUNKEL, MOTH, TRADERS } from './lightsands_orte4';

const ALL: Record<string, SandLook> = { trail: TRAIL, lampers: LAMPERS, mirrors: MIRRORS, marshal: MARSHAL, lamps: LAMPS, nesrin: NESRIN, village: VILLAGE, polish: POLISH, well: WELL, chains: CHAINS, moth: MOTH, traders: TRADERS, dark: DUNKEL, colors: COLORS };
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte. Raumform und Umland kommen mit. */
const p = (list: string): Piece[] => list.split(' ').map((s) => { const [id, k] = s.split('.') as [string, string], l = ALL[id]!, m = l.rooms[k]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m: { ...m, mark: undefined, crank: undefined, form: l.shape?.[k] ?? l.shape?._, wand: l.base } as SandRoom, kin: id }; });
const own = (kin: string, list: readonly SandRoom[]): Piece[] => list.map((m, i) => ({ m, kin: `${kin}${i}` }));
const sides: Partial<Record<RoomType, Piece[]>> = { treasure: [...own('schatz', F.TREASURES), ...p('trail.K nesrin.K village.K well.K colors.K')], shrine: own('schrein', F.SHRINES), merchant: own('stand', F.STALLS), puzzle: own('raetsel', F.PUZZLES), event: own('ereignis', F.EVENTS.filter((m) => !m.home)) };
export const SANDS_POOL: Pool = {
  start: p('trail.S mirrors.S marshal.S lamps.S nesrin.S village.S polish.S well.S moth.S traders.S'),
  fight: [...own('frei', F.FIGHTS), ...p('trail.A trail.B trail.C trail.D lampers.A lampers.B lampers.D mirrors.B mirrors.C mirrors.D marshal.A marshal.B marshal.D lamps.B lamps.C lamps.E nesrin.A nesrin.B nesrin.D village.A village.B village.C polish.A polish.B polish.C polish.E well.A well.B well.C chains.A chains.C chains.D moth.A moth.B moth.C moth.D traders.A traders.B traders.C traders.E dark.A dark.B dark.C dark.D colors.A colors.B colors.C')],
  key: [...own('siegel', F.KEYS), ...p('trail.E lampers.C lampers.E mirrors.E lamps.X village.E well.E chains.E moth.E dark.E colors.E polish.X lampers.X')],
  camp: [...own('rast', F.CAMPS), ...p('nesrin.C lamps.D')], secret: own('geheim', F.SECRETS), sides,
};
