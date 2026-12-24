/** Nachweis der Begehbarkeit und Tore, die Räume wirklich abschließen. */
import { exact } from '../../../core/exact';
import type { Gate, PropPlacement } from '../../../contracts/sim';
import { OPENWORK, SOLID, type MapCanvas } from './canvas';
import { COLLIDERS } from '../../../data/colliders';
import { bodiesOf, bodyDist } from '../../colliders';
import { makeRoom } from './room';
import type { GenLink, GenRoom, Plan } from './plan';
import { hypot } from '../../../core/math';

const RES = 2; // Halbmeterraster
/** Begehbare Halbmeterzellen für einen Akteur mit Radius r, geschlossene `gates` blockieren. */
export function walkMask(m: Pick<MapCanvas, 'w' | 'h' | 'solid' | 'props'>, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[] = []): Uint8Array {
  const W = m.w * RES, H = m.h * RES, b = new Uint8Array(W * H), rim: { i: number; j: number }[] = [];
  // Welche Halbmeterzellen rund um eine blockierte Zelle liegen näher als r? Für jede Zelle gleich, also nur einmal rechnen.
  for (let j = -1; j <= RES; j++) for (let i = -1; i <= RES; i++) { const px = (i + 0.5) / RES, pz = (j + 0.5) / RES, dx = Math.max(-px, 0, px - 1), dz = Math.max(-pz, 0, pz - 1); if (dx * dx + dz * dz < r * r) rim.push({ i, j }); }
  for (let z = 0; z < m.h; z++) for (let x = 0; x < m.w; x++) if (m.solid[z * m.w + x]) { // Zelle plus Rand r
    const near = x && z && x < m.w - 1 && z < m.h - 1 && m.solid[z * m.w + x - 1] && m.solid[z * m.w + x + 1] && m.solid[(z - 1) * m.w + x] && m.solid[(z + 1) * m.w + x];
    if (near) { const at = z * RES * W + x * RES; for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) b[at + j * W + i] = 1; continue; }
    for (const o of rim) { const i = x * RES + o.i, j = z * RES + o.j; if (i >= 0 && j >= 0 && i < W && j < H) b[j * W + i] = 1; }
  }
  for (const p of m.props) for (const q of bodiesOf(p)) stamp(b, m, q.x + q.dx / 2, q.z + q.dz / 2, q.r + r + hypot(q.dx, q.dz) / 2, (x, z) => bodyDist(q, x, z) < r);
  return stampGates(b, m, r, gates);
}
function stamp(b: Uint8Array, m: { w: number; h: number }, cx: number, cz: number, reach: number, hit: (x: number, z: number) => boolean) {
  const W = m.w * RES, H = m.h * RES;
  for (let j = Math.max(0, Math.floor((cz - reach) * RES)); j <= Math.min(H - 1, Math.ceil((cz + reach) * RES)); j++) for (let i = Math.max(0, Math.floor((cx - reach) * RES)); i <= Math.min(W - 1, Math.ceil((cx + reach) * RES)); i++) if (hit((i + 0.5) / RES, (j + 0.5) / RES)) b[j * W + i] = 1;
}
/** Trägt geschlossene Tore in eine fertige Maske ein (verändert sie). So muss für ein Tor nicht die ganze Karte neu gerechnet werden. */
export function stampGates(b: Uint8Array, m: { w: number; h: number }, r: number, gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len'>[]): Uint8Array {
  for (const g of gates) { const ux = exact.cos(g.rot), uz = -exact.sin(g.rot); stamp(b, m, g.x, g.z, g.len / 2 + 1, (x, z) => { const dx = x - g.x, dz = z - g.z, a = dx * ux + dz * uz; return Math.abs(a) <= g.len / 2 + r && Math.abs(dx * uz - dz * ux) < 0.3 + r; }); }
  return b;
}
export function flood(mask: Uint8Array, W: number, x: number, z: number): Uint8Array {
  const seen = new Uint8Array(mask.length); let s = Math.floor(z * RES) * W * RES + Math.floor(x * RES); const row = W * RES;
  if (mask[s]) for (let r = 1; r < 6 && mask[s]; r++) for (const o of [r, -r, r * row, -r * row]) if (!mask[s + o]) { s += o; break; }
  if (mask[s]) return seen;
  const stack = [s]; seen[s] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - row, i + row]) if (n >= 0 && n < mask.length && !seen[n] && !mask[n]) { seen[n] = 1; stack.push(n); } }
  return seen;
}
/** Liegt im Umkreis d ein erreichter Punkt? */
export function reached(seen: Uint8Array, w: number, x: number, z: number, d: number): boolean {
  const W = w * RES; for (let j = Math.floor((z - d) * RES); j <= (z + d) * RES; j++) for (let i = Math.floor((x - d) * RES); i <= (x + d) * RES; i++) if (hypot((i + 0.5) / RES - x, (j + 0.5) / RES - z) <= d && seen[j * W + i]) return true;
  return false;
}

/** Tor quer über eine Verbindung, direkt außerhalb des Raums. */
export function gateOn(c: MapCanvas, l: GenLink, room: GenRoom, look: Gate['look'], closed: boolean): Omit<Gate, 'id'> | null {
  const pts = l.a === room ? l.pts : [...l.pts].reverse(); let last = 0;
  for (let i = 0; i < pts.length; i++) { const q = pts[i]!; if (c.owner[c.idx(q.x, q.z)] === room.id + 1) last = i; else if (i > last + 2) break; }
  let best: Omit<Gate, 'id'> | null = null;
  for (let k = 1; k <= 3; k++) {
    const p = pts[last + k], q = pts[last + k + 1] ?? pts[last + k], o = pts[last + k - 1]; if (!p || !q || !o) break;
    const base = exact.atan2(q.x - o.x, q.z - o.z);
    for (const t of [0, 0.25, -0.25]) {
      const rot = base + t, ux = exact.cos(rot), uz = -exact.sin(rot), scan = (s: number) => { let d = 0; while (d < 14 && c.open(p.x + ux * d * s, p.z + uz * d * s)) d += 0.25; return d; };
      const l1 = scan(1), l2 = scan(-1), len = l1 + l2 + 1.6; if (len > 20) continue;
      if (!best || len < best.len - 0.8) best = { x: p.x + (ux * (l1 - l2)) / 2, z: p.z + (uz * (l1 - l2)) / 2, rot, len, closed, look, roomId: room.id };
    }
  }
  return best;
}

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
}
/** Niedriges, das im seichten Wasser schon untergeht */
const LOW = new Set<string>(['rock', 'rubble', 'log', 'crate', 'barrel', 'coffin', 'gravestone', 'stump', 'lava_vent', 'obsidian', 'fence', 'table', 'campfire', 'urn', 'pillar_broken', 'coral']);
/** Was in Abgrund oder Wasser versinkt, hält niemanden auf: Dort sperrt schon das Gelände, der Körper ragte nur unsichtbar über die Kante. Hohes bleibt Deckung. */
export function sink(c: MapCanvas) {
  // Bögen mitten im Wasser erreicht niemand: Sie behalten ihren Stand auf dem Grund
  const ashore = (p: PropPlacement) => bodiesOf(p).some((b) => { const d = b.r + 1; for (let z = Math.floor(b.z - d); z <= b.z + d; z++) for (let x = Math.floor(b.x - d); x <= b.x + d; x++) if (c.open(x, z)) return true; return false; });
  for (const p of c.props) { const i = c.idx(p.x, p.z), f = c.fill[i], wet = f === SOLID.water || f === SOLID.lava; if (p.collide > 0 && c.solid[i] && (f === SOLID.void || (wet && (LOW.has(p.kind) || (p.kind in OPENWORK && !ashore(p)))))) p.collide = 0; }
}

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
export function finalize(c: MapCanvas, p: Plan, look: Gate['look'], base: number) {
  settle(c); sink(c);
  // Schnürt das Gelände selbst einen Weg ein, wird er auf Laufbreite geöffnet (vor den Toren, die sich an der Öffnung ausrichten)
  const wide = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props: [] }, 0.8), c.w, p.start.x, p.start.z);
  for (const r of p.rooms) if (!reached(wide, c.w, r.x, r.z, r.core + 3)) for (const l of p.links) if (l.a === r || l.b === r) c.carvePath(l.pts, 1.6, c.ground[c.idx(r.x, r.z)]!);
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
  for (const r of p.rooms) {
    if (!r.lock) continue;
    const gates = p.links.filter((l) => (l.a === r || l.b === r) && l.kind !== 'secret').map((l) => gateOn(c, l, r, r.slot === 'boss' ? 'veil' : look, r.slot === 'boss')), fixed = c.gates.filter((g) => g.closed);
    // Teilen sich zwei Wege eine Öffnung, genügt ein Tor.
    const all = gates.filter((g): g is Omit<Gate, 'id'> => !!g).sort((a, b) => b.len - a.len).filter((g, i, l) => !l.slice(0, i).some((o) => hypot(o.x - g.x, o.z - g.z) < 1.6 && Math.abs(exact.sin(o.rot - g.rot)) < 0.35)), seen = flood(stampGates(ground.slice(), c, 0.3, [...fixed.filter((g) => g.roomId !== r.id), ...all]), c.w, r.x, r.z);
    const out = p.rooms.find((o) => o !== r && o.slot !== 'secret' && reached(seen, c.w, o.x, o.z, 1));
    if (gates.every((g) => g) && !out) c.gates.push(...all); else { r.lock = false; r.tags.push('leaky'); }
  }
  const shown = shownOn(c), { moved } = makeRoom(c, c); // Jetzt stehen auch die Tore, und die Region hat letzte Hand angelegt: Was ineinandersteckt, rückt auseinander
  // Alle Räume und Objekte müssen erreichbar sein: einmal mit offenen Toren, einmal ohne den Umweg durch Boss- und Geheimtore; notfalls weichen Hindernisse.
  const goal = (i: { x: number; z: number; radius: number }) => ({ x: i.x, z: i.z, d: i.radius + 0.9 }), room = (r: GenRoom) => ({ x: r.x, z: r.z, d: r.core + 3 }), early = new Set(['rune_plate', 'secret_wall', 'sealed_gate']);
  const passes = [{ gates: [] as MapCanvas['gates'], goals: [...p.rooms.map(room), ...c.interactables.map(goal)] }, { gates: c.gates.filter((g) => g.closed), goals: [...p.rooms.filter((r) => r.slot !== 'boss' && r.slot !== 'secret').map(room), ...c.interactables.filter((i) => early.has(i.kind)).map(goal)] }];
  // Lange Modelle ragen über ihren Platzbedarf hinaus: nie in den Startplatz
  c.removeProps((q) => !shown(q) && bodiesOf(q).some((b) => bodyDist(b, p.start.x, p.start.z) < 5.6));
  for (const { gates, goals } of passes) for (let t = 0; t < 8; t++) {
    const mask = walkMask(c, 0.6, gates), seen = flood(mask, c.w, p.start.x, p.start.z), bad = goals.filter((g) => !reached(seen, c.w, g.x, g.z, g.d)); if (!bad.length) break;
    // Versperrt etwas den Weg, das gerade erst gerückt ist, entfällt es vor allem anderen
    if (moved.size) { const before = c.props.length; c.removeProps((q) => moved.has(q) && q.collide > 0 && bad.some((g) => hypot(q.x - g.x, q.z - g.z) < 9)); moved.clear(); if (c.props.length < before) { t--; continue; } }
    // Zuerst nur, was wirklich wie ein Riegel zwischen erreichtem und abgeschnittenem Gelände steht
    if (t < 4) { let cut = 0; const lost: Uint8Array[] = []; for (const g of bad) if (!lost.some((m) => reached(m, c.w, g.x, g.z, 1))) { const m = flood(mask, c.w, g.x, g.z); if (!m.some((v, i) => v && seen[i])) lost.push(m); }
      const side = (m: Uint8Array, q: PropPlacement) => bodiesOf(q).some((b) => [0, 0.5, 1].some((u) => reached(m, c.w, b.x + b.dx * u, b.z + b.dz * u, b.r + 1.4))); if (lost.length) c.removeProps((q) => { const hit = q.collide > 0 && !shown(q) && side(seen, q) && lost.some((m) => side(m, q)); if (hit) cut++; return hit; }); if (cut) continue; }
    c.removeProps((q) => q.collide > 0 && !shown(q) && bad.some((g) => hypot(q.x - g.x, q.z - g.z) < 4 + (t % 4) * 3));
  }
  clearRoads(c, p, shown); makeWay(c, unstick(c, p.start));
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
