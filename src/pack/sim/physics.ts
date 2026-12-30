import type { World } from '../../sim/World';
import { renewNav } from '../../sim/ai/nav';
import { reshape, rulesOf, type PropRule } from '../../sim/colliders';
import { PLAIN, RULES, type ClothRule } from '../../sim/rules';
import type { Applier, SimHost } from '../section';
import { shape, type PhysicsData } from '../shape/physics';

const some = <T extends object>(o: T): T | null => (Object.keys(o).length ? o : null);
/** Regeln der Physik. Körper der Requisiten gelten erst für die fertige Karte, siehe `reshape`. */
export default { shape, mount: ({ registry: { Enemies, Summons } }) => {
  let props: Record<string, PropRule> | null = null, drawn = 'null'; const usual = (id: string) => Enemies.find(id)?.radius ?? Summons.find(id)?.radius ?? 0.45;
  return {
    set(data, world: World | null) {
      const before = RULES.bodies, d = structuredClone(data) as PhysicsData; Object.assign(RULES, { gravity: 1, friction: 1, grip: 1, push: 1 }, d.world); RULES.bodies = some(d.bodies);
      const { '*': all, ...own } = d.cloth, whole = (c: Partial<ClothRule>): ClothRule => ({ ...PLAIN, ...c }); RULES.allCloth = all ? whole(all) : null; RULES.cloth = some(Object.fromEntries(Object.entries(own).map(([k, c]) => [k, { ...PLAIN, ...all, ...c }])));
      props = some(d.props); const key = JSON.stringify(props), moved = key !== drawn; drawn = key; if (!world) return;
      if (moved) { reshape(world.map, props); renewNav(world.map, world); }
      for (const a of world.state.actors) { const was = before?.[a.defId]?.radius ?? usual(a.defId), now = RULES.bodies?.[a.defId]?.radius ?? usual(a.defId); if (was !== now) a.radius *= now / was; }
    },
    map(map) { if (props) { reshape(map, props); renewNav(map); } },
    /** Vom Kartenhelfer kommt eine Kopie: Das Wegenetz bringt sie passend mit, die Körper entstehen hier noch einmal. */
    world(w) { if (props && rulesOf(w.map) !== props) reshape(w.map, props); },
  };
} } satisfies Applier<PhysicsData, SimHost>;
