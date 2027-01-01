import './coach.css';
import type { Ctx } from '../core/module';
import { button, clear, drag, h, iconButton } from '../ui/dom';

/** Ein Schritt einer Anleitung am echten Bedienelement */
export interface Step {
  title: string; text: string;
  /** Wo es steht: Merkmal wie in CSS, mit `|Text` nur Treffer, in denen der Text steht; `game` = Bild des Spiels; fehlt = keine Stelle */ at?: string;
  /** Tasten, die dasselbe tun */ keys?: string;
  /** bereitet den Schritt vor: Fenster öffnen, Reiter wählen */ enter?(ctx: Ctx): unknown;
  /** Liefert die Frage „getan?“. Ist sie einmal wahr, geht es von selbst weiter. */ watch?(ctx: Ctx): () => boolean;
}
export interface Guide { id: string; title: string; steps: readonly Step[]; /** läuft vor dem ersten Schritt; `false` bricht ab */ begin?(ctx: Ctx): Promise<boolean | void>; }

/** Führt durch eine Anleitung: ein Kärtchen erklärt, ein Rahmen zeigt die Stelle. Nichts ist gesperrt, jederzeit lässt sich weiterarbeiten oder abbrechen. */
export class Coach {
  private card = h('section.ed-coach', { role: 'dialog', 'aria-label': 'Anleitung', hidden: true, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.stop(); } } }); private ring = h('div.ed-coach-ring', { hidden: true, 'aria-hidden': 'true' });
  private guide: Guide | null = null; private at = 0; private timer = 0; private asked: (() => boolean) | null = null; private won = 0; /** vom Benutzer verschoben */ private moved: { x: number; y: number } | null = null; private nr = 0; /** so lange (Takte) ist das Ziel des Schritts schon nicht zu sehen */ private lost = 0; /** Ende einer Anleitung; `whole` = bis zum letzten Schritt */ readonly ended = new Set<(g: Guide, whole: boolean) => void>();
  /** Fenster, in dem zuletzt gearbeitet wurde: Das Kärtchen weicht ihm aus */ private work: Element | null = null; /** letzter Tastendruck außerhalb des Kärtchens */ private typed = 0;
  constructor(private ctx: Ctx) { document.body.append(this.ring, this.card); document.addEventListener('pointerdown', (e) => { if (this.guide && !this.card.contains(e.target as Node)) { const p = (e.target as Element).closest?.('[data-panel]'); if (p) this.work = p; } }, { capture: true, passive: true }); document.addEventListener('keydown', (e) => { if (!this.card.contains(e.target as Node)) this.typed = Date.now(); }, { capture: true, passive: true }); }
  /** Wer gerade tippt oder etwas auswählt, wird nicht unterbrochen: Der nächste Schritt öffnet womöglich ein Fenster und nähme ihm den Fokus. */
  private get occupied(): boolean { return Date.now() - this.typed < 1500 || !!document.querySelector('dialog[open], .pk'); }
  get running(): string | null { return this.guide?.id ?? null; } get step(): number { return this.at; }
  async start(g: Guide): Promise<void> { this.stop(); const nr = ++this.nr; if (g.begin && (await g.begin(this.ctx)) === false) return; if (nr !== this.nr) return; this.guide = g; this.moved = this.work = null; await this.show(0); this.timer = window.setInterval(() => this.tick(), 200); }
  stop(whole = false): void { this.nr++; const g = this.guide; clearInterval(this.timer); this.guide = null; this.asked = null; this.card.hidden = this.ring.hidden = true; if (g) for (const f of this.ended) f(g, whole); }

  private async show(n: number) {
    const g = this.guide; if (!g) return; const s = g.steps[n]!; this.at = n; this.won = 0; this.lost = 0; this.card.classList.remove('aside'); this.asked = null; const held = this.card.contains(document.activeElement), last = n === g.steps.length - 1;
    const head = h('header', h('b', s.title), h('small', g.steps.length > 1 ? `${n + 1} von ${g.steps.length}` : ''), button('Zurück zur Anleitung', () => void this.show(this.at), { title: 'Holt das Fenster dieses Schritts wieder nach vorn' }), iconButton('close', 'Anleitung beenden', () => this.stop(), { cls: 'small' })), next = button(last ? 'Fertig' : 'Weiter', () => { if (last) this.stop(true); else void this.show(n + 1); }, { primary: true });
    head.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button')) return; e.preventDefault(); const r = this.card.getBoundingClientRect(); drag(e, (dx, dy) => { this.moved = { x: r.left + dx, y: r.top + dy }; this.place(); }); });
    clear(this.card, head, h('p', { 'aria-live': 'polite' }, s.text), h('footer', s.keys ? h('kbd', s.keys) : null, h('span.ed-coach-ok', { hidden: true }, 'Geschafft'), h('span.ed-coach-wait.ed-dim', { hidden: true }, 'Lädt …'), h('span.ed-grow'), n === 0 ? button('Überspringen', () => this.stop()) : button('Zurück', () => void this.show(n - 1)), next)); this.card.hidden = false; this.place();
    const wait = this.card.querySelector<HTMLElement>('.ed-coach-wait')!, slow = window.setTimeout(() => { wait.hidden = false; }, 400);
    try { await s.enter?.(this.ctx); } catch (e) { this.ctx.log('warn', e instanceof Error ? e.message : String(e)); } finally { clearTimeout(slow); wait.hidden = true; }
    if (this.guide !== g || this.at !== n) return; this.asked = s.watch?.(this.ctx) ?? null; this.place(); const now = document.activeElement; /* Bis das Fenster offen ist, tippt jemand vielleicht schon woanders */ if ((held || n === 0) && (this.card.contains(now) || !now?.matches('input, textarea, select, [contenteditable]'))) next.focus({ preventScroll: true });
  }
  private tick() {
    if (!this.guide) return; /* Wer inzwischen woanders arbeitet, dem steht kein Kärtchen im Weg: Es macht sich am unteren Rand klein und wird wieder groß, sobald sein Ziel da ist. */ if (this.card.contains(document.activeElement) && !this.lost) { /* gerade bedient */ } else if (this.guide.steps[this.at]?.at && !this.target() && this.card.querySelector<HTMLElement>('.ed-coach-wait')?.hidden) { if (++this.lost === 8) this.card.classList.add('aside'); } else if (this.lost) { this.lost = 0; this.card.classList.remove('aside'); } this.place(); if (this.won) { if (Date.now() - this.won > 900 && !this.occupied) { if (this.at < this.guide.steps.length - 1) void this.show(this.at + 1); else this.won = 0; } return; }
    if (this.asked?.()) { this.asked = null; this.won = Date.now(); this.card.querySelector<HTMLElement>('.ed-coach-ok')!.hidden = false; }
  }
  private target(): DOMRect | null {
    const at = this.guide?.steps[this.at]?.at; if (!at) return null; const [where = '', text] = at.split('|'), l = at === 'game' ? [this.ctx.game.frame] : [...document.querySelectorAll<HTMLElement>(where)].filter((e) => !text || e.textContent!.includes(text)); for (const e of l) { const q = e.getBoundingClientRect(), home = at === 'game' ? null : e.parentElement?.closest('[data-panel]')?.getBoundingClientRect(); /* Was aus seinem Fenster herausgerollt ist, ist nicht zu sehen: Der Rahmen läge sonst über dem Nachbarn */ const r = home ? new DOMRect(Math.max(q.left, home.left), Math.max(q.top, home.top), Math.min(q.right, home.right) - Math.max(q.left, home.left), Math.min(q.bottom, home.bottom) - Math.max(q.top, home.top)) : q; if (r.width > 1 && r.height > 1 && !e.closest('.away')) return r; } return null;
  }
  /** Rückt den Rahmen auf sein Ziel und das Kärtchen daneben, ohne es zu verdecken. */
  private place() {
    const t = this.target(), c = this.card, w = c.offsetWidth, hh = c.offsetHeight, W = innerWidth, H = innerHeight, gap = 14; this.ring.hidden = !t; if (t) { const x = Math.max(2, t.left - 4), y = Math.max(2, t.top - 4); Object.assign(this.ring.style, { left: `${x}px`, top: `${y}px`, width: `${Math.min(W - 2, t.right + 4) - x}px`, height: `${Math.min(H - 2, t.bottom + 4) - y}px` }); }
    const fit = (x: number, y: number) => ({ x: Math.max(8, Math.min(W - w - 8, x)), y: Math.max(8, Math.min(H - hh - 8, y)) }); let p: { x: number; y: number } | null = c.classList.contains('aside') ? fit((W - w) / 2, H - hh - 34) : this.moved ? fit(this.moved.x, this.moved.y) : null;
    if (!p && !t) p = fit((W - w) / 2, H - hh - 48); else if (!p && t) {
      const spots = [t.right + gap + w < W && fit(t.right + gap, t.top), t.left - gap - w > 0 && fit(t.left - gap - w, t.top), t.bottom + gap + hh < H && fit(t.left + (t.width - w) / 2, t.bottom + gap), t.top - gap - hh > 0 && fit(t.left + (t.width - w) / 2, t.top - gap - hh)].filter((s) => !!s), b = this.work?.isConnected && !this.work.closest('.away') ? this.work.getBoundingClientRect() : null;
      p = (b && spots.find((s) => s.x >= b.right || s.x + w <= b.left || s.y >= b.bottom || s.y + hh <= b.top)) ?? spots[0] ?? fit(t.left + 16, t.top + 50);
    }
    if (!p) return; c.style.left = `${p.x}px`; c.style.top = `${p.y}px`;
  }
}
