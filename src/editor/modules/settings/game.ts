import { SHIPPED } from '../../../pack/content/shipped';
import { PACK } from '../../../pack/content/sum';
import type { Applier, Finding, SimHost } from '../../../pack/section';
import { checkProject } from '../../../pack/scripting/links';
import type { Kit } from '../../game/kit';

const STAND = import.meta.glob<{ default: { name: string } }>('../../../pack/content/stand.json', { eager: true }), SIM = import.meta.glob<{ default: Applier<never, SimHost> }>('../../../pack/sim/*.ts', { eager: true }), VIEW = import.meta.glob('../../../pack/view/*.ts', { eager: true });
export interface SettingsPart {
  /** Inhalt, der im ausgelieferten Spiel steckt */ shipped: { name: string; sum: string; sections: Readonly<Record<string, object>> } | null;
  /** Wo ein Abschnitt wirkt; leer = nur im Editor */ sides(id: string): ('sim' | 'view')[]; /** prüft Verweise und Grenzen am echten Spiel */ verify(id: string, data: object): Finding[]; /** Verweise zwischen den Abschnitten */ links(sections: Record<string, unknown>): Finding[];
}
export default (kit: Kit): SettingsPart => {
  const sim = new Map(Object.entries(SIM).map(([p, m]) => [/([\w-]+)\.ts$/.exec(p)![1]!, m.default])), views = new Set(Object.keys(VIEW).map((p) => /([\w-]+)\.ts$/.exec(p)![1]!)), name = Object.values(STAND)[0]?.default.name ?? 'Projekt';
  return { shipped: PACK || Object.keys(SHIPPED).length ? { name, sum: PACK, sections: SHIPPED } : null, sides: (id) => [...(sim.has(id) ? ['sim' as const] : []), ...(views.has(id) ? ['view' as const] : [])], links: (sections) => { try { return checkProject(sections); } catch (e) { return [{ level: 'error', text: e instanceof Error ? e.message : String(e) }]; } }, verify: (id, data) => { try { return sim.get(id)?.verify?.(data as never, kit) ?? []; } catch (e) { return [{ level: 'error', text: e instanceof Error ? e.message : String(e) }]; } } };
};
