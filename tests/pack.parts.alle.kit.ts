/**
 * Rechenlauf über alle Figuren und Bewegungen: Unveränderte Teile lassen jedes Bild gleich, gelöste und wieder gegriffene springen nirgends (Grenze 1 mm und 0,1 Grad).
 * Aufgeteilt in acht Dateien, damit sie nebeneinander laufen.
 */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { Motion } from '../src/pack/motion/clips';
import { movesOf } from '../src/pack/motion/moves';
import { apart, copyOf, ofMatrix, under } from '../src/pack/motion/parts/frame';
import { CARRY_LOOK } from '../src/pack/motion/parts/looks';
import { partsOf } from '../src/pack/motion/parts/find';
import { Subject } from '../src/pack/motion/subject';
import { blankClip } from '../src/pack/shape/clips';
import { type PartTrack, isMoving, restKey, untouchable } from '../src/pack/shape/parts';
import { createFigure } from '../src/render/figures';
import { IDLE_ACTOR, RiggedFigure } from '../src/render/figures/figure';
import { HERO_MODELS, MODELS } from '../src/render/figures/models';
import { qualityFor } from '../src/render/quality';
import { Abilities, Classes, Companions, Enemies, Summons } from '../src/sim/registry';
import '../src/sim/content';

const Q = qualityFor('medium'), ids = [...Object.keys(HERO_MODELS), ...Object.keys(MODELS)], abilities = (id: string): string[] => (Classes.find(id) ? Abilities.all().filter((a) => a.classId === id).map((a) => a.id) : [...(Enemies.find(id)?.abilities ?? Companions.find(id)?.abilities ?? Summons.find(id)?.abilities ?? [])]);
const make = (id: string) => createFigure({ ...IDLE_ACTOR, defId: id, look: CARRY_LOOK(id), stats: { maxHp: 1 } } as never, Q) as RiggedFigure, STEP = 1 / 60, soft = (x: number) => { const k = Math.min(1, x); return k * k * (3 - 2 * k); };
export function sweep(shard: number, of: number): void {
  describe(`Teile aller Figuren, Teil ${shard + 1}`, () => {
    for (const id of ids.filter((_, i) => i % of === shard)) it(id, () => {
      const m = new Motion({ app: { session: null }, render: {}, audio: {} } as never, () => {}); m.hook(true, 'lauf'); try {
        const g = make(id); if (!(g instanceof RiggedFigure)) return; const b = new Subject(g, {}, m), l = partsOf(g.model).parts; if (untouchable(id)) { expect(l).toEqual([]); return; } if (!l.length) return;
        // 1. Alle Teile gelten als beteiligt, aber niemand hat etwas verändert
        const rest: PartTrack[] = l.map((p) => ({ part: p.id, keys: [restKey(0)] })); expect(rest.some(isMoving)).toBe(false); const rig = m.partsOf(g, true); for (const p of l) if (p.way === 'bone') rig.wanted.add(p.id); m.staged.set(g, { id: 'probe', tracks: rest, t: 0, w: 1 }); let worst = 0;
        /* Verglichen wird dieselbe Figur vor und nach dem Schritt der Teile: Manche Boss-Beigaben flackern zufällig, zwei Figuren wären nie ganz gleich */ const S = () => g.S, run = rig.run.bind(rig); rig.run = (...x) => { const p = S().p.map((v) => v.clone()), q = S().q.map((v) => v.clone()), z = S().s.slice(); run(...x); for (let i = 0; i < S().n; i++) worst = Math.max(worst, p[i]!.distanceTo(S().p[i]!), Math.hypot(q[i]!.x - S().q[i]!.x, q[i]!.y - S().q[i]!.y, q[i]!.z - S().q[i]!.z, q[i]!.w - S().q[i]!.w), Math.abs(z[i]! - S().s[i]!)); frames++; }; let frames = 0;
        const moves = movesOf(g.model, abilities(id)); for (const x of moves) { b.place(x.key, 0, 0); const len = Math.min(b.lasts ?? 0.5, 1); for (let t = 0; t <= len; t += 1 / 40) b.advance(1 / 40); } expect(frames).toBeGreaterThan(moves.length * 10); expect(worst, 'unverändert').toBe(0); rig.run = run;
        // 2. Lösen, stehen lassen, wieder nehmen: Waffen zuerst, dazu Stoff, Haar und Stücke der Haut
        const some = [...l.filter((p) => p.kind === 'weapon'), ...l.filter((p) => p.kind === 'gear').slice(0, 2), ...l.filter((p) => p.way === 'piece').slice(0, 2)], move = (moves.find((x) => x.key.startsWith('act:')) ?? moves.find((x) => x.key.startsWith('clip:')) ?? moves[0]!).key; for (const p of l) rig.wanted.delete(p.id); m.staged.delete(g);
        b.show(move); const len = Math.min(b.timing.dur, 1.6), off = len * 0.3, on = len * 0.6, tracks: PartTrack[] = some.map((p) => ({ part: p.id, keys: [{ ...restKey(off), to: { k: 'world' }, stay: true }, { ...restKey(on), stay: true, back: len * 0.2 }] }));
        m.set({ clips: { x: { ...blankClip('Lauf', { kind: 'figure', figure: id, move }), mode: 'layer', fadeIn: 0, fadeOut: 0, dur: 9, loop: false, parts: tracks } }, names: {} }); for (const p of some) rig.wanted.add(p.id); b.show(move); b.seek(0, true);
        /* freie Lage und gehaltene derselben Figur, beide in der Welt */ const both = (part: string) => { const root = ofMatrix(g.root.matrixWorld), x = m.partsOf(g, true).at(part)!; return [copyOf(under(root, x.home)), copyOf(under(root, x.now))] as const; };
        let was = some.map((p) => both(p.id)); for (let t = STEP; t <= len + 1e-6; t += STEP) {
          b.seek(t); const now = some.map((p) => both(p.id)); some.forEach((p, k) => {
            const [free, held] = now[k]!, [free0, held0] = was[k]!, d = apart(held, held0), own = apart(free, free0), name = `${move} ${p.id} bei ${t.toFixed(3)} s`; if (t <= off + 1e-6) { const e = apart(free, held); expect(e.m, `${name}: noch fest`).toBeLessThan(0.001); expect(e.deg, name).toBeLessThan(0.1); }
            else if (t - STEP < off) { /* im Bild des Lösens geht das Teil höchstens so weit wie ohne Lösen */ expect(d.m, `${name}: Lösen`).toBeLessThan(own.m + 0.001); expect(d.deg, name).toBeLessThan(own.deg + 0.1); } else if (t <= on + 1e-6) { expect(d.m, `${name}: steht`).toBeLessThan(0.001); expect(d.deg, name).toBeLessThan(0.1); }
            else if (t - STEP < on) { expect(d.m, `${name}: Greifen`)./* höchstens der weiche Anfang des Wegs zur Hand */ toBeLessThan(0.001 + soft(STEP / (len * 0.2)) * apart(held0, free).m); } else if (t > on + len * 0.2 + STEP) { const e = apart(free, held); expect(e.m, `${name}: wieder da`).toBeLessThan(0.001); expect(e.deg, name).toBeLessThan(0.1); }
          }); was = now;
        }
      } finally { m.set({ clips: {}, names: {} }); m.hook(false, 'lauf'); }
    }, 120_000);
  });
}
