/** Was an der Kurbel hängt, hat einen Kran über sich und jemanden, der mitfährt: Käfig, Kran und Gefangener gehören an dieselbe Stelle. */
import { describe, expect, it } from 'vitest';
import { questText } from '../src/data/chapters';
import { generateLevel } from '../src/sim/world/generator';
import { HOIST_BACK, propSpot, thingSpot } from '../src/sim/world/gen/outline';
import { Taken } from '../src/sim/world/gen/room';
import { questCases } from './overlap.maps';

const cases = questCases(11).flatMap((c) => { const q = c.spec.quest, t = q && questText(q.id), n = t?.beats?.indexOf('winch') ?? -1; return q && t && n >= 0 && q.kind !== 'hunt' && q.kind !== 'captain' ? [{ ...c, n, t }] : []; }).filter((c, k, l) => l.findIndex((o) => o.t.id === c.t.id) === k);
describe('Kurbel und Kran', () => {
  it('Last hängt schon beim Ankommen, der Kran steht frei und genau darüber', () => {
    expect(cases.length).toBeGreaterThan(40); const bad: string[] = []; let cages = 0, posts = 0, hoists = 0;
    for (const { spec, n, t } of cases) {
      const m = generateLevel(spec), goal = m.interactables.find((i) => i.kind === 'quest' && i.data.n === n), h = m.interactables.find((i) => i.data.role === 'hoist'), mode = t.acts?.[n]?.mode, say = (what: string) => bad.push(`${t.id}: ${what}`);
      if (mode === 'still' || mode === 'gate' || t.kind === 'light') { if (h || goal?.data.high !== undefined) say('soll stehen bleiben'); continue; } if (!goal) continue;
      if (mode === 'lift' ? goal.data.high !== undefined : mode === 'lower' ? !(Number(goal.data.high) > 0) : !(Number(goal.data.high) < 0)) say(`Höhe ${goal.data.high}`); if ((mode === 'lower' || mode === 'lift') && !h) say('hängt an nichts');
      if (goal.data.look === 'cage') { cages++; if (!h) say('Käfig ohne Kran'); } if (!h || h.data.bare) continue; hoists++;
      if (h.data.beat !== n || Math.hypot(h.x - goal.x, h.z - goal.z) > 0.01) say('Kran steht neben der Last');
      const all = new Taken(), spot = thingSpot(h)!; for (const i of m.interactables) { const s = i === h ? null : thingSpot(i); if (s) all.add(s); } for (const p of m.props) { const s = p.hidden ? null : propSpot(p); if (s) all.add(s); } const hit = all.hit(spot); if (hit) say(`Pfosten steckt in ${hit.kind}`);
      const back = HOIST_BACK[h.data.small ? 1 : 0]!; if (m.props.some((p) => p.hidden && p.collide > 0 && Math.hypot(p.x - h.x + Math.sin(h.rot) * back, p.z - h.z + Math.cos(h.rot) * back) < 0.1)) posts++;
    }
    expect(bad).toEqual([]); expect(cages).toBeGreaterThan(12); /* einzelne Pfosten weichen engen Wegen */ expect(posts).toBeGreaterThanOrEqual(hoists - 3);
  }, 120000);
});
