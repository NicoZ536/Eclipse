/** Auswahl fremder Modelle und Figuren für Austausch und Anhängen */
import type { ObjectsData } from '../../../pack/shape/objects';
import { locked } from '../../../pack/shape/objects';
import { untouchable } from '../../../pack/shape/parts';
import type { Ctx } from '../../core/module';
import { type PickItem, openPicker } from '../../ui/picker';
import type { AssetPart } from '../assets/game';
import { plain, propLabel } from '../assets/labels';
import { propCategory, propName } from '../scene/names';
import type { WorkshopPart } from '../workshop/game';
import type { PartsShelf } from './stock';

const middle = () => ({ x: innerWidth / 2 - 150, y: 130 }), ask = (items: readonly PickItem[], placeholder: string): Promise<PickItem | null> => new Promise((ok) => { openPicker(middle(), items, (v) => ok(items.find((i) => i.value === v) ?? null), { placeholder }); });
const assets = (ctx: Ctx) => ctx.game.need().part<AssetPart>('assets');
const nameOf = (kind: string) => { const n = propName(kind); return n !== kind ? n : propLabel(kind) ?? plain(kind); };
/** Figuren, an denen sich etwas ändern lässt */ export const figures = (ctx: Ctx): { id: string; name: string }[] => assets(ctx).figures().filter((f) => !untouchable(f.id)).map((f) => ({ id: f.id, name: f.name ?? f.id }));
export async function otherFigure(ctx: Ctx, but: string): Promise<{ id: string; name: string } | null> { const l = figures(ctx).filter((f) => f.id !== but).sort((a, b) => a.name.localeCompare(b.name, 'de')), x = await ask(l.map((f) => ({ value: f.id, label: f.name, icon: 'person', note: f.id })), 'Welche Figur?'); return x ? { id: x.value, name: x.label } : null; }
/** Gegenstand, Ausrüstung, Ding der Karte, eigenes Modell oder Teil einer anderen Figur */
export async function otherModel(ctx: Ctx, placeholder: string): Promise<{ from: string; name: string } | null> {
  const own = Object.entries(ctx.project.raw<ObjectsData>('objects').objects ?? {}).filter(([, d]) => !d.of), items = ctx.game.need().part<WorkshopPart>('workshop').items(), l: PickItem[] = [{ value: 'figure', label: 'Teil einer anderen Figur …', group: 'Figuren', icon: 'person', words: 'helm schwert umhang' }, ...own.map(([id, d]) => ({ value: `own:${id}`, label: d.name, group: 'Eigene Gegenstände', icon: 'cube' })), ...items.map((i) => ({ value: `item:${i.id}`, label: i.name, group: 'Ausrüstung', note: i.kind, icon: 'cube' })), ...assets(ctx).props().filter((p) => !p.id.startsWith('own_') && !locked(`prop:${p.id}/0`)).map((p) => ({ value: `prop:${p.id}/0`, label: nameOf(p.id), group: p.extra ? 'Stationen und Benutzbares' : propCategory(p.id), icon: 'cube' }))], x = await ask(l, placeholder); if (!x) return null; if (x.value !== 'figure') return { from: x.value, name: x.label };
  const f = await otherFigure(ctx, ''); if (!f) return null; const parts = await ctx.game.need().part<PartsShelf>('parts').shelfOf(f.id), y = await ask(parts.map((p) => ({ value: p.id, label: p.name, icon: 'cube' })), `Was von ${f.name}?`); return y ? { from: `figure:${f.id}/${y.value}`, name: y.label } : null;
}
