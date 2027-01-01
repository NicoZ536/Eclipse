import './whatis.css';
import type { Command } from '../core/commands';
import type { Ctx } from '../core/module';
import { button, clear, h, iconButton } from '../ui/dom';
import { WAYS } from './ways';
import { WORDS } from './words';

/** Erklärt ein Bedienelement: Name, was es tut, und wohin es gehört */
export interface Told { name: string; text: string; panel: string | null }
const tidy = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
/** Liest die Erklärung dort ab, wo sie ohnehin steht: Hinweistext, Beschriftung des Felds, Name des Fensters. */
export function tell(el: Element): Told | null {
  const panel = el.closest<HTMLElement>('[data-panel]')?.dataset.panel ?? el.closest<HTMLElement>('[data-tab]')?.dataset.tab ?? null, field = el.closest('.ed-field'), lab = field?.querySelector<HTMLElement>('.ed-lab'), act = el.closest<HTMLElement>('button, input, select, textarea, [role=slider], [role=tab], [draggable=true], summary, a');
  if (lab) { const own = act && !act.matches('input, select, textarea') ? tidy(act.title) : ''; const name = tidy([...lab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('')) || tidy(lab.textContent), hint = tidy(lab.title); return { name: own || name, text: own ? `Gehört zum Feld „${name}“.` : hint && hint !== name ? hint.replace(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: `), '') : `Wert von „${name}“. Ziehe am Namen oder tippe eine Zahl ein; auch Rechnungen wie 2*3 gehen. Die Änderung wirkt sofort und lässt sich mit Strg+Z zurücknehmen.`, panel }; }
  const title = tidy((act ?? el).closest<HTMLElement>('[title]')?.title), name = tidy(act?.getAttribute('aria-label')) || tidy(act?.textContent) || tidy(act?.getAttribute('placeholder')); if (!act && !title && !panel) return null;
  if (!act && !title) { const w = WORDS[panel!]; return w ? { name: tidy(document.querySelector(`[data-tab="${CSS.escape(panel!)}"]`)?.textContent) || w.term, text: `Hier kannst du ${w.what}.`, panel } : null; }
  /* „Spielen: Maus und Tasten steuern das Spiel (F5)“ nennt Namen und Erklärung in einem */ const cut = /^(.{2,60}?)[:.] (.+)$/.exec(title); if (cut && (!name || name === title)) return { name: cut[1]!, text: cut[2]!, panel };
  const head = (name || title).slice(0, 80); return { name: head, text: title && title !== head ? title : act?.matches('select') ? 'Auswahl: Klicke, um die Möglichkeiten zu sehen.' : act?.matches('input[type=search]') ? 'Suchfeld: Tippe einen Teil des Namens.' : `Führt „${head}“ aus.`, panel };
}
/** „Was ist das?“: ein Klick auf irgendein Bedienelement erklärt es, statt es auszulösen. */
export class WhatIs {
  private on = false; private box = h('div.wi-box', { hidden: true }); private frame = h('div.wi-frame', { hidden: true }); private at: Element | null = null; private still: (() => void) | null = null;
  constructor(private ctx: Ctx) {}
  get active() { return this.on; }
  readonly commands = (): Command[] => [{ id: 'help.what', title: 'Was ist das? Bedienelement erklären', group: 'Hilfe', key: 'Shift+F1', always: true, run: () => (this.on ? this.stop() : this.start()) }];
  private start() { if (this.on) return; this.on = true; this.ctx.game.mode = 'edit'; if (!this.box.isConnected) document.body.append(this.frame, this.box); document.documentElement.classList.add('wi-on'); addEventListener('pointermove', this.over, true); for (const t of ['pointerdown', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu'] as const) addEventListener(t, this.press, true); addEventListener('keydown', this.key, true); this.still = this.ctx.keys.onEscape(this.stop); this.show({ name: 'Was ist das?', text: 'Klicke irgendetwas an: einen Knopf, ein Feld, ein Fenster. Es wird erklärt, nicht ausgelöst.', panel: null }, null); }
  private stop = () => { if (!this.on) return; this.on = false; document.documentElement.classList.remove('wi-on'); removeEventListener('pointermove', this.over, true); for (const t of ['pointerdown', 'pointerup', 'mousedown', 'click', 'dblclick', 'contextmenu'] as const) removeEventListener(t, this.press, true); removeEventListener('keydown', this.key, true); this.still?.(); this.still = null; this.box.hidden = this.frame.hidden = true; this.at = null; };
  private target(e: Event): Element | null { const x = e.target as Element | null; if (!x || x.closest('.wi-box')) return null; return x.closest('.ed-field') ?? x.closest('button, input, select, textarea, [role=slider], [title]') ?? x.closest('[data-panel], .ed-stage') ?? x; }
  private mark(x: Element | null) { const { frame } = this; frame.hidden = !x; if (!x) return; const r = x.getBoundingClientRect(); Object.assign(frame.style, { left: `${r.left - 2}px`, top: `${r.top - 2}px`, width: `${r.width + 4}px`, height: `${r.height + 4}px` }); }
  private over = (e: PointerEvent) => { const x = this.target(e); if (x !== this.at) { this.at = x; this.mark(x); } };
  private press = (e: Event) => { if ((e.target as Element).closest('.wi-box')) return; e.preventDefault(); e.stopPropagation(); if (e.type !== 'click') return; const x = this.target(e), t = x && (x.matches('.ed-field') ? tell(e.target as Element) : tell(x)); this.mark(x); this.show(t ?? { name: 'Dazu gibt es keine eigene Erklärung', text: 'Klicke den Knopf oder das Feld daneben an, oder suche mit Strg+P.', panel: null }, x); };
  private key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); this.stop(); };
  private show(t: Told, x: Element | null) {
    const { box, ctx } = this, w = t.panel ? WORDS[t.panel] : undefined, def = t.panel ? ctx.dock.panels.find((p) => p.id === t.panel) : undefined, way = t.panel ? WAYS.find((q) => q.panel === t.panel) : undefined;
    clear(box, h('div.ed-row', h('b.ed-grow', t.name), iconButton('close', 'Hilfe beenden (Esc)', this.stop)), h('p', t.text), def && w && !t.text.includes(w.what) ? h('p.ed-dim', `Fenster „${def.title}“: ${w.what}.`) : null, way ? button(`Anleitung: ${way.title}`, () => { this.stop(); void ctx.commands.run('help.way', way.id); }, { icon: 'play' }) : null); box.hidden = false;
    const b = box.getBoundingClientRect(), r = x?.getBoundingClientRect(); if (!r) { box.style.left = `${(innerWidth - b.width) / 2}px`; box.style.top = '56px'; return; } const under = r.bottom + b.height + 10 < innerHeight, tall = r.height > innerHeight * 0.5; box.style.left = `${Math.max(6, Math.min(r.left, innerWidth - b.width - 6))}px`; box.style.top = `${tall ? r.top + 40 : under ? r.bottom + 8 : Math.max(6, r.top - b.height - 8)}px`;
  }
}
