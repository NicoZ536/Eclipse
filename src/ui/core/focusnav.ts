import type { Ui } from './ctx';

const SEL = 'button:not(:disabled),a[href],summary,input:not(:disabled),textarea,select,[tabindex="0"]';
const STEP = 64, STICK_SPEED = 1100;

/** Oberste offene Ebene: nur sie nimmt Tasten, Gamepad und Fokus an. Störungen liegen auch über Rückfragen. */
export const topLayer = (root: HTMLElement): HTMLElement | null => root.querySelector<HTMLElement>('.sys-veil') ?? root.querySelector<HTMLElement>('.ask-veil') ?? root.querySelector<HTMLElement>('.dialog-veil') ?? root.querySelector<HTMLElement>('.layer-panel .veil') ?? root.querySelector<HTMLElement>('.layer-screen');
const visible = (e: HTMLElement) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
const focusables = (scope: HTMLElement) => [...scope.querySelectorAll<HTMLElement>(SEL)].filter((e) => visible(e) && !e.closest('[inert]'));

// ---------------------------------------------------------------- Fokus setzen, merken, zurückgeben
/** Startpunkt einer Ansicht: ausgezeichnetes Element, gewählter Reiter, Hauptknopf, sonst das erste. */
export function initialFocus(scope: HTMLElement): HTMLElement | null {
  const list = focusables(scope); for (const q of ['[data-autofocus]', '[role="tab"][aria-selected="true"]', '.btn.primary', '[aria-pressed="true"],[aria-checked="true"]']) { const e = list.find((x) => x.matches(q)); if (e) return e; }
  return list[0] ?? null;
}
export interface FocusMark { el: HTMLElement; fk?: string }
/** Merkt den Fokus, bevor sich etwas darüberlegt; `fk` findet ihn wieder, wenn die Ansicht neu gebaut wurde. */
export const markFocus = (root: HTMLElement, e: Element | null = document.activeElement): FocusMark | null => (e instanceof HTMLElement && e !== root && root.contains(e) ? { el: e, fk: e.dataset.fk } : null);
export function restoreFocus(root: HTMLElement, m: FocusMark | null): boolean {
  const scope = topLayer(root); if (!scope || !m) return false; const e = m.el.isConnected && scope.contains(m.el) ? m.el : m.fk ? scope.querySelector<HTMLElement>(`[data-fk="${CSS.escape(m.fk)}"]`) : null;
  if (!e || !visible(e)) return false; e.focus({ preventScroll: true }); return document.activeElement === e;
}

// ---------------------------------------------------------------- Rollen
interface Span { scrollTop: number; scrollHeight: number; clientHeight: number }
/** Lässt sich der Bereich in dieser Richtung noch rollen? */
export const canScroll = (e: Span, dy: number) => (dy > 0 ? e.scrollHeight - e.clientHeight - e.scrollTop > 2 : e.scrollTop > 2);
const areas = (scope: HTMLElement) => [...scope.querySelectorAll<HTMLElement>('.scroll:not([role="tablist"])')].filter((e) => e.scrollHeight - e.clientHeight > 4 && visible(e));
/** Bereich, den Text zum Lesen füllt: der größte ohne Fokus darin, außer er ist selbst fokussiert. */
function readingArea(scope: HTMLElement, cur: Element | null): HTMLElement | null {
  const list = areas(scope), own = list.find((e) => e === cur); if (own) return own; const size = (e: HTMLElement) => e.clientWidth * e.clientHeight, free = list.filter((e) => !e.contains(cur));
  return (free.length ? free : list).sort((a, b) => size(b) - size(a))[0] ?? null;
}
const boxOf = (e: Element | null, scope: HTMLElement, dy: number) => { for (let p = e; p && scope.contains(p); p = p.parentElement) if (p.classList.contains('scroll') && p.scrollHeight - p.clientHeight > 4 && canScroll(p, dy)) return p as HTMLElement; return null; };

// ---------------------------------------------------------------- Bewegen
/** Nächstes Element in einer Richtung: Abstand entlang der Achse plus gewichtete Querabweichung. */
export function pickInDirection(from: DOMRect, list: { r: DOMRect; i: number }[], dx: number, dy: number): number {
  const cx = from.x + from.width / 2, cy = from.y + from.height / 2; let best = -1, bs = Infinity;
  for (const { r, i } of list) {
    const x = r.x + r.width / 2 - cx, y = r.y + r.height / 2 - cy, along = x * dx + y * dy; if (along < 4) continue;
    const s = along + Math.abs(x * dy - y * dx) * 2.4; if (s < bs) { bs = s; best = i; }
  }
  return best;
}
export function moveFocus(root: HTMLElement, dx: number, dy: number) {
  const scope = topLayer(root); if (!scope) return; const list = focusables(scope), cur = document.activeElement as HTMLElement | null, at = cur ? list.indexOf(cur) : -1;
  if (at < 0) return initialFocus(scope)?.focus();
  if (cur instanceof HTMLInputElement && cur.type === 'range' && dx) { cur.stepUp(dx); cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); return; }
  const from = cur!.getBoundingClientRect(), n = pickInDirection(from, list.map((e, i) => ({ r: e.getBoundingClientRect(), i })).filter((x) => x.i !== at), dx, dy), to = list[n];
  if (dy) {
    // Text zwischen zwei Knöpfen soll man lesen können: erst rollen, dann springen.
    const box = boxOf(cur, scope, dy); if (box) { const b = box.getBoundingClientRect(), r = to && box !== to && box.contains(to) ? to.getBoundingClientRect() : null; if (!r || (dy > 0 ? r.top - b.bottom : b.top - r.bottom) > STEP) return void box.scrollBy(0, dy * STEP); }
    const reading = cur!.classList.contains('scroll'); if (reading && to) { const r = to.getBoundingClientRect(); if (r.right < from.left || r.left > from.right) return; } // am Textende nicht zur Seite springen
    if (!to) { const a = readingArea(scope, cur); if (a && canScroll(a, dy)) a.scrollBy(0, dy * STEP); return; }
  }
  if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
/** Tabulator läuft im offenen Fenster im Kreis. */
function cycleFocus(root: HTMLElement, step: number) {
  const scope = topLayer(root); if (!scope) return; const list = focusables(scope); if (!list.length) return; const at = list.indexOf(document.activeElement as HTMLElement), e = at < 0 ? (step > 0 ? initialFocus(scope)! : list[list.length - 1]!) : list[(at + step + list.length) % list.length]!;
  e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** Menüs mit Tastatur und Gamepad bedienen. */
export function installFocusNav(ui: Ui, back: () => void) {
  const { root } = ui, busy = () => root.classList.contains('busy'), active = () => ui.app.screen !== 'game' || busy();
  /** Liegt Tab auf dem Inventar, schließt die Taste es dort wieder (siehe src/input/keyboard.ts). */
  const closes = () => ui.app.screen === 'game' && ui.panel === 'inventory' && ui.app.settings.keys.inventory === 'Tab' && !root.querySelector('.ask-veil,.dialog-veil');
  addEventListener('keydown', (e) => {
    if (e.code !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey || !busy() || (!e.shiftKey && closes())) return; e.preventDefault(); cycleFocus(root, e.shiftKey ? -1 : 1);
  }, true);
  addEventListener('keydown', (e) => {
    if (!active() || e.defaultPrevented) return; const t = e.target;
    if (t instanceof HTMLTextAreaElement) return;
    if (e.code === 'PageDown' || e.code === 'PageUp') { const s = topLayer(root), d = e.code === 'PageDown' ? 1 : -1; if (!s || boxOf(t as Element, s, d)) return; const a = readingArea(s, t as Element); if (a) { e.preventDefault(); a.scrollBy(0, d * a.clientHeight * 0.85); } return; }
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (!d) return;
    if (t instanceof HTMLInputElement && d[0]) return; e.preventDefault(); moveFocus(root, d[0]!, d[1]!);
  });
  let held = 0, next = 0, page: HTMLElement | null = null, rest = 0;
  ui.app.on('frame', ({ dt }) => {
    const p = navigator.getGamepads?.().find((g) => g?.connected && g.mapping === 'standard'); if (!p || !active()) { held = 0xffff; page = null; return; }
    const on = (i: number) => !!p.buttons[i]?.pressed, ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0, ry = p.axes[3] ?? 0;
    const dx = on(15) || ax > 0.6 ? 1 : on(14) || ax < -0.6 ? -1 : 0, dy = on(13) || ay > 0.6 ? 1 : on(12) || ay < -0.6 ? -1 : 0;
    const bits = (dx || dy ? 1 : 0) | (on(0) ? 2 : 0) | (on(1) ? 4 : 0), down = bits & ~held, now = performance.now();
    if (dx || dy) { if (down & 1) { moveFocus(root, dx, dx ? 0 : dy); next = now + 380; } else if (held !== 0xffff && now > next) { moveFocus(root, dx, dx ? 0 : dy); next = now + 130; } }
    // Rechter Stick rollt den Lesetext, ohne den Fokus zu bewegen.
    if (Math.abs(ry) > 0.22) { const s = topLayer(root); if (!page?.isConnected) { page = s && readingArea(s, document.activeElement); rest = 0; } rest += ry * Math.abs(ry) * STICK_SPEED * Math.min(dt, 0.1); const px = Math.trunc(rest); if (page && px) { rest -= px; page.scrollTop += px; } } else page = null;
    if (down & 2) { const s = topLayer(root), c = document.activeElement as HTMLElement | null; if (s && c && s.contains(c)) c.click(); else if (s) initialFocus(s)?.focus(); }
    if (down & 4) back();
    held = held === 0xffff && bits ? 0xffff : bits;
  });
}
