/**
 * Freie Expeditionen in Valtheris: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die einen stammen aus den gezeichneten Karten der Aufträge, die anderen gibt es nur hier (valtheris_alone).
 */
import type { RoomType } from '../../../../contracts/sim';
import { GROUND as G, sdCircle, type MapCanvas } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx } from '../stage';
import { crown, flipped, isFlipped, lead, plug, reserve, trim, type Piece, type Pool } from './free_kit';
import type { RoomModule } from './types';
import { ALONE } from './valtheris_alone';
import { box, moduleOf, type Foot, type Look, type Room } from './valtheris_draw';
import { LOOKS } from './valtheris_looks';

const FEET = new Map<RoomModule, Foot>(), made = new Map<string, RoomModule>();
/** Platz für Truhe, Schrein und Ereignis; in Rätselräumen bleibt die ganze Mitte für die Platten frei */
const hold = (x: RoomCtx) => { reserve(x); if (x.room.type === 'puzzle') x.c.keep(sdCircle(x.room.x, x.room.z, x.room.r * 0.7), x.room, x.room.r); };
/** Orte `Karte.Zeichen` aus den Aufträgen; ohne Punkt einer von hier */
function build(ref: string): RoomModule {
  const known = made.get(ref); if (known) return known; const [id, k] = ref.split('.') as [string, string?], look: Look | undefined = k ? LOOKS[`q_${id}`] ?? LOOKS[`q_valtheris_${id}`] : undefined, room: Room | undefined = k ? look?.rooms[k] : ALONE[id]; if (!room || room.mod) throw new Error(`Ort fehlt: ${ref}`);
  const own = moduleOf({ land: () => {}, rooms: { it: room } }, 'it', () => undefined), m: RoomModule = { ...own, mark: undefined, shape(x) { hold(x); own.shape!(x); plug(x.c, x.room); if (x.room.slot !== 'secret') lead(x.c, x.plan, x.room, G.tile, G.stone, [G.dirt, G.grass, G.moss, G.path, G.field, G.ash], 1.7, 0.5, room.core ? 0 : 0.34); } };
  FEET.set(m, room.foot); made.set(ref, m); return m;
}
/** Umriss eines Orts: Rätselkammern bleiben innerhalb des Radius, sonst läge das Siegeltor im Raum */
export function footOf(r: GenRoom, m: RoomModule): Foot | undefined {
  const f = FEET.get(m); if (!f) return undefined; const own = r.type === 'puzzle' ? box(Math.floor(r.r), Math.floor(r.r), Math.floor(r.r) * 0.586) : f;
  return isFlipped(r) ? { ...own, sd: (x, z) => flipped({ x, z }, own.sd(x, z)) } : own;
}
/** Musste ein Wahrzeichen weichen, steht dort ein anderes */
const CROWNS = [['statue', 1.6], ['house_ruin', 0.75], ['obelisk', 1.3], ['tower_ruin', 0.75], ['pillar', 1.8], ['statue_giant', 0.8], ['arch', 1.1], ['chain_pillar', 1.6], ['crystal_violet', 2.2]] as const;
export const crownCity = (c: MapCanvas, p: Plan) => { trim(c); crown(c, p, CROWNS); };

const p = (list: string): Piece[] => list.split(' ').map((s) => ({ m: build(s), kin: s.split('.')[0]!, hero: [[0, 8.4], [-4, 7], [4, 7]] }));
let pool: Pool | undefined;
/** Baut den Vorrat beim ersten Gebrauch. `old` = Räume aus dem alten Vorrat, die bleiben */
export function cityPool(old: { start: RoomModule; keys: RoomModule[]; fights: RoomModule[]; secret: RoomModule; camp: RoomModule }): Pool {
  if (pool) return pool; const keep = (m: RoomModule): Piece => ({ m, kin: m.name });
  const sides: Partial<Record<RoomType, Piece[]>> = {
    treasure: p('counting lute wall.F jailer.F gate.F court.G aqueduct.F'), shrine: p('niche mirrorwell masons.G seals.G'), event: p('widow toys.B theatre.F soap.D chronicle.D wine.G rifts.F corvin.B'), merchant: p('milk market.D aqueduct.G doors_belfry.K'), puzzle: p('chess seals.H jailer.G hunt_shield.K'),
  };
  return (pool = {
    start: [keep(old.start), ...p('coach market.S seals.S chronicle.S guardian.S theatre.S printers.S toys.S court.S soap.S giant.S doors_archive.S sea_sailmakers.S wall.S')],
    fight: [...old.fights.map(keep), ...p('bell dollhouse bakers coins banners roofgarden gallows generals litter arches hospital waxworks sundial circus waterclock camp.B camp.C chronicle.A chronicle.C chronicle.E wall.A wall.B market.A market.B market.C seals.A seals.C guardian.A guardian.B ore.B ore.D names.A names.C names.F brothers.A brothers.C masons.A masons.D rifts.A rifts.C rifts.D banners.A banners.C jailer.A jailer.C glutton.A glutton.C knights.C traders.A traders.C traders.D giant.A giant.C tools.A tools.C tools.D beacon.A beacon.C corvin.A corvin.D sanctum_gravedigger.A sanctum_books.A sanctum_books.D sanctum_market.A sanctum_market.C ash_friends.B theatre.A theatre.C printers.A printers.C wine.A wine.F aqueduct.A aqueduct.C toys.A toys.C toys.D court.A soap.A soap.F gate.A doors_archive.A doors_archive.C doors_books.A doors_books.C doors_night.C chain_workshop.C sea_sailmakers.C cellar_hatches.A hunt_drummer.A')],
    key: [...old.keys.map(keep), ...p('emptygrave chandeliers blacksun trapdoor names.D brothers.D masons.C masons.B rifts.E glutton.D knights.E aqueduct.E printers.D gate.C cit_crest.A cellar_hatches.C soap.C')],
    camp: [keep(old.camp), ...p('neighbors cit_crest.B camp.D brothers.E knights.B')], secret: [keep(old.secret), ...p('smuggler mint')], sides,
  });
}
