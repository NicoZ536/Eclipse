/**
 * An Land: Zäune, Kisten, Fässer, Tafeln, Krüge, Truhen, Beete und Leuchtpilze, die beim Verstreuen im Flachwasser oder auf der Uferkante gelandet sind, rücken auf die nächste trockene Stelle.
 * Läuft vor der Uferregel (shore.ts): Was hier Platz findet, braucht dort kein Wasser zu verdrängen, und Tümpel behalten ihren Rand. Kein Würfeln.
 */
import { exact } from '../../../core/exact';
import { GROUND, SOLID, type RegionId } from '../../../contracts/ids';
import type { LevelMap, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { bodiesOf, bodyDist } from '../../colliders';
import { offRoad, WORK } from './firm';
import { propSpot, SIZE, slab, thingSpot, type Spot } from './outline';
import { gateSpot } from './room';
import { Around } from './trim';
import { flood, reached, walkMask } from './walk';

/** Im Heiligtum steht alles im Wasser; im Watt des Nebelmeers gehört Treibgut dorthin, nur Aufzeichnungen nicht */ const WET: ReadonlySet<RegionId> = new Set(['sanctum', 'hub']);
const STRAY = /^(fence|crate|barrel|urn|table|sacks|skull_pile|garden_bench|weapon_rack|firewood|book_pile|mushroom_glow|flower_bed|wheat|haystack)$/, FOUND = /^(lore|breakable|resource|chest)$/;
/** Luft bis zum Ufer, Suchweite in Metern, Richtungen */
const SHORE = 0.35, /** und bis zum Hang */ BANK = 0.6, FAR = 5, /** Truhen und Fundstücke dürfen weiter: Sie entfallen nie */ WIDE = 9, TURNS = 16;

/** `only`: nur diese dürfen rücken (zweiter Gang am frühen Morgen, sonst sähe die Karte fern der Tücher anders aus als am Tag) */
export function ashore(m: LevelMap, only: (q: { x: number; z: number }) => boolean = () => true): LevelMap {
  if (WET.has(m.regionId) || m.scene) return m;
  const { w } = m, sea = m.regionId === 'mistsea', wet = (x: number, z: number) => { const i = Math.floor(z) * w + Math.floor(x); return m.solid[i] ? m.fill[i] === SOLID.water : m.ground[i] === GROUND.shallow; }, open = (x: number, z: number) => !m.solid[Math.floor(z) * w + Math.floor(x)];
  /** Steht ein Fuß im Wasser oder auf der Kante? */
  const damp = (s: Spot, air: number) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; for (let i = 0; i < S.bits.length; i++) { if (!(S.bits[i]! & 3)) continue; const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; if (wet(x, z) || (air > 0 && (wet(x + air, z) || wet(x - air, z) || wet(x, z + air) || wet(x, z - air)))) return true; } return false; };
  /** Ganz auf offenem Grund, nicht an Hang oder Mauer */ const level = (s: Spot) => { const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, S = s.shape; for (let i = 0; i < S.bits.length; i++) { if (!(S.bits[i]! & 3)) continue; const x = s.x + S.xs[i]! * c + S.zs[i]! * n, z = s.z + S.zs[i]! * c - S.xs[i]! * n; for (const d of [-BANK, BANK]) if (!open(x + d, z) || !open(x, z + d)) return false; } return true; };
  const all = new Around(), late: { s: Spot; n: number; thing: boolean }[] = [], used = m.interactables.filter((i) => i.kind !== 'breakable');
  m.props.forEach((p, n) => { const s = p.hidden ? null : propSpot(p, true); if (!s) return; if (!sea && STRAY.test(p.kind) && only(p) && open(p.x, p.z) && !used.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3) && damp(s, 0)) late.push({ s, n, thing: false }); else all.add(s); });
  m.interactables.forEach((i, n) => { const s = thingSpot(i); if (!s) return; if ((sea ? i.kind === 'lore' : FOUND.test(i.kind)) && only(i) && !i.data.event && i.data.stack === undefined && open(i.x, i.z) && damp(s, 0)) late.push({ s, n, thing: true }); else all.add(s); });
  if (!late.length) return m;
  for (const g of m.gates) { const s = gateSpot(g); all.add({ ...s, shape: slab(s.shape.w * SIZE + 0.6, s.shape.h * SIZE + 0.6) }); }
  const props = new Map<number, PropPlacement | null>(), things = new Map<number, { x: number; z: number }>(), clear = offRoad(m);
  /* Auf See wird jede Insel von ihrem Anleger aus betreten */ const walk = (o: LevelMap) => { const mask = walkMask(o, 0.55), f = flood(mask, w, m.spawn.x, m.spawn.z); for (const l of m.sea?.landings ?? []) flood(mask, w, l.x, l.z).forEach((v, i) => { if (v) f[i] = 1; }); return f; }, seen = walk(m);
  for (const { s, n, thing } of late) {
    const { x, z } = s, p = thing ? null : m.props[n]!, solid = !!p && p.collide > 0; let ok = false;
    for (let r = 0.4; r <= (thing ? WIDE : FAR) && !ok; r += 0.4) for (let k = 0; k < TURNS && !ok; k++) {
      const a = (k / TURNS) * Math.PI * 2; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; if (!open(s.x, s.z) || damp(s, SHORE) || !level(s) || !all.free(s, 0.004)) continue;
      if (thing) { ok = reached(seen, w, s.x, s.z, 0.6) && used.every((i) => i === m.interactables[n] || hypot(i.x - s.x, i.z - s.z) > 1.7); continue; }
      const q = { ...p!, x: s.x, z: s.z }; ok = !solid || (clear(q) && bodiesOf(q).every((b) => used.every((i) => bodyDist(b, i.x, i.z) > (WORK.test(i.kind) ? 2.6 : 1.3)) && bodyDist(b, m.spawn.x, m.spawn.z) > 3));
    }
    if (ok) { if (thing) things.set(n, { x: s.x, z: s.z }); else props.set(n, { ...p!, x: s.x, z: s.z }); all.add(s); }
    else if (p) props.set(n, null); /* Ohne trockene Stelle in der Nähe entfällt der Hausrat */ else { s.x = x; s.z = z; all.add(s); }
  }
  const build = (list: ReadonlyMap<number, PropPlacement | null>): LevelMap => {
    const at = new Map([...list].map(([n, p]) => [`${m.props[n]!.x},${m.props[n]!.z}`, p] as const));
    return { ...m, props: m.props.flatMap((p, n) => { const q = list.get(n); return q === undefined ? [p] : q ? [q] : []; }), lights: m.lights.flatMap((l) => { const q = at.get(`${l.x},${l.z}`); return q === undefined ? [l] : q ? [{ ...l, x: q.x, z: q.z }] : []; }), interactables: m.interactables.map((i, n) => (things.has(n) ? { ...i, ...things.get(n) } : i)) };
  };
  // Kein Schritt darf jemandem den Weg nehmen: Im Zweifel entfällt das Feste, das gerückt wäre
  const next = build(props), after = walk(next), near = (f: Uint8Array, g: { x: number; z: number }) => reached(f, w, g.x, g.z, 1.6); let cut = 0; for (let i = 0; i < seen.length; i++) if (seen[i] && !after[i]) cut++;
  const shut = [...m.rooms, ...next.interactables].some((g) => near(seen, g) && !near(after, g));
  return cut > 120 || shut ? build(new Map([...props].map(([n, p]) => [n, p && p.collide > 0 ? null : p] as const))) : next;
}
