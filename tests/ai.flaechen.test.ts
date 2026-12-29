/** Die Warnfläche ist ein Versprechen: Außerhalb trifft nichts, bis an ihre Spitze trifft es wirklich, und niemand wird ohne Ansage getroffen. */
import { describe, expect, it } from 'vitest';
import { shapeHits } from '../src/sim/combat/actions';
import { ATTACKS, defOf, stage } from './ai.flaechen.kit';

/** Spielraum in m: ein Bild Weg der schnellsten Läufer */ const EDGE = 0.12;
/** so weit darf die Spitze der Fläche höchstens über den letzten Treffer hinausragen */ const TIP = 0.4;
/** Fächer zeigen nur die Richtung; die Geschosse fliegen sichtbar weiter */ const fans = (shape: { k: string }) => shape.k === 'cone';
const name = (a: { id: string; phase: number }) => `${a.id}${a.phase > 1 ? ' P2' : ''}`, drawn = ATTACKS.filter((a) => { const d = defOf(a); return d.telegraph || (d.telegraph !== null && d.hits?.length); });

describe('Warnfläche und Trefferfläche', () => {
  it.each(drawn.map((a) => [name(a), a] as const))('%s trifft nicht neben der Fläche und bis an ihre Spitze', (_n, a) => {
    const s = stage(a), beside: string[] = [], covered = (x: number, z: number, r: number) => s.list.some((q) => shapeHits(q.shape, 0, q.ahead, 0, x, z, r));
    for (let x = 0; x < 7.5; x += 0.5) for (let z = -4; z < 16; z += 0.5) {
      if (Math.hypot(x, z) < s.near || Math.hypot(x, z - 9) > 15 || covered(x, z, s.r + EDGE) || !covered(x, z, s.r + 1.1)) continue;
      const o = s.at(x, z); if (o.hit >= 0 && o.warned < 0 && !(o.by === 'geschoss' && s.list.some((q) => fans(q.shape))) && z > 0) beside.push(`${x}/${z} ${o.by}`);
    }
    expect(beside).toEqual([]);
    const lane = s.list.find((q) => q.shape.k === 'rect'); if (!lane || lane.shape.k !== 'rect' || lane.shape.l + lane.ahead > 15.5) return;
    const o = s.at(0, lane.ahead + lane.shape.l + s.r - TIP); expect(o.hit, 'die Spitze der Bahn trifft').toBeGreaterThanOrEqual(0);
  });
  // Gegenrichtung: Wo die Bahn eines Sprungs rot ist, trifft er auch, seitlich in der Mitte ebenso wie an der Landung
  it.each(drawn.filter((a) => { const d = defOf(a); return d.lunge && d.telegraph?.k === 'rect' && d.hits?.length; }).map((a) => [name(a), a] as const))('%s trifft auf der ganzen gezeigten Bahn', (_n, a) => {
    const s = stage(a), lane = s.list[0]!.shape as { l: number; w: number }, empty: string[] = [];
    for (let z = 1; z <= lane.l - 0.3; z += 0.5) for (const x of [0, lane.w / 4, lane.w / 2]) if (Math.hypot(x, z) >= s.near && s.at(x, z).hit < 0) empty.push(`${x}/${z}`);
    expect(empty).toEqual([]);
  });
  it.each(ATTACKS.map((a) => [name(a), a] as const))('%s sagt sich rechtzeitig an', (_n, a) => {
    const s = stage(a); for (const [x, z] of [[0, 2.2], [1.5, 2.5], [0, 4], [2.5, 4], [0, 7], [4, 6]] as const) {
      const o = s.at(x, z, true); if (o.hit < 0) continue;
      // Geschosse sind selbst zu sehen, Sog und Lied an der Gestik: Dort zählt das Ausholen
      const since = o.warned >= 0 ? o.hit - o.warned : o.by === 'fläche' ? 0 : o.hit; expect(since, `${x}/${z} ${o.by}`).toBeGreaterThanOrEqual(o.warned >= 0 ? 0.43 : 0.72);
    }
  });
});
