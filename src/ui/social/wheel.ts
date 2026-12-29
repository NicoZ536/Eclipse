/**
 * Schnellchat. Am PC und mit dem Gamepad ein Rad, das steht, solange die Taste gehalten wird: Maus oder rechter Stick wählen, Loslassen sendet, die Mitte bricht ab.
 * Mausrad und Steuerkreuz blättern zu den übrigen acht. Am Telefon eine Leiste über den Daumen, ein Tipp sendet.
 */
import { viewH } from '../../input/viewport';
import type { QuickId } from '../../contracts/social';
import type { Ui } from '../core/ctx';
import { h, setFlag, setText } from '../core/dom';
import { currentPad } from '../../input/gamepad';
import { icon } from '../icons/icon';
import { accompanied } from '../core/room';
import { hasListeners, inMission, quickChannel } from './logic';
import { QUICK, QUICK_PAGES } from './words';

/** Welches Feld zeigt die Richtung? −1 = Mitte, also nichts. Oben beginnt die Zählung, dann im Uhrzeigersinn. */
export function sector(dx: number, dy: number, n: number, dead: number): number { if (Math.hypot(dx, dy) < dead) return -1; const a = Math.atan2(dx, -dy) / (Math.PI * 2); return Math.round((a + 1) * n) % n; }
/** tote Mitte in Pixeln */ const DEAD = 34;

export class QuickWheel {
  readonly layer = h('div.layer.layer-quick'); private page = 0; private pick = -1; private open = false; private byPad = false; private cx = 0; private cy = 0; private mx = innerWidth / 2; private my = viewH() / 2; private raf = 0; private items: HTMLElement[] = []; private mid = h('span.soc-mid'); private wheel = h('div.soc-wheel', { role: 'group', 'aria-label': 'Schnellchat' }); private strip: HTMLElement | null = null;
  constructor(private ui: Ui) {
    addEventListener('pointermove', (e) => { this.mx = e.clientX; this.my = e.clientY; if (this.open && !this.byPad) this.aim(sector(this.mx - this.cx, this.my - this.cy, 8, DEAD)); }, { passive: true, capture: true });
    addEventListener('blur', (e) => { if (e.target === window) this.close(); }); addEventListener('wheel', (e) => { if (!this.open) return; e.preventDefault(); e.stopImmediatePropagation(); if (Math.abs(e.deltaY) > 2 && performance.now() - this.turned > 160) this.turn(); }, { passive: false, capture: true });
    // Tippt jemand neben die Leiste, gilt sein Tipp dem Spiel; sie macht nur Platz.
    addEventListener('pointerdown', (e) => { if (this.strip && !this.strip.contains(e.target as Node) && !(e.target as Element).closest?.('.soc-key')) this.closeStrip(); }, { passive: true, capture: true });
  }
  private turned = 0;
  get up() { return this.open || !!this.strip; }
  private get audible() { const s = this.ui.app.social; return hasListeners(s, accompanied(this.ui.app.session)); }
  private send(id: QuickId) { const { app } = this.ui; app.social.quick(id, quickChannel(app.social, inMission(app.session))); this.ui.audio.ui('ui_quick'); }

  /** Taste gedrückt oder losgelassen */
  hold(down: boolean) {
    if (!down) { if (!this.open) return; const id = this.pick < 0 ? undefined : QUICK_PAGES[this.page]![this.pick]; this.close(); if (id) this.send(id); return; }
    if (this.open) return; if (!this.audible) return this.ui.toast('Gerade hört dich niemand. Lade jemanden ein.'); if (this.ui.input.device === 'touch') return this.toggleStrip();
    this.open = true; this.byPad = this.ui.input.device === 'gamepad'; this.page = 0; const r = Math.min(230, innerWidth / 2 - 8, viewH() / 2 - 8); this.cx = this.byPad ? innerWidth / 2 : Math.max(r, Math.min(innerWidth - r, this.mx)); this.cy = this.byPad ? viewH() / 2 : Math.max(r, Math.min(viewH() - r, this.my));
    this.wheel.style.left = `${this.cx}px`; this.wheel.style.top = `${this.cy}px`; this.fill(); this.layer.append(this.wheel); this.ui.root.classList.add('wheeling'); this.pick = -2; this.aim(-1); if (this.byPad) this.poll();
  }
  private fill() {
    this.items = QUICK_PAGES[this.page]!.map((id, i) => h('span.soc-spoke', { style: `--x:${Math.sin((i / 8) * Math.PI * 2).toFixed(3)};--y:${(-Math.cos((i / 8) * Math.PI * 2)).toFixed(3)}` }, icon(QUICK[id].icon), h('b', QUICK[id].short)));
    this.wheel.replaceChildren(h('i.soc-disc'), h('i.soc-needle'), this.mid, ...this.items, h('small.soc-turn', this.byPad ? 'Steuerkreuz: weitere' : 'Mausrad: weitere', h('i', { class: this.page ? '' : 'on' }), h('i', { class: this.page ? 'on' : '' })));
  }
  private turn() { this.turned = performance.now(); this.page = (this.page + 1) % QUICK_PAGES.length; const p = this.pick; this.fill(); this.pick = -2; this.aim(p); this.ui.audio.ui('ui_tab'); }
  private aim(i: number) { if (i === this.pick) return; this.pick = i; this.items.forEach((e, k) => setFlag(e, 'on', k === i)); setFlag(this.wheel, 'aimed', i >= 0); this.wheel.style.setProperty('--turn', `${i * 45}deg`); setText(this.mid, i < 0 ? 'Wähle' : QUICK[QUICK_PAGES[this.page]![i]!].text); if (i >= 0) this.ui.audio.ui('hover'); }
  private poll() { let held = true; const step = () => { if (!this.open) return; const p = currentPad(); if (p) { const x = p.axes[2] ?? 0, y = p.axes[3] ?? 0; if (Math.hypot(x, y) > 0.5) this.aim(sector(x, y, 8, 0)); const side = !!(p.buttons[14]?.pressed || p.buttons[15]?.pressed); if (side && !held) this.turn(); held = side; } this.raf = requestAnimationFrame(step); }; this.raf = requestAnimationFrame(step); }
  close() { this.closeStrip(); if (!this.open) return; this.open = false; cancelAnimationFrame(this.raf); this.wheel.remove(); this.ui.root.classList.remove('wheeling'); }

  // ---- Leiste am Telefon
  toggleStrip() {
    if (this.strip) return this.closeStrip(); if (!this.audible) return this.ui.open('chat'); const { ui } = this;
    this.strip = h('div.soc-strip', { role: 'toolbar', 'aria-label': 'Schnellnachrichten' }, h('div.soc-strip-grid.scroll.x', { 'data-keep': 'strip' }, QUICK_PAGES.flat().map((id) => h('button.soc-quick', { type: 'button', 'aria-label': QUICK[id].text, onclick: () => { this.closeStrip(); this.send(id); } }, icon(QUICK[id].icon), h('span', QUICK[id].short))), h('button.soc-quick.write', { type: 'button', onclick: () => { ui.click(); this.closeStrip(); ui.open('chat'); } }, icon('chat'), h('span', 'Schreiben'))));
    this.layer.append(this.strip); ui.audio.ui('open'); ui.root.classList.add('stripped');
  }
  private closeStrip() { if (!this.strip) return; this.strip.remove(); this.strip = null; this.ui.root.classList.remove('stripped'); }
}
