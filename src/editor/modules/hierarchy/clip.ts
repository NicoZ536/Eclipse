import type { Ctx } from '../../core/module';
import { type Vec3, sourceOf } from '../../core/scene';
import type { MenuItem } from '../../ui/menu';

/** Zwischenablage für Objekte: gilt über Szenen und Neuladen hinweg, solange der Editor offen ist. Jedes merkt sich seine Lage, damit eine Gruppe beim Einfügen beisammenbleibt. */
let held: { source: string; data: unknown; at: Vec3 | null }[] = [];
export const heldCount = () => held.length;
export function copyNodes(ctx: Ctx, refs: readonly string[]): number { const l = refs.flatMap((r) => { const s = ctx.scene.source(r), data = s?.copy?.(r); return data === undefined ? [] : [{ source: sourceOf(r), data: structuredClone(data), at: ctx.scene.transform(r)?.position ?? null }]; }); if (l.length) held = l; return l.length; }
/** Fügt ein: die Mitte der Gruppe kommt an die Stelle `at`; ohne Stelle bleibt alles, wo es war */
export function pasteNodes(ctx: Ctx, at: Vec3 | null): string[] {
  const known = held.filter((c) => c.at), n = known.length || 1, mid = { x: known.reduce((s, c) => s + c.at!.x, 0) / n, z: known.reduce((s, c) => s + c.at!.z, 0) / n }, together = [...new Set(held.map((c) => c.source))].map((s) => ctx.scene.source(`${s}:`)).filter((s) => s?.together);
  const work = () => held.flatMap((c) => { const r = ctx.scene.source(`${c.source}:`)?.paste?.(structuredClone(c.data), at && c.at ? { x: at.x + c.at.x - mid.x, y: c.at.y, z: at.z + c.at.z - mid.z } : at); return r ? [r] : []; });
  return ctx.history.batch('Einfügen', () => { let out: string[] = []; const go = together.reduce<() => void>((next, s) => () => s!.together!('Einfügen', next), () => { out = work(); }); go(); return out; }, 'hierarchy');
}
/** Weitere Einträge im Kontextmenü des Bilds und der Hierarchie, etwa „Erstellen“. `ground` = Stelle am Boden, falls im Bild geklickt wurde */
export const menuHooks = new Set<(ground: { x: number; z: number } | null) => MenuItem[]>();
/** Letzte Stelle des Zeigers im Bild; dorthin fügt Strg+V ein */ export const pointerAt: { now: (() => { x: number; z: number } | null) | null } = { now: null };
