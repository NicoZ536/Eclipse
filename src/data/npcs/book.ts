/** Verzeichnis der Gesprächspartner. Die Regeln schlagen hier nach; gefüllt wird es von ./index, das sim/content lädt. So bleibt der Helfer, der nur Karten baut (app/charts.worker), ohne alle Gesprächstexte. */
import type { NpcDef } from '../story/types';

const book = new Map<string, NpcDef>();
export const enterFolk = (l: readonly NpcDef[]) => { for (const n of l) book.set(n.id, n); };
export const npcById = (id: string): NpcDef | undefined => book.get(id);
export const allNpcs = (): NpcDef[] => [...book.values()];
