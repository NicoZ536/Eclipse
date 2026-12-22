/** Runde Minimap: vorgezeichnete Karte, Nebel, Markierungen. Oben im Kreis ist oben im Bild. */
import type { Actor, Interactable, LevelMap, SimEvent } from '../../contracts/sim';
import { lerpAngle } from '../../core/math';
import { h, setStyle } from '../core/dom';
import type { Ui } from '../core/ctx';
import { memberOf } from '../core/party';
import { glyphFor } from '../icons/icon';
import { coastOf } from './contour';
import { fogOf, type Fog } from './fog';
import { lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { toView, unseen } from './logic';
import { compass, compassNeedle } from './svg';

const PX = 4, RANGE = 25, TWO = Math.PI * 2;
/** Rollen: Gold = selbst, Türkis = Gefährte (zu mehreren die Farben aus core/party), Rosé = Gegner, Knochen = Orte und Auftrag */
const INK = { land: '#3a3150', line: '#c9b68e', hatch: '#7d7160', foe: '#dd7a74', me: '#ffd58a', ally: '#44e6cf', goal: '#fff6e2', thing: '#c0b5a2', portal: '#b79aff', edge: '#0b0a10' };

/** Grundkarte in Weltausrichtung, einmal je Karte gezeichnet. */
function drawBase(m: LevelMap): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = m.w * PX; c.height = m.h * PX; const g = c.getContext('2d')!; g.scale(PX, PX);
  const land = new Path2D(), ticks = new Path2D();
  for (const l of coastOf(m)) {
    land.moveTo(l[0]!, l[1]!); for (let i = 2; i < l.length; i += 2) land.lineTo(l[i]!, l[i + 1]!); land.closePath();
    // Schraffen von der Küste nach außen (Land liegt links der Laufrichtung)
    let run = 0; for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length, dx = l[j]! - l[i]!, dz = l[j + 1]! - l[i + 1]!, d = Math.hypot(dx, dz); if ((run += d) < 0.9 || !d) continue; run = 0; const n = 0.9 + ((i * 7) % 5) * 0.18; ticks.moveTo(l[i]! - (dz / d) * 0.25, l[i + 1]! + (dx / d) * 0.25); ticks.lineTo(l[i]! - (dz / d) * n, l[i + 1]! + (dx / d) * n); }
  }
  g.fillStyle = INK.land; g.fill(land, 'evenodd'); g.strokeStyle = INK.hatch; g.lineWidth = 0.28; g.stroke(ticks); g.strokeStyle = INK.line; g.lineWidth = 0.5; g.lineJoin = 'round'; g.stroke(land); return c;
}
/** Nebel als Alphamaske in Zellauflösung. Übernimmt nur, was sich seit dem letzten Mal geändert hat. */
class Mask {
  readonly cv = document.createElement('canvas'); private data: ImageData; private g: CanvasRenderingContext2D;
  /** zuletzt geänderter Ausschnitt in Zellen, Ende ausschließlich */ x0 = 0; y0 = 0; x1 = 0; y1 = 0;
  constructor(private f: Fog) { const { w, h } = f.map; this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d')!; this.data = this.g.createImageData(w, h); }
  /** false = nichts geändert */
  update(): boolean {
    const { w, h } = this.f.map, { cells } = this.f, d = this.data.data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (d[i * 4 + 3] !== cells[i]) { d[i * 4 + 3] = cells[i]!; if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; y1 = y + 1; }
    if (!x1) return false; this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; this.g.putImageData(this.data, 0, 0, x0, y0, x1 - x0, y1 - y0); return true;
  }
}

export class Minimap implements HudPart {
  readonly el: HTMLElement; private cv = h<HTMLCanvasElement>('canvas'); private needle: HTMLElement; private base: HTMLCanvasElement | null = null; private shown = document.createElement('canvas'); private mask: Mask | null = null;
  private map: LevelMap | null = null; private things: Interactable[] = []; private version = -1; private size = 0; private pings: { x: number; z: number; t: number; c: string }[] = [];
  constructor(ui: Ui) {
    this.needle = h('span.mm-n', { html: compassNeedle() });
    this.el = h('button.minimap', { type: 'button', 'aria-label': 'Karte öffnen', onclick: () => ui.open('map') }, this.cv, h('span.mm-ring', { html: compass() }), this.needle); this.yaw = () => ui.render.yaw;
  }
  private yaw: () => number;
  refresh() { this.size = 0; }
  event(e: SimEvent, f: HudFrame) { if (e.type === 'ping') this.pings.push({ x: e.x, z: e.z, t: f.now, c: e.playerId === f.me.id ? INK.me : memberOf(f.party, e.playerId)?.color ?? INK.ally }); }
  private prepare(f: HudFrame) {
    const m = f.s.map, fog = fogOf(m); if (m !== this.map) { this.map = m; this.base = drawBase(m); this.shown.width = this.base.width; this.shown.height = this.base.height; this.version = -1; this.mask = new Mask(fog); }
    fog.sync(f.s.state.run.discovered); fog.walk(f.eye.x, f.eye.z); if (fog.version === this.version) return; this.version = fog.version; const k = this.mask!; if (!k.update()) return;
    // Nur den neuen Fleck neu zeichnen; eine Zelle Rand, weil die Vergrößerung zwischen Nachbarn mittelt
    const g = this.shown.getContext('2d')!; g.save(); g.beginPath(); g.rect((k.x0 - 1) * PX, (k.y0 - 1) * PX, (k.x1 - k.x0 + 2) * PX, (k.y1 - k.y0 + 2) * PX); g.clip();
    g.globalCompositeOperation = 'copy'; g.drawImage(k.cv, 0, 0, this.shown.width, this.shown.height); g.globalCompositeOperation = 'source-in'; g.drawImage(this.base!, 0, 0); g.restore();
  }
  /** Was sich selten ändert: Größe, Nebel und die Liste der ortsfesten Zeichen */
  slow(f: HudFrame) {
    this.prepare(f); if (!this.size) { this.size = this.cv.clientWidth; if (this.size) this.cv.width = this.cv.height = Math.round(this.size * Math.min(2.5, devicePixelRatio || 1)); }
    const fog = fogOf(f.s.map); this.things = f.s.state.interactables.filter((i) => i.state !== 2 && !!i.prompt && i.kind !== 'breakable' && i.kind !== 'secret_wall' && fog.seen(i.x, i.z));
  }
  /** Jedes Bild und auf denselben Zwischenpositionen wie die Welt, sonst ruckt die Karte beim Laufen hinterher */
  frame(f: HudFrame) {
    if (!this.size || f.s.map !== this.map) return; const X = (a: Actor) => lerpX(a, f.s), Z = (a: Actor) => lerpZ(a, f.s), turn = (a: Actor) => lerpAngle(a.pf, a.facing, f.s.alpha);
    const g = this.cv.getContext('2d')!, R = this.cv.width / 2, k = R / RANGE, yaw = this.yaw(), s = Math.sin(yaw), c = Math.cos(yaw), me = { x: X(f.eye), z: Z(f.eye) }, m = this.map, u = (R / this.size) * 2 * (0.63 + this.size * 0.004);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, R * 2, R * 2); g.save(); g.beginPath(); g.arc(R, R, R * 0.93, 0, TWO); g.clip();
    g.setTransform(-c * k, -s * k, s * k, -c * k, R, R); g.drawImage(this.shown, -me.x, -me.z, m.w, m.h);
    for (const t of f.s.state.gates) { if (!t.closed) continue; g.save(); g.translate(t.x - me.x, t.z - me.z); g.rotate(-t.rot); g.fillStyle = INK.foe; g.fillRect(-t.len / 2, -0.4, t.len, 0.8); g.restore(); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    const at = (x: number, z: number, edge = false) => { const v = toView(x - me.x, z - me.z, yaw), px = v.x * k, py = v.y * k, d = Math.hypot(px, py), lim = R * (edge ? 0.8 : 0.9); if (d > lim && !edge) return null; const q = d > lim ? lim / d : 1; return { x: R + px * q, y: R + py * q, out: q < 1, a: Math.atan2(py, px) }; };
    const fog = fogOf(m);
    for (const i of this.things) { const p = at(i.x, i.z); if (p) diamond(g, p.x, p.y, (i.kind === 'exit_portal' ? 5.5 : i.kind === 'building' ? 4.4 : 3.4) * u, i.kind === 'exit_portal' || i.data.building === 'portal' ? INK.portal : INK.thing); }
    for (const a of f.s.state.actors) if (a.team === 'foes' && !a.dead && a.id !== f.boss?.id && !unseen(a) && fog.seen(a.x, a.z)) { const p = at(X(a), Z(a)); if (p) { if (a.elite.length) diamond(g, p.x, p.y, 5.4 * u, INK.foe); else dot(g, p.x, p.y, 2.7 * u, INK.foe); } }
    const goal = f.s.state.run.goal; if (goal) { const p = at(goal.x, goal.z, true)!; const q = R * 0.91 - 10 * u; if (p.out) arrow(g, R + Math.cos(p.a) * q, R + Math.sin(p.a) * q, p.a, 10 * u, INK.goal); else star(g, p.x, p.y, 8 * u, INK.goal); }
    for (const z of f.seals) { const p = at(z.x, z.z, true)!; g.beginPath(); g.arc(p.x, p.y, 4.6 * u, 0, TWO); g.lineWidth = 3.4 * u; g.strokeStyle = INK.edge; g.stroke(); g.lineWidth = 1.8 * u; g.strokeStyle = INK.ally; g.stroke(); }
    if (f.boss && !f.boss.dead && !f.veiled) { const p = at(X(f.boss), Z(f.boss), true)!; star(g, p.x, p.y, 7.5 * u, INK.foe); }
    // Ein Gefährte ist ein türkiser Pfeil; zu mehreren trägt jeder sein Klassenzeichen auf einer Scheibe seiner Farbe
    if (f.party.length > 1) for (let i = f.party.length - 1; i >= 0; i--) { const { actor: a, glyph, color, connected } = f.party[i]!; if (!a.dead) this.badge(g, a, at(X(a), Z(a), true)!, turn(a), yaw, u, color, glyph, connected); }
    else { const m = f.party[0]; if (m && !m.actor.dead) this.hero(g, at(X(m.actor), Z(m.actor), true)!, turn(m.actor), yaw, u * 0.88, m.color); }
    this.pings = this.pings.filter((p) => f.now - p.t < 6); for (const q of this.pings) { const p = at(q.x, q.z, true)!, t = ((f.now - q.t) * 1.2) % 1; g.strokeStyle = q.c; g.globalAlpha = 1 - t; g.lineWidth = 1.6 * u; g.beginPath(); g.arc(p.x, p.y, (3 + t * 9) * u, 0, TWO); g.stroke(); g.globalAlpha = 1; }
    if (f.eye === f.me) this.hero(g, { x: R, y: R }, turn(f.me), yaw, u, INK.me); g.restore(); // wer zuschaut, sieht den anderen in der Mitte
    // Nordnadel: Welt-Nord (−Z) in Bildrichtung
    const n = toView(0, -1, yaw); setStyle(this.needle, 'transform', `rotate(${((Math.atan2(n.x, -n.y) * 180) / Math.PI).toFixed(0)}deg)`);
  }
  /** Scheibe mit Klassenzeichen und kleiner Nase in Blickrichtung */
  private badge(g: CanvasRenderingContext2D, a: Actor, p: { x: number; y: number }, facing: number, yaw: number, u: number, color: string, glyph: string, on: boolean) {
    const v = toView(Math.sin(facing), Math.cos(facing), yaw), t = Math.atan2(v.y, v.x), r = 7 * u, img = crestImage(glyph), q = r * 1.62; g.globalAlpha = on ? 1 : 0.5;
    if (!a.downed) { g.save(); g.translate(p.x, p.y); g.rotate(t); g.beginPath(); g.moveTo(r * 1.62, 0); g.lineTo(r * 0.7, r * 0.72); g.lineTo(r * 0.7, -r * 0.72); g.closePath(); ink(g, color, u); g.restore(); }
    dot(g, p.x, p.y, r, color, 1.5 * u); if (img.complete && img.naturalWidth) g.drawImage(img, p.x - q / 2, p.y - q / 2, q, q); g.globalAlpha = 1;
  }
  private hero(g: CanvasRenderingContext2D, p: { x: number; y: number }, facing: number, yaw: number, u: number, color: string) {
    const v = toView(Math.sin(facing), Math.cos(facing), yaw); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(v.y, v.x)); g.beginPath(); g.moveTo(8.4 * u, 0); g.lineTo(-5.4 * u, 4.3 * u); g.lineTo(-3.4 * u, 0); g.lineTo(-5.4 * u, -4.3 * u); g.closePath(); ink(g, color, u); g.restore();
  }
}
type G = CanvasRenderingContext2D;
const ink = (g: G, color: string, u: number) => { g.lineWidth = 1.6 * u; g.strokeStyle = INK.edge; g.lineJoin = 'round'; g.stroke(); g.fillStyle = color; g.fill(); };
const dot = (g: G, x: number, y: number, r: number, c: string, line = r / 2.7) => { g.beginPath(); g.arc(x, y, r, 0, TWO); ink(g, c, line); };
const crests = new Map<string, HTMLImageElement>();
/** Klassenzeichen in Tusche als Bild, einmal je Zeichen. Es gelten dieselben Regeln wie für `.ic` im Stylesheet. */
function crestImage(id: string): HTMLImageElement {
  let i = crests.get(id); if (i) return i; i = new Image(); crests.set(id, i);
  i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48" color="${INK.edge}" fill="${INK.edge}" fill-rule="evenodd"><style>.g2{opacity:.5}.gl{fill:none;stroke:${INK.edge};stroke-linecap:round;stroke-linejoin:round}</style>${glyphFor(id)}</svg>`)}`; return i;
}
const diamond = (g: G, x: number, y: number, r: number, c: string) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); ink(g, c, r / 4); };
const star = (g: G, x: number, y: number, r: number, c: string) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TWO, q = i % 2 ? r * 0.38 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); ink(g, c, r / 6); };
/** Pfeil mit Schaft wie `pointer()` in svg.ts, Spitze bei 1 */
const ARROW = [[1, 0], [0.02, 0.62], [0.2, 0.17], [-1, 0.17], [-1, -0.17], [0.2, -0.17], [0.02, -0.62]] as const;
const arrow = (g: G, x: number, y: number, a: number, r: number, c: string) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); ARROW.forEach(([x, y]) => g.lineTo(x * r, y * r)); g.closePath(); ink(g, c, r / 7); g.restore(); };
