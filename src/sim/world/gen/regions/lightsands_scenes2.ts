/** Wüste am Leuchtturm: das Umfeld der Arena und die Mulden neben der Straße in freien Expeditionen. Vorn (+z) liegt die Raummitte. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { dist } from '../../../../core/math';
import type { MapCanvas } from '../canvas';
import type { RoomCtx, Stage } from '../stage';
import { bayList } from './lightsands_scenes';

type Scene = (s: Stage) => void;
/** Am Fuß des Turms. Hinten eine Freitreppe zwischen zwei sitzenden Königen, links die blinden Spiegel, die Nesrin aussortiert hat, rechts ihr kleiner Haushalt; vorn bricht der Platz ab, und dahinter liegt die ganze Wüste. In der Arena selbst steht nichts. */
export function forecourt(x: RoomCtx) {
  const { c, room: r } = x, s = x.mid(Math.PI / 4), out = (a: number) => x.exits.some((e) => exact.cos(e - Math.PI / 4 - a) > 0.93), glass = c.interactables.filter((i) => i.kind === 'stand_mirror');
  /** Ding am Rand: Winkel im Bild (0 = vorn, π = hinten), Abstand von der Kante */
  const at = (kind: PropKind, a: number, off: number, scale = 1, variant?: number, turn = 0) => {
    if (out(a)) return; const d = r.r + off, lx = exact.sin(a) * d, lz = exact.cos(a) * d, q = s.w(lx, lz); if (glass.some((i) => dist(i.x, i.z, q.x, q.z) < 3.2)) return;
    s.put(kind, lx, lz, a + Math.PI + turn, { scale, inSolid: true, tall: true, onLane: true, ...(variant === undefined ? {} : { variant }) });
  };
  const B = Math.PI;
  for (const k of [-1, 1]) { at('statue_giant', B + k * 0.36, 2.2, 0.95, k > 0 ? 0 : 1); at('brass_lamp', B + k * 0.17, -0.5, 1.5, 0); at('pillar', B + k * 0.6, 0.6, 1.25, 0); at('pillar', B + k * 0.8, 0.6, 1.25, 1); at('urn', B + k * 0.7, -0.5, 1.5); at('obelisk', B + k * 1.02, 1.6, 1.3, k > 0 ? 0 : 2); }
  // Links: Spiegel, die nichts mehr taugen
  for (const [a, off, scale, v] of [[-1.98, 0.8, 1.8, 1], [-1.78, 1.6, 1.5, 2], [-1.52, 0.6, 1.7, 0], [-1.34, 1.6, 1.4, 2]] as const) at('blind_mirror', a, off, scale, v, 0.2); at('gearwork', -1.16, 1.4, 1.1, 1);
  // Rechts: Wäsche, Tee und ein Stuhl mit Blick aufs Licht
  at('cloth_line', 1.98, 1, 1.15, 0); at('cloth_line', 1.72, 1.2, 1.15, 2); at('table', 1.52, 0.4, 1.1, 1); at('garden_bench', 1.36, 0.5, 1.1, 0); at('urn', 1.24, 0.2, 1.4); at('brass_lamp', 1.14, 0, 1.3, 0);
  // Vorn: Reste der Brüstung über dem Abbruch
  for (const [a, v] of [[-0.9, 0], [-0.62, 1], [-0.3, 0], [0.3, 1], [0.62, 0], [0.9, 1]] as const) at(v ? 'pillar_broken' : 'bridge_rail', a, 0.3, v ? 1.1 : 1, 0);
}
/** Mulde neben der Straße: Rest eines Lagers, Gerippe, Stein oder toter Baum */
export function dressBays(c: MapCanvas, stage: (x: number, z: number, rot: number) => Stage) {
  const list: Scene[] = c.rng.shuffle([(s) => { s.put('dune_tent', 0, -1, 0.2); s.put('bones', 1.6, 0.8); s.put('urn', -1.7, 0.4); }, (s) => { s.put('giant_ribs', 0, -0.6, 0.4, { scale: 0.75 }); s.put('bones', 1.9, 1); }, (s) => { s.put('blind_mirror', 0, -1.6, 0, { scale: 1.3 }); s.put('rubble', 1.5, -0.8, 0, { scale: 0.8 }); s.put('brass_lamp', -1.4, -1); }, (s) => { s.put('dead_palm', -1, -1.4, 0, { scale: 1.2 }); s.put('dead_palm', 1.3, -1.8, 0, { scale: 0.9 }); s.put('stump', 0.8, 0.2); s.put('rock', -2, 0.5); }, (s) => { s.put('cart', 0, -1, 0.7); s.put('crate', 1.8, -0.2, 0.3); s.put('urn', -1.7, 0.2); }, (s) => { s.put('obelisk', 0, -1.4, 0, { scale: 1.1 }); s.put('urn', -1.1, -0.4); s.put('candles', 0.8, -0.3); }, (s) => { s.put('boat_wreck', 0, -0.8, 0.8, { scale: 0.85 }); s.put('mooring', 2, 0.6); }, (s) => { for (const i of [-1, 0, 1]) s.put('gravestone', i * 1.4, -1.2, i * 0.1); s.put('brass_lamp', 1.6, 0.2, 0, { scale: 0.8 }); }]);
  bayList(c).forEach((b, i) => list[i % list.length]!(stage(b.x, b.z, b.rot)));
}
