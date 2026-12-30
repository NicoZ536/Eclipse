import type { Ctx } from '../../core/module';
import type { PickItem } from '../../ui/picker';
import { titleOf } from '../audio/names';
import { assetStore } from '../assets/store';
import type { Library } from '../scene/library';

export const soundLabel = (ctx: Ctx, id: string): string => (id.startsWith('asset:') ? assetStore(ctx).files[id.slice(6)]?.name ?? 'fehlende Datei' : titleOf({ id, kind: 'effect' }, undefined, () => undefined));
/** Klänge, die an einer Stelle klingen können: Dauerklänge, kurze Klänge und eigene Aufnahmen. Die Stimmen der Kater gehören nur ihnen. */
export function loopItems(ctx: Ctx, lib: Library): PickItem[] {
  const name = (id: string) => titleOf({ id, kind: 'effect' }, undefined, () => undefined), list = (l: readonly string[], group: string) => l.filter((id) => !id.startsWith('cat_')).map((id) => ({ value: id, label: name(id), group, note: id })); return [...Object.entries(assetStore(ctx).files).filter(([, e]) => e.kind === 'sound').map(([id, e]) => ({ value: `asset:${id}`, label: e.name, group: 'Eigene Aufnahmen' })), ...list(lib.loops, 'Dauerklänge'), ...list(lib.sounds, 'Kurze Klänge')];
}
