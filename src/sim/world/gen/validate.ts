/** Nachweis der Begehbarkeit und Tore, die Räume wirklich abschließen. */
import { exact } from '../../../core/exact';
import type { Gate, PropPlacement } from '../../../contracts/sim';
import { COLLIDE, GROUND, LATE_BODY, OPENWORK, SOLID, type MapCanvas } from './canvas';
import { COLLIDERS } from '../../../data/colliders';
import { bodiesOf, bodyDist } from '../../colliders';
import { rooted } from './mingle';
import { propSpot, thingSpot, type Spot } from './outline';
import { makeRoom } from './room';
import { RES, flood, gateOn, gatesOn, reached, stampGates, walkMask } from './walk';
import type { GenLink, GenRoom, Plan } from './plan';
import { hypot } from '../../../core/math';

export { flood, gateOn, reached, stampGates, walkMask };

/**
 * Bringt das Gelände auf Formen, die man auch sieht: Zacken von einer Zelle und winzige Inseln werden begehbar, statt als unsichtbare Klötze im Weg zu stehen.
 * Geöffnet wird nur, wo dadurch keine zwei Flächen zusammenwachsen (Trennwände bleiben dicht).
 */
export function settle(c: MapCanvas) {
  const { w, h, solid } = c, ring = [-w, 1 - w, 1, w + 1, w, w - 1, -1, -w - 1];
  const open = (i: number) => { const from = ring.map((d) => i + d).find((j) => !solid[j]); solid[i] = 0; c.fill[i] = SOLID.none; if (from !== undefined) c.ground[i] = c.ground[from]!; };
  // Nur die Spitze selbst, sonst fräße sich das durch jede schmale Hecke
  const tips: number[] = [], done = new Set<number>(); for (let z = 3; z < h - 3; z++) for (let x = 3; x < w - 3; x++) { const i = z * w + x; if (solid[i] && ring.filter((d, k) => !(k % 2) && !solid[i + d]).length > 2) tips.push(i); }
  for (const i of tips) if (!ring.some((d) => done.has(i + d)) && ring.filter((d, k) => solid[i + d] && !solid[i + ring[(k + 1) % 8]!]).length < 2) { done.add(i); open(i); }
  const seen = new Uint8Array(solid.length);
  for (let z = 3; z < h - 3; z++) for (let x = 3; x < w - 3; x++) {
    const s = z * w + x; if (!solid[s] || seen[s]) continue; const part = [s]; seen[s] = 1;
    for (let k = 0; k < part.length; k++) { const i = part[k]!, X = i % w, Z = (i / w) | 0; if (X < 1 || Z < 1 || X >= w - 1 || Z >= h - 1) continue; for (const d of ring) if (solid[i + d] && !seen[i + d]) { seen[i + d] = 1; part.push(i + d); } }
    if (part.length < 5) part.forEach(open);
  }
  // Zwischen Raumrand und Weg bleibt manchmal eine Kerbe Wasser stehen, zwei Felder breit und ein paar lang: Im Boden sähe sie wie ein Riss aus. Längere Kanäle sind gezeichnet und bleiben
  const water = (i: number) => solid[i] === 1 && c.fill[i] === SOLID.water, slim = new Uint8Array(solid.length); for (let i = w; i < solid.length - w; i++) slim[i] = water(i) ? 1 : 0;
  for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; if (water(i) && ring.every((d) => water(i + d))) { slim[i] = 0; for (const d of ring) slim[i + d] = 0; } }
  for (let z = 3; z < h - 3; z++) for (let x = 3; x < w - 3; x++) {
    const s = z * w + x; if (!slim[s]) continue; const part = [s]; slim[s] = 0; for (let k = 0; k < part.length; k++) for (const d of ring) if (slim[part[k]! + d]) { slim[part[k]! + d] = 0; part.push(part[k]! + d); }
    if (part.length > 4 && part.length < 12) part.forEach(open);
  }
}
/** Niedriges, das im seichten Wasser schon untergeht */
const LOW = new Set<string>(['rock', 'rubble', 'log', 'crate', 'barrel', 'coffin', 'gravestone', 'stump', 'lava_vent', 'obsidian', 'fence', 'table', 'campfire', 'urn', 'pillar_broken', 'coral']);
/** Was in Abgrund oder Wasser versinkt, hält niemanden auf: Dort sperrt schon das Gelände, der Körper ragte nur unsichtbar über die Kante. Hohes bleibt Deckung. */
export function sink(c: MapCanvas): Map<PropPlacement, number> {
  const was = new Map(c.props.filter((p) => p.collide > 0).map((p) => [p, p.collide]));
  // Bögen mitten im Wasser erreicht niemand: Sie behalten ihren Stand auf dem Grund
  const landed = (p: PropPlacement) => bodiesOf(p).some((b) => { const d = b.r + 1; for (let z = Math.floor(b.z - d); z <= b.z + d; z++) for (let x = Math.floor(b.x - d); x <= b.x + d; x++) if (c.open(x, z)) return true; return false; });
  for (const p of c.props) { const i = c.idx(p.x, p.z), f = c.fill[i], wet = f === SOLID.water || f === SOLID.lava; if (p.collide > 0 && c.solid[i] && (f === SOLID.void || (wet && (LOW.has(p.kind) || (p.kind in OPENWORK && !landed(p)))))) p.collide = 0;
    // Fels und Wald fallen neben einem Abgrund mit ihm ab: Ein Stein rutscht mit, sein Körper bliebe unsichtbar an der Kante
    else if (p.collide > 0 && p.collide < 1 && c.solid[i] && f !== SOLID.wall && !wet && slips(c, i)) p.collide = 0; }
  return new Map([...was].filter(([p]) => p.collide <= 0));
}
/** Was zum Gelände oder über die Kante gehört: Gemäuer, Fels, Bewuchs, Geländer, Stege, Ketten */
const OVERHANG = (k: string) => rooted(k) || CRAGGY.has(k), CRAGGY = new Set<string>(['bridge_rail', 'chain_link', /* hält seine Last über die Luke */ 'crane', 'jetty', 'boat', 'rail_track', 'eclipse_shard', 'rift', 'great_nail', 'plinth', 'cargo_basket', 'lighthouse', 'tower_door']);
/** Lichter, Fahnen und Hausrat, die ganz im Leeren stünden: Ohne Platz an der Kante entfallen sie samt ihrem Licht */
const HOME = new Set<string>(['torch', 'lantern', 'brazier', 'candles', 'campfire', 'brass_lamp', 'banner', 'banner_torn', 'urn', 'crate', 'barrel', 'table', 'weapon_rack', 'frozen_traveler', 'sacks', 'book_pile', 'lectern', 'flower_bed', 'garden_bench', 'child_bed', 'bunk', 'firewood', 'cage', 'easel']);
type Rock = Pick<MapCanvas, 'w' | 'h' | 'solid' | 'fill'>;
/** Fels und Wald fallen neben einem Abgrund mit ihm ab */
const slips = (c: Rock, i: number) => { for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const j = i + x! + z! * c.w; if (c.solid[j] && c.fill[j] === SOLID.void) return true; } return false; };
const chasm = (c: Rock, x: number, z: number) => { if (x < 0 || z < 0 || x >= c.w || z >= c.h) return true; const i = Math.floor(z) * c.w + Math.floor(x), f = c.fill[i]; return !!c.solid[i] && (f === SOLID.void || (f !== SOLID.water && f !== SOLID.lava && f !== SOLID.wall && slips(c, i))); };
/** Anteil des Fußes über der Tiefe. Der gezeichnete Rand fällt schon eine Handbreit vor der Zellkante ab. */
export function overhang(c: Rock, o: Spot): number {
  const cs = exact.cos(o.rot) * o.scale, sn = exact.sin(o.rot) * o.scale, { xs, zs, bits } = o.shape; let n = 0, over = 0;
  for (let i = 0; i < xs.length; i++) { if (!(bits[i]! & 3)) continue; n++; const x = o.x + xs[i]! * cs + zs[i]! * sn, z = o.z + zs[i]! * cs - xs[i]! * sn; if (chasm(c, x + 0.3, z) || chasm(c, x - 0.3, z) || chasm(c, x, z + 0.3) || chasm(c, x, z - 0.3)) over++; }
  return n ? over / n : 0;
}
/** Was im Wasser nichts verloren hat: Mehl, Kohle, Heu, Brennholz, Bienenkörbe, Glut */
const DRY = new Set<string>(['flour_sacks', 'beehive', 'coal_heap', 'haystack', 'firewood', 'brazier']);
/** Am Abgrund: Was mit dem Fuß weit über die Kante ragt, schwebte dort oder versänke. Es tritt auf den nächsten freien Grund; Großes ohne Platz bleibt, wo seine Szene es hinstellt. */
export function ashore(c: MapCanvas, /** nur Kleines samt Krügen und Kisten: zweiter Gang, nachdem alles seinen Platz gesucht hat */ small = false) {
  const lost = new Set<PropPlacement>(), deep = (x: number, z: number) => chasm(c, x, z);
  const edge = (x: number, z: number, r: number) => [[r, 0], [-r, 0], [0, r], [0, -r], [0, 0]].map(([a, b]) => deep(x + a!, z + b!));
  const pots = small ? c.interactables.filter((i) => i.kind === 'breakable' && !i.data.stack).map((i) => ({ at: i, kind: 'crate', rot: i.rot, scale: 1, s: thingSpot(i) })) : [];
  for (const { at: p, kind, rot, scale, s } of [...c.props.filter((p) => !p.hidden && !OVERHANG(p.kind) && (!small || HOME.has(p.kind))).map((p) => ({ at: p, kind: p.kind as string, rot: p.rot, scale: p.scale, s: propSpot(p) })), ...pots]) {
    if (!s) continue; const far = s.shape.reach * scale + 0.3, ring = edge(p.x, p.z, far), wet = DRY.has(kind) && c.ground[c.idx(p.x, p.z)] === GROUND.shallow; if (!wet && (!ring.includes(true) || ring.every(Boolean) && !HOME.has(kind))) continue;
    if (c.interactables.some((i) => i !== p && Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3)) continue;
    const hang = (x: number, z: number) => overhang(c, { ...s, x, z });
    if (!wet && hang(p.x, p.z) <= 0.28) continue; const r = Math.max(0.25, ((COLLIDE as Record<string, number>)[kind] ?? 0.3) * scale * 0.85), lamps = c.lights.filter((l) => l.x === p.x && l.z === p.z); let at: { x: number; z: number } | null = null;
    const free = (x: number, z: number, way = false) => { if (!c.open(x, z) || hang(x, z) > 0.1 || DRY.has(kind) && c.ground[c.idx(x, z)] === GROUND.shallow) return false; for (let k = 0; k < 8 && !way; k++) if (c.lane[c.idx(x + exact.sin((k * Math.PI) / 4) * r, z + exact.cos((k * Math.PI) / 4) * r)]) return false; return c.props.every((o) => o === p || o.hidden || o.collide <= 0 || Math.abs(o.x - x) > 5 || Math.abs(o.z - z) > 5 || hypot(o.x - x, o.z - z) > o.collide + r) && c.interactables.every((i) => i === p || hypot(i.x - x, i.z - z) > r + (i.kind === 'breakable' ? 0.5 : 1.2)); };
    for (let d = 0.4; d <= (wet ? 8 : 5.2) && !at; d += 0.4) for (let k = 0; k < 16 && !at; k++) { const a = (k / 16) * Math.PI * 2, x = p.x + exact.sin(a) * d, z = p.z + exact.cos(a) * d; if (free(x, z)) at = { x, z }; }
    /* Kleines darf notfalls am Rand des Laufwegs stehen */ if (r < 0.45) for (let d = 0.2; d <= 1.2 && !at; d += 0.2) for (let k = 0; k < 16 && !at; k++) { const a = (k / 16) * Math.PI * 2, x = p.x + exact.sin(a) * d, z = p.z + exact.cos(a) * d; if (free(x, z, true)) at = { x, z }; }
    if (at) { p.x = at.x; p.z = at.z; for (const l of lamps) Object.assign(l, at); } else if ('scale' in p && HOME.has(kind) && deep(p.x, p.z)) { lost.add(p); for (const l of lamps) l.range = 0; }
  }
  c.lights = c.lights.filter((l) => l.range > 0); if (c.props.length) c.removeProps((p) => lost.has(p));
}
/** Säcke, Holzstapel, Treppen: Was ohne Platzbedarf aufgestellt wurde, aber fest aussieht, hält jetzt auch auf. Was dabei einen Weg versperrt, nimmt `finalize` wieder weg. */
export function firm(c: Pick<MapCanvas, 'props' | 'open'>) { for (const p of c.props) { const r = LATE_BODY[p.kind]; if (r && p.collide <= 0 && !p.soft && !p.hidden && c.open(p.x, p.z)) p.collide = r * p.scale; } }

/** Halbmesser der gezeichneten Truhe und der zerschlagbaren Dinge */ const BULK: Partial<Record<string, number>> = { chest: 0.62, breakable: 0.42 };
/** Flache Ränder, über die man hinwegläuft, die aber in einer Kiste zu sehen wären */ const WIDE: Partial<Record<string, number>> = { rubble: 0.45, rune_stone: 0.35, crystal_violet: 0.3, crystal_blue: 0.3, pillar: 0.15, statue: 0.2, brazier: 0.1 };
/**
 * Truhen und Zerbrechliches rücken beiseite, wenn eine Mauer, ein Baum oder Fels in ihnen steckt. Beim Aufstellen zählt nur der runde Platzbedarf einer Requisite,
 * lange und breite Modelle ragen darüber hinaus; hier gilt ihre wirkliche Form. Reihenfolge und Kennung bleiben, gewürfelt wird nicht.
 */
export function unstick(c: MapCanvas, start: { x: number; z: number }): MapCanvas['interactables'] {
  const moved: MapCanvas['interactables'] = [];
  const things = c.interactables.filter((i) => BULK[i.kind]), bodies = c.props.flatMap((p) => bodiesOf(p.kind in COLLIDERS ? { ...p, collide: 1 } /* auch Durchlässiges sieht man */ : p).map((b) => ({ ...b, r: b.r + (WIDE[p.kind] ?? 0) * p.scale }))); let seen: Uint8Array | null = null;
  const wall = (x: number, z: number, r: number) => { for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) if (!c.open(cx + 0.5, cz + 0.5) && hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1)) < r) return true; return false; };
  for (const i of things) {
    const r = BULK[i.kind]!, near = bodies.filter((b) => bodyDist(b, i.x, i.z) < 5); if (!wall(i.x, i.z, r - 0.1) && near.every((b) => bodyDist(b, i.x, i.z) >= r - 0.1)) continue;
    const free = (x: number, z: number, air: number) => !wall(x, z, r + air + 0.1) && near.every((b) => bodyDist(b, x, z) >= r + air) && c.gates.every((g) => hypot(g.x - x, g.z - z) > g.len / 2 + 1)
      && c.interactables.every((o) => o === i || hypot(o.x - x, o.z - z) >= Math.min(hypot(o.x - i.x, o.z - i.z), o.kind === 'breakable' ? r + 0.55 : o.radius + r + 0.4)) && reached((seen ??= flood(walkMask(c, 0.6), c.w, start.x, start.z)), c.w, x, z, 0.6);
    // Die nächste freie Stelle; bei gleichem Abstand die, vor der nichts Hohes steht
    let best: { x: number; z: number } | null = null; for (const air of [0.2, 0.05]) for (let d = 0.25; d <= 3 && !best; d += 0.25) for (let k = 0; k < 24; k++) { const a = Math.PI / 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), x = i.x + exact.sin(a) * d, z = i.z + exact.cos(a) * d; if (!free(x, z, air)) continue; if (!c.hidden(x, z)) { best = { x, z }; break; } best ??= { x, z }; }
    if (best) { i.x = best.x; i.z = best.z; moved.push(i); }
  }
  return moved;
}
/** Nachträglich Hinzugekommenes braucht Platz: Was dort steht, weicht. */
export function makeWay(c: Parameters<typeof makeRoom>[0] & Parameters<typeof makeRoom>[1], list: readonly { x: number; z: number }[]) { if (list.length) makeRoom(c, c, { around: list }); }

/** Die Requisite IST das Ziel oder Ereignis, und ein Laden braucht sein Haus: Beides bleibt stehen */
const shownOn = (c: MapCanvas) => (q: { x: number; z: number; kind?: string }) => c.interactables.some((i) => (i.kind === 'event' || i.kind === 'quest' || i.kind === 'beat') && hypot(i.x - q.x, i.z - q.z) < 0.3) || (q.kind === 'farmhouse' && c.interactables.some((i) => i.kind === 'sun_shutter' && hypot(i.x - q.x, i.z - q.z) < 4));

/** Füllt abgeschnittene Taschen, setzt Raumtore und entfernt Hindernisse, die etwas Wichtiges versperren. */
/** Näher beieinander sehen zwei Tore wie ein doppeltes aus (Meter) */
const PAIR = 5;
/** Kurzer Weg zwischen zwei Kampfräumen: Statt zweier Tore dicht hintereinander steht nur das, das beide Räume dicht hält. Wie es sich verhält, regelt world/shared.ts. */
function join(c: MapCanvas, p: Plan, first: number, sealed: (r: GenRoom, l: Omit<Gate, 'id'>[]) => boolean) {
  for (const l of p.links) {
    if (l.kind === 'secret') continue; const own = c.gates.slice(first), pair = own.filter((g) => g.roomId === l.a.id && g.also === undefined).flatMap((g) => own.filter((o) => o.roomId === l.b.id && o.also === undefined && hypot(o.x - g.x, o.z - g.z) < PAIR && Math.abs(exact.sin(o.rot - g.rot)) < 0.35).map((o) => [g, o] as const))[0]; if (!pair) continue;
    const others = (r: GenRoom) => c.gates.filter((g) => !pair.includes(g) && (g.closed || g.roomId === r.id || g.also === r.id)), [near, far] = pair[0].len <= pair[1].len ? pair : [pair[1], pair[0]];
    const one = [near, far].find((g) => [l.a, l.b].every((r) => sealed(r, [...others(r), g]))); if (!one) continue; const other = one === pair[0] ? pair[1] : pair[0], boss = pair.find((g) => g.closed);
    Object.assign(one, { also: other.roomId, look: (boss ?? one).look, closed: !!boss }); c.gates.splice(c.gates.indexOf(other), 1);
  }
}

export function finalize(c: MapCanvas, p: Plan, look: Gate['look'], base: number) {
  settle(c); ashore(c); const sunk = sink(c); firm(c);
  // Schnürt das Gelände selbst einen Weg ein, wird er auf Laufbreite geöffnet (vor den Toren, die sich an der Öffnung ausrichten)
  const wide = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.8), c.w, p.start.x, p.start.z);
  for (const r of p.rooms) if (!reached(wide, c.w, r.x, r.z, r.core + 3)) for (const l of p.links) if (l.a === r || l.b === r) c.carvePath(l.pts, 1.6, c.ground[c.idx(r.x, r.z)]!);
  // Wurde der Grund unter etwas Versunkenem dabei geöffnet, steht es wieder und hält auf
  for (const [p, r] of sunk) if (c.open(p.x, p.z)) p.collide = r;
  // Unerreichbare Taschen schließen
  const cells = new Uint8Array(c.solid.length), stack = [c.idx(p.start.x, p.start.z)]; cells[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (!c.solid[n] && !cells[n]) { cells[n] = 1; stack.push(n); } }
  for (let i = 0; i < c.solid.length; i++) if (!c.solid[i] && !cells[i]) { c.solid[i] = 1; c.fill[i] = base === SOLID.none ? SOLID.cliff : base; }
  c.removeProps((q) => !cells[c.idx(q.x, q.z)] && q.collide > 0 && !c.solid[c.idx(q.x, q.z)]);

  for (const l of p.links) if (l.kind === 'secret') { // Geheimwand auf der Seite des bekannten Raums
    const from = l.a.slot === 'secret' ? l.b : l.a, g = gateOn(c, l, from, 'hidden', true); if (!g) continue;
    c.gates.push({ ...g, roomId: undefined }); c.interactables.push({ kind: 'secret_wall', x: g.x, z: g.z, rot: g.rot, radius: 1.3, state: 0, prompt: 'Brüchige Stelle untersuchen', hold: 0.8, roomId: from.id, data: { gate: c.gates.length - 1, len: g.len } });
  }
  const ground = walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.3); // Ab hier ändert sich das Gelände nicht mehr, je Raum kommen nur die Tore dazu
  const first = c.gates.length, sealed = (r: GenRoom, l: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[]) => { const seen = flood(stampGates(ground.slice(), c, 0.3, l), c.w, r.x, r.z); return !p.rooms.some((o) => o !== r && o.slot !== 'secret' && reached(seen, c.w, o.x, o.z, 1)); };
  for (const r of p.rooms) {
    if (!r.lock) continue;
    const links = p.links.filter((l) => (l.a === r || l.b === r) && l.kind !== 'secret'), style = r.slot === 'boss' ? 'veil' : look, gates = links.map((l) => gateOn(c, l, r, style, r.slot === 'boss')), fixed = c.gates.filter((g) => g.closed && g.roomId !== r.id);
    // Teilen sich zwei Wege eine Öffnung, genügt ein Tor.
    const once = (l: Omit<Gate, 'id'>[]) => [...l].sort((a, b) => b.len - a.len).filter((g, i, l) => !l.slice(0, i).some((o) => hypot(o.x - g.x, o.z - g.z) < 1.6 && Math.abs(exact.sin(o.rot - g.rot)) < 0.35));
    const tight = (l: Omit<Gate, 'id'>[]) => sealed(r, [...fixed, ...l]);
    let all: Omit<Gate, 'id'>[] | null = gates.every((g) => g) ? once(gates as Omit<Gate, 'id'>[]) : null; if (all && !tight(all)) all = null;
    // Gabelt sich ein Weg gleich vor dem Raum um ein Mauerstück, steht sein Tor erst hinter der Gabel. Wo der Entwurf neu gezogen wird (Boss, Siegel), lohnt die Suche nicht
    if (!all && r.type !== 'boss' && r.type !== 'elite' && r.slot !== 'key') search: for (const [n, l] of links.entries()) for (const g of gatesOn(c, l, r, style, false, 9, [0, 0.25, -0.25, 0.5, -0.5])) { const next = gates.map((o, k) => (k === n ? g : o)); if (next.some((o) => !o)) continue; const set = once(next as Omit<Gate, 'id'>[]); if (tight(set)) { all = set; break search; } }
    // Zwei Wege desselben Raums, die fast an einer Stelle hinausführen: Hält eines der Tore allein dicht, reicht es
    if (all) for (const g of [...all].sort((a, b) => a.len - b.len)) { const rest: Omit<Gate, 'id'>[] = all.filter((o) => o !== g); if (rest.some((o) => hypot(o.x - g.x, o.z - g.z) < PAIR && Math.abs(exact.sin(o.rot - g.rot)) < 0.5) && tight(rest)) all = rest; }
    if (all) c.gates.push(...all); else { r.lock = false; r.tags.push('leaky'); }
  }
  join(c, p, first, sealed);
  const posts = c.interactables.flatMap((i) => { const s = i.data.role === 'hoist' ? thingSpot(i) : null; return s ? [s] : []; });
  const shown = shownOn(c), { moved } = makeRoom(c, c, c.held ? { keep: (q) => c.held!.has(q) } : {}); // Jetzt stehen auch die Tore, und die Region hat letzte Hand angelegt: Was ineinandersteckt, rückt auseinander
  // Alle Räume und Objekte müssen erreichbar sein: einmal mit offenen Toren, einmal ohne den Umweg durch Boss- und Geheimtore; notfalls weichen Hindernisse.
  const goal = (i: { x: number; z: number; radius: number }) => ({ x: i.x, z: i.z, d: i.radius + 0.9 }), room = (r: GenRoom) => ({ x: r.x, z: r.z, d: r.core + 3 }), early = new Set(['rune_plate', 'secret_wall', 'sealed_gate']);
  const passes = [{ gates: [] as MapCanvas['gates'], goals: [...p.rooms.map(room), ...c.interactables.map(goal)] }, { gates: c.gates.filter((g) => g.closed), goals: [...p.rooms.filter((r) => r.slot !== 'boss' && r.slot !== 'secret').map(room), ...c.interactables.filter((i) => early.has(i.kind)).map(goal)] }];
  // Lange Modelle ragen über ihren Platzbedarf hinaus: nie in den Startplatz
  c.removeProps((q) => !shown(q) && bodiesOf(q).some((b) => bodyDist(b, p.start.x, p.start.z) < (p.free ? 5.6 : 4.4)));
  for (const { gates, goals } of passes) for (let t = 0; t < 8; t++) {
    const mask = walkMask(c, 0.6, gates), seen = flood(mask, c.w, p.start.x, p.start.z), bad = goals.filter((g) => !reached(seen, c.w, g.x, g.z, g.d)); if (!bad.length) break;
    // Ein Kranpfosten hält niemanden auf, bevor anderes weichen muss: Dann geht man durch ihn hindurch
    if (posts.length) { const foot = (q: PropPlacement) => !!q.hidden && q.collide > 0 && posts.some((h) => hypot(h.x - q.x, h.z - q.z) < 0.05), free = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props: c.props.filter((q) => !foot(q)) }, 0.6, gates), c.w, p.start.x, p.start.z); if (c.props.some(foot) && bad.some((g) => reached(free, c.w, g.x, g.z, g.d))) { c.removeProps(foot); t--; continue; } }
    // Versperrt etwas den Weg, das gerade erst gerückt ist, entfällt es vor allem anderen
    if (moved.size) { const before = c.props.length; c.removeProps((q) => moved.has(q) && q.collide > 0 && bad.some((g) => hypot(q.x - g.x, q.z - g.z) < 9)); moved.clear(); if (c.props.length < before) { t--; continue; } }
    // Zuerst nur, was wirklich wie ein Riegel zwischen erreichtem und abgeschnittenem Gelände steht
    if (t < 4) { let cut = 0; const lost: Uint8Array[] = []; for (const g of bad) if (!lost.some((m) => reached(m, c.w, g.x, g.z, 1))) { const m = flood(mask, c.w, g.x, g.z); if (!m.some((v, i) => v && seen[i])) lost.push(m); }
      const side = (m: Uint8Array, q: PropPlacement) => bodiesOf(q).some((b) => [0, 0.5, 1].some((u) => reached(m, c.w, b.x + b.dx * u, b.z + b.dz * u, b.r + 1.4))); if (lost.length) c.removeProps((q) => { const hit = q.collide > 0 && !shown(q) && side(seen, q) && lost.some((m) => side(m, q)); if (hit) cut++; return hit; }); if (cut) continue; }
    c.removeProps((q) => q.collide > 0 && !shown(q) && bad.some((g) => hypot(q.x - g.x, q.z - g.z) < 4 + (t % 4) * 3));
  }
  clearRoads(c, p, shown); makeWay(c, unstick(c, p.start)); ashore(c, true);
}

/** So viel länger als die Straße darf der Fußweg zwischen zwei verbundenen Räumen sein */ const DETOUR = 1.5, SLACK = 12;
/**
 * Jede Verbindung muss auch selbst begehbar sein: Auf Rundkarten ist ein Raum über die andere Seite erreichbar, der Wegweiser zeigt aber die Straße entlang.
 * Führt nur ein großer Umweg zum Nachbarraum, weichen die wenigen Requisiten, die auf dem kürzesten Weg liegen.
 */
function clearRoads(c: MapCanvas, p: Plan, shown: (q: PropPlacement) => boolean) {
  const W = c.w * RES, dist = new Int32Array(W * c.h * RES); let mask = walkMask(c, 0.6);
  for (const l of p.links) {
    if (l.kind === 'secret') continue;
    const road = l.pts.reduce((n, q, i) => (i ? n + hypot(q.x - l.pts[i - 1]!.x, q.z - l.pts[i - 1]!.z) : 0), 0), far = Math.ceil((road * DETOUR + SLACK) * RES);
    // Felder unter Requisiten sind teuer, aber nicht verboten: So geht der Weg durch möglichst wenige hindurch. Bleibt der Umweg damit billiger, wird der Durchgang günstiger.
    for (const cost of [20, 6, 2]) {
      if (near(mask, W, dist, l, far)) break; const bare = walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.6), way = through(mask, bare, W, l, cost);
      c.removeProps((q) => q.collide > 0 && !shown(q) && bodiesOf(q).some((b) => way.some((i) => bodyDist(b, ((i % W) + 0.5) / RES, (Math.floor(i / W) + 0.5) / RES) < 0.6))); mask = walkMask(c, 0.6);
    }
  }
}
const cellOf = (W: number, q: { x: number; z: number }) => Math.floor(q.z * RES) * W + Math.floor(q.x * RES);
/** Kommt man vom einen Raum in höchstens `far` Schritten an den Kern des anderen? */
function near(mask: Uint8Array, W: number, dist: Int32Array, l: GenLink, far: number): boolean {
  const queue: number[] = [], R = (l.a.core + 3) * RES, D = ((l.b.core + 3) * RES) ** 2, ax = Math.floor(l.a.x * RES), az = Math.floor(l.a.z * RES), bx = l.b.x * RES, bz = l.b.z * RES;
  const put = (i: number, d: number) => { if (i >= 0 && i < mask.length && !mask[i] && !dist[i]) { dist[i] = d; queue.push(i); } }; let found = false;
  for (let z = -Math.floor(R); z <= R; z++) for (let x = -Math.floor(R); x <= R; x++) if (x * x + z * z <= R * R) put((az + z) * W + ax + x, 1);
  for (let k = 0; k < queue.length && !found; k++) { const i = queue[k]!, d = dist[i]!, x = (i % W) + 0.5 - bx, z = Math.floor(i / W) + 0.5 - bz; if (x * x + z * z <= D) found = true; else if (d < far) { put(i - 1, d + 1); put(i + 1, d + 1); put(i - W, d + 1); put(i + W, d + 1); } }
  for (const i of queue) dist[i] = 0; return found;
}
/** Günstigster Weg von Raummitte zu Raummitte über freies Gelände `bare`; ein Feld unter einer Requisite zählt `cost` Schritte. */
function through(mask: Uint8Array, bare: Uint8Array, W: number, l: GenLink, cost: number): number[] {
  const from = cellOf(W, l.a), to = cellOf(W, l.b), best = new Int32Array(mask.length).fill(-1), prev = new Int32Array(mask.length).fill(-1), steps: number[][] = [[from]]; best[from] = 0;
  for (let d = 0; d < steps.length; d++) for (const i of steps[d] ?? []) {
    if (best[i] !== d) continue; if (i === to) { const way = [to]; for (let k = to; prev[k]! >= 0; k = prev[k]!) way.push(prev[k]!); return way; }
    for (const n of [i - 1, i + 1, i - W, i + W]) { if (n < 0 || n >= mask.length || (bare[n] && n !== to)) continue; const v = d + (mask[n] ? cost : 1); if (best[n]! < 0 || v < best[n]!) { best[n] = v; prev[n] = i; (steps[v] ??= []).push(n); } }
  }
  return [];
}
