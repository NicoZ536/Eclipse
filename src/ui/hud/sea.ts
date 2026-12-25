/** Gezeitenleiste: Ebbe oder Flut mit Restzeit, die drei Signalfeuer und, solange es zählt, der Zustand des Boots. */
import { h, setFlag, setHtml, setStyle, setText, setVar } from '../core/dom';
import { ISLES } from '../../data/sea';
import { iconSvg } from '../icons/icon';
import type { HudFrame, HudPart } from './frame';
import { boatOf, isleRows, tideOf } from './seachart';
import { progressRing } from './svg';

/** Dauer von Ebbe und Flut, s, und in den Abschnitten der Aufträge (sim/world/sea/tide.ts) */ const SPAN = 50, SHORT = 32;
export class SeaStrip implements HudPart {
  readonly el: HTMLElement; private ring = h('i.st-ring', { html: progressRing() }); private arrow = h('i.icon.st-arrow'); private name = h('b'); private left = h('span.tnum');
  private fires = [0, 1, 2].map(() => h('i.icon.st-fire', { html: iconSvg('campfire') })); private hull = h('i'); private boat = h('span.st-boat', { title: 'Zustand des Boots' }, h('i.icon', { html: iconSvg('oar') }), h('span.st-bar', this.hull)); private known = '';
  constructor() { this.el = h('div.sea-strip', { role: 'status' }, h('span.st-tide', h('span.st-dial', this.ring, this.arrow), h('span.st-t', this.name, this.left)), h('span.st-fires', { title: 'Signalfeuer' }, this.fires), this.boat); setStyle(this.el, 'display', 'none'); }
  slow(f: HudFrame) {
    const { state } = f.s, t = tideOf(state.run, state.time); setStyle(this.el, 'display', t ? '' : 'none'); if (!t) return;
    setText(this.name, t.text); setText(this.left, `noch ${t.left} s`); setVar(this.ring, '--f', String(Math.min(1, t.left / (f.s.map.sea?.quest ? SHORT : SPAN)))); setHtml(this.arrow, iconSvg(t.flood ? 'flood' : 'ebb')); setFlag(this.el, 'flood', t.flood); setFlag(this.el, 'soon', t.soon);
    const quest = !!f.s.map.sea?.quest, lamps = quest ? (['holm', 'reef', 'wrecks'] as const).map((id) => ({ mark: state.run.sea!.lit.includes(id) ? 'lit' : 'open', name: ISLES[id].name, note: state.run.sea!.lit.includes(id) ? 'Feuer brennt' : 'Feuer ist aus' })) : null;
    const lit = lamps ?? isleRows(f.s.map, state.run).filter((r) => r.id !== 'watch'), key = lit.map((r) => r.mark).join(); if (key !== this.known) { this.known = key; lit.forEach((r, i) => { setFlag(this.fires[i]!, 'lit', r.mark === 'lit'); this.fires[i]!.setAttribute('aria-label', `${r.name}: ${r.note}`); }); }
    const b = boatOf(state.interactables), hull = b ? Math.round(Number(b.data.hull) || 0) : 100, on = !!b && (b.state === 1 || hull < 100); setStyle(this.boat, 'display', on ? '' : 'none'); if (on) { setStyle(this.hull, 'width', `${hull}%`); setFlag(this.boat, 'low', hull <= 35); this.boat.setAttribute('aria-label', `Boot ${hull} Prozent`); }
  }
}
