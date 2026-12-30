import type { Ctx } from '../../core/module';
import type { SceneData } from '../../../pack/shape/scene';

/** Szene, die das Projekt verändert. Karten entstehen aus einem Startwert: Nur mit genau diesem stehen die Änderungen wieder da. */
export interface Edited { key: string; label: string; region: string; quest: string; /** fehlt: gilt für jede Karte dieses Gebiets */ seed?: number; own: boolean }
/** Liest `woods`, `woods/<auftrag>` und `woods#7` */
export function parseScene(key: string): { region: string; quest: string; seed?: number } | null { const m = /^([a-z]+)(?:\/([^#]+))?(?:#(\d+))?$/.exec(key); return m ? { region: m[1]!, quest: m[2] ?? '', ...(m[3] === undefined ? {} : { seed: Number(m[3]) }) } : null; }
/** Alle Szenen mit Änderungen an Karte, Gelände oder Licht; eigene Karten zuerst */
export function editedScenes(ctx: Ctx): Edited[] {
  const kit = ctx.game.kit, scene = ctx.project.raw<SceneData>('scene')?.scenes ?? {}, keys = new Set(['scene', 'terrain', 'environment'].filter((id) => ctx.project.ids.includes(id)).flatMap((id) => Object.entries(ctx.project.raw<{ scenes?: Record<string, object> }>(id)?.scenes ?? {}).filter(([, e]) => Object.keys(e).length).map(([k]) => k)));
  const all = [...keys].flatMap((key): Edited[] => {
    const at = parseScene(key); if (!at) return []; const blank = scene[key]?.blank, region = at.region === 'hub' ? 'Zuflucht' : kit?.catalog.regions.find((r) => r.id === at.region)?.name; if (!region) return []; const quest = at.quest && (kit?.catalog.quests.find((q) => q.id === at.quest)?.name ?? at.quest);
    return [{ key, ...at, own: !!blank, label: blank ? blank.title : `${region}${quest ? ` · ${quest}` : ''}${at.seed === undefined ? '' : ` · Karte ${at.seed}`}` }];
  });
  // Steht dieselbe Szene schon mit Startwert da, zeigt der auch das, was für alle Karten gilt
  return all.filter((e) => e.seed !== undefined || !all.some((q) => q.seed !== undefined && q.region === e.region && q.quest === e.quest)).sort((a, b) => Number(b.own) - Number(a.own) || a.label.localeCompare(b.label, 'de'));
}
export const startEdited = (ctx: Ctx, e: Edited): Promise<unknown> => (e.region === 'hub' ? ctx.commands.run('scene.hub') : ctx.commands.run('scene.start', e.region, e.quest, 'wanderer', e.seed));
