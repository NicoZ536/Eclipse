import { clear, h, iconButton } from '../../ui/dom';
import { contextMenu, LINE } from '../../ui/menu';
import { icon } from '../../ui/icons';
import { fmt } from '../assets/directory';
import { vlist } from '../assets/vlist';
import type { Heard, Logged } from './game';
import { HUE } from './colours';
import type { Hub } from './hub';
import { BUS } from './names';

const dB = (v: number) => (v > 0.0005 ? fmt.db(20 * Math.log10(v)) : 'still');
/** Alles, was für eine Quelle angeboten wird */
export const sourceMenu = (hub: Hub, id: string, at: { x: number; z: number } | null, key?: string) => { const { ctx } = hub, hushed = hub.part?.hush.has(id); return [{ label: 'Klang bearbeiten', icon: 'edit', run: () => hub.select(id, true) }, { label: 'Allein anhören', icon: 'play', run: () => hub.play(id) }, { label: 'Ins Bild rücken', icon: 'search', disabled: !at, run: () => { const v = ctx.game.need().view; v.focus(at!.x, 0.6, at!.z, 3); if (key) hub.part?.looks.choose(key); } }, LINE, { label: hushed ? 'Wieder hören' : 'Diesen Klang stummschalten', icon: 'audio', checked: hushed, disabled: /^(musik|laut|film)\//.test(id) || id.startsWith('bed_'), run: () => hush(hub, id) }]; };
export function hush(hub: Hub, id: string, on = !hub.need().hush.has(id)) { const p = hub.need(); if (on) p.hush.add(id); else p.hush.delete(id); hub.bus.emit('edit', undefined); }

/** Reiter „Jetzt zu hören“: laufende Quellen als Liste, auf Wunsch auch im Bild */
export function heardTab(hub: Hub, host: HTMLElement) {
  const show = h<HTMLInputElement>('input', { type: 'checkbox' }), waiting = h<HTMLInputElement>('input', { type: 'checkbox' }), muted = h('span'), body = h('tbody'), empty = h('p.ed-empty', 'Gerade ist nichts zu hören. Starte oben eine Szene oder spiele einen Klang an.'); show.onchange = () => void hub.ctx.commands.run('audio.showSources', show.checked).catch((e) => hub.ctx.log('error', e.message));
  const table = h('table.ed-table', h('tr', h('th'), h('th', 'Klang'), h('th', 'Bus'), h('th.n', { title: 'Lautstärke am Ohr des Helden' }, 'Am Ohr'), h('th.n', 'Entfernung'), h('th.n', 'Hörweite')), body); host.append(h('div.ed-bar-row', h('label.ed-inline', show, 'Im Bild zeigen'), h('label.ed-inline', { title: 'Dauerklänge in Hörweite, für die gerade kein Platz ist' }, waiting, 'Wartende zeigen'), h('span.ed-grow'), muted), h('div.ed-scroll', table, empty)); let last = 0; const rows = new Map<string, { el: HTMLElement; cells: HTMLElement[]; at: Heard }>();
  const row = (x: Heard) => { const cells = [h('td.n'), h('td.n'), h('td.n')], el = h('tr', { onclick: () => hub.select(x.id, true), title: 'Klick: bearbeiten' }, h('td', icon({ once: 'effect', loop: 'reload', music: 'audio', voice: 'person' }[x.kind])), h('td', h('span.au-name', h('b', hub.title(x.id)), h('small', x.id))), h('td', h('span.au-bus', h('i', { style: `background:${HUE[x.bus]}` }), BUS[x.bus][0])), ...cells), r = { el, cells, at: x }; contextMenu(el, () => sourceMenu(hub, r.at.id, r.at.at, r.at.key)); el.onpointerenter = () => hub.part?.looks.choose(x.key); el.onpointerleave = () => hub.part?.looks.choose(null); return r; };
  return { frame(now: number) {
    if (now - last < 160) return; last = now; const p = hub.part, l = (p?.heard() ?? []).filter((x) => !x.silent || waiting.checked).sort((a, b) => b.loud - a.loud), seen = new Set<string>(); show.checked = !!p?.looks.on;
    for (const [i, x] of l.entries()) { seen.add(x.key); let r = rows.get(x.key); if (!r) rows.set(x.key, (r = row(x))); r.at = x; r.el.classList.toggle('wait', !!x.silent); r.cells[0]!.textContent = x.silent ? 'wartet' : dB(x.loud); r.cells[1]!.textContent = x.at ? `${Math.round(x.dist)} m` : 'überall'; r.cells[2]!.textContent = x.range ? `${Math.round(x.range)} m` : '–'; if (x.note) r.cells[1]!.title = x.note; if (body.children[i] !== r.el) body.insertBefore(r.el, body.children[i] ?? null); } for (const [k, r] of rows) if (!seen.has(k)) { r.el.remove(); rows.delete(k); } empty.hidden = l.length > 0; table.hidden = !l.length;
    const n = p?.hush.size ?? 0, key = String(n); if (muted.dataset.n !== key) { muted.dataset.n = key; clear(muted, n ? h('button.ed-btn', { type: 'button', title: [...p!.hush].join(', '), onclick: () => { p!.hush.clear(); } }, `${n} stumme lösen`) : null); }
  } };
}

/** Reiter „Protokoll“: welcher Klang wurde wodurch ausgelöst, und was blieb warum aus */
export function logTab(hub: Hub, host: HTMLElement) {
  const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Klang oder Auslöser suchen …', 'aria-label': 'Protokoll durchsuchen' }), missed = h<HTMLInputElement>('input', { type: 'checkbox' }); let held = false, seen = -1, last = 0, frozen: Logged[] | null = null; const pause = iconButton('pause', 'Protokoll anhalten, das Spiel läuft weiter', () => { held = !held; frozen = held ? [...(hub.part?.log ?? [])] : null; pause.setAttribute('aria-pressed', String(held)); fill(); }, { active: false });
  const list = vlist<Logged>({ label: 'Klangprotokoll', key: (x) => String(x.nr), height: 36, pick: (x) => hub.select(x.id), open: (x) => hub.select(x.id, true), empty: () => h('p.ed-empty', 'Noch nichts erklungen. Sobald im Spiel etwas geschieht, steht hier, welcher Klang wodurch kam.'), row: (x, on) => {
    const r = h('div.au-log', { class: `${on ? 'on' : ''} ${x.why ? 'no' : ''}`, title: x.why ? `Nicht erklungen: ${x.why}` : 'Doppelklick: Klang bearbeiten' }, h('time', x.at.toFixed(2).replace('.', ',')), h('i.au-key', { style: `background:${HUE[x.bus]}`, title: BUS[x.bus][0] }), h('span.au-name', h('b', hub.title(x.id)), h('small', x.cause)), h('span.au-out', x.why ?? `${fmt.db(x.db)}${x.dist !== null ? ` · ${Math.round(x.dist)} m` : ''}`)); contextMenu(r, () => [{ label: 'Klang bearbeiten', icon: 'edit', run: () => hub.select(x.id, true) }, { label: 'Anhören', icon: 'play', run: () => hub.play(x.id) }, LINE, { label: 'Nur diesen Klang zeigen', icon: 'filter', run: () => { find.value = x.id; fill(); } }]); return r; } });
  const fill = () => { const q = find.value.trim().toLowerCase(), l = frozen ?? hub.part?.log ?? []; list.set(l.filter((x) => (!missed.checked || x.why) && (!q || `${x.id} ${hub.title(x.id)} ${x.cause} ${x.why ?? ''}`.toLowerCase().includes(q))).reverse()); };
  find.addEventListener('input', fill); missed.onchange = fill; host.append(h('div.ed-bar-row', find, h('label.ed-inline', { title: 'Aufträge, die nicht erklangen, mit dem Grund' }, missed, 'Nur ausgebliebene'), pause, iconButton('trash', 'Protokoll leeren', () => { hub.part?.clearLog(); frozen = held ? [] : null; fill(); })), list.el);
  return { frame(now: number) { if (held || now - last < 200) return; last = now; const n = hub.part?.log.at(-1)?.nr ?? 0; if (n !== seen) { seen = n; fill(); } } };
}
