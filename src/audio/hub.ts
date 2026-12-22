import type { BuildingId } from '../contracts/ids';
import type { LevelMap } from '../contracts/sim';
import { PRIO, type Desk, type Point, type Scene } from './desk';
import type { Source } from './sources';

/** Die Heimatbasis je Ausbaustufe (docs/SOUNDDESIGN.md, 7.6): Was gebaut ist, hört man arbeiten. */
type Part = [name: string, /** dB je Stufe 0..3, null = stumm */ db: [number | null, number | null, number | null, number | null], range: number, rate?: number];
const LOOPS: Record<BuildingId, Part[]> = {
  smithy: [['em_forge', [null, -6, 0, 0], 16], ['em_lava', [null, null, null, -10], 14]],
  archive: [['em_archive', [0, -4, -2, 1], 14], ['em_crystal', [null, null, -4, 0], 12]],
  sanctuary: [['em_soulflame', [null, -3, 0, 0], 14], ['em_water_edge', [null, null, -4, -3], 14, 1.2]],
  market: [['em_market', [null, -5, -2, 1], 15]],
  training: [['em_training', [-6, -3, 0, 1], 14], ['em_fire', [null, null, null, -3], 12]],
  portal: [['em_portal', [null, -6, 0, 0], 18], ['em_portal', [null, null, null, -5], 18, 0.5]],
};
/** Einzelne Klänge an einem Gebäude: Stufen von–bis, alle a–b s */
interface Sign { at: BuildingId; name: string; level: [from: number, to: number]; every: [number, number]; db: number; rate?: number; /** Muster aus so vielen Schlägen */ beats?: [number, number] }
const SIGNS: Sign[] = [
  { at: 'smithy', name: 'sig_forge_dead', level: [0, 0], every: [20, 45], db: 0 },
  { at: 'smithy', name: 'forge_hammer', level: [2, 3], every: [20, 45], db: 0, beats: [3, 5] },
  { at: 'archive', name: 'sig_pages', level: [0, 1], every: [14, 35], db: 2 },
  { at: 'sanctuary', name: 'sc_sanctum_near', level: [0, 0], every: [3, 9], db: 0 },
  { at: 'sanctuary', name: 'sc_valtheris_far', level: [3, 3], every: [60, 90], db: 6, rate: 0.62 },
  { at: 'market', name: 'sc_hub_mid', level: [0, 0], every: [15, 35], db: 4 },
];
/** Hörweite der Zeichen und Vorlauf zum Laden in m */ const NEAR = 24;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Klangort ist die Tür: Sie liegt frei, die Gebäudemitte steckt in Mauern. */
const places = (m: LevelMap) => (m.interactables ?? []).filter((i) => i.kind === 'building').map((i) => ({ id: i.data.building as BuildingId, level: Math.max(0, Math.min(3, Number(i.data.level) || 0)), x: i.x, z: i.z }));
export function hubSources(m: LevelMap): Source[] {
  if (m.regionId !== 'hub') return [];
  return places(m).flatMap((p) => (LOOPS[p.id] ?? []).flatMap(([name, db, range, rate], k) => { const v = db[p.level]; return typeof v === 'number' ? [{ id: `b:${p.id}${k}`, name, x: p.x, z: p.z, db: v, range, rate: rate ?? 1 }] : []; }));
}

/** Hämmer, Glocken, Tropfen: Zeichen der Gebäude mit langen Pausen. */
export class HubLife {
  private map: LevelMap | null = null; private list: { s: Sign; at: Point; due: number }[] = []; private talk = false;
  reset() { this.map = null; this.list = []; this.talk = false; }
  /** Im Gespräch ruht die Schmiede, sonst redet Brannoc gegen seinen eigenen Hammer an. */
  talking(on: boolean, desk: Desk) { this.talk = on; if (on) desk.stop?.('hammer', 0.15); }
  update(s: Scene, desk: Desk) {
    const m = s.g.map; if (!m || m.regionId !== 'hub' || !s.me) return;
    if (m !== this.map) { this.map = m; const all = places(m); this.list = SIGNS.flatMap((x) => { const p = all.find((b) => b.id === x.at); return p && p.level >= x.level[0] && p.level <= x.level[1] ? [{ s: x, at: { x: p.x, z: p.z }, due: s.now + between(2, x.every[0]) }] : []; }); }
    for (const l of this.list) {
      if (s.now < l.due - 6) continue; const far = Math.hypot(l.at.x - s.me.x, l.at.z - s.me.z) > NEAR, ready = !far && (desk.ready?.(l.s.name) ?? true); if (s.now < l.due) continue;
      if (far || !ready || this.talk) { l.due = s.now + between(1, 4); continue; } l.due = s.now + between(...l.s.every);
      const n = l.s.beats ? Math.round(between(...l.s.beats)) : 1, gap = between(0.52, 0.68);
      for (let i = 0; i < n; i++) desk.play({ name: l.s.name, bus: 'world', prio: PRIO.back, at: l.at, db: l.s.db - (i % 2) * 2, rate: l.s.rate, when: i * gap, limits: [], id: l.s.beats ? 'hammer' : undefined });
    }
  }
}
