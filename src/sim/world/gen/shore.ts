/**
 * Trockene Füße: Beete, Bottiche, Kerzen und Tafeln gehören aufs Trockene, Brunnen ganz ins Becken oder ganz an Land. Räume malen Tümpel und stellen Dinge unabhängig voneinander hin; landet eines auf der Uferkante oder im Flachwasser,
 * weicht hier das Wasser, nicht das Ding: Körper, Wege und Plätze bleiben, wie sie sind. Nur Flachwasser auf begehbarem Grund, kein Würfeln.
 */
import { exact } from '../../../core/exact';
import { GROUND, SOLID, type RegionId } from '../../../contracts/ids';
import type { LevelMap } from '../../../contracts/sim';
import { propSpot, thingSpot, type Spot } from './outline';

/** Hier ist Überflutetes gewollt: Hausrat darf im Wasser stehen, nur nicht quer auf der Kante. Im Nebelmeer brennt trotzdem kein Feuer im Watt */
const FLOODED: ReadonlySet<RegionId> = new Set(['sanctum']), SEA: ReadonlySet<RegionId> = new Set(['mistsea']), LAND: ReadonlySet<RegionId> = new Set(['woods', 'valtheris', 'undercity', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'morningland', 'skychain', ...FLOODED, ...SEA]);
/** Kleines Gut: überall nur von der Kante herunter */ const GOODS = /^(crate|barrel|cask|cart|ore_cart|sled|lava_vent|pipes|urn|table|sacks)$/;
const DRY = /^(flower_bed|wheat|haystack|candles|candle_wall|table|long_table|feast|bunk|child_bed|tent|dune_tent|sail_tent|campfire|torch|lantern|firewood|bookshelf|archive_shelf|book_pile|lectern|easel|drafting_table|garden_bench|cloth_line|laundry|bunting|lamp_line|bath_tub|glass_orbs|loom|sacks|flour_sacks|beehive|farmhouse|smoke_hut|hearth|chimney|bread_oven|wine_press|weapon_rack|pelt_rack|swing|veiled_mirror|memorial_stone)$/;
/** Darf mitten im Becken stehen, nur nicht auf dessen Kante */ const EITHER = /^(well|statue|statue_giant|obelisk|monolith|cage|blind_mirror|frozen_fountain|altar|gearwork|stairs|boat|figurehead|giant_clam|tower_ruin|lighthouse|house_ruin|gatehouse|chimney|bell_frame|brazier|pillar|rune_stone|rock_large|crystal_blue|crystal_violet)$/;
/** Feuer brennt nur an Land */ const FIRE = /^(campfire|hunt_camp)$/;
/** Luft bis zum Ufer in Metern; deckt das Ding so viel vom Tümpel zu, verschwindet er ganz statt als Rest hervorzuschauen; ebenso kleinere Reste (Felder) */
const AIR = 1, MOST = 0.3, SMALL = 14, BROAD = 60, /** kleinere Pfützen (Felder) sind Reste; im Wald, wo Wasser nie eingefasst ist, sieht auch ein Fleck von drei mal drei Feldern wie ein Loch aus */ CRUMB = 7, HOLE = 10;

/** Weicht das Wasser vor einem Beet, kann der Brunnen daneben neu auf der Kante stehen: darum ein zweiter Durchgang */
export const dryFeet = (m: LevelMap): LevelMap => { const next = drain(m); return next === m ? m : drain(next); };
function drain(m: LevelMap): LevelMap {
  if (!LAND.has(m.regionId) || m.scene) return m;
  const { w } = m, sides = [1, -1, w, -w] as const, wet = (i: number) => m.ground[i] === GROUND.shallow && !m.solid[i], pool = new Int32Array(m.ground.length), size: number[] = [0];
  for (let s = 0; s < pool.length; s++) { if (pool[s] || !wet(s)) continue; const id = size.length, part = [s]; pool[s] = id; for (let k = 0; k < part.length; k++) for (const d of sides) { const j = part[k]! + d; if (!pool[j] && wet(j)) { pool[j] = id; part.push(j); } } size.push(part.length); }
  if (size.length < 2) return m;
  /** Pfützenreste: Wo ein Weg über einen Tümpel gemalt ist, blieben ein, zwei Felder Wasser mitten auf dem Boden stehen */
  const crumb = size.map((v, id) => id > 0 && v < (m.regionId === 'woods' ? HOLE : CRUMB)); for (let i = w; i < pool.length - w; i++) if (crumb[pool[i]!] && sides.some((d) => m.solid[i + d] && m.fill[i + d] === SOLID.water)) crumb[pool[i]!] = false;
  /** Loses am Rand eines größeren Gewässers: Hier weicht das Ding, sonst risse ein Kerzenstummel einen Kanal auf */
  const adrift = new Set(m.props.filter((p) => !p.hidden && p.collide <= 0 && /^(candles|book_pile|firewood|flour_sacks|glass_orbs)$/.test(p.kind) && size[pool[Math.floor(p.z) * w + Math.floor(p.x)]!]! > BROAD));
  if (adrift.size) { const at = new Set([...adrift].map((p) => `${p.x},${p.z}`)); m = { ...m, props: m.props.filter((p) => !adrift.has(p)), lights: m.lights.filter((l) => !at.has(`${l.x},${l.z}`)) }; }
  const spots: Spot[] = m.props.flatMap((p) => { const s = !p.hidden && (DRY.test(p.kind) || GOODS.test(p.kind) || (EITHER.test(p.kind) && p.collide > 0)) ? propSpot(p) : null; return s ? [s] : []; });
  for (const i of m.interactables) { const s = i.kind === 'lore' || i.kind === 'campfire' || i.kind === 'hunt_camp' || i.kind === 'merchant' || i.kind === 'npc' || i.kind === 'shrine' || i.kind === 'ice_door' || i.kind === 'breakable' || i.kind === 'chest' || ((i.kind === 'quest' || i.kind === 'beat') && (FLOODED.has(m.regionId) || !!i.data.look)) ? thingSpot(i) : null; if (s) spots.push(DRY.test(String(i.data.look ?? '')) || i.data.look === 'pipes' ? { ...s, kind: String(i.data.look) } : s); }
  const flooded = FLOODED.has(m.regionId), deep = new Set<number>(); for (let i = w; i < pool.length - w; i++) if (pool[i]) for (const d of sides) if (m.solid[i + d] && m.fill[i + d] === SOLID.water) deep.add(pool[i]!);
  const dry = new Set<number>(), whole = new Set<number>();
  /** Weite Becken im Heiligtum gehören zum Raum: Dort bleibt das Wasser, wie es gemalt ist */ const kept = (s: Spot) => { if (!FLOODED.has(m.regionId) || FIRE.test(s.kind)) return false; const at = pool[Math.floor(s.z) * w + Math.floor(s.x)]!; return size[at]! > BROAD; };
  for (const s of spots) {
    if (kept(s) || (s.kind === 'pipes' && m.regionId === 'valtheris') /* Aus den Rohren der Stadt läuft Wasser: Sie stehen am Kanal, ohne ihn aufzureißen */) continue;
    const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape, hit = new Set<number>(); let stands = false, land = 0, feet = 0;
    for (let k = 0; k < S.bits.length; k++) { if (!(S.bits[k]! & 1)) continue; const x = s.x + S.xs[k]! * c + S.zs[k]! * n, z = s.z + S.zs[k]! * c - S.xs[k]! * n; feet++; if (pool[Math.floor(z) * w + Math.floor(x)]) stands = true; else land++; for (const dx of [-AIR, 0, AIR]) for (const dz of [-AIR, 0, AIR]) { const i = Math.floor(z + dz) * w + Math.floor(x + dx); if (pool[i]) hit.add(i); } }
    if (!stands || (!FIRE.test(s.kind) && land < feet * 0.12 && (EITHER.test(s.kind) || GOODS.test(s.kind) || s.kind === 'breakable' || s.kind === 'chest' || s.kind === 'quest' || s.kind === 'beat' || flooded))) continue; if ((s.kind === 'boat' || s.kind === 'lore') && [...hit].some((i) => deep.has(pool[i]!))) continue; /* Um tiefe Becken bliebe sonst nur der dunkle Kern ohne Ufer: Dort steht die Tafel eben im Wasser. */ /* Boote liegen halb am Ufer, nur nicht in einer Pfütze */ const share = new Map<number, number>(); for (const i of hit) { dry.add(i); share.set(pool[i]!, (share.get(pool[i]!) ?? 0) + 1); }
    for (const [id, k] of share) if (k > size[id]! * MOST && !deep.has(id)) whole.add(id);
  }
  // Fällt im Heiligtum ein Stück eines schmalen Ringbeckens trocken, folgen seine übrigen Stücke im selben Raum: Ein einzelner Bogen sähe abgerissen aus
  if (flooded && dry.size) {
    const room = (i: number) => { const x = (i % w) + 0.5, z = Math.floor(i / w) + 0.5; let id = -1, best = 3; for (const r of m.rooms) { const d = Math.sqrt((r.x - x) ** 2 + (r.z - z) ** 2) - r.r; if (d < best) { best = d; id = r.id; } } return id; }, slim = size.map(() => true), at = size.map(() => -1);
    for (let i = 0; i < pool.length; i++) { const id = pool[i]!; if (!id) continue; if (at[id] === -1) at[id] = room(i); if (slim[id] && [0, 1, 2].every((b) => [0, 1, 2].every((a) => pool[i + a + b * w] === id))) slim[id] = false; }
    const torn = new Set([...dry].map((i) => pool[i]!).filter((id) => slim[id]).map((id) => at[id]!)); slim.forEach((v, id) => { if (id && v && at[id]! >= 0 && torn.has(at[id]!)) whole.add(id); });
  }
  crumb.forEach((v, id) => { if (v) whole.add(id); }); if (!dry.size && !whole.size) return m;
  // Was danach übrig bleibt: keine Streifen unter drei Feldern Breite und keine Pfützen
  const touched = new Set([...[...dry].map((i) => pool[i]!), ...whole]), left = (i: number) => touched.has(pool[i]!) && !dry.has(i) && !whole.has(pool[i]!), keep = new Uint8Array(pool.length);
  for (let i = 0; i < pool.length; i++) { if (!left(i)) continue; const sq = [0, 1, 2].flatMap((b) => [0, 1, 2].map((a) => i + a + b * w)); if (sq.every((j) => left(j))) for (const j of sq) keep[j] = 1; }
  const seen = new Uint8Array(pool.length); for (let s = 0; s < pool.length; s++) { if (!keep[s] || seen[s]) continue; const part = [s]; seen[s] = 1; for (let k = 0; k < part.length; k++) for (const d of [1, -1, w, -w]) { const j = part[k]! + d; if (keep[j] && !seen[j]) { seen[j] = 1; part.push(j); } } if (part.length < SMALL) for (const j of part) keep[j] = 0; }
  // Der Belag daneben wächst über das Trockengelegte
  const ground = m.ground.slice(); let open: number[] = []; for (let i = 0; i < pool.length; i++) if (touched.has(pool[i]!) && pool[i] && !keep[i]) open.push(i);
  const todo = new Set(open); while (open.length) { const next: number[] = [], put: [number, number][] = []; for (const i of open) { const n = [1, -1, w, -w].map((d) => i + d).filter((j) => !todo.has(j) && !m.solid[j] && ground[j] !== GROUND.shallow); if (n.length) put.push([i, ground[n[0]!]!]); else next.push(i); } if (!put.length) { /* Insel mitten im Wasser: Belag der nächsten trockenen Stelle */ const i = next[0]!; let g: number = GROUND.stone, far = 1e9; for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) { const j = i + dx + dz * w, d = dx * dx + dz * dz; if (d < far && j >= 0 && j < ground.length && !m.solid[j] && ground[j] !== GROUND.shallow) { far = d; g = ground[j]!; } } put.push([next.shift()!, g]); } for (const [i, g] of put) { ground[i] = g; todo.delete(i); } open = next; }
  return { ...m, ground };
}
