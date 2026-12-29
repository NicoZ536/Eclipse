/**
 * Freie Expeditionen in den Wäldern: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die einen stammen aus den Karten der Aufträge, die anderen gibt es nur hier (alone).
 * Ein Ort bringt alles mit, was ihn an seinem Auftragsort ausmacht: Umriss, Gelände, Boden, Bewuchs und das Umland rundherum.
 */
import type { RoomType } from '../../../../../contracts/sim';
import { GROUND as G, SOLID, sdCircle, type MapCanvas } from '../../canvas';
import type { GenRoom, Plan } from '../../plan';
import { crown, drown, trim, plug, reserve, type Piece, type Pool } from '../free_kit';
import type { RoomModule } from '../types';
import { FIGHTS, KEYS, SIDES, type Ground } from './alone';
import { PLACES } from './index';
import { outline, strew } from './kit';
import { reliefOf } from './relief';

const ALONE = { ...FIGHTS, ...KEYS, ...SIDES }, GROUNDS = new Map<RoomModule, Ground>();
/** Kurzname der Karte -> Kennung */
const SITE: Record<string, string> = {
  fog: 'q_woods_fog', cutters: 'q_woods_cutters', hunter: 'q_woods_hunter', thorns: 'q_woods_thorns', stag: 'q_woods_stag', letters: 'q_woods_letters', herbs: 'q_woods_herbs', wagon: 'q_woods_wagon', flour: 'q_woods_flour', scouts: 'q_woods_scouts', graves: 'q_woods_graves', roots: 'q_woods_roots',
  greymaw: 'q_woods_greymaw', piper: 'q_woods_piper', raft: 'q_valtheris_carpenters', honey: 'q_valtheris_honey', ambush: 'q_valtheris_ambush', post: 'q_valtheris_post', caves: 'q_valtheris_poacher', giant: 'q_sanctum_resin', fungus: 'q_sanctum_mushrooms', kilns: 'q_ash_colliers', shards: 'q_cit_forest',
};
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const made = new Map<string, RoomModule>();
function build(ref: string): RoomModule {
  const known = made.get(ref); if (known) return known; const [id, k] = ref.split('.') as [string, string?]; let m: RoomModule;
  if (!k) { const o = ALONE[id]; if (!o) throw new Error(`Ort fehlt: ${ref}`); m = { ...o.m, shape(x) { hold(x); o.m.shape?.(x); plug(x.c, x.room); }, dress(x) { o.m.dress(x); grow(x.c, x.plan, x.room, o.g); } }; GROUNDS.set(m, o.g); }
  else {
    const site = SITE[id]!, place = PLACES[site], own = place?.rooms[k]; if (!place || !own) throw new Error(`Ort fehlt: ${ref}`);
    const relief = reliefOf(site, k), g: Ground = { form: place.forms?.[k], soil: place.soil, fill: place.fill, strew: place.strew, mottle: place.mottle };
    m = { ...own, shape(x) { hold(x); if (x.room.type !== 'puzzle') relief?.land(x); own.shape?.(x); plug(x.c, x.room); }, dress(x) { own.dress(x); relief?.low?.(x); grow(x.c, x.plan, x.room, g); } }; GROUNDS.set(m, g);
  }
  made.set(ref, m); return m;
}
/** Truhe, Schrein und Ereignis brauchen ihren Platz; in Rätselräumen bleibt die ganze Mitte für die Platten frei */
const hold = (x: Parameters<NonNullable<RoomModule['shape']>>[0]) => { reserve(x); if (x.room.type === 'puzzle') x.c.keep(sdCircle(x.room.x, x.room.z, x.room.r * 0.7), x.room, x.room.r); };
/** Bewuchs und Flecken, die sonst über die ganze Auftragskarte gehen, nur in diesem Raum */
function grow(c: MapCanvas, p: Plan, r: GenRoom, g: Ground) {
  if (g.strew) strew(c, p, g.strew, [r]); const soil = g.soil ?? G.grass, spots = g.mottle ?? (soil === G.dirt ? [[G.grass, 7, 0.6], [G.moss, 5, 0.72]] as const : []), k = Math.ceil(r.r * 1.6);
  spots.forEach(([ground, size, limit], i) => { for (let z = r.z - k; z <= r.z + k; z++) for (let x = r.x - k; x <= r.x + k; x++) { if (!c.inside(x, z)) continue; const j = z * c.w + x; if (c.owner[j] === r.id + 1 && !c.solid[j] && c.ground[j] === soil && c.noise(x, z, size, 71 + i) > limit) c.ground[j] = ground; } });
}
/** Umriss und Umland eines Orts. Offenes Umland (Wasser, Leere, Fels, Mauerwerk) reicht nur ein Stück weit, dahinter ist wieder Wald. */
export function carveFree(c: MapCanvas, r: GenRoom, m: RoomModule): boolean {
  const g = GROUNDS.get(m); if (!g) return false; const o = outline(r, r.type === 'puzzle' ? { k: 'oval', w: 1, d: 1, rough: 0.5 } : g.form ?? { k: 'oval', w: 1.06, d: 0.95, rot: (r.x * 7 + r.z * 3) % 3 });
  if (g.fill !== undefined && g.fill !== SOLID.forest) c.tint((x, z) => o.sd(x, z) - 6, r, o.reach + 9, g.fill, 3);
  c.carve(o.sd, r, o.reach, g.soil ?? G.grass, o.rough, r.id + 1); return true;
}
/** Musste ein Wahrzeichen weichen, steht dort ein anderes */
const CROWNS = [['tree_giant', 0.8], ['statue', 1.6], ['obelisk', 1.2], ['tree_dead', 2.2], ['tower_ruin', 0.75], ['stilt_hut', 0.8], ['monolith', 1.4], ['giant_skull', 0.8], ['statue_giant', 0.75]] as const;
export const crownFree = (c: MapCanvas, p: Plan) => { drown(c); trim(c); for (const q of c.props) if (q.kind === 'mushroom_glow') { q.collide = 0; q.scale = Math.min(1.7, q.scale); } /* durch Pilze läuft man hindurch, darum bleiben sie klein */ crown(c, p, CROWNS, false, (r) => [...c.held ?? []].some((q) => { const dx = q.x - r.x, dz = q.z - r.z; return Math.abs(dx - dz) < 14 && dx + dz < 4 && dx + dz > -10.6; })); };

const p = (list: string): Piece[] => list.split(' ').map((s) => ({ m: build(s), kin: s.split('.')[0]! }));
let pool: Pool | undefined;
/** Baut den Vorrat beim ersten Gebrauch: Aufträge kommen ohne ihn aus. `old` = Räume aus dem alten Vorrat, die bleiben */
export function woodsPool(old: { start: RoomModule; camp: RoomModule; secret: RoomModule; puzzle: RoomModule }): Pool {
  if (pool) return pool; const keep = (m: RoomModule): Piece => ({ m, kin: m.name });
  const sides: Partial<Record<RoomType, Piece[]>> = {
    treasure: p('coach hollow hunter.F letters.E post.B honey.B wagon.H'), shrine: p('handprints roots.B fog.H stag.M'), event: p('ownGrave honey.F piper.A piper.D scouts.E herbs.E caves.B fungus.B'), merchant: p('canopy scouts.C honey.C raft.E'), puzzle: [keep(old.puzzle), ...p('stag.N herbs.B thorns.F')],
  };
  return (pool = {
    start: [keep(old.start), ...p('stag.S cutters.S hunter.S thorns.S letters.S wagon.S scouts.S graves.S roots.S greymaw.S ambush.S caves.S giant.S fungus.S')],
    fight: p('treedoor antlers belltower mapmaker wagons feast sungate stairs mine treehouse swing mirror trunk fog.A fog.F fog.B fog.D cutters.A cutters.B cutters.C cutters.H cutters.F hunter.A hunter.B hunter.C hunter.D thorns.B stag.A stag.L stag.R letters.A letters.B letters.C herbs.A herbs.C herbs.D wagon.A wagon.B flour.A flour.B flour.C flour.D scouts.A scouts.B graves.A graves.C roots.H greymaw.A greymaw.B greymaw.C piper.B raft.A raft.B honey.A ambush.B post.A post.C caves.A caves.C giant.A giant.C fungus.A fungus.C kilns.A kilns.B'),
    key: p('hill herbs pen carver fog.E cutters.E hunter.E thorns.A thorns.D letters.D wagon.C scouts.D roots.C roots.D greymaw.D piper.E raft.C honey.D ambush.D post.D caves.D fungus.D'),
    camp: [keep(old.camp), ...p('overhang thorns.G greymaw.F graves.G cutters.G')], secret: [keep(old.secret), ...p('burrow cellar')], sides,
  });
}
