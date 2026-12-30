import * as THREE from 'three';
import type { ViewPointer, ViewTool } from '../../game/view';
import type { Kit } from '../../game/kit';

export interface Spot { x: number; y: number; z: number }
export interface Measured { /** Strecke für Strecke */ legs: number[]; total: number; /** Luftlinie Anfang bis Ende */ direct: number; rise: number; /** Winkel an der letzten Ecke, Grad */ angle: number | null; /** von der Fläche umschlossen, wenn geschlossen (m²) */ area: number | null; /** Laufzeit des Helden (s) */ walk: number; speed: number }
export interface MeasurePart { on: boolean; readonly points: readonly Spot[]; clear(): void; undo(): void; result(): Measured | null; changed: (() => void) | null; /** Kreis um den ersten Punkt statt Strecke */ circle: boolean }

/** Rechnet Längen, Winkel und Fläche eines Wegs aus Punkten. */
export function measure(p: readonly Spot[], speed: number, circle = false): Measured | null {
  if (p.length < 2) return null; const legs: number[] = []; for (let i = 1; i < p.length; i++) legs.push(Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.y - p[i - 1]!.y, p[i]!.z - p[i - 1]!.z)); const total = legs.reduce((a, b) => a + b, 0), a = p[0]!, z = p[p.length - 1]!, l = p.length;
  let angle: number | null = null; if (l > 2) { const u = p[l - 3]!, v = p[l - 2]!, w = p[l - 1]!, ax = u.x - v.x, az = u.z - v.z, bx = w.x - v.x, bz = w.z - v.z, n = Math.hypot(ax, az) * Math.hypot(bx, bz); if (n > 1e-6) angle = (Math.acos(Math.min(1, Math.max(-1, (ax * bx + az * bz) / n))) * 180) / Math.PI; }
  let area: number | null = null; if (circle) area = Math.PI * legs[0]! ** 2; else if (l > 2) { let s = 0; for (let i = 0; i < l; i++) { const q = p[i]!, r = p[(i + 1) % l]!; s += q.x * r.z - r.x * q.z; } area = Math.abs(s) / 2; }
  return { legs, total, direct: Math.hypot(z.x - a.x, z.y - a.y, z.z - a.z), rise: z.y - a.y, angle, area, walk: speed > 0 ? total / speed : 0, speed };
}

/** Messen im Bild: Klick setzt Punkte, dazwischen stehen die Längen. Klick auf ein Objekt nimmt dessen Mitte am Boden. */
export default (kit: Kit): MeasurePart => {
  const { view } = kit, points: Spot[] = [], layer = 'messen'; let on = false, hover: Spot | null = null, circle = false, labels: HTMLElement | null = null, drawn = '';
  const line = new THREE.LineBasicMaterial({ color: '#ffd35c', depthTest: false, transparent: true }), dash = new THREE.LineBasicMaterial({ color: '#ffd35c', depthTest: false, transparent: true, opacity: 0.45 }), dot = new THREE.MeshBasicMaterial({ color: '#ffd35c', depthTest: false, transparent: true });
  const at = (p: ViewPointer): Spot | null => { const g = view.groundAt(p.x, p.y) ?? p.ground; if (!g) return null; if (p.ctrl) return { x: Math.round(g.x), y: 0, z: Math.round(g.z) }; return { x: g.x, y: 0, z: g.z }; };
  const path = () => (hover && on && points.length && !(circle && points.length > 1) ? [...points, hover] : points);
  const draw = () => {
    const l = path(), key = JSON.stringify([l, circle, on]); if (key === drawn) return; drawn = key; view.clear(layer); const g = view.layer(layer); if (!l.length) return; const put = (a: Spot[], m: THREE.LineBasicMaterial) => { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(a.map((q) => new THREE.Vector3(q.x, q.y + 0.06, q.z))), m.clone()); o.renderOrder = 60; g.add(o); };
    if (points.length > 1) put(points, line); if (l.length > points.length) put(l.slice(-2), dash); for (const q of l) { const o = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16).rotateX(-Math.PI / 2), dot.clone()); o.position.set(q.x, q.y + 0.07, q.z); o.renderOrder = 61; g.add(o); }
    if (circle && l.length > 1) { const r = Math.hypot(l[1]!.x - l[0]!.x, l[1]!.z - l[0]!.z); put(Array.from({ length: 73 }, (_, i) => ({ x: l[0]!.x + Math.sin((i / 72) * Math.PI * 2) * r, y: 0, z: l[0]!.z + Math.cos((i / 72) * Math.PI * 2) * r })), line); }
  };
  const write = () => {
    const l = path(); if (!l.length || l.length < 2) { labels?.remove(); labels = null; return; } if (!labels) { labels = document.createElement('div'); labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;font:600 13px "Alegreya Sans",sans-serif;color:#ffe9b0'; document.body.append(labels); }
    const text = l.slice(1).map((q, i) => { const p = l[i]!, d = Math.hypot(q.x - p.x, q.z - p.z); return { d, ...view.project((p.x + q.x) / 2, 0.1, (p.z + q.z) / 2), t: `${circle ? 'r ' : ''}${d.toFixed(2).replace('.', ',')} m` }; }).filter((q) => q.visible && q.d > 0.02); while (labels.childElementCount > text.length) labels.lastElementChild!.remove(); while (labels.childElementCount < text.length) { const s = document.createElement('span'); s.style.cssText = 'position:absolute;translate:-50% -130%;padding:1px 6px;border-radius:4px;background:#121116dd;white-space:nowrap'; labels.append(s); }
    text.forEach((q, i) => { const s = labels!.children[i] as HTMLElement; s.style.left = `${q.x}px`; s.style.top = `${q.y}px`; if (s.textContent !== q.t) s.textContent = q.t; });
  };
  const part: MeasurePart = { get on() { return on; }, set on(v) { if (on === v) return; on = v; hover = null; const l = view.tools, i = l.indexOf(tool); if (v && i < 0) l.unshift(tool); else if (!v && i >= 0) l.splice(i, 1); draw(); write(); }, get circle() { return circle; }, set circle(v) { circle = v; if (v) points.length = Math.min(points.length, 2); part.changed?.(); }, points, changed: null, clear() { points.length = 0; hover = null; draw(); write(); part.changed?.(); }, undo() { points.pop(); part.changed?.(); }, result: () => measure(points, kit.world?.actor(kit.session?.localId ?? 0)?.stats.moveSpeed ?? 0, circle) };
  const tool: ViewTool = { cursor: 'crosshair', down(p) { if (p.button) return false; const q = at(p); if (!q) return true; if (circle && points.length > 1) points.length = 0; if (points.length < 60) points.push(q); part.changed?.(); return true; }, move(p) { hover = at(p); }, cancel() { hover = null; } };
  kit.on('frame', () => { if (!on && !points.length) return; draw(); write(); }); kit.on('world', () => part.clear()); return part;
};
