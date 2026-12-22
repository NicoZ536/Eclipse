import { GROUND, SOLID, type PropKind } from '../contracts/ids';
import type { Interactable, LevelMap, Pickup } from '../contracts/sim';
import type { Desk, LoopCue, Point, Scene } from './desk';
import { infoOf } from './mix';
import { distanceGain } from './space';

/** Dauerquellen der Welt (docs/SOUNDDESIGN.md, 7.3): Man hört sie nur, wo man sie sieht. */
export interface Source extends Point { id: string; name: string; db: number; range: number; rate: number }
type Voice = [name: string, db: number, range: number, rate?: number, /** erst ab so vielen im Bündel */ from?: number];
const FLAME: Voice = ['em_fire', -10, 7, 1.3, 2], CRYSTAL: Voice = ['em_crystal', 0, 10], STONE: Voice = ['em_obelisk', 0, 10];
/** Requisiten, die klingen. Kerzen und Laternen nie einzeln. */
export const PROP_SOUND: Partial<Record<PropKind, Voice>> = {
  campfire: ['em_fire', 0, 16], brazier: ['em_fire', -4, 12], torch: ['em_fire', -6, 9], candles: FLAME, lantern: FLAME,
  crystal_blue: CRYSTAL, crystal_violet: CRYSTAL, eclipse_shard: CRYSTAL, rune_stone: ['em_crystal', -3, 10, 0.9], obelisk: STONE, monolith: STONE, chain_pillar: ['em_chain', 0, 10], rift: ['em_rift', 0, 10], lava_vent: ['em_vent', 0, 10],
};
/** Ufer nach Füllung: Klang, dB, Hörweite, Rate */
export const SHORES = { water: ['em_water_edge', 0, 14, 1], brook: ['em_water_edge', -2, 14, 1.2], lava: ['em_lava', 0, 18, 1], void: ['em_void', 0, 16, 1] } as const;
export type Shore = keyof typeof SHORES;
/** Bündel gleicher Art in m; +3 dB je Verdopplung, höchstens +6 */ const CELL = 6, MOST = 6; const TILE = 4;
/** Auswahl je s, je Klang höchstens so viele */ const PICK = 0.25, SAME = 2, /** Vorsprung der laufenden, damit zwei gleich ferne Feuer nicht flackern */ STAY = 1.26; /** so weit vor der Hörweite wird schon geladen */ const AHEAD = 10;

/** Bündelt Requisiten gleicher Art; die Lage ist nach Lautheit gewichtet. */
export function bundle(props: LevelMap['props'], skip: (name: string, p: Point) => boolean = () => false): Source[] {
  const cells = new Map<string, { v: Voice; x: number; z: number; sum: number; top: number; n: number; range: number }>();
  for (const p of props) {
    const v = PROP_SOUND[p.kind]; if (!v || skip(v[0], p)) continue; const key = `${v[0]}${v[3] ?? 1}/${Math.floor(p.x / CELL)}/${Math.floor(p.z / CELL)}`, w = 10 ** (v[1] / 10), c = cells.get(key);
    if (c) { c.x += p.x * w; c.z += p.z * w; c.sum += w; c.n++; c.top = Math.max(c.top, v[1]); c.range = Math.max(c.range, v[2]); } else cells.set(key, { v, x: p.x * w, z: p.z * w, sum: w, top: v[1], n: 1, range: v[2] });
  }
  const out: Source[] = [];
  for (const [id, c] of cells) { if (c.n < (c.v[4] ?? 1)) continue; const x = c.x / c.sum, z = c.z / c.sum; out.push({ id, name: c.v[0], x, z, db: Math.min(c.top + MOST, 10 * Math.log10(c.sum)), range: c.range, rate: (c.v[3] ?? 1) * drift(x, z) }); }
  return out;
}
/** Rate ±4 %, je Ort fest: Zwei Feuer nebeneinander laufen nie im Gleichtakt. */
const drift = (x: number, z: number) => { const f = Math.sin(x * 12.99 + z * 78.23) * 43758.5; return 0.96 + 0.08 * (f - Math.floor(f)); };

/** Uferkacheln je Art als x, z, x, z, … Nur Kacheln, an die man herankommt. */
export function shoresOf(m: Pick<LevelMap, 'w' | 'h' | 'solid' | 'fill' | 'ground'>): Record<Shore, number[]> {
  // Einmal über 40 000 Zellen, auch im kalten Lauf: nur Zahlenfelder, keine Zuteilung je Zelle.
  const mw = m.w, mh = m.h, { solid, fill, ground } = m, w = Math.ceil(mw / TILE), h = Math.ceil(mh / TILE), size = w * h, count = new Uint8Array(size * 4), free = new Uint8Array(size), kind = new Int8Array(256).fill(-1);
  kind[SOLID.water] = 0; kind[SOLID.lava] = 1; kind[SOLID.void] = 2; const brook = size * 3, shallow = GROUND.shallow;
  for (let z = 0, i = 0; z < mh; z++) for (let x = 0, t = (z >> 2) * w; x < mw; t++) for (const end = Math.min(mw, x + TILE); x < end; x++, i++) {
    if (solid[i] === 0) { free[t] = 1; if (ground[i] === shallow) count[brook + t]!++; } else { const k = kind[fill[i]!]!; if (k >= 0) count[k * size + t]!++; }
  }
  const lists: number[][] = [[], [], [], []], out: Record<Shore, number[]> = { water: lists[0]!, lava: lists[1]!, void: lists[2]!, brook: lists[3]! };
  for (let z = 0, t = 0; z < h; z++) for (let x = 0; x < w; x++, t++) {
    if (!(free[t] || (x > 0 && free[t - 1]) || (x < w - 1 && free[t + 1]) || (z > 0 && free[t - w]) || (z < h - 1 && free[t + w]))) continue;
    for (let k = 0; k < 4; k++) if (count[k * size + t]! >= 3) lists[k]!.push(x * TILE + TILE / 2, z * TILE + TILE / 2);
  }
  return out;
}
/** Schwerpunkt der Kacheln in Hörweite, Nahes zählt mehr. Entfernung ist die zur nächsten Kachel; liegt ringsum Ufer, rückt der Klang in die Mitte. */
export function shorePoint(tiles: readonly number[], ear: Point, range: number): Point | null {
  let near = range, sx = 0, sz = 0, sum = 0;
  for (let i = 0; i < tiles.length; i += 2) { const dx = tiles[i]! - ear.x, dz = tiles[i + 1]! - ear.z; if (Math.abs(dx) > range || Math.abs(dz) > range) continue; const d = Math.hypot(dx, dz); if (d >= range) continue; if (d < near) near = d; const w = 1 / (d + 1) ** 3; sx += (dx / (d + 0.01)) * w; sz += (dz / (d + 0.01)) * w; sum += w; }
  if (!sum) return null; const d = Math.max(0, near - TILE / 2); return { x: ear.x + (sx / sum) * d, z: ear.z + (sz / sum) * d };
}

/** Bewohnte Dinge: was gerade klingt, hängt am Zustand. */
function living(i: Interactable, add: (key: string, name: string, db: number, range: number) => void) {
  const { kind, state } = i, event = i.data?.event as string | undefined;
  if (kind === 'exit_portal') add('p', 'em_portal', 0, 18); else if (kind === 'merchant' || event === 'honest_stall') add('m', 'em_market', -4, 12); else if (state >= 2) return;
  else if (kind === 'chest') { if (state === 0 && (i.data?.tier ?? 1) >= 3) add('l', 'loot_beam', -8, 9); } else if (kind === 'shrine') { if (state === 0) { add('c', 'em_crystal', 0, 10); add('l', 'loot_beam', -8, 9); } }
  else if (kind === 'lost_soul') add('s', 'em_soulflame', 0, 12); else if (kind === 'blood_altar' || kind === 'cursed_shrine') add('b', 'em_blood', 0, 10); else if (event === 'whisper_obelisk') add('o', 'em_obelisk', 0, 10); else if (event === 'open_rift') add('r', 'em_rift', 0, 10);
}
/** Ereignisse mit eigener Quelle; die Requisite daneben schweigt, sonst klänge der geschlossene Riss weiter. */ const OWN_VOICE: Record<string, string> = { whisper_obelisk: 'em_obelisk', open_rift: 'em_rift' };

/** Wählt viermal je Sekunde, was klingen darf. Zwischen den Auswahlen entsteht nichts Neues. */
export class Sources {
  private map: LevelMap | null = null; private fixed: Source[] = []; private shores = shoresOf({ w: 0, h: 0, solid: new Uint8Array(), fill: new Uint8Array(), ground: new Uint8Array() }); private at: Partial<Record<Shore, Point>> = {};
  private next = 0; private wanted: { id: string; cue: LoopCue }[] = [];
  /** Zuschlag auf alle Feuer in dB (Böe) */ gust = 0;
  /** weitere Quellen mit festem Ort, etwa die Gebäude der Heimatbasis */ constructor(private extra: (m: LevelMap) => Source[] = () => []) {}
  reset() { this.map = null; this.wanted = []; this.next = 0; this.at = {}; }
  private learn(m: LevelMap) {
    this.map = m; this.at = {}; const own = (m.interactables ?? []).filter((i) => OWN_VOICE[i.data?.event as string]);
    this.fixed = [...bundle(m.props ?? [], (name, p) => own.some((i) => OWN_VOICE[i.data.event as string] === name && Math.hypot(i.x - p.x, i.z - p.z) < 4)), ...this.extra(m)]; if (m.solid) this.shores = shoresOf(m);
  }
  update(s: Scene, desk: Desk) {
    if (s.g.map && s.g.map !== this.map) { this.learn(s.g.map); this.next = 0; }
    if (this.map && s.me && s.now >= this.next) { this.next = s.now + PICK; this.choose(s, s.me, desk); }
    for (const w of this.wanted) desk.loop(w.id, w.cue);
  }
  private choose(s: Scene, ear: Point, desk: Desk) {
    const share = s.mood?.level.source ?? 1, found: { src: Source; loud: number }[] = [], before = new Set(this.wanted.map((w) => w.id)); if (share < 0.02) { this.wanted = []; return; } const low = 20 * Math.log10(share);
    const take = (src: Source) => {
      const d = Math.hypot(src.x - ear.x, src.z - ear.z); if (d >= src.range + AHEAD) return; if (d >= src.range) { desk.ready?.(src.name); return; }
      found.push({ src, loud: 10 ** ((infoOf(src.name).level + src.db) / 20) * distanceGain(d, src.range) * (before.has(src.id) ? STAY : 1) });
    };
    for (const f of this.fixed) take(f);
    for (const k of ['water', 'brook', 'lava', 'void'] as const) {
      const [name, db, range, rate] = SHORES[k], to = shorePoint(this.shores[k], ear, range); if (!to) { delete this.at[k]; continue; } const p = this.at[k];
      if (!p || Math.hypot(to.x - p.x, to.z - p.z) > range) this.at[k] = to; else { const f = 1 - Math.exp(-PICK / 0.4); p.x += (to.x - p.x) * f; p.z += (to.z - p.z) * f; } take({ id: `shore:${k}`, name, x: this.at[k]!.x, z: this.at[k]!.z, db, range, rate });
    }
    for (const i of s.g.state.interactables ?? []) if (Math.abs(i.x - ear.x) < 30 && Math.abs(i.z - ear.z) < 30) living(i, (key, name, db, range) => take({ id: `i${i.id}${key}`, name, x: i.x, z: i.z, db, range, rate: 1 }));
    for (const p of s.g.state.pickups ?? []) if (beams(p, s.g.localId)) take({ id: `d${p.id}`, name: 'loot_beam', x: p.x, z: p.z, db: 0, range: 9, rate: 1 });
    const count: Record<string, number> = {};
    this.wanted = found.sort((a, b) => b.loud - a.loud).filter(({ src }) => (count[src.name] = (count[src.name] ?? 0) + 1) <= SAME).map(({ src }) => ({ id: src.id, cue: { name: src.name, bus: 'world', at: { x: src.x, z: src.z }, db: src.db + low + (src.name === 'em_fire' ? this.gust : 0), range: src.range, rate: src.rate } }));
  }
}
/** Ein liegender Fund ab episch, der mir gehört */
const beams = (p: Pickup, me: number) => p.kind === 'item' && (p.ownerId === 0 || p.ownerId === me) && /^(epic|legendary|mythic)$/.test(p.item?.rarity ?? '');
