import type { Ui } from './ctx';

const SEL = 'button:not(:disabled),input,textarea,select,[tabindex="0"]';
/** Sichtbare Bedienelemente der obersten Ebene. */
function focusables(root: HTMLElement): HTMLElement[] {
  const scope = root.querySelector('.ask-veil') ?? root.querySelector('.dialog-veil') ?? root.querySelector('.layer-panel .veil') ?? root.querySelector('.layer-screen');
  return scope ? [...scope.querySelectorAll<HTMLElement>(SEL)].filter((e) => e.getClientRects().length > 0) : [];
}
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
  const list = focusables(root); if (!list.length) return; const cur = document.activeElement as HTMLElement | null, at = cur ? list.indexOf(cur) : -1;
  if (at < 0) return list[0]!.focus();
  if (cur instanceof HTMLInputElement && cur.type === 'range' && dx) { cur.stepUp(dx); cur.dispatchEvent(new Event('input')); return; }
  const n = pickInDirection(cur!.getBoundingClientRect(), list.map((e, i) => ({ r: e.getBoundingClientRect(), i })).filter((x) => x.i !== at), dx, dy);
  if (n >= 0) { list[n]!.focus(); list[n]!.scrollIntoView({ block: 'nearest' }); }
}
/** Menüs mit Pfeiltasten und Gamepad bedienen. */
export function installFocusNav(ui: Ui, back: () => void) {
  const active = () => ui.app.screen !== 'game' || ui.root.classList.contains('busy');
  addEventListener('keydown', (e) => {
    if (!active() || e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'range')) return;
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (!d) return;
    if (e.target instanceof HTMLInputElement && d[0]) return; e.preventDefault(); moveFocus(ui.root, d[0]!, d[1]!);
  });
  let held = 0, next = 0;
  ui.app.on('frame', () => {
    const p = navigator.getGamepads?.().find((g) => g?.connected && g.mapping === 'standard'); if (!p || !active()) { held = 0xffff; return; }
    const on = (i: number) => !!p.buttons[i]?.pressed, ax = p.axes[0] ?? 0, ay = p.axes[1] ?? 0;
    const dx = on(15) || ax > 0.6 ? 1 : on(14) || ax < -0.6 ? -1 : 0, dy = on(13) || ay > 0.6 ? 1 : on(12) || ay < -0.6 ? -1 : 0;
    const bits = (dx || dy ? 1 : 0) | (on(0) ? 2 : 0) | (on(1) ? 4 : 0), down = bits & ~held, now = performance.now();
    if (dx || dy) { if (down & 1) { moveFocus(ui.root, dx, dx ? 0 : dy); next = now + 380; } else if (held !== 0xffff && now > next) { moveFocus(ui.root, dx, dx ? 0 : dy); next = now + 130; } }
    if (down & 2) (document.activeElement as HTMLElement | null)?.click(); if (down & 4) back();
    held = held === 0xffff && bits ? 0xffff : bits;
  });
}
