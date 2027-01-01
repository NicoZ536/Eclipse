/** Bricht der Begleiter das letzte Siegel, während der Held am Boden liegt, wartet der Höhepunkt, bis wieder jemand steht. Früher stürzte die Welt dabei ab. */
import { describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import { World } from '../src/sim/World';
import { knockDown, reviveActor } from '../src/sim/combat/downed';
import { questText } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { siteOf } from '../src/sim/world/gen/sites';

describe('Höhepunkt mit gefallenem Helden', () => {
  it('sanctum_altars: wartet und kommt danach', () => {
    const id = 'sanctum_altars', word = 'Särge'; usePace(true); const t = questText(id)!, site = t.sites[0]!, w = new World({ ...spec(siteOf(site)!.region, 7), quest: { id, kind: t.kind, step: 'free', stage: 1, level: 17, site } }), p = w.addPlayer(setupFor('arcanist')), mate = w.addCompanion(p.id, 'c_guardian', 17), said: string[] = [];
    const go = (sec: number) => { for (let i = 0; i < sec * 60; i++) { p.bleedout = 40; w.status(mate, 'invulnerable', 2); w.step(); for (const e of w.drain()) if (e.type === 'toast') said.push(e.text); } };
    go(0.5); knockDown(w, p); w.state.run.quest!.done = w.state.run.quest!.need; w.mem.chase = 30; for (const a of w.state.actors) if (a.team === 'foes') a.dead = true; go(0.6);
    expect(p.downed).toBe(true); expect(w.state.run.phase).toBe('active'); expect(said.some((s) => s.includes(word))).toBe(false); reviveActor(w, p, mate.id); go(1); expect(said.some((s) => s.includes(word))).toBe(true);
  });
});
