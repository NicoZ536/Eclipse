import type { Ctx } from '../../core/module';
import { type Vec3, sourceOf } from '../../core/scene';

/** Zwischenablage für Objekte: gilt über Szenen und Neuladen hinweg, solange der Editor offen ist. */
let held: { source: string; data: unknown }[] = [];
export function copyNodes(ctx: Ctx, refs: readonly string[]): number { const l = refs.flatMap((r) => { const data = ctx.scene.source(r)?.copy?.(r); return data === undefined ? [] : [{ source: sourceOf(r), data: structuredClone(data) }]; }); if (l.length) held = l; return l.length; }
export function pasteNodes(ctx: Ctx, at: Vec3 | null): string[] { return ctx.history.batch('Einfügen', () => held.flatMap((c) => { const r = ctx.scene.source(`${c.source}:`)?.paste?.(structuredClone(c.data), at); return r ? [r] : []; }), 'hierarchy'); }
