/**
 * Freie Expeditionen in der Unterstadt: der Vorrat, aus dem der Startwert die Keller zieht (free_kit). Die einen stammen aus den Karten der Aufträge, die anderen gibt es nur hier (undercity_alone).
 */
import type { RoomType } from '../../../../contracts/sim';
import { sdCircle, type MapCanvas } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx } from '../stage';
import { cast, crown, flipped, isFlipped, reserve, trim, type Piece, type Pool } from './free_kit';
import type { RoomModule } from './types';
import { CAMP, EVENT, FIGHTS, KEYS, MERCHANT, PUZZLE, SECRET, SHRINE, START, TREASURE } from './undercity_alone';
import { FREE } from './undercity_free';
import { G, fit, hollow, type CellarRoom } from './undercity_kit';
import { STORY } from './undercity_story';

const BUILT = new Map<RoomModule, { room: CellarRoom; floor: number }>(), LOOKS = { ...STORY, ...FREE };
/** Platz für Truhe, Schrein und Ereignis; in Rätselräumen bleibt die ganze Mitte für die Platten frei */
const hold = (x: RoomCtx) => { reserve(x); if (x.room.type === 'puzzle') x.c.keep(sdCircle(x.room.x, x.room.z, x.room.r * 0.7), x.room, x.room.r); };
const piece = (room: CellarRoom, kin: string, floor: number = G.stone): Piece => { const m = fit({ ...room, shape(x) { hold(x); room.shape?.(x); } }, true); BUILT.set(m, { room, floor }); return { m, kin, hero: [[0, 8.4], [-4, 7], [4, 7]] }; };
const own = (list: Record<string, CellarRoom>) => Object.entries(list).map(([k, m]) => piece(m, k));
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const p = (list: string): Piece[] => list.split(' ').map((s) => { const [id, k] = s.split('.') as [string, string], look = LOOKS[`cellar_${id}`], room = look?.rooms[k]; if (!room?.foot) throw new Error(`Ort fehlt: ${s}`); return piece(room, id, look!.floor); });

const sides: Partial<Record<RoomType, Piece[]>> = { treasure: [...own(TREASURE), ...p('oven.K locks.B dark.K')], shrine: own(SHRINE), event: own(EVENT), merchant: own(MERCHANT), puzzle: own(PUZZLE) };
/** Räume, die ihre eigene Bauart haben: der Abstieg, die Wurzelhöhle, die Kammer der Kinder */
export const cellarPool = (old: { start: RoomModule; camp: RoomModule; secret: RoomModule }): Pool => ({
  start: [{ m: old.start, kin: 'abstieg' }, ...own(START), ...p('knocks.S crier.S bell.S oven.S files.S beams.S family.S locks.S bats.S')],
  fight: [...own(FIGHTS), ...p('knocks.A knocks.C knocks.D crier.A crier.B crier.C bell.A bell.B oven.A oven.B oven.C oven.D walk.A walk.B walk.D osric.A osric.B seekers.A seekers.B seekers.C files.A files.C hinges.A hinges.C hinges.D beams.A beams.C dark.A dark.B dark.C family.A family.C bats.A bats.C bats.D locks.A locks.C')],
  key: [...own(KEYS), ...p('knocks.E crier.X bell.C seekers.E seekers.X files.X hinges.E family.E family.X bats.E locks.E locks.X dark.E')],
  camp: [{ m: old.camp, kin: 'wurzel' }, ...own(CAMP), ...p('beams.D')], secret: [{ m: old.secret, kin: 'kinder' }, ...own(SECRET)], sides,
});
/** Baut den Umriss eines gezogenen Kellers; `false`, wenn der Raum seine alte Bauart hat */
export function carveCellar(c: MapCanvas, plan: Plan, r: GenRoom, pool: Pool): boolean {
  const m = cast(plan, pool).get(r), b = m && BUILT.get(m); if (!b) return false; const f = b.room.foot!; hollow(c, r, isFlipped(r) ? { ...f, sd: (x, z) => flipped({ x, z }, f.sd(x, z)) } : f, b.floor); return true;
}
/** Musste ein Wahrzeichen weichen, steht dort ein anderes */
const CROWNS = [['pillar', 1.7], ['hearth', 1.4], ['bell_frame', 1.3], ['statue', 1.6], ['prop_beam', 1.8], ['cask', 1.4], ['pipes', 1.5], ['bookshelf', 1.4], ['candle_wall', 1.6], ['gearwork', 1.4]] as const;
export const crownCellar = (c: MapCanvas, plan: Plan) => { trim(c); crown(c, plan, CROWNS); };
