import { LIMITS, type SoundEdit, type SoundFile, type SoundsData, isAssetRef, assetId, isCat, shape } from '../../../pack/shape/sounds';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { assetStore } from '../assets/store';
import { directory } from '../assets/directory';

const sections = new WeakMap<Ctx, Section<SoundsData>>();
/** Projektabschnitt `sounds`, geteilt von Audio und Asset Browser */
export function soundSection(ctx: Ctx): Section<SoundsData> { let s = sections.get(ctx); if (!s) sections.set(ctx, (s = ctx.project.section<SoundsData>(shape))); return s; }

/** Ändert die Einstellungen eines Klangs; Leeres fällt weg, damit im Projekt nur Abweichungen stehen. */
export function editSound(ctx: Ctx, id: string, label: string, fn: (e: SoundEdit) => void, merge?: string): void {
  soundSection(ctx).edit(label, (d) => { const e = structuredClone(d.sounds[id] ?? {}); fn(e); if (!e.db) delete e.db; if (!e.pitch) delete e.pitch; if (e.repeat !== undefined && e.repeat < 2) delete e.repeat; if (!e.files?.length) delete e.files; for (const k of Object.keys(e) as (keyof SoundEdit)[]) if (e[k] === undefined) delete e[k]; if (Object.keys(e).length) d.sounds[id] = e; else delete d.sounds[id]; }, merge && `${id}/${merge}`);
}
/** Beschreibt eine Datei so, dass der Klang ohne sie wieder gleich laut wird: eingeführte tragen ihre gemessene Lautheit mit. */
export async function soundFile(ctx: Ctx, ref: string): Promise<SoundFile> { if (isAssetRef(ref)) { const e = assetStore(ctx).files[assetId(ref)]; return { ref, lufs: e?.info.lufs, dur: e?.info.dur }; } const s = (await directory()).byPath.get(`public/audio/${ref}`)?.s; return { ref, ...(s?.[1] != null ? { lufs: s[1] } : {}), ...(s ? { dur: s[0] } : {}) }; }
/** Ersetzt die Fassungen eines Klangs. `take` nur diese eine, sonst alle */
export async function replaceSound(ctx: Ctx, id: string, refs: readonly string[], o: { take?: number; own?: readonly string[] } = {}): Promise<void> {
  if (isCat(id)) throw new Error('Die Aufnahmen von Kuschel und Gizmo bleiben, wie sie sind. Ihre Lautstärke lässt sich ändern.'); const files = await Promise.all(refs.map((r) => soundFile(ctx, r))); let next = files;
  if (o.take !== undefined && o.own) { const now = soundSection(ctx).data.sounds[id]?.files ?? (await Promise.all(o.own.map((r) => soundFile(ctx, r)))); next = [...now.slice(0, o.take), ...files, ...now.slice(o.take + 1)]; } editSound(ctx, id, `„${id}“ austauschen`, (e) => { e.files = next; });
}
export { LIMITS };
