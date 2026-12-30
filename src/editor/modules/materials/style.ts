import type { Field } from '../../core/fields';
import { placeName } from '../../core/game';
import { button, clear, h } from '../../ui/dom';
import { fieldList } from '../../ui/fieldlist';
import { PALETTES, type ParamValue, STYLE, type StyleParam, type Tone, styleAt } from '../../../pack/shape/materials';
import type { Model } from './model';

/** Bildstil des ganzen Spiels: Stich, Umrisse, Farbstimmung, Papier, Luft */
export function styleTab(m: Model) {
  const { ctx } = m; let only = false, shown = ''; const list = fieldList(ctx.history, { scope: 'materials' }), top = h('div.mat-top'), el = h('div.ed-scroll', top, list.el), place = () => (m.ready ? m.part.live.place() : 'menue'), slot = () => (only ? place() : '*');
  const put = (id: string, label: string, v: ParamValue | undefined) => m.section.edit(`Bildstil: ${label}`, (d) => { const s = (d.style[slot()] ??= {}); if (v === undefined) delete s[id]; else s[id] = v; if (!Object.keys(s).length) delete d.style[slot()]; }, `style/${slot()}/${id}`);
  const now = (p: StyleParam): ParamValue => styleAt(m.data, place())[p.id] ?? (m.ready ? m.part.live.styleNow(p.id) : null) ?? (p.kind === 'color' ? { c: '#000000', k: 1 } : p.mode === 'mul' ? 1 : 0);
  const fields = (): Field[] => STYLE.filter((p) => !m.ready || m.part.live.styleNow(p.id) !== null).flatMap((p): Field[] => { const reset = { on: () => m.data.style[slot()]?.[p.id] !== undefined, run: () => put(p.id, p.label, undefined) }, base = { key: p.id, label: p.label, group: p.group, hint: p.hint, own: true, reset };
    if (p.kind === 'number') return [{ ...base, kind: 'number', min: p.min, max: p.max, step: p.max > 20 ? 0.5 : p.step, slider: true, unit: p.mode === 'mul' ? '×' : p.id.startsWith('fog') ? 'm' : undefined, get: () => now(p) as number, set: (v) => put(p.id, p.label, v) }];
    const tone = () => now(p) as Tone; return [{ ...base, kind: 'color', get: () => tone().c, set: (c) => put(p.id, p.label, { c, k: tone().k }) }, ...(p.id === 'moon' || p.id === 'accent' || p.id === 'light' ? [{ ...base, kind: 'number' as const, key: `${p.id}.k`, label: `${p.label}, Stärke`, min: 0, max: 3, step: 0.01, slider: true, get: () => tone().k, set: (k: number) => put(p.id, p.label, { c: tone().c, k }) }] : [])]; });
  const chip = (p: (typeof PALETTES)[number]) => { const v = p.values, a = v.light as Tone | undefined, b = v.shade as Tone | undefined, on = Object.entries(v).every(([k, x]) => JSON.stringify(m.data.style[slot()]?.[k]) === JSON.stringify(x)); return h('button.mat-chip', { type: 'button', 'aria-pressed': String(on), title: on ? 'Noch einmal klicken nimmt ihn zurück' : `Farbsatz „${p.label}“ übernehmen`, onclick: () => m.section.edit(`Farbsatz „${p.label}“`, (d) => { const s = (d.style[slot()] ??= {}); for (const q of PALETTES) for (const [k, x] of Object.entries(q.values)) if (JSON.stringify(s[k]) === JSON.stringify(x)) delete s[k]; if (!on) Object.assign(s, structuredClone(v)); if (!Object.keys(s).length) delete d.style[slot()]; }) }, h('i', { style: `background:linear-gradient(135deg,${a?.c ?? '#d9cba6'} 50%,${b?.c ?? '#2a2340'} 50%);${v.sat === 0 ? 'filter:grayscale(1)' : ''}` }), p.label); };
  const refresh = () => {
    const where = place(), name = ctx.game.kit?.world ? placeName(ctx.game.kit) : 'Menü', sig = JSON.stringify([where, only, m.data.style, m.ready && !!m.part.live.styleNow('sat')]); if (sig === shown) return list.refresh(); const same = shown && (JSON.parse(shown) as unknown[])[0] === where && (JSON.parse(shown) as unknown[])[1] === only; shown = sig; const seg = (v: boolean, label: string) => h('button', { type: 'button', 'aria-pressed': String(only === v), onclick: () => { only = v; shown = ''; refresh(); } }, label);
    clear(top, h('div.ed-row', h('span.ed-dim', 'Gilt für'), h('div.ed-seg.text', seg(false, 'alle Gebiete'), seg(true, `nur ${name}`)), h('span.ed-grow'), button('Zurücksetzen', () => m.section.edit('Bildstil zurücksetzen', (d) => { delete d.style[slot()]; }), { disabled: !m.data.style[slot()], title: only ? `Alles für „${name}“ zurücknehmen` : 'Alles für alle Gebiete zurücknehmen' })), h('div.mat-chips', ...PALETTES.map(chip))); if (same) list.refresh(); else list.set(fields());
  };
  return { el, refresh };
}
