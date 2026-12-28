/** Heimatbasis: Lageplan. Alle Koordinaten sind Versatz zum Feuer in Metern; (-x, -z) liegt hinten im Bild, (+x, +z) vorn. */
import { exact } from '../../../core/exact';
import type { BuildingId, PropKind } from '../../../contracts/ids';
import { clamp, hypot } from '../../../core/math';
import type { Pt } from './canvas';

export const W = 96, H = 96, SEED = 0x61c7, F: Pt = { x: 48, z: 50 }, Q = Math.PI / 4;
export type XZ = readonly [number, number];
export const at = (dx: number, dz: number): Pt => ({ x: F.x + dx, z: F.z + dz });
/** Halbmesser des gepflasterten Platzes */
export const PLAZA_R = 9.8;

/** Glatte Kurve durch Stützpunkte, etwa ein Punkt je Meter. */
function curve(...k: XZ[]): Pt[] {
  const out: Pt[] = [], p = (i: number) => k[clamp(i, 0, k.length - 1)]!;
  for (let i = 0; i + 1 < k.length; i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), n = Math.max(1, Math.round(hypot(c[0] - b[0], c[1] - b[1])));
    const f = (j: 0 | 1, t: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    for (let s = 0; s < n; s++) out.push(at(f(0, s / n), f(1, s / n)));
  }
  const e = p(k.length - 1); out.push(at(e[0], e[1])); return out;
}

export interface Site {
  id: BuildingId; kind: PropKind; name: string; npc: string; npcName: string; place: string;
  /** Gebäude */ pos: XZ; rot: number;
  /** Abstand des Eingangs vor der Gebäudemitte */ front: number; /** Platz des Bewohners, Versatz zum Gebäude in Weltachsen */ host: XZ;
  /** Ortsmitte und Radius für Karte und Minimap */ hub: XZ; r: number; way: Pt[]; glow: string;
}
/** Hohe Häuser hinten und seitlich, der offene Sandplatz vorn. Die Wege verlassen den Platz in ungleichen Abständen. */
export const SITES: Site[] = [
  { id: 'portal', kind: 'b_portal', name: 'Expeditionsportal', npc: 'veyra', npcName: 'Reesa', place: 'Weg der Aufbrechenden', pos: [-13.8, -13.8], rot: Q, front: 3.6, host: [-0.4, 3.5], hub: [-12.5, -12.5], r: 6, way: curve([-3, -3], [-11, -11]), glow: '#9d68ff' },
  { id: 'smithy', kind: 'b_smithy', name: 'Schmiede', npc: 'brannoc', npcName: 'Brannoc', place: 'Der Schmiedehof', pos: [8, -25], rot: 0.12, front: 4.8, host: [3.9, 3.9], hub: [9, -20], r: 9, way: curve([1, -5], [3.2, -11.5], [7.2, -16.5], [8.5, -20.2]), glow: '#ff7a30' },
  { id: 'archive', kind: 'b_archive', name: 'Archiv', npc: 'ysolde', npcName: 'Ysolde', place: 'Halle der losen Seiten', pos: [-27.5, -1.5], rot: 1.1, front: 5, host: [2.2, 5], hub: [-22.5, -1.5], r: 8.5, way: curve([-5, 0.2], [-11.5, -0.6], [-17, -1], [-23, 0.8]), glow: '#a9c4ff' },
  { id: 'sanctuary', kind: 'b_sanctuary', name: 'Heiligtum', npc: 'maera', npcName: 'Maera', place: 'Der Stille Weiher', pos: [-19, 17.5], rot: 1.35, front: 5, host: [2.8, 4.6], hub: [-14, 15], r: 8.5, way: curve([-2.8, 5.2], [-5.4, 11], [-8.6, 16.4], [-14.1, 18.6]), glow: '#7fd6ff' },
  { id: 'market', kind: 'b_market', name: 'Händlerplatz', npc: 'corvin', npcName: 'Corvin', place: 'Krämergasse', pos: [24.5, -11], rot: 0, front: 4.3, host: [3.7, 3.2], hub: [22.5, -6.5], r: 9, way: curve([5, -1.2], [12, -4.2], [19, -5.9], [24.5, -6.2], [29.8, -4.9]), glow: '#ffc46a' },
  { id: 'training', kind: 'b_training', name: 'Trainingsplatz', npc: 'talla', npcName: 'Talla', place: 'Der Sandplatz', pos: [18, 15.5], rot: 0, front: 3, host: [-4.3, 2.4], hub: [18, 20.5], r: 9.5, way: curve([3.6, 6], [6.2, 11], [11, 15.6], [18, 18.6]), glow: '#ffb060' },
];
/** Nebenwege: verbinden die Orte untereinander, damit niemand immer über den Platz zurück muss. */
export const TRAILS: Pt[][] = [
  curve([2, -19.5], [-5, -18.6], [-9.4, -15.4], [-11.6, -11.6]), // Schmiedehof – Gräber – Portalweg
  curve([-20.8, 1], [-21.4, 6.5], [-19.9, 11.5], [-15, 14.8], [-13.6, 18.6]), // Archiv – Heiligtum
  curve([-9, 17.4], [-4, 20.4], [1, 21], [9, 21]), // Heiligtum – Steg – Sandplatz
  curve([29.4, -5], [30.3, 1.2], [29.2, 7.5], [24.5, 14.2]), // Krämergasse – Linde – Sandplatz
];
/** Trittsteine vom Platz zum Steg, nur gemalt */
export const PIER_STEPS: Pt[] = curve([5.4, 9.2], [6.6, 13.6], [6.4, 17.4], [2.6, 20.6]);
/** Stille Orte am Rand. `near`: angrenzende Gebäudeorte */
export const NOOKS: { name: string; pos: XZ; r: number; near: BuildingId[]; lore: XZ }[] = [
  { name: 'Acker der Fortgegangenen', pos: [-5, -20.5], r: 5, near: ['smithy', 'portal'], lore: [0.2, 0.7] },
  { name: 'Die Klippenlinde', pos: [31.5, 8], r: 5, near: ['market', 'training'], lore: [2.2, 3] },
  { name: 'Alter Steg', pos: [0, 24], r: 5, near: ['sanctuary', 'training'], lore: [0, 5.4] },
];
/** Stamm der Linde, Versatz zur Klippenlinde */
export const LINDEN: XZ = [6.5, -4];
/** Hof der Halle, Sandfläche, Weiher, Zeltwiese und Uferwiese vor dem Platz */
export const HALL: XZ = [-23, -1.5], SAND: XZ = [18, 20.5], POND: XZ = [-14.7, 9.9], CAMP: XZ = [18.6, 6], SHORE: XZ = [1.5, 14.6];

/** Altar der vier Wege: am Weiher, neben dem Weg zu Maera, weit weg vom Feuer und den beiden Katern */
export const PATHS: XZ = [-8.8, 10.5]; /** Abstand des Platzes davor von seiner Mitte */ export const PATHS_FRONT = 1.5;

export const entry = (s: Site): Pt => at(s.pos[0] + exact.sin(s.rot) * s.front, s.pos[1] + exact.cos(s.rot) * s.front);
export const host = (s: Site): Pt => at(s.pos[0] + s.host[0], s.pos[1] + s.host[1]);
/** Brannoc steht seitlich zum Weg: Sonst läuft man gegen seinen Amboss, statt ihn anzusprechen. */ const SMITH_TURN = 1.7;
/** Wohin der Bewohner blickt: zum Vorplatz, wo der Weg ankommt */
export const gaze = (s: Site) => { const h = host(s), q = at(s.pos[0] + exact.sin(s.rot) * (s.front + 3), s.pos[1] + exact.cos(s.rot) * (s.front + 3)); return exact.atan2(q.x - h.x, q.z - h.z) + (s.id === 'smithy' ? SMITH_TURN : 0); };
/** Brannocs Amboss, vom Schmied aus gesehen: links, vorn, Drehung. Dort trifft sein Hammer auf (figures/anim/trades.ts), tests/world.hub.anvil.test.ts hält beides zusammen. */
export const ANVIL = { left: 0.32, ahead: 1.12, turn: -1.05 };
export const anvilSpot = (s: Site): Pt & { rot: number } => { const h = host(s), a = gaze(s), sn = exact.sin(a), cs = exact.cos(a); return { x: h.x + cs * ANVIL.left + sn * ANVIL.ahead, z: h.z - sn * ANVIL.left + cs * ANVIL.ahead, rot: a + ANVIL.turn }; };
/** Richtung, in der ein Weg den Platz verlässt */
export const mouth = (s: Site) => { const p = s.way.find((q) => hypot(q.x - F.x, q.z - F.z) > PLAZA_R) ?? s.way[s.way.length - 1]!; return exact.atan2(p.x - F.x, p.z - F.z); };
/** Plätze der Geretteten, Versatz zum Feuer: in Sichtweite, aber nie auf den Wegen. Reihenfolge wie DOOR_IDS. */
export const GUEST_SPOTS = [[5.6, -4], [-8.6, 0.4], [-15, -1.8], [4, 8.4], [-3.4, 8.4], [5.2, 20.2], [7, -16], [9.6, 4]] as const;
/** Tarik, der Lampenmacher, nach dem Sieg über Nesrin */ export const TARIK_SPOT = [8.8, 8.4] as const;
/** Schäferin aus dem Land im Morgen */ export const SHEPHERD_SPOT = [-13.4, 13.6] as const;
