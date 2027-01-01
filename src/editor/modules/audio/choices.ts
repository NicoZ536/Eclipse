import type { Ctx } from '../../core/module';
import type { PickItem } from '../../ui/picker';
import { EFFECTS, plain } from '../assets/labels';
import { hubOf } from './hub';
import { hear } from './sounds';

/** Auswahllisten, die das Spiel nur als Kennungen kennt: Klänge und Musik heißen überall wie im Fenster „Klang“, lassen sich in Alltagsworten suchen und gleich anhören; Partikel heißen wie im Fenster „Effekte“. Andere Listen bleiben, wie sie sind. */
export function spoken(ctx: Ctx, list: string, items: readonly PickItem[]): PickItem[] {
  if (list === 'fx') return items.map((x) => (x.label !== x.value && !/^[a-z0-9 ]+$/.test(x.label) ? x : { ...x, label: EFFECTS[x.value] ?? plain(x.value), words: x.value })).sort((a, b) => Number(!!b.group) - Number(!!a.group) || a.label.localeCompare(b.label, 'de'));
  if (list !== 'sounds' && list !== 'music') return [...items];
  const hub = hubOf(ctx); void hub.start(); const out: PickItem[] = [];
  for (const x of items) {
    if (!x.value || x.value.startsWith('asset:')) { out.push(x.value ? { ...x, hear: () => hear(hub, x.value) } : x); continue; }
    const id = list === 'music' ? `musik/${x.value}` : x.value, r = hub.row(id); out.push(r ? { ...x, label: r.title, group: list === 'music' ? x.group : r.group, note: r.trigger || undefined, words: `${x.value.replace(/_/g, ' ')} ${r.trigger}`, hear: () => hear(hub, id) } : x);
  }
  const rank = (x: PickItem) => (!x.value ? 0 : x.value.startsWith('asset:') ? 1 : 2); return out.sort((a, b) => rank(a) - rank(b) || (a.group ?? '').localeCompare(b.group ?? '', 'de') || a.label.localeCompare(b.label, 'de'));
}
