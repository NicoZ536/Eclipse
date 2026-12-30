import type { Picture } from './game';

/** Überträgt ein Bild aus dem Spielteil auf eine Leinwand des Editors. */
export function paint(c: HTMLCanvasElement, p: Picture | null) { const g = c.getContext('2d')!; if (!p) { g.clearRect(0, 0, c.width, c.height); return; } c.width = p.w; c.height = p.h; const d = g.createImageData(p.w, p.h); d.data.set(p.data); g.putImageData(d, 0, 0); }
