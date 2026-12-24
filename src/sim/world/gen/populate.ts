/** Verteilt Interaktionsobjekte auf Räume: Truhen, Schreine, Rätsel, Ereignisse, Rohstoffe, Fundstücke, Zerbrechliches. */
import { exact as Math } from '../../../core/exact';
import { REGION_RESOURCE } from '../../../contracts/ids';
import type { MapSpec, RoomType } from '../../../contracts/sim';
import { TAU, hypot } from '../../../core/math';
import { allEvents, type EventDef } from '../events/registry';
import { GROUND, sdBox, sdCircle, type MapCanvas } from './canvas';
import type { GenRoom, Plan } from './plan';
import type { RoomCtx, Stage } from './stage';
import { shrineNook } from './scenes';

export const BLESSINGS = ['might', 'swift', 'ward', 'soul'] as const;
export interface Side { event?: EventDef; puzzle?: 'runes' | 'seal'; vault?: { ang: number } }
type Region = Exclude<MapSpec['regionId'], 'hub'>;

/** Legt vorab fest, welche Ereignisse und Rätsel vorkommen (ohne Wiederholung je Lauf). */
export function planSides(c: MapCanvas, p: Plan, region: Region, /** schon anderswo in diesem Lauf vergeben */ taken: string[] = []): Map<number, Side> {
  const out = new Map<number, Side>(), pool = allEvents().filter((e) => !taken.includes(e.id)).filter((e) => !e.regions || e.regions.includes(region));
  for (const r of p.rooms) {
    if (r.type === 'event' || r.type === 'merchant') {
      const list = pool.filter((e) => e.room === r.type && ![...out.values()].some((s) => s.event === e)); if (!list.length) { r.type = 'treasure'; continue; }
      const event = c.rng.weighted(list.map((v) => ({ w: v.weight, v }))); out.set(r.id, { event }); if (event.lock) r.lock = true; r.tags.push(`event:${event.id}`);
    } else if (r.type === 'puzzle') {
      const ang = c.rng.chance(0.55) ? vaultAngle(p, r) : null; out.set(r.id, ang === null ? { puzzle: 'runes' } : { puzzle: 'seal', vault: { ang } }); r.tags.push(ang === null ? 'runes' : 'seal');
    }
  }
  return out;
}
/** Richtung, in der hinter dem Raum Platz für eine Kammer ist. */
export function vaultAngle(p: Plan, r: GenRoom): number | null {
  let best: number | null = null, bs = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, x = r.x + Math.sin(a) * (r.r + 5.5), z = r.z + Math.cos(a) * (r.r + 5.5); if (x < 9 || z < 9 || x > p.w - 9 || z > p.h - 9) continue;
    let s = Infinity; for (const o of p.rooms) if (o !== r) s = Math.min(s, hypot(o.x - x, o.z - z) - o.r - 6);
    for (const l of p.links) for (const q of l.pts) s = Math.min(s, hypot(q.x - x, q.z - z) - l.width / 2 - 5.5);
    if (s > bs) { bs = s; best = a; }
  }
  return best;
}
export function carveVault(c: MapCanvas, r: GenRoom, ang: number, ground: number) {
  const at = (d: number) => ({ x: r.x + Math.sin(ang) * d, z: r.z + Math.cos(ang) * d }), v = at(r.r + 5.5), m = at(r.r + 1);
  c.carve(sdCircle(v.x, v.z, 3.9), v, 6, ground); c.carve(sdBox(m.x, m.z, 2, 4, ang), m, 7, ground); c.keep(sdBox(m.x, m.z, 1.8, 4.5, ang), m, 8);
}

export function populate(x: RoomCtx, side: Side | undefined, region: Region, /** Auftragskarte: Die Stämme am Feuer rücken etwas ab, sonst bleiben alle Karten, wie sie waren */ quest = false) {
  const { c, room: r } = x, res = REGION_RESOURCE[region];
  const chest = (s: Stage, tier: number, data = {}) => s.thing('chest', 0, 0, { prompt: 'Truhe öffnen', hold: 0.6, data: { tier, ...data } });
  switch (r.type) {
    case 'treasure': { const s = x.at(x.spot()!, r.r - 3.2); chest(s, r.depth > 0.5 ? 2 : 1); pots(s, 4); if (r.depth > 0.25) r.tags.push('guarded'); break; }
    case 'shrine': { const s = x.at(x.spot()!, r.r - 3.2); s.thing('shrine', 0, 0, { prompt: 'Am Schrein beten', hold: 0.8, radius: 1, data: { blessing: c.rng.pick(BLESSINGS) } }); shrineNook(s); break; }
    case 'event': case 'merchant': side!.event!.place(x.at(x.spot()!, r.r - 3.6), x); break;
    case 'puzzle': if (side!.puzzle === 'seal') sealPuzzle(x, side!.vault!.ang); else runePuzzle(x); break;
    case 'camp': { const s = x.mid(x.rng.range(0, TAU)); s.put('campfire', 0, 0, 0, { onLane: true, light: '#ffa04e' }); s.thing('campfire', 0, 0, { prompt: 'Am Feuer rasten', hold: 1, radius: 1.2, data: { prop: true } }); s.put('log', quest ? -2.8 : -2.5, 0.4, 1.4, { onLane: true, variant: 0 }); s.put('log', quest ? 2.7 : 2.3, quest ? -1 : -0.9, 1.95, { onLane: true, variant: 0 }); /* Längsachse quer zum Feuer */ break; }
    case 'secret': { const s = x.at(x.spot()!, r.r - 2.8); chest(s, 3); s.thing('lore', -2, 0.3, { prompt: 'Aufzeichnung lesen', radius: 0.5, data: { region } }); s.thing('resource', 2.1, 0.2, { prompt: 'Abbauen', hold: 1, data: { resource: res, amount: 6 } }); break; }
    default: break;
  }
}

/** Zerbrechliches in Grüppchen. */
export function pots(s: Stage, n: number, look = s.rng.pick(['urn', 'crate', 'barrel'])) {
  for (let i = 0; i < n; i++) { const a = s.rng.range(0, TAU), d = s.rng.range(1.7, 2.7), p = s.w(Math.sin(a) * d, Math.cos(a) * d), busy = s.c.interactables.some((o) => hypot(o.x - p.x, o.z - p.z) < (o.kind === 'breakable' ? 0.7 : o.radius + 0.9)); if (!busy && s.c.clear(p.x, p.z, 0.4)) s.c.interactables.push({ kind: 'breakable', x: p.x, z: p.z, rot: s.rng.range(0, TAU), radius: 0.4, state: 0, prompt: '', hold: 0, roomId: s.roomId, data: { look } }); }
}

/** Zwei Druckplatten müssen gleichzeitig gehalten werden; dahinter liegt eine Kammer. */
function sealPuzzle(x: RoomCtx, ang: number) {
  const { c, room: r } = x, g = x.at(ang, r.r + 1.3), group = `seal${r.id}`, gate = c.gates.length;
  c.gates.push({ x: g.x, z: g.z, rot: ang, len: 5.2, closed: true, look: 'portcullis', roomId: r.id });
  x.at(ang, r.r - 0.4).thing('sealed_gate', 0, 0, { prompt: 'Siegel untersuchen', radius: 1.2, data: { group, gate } });
  for (const k of [-1, 1]) x.at(ang + Math.PI + k * 1.15, r.r * 0.62).thing('rune_plate', 0, 0, { radius: 1, data: { group, seal: true, rune: k < 0 ? 0 : 1 } });
  const v = x.at(ang, r.r + 6.3); v.thing('chest', 0, 0, { prompt: 'Truhe öffnen', hold: 0.6, data: { tier: 2 } }); pots(v, 3, 'urn');
  v.put('candles', -2.2, 0.3); v.put('candles', 2.2, 0.3);
}
/** Runenfolge merken und in derselben Reihenfolge betreten. */
function runePuzzle(x: RoomCtx) {
  const { room: r } = x, group = `runes${r.id}`, n = r.depth > 0.5 ? 5 : 4, s = x.at(x.spot()!, r.r - 2.4);
  s.thing('lever', -2, 0, { prompt: 'Reihenfolge der Runen ansehen', hold: 0.4, data: { group, runes: n } }); s.thing('chest', 0.6, -0.4, { data: { tier: 2, sealed: group } }); s.paint(2.6, GROUND.stone, 0.4);
  const off = x.rng.range(0, 1); for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; x.at(a, Math.min(3.6, r.r - 4.7)).thing('rune_plate', 0, 0, { radius: 0.9, data: { group, rune: i } }); }
}

/** Belohnungen abseits des Weges: Rohstoffe, Fundstücke, Zerbrechliches. */
export function sprinkle(c: MapCanvas, p: Plan, ctx: Map<number, RoomCtx>, region: Region) {
  const res = REGION_RESOURCE[region], rim = (r: GenRoom, d: number) => { const x = ctx.get(r.id)!; for (let k = 0; k < 24; k++) { const s = x.at(c.rng.range(0, TAU), r.r - d); if (c.clear(s.x, s.z, 0.7) && c.clear(s.x, s.z, 1.3, { lane: true }) && !c.hidden(s.x, s.z)) return s; } return null; };
  const open = p.rooms.filter((r) => r.slot === 'fight' || r.slot === 'key' || r.slot === 'side');
  // Räume ohne guten Platz überspringen, bis die gewünschte Zahl steht
  const spread = (rooms: GenRoom[], n: number, d: number, put: (s: Stage, r: GenRoom) => void) => { for (const r of c.rng.shuffle([...rooms])) { if (n <= 0) return; const s = rim(r, d); if (s) { put(s, r); n--; } } };
  spread(open, Math.min(9, Math.ceil(open.length * 0.75)), 1.8, (s, r) => s.thing('resource', 0, 0, { prompt: 'Abbauen', hold: 1, data: { resource: res, amount: 2 + Math.round(r.depth * 3) } }));
  spread([...open, ...p.rooms.filter((r) => r.slot === 'camp').slice(0, 1)], 5, 2.4, (s) => s.thing('lore', 0, 0, { prompt: 'Aufzeichnung lesen', radius: 0.5, data: { region } }));
  for (const r of open) if (c.rng.chance(0.75)) { const s = rim(r, 2.8); if (s) pots(s, c.rng.int(2, 4)); }
}
