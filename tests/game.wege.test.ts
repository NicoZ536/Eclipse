/** Verfolger eigener Spiele finden um Hindernisse herum, laufen bei freier Bahn geradeaus und stecken nie in einer Wand. */
import { describe, expect, it } from 'vitest';
import { type Body, OwnWorld } from '../src/pack/game/world';
import { type Box, Ways, clear } from '../src/pack/game/ways';
import { shape } from '../src/pack/shape/game';
import { templateById } from '../src/pack/shape/game/templates';

/** Setzt einen Körper ohne Umweg über das Spielfeld */ const put = (w: OwnWorld, o: Partial<Body>): Body => (w as unknown as { make(o: Partial<Body>): Body }).make(o);

type Wall = [x: number, z: number, w: number, d: number];
/** Leere Wiese mit diesen Wänden, Figur auf `hero`, ein Schleim auf `foe` */
function scene(hero: [number, number], foe: [number, number], walls: Wall[]) {
  const g = structuredClone(templateById('action')!.make('Probe').game), w = new OwnWorld(shape.check(g), 1, 7), all = w.state.actors as Body[]; for (const b of all) if (b.player < 0) { b.dead = true; b.x = 900; }
  const me = w.heroes[0]!; me.x = hero[0]; me.z = hero[1];
  const made = walls.map(([x, z, ww, d]) => put(w, { thing: 'probe_wand', x, y: 0, z, w: ww, h: 2, d }));
  const f = put(w, { thing: 'probe_schleim', x: foe[0], y: 0, z: foe[1], w: 1, h: 0.8, d: 1, solid: false, team: 'foes', maxHp: 40, hp: 40, falls: true, move: { kind: 'chase', speed: 2.4, by: [0, 0, 0], range: 30, path: '' } });
  const near = () => Math.hypot(f.x - me.x, f.z - me.z), inside = () => made.some((o) => Math.abs(o.x - f.x) < (o.w + f.w) / 2 - 0.01 && Math.abs(o.z - f.z) < (o.d + f.d) / 2 - 0.01);
  /** Schritte bis zur Berührung; −1 = nie */ const run = (max: number) => { for (let n = 0; n < max; n++) { if (near() < 1.05) return n; w.step(); expect(inside(), `Schritt ${n}`).toBe(false); } return -1; }; return { w, f, me, run };
}

describe('Wege der Verfolger', () => {
  it('freie Bahn: geradeaus', () => { const s = scene([0, 0], [6, 0], []); const n = s.run(600); expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(170); expect(Math.abs(s.f.z)).toBeLessThan(0.01); });
  it('ein Baum genau dazwischen hält ihn nicht auf', () => { expect(scene([0, 0], [6, 0], [[3, 0, 1.4, 1.4]]).run(600)).toBeGreaterThan(0); });
  it('aus einer nach vorn geschlossenen Nische findet er hinten heraus', () => { expect(scene([-5, 0], [3, 0], [[1, 0, 0.5, 6], [3, 3, 4, 0.5], [3, -3, 4, 0.5]]).run(1500)).toBeGreaterThan(0); });
  it('durch die Tür in einer langen Wand, auch wenn sie abseits liegt', () => { expect(scene([-4, -4], [4, -4], [[0, -6, 0.5, 16], [0, 9, 0.5, 8]]).run(2400)).toBeGreaterThan(0); });
  it('steht die Figur dicht an der anderen Seite der Wand, läuft er herum statt gegen die Wand', () => { const s = scene([-0.7, 0], [2, 0], [[0, 0, 0.4, 8]]); expect(s.run(1200)).toBeGreaterThan(0); expect(s.f.x).toBeLessThan(0.3); });
  it('ringsum zu: Er bleibt davor, ohne Fehler und ohne durch die Wand zu kommen', () => { const s = scene([0, 0], [6, 0], [[2, 0, 0.5, 4.5], [-2, 0, 0.5, 4.5], [0, 2, 4.5, 0.5], [0, -2, 4.5, 0.5]]); expect(s.run(900)).toBe(-1); });
  it('gleiche Lage, gleicher Weg', () => { const go = () => { const s = scene([-4, -4], [4, -4], [[0, -6, 0.5, 16], [0, 9, 0.5, 8]]); s.run(700); return [s.f.x, s.f.z]; }; expect(go()).toEqual(go()); });
  it('eine niedrige Stufe ist kein Hindernis', () => { const w = new Ways(), box = (x: number, h: number): Box => ({ x, y: 0, z: 0, w: 1, h, d: 1 }), b = { ...box(4, 1), id: 1 }, t = { ...box(0, 1), id: 2 }; expect(w.next(b, t, () => [box(2, 0.3)], { w: 40, d: 40 }, 0, 0.36)).toBeNull(); expect(w.next(b, t, () => [box(2, 1)], { w: 40, d: 40 }, 1, 0.36)).not.toBeNull(); });
  it('`clear` misst die ganze Breite des Körpers', () => { const o: Box = { x: 0, y: 0, z: 1, w: 1, h: 1, d: 1 }; expect(clear({ w: 0.8, d: 0.8 }, { x: -3, z: 0 }, { x: 3, z: 0 }, [o])).toBe(true); expect(clear({ w: 1.2, d: 1.2 }, { x: -3, z: 0 }, { x: 3, z: 0 }, [o])).toBe(false); });
  it('fünfzig Verfolger in einem Wald bleiben bezahlbar', () => {
    const walls: Wall[] = []; for (let i = 0; i < 80; i++) walls.push([((i * 7) % 23) - 11, ((i * 5) % 17) - 8, 0.8, 0.8]); const free = walls.filter(([x, z]) => Math.hypot(x, z) > 2 && Math.hypot(x - 11.5, z) > 2), s = scene([0, 0], [11.5, 0], free);
    const { id: _, ...same } = s.f; for (let i = 0; i < 49; i++) put(s.w, { ...same, move: { ...same.move } }); const t = performance.now(); for (let n = 0; n < 300; n++) s.w.step(); expect((performance.now() - t) / 300).toBeLessThan(8);
  });
});
