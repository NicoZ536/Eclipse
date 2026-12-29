/** Gerüst eines Schauplatzes: ebener Boden, die Gruppe steht da und atmet. Nur für Vorschau und Werkzeuge, siehe src/film/draft.ts. */
import type { FilmCast } from '../../../contracts/film';
import { SURF } from '../../geo/Geo';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import type { FilmStage, Mood } from '../stage';
import { named, SetBase, type FilmSet, type Shot } from './common';

class DraftSet extends SetBase {
  constructor(st: FilmStage, private look: Mood) { super(st); }
  static *build(st: FilmStage, cast: FilmCast, look: Mood): Steps<DraftSet> {
    const s = new DraftSet(st, look); st.mesh(st.land(() => 0, -14, 14, -18, 10, 16, 16, { c: '#6a6474', lo: '#3c3648', vary: 0.05, surf: SURF.leaf }), s.group, false); yield;
    const all = [{ id: cast.hero.classId as string, look: cast.hero.look }, ...(cast.mate ? [{ id: cast.mate.defId, look: cast.mate.look }] : []), ...(cast.more ?? []).map((m) => ({ id: m.classId as string, look: m.look }))].slice(0, 4);
    for (const [i, m] of all.entries()) { const p = s.puppet(yield* named(m.id, 0.9, m.look), { tint: m.look.tint, play: (P, t) => { P[C.head + 1]! += 0.08 * Math.sin(t * 0.8 + i * 2); P[C.chest]! += 0.02 * Math.sin(t * 1.7 + i); } }); p.root.position.x = (i - (all.length - 1) / 2) * 1.3; yield; }
    return s;
  }
  enter() { for (const p of this.cast) p.reset(); this.st.reach(0, 1, 0, 5); }
  update({ dt, live }: Shot) { this.st.mood(this.look); for (const p of this.cast) p.tick(live, dt); }
}
export const draftSet = (st: FilmStage, cast: FilmCast, look: Mood): Steps<FilmSet> => DraftSet.build(st, cast, look);
