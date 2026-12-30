import { drag, h } from '../../ui/dom';
import { KINDS, type Kind, type Tape, timeText } from './tape';

export const TINT: Record<Kind, string> = { input: '#9ec7ff', move: '#7fb98a', hit: '#dfa94c', trigger: '#c9a0ea', anim: '#6fc7c2', ai: '#e58fb0', game: '#d9b36a', value: '#a7a1b2', fault: '#e0705f' };
const HEAD = 20, LABEL = 92;
/** Zeitablauf in Spuren: je Art eine Zeile, jeder Strich ein Ereignis. Klick setzt die Marke, Ziehen verschiebt sie, Rad vergrößert, Umschalt+Ziehen rollt. */
export function lanes(o: { tape(): Tape | null; kinds(): readonly Kind[]; cursor(): number; now(): number | null; split(): number | null; seek(t: number, end: boolean): void; toggle(k: Kind): void; hidden(k: Kind): boolean }) {
  const canvas = h<HTMLCanvasElement>('canvas'), el = h('div.rc-lanes', { tabindex: '0', role: 'slider', 'aria-label': 'Zeitleiste', title: 'Klicken oder ziehen: Zeitpunkt wählen · Mausrad: vergrößern · Umschalt+Ziehen: verschieben · Doppelklick: alles zeigen' }, canvas), names = h('div.rc-names');
  let a = 0, b = 1, auto = true, w = 0, hh = 0;
  const span = () => { const t = o.tape(); return t ? { from: t.from, to: Math.max(t.from + 60, t.ticks) } : { from: 0, to: 600 }; }, fit = () => { const s = span(); a = s.from; b = s.to; auto = true; }, x = (t: number) => ((t - a) / (b - a)) * w, tick = (px: number) => a + (px / Math.max(1, w)) * (b - a), hold = (t: number) => { const s = span(); return Math.max(s.from, Math.min(s.to, Math.round(t))); };
  const rowH = () => Math.max(13, Math.min(24, (hh - HEAD) / Math.max(1, o.kinds().length)));
  const draw = () => {
    if (auto) fit(); const g = canvas.getContext('2d')!, k = devicePixelRatio || 1; if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(hh * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(hh * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, hh);
    const tape = o.tape(), kinds = o.kinds(), H = rowH(); names.style.setProperty('--row', `${H}px`); g.font = "11px ui-monospace, Menlo, Consolas, monospace"; g.textBaseline = 'middle';
    const steps = [6, 30, 60, 300, 600, 1800, 3600, 18000, 36000], step = steps.find((s) => (s / (b - a)) * w > 64) ?? 72000; g.fillStyle = '#9a94a4'; g.strokeStyle = '#36333f'; g.lineWidth = 1; for (let t = Math.ceil(a / step) * step; t <= b; t += step) { const px = Math.round(x(t)) + 0.5; g.beginPath(); g.moveTo(px, HEAD - 5); g.lineTo(px, hh); g.stroke(); g.fillText(timeText(t), px + 3, HEAD / 2 - 1); }
    kinds.forEach((_k, i) => { if (i % 2) { g.fillStyle = '#ffffff07'; g.fillRect(0, HEAD + i * H, w, H); } }); if (!tape) return;
    // Je Spur und Bildpunkt höchstens ein Strich: So bleiben auch Tausende Ereignisse schnell gezeichnet.
    const row = new Map(kinds.map((k, i) => [k, i])), last = new Map<Kind, number>(), dense = new Map<Kind, number>();
    for (const e of tape.events) { if (e.t < a || e.t > b) continue; const i = row.get(e.k); if (i === undefined || o.hidden(e.k)) continue; const px = Math.floor(x(e.t)); if (last.get(e.k) === px) { dense.set(e.k, (dense.get(e.k) ?? 0) + 1); continue; } last.set(e.k, px); g.fillStyle = TINT[e.k]; g.globalAlpha = 0.85; g.fillRect(px, HEAD + i * H + 3, e.k === 'fault' ? 3 : 2, H - 6); }
    g.globalAlpha = 1; for (const m of tape.marks) { const px = Math.round(x(m.t)); g.fillStyle = m.why === 'guard' ? '#dfa94c' : '#e0705f'; g.beginPath(); g.moveTo(px - 5, HEAD - 8); g.lineTo(px + 5, HEAD - 8); g.lineTo(px, HEAD); g.fill(); }
    const line = (t: number, c: string, wide = 1) => { const px = Math.round(x(t)); if (px < -2 || px > w + 2) return; g.fillStyle = c; g.fillRect(px, 0, wide, hh); }, s = o.split(), n = o.now(); if (s !== null) line(s, '#e0705f', 2); if (n !== null) line(n, '#7fb98a', 2); line(o.cursor(), '#f2c766', 2);
    const px = x(o.cursor()); if (px >= 0 && px <= w) { const text = timeText(o.cursor()), tw = g.measureText(text).width + 10, at = Math.min(w - tw, Math.max(0, px - tw / 2)); g.fillStyle = '#f2c766'; g.fillRect(at, 0, tw, 15); g.fillStyle = '#17140c'; g.fillText(text, at + 5, 8); }
  };
  new ResizeObserver(() => { const r = el.getBoundingClientRect(); w = Math.floor(r.width); hh = Math.floor(r.height); draw(); }).observe(el);
  el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true }); const r = el.getBoundingClientRect(), a0 = a, b0 = b; if (e.shiftKey) { drag(e, (dx) => { const s = span(), d = Math.max(s.from - a0, Math.min(s.to - b0, (-dx / w) * (b0 - a0))); a = a0 + d; b = b0 + d; auto = false; draw(); }); return; } o.seek(hold(tick(e.clientX - r.left)), false); drag(e, (_x, _y, m) => o.seek(hold(tick(m.clientX - r.left)), false), () => o.seek(o.cursor(), true)); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); const r = el.getBoundingClientRect(), at = tick(e.clientX - r.left), s = span(), k = e.deltaY > 0 ? 1.25 : 0.8, len = Math.max(30, Math.min(s.to - s.from, (b - a) * k)); if (len >= s.to - s.from) { fit(); draw(); return; } const f = (at - a) / (b - a); a = Math.max(s.from, Math.min(s.to - len, at - f * len)); b = a + len; auto = false; draw(); }, { passive: false });
  el.addEventListener('dblclick', () => { fit(); draw(); });
  el.addEventListener('keydown', (e) => { const n = e.shiftKey ? 60 : 1, to = { ArrowLeft: o.cursor() - n, ArrowRight: o.cursor() + n, Home: span().from, End: span().to }[e.key]; if (to === undefined) return; e.preventDefault(); e.stopPropagation(); o.seek(hold(to), true); });
  const labels = () => names.replaceChildren(...o.kinds().map((k) => h('button', { type: 'button', 'aria-pressed': String(!o.hidden(k)), title: `${KINDS[k]} ein- oder ausblenden`, onclick: () => { o.toggle(k); labels(); draw(); }, style: `--tint:${TINT[k]}` }, KINDS[k]))); labels();
  return { el: h('div.rc-track', { style: `--label:${LABEL}px` }, names, el), draw, labels, /** Rückt einen Zeitpunkt ins Sichtbare */ show(t: number) { if (t < a || t > b) { const len = b - a, s = span(); a = Math.max(s.from, Math.min(s.to - len, t - len / 2)); b = a + len; } }, reset() { fit(); draw(); } };
}
