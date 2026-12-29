/**
 * Heimatbasis: was mit den Kapiteln einzieht. Jede Stufe zeigt, wen und was das Kapitel gebracht hat:
 * 1 Holzfäller und Fuhrleute, 2 Maurer und eine Familie aus Valtheris, 3 Fischer, Pilger und ein Zeichner, 4 Schmied, Bote und Laternen aus Glutglas,
 * 5 die Sonne ist frei (`MapSpec.dawn`): Tageslicht und die Neuerungen aus hub_dress `furnishDay`, dazu Musik, Gäste und Wimpel um die Festtafel.
 * Jeder Betrachter sieht seinen eigenen Stand. Darum gilt für alles hier: nur Bild, nie ein Körper. Bodenständiges steht auf Plätzen, die auf jeder Stufe
 * belegt sind (`LOTS`, `SWAPS`) oder die niemand betritt; über Wegen hängen nur Leinen. tests/world.hub.life.test.ts prüft das.
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { LevelMap, LightPlacement, PropPlacement } from '../../../contracts/sim';
import { TAU } from '../../../core/math';
import { F, at, type XZ } from './hub_sites';

type Life = 1 | 2 | 3 | 4 | 5;
/** [Art, rechts, vorn, Drehung, Größe, Spielart] um die Platzmitte */
type Item = readonly [PropKind, number, number, number?, number?, number?];
/** Fester Bauplatz: Sein Körper steht immer da, das Bild wechselt mit den Kapiteln. */
interface Lot { pos: XZ; r: number; /** Bild je Stufe; es gilt das letzte erreichte */ view: Partial<Record<0 | Life, readonly Item[]>> }
const LOTS: readonly Lot[] = [
  // Auf der Zeltwiese, hinter der späteren Festtafel: Bruchholz, dann der Vorrat der Holzfäller
  { pos: [13.2, 6.6], r: 1.2, view: { 0: [['stump', -0.7, -0.6, 0, 0.7], ['log', 0.1, 0.75, 0.1, 0.7, 0], ['rubble', 0.7, -0.5, 1, 0.65]], 1: [['woodpile', -0.15, -0.3, 0.75, 1.05, 1]] } },
  // Zwischen Schmiede und Gasse: Schutt der Hofmauer, dann die Baustelle der Maurer
  { pos: [12, -11.7], r: 1.2, view: { 0: [['rubble', -0.6, 0.3, 0, 1], ['pillar_broken', 0.5, -0.4, 0.6, 0.7, 3], ['rubble', 0.7, 0.8, 2, 0.8], ['rubble', -0.65, -0.8, 1, 0.8]], 2: [['blocks', -0.2, 0.1, 0.5, 1.15]] } },
  // Am Weiher: Steine, dann die Kerzen der Pilger
  { pos: [-12.6, 10.4], r: 1.1, view: { 0: [['rock', -0.4, -0.15, 0, 1.05], ['rock', 0.8, 0.6, 1, 0.75]], 3: [['candles', -0.7, 0.4], ['candles', 0.7, 0.5, 1], ['urn', -0.6, -0.5]] } },
  // Vor dem Platz: ein Stumpf, dann Mehl und Brot der Fuhrleute
  { pos: [4, 14.3], r: 0.85, view: { 0: [['stump', 0, 0, 0, 1.45]], 1: [['sacks', 0, 0, 0.6, 1.05]] } },
  // An der Klippenlinde: ein umgestürzter Stamm, dann das Zelt der Familie
  { pos: [31.6, 12.6], r: 1.45, view: { 0: [['log', 0, 0.45, 0.1, 0.8, 1], ['log', 0.1, -0.5, -0.1, 0.8, 0], ['rock', 0.9, -1.5, 0, 0.8], ['rock', -0.8, -1.5, 0, 0.8], ['rock', 0.3, 1.45, 0, 0.9]], 2: [['tent', 0, 0, -0.6, 0.85, 1]] } },
];
/** Tauscht das Bild vorhandener fester Stücke. [ab, bis, Ort, bisherige Art, neue Art, Drehung, Größe]; `null` = eine Figur steht dort. */
const SWAPS: readonly (readonly [Life, Life, XZ, PropKind, PropKind | null, number?, number?])[] = [
  [1, 5, [7.35, -7.4], 'crate', 'sacks', 0.6, 0.9], [2, 5, [0.4, -11.3], 'crate', 'blocks', 0.3, 0.85], [3, 5, [-2.6, 23.2], 'barrel', 'nets', 0.5, 0.95], [3, 5, [-3.1, 24.4], 'crate', 'stump', 0, 0.95],
  [3, 5, [-16.8, 4.4], 'crate', 'easel', 0.9, 1], [2, 5, [12.17, -0.85], 'crate', null], [4, 5, [0.4, -22.1], 'crate', null], [4, 5, [11, -0.38], 'crate', null], [1, 5, [-9.06, 5.88], 'crate', null],
  [5, 5, [11.8, 10], 'table', 'feast', 0, 1], [5, 5, [15.6, 10], 'table', 'feast', 0, 1], [5, 5, [-1.13, 10.74], 'table', 'feast', 0, 1], [5, 5, [24.2, 7.9], 'table', 'feast', 0.5, 0.95],
];
/** Leinen über Wegen und Wiesen: [ab, Art, Ort, Drehung]. Nur ihre dünnen Pfosten stehen am Boden, dort, wo niemand läuft. */
const LINES: readonly (readonly [Life, PropKind, XZ, number])[] = [
  [1, 'lamp_line', [8.9, -8.9], 0.79], [2, 'lamp_line', [-8.7, -1.9], 1.4], [2, 'laundry', [35.2, 11.8], 0.75], [3, 'lamp_line', [-6.4, 13], 0.6], [4, 'lamp_line', [17.6, 1.7], 0.1], [4, 'lamp_line', [2.4, -21.6], 0.1], [4, 'lamp_line', [20.5, -3.2], 0.1],
  [5, 'bunting', [3.6, -11], 0.25], [5, 'bunting', [-10.6, 4.4], 1.9], [5, 'bunting', [12.2, -4.6], 1.45], [5, 'bunting', [-9.6, -9.6], 0.79], [5, 'bunting', [13.7, 10.1], 0.1],
];
/** Auf dem Wasser und in unzugänglichem Gelände */
const AFAR: readonly (readonly [0 | Life, PropKind, XZ, number, number?])[] = [[0, 'rock', [-5.7, -14.9], 0.4, 0.8], [3, 'barrel', [-15.8, 4.95], 0, 0.85], [3, 'boat', [3.6, 31], 0.9], [3, 'boat', [-4.4, 29.5], -0.5, 0.9], [1, 'woodpile', [15.5, -27.2], -0.3], [2, 'blocks', [27.5, -14.6], 0.4],
  // Bewohnte Rückseiten: Hinter Gasse, Schmiede und Halle entstehen Häuser der Zugezogenen
  [2, 'farmhouse', [23.6, -19.6], 0.4, 0.75], [3, 'smoke_hut', [34.6, -13.6], 0.2, 0.9], [4, 'farmhouse', [-33.5, 9.6], 1, 0.75]];
/** Leute: [ab, bis, Modell, Ort, Blick als Winkel oder zum Feuer]. Sie sitzen auf Stämmen oder stehen auf belegten Plätzen. */
const FOLK: readonly (readonly [Life, Life, string, XZ, number?])[] = [
  [1, 5, 'woodcutter_sit', [4.37, -2.22]], [1, 5, 'woodcutter2', [14, 7.4], 0.4], [1, 5, 'woodcutter_trader', [-9.06, 5.88], 1.6],
  [2, 5, 'woodcutter1_sit', [-2, 4.48]], [2, 5, 'woodcutter_mason', [12.9, -11.1], -1.2], [2, 5, 'woodcutter_mason1', [12.17, -0.85], -1.4],
  [3, 5, 'woodcutter_fisher_sit', [-3.1, 24.5], 0.5], [3, 5, 'woodcutter_painter_sit', [-18, 4.5], 1.5], [3, 5, 'woodcutter_pilgrim', [-12.6, 10.5], -2.2],
  [4, 5, 'woodcutter_smith', [0.6, -21.9], 1.1], [4, 5, 'woodcutter_courier1', [11, -0.38], -1.5],
  [5, 5, 'woodcutter_minstrel_sit', [11.4, 8.3], 0.2], [5, 5, 'woodcutter_minstrel2_sit', [15.5, 7.9], -0.1], [5, 5, 'woodcutter_sit', [11.6, 11.9], Math.PI], [5, 5, 'woodcutter1_sit', [15.8, 11.9], Math.PI],
];
/** Rundlauf der Kinder am Rand des Platzes */
const RUN = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, r = 7.35 + exact.sin(a * 2) * 0.3; return at(exact.sin(a) * r, exact.cos(a) * r); });

const prop = (kind: PropKind, x: number, z: number, rot: number, scale = 1, variant = 0): PropPlacement => ({ kind, x, z, rot, scale, variant, collide: 0 });
/** Körper der Bauplätze, auf jeder Stufe gleich */
export const lotBodies = (): PropPlacement[] => LOTS.map((l) => { const p = at(...l.pos); /* Krug: hat keine eigene Form, der Halbmesser gilt */ return { ...prop('urn', p.x, p.z, 0), collide: l.r, hidden: true as const }; });

/** Feste Stücke, an deren Stelle später etwas anderes oder jemand steht: Ihr Körper bleibt genau dort */
export const stands = () => SWAPS.map((s) => at(...s[2]));
/** Plätze, die irgendwann jemand oder etwas einnimmt: Dort steht auf keiner Stufe ein fester Körper */
export const seats = (): { x: number; z: number; r: number }[] => [...LOTS.map((l) => ({ ...at(...l.pos), r: l.r })), ...FOLK.filter(([, , model, pos]) => !model.endsWith('_sit') && !SWAPS.some((s) => !s[4] && exact.hypot(s[2][0] - pos[0], s[2][1] - pos[1]) < 1) && !LOTS.some((l) => exact.hypot(l.pos[0] - pos[0], l.pos[1] - pos[1]) < 1.6)).map((f) => ({ ...at(...f[3]), r: 0.35 }))];

export function enliven(m: LevelMap, life: number) {
  m.life = life; const lights: LightPlacement[] = [], lamp = (x: number, z: number, y: number, k = 1) => lights.push({ x, z, y, color: '#ffb45e', intensity: 9 * k, range: 8 * Math.sqrt(k), flicker: 0.08 });
  // Wo ein Bauplatz, eine Leine oder ein Mensch steht, weicht der Bewuchs
  const clear = [...LOTS.map((l) => ({ ...at(...l.pos), r: l.r + 0.3 })), ...FOLK.filter((f) => life >= f[0]).map((f) => ({ ...at(...f[3]), r: 0.7 }))];
  m.props = m.props.filter((p) => !/^(fern|bush|vines)$/.test(p.kind) || !clear.some((c) => exact.hypot(c.x - p.x, c.z - p.z) < c.r + 0.3 * p.scale));
  for (const l of LOTS) {
    const o = at(...l.pos), stage = Math.max(...Object.keys(l.view).map(Number).filter((n) => n <= life)) as 0 | Life;
    for (const [kind, x, z, rot = 0, scale = 1, variant = 0] of l.view[stage]!) { m.props.push(prop(kind, o.x + x, o.z + z, rot, scale, variant)); if (kind === 'candles' || kind === 'feast') lamp(o.x + x, o.z + z, 1, 0.6); }
  }
  for (const [from, to, pos, was, now, rot = 0, scale = 1] of SWAPS) {
    if (life < from || life > to) continue; const o = at(...pos), off = (p: PropPlacement) => exact.hypot(p.x - o.x, p.z - o.z);
    if (!now) m.props = m.props.filter((p) => !(p.soft && !p.hidden && off(p) < 0.8)); // wo jemand steht, liegt auch auf den ärmeren Stufen nichts
    const i = m.props.findIndex((p) => p.kind === was && !p.hidden && off(p) < 0.6); if (i < 0) continue;
    const old = m.props[i]!; if (!old.soft && old.collide > 0) m.props[i] = { ...old, hidden: true, variant: old.body ?? old.variant }; else m.props.splice(i, 1); if (now) m.props.push(prop(now, old.x, old.z, rot, scale)); if (now === 'feast') lamp(old.x, old.z, 1.2, 0.7);
  }
  for (const [from, kind, pos, rot] of LINES) if (life >= from) { const o = at(...pos); m.props.push(prop(kind, o.x, o.z, rot)); if (kind === 'lamp_line') lamp(o.x, o.z, 2.7, 1.3); }
  for (const [from, kind, pos, rot, scale] of AFAR) if (life >= from) { const o = at(...pos); m.props.push(prop(kind, o.x, o.z, rot, scale)); }
  const folk: NonNullable<LevelMap['folk']> = FOLK.filter(([a, b]) => life >= a && life <= b).map(([, , model, pos, rot]) => { const o = at(...pos), turn = rot ?? exact.atan2(F.x - o.x, F.z - o.z), edge = model.endsWith('_sit') ? 0.36 : 0; /* Wer sitzt, sitzt auf der Kante */ return { model, x: o.x + exact.sin(turn) * edge, z: o.z + exact.cos(turn) * edge, rot: turn }; });
  if (life >= 2) for (const [i, model] of ['kid', 'kid1'].entries()) folk.push({ model, ...RUN[0]!, rot: 0, path: RUN, lag: i * 1.7 });
  m.lights.push(...lights); if (folk.length) m.folk = folk;
}
/** Nur für Tests: Pfosten der Leinen */
export const linePosts = (life: number) => LINES.filter(([from]) => life >= from).flatMap(([, kind, pos, rot]) => { const o = at(...pos), h = kind === 'laundry' ? 2.1 : 3.4; return [-1, 1].map((s) => ({ kind, x: o.x + exact.cos(rot) * h * s, z: o.z - exact.sin(rot) * h * s })); });
