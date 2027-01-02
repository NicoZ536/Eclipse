/** Was von einem Auftragsziel oder Ding eines Ablaufs zu sehen bleibt, wenn es erledigt ist (`data.after`, siehe data/quests/after): Trümmer, offene Kiste, kalte Feuerschale, umgeworfene Fahne. */
import * as THREE from 'three';
import { ExtraDefs, propGeometry, propStages } from '../../props';
import { box, ico, lathe, rock, tube, type V3 } from '../../geo/Part';
import { MOVE } from '../../core/move';
import { lateBuilds, type Kit } from '../../props/kit';
import type { Interactable } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import type { Rig } from './kinds';

/** Offene, leere Kiste in der Größe der Requisite `crate`, der Deckel lehnt daneben */
ExtraDefs.i_crate_open = { n: 1, build(k: Kit) {
  const w = k.wood(), dark = k.wood({ c: '#3a2a22', lo: '#17100f', vary: 0.1 }), W = 0.95, H = 0.78, D = 0.85;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { k.add(box(W, H / 3 - 0.012, 0.05, 0.01).move(0, (i + 0.5) * (H / 3), (s * D) / 2), w); k.add(box(0.05, H / 3 - 0.012, D - 0.05, 0.01).move((s * W) / 2, (i + 0.5) * (H / 3), 0), w); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(box(0.09, H + 0.03, 0.09, 0.012).move((x * W) / 2, H / 2, (z * D) / 2), w); k.add(box(W - 0.06, 0.04, D - 0.06, 0).move(0, 0.07, 0), dark);
  const lid: V3 = [0.72, 0.36, 0.1]; for (let i = 0; i < 4; i++) k.add(box(0.045, 0.86, 0.2, 0.01).move(0, 0, -0.32 + i * 0.213).rotZ(0.42).move(...lid), w); for (const y of [-0.28, 0.28]) k.add(box(0.05, 0.09, 0.84, 0.01).move(0.045, y, 0).rotZ(0.42).move(...lid), w);
} };
/** Bruchstücke eines Kristalls, je Farbe (0 blau, 1 violett, 2 schwarzes Glas, 3 Eis) */
ExtraDefs.i_shards = { n: 4, build(k: Kit, v: number) {
  const c = ['#5f9fd0', '#8f62c8', '#3b3346', '#a9cbe0'][v]!, lo = ['#234a72', '#3e2266', '#120e18', '#4c7199'][v]!; k.add(rock(0.62, 0.3, 0.55, 4, 1).move(0, 0.06, 0), k.rock());
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.18 + (i % 4) * 0.19, l = 0.24 + ((i * 7) % 5) * 0.075, lean = i < 3 ? 0.35 : 1.3; k.add(lathe([[0.001, 0], [0.1, l * 0.18], [0.085, l * 0.75], [0.001, l]], 5, 0.1).rotX(lean).rotY(a).move(Math.sin(a) * d, 0.05, Math.cos(a) * d), { c, lo, vary: 0.18, edge: 0.7, vivid: true }); }
} };
/** Zerhackte Wurzel: Stümpfe in der Erde, dazwischen abgeschlagene Stücke */
ExtraDefs.i_root_cut = { n: 1, build(k: Kit) {
  const b = k.bark({ topAmt: 0.15 }), cut = k.wood({ c: '#c9a878', lo: '#7a5a3a', vary: 0.1 }), piece = (x: number, y: number, z: number, yaw: number, l: number, r: number, lean = 0) => { k.add(tube([[0, 0, -l / 2], [0.04, 0.03, 0], [0, 0, l / 2]], [r, r * 0.95, r * 0.85], 7, 0.15, yaw).rotX(lean).rotY(yaw).move(x, y, z), b); for (const s of [-1, 1]) k.add(lathe([[r * (s < 0 ? 0.9 : 0.76), 0], [0.001, 0.015]], 7, 0.05, false).rotX((s * Math.PI) / 2).move(0, 0, (s * l) / 2).rotX(lean).rotY(yaw).move(x, y, z), cut); };
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; piece(Math.sin(a) * 0.52, 0.07, Math.cos(a) * 0.52, a, 0.42, 0.1, -0.25); } for (let i = 0; i < 6; i++) { const a = i * 2.1 + 0.9, d = 0.35 + (i % 3) * 0.27; piece(Math.sin(a) * d, 0.08, Math.cos(a) * d, i * 1.7, 0.34 + (i % 2) * 0.16, 0.075); }
  for (let i = 0; i < 9; i++) { const a = i * 0.77, d = 0.3 + ((i * 5) % 7) * 0.1; k.add(box(0.13, 0.02, 0.05, 0).rotY(a * 3).move(Math.sin(a) * d, 0.03, Math.cos(a) * d), cut); }
} };
/** Schlüsselbund eines Kerkermeisters: groß, damit man ihn über dem Dieb erkennt */
ExtraDefs.i_keys = { n: 1, build(k: Kit) {
  const m = k.metal({ c: '#c9a45a', lo: '#5a3f1c', vivid: true, edge: 0.9 }), ring: V3[] = []; for (let i = 0; i <= 16; i++) ring.push([Math.sin((i / 16) * 6.283) * 0.42, 0.95 + Math.cos((i / 16) * 6.283) * 0.42, 0]); k.add(tube(ring, [0.055], 6), m);
  for (const [n, a] of [-0.5, 0, 0.5].entries()) { const at = (p: ReturnType<typeof box>) => p.rotZ(a).move(Math.sin(a) * 0.42, 0.95 - Math.cos(a) * 0.42, (n - 1) * 0.06); k.add(at(tube([[0, 0, 0], [0, -0.72, 0]], [0.05], 6)), m); k.add(at(lathe([[0.1, -0.03], [0.15, 0], [0.1, 0.03]], 10, 0, true).rotX(Math.PI / 2).move(0, -0.06, 0)), m); for (const y of [-0.6, -0.46]) k.add(at(box(0.2, 0.08, 0.06, 0.01).move(0.1, y, 0)), m); }
} };

/** Trümmer: Bauplan, Spielart, Größe im Verhältnis zum Ding. Was hier fehlt, sackt flach zusammen (Hecken, Heu, Tang, Zelte) */
type Ruin = readonly [kind: string, v: number, k: number];
const WOOD: Ruin = ['i_break_x', 1, 1.25], STONE: Ruin = ['rubble', 0, 1.2];
const RUINS: Partial<Record<string, Ruin>> = {
  altar: ['rubble', 0, 1.75], rune_stone: ['rubble', 1, 0.95], gravestone: ['rubble', 1, 0.7], chimney: ['rubble', 2, 2.1], glass_kiln: ['rubble', 0, 3.1], chain_pillar: ['rubble', 1, 1.4], pillar: ['rubble', 2, 1.1], statue: ['rubble', 2, 1.3], well: ['rubble', 0, 1.7], coffin: ['rubble', 1, 1.2], charcoal_kiln: ['rubble', 0, 1.15], cold_forge: ['rubble', 0, 2], hearth: ['rubble', 0, 1.8], rubble: ['rubble', 3, 0.55],
  crystal_blue: ['i_shards', 0, 1], crystal_violet: ['i_shards', 1, 1], obsidian: ['i_shards', 2, 1], ice_spire: ['i_shards', 3, 1.1], glass_orbs: ['i_shards', 0, 1.3],
  urn: ['i_break_x', 0, 1], brass_lamp: ['i_break_x', 0, 1], barrel: ['barrel', 3, 1], crate: ['crate', 3, 1], sun_link: ['sun_link', 1, 1], chain_link: ['i_break_x', 2, 1.1],
  roots: ['i_root_cut', 0, 0.75], weapon_rack: ['i_break_x', 2, 1.5], lectern: WOOD, bookshelf: ['i_break_x', 1, 1.6], bellows: ['i_break_x', 2, 1.5], loom: ['i_break_x', 1, 1.7], table: WOOD, easel: WOOD, tree_dead: ['stump', 0, 0.8], dead_palm: ['stump', 1, 0.7], net_rack: WOOD, bath_tub: ['i_break_x', 2, 1.6], firewood: WOOD, woodpile: ['i_break_x', 1, 1.5], bell_frame: ['i_break_x', 2, 1.8], arch: STONE, brazier: ['i_break_x', 2, 0.9],
};
export const ruinOf = (look: string): Ruin | null => RUINS[look] ?? null;

const COLD = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), HEATED: ReadonlySet<number> = new Set([MOVE.flame, MOVE.smoke, MOVE.spark]);
/** Was leuchtete, ist ohne Feuer nur noch dunkles, rußiges Glas */
function douse(g: THREE.BufferGeometry): boolean {
  const mat = g.getAttribute('aMat').clone(), col = g.getAttribute('aCol').clone(); let any = false;
  for (let i = 0; i < mat.count; i++) if (mat.getX(i) > 0.5) { const r = col.getX(i), q = col.getY(i), b = col.getZ(i), grey = (r + q + b) * 0.11 + 0.04; any = true; mat.setX(i, 0); col.setXYZ(i, grey + r * 0.2, grey + q * 0.2, grey + b * 0.22); }
  if (any) { g.setAttribute('aMat', mat); g.setAttribute('aCol', col); } return any;
}
/** Dasselbe Modell ohne Flammen, Funken, Rauch und Leuchten; ohne Feuer darin das Modell selbst */
export function unlit(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const had = COLD.get(g); if (had) return had; const move = g.getAttribute('aMove'), ix = g.index!, keep: number[] = []; for (let i = 0; i + 2 < ix.count; i += 3) if (!HEATED.has(Math.round(move.getX(ix.getX(i)) * 255))) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
  const out = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a); out.setIndex(keep); const dark = douse(out); if (!dark && keep.length === ix.count) { COLD.set(g, g); return g; }
  out.computeBoundingSphere(); out.boundingBox = g.boundingBox?.clone() ?? null; COLD.set(g, out); return out;
}
/** Kaltes Gegenstück eines Dings, das brennen kann; `null`, wenn nichts daran brennt */
export function coldModel(r: Rig, kind: string, v: number): THREE.BufferGeometry | null { const plain = propGeometry(kind, v, r.ctx.theme), cold = unlit(plain); if (cold === plain) return null; const g = propStages(cold, r.ctx.q.tier); r.spare.push(g); return g; }

/** Eine Seite Gitter, 1 m breit: Stäbe mit Spitzen zwischen zwei Querstangen */
ExtraDefs.i_grate = { n: 1, build(k: Kit) {
  const m = k.metal({ c: '#6d7382', edge: 0.9 }); for (const y of [0.22, 1.12]) k.add(box(1.04, 0.06, 0.05, 0.01).move(0, y, 0), m);
  for (let i = 0; i < 5; i++) k.add(lathe([[0.028, 0], [0.028, 1.28], [0.055, 1.32], [0.001, 1.5]], 6).move(-0.5 + i * 0.25, 0, 0), m);
} };
/** Schutthügel, der einen Brunnen füllt: oben im Ring und was daneben liegt */
ExtraDefs.i_buried = { n: 1, build(k: Kit) {
  const ash = k.stone({ c: '#8d8078', lo: '#4a4048', topAmt: 0 }); k.add(lathe([[0.74, 0.5], [0.72, 0.84], [0.56, 1.02], [0.3, 1.15], [0.001, 1.2]], 13).rough(0.05, 3, 5), ash);
  for (const [x, z, s, n] of [[0.95, 0.75, 0.34, 2], [-1.0, 0.6, 0.28, 3], [0.35, 1.15, 0.24, 4], [-0.45, 1.1, 0.3, 6]] as const) k.add(rock(s * 1.5, s * 0.62, s * 1.2, n, 1, 4).move(x, 0.03, z), ash);
  for (const [x, y, z, s, n] of [[0.28, 1.08, 0.22, 0.17, 7], [-0.3, 1.02, -0.1, 0.2, 8], [0.05, 1.14, -0.32, 0.13, 9]] as const) k.add(rock(s, s * 0.8, s, n, 1, 5).move(x, y, z), k.rock());
} };
/** Woraus eine Kurbel etwas herauszieht, das im Boden steckt: ein Hügel rund um den Fuß, aus Schnee, Sand oder Erde */
ExtraDefs.i_sunk = { n: 1, build(k: Kit) {
  const [c, lo] = k.t.id === 'frostcrown' ? ['#e9eef6', '#9fb0cc'] : ['lightsands', 'mistsea'].includes(k.t.id) ? ['#dab77a', '#94713f'] : ['#8a6a4a', '#4a3628'];
  k.add(lathe([[1.55, -0.05], [1.35, 0.14], [1.02, 0.34], [0.66, 0.5], [0.3, 0.44], [0.001, 0.4]], 16).rough(0.07, 3, 4), { c, lo, surf: 0, vary: 0.12, edge: 0.2 });
} };
/** Finns Holztiere auf Rollbrettern, so gebaut wie der Holzhund (`toy_dog`): 0 Bär, dem ein Ohr fehlt · 1 Ente. Nach vorn (+x), der Kamera zugewandt */
ExtraDefs.i_toy = { n: 2, build(k: Kit, v: number) {
  const B = k.wood({ c: '#7a5840', lo: '#3c2a24' }), W = k.wood(v ? { c: '#d8b25c', lo: '#7d5a2c', vary: 0.08 } : { c: '#a8713f', lo: '#553421', vary: 0.08 }), R = { c: '#4f8a94', lo: '#2c5560', vivid: true }, EYE = { c: '#2a2028', lo: '#2a2028', vary: 0, edge: 0 }, ball = (x: number, y: number, z: number, a: number, b: number, c: number, m: Parameters<Kit['add']>[1], n = 2) => k.add(ico(1, n).scale(a, b, c).move(x, y, z), m);
  k.add(box(0.98, 0.09, 0.5, 0.03).move(0, 0.15, 0), B); for (const x of [-0.34, 0.34]) for (const z of [-0.29, 0.29]) k.add(lathe([[0.14, -0.045], [0.15, 0], [0.14, 0.045], [0.001, 0.05]], 12, 0, false).rotX(Math.PI / 2).move(x, 0.14, z), R);
  if (v) { ball(-0.06, 0.48, 0, 0.44, 0.27, 0.26, W); k.add(box(0.3, 0.14, 0.2, 0.05).rotZ(-0.5).move(-0.46, 0.62, 0), W); k.add(tube([[0.24, 0.56, 0], [0.34, 0.78, 0]], [0.13, 0.11], 9), W); ball(0.4, 0.94, 0, 0.21, 0.2, 0.19, W); k.add(box(0.26, 0.07, 0.2, 0.03).move(0.66, 0.9, 0), { c: '#d9762c', lo: '#7c3c16', vary: 0.05 }); for (const s of [-1, 1]) { ball(-0.1, 0.52, s * 0.25, 0.24, 0.13, 0.05, B); ball(0.5, 1, s * 0.16, 0.03, 0.03, 0.03, EYE, 0); } return; }
  ball(-0.08, 0.56, 0, 0.42, 0.3, 0.27, W); for (const x of [-0.3, 0.16]) for (const z of [-0.14, 0.14]) k.add(box(0.19, 0.28, 0.17, 0.05).move(x, 0.31, z), W); ball(0.38, 0.82, 0, 0.25, 0.23, 0.23, W); ball(0.6, 0.76, 0, 0.13, 0.1, 0.12, { c: '#d3a878', lo: '#7b5a3c', vary: 0.05 }, 1); ball(0.72, 0.8, 0, 0.045, 0.04, 0.05, EYE, 1);
  for (const s of [-1, 1]) ball(0.54, 0.92, s * 0.13, 0.03, 0.03, 0.03, EYE, 0); ball(0.3, 1.04, 0.17, 0.055, 0.09, 0.085, B, 1); k.add(lathe([[0.2, -0.03], [0.22, 0], [0.2, 0.04]], 11, 0, false).rotZ(-0.9).move(0.18, 0.72, 0), R); ball(-0.5, 0.64, 0, 0.07, 0.07, 0.07, B, 1);
} };
/** Aufgestemmte Kellertür: Ihr Bauplan kommt zusammen mit der Tür (props/undercity) */
ExtraDefs.i_cellar_open = { n: 1, tall: true, build(k: Kit) { lateBuilds.i_cellar_open!(k); } };
/** Flaschenpost: bauchige Flasche, schräg im Sand, mit Korken und eingerolltem Brief */
ExtraDefs.i_bottle = { n: 1, build(k: Kit) {
  const glass = { c: '#5fa392', lo: '#25534f', vary: 0.1, edge: 0.8, gloss: 0.8, vivid: true }, t = (p: ReturnType<typeof box>) => p.rotZ(-0.42).move(-0.1, 0.02, 0);
  k.add(t(lathe([[0.16, 0], [0.24, 0.04], [0.26, 0.34], [0.2, 0.5], [0.085, 0.62], [0.08, 0.78], [0.11, 0.8], [0.11, 0.85], [0.07, 0.86]], 14)), glass); k.add(t(lathe([[0.075, 0.84], [0.085, 0.97], [0.001, 0.98]], 9)), k.wood({ c: '#b98a55' }));
  k.add(t(lathe([[0.27, 0.15], [0.275, 0.3]], 14, 0, false)), { c: '#f0e2c0', lo: '#a98e62', vary: 0.05 }); k.add(t(tube([[-0.09, 0.64, 0.02], [0.09, 0.64, 0.02], [0.14, 0.52, 0.16]], [0.018], 5)), { c: '#c9503c', lo: '#6c241e', vivid: true });
  k.add(lathe([[0.42, -0.02], [0.3, 0.06], [0.001, 0.09]], 12).rough(0.03, 4, 3).move(0.02, 0, 0), { c: '#d9bd86', lo: '#94713f', vary: 0.1, edge: 0.2 });
} };
/** Wilder Rosenstock im losen Erdhügel: verzweigte Ranken, Blätter, offene Blüten */
ExtraDefs.i_rose = { n: 1, build(k: Kit) {
  const stem = { c: '#5f7040', lo: '#2c3a20', vary: 0.15 }, leaf = { c: '#6f9a4c', lo: '#2f4f2a', vary: 0.25, edge: 0.3 }, petal = (i: number) => (i % 3 ? { c: '#e58aa6', lo: '#9a3f62', vary: 0.1, edge: 0.5, vivid: true } : { c: '#f6dfe2', lo: '#c98a9c', vary: 0.08, edge: 0.5, vivid: true });
  k.add(lathe([[0.62, -0.03], [0.5, 0.1], [0.24, 0.2], [0.001, 0.22]], 12).rough(0.05, 4, 5), k.rock({ c: '#7a5a42', lo: '#3c281f' }));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2, far = 0.34 + 0.24 * ((i * 0.618) % 1), h = 0.85 + 0.55 * ((i * 0.381) % 1), x = Math.sin(a) * far, z = Math.cos(a) * far; k.add(tube([[x * 0.12, 0.1, z * 0.12], [x * 0.5, h * 0.55, z * 0.5], [x, h, z]], [0.04, 0.03, 0.016], 5), stem);
    for (let j = 0; j < 5; j++) { const t = 0.35 + j * 0.14, b = a + j * 2.1, r = far * t; k.add(ico(0.13, 0).scale(1, 0.32, 0.62).rotY(b).rotZ(0.4).move(Math.sin(a) * r + Math.sin(b) * 0.12, h * t, Math.cos(a) * r + Math.cos(b) * 0.12), leaf); }
    const P = petal(i); k.add(ico(0.075, 1).move(x, h + 0.05, z), { ...P, c: P.lo }); for (let j = 0; j < 5; j++) { const b = j * 1.257 + i; k.add(ico(0.085, 0).scale(1, 0.45, 0.8).rotY(b).move(x + Math.sin(b) * 0.085, h + 0.03, z + Math.cos(b) * 0.085), P); }
  }
} };
/** Feuer im Ofenloch: Diese Modelle kennen nur den kalten Ofen. Höhe und Tiefe der Öffnung, Breite des Feuers, m */
const MOUTH: Partial<Record<string, readonly [y: number, z: number, wide: number]>> = { bath_stove: [0.44, 0.66, 0.62], hearth: [0.14, 0.22, 1] };
ExtraDefs.i_oven_fire = { n: 1, build(k: Kit) {
  for (const [x, y, z, s, n] of [[-0.3, 0.05, 0, 0.17, 2], [0.02, 0.07, 0.06, 0.2, 3], [0.32, 0.05, 0, 0.17, 4], [-0.14, 0.15, -0.04, 0.14, 5], [0.18, 0.16, -0.04, 0.14, 6]] as const) k.add(rock(s, s * 0.7, s, n, 1, 4).move(x, y, z), k.glow(n % 2 ? '#ff8a2c' : '#e2501c', 0.8, { flicker: true }));
  for (const [x, s] of [[-0.24, 0.42], [0.04, 0.6], [0.28, 0.4]] as const) k.flame(x, 0.16, 0.04, s);
} };
export function ovenFire(r: Rig, look: string, size: number): ((q: Interactable, dt: number) => void) | null {
  const m = MOUTH[look]; if (!m) return null; const p = r.part('i_oven_fire', 0, r.solid()); p.castShadow = false; p.position.set(0, m[0] * size, m[1] * size); let k = -1;
  return (q, dt) => { const want = q.state >= 2 ? 1 : 0; k = k < 0 ? want : damp(k, want, 4, dt); p.visible = k > 0.03; p.scale.setScalar(size * m[2] * (0.3 + 0.7 * k)); };
}
/** Erde und Grassoden auf dem Rauchloch eines zugedeckten Meilers */
ExtraDefs.i_kiln_cap = { n: 1, build(k: Kit) { k.add(lathe([[0.52, -0.16], [0.5, 0.02], [0.36, 0.14], [0.16, 0.2], [0.001, 0.21]], 12).rough(0.05, 3, 7), { c: '#6b5138', lo: '#35261c', vary: 0.2, edge: 0.3 }); for (const [x, z, n] of [[0.24, 0.1, 2], [-0.2, 0.18, 3], [0.02, -0.26, 5]] as const) k.add(rock(0.13, 0.07, 0.11, n, 1, 4).move(x, 0.13, z), k.stone()); } };
/** Der Deckel liegt auf, sobald der Meiler zugedeckt ist; er sitzt auf dem höchsten Ring des Modells */
export function capped(r: Rig, g: THREE.BufferGeometry, size: number): (q: Interactable, dt: number) => void {
  const b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), at = g.getAttribute('position'), top = b.max.y * 0.94; let x = 0, z = 0, n = 0; for (let i = 0; i < at.count; i++) if (at.getY(i) > top) { x += at.getX(i); z += at.getZ(i); n++; }
  const p = r.part('i_kiln_cap', 0, r.solid()); p.position.set((x / Math.max(1, n)) * size, 0, (z / Math.max(1, n)) * size); let k = -1; return (q, dt) => { const want = q.state >= 2 ? 1 : 0; k = k < 0 ? want : damp(k, want, 6, dt); p.visible = k > 0.02; p.scale.setScalar(size * (0.5 + 0.5 * k)); p.position.y = top * size + 0.9 * (1 - k); };
}
/** Der Hügel fällt zusammen, sobald es oben ist, und bleibt als flacher Rest */
export function sunk(r: Rig, size: number): (q: Interactable, dt: number) => void {
  const p = r.part('i_sunk', 0, r.solid()); let k = -1; return (q, dt) => { const want = q.data?.high ? 1 : 0.3; k = k < 0 ? want : damp(k, want, 3, dt); p.scale.set(size * (1.25 - 0.25 * k), size * k, size * (1.25 - 0.25 * k)); };
}
/** Der Hügel sinkt, während man gräbt, und ist danach weg */
export function buried(r: Rig, size: number): (q: Interactable, dt: number) => void {
  const p = r.part('i_buried', 0, r.solid()); let k = -1; return (q, dt) => { const want = q.state >= 2 ? 0 : 1 - 0.5 * q.progress; k = k < 0 ? want : damp(k, want, 5, dt); p.visible = k > 0.03; p.scale.set(size * (0.6 + 0.4 * k), size * (0.35 + 0.65 * k), size * (0.6 + 0.4 * k)); p.position.y = -0.75 * size * (1 - k); };
}
/** Was ein Ziel versperrt, solange sein Ablauf läuft (`data.wait`): ein Gitter rundum, das danach im Boden versinkt, oder heißer Dampf, der verfliegt */
export function cover(r: Rig, i: Interactable, g: THREE.BufferGeometry, size: number): (q: Interactable, dt: number, t: number) => void {
  const b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), hx = Math.max(0.6, Math.max(-b.min.x, b.max.x) * size + 0.28), hz = Math.max(0.6, Math.max(-b.min.z, b.max.z) * size + 0.28); let k = -1; const ease = (q: Interactable, dt: number) => (k = k < 0 ? (q.data?.wait ? 1 : 0) : damp(k, q.data?.wait ? 1 : 0, 2.6, dt));
  if (i.data.cover === 'steam') { const puffs = [[-0.5, 0.25, 0], [0.5, 0.2, 2], [0, 0.45, 4]].map(([x, z, s]) => ({ s: s!, ...r.fx('flame', '#f2f5f4', '#a9bcc2', 1.3, 2, 0.1, z! * hz) , x: x! * hx })); return (q, dt, t) => { ease(q, dt); for (const p of puffs) { p.q.visible = k > 0.03; p.q.position.x = p.x; p.f.k.x = 0.5 * k; p.q.scale.set(2, (1.7 + 0.35 * Math.sin(t * 1.9 + p.s)) * (0.25 + 0.75 * k), 1); } }; }
  const m = r.solid({ tall: true }), box4 = new THREE.Group(); r.root.add(box4); for (const [x, z, rot, w] of [[0, -hz, 0, hx], [0, hz, 0, hx], [-hx, 0, Math.PI / 2, hz], [hx, 0, Math.PI / 2, hz]] as const) { const p = r.part('i_grate', 0, m, box4); p.position.set(x, 0, z); p.rotation.y = rot; p.scale.x = w * 2; }
  return (q, dt) => { ease(q, dt); box4.visible = k > 0.02; box4.position.y = -1.55 * (1 - k); };
}
