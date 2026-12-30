import { LIMITS, MOMENTS, type Moment, type MusicPlan } from '../../../pack/shape/sounds';
import type { Field } from '../../core/fields';
import { selectInput } from '../../ui/controls';
import { clear, h } from '../../ui/dom';
import { fieldList } from '../../ui/fieldlist';
import type { Hub } from './hub';

const NAME: Record<Moment, [string, string]> = { calm: ['Ruhe', 'Erkunden, Spannung, Lager'], fight: ['Kampf', 'Stücke mit eigenen Schichten bekommen Schlagwerk und Blech dazu'], boss: ['Boss', 'Gilt für jeden Boss dieses Gebiets'], after: ['Nach dem Boss', 'Bis zur Heimkehr'] };
const SAME = '=', NONE = '-';
/** Musikregie: welches Stück in welchem Gebiet und in welcher Lage spielt. Gehört zum Projekt, im Unterschied zum Ausprobieren darüber. */
export function musicPlan(hub: Hub): { el: HTMLElement; refresh(): void; follow(): void } {
  const { ctx, section } = hub, form = fieldList(ctx.history, { scope: 'sounds' }), mark = h('small.ed-dim'); let place = '', picked = false, sig = '';
  const kit = () => ctx.game.kit, places = () => [{ value: 'title', label: 'Titelbild' }, { value: 'hub', label: 'Zuflucht' }, ...(kit()?.registry.Regions.all() ?? []).filter((r) => r.id !== 'hub').map((r) => ({ value: r.id as string, label: r.name }))], nameOf = (id: string) => places().find((p) => p.value === id)?.label ?? id;
  const pieces = () => hub.rows.filter((r) => r.kind === 'music').map((r) => ({ value: r.id.slice(6), label: r.title })).sort((a, b) => a.label.localeCompare(b.label, 'de')), plan = (): MusicPlan => section.data.music?.[place] ?? {};
  const edit = (label: string, fn: (p: MusicPlan) => void, merge?: string) => { const at = place; section.edit(`Musik ${nameOf(at)}: ${label}`, (d) => { const all = (d.music ??= {}), p = structuredClone(all[at] ?? {}) as MusicPlan; fn(p); if (Object.keys(p).length) all[at] = p; else delete all[at]; if (!Object.keys(all).length) delete d.music; }, merge && `music/${at}/${merge}`); };
  const moments = (): readonly Moment[] => (place === 'hub' || place === 'title' ? ['calm'] : MOMENTS);
  const fields = (): Field[] => [...moments().flatMap((m): Field[] => { const [label, hint] = NAME[m], cue = plan()[m]; return [
    { kind: 'select', key: m, label: moments().length > 1 ? label : 'Stück', hint, own: true, options: () => [{ value: SAME, label: 'wie im Spiel' }, { value: NONE, label: 'Stille' }, ...pieces()], get: () => { const c = plan()[m]; return !c ? SAME : c.piece || NONE; }, set: (v) => edit(label, (p) => { if (v === SAME) delete p[m]; else p[m] = { ...p[m], piece: v === NONE ? '' : v }; }) },
    ...(cue?.piece ? [{ kind: 'number', key: `${m}/db`, label: 'Lautstärke', own: true, unit: 'dB', min: LIMITS.db[0], max: LIMITS.db[1], step: 0.5, slider: true, get: () => plan()[m]?.db ?? 0, set: (v) => edit(`${label}, Lautstärke`, (p) => { const c = p[m]; if (!c) return; if (v) c.db = v; else delete c.db; }, m) } satisfies Field] : [])]; }),
    { kind: 'number', key: 'fade', label: 'Übergang', hint: 'So lange verklingt das alte Stück, wenn die Musik wechselt', own: true, unit: 's', min: LIMITS.fade[0], max: LIMITS.fade[1], step: 0.1, slider: true, get: () => plan().fade ?? 1.7, set: (v) => edit('Übergang', (p) => { p.fade = v; }, 'fade'), reset: { on: () => plan().fade !== undefined, run: () => edit('Übergang wie im Spiel', (p) => { delete p.fade; }) } }];
  const select = selectInput(places, () => place, (v) => { place = v; picked = true; draw(); }, 'Gebiet'), box = h('section.au-plan', h('h4', 'Musik festlegen'), h('p.ed-dim', 'Gilt dauerhaft für dieses Projekt. „Zustand“ oben spielt die Lage gleich zur Probe.'), h('div.au-line', h('span.ed-lab', 'Gebiet'), select.el, mark), form.el);
  const draw = () => { const key = JSON.stringify([place, plan(), hub.rows.length]); if (key === sig) return; sig = key; select.refresh(); clear(mark, section.data.music?.[place] ? 'geändert' : ''); form.set(fields(), nameOf(place)); };
  const here = () => { const r = kit()?.world?.map.regionId; if (!picked && r && r !== place) place = r; else place ||= 'title'; draw(); };
  here(); return { el: box, refresh: draw, follow: here };
}
