/** Heiligtum: Anordnung der Verbesserungen als Sternbild und Rechenhilfe für den Tausch. Reine Funktionen. */
import type { ResourceId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { exchangeYield } from '../../../meta/actions';
import { noise } from './engrave';
import { swell } from '../../icons/engraving';

export interface Star { x: number; y: number }
/** Plätze in Prozent der Bühne: äußerer Kreis (ab 13 abwechselnd auf zwei Bahnen), Gelübde innen als Dreieck. */
export function constellation(outer: number, inner: number): { outer: Star[]; inner: Star[] } {
  const ring = (n: number, rx: number, ry: number, turn: number, alt = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn, k = alt && i % 2 ? 1 - alt : 1; return { x: 50 + Math.cos(a) * rx * k, y: 50 + Math.sin(a) * ry * k }; });
  return { outer: ring(outer, 40, 38, -Math.PI / 2, outer > 12 ? 0.3 : 0), inner: ring(inner, inner > 3 ? 21 : 17, inner > 3 ? 19 : 14.5, -Math.PI / 2) };
}
/** Verbindungslinien: Nachbarn im Kreis und die Gelübde untereinander. */
export function links(outer: number, inner: number): { ring: [number, number][]; vow: [number, number][] } {
  const loop = (n: number): [number, number][] => (n < 2 ? [] : Array.from({ length: n === 2 ? 1 : n }, (_, i) => [i, (i + 1) % n])); return { ring: loop(outer), vow: loop(inner) };
}
/** Kleinster Einsatz mit demselben Ertrag, damit beim Tausch nichts verfällt. */
export function leanAmount(p: ProfileSave, from: ResourceId, to: ResourceId, amount: number): number {
  const out = exchangeYield(p, from, to, amount); if (out < 1) return amount; let lo = 1, hi = amount;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (exchangeYield(p, from, to, mid) >= out) hi = mid; else lo = mid + 1; } return lo;
}
/** Gestochener Nachthimmel: Bahnen, Strahlen, Sterne. */
export function skySvg(): string {
  let d = ''; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r0 = i % 6 ? 236 : 220, r1 = i % 6 ? 246 : 262; d += swell(300 + Math.cos(a) * r0, 300 + Math.sin(a) * r0, 300 + Math.cos(a) * r1, 300 + Math.sin(a) * r1, 1.6, 0.3); }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r1 = i % 2 ? 62 : 74; d += swell(300 + Math.cos(a) * 46, 300 + Math.sin(a) * 46, 300 + Math.cos(a) * r1, 300 + Math.sin(a) * r1, 1.4, 0.2); }
  let stars = ''; for (let i = 0; i < 90; i++) { const x = noise(i * 3.1) * 1000 - 200, y = noise(i * 5.7) * 600, s = 0.8 + noise(i * 9.3) * 2.4; stars += s > 2.5 ? `M${x} ${y - s * 2.6}L${x + s * 0.5} ${y - s * 0.5}L${x + s * 2.6} ${y}L${x + s * 0.5} ${y + s * 0.5}L${x} ${y + s * 2.6}L${x - s * 0.5} ${y + s * 0.5}L${x - s * 2.6} ${y}L${x - s * 0.5} ${y - s * 0.5}Z` : `M${x - s / 2} ${y}a${s / 2} ${s / 2} 0 1 0 ${s} 0a${s / 2} ${s / 2} 0 1 0 ${-s} 0Z`; }
  const ring = (r: number, w: number, dash = '') => `<circle cx="300" cy="300" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
  return `<svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${stars}" opacity=".55"/></svg><svg viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true" opacity=".34"><path d="${d}"/>${ring(230, 1)}${ring(224, 0.5)}${ring(120, 0.7, '2 7')}${ring(42, 1)}</svg>`;
}
