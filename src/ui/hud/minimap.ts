/** Runde Minimap: vorgezeichnete Karte, Nebel, Markierungen. Oben im Kreis ist oben im Bild. */
import type { Actor, Interactable, LevelMap, SimEvent } from '../../contracts/sim';
import { lerpAngle } from '../../core/math';
import { takenBy } from '../../sim/world/taken';
import { h, setStyle } from '../core/dom';
import type { Ui } from '../core/ctx';
import { memberOf } from '../core/party';
import { glyphFor } from '../icons/icon';
import { coastSteps } from './contour';
import { fogOf, type Fog } from './fog';
import { lerpX, lerpZ, type HudFrame, type HudPart } from './frame';
import { unseen } from './logic';
import { boatOf, drawTide, pathOf, seaShapes } from './seachart';
import { compass, compassNeedle } from './svg';

const PX = 4, RANGE = 25, TWO = Math.PI * 2, /** Verschiebung in Leinwandpunkten, die gar nicht zählt und die ein Bild warten darf */ STILL = 0.25, SMALL = 0.45;
/** Rollen: Gold = selbst, Türkis = Gefährte (zu mehreren die Farben aus core/party), Rosé = Gegner, Knochen = Orte und Auftrag */
const INK = { land: '#3a3150', line: '#c9b68e', hatch: '#7d7160', foe: '#dd7a74', me: '#ffd58a', ally: '#44e6cf', goal: '#fff6e2', hunt: '#ff9d5c', thing: '#c0b5a2', portal: '#b79aff', edge: '#0b0a10' };

/**
 * Grundkarte in Weltausrichtung, einmal je Karte gezeichnet und dann in Kacheln zerlegt: Wer aus einer Leinwand zeichnet, kopiert in WebKit erst die ganze (`copyNativeImage`). Aus dem großen Blatt (3 MB) hielt das Versetzen des Ausschnitts beim Laufen
 * alle zehn Meter ein Bild auf..
 */
interface Base { tiles: HTMLCanvasElement[]; across: number; down: number }
const bases = new WeakMap<LevelMap, Base>(), CUT = 144;
/** Zeichnet die Kacheln, die in ein Quadrat der Kante `size` ab (x, y) reichen. Alles liegt auf ganzen Punkten, darum gibt es keine Nähte */
function layBase(g: CanvasRenderingContext2D, { tiles, across, down }: Base, x: number, y: number, size: number) { for (let j = Math.max(0, Math.floor(y / CUT)); j < down && j * CUT < y + size; j++) for (let i = Math.max(0, Math.floor(x / CUT)); i < across && i * CUT < x + size; i++) g.drawImage(tiles[j * across + i]!, i * CUT - x, j * CUT - y); }
/** In Häppchen hinter dem Ladebild; im ersten Bild der Welt gezeichnet, hielt sie es 20 bis 30 ms auf. */
export function* baseSteps(m: LevelMap): Generator<void, Base, void> {
  const known = bases.get(m); if (known) return known; const coast = yield* coastSteps(m); yield;
  const c = document.createElement('canvas'); c.width = m.w * PX; c.height = m.h * PX; const g = c.getContext('2d')!; g.scale(PX, PX);
  const land = new Path2D(), ticks = new Path2D();
  for (const l of coast) {
    land.moveTo(l[0]!, l[1]!); for (let i = 2; i < l.length; i += 2) land.lineTo(l[i]!, l[i + 1]!); land.closePath();
    // Schraffen von der Küste nach außen (Land liegt links der Laufrichtung)
    let run = 0; for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length, dx = l[j]! - l[i]!, dz = l[j + 1]! - l[i + 1]!, d = Math.hypot(dx, dz); if ((run += d) < 0.9 || !d) continue; run = 0; const n = 0.9 + ((i * 7) % 5) * 0.18; ticks.moveTo(l[i]! - (dz / d) * 0.25, l[i + 1]! + (dx / d) * 0.25); ticks.lineTo(l[i]! - (dz / d) * n, l[i + 1]! + (dx / d) * n); }
  }
  yield; g.fillStyle = INK.land; g.fill(land, 'evenodd'); g.strokeStyle = INK.hatch; g.lineWidth = 0.28; g.stroke(ticks); yield; g.strokeStyle = INK.line; g.lineWidth = 0.5; g.lineJoin = 'round'; g.stroke(land); yield;
  const across = Math.ceil(c.width / CUT), down = Math.ceil(c.height / CUT), tiles: HTMLCanvasElement[] = []; for (let j = 0; j < down; j++) { for (let i = 0; i < across; i++) { const t = sheet(CUT); t.getContext('2d')!.drawImage(c, -i * CUT, -j * CUT); tiles.push(t); } yield; } c.width = c.height = 0; /* gibt das große Blatt gleich frei */ const base = { tiles, across, down }; bases.set(m, base); return base;
}
/** Fehlt die Vorarbeit, entsteht die Karte am Stück. */
function drawBase(m: LevelMap): Base { const work = baseSteps(m); for (;;) { const r = work.next(); if (r.done) return r.value; } }
/** Zellen: Kante des Ausschnitts um den Helden. Zu sehen sind rund 47, der Rest ist Vorrat bis zum nächsten Versetzen */ const WINDOW = 72, /** so weit (Zellen) darf er aus der Mitte laufen */ DRIFT = 10;
/**
 * Aufgedeckte Karte rund um den Helden. Beim Laufen kommt alle anderthalb Meter etwas dazu. Auf einem Blatt für die ganze Karte (3 MB) wäre das teuer: Für `source-in` legt WebKit ein zweites in voller Größe an
 * (`fullCanvasCompositedDraw` in CanvasRenderingContext2DBase.cpp), und nach jeder Änderung kopiert der nächste Zug auf die Karte es ganz (`copyNativeImage`). Dieser Ausschnitt ist ein Zehntel so groß.
 */
class Revealed {
  readonly cv = sheet(WINDOW * PX); private g = this.cv.getContext('2d')!; /** linke obere Zelle des Ausschnitts */ x = -1e9; z = -1e9; private version = -1;
  /** Aufdeckung je Zelle als Alpha */ private mask = sheet(WINDOW); private mg = this.mask.getContext('2d', { willReadFrequently: true })!; private data = this.mg.createImageData(WINDOW, WINDOW);
  /** dasselbe Stück der Grundkarte: So liest nur das Versetzen, alle zehn Meter, aus den Kacheln */ private land = sheet(WINDOW * PX); private lg = this.land.getContext('2d')!;
  constructor(private f: Fog, private base: Base) {}
  /** Ausschnitt um diese Stelle; zeichnet nur, wenn er sich versetzt oder etwas Neues aufgedeckt ist */
  around(mx: number, mz: number) {
    const { f, g, mg } = this, { w, h } = f.map, half = WINDOW / 2, away = Math.max(Math.abs(mx - this.x - half), Math.abs(mz - this.z - half)) > DRIFT; if (!away && f.version === this.version) return; this.version = f.version; if (away) { this.x = Math.round(mx) - half; this.z = Math.round(mz) - half; this.lg.clearRect(0, 0, WINDOW * PX, WINDOW * PX); layBase(this.lg, this.base, this.x * PX, this.z * PX, WINDOW * PX); }
    const { x: ax, z: az } = this, a = this.data.data, src = f.cells; for (let z = 0, i = 3; z < WINDOW; z++) for (let x = 0; x < WINDOW; x++, i += 4) { const cx = ax + x, cz = az + z; a[i] = cx >= 0 && cz >= 0 && cx < w && cz < h ? src[cz * w + cx]! : 0; }
    mg.putImageData(this.data, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(this.mask, 0, 0, WINDOW * PX, WINDOW * PX); g.globalCompositeOperation = 'source-in'; g.drawImage(this.land, 0, 0);
  }
}
function sheet(size: number) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }

export class Minimap implements HudPart {
  readonly el: HTMLElement; private cv = h<HTMLCanvasElement>('canvas'); private g = this.cv.getContext('2d')!; private needle: HTMLElement; private north = NaN; private shown: Revealed | null = null;
  private map: LevelMap | null = null; /** Sandbänke, nur Nebelmeer */ private bars: Path2D | null = null; private things: Interactable[] = []; private version = -1; private size = 0; private pings: { x: number; z: number; t: number; c: string }[] = [];
  constructor(ui: Ui) {
    this.needle = h('span.mm-n', { html: compassNeedle() });
    this.el = h('button.minimap', { type: 'button', 'aria-label': 'Karte öffnen', onclick: () => ui.open('map') }, this.cv, h('span.mm-ring', { html: compass() }), this.needle); this.yaw = () => ui.render.yaw;
  }
  private yaw: () => number;
  refresh() { this.size = 0; }
  event(e: SimEvent, f: HudFrame) { if (e.type === 'ping') this.pings.push({ x: e.x, z: e.z, t: f.now, c: e.playerId === f.me.id ? INK.me : memberOf(f.party, e.playerId)?.color ?? INK.ally }); }
  private prepare(f: HudFrame) {
    const m = f.s.map, fog = fogOf(m); if (m !== this.map) { this.map = m; this.forget(); const sea = seaShapes(m); this.bars = sea ? pathOf(sea.bars) : null; this.shown = new Revealed(fog, drawBase(m)); }
    fog.sync(f.s.state.run.discovered); fog.walk(f.eye.x, f.eye.z); this.version = fog.version;
  }
  /** Was sich selten ändert: Größe, Nebel und die Liste der ortsfesten Zeichen */
  slow(f: HudFrame) {
    this.prepare(f); if (!this.size) { this.size = this.cv.clientWidth; this.forget(); if (this.size) this.cv.width = this.cv.height = Math.round(this.size * Math.min(2.5, devicePixelRatio || 1)); }
    const fog = fogOf(f.s.map); let n = 0; for (const i of f.s.state.interactables) if (i.state !== 2 && i.prompt && !takenBy(i, f.me.id) && i.kind !== 'breakable' && i.kind !== 'secret_wall' && fog.seen(i.x, i.z)) this.things[n++] = i; this.things.length = n;
  }
  /** Kamera dieses Bildes: Mitte in der Welt, Drehung, Maßstab und Halbmesser in Leinwandpunkten */ private mx = 0; private mz = 0; private sin = 0; private cos = 1; private k = 1; private R = 1; /** zuletzt gesetzter Punkt */ private x = 0; private y = 0; private a = 0; private out = false;
  /** Setzt einen Weltpunkt auf die Karte. Am Rand gehalten wird nur mit `edge`; sonst false, wenn er außerhalb liegt. */
  private at(x: number, z: number, edge = false): boolean {
    const dx = x - this.mx, dz = z - this.mz, px = (dz * this.sin - dx * this.cos) * this.k, py = -(dx * this.sin + dz * this.cos) * this.k, d = Math.hypot(px, py), lim = this.R * (edge ? 0.8 : 0.9); this.out = d > lim; if (this.out && !edge) return false;
    const q = this.out ? lim / d : 1; this.x = this.R + px * q; this.y = this.R + py * q; this.a = Math.atan2(py, px); return true;
  }
  /** Weltrichtung im Bild */ private course(t: number) { const dx = Math.sin(t), dz = Math.cos(t); return Math.atan2(-(dx * this.sin + dz * this.cos), dz * this.sin - dx * this.cos); }
  /** Blickrichtung einer Figur im Bild */
  private heading(a: Actor, alpha: number) { const t = lerpAngle(a.pf, a.facing, alpha), dx = Math.sin(t), dz = Math.cos(t); return Math.atan2(-(dx * this.sin + dz * this.cos), dz * this.sin - dx * this.cos); }
  /** Was das Blatt gerade zeigt und was es zeigen müsste, in derselben Reihenfolge */ private drawn: number[] = []; private due: number[] = []; private n = 0; /** 0 nichts Neues, 1 nur winzige Schritte, 2 sofort */ private news = 0; private waited = false;
  private add(v: number) { v = Math.round(v); if (this.drawn[this.n] !== v) this.news = 2; this.due[this.n++] = v; }
  /** Ort oder Drehung, in Leinwandpunkten */
  private slide(v: number) { const d = Math.abs(v - (this.drawn[this.n] ?? NaN)); if (!(d < STILL)) this.news = Math.max(this.news, d < SMALL ? 1 : 2); this.due[this.n++] = v; }
  private put(x: number, z: number, k: number) { this.slide(x * k); this.slide(z * k); }
  /** Leinwand neu messen oder Karte gewechselt: Nichts mehr stimmt */ private forget() { this.drawn.length = 0; }
  /** Vergleicht alles, was die Karte zeigt, mit dem Blatt: Eine neu gezeichnete Leinwand kostet die Grafik auch dann, wenn sich nichts geändert hat. Winzige Schritte dürfen ein Bild warten; beim Gehen (0,3 Punkte je Bild) halbiert das die Arbeit, zu sehen ist es nicht. */
  private stale(f: HudFrame): boolean {
    this.n = 0; this.news = 0; this.survey(f); if (this.n !== this.drawn.length) this.news = 2; if (!this.news || (this.news === 1 && !this.waited)) { this.waited = this.news === 1; return false; }
    this.waited = false; const old = this.drawn; this.drawn = this.due; this.drawn.length = this.n; this.due = old; return true;
  }
  private survey({ s, party, boss, veiled, seals, eye }: HudFrame) {
    const { k } = this, /** Drehung am äußersten Punkt eines Pfeils */ turn = this.R * 0.2, { alpha } = s, { goal } = s.state.run, fog = fogOf(s.map);
    this.put(this.mx, this.mz, k); this.add(this.yaw() * 1e4); this.add(this.R); this.add(this.version); this.add(this.things.length); this.add(arrived); for (const i of this.things) this.put(i.x, i.z, k); for (const t of s.state.gates) this.add(t.closed ? t.x : -1); const ship = this.bars ? boatOf(s.state.interactables) : undefined; if (ship) { this.put(ship.x, ship.z, k); this.slide(ship.rot * turn); this.add(s.state.run.sea?.flood ? 1 : 0); }
    for (const a of s.state.actors) if (a.team === 'foes' && !a.dead && a !== boss && !unseen(a) && fog.seen(a.x, a.z)) this.put(lerpX(a, s), lerpZ(a, s), k); if (goal) this.put(goal.x, goal.z, k); const hunt = s.state.run.hunt?.goal; if (hunt) this.put(hunt.x, hunt.z, k); for (const z of seals) this.put(z.x, z.z, k); if (boss && !boss.dead && !veiled) this.put(lerpX(boss, s), lerpZ(boss, s), k);
    for (const { actor: a, connected } of party) if (!a.dead) { this.put(lerpX(a, s), lerpZ(a, s), k); this.slide(lerpAngle(a.pf, a.facing, alpha) * turn); this.add((connected ? 1 : 0) + (a.downed ? 2 : 0)); } this.add(eye.id); this.slide(lerpAngle(eye.pf, eye.facing, alpha) * turn);
  }
  /** Der runde Ausschnitt gilt gerade */ private cut = false;
  /** Rund ausgeschnitten wird nur, was über den Rand ragt (`reach` = Halbmesser des Zeichens am gesetzten Punkt): Im Ausschnitt kostet jeder Strich ein Vielfaches. */
  private trim(reach: number) {
    const { g, R, x, y } = this, need = Math.hypot(x - R, y - R) + reach > R * 0.93 - 2; if (need === this.cut) return; this.cut = need; if (need) { g.save(); g.beginPath(); g.arc(R, R, R * 0.93, 0, TWO); g.clip(); } else g.restore();
  }
  /** Auf denselben Zwischenpositionen wie die Welt und höchstens ein Bild danach, sonst ruckt die Karte beim Laufen hinterher */
  frame(f: HudFrame) {
    const { s, party } = f, { alpha } = s, m = this.map, g = this.g; if (!this.size || !m || s.map !== m) return;
    const R = (this.R = this.cv.width / 2), k = (this.k = R / RANGE), yaw = this.yaw(), sin = (this.sin = Math.sin(yaw)), cos = (this.cos = Math.cos(yaw)), u = (R / this.size) * 2 * (0.63 + this.size * 0.004), mx = (this.mx = lerpX(f.eye, s)), mz = (this.mz = lerpZ(f.eye, s));
    if (this.pings.length) this.forget(); /* Rufe pulsen */ if (!this.stale(f)) return;
    this.shown!.around(mx, mz); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, R * 2, R * 2); g.save(); g.beginPath(); g.arc(R, R, R * 0.93, 0, TWO); g.clip();
    g.setTransform(-cos * k, -sin * k, sin * k, -cos * k, R, R); const o = this.shown!; g.drawImage(o.cv, o.x - mx, o.z - mz, WINDOW, WINDOW);
    if (this.bars) drawTide(g, this.bars, !!s.state.run.sea?.flood, mx, mz); for (const t of s.state.gates) { if (!t.closed || t.look === 'tide') continue; g.save(); g.translate(t.x - mx, t.z - mz); g.rotate(-t.rot); g.fillStyle = INK.foe; g.fillRect(-t.len / 2, -0.4, t.len, 0.8); g.restore(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.restore(); g.lineJoin = 'round'; this.cut = false;
    const fog = fogOf(m);
    for (const i of this.things) if (this.at(i.x, i.z)) { const r = (i.kind === 'exit_portal' ? 5.5 : i.kind === 'building' ? 4.4 : 3.4) * u; this.trim(r * 1.2); diamond(g, this.x, this.y, r, i.kind === 'exit_portal' || i.data.building === 'portal' ? INK.portal : INK.thing); }
    if (this.bars) { this.trim(this.R); for (const l of m.sea!.landings) if (this.at(l.x, l.z, l.isle !== 'pier')) { if (this.out) dot(g, this.x, this.y, 2.4 * u, INK.thing); else diamond(g, this.x, this.y, 4.2 * u, INK.thing); } const b = boatOf(s.state.interactables); if (b) { this.at(b.x, b.z, true); hull(g, this.x, this.y, this.course(b.rot), 7.4 * u); } }
    for (const a of s.state.actors) if (a.team === 'foes' && !a.dead && (a !== f.boss || f.posed) && !unseen(a) && fog.seen(a.x, a.z) && this.at(lerpX(a, s), lerpZ(a, s))) { this.trim((a.elite.length ? 6.6 : 4) * u); if (a.elite.length) diamond(g, this.x, this.y, 5.4 * u, INK.foe); else dot(g, this.x, this.y, 2.7 * u, INK.foe); }
    const { goal } = s.state.run; if (goal) { this.trim(R); this.at(goal.x, goal.z, true); const q = R * 0.91 - 10 * u; if (this.out) arrow(g, R + Math.cos(this.a) * q, R + Math.sin(this.a) * q, this.a, 10 * u, INK.goal); else star(g, this.x, this.y, 8 * u, INK.goal); }
    const hunt = s.state.run.hunt?.goal; if (hunt) { this.trim(R); this.at(hunt.x, hunt.z, true); const q = R * 0.91 - 9 * u; if (this.out) arrow(g, R + Math.cos(this.a) * q, R + Math.sin(this.a) * q, this.a, 8.5 * u, INK.hunt); else diamond(g, this.x, this.y, 6 * u, INK.hunt); }
    for (const z of f.seals) { this.at(z.x, z.z, true); this.trim(7 * u); g.beginPath(); g.arc(this.x, this.y, 4.6 * u, 0, TWO); g.lineWidth = 3.4 * u; g.strokeStyle = INK.edge; g.stroke(); g.lineWidth = 1.8 * u; g.strokeStyle = INK.ally; g.stroke(); }
    if (f.boss && !f.boss.dead && !f.veiled && !f.posed) { this.at(lerpX(f.boss, s), lerpZ(f.boss, s), true); this.trim(9 * u); star(g, this.x, this.y, 7.5 * u, INK.foe); }
    // Ein Gefährte ist ein türkiser Pfeil; zu mehreren trägt jeder sein Klassenzeichen auf einer Scheibe seiner Farbe
    for (let i = party.length - 1; i >= 0; i--) { const { actor: a, glyph, color, connected } = party[i]!; if (a.dead) continue; this.at(lerpX(a, s), lerpZ(a, s), true); this.trim(13 * u); if (party.length > 1) this.badge(g, a, this.heading(a, alpha), u, color, glyph, connected); else this.hero(g, this.heading(a, alpha), u * 0.88, color); }
    while (this.pings.length && f.now - this.pings[0]!.t >= 6) this.pings.shift();
    for (const q of this.pings) { this.at(q.x, q.z, true); this.trim(13 * u); const t = ((f.now - q.t) * 1.2) % 1; g.strokeStyle = q.c; g.globalAlpha = 1 - t; g.lineWidth = 1.6 * u; g.beginPath(); g.arc(this.x, this.y, (3 + t * 9) * u, 0, TWO); g.stroke(); g.globalAlpha = 1; }
    if (f.eye === f.me) { this.x = this.y = R; this.trim(10 * u); this.hero(g, this.heading(f.me, alpha), u, INK.me); } if (this.cut) { this.cut = false; g.restore(); } // wer zuschaut, sieht den anderen in der Mitte
    // Nordnadel: Welt-Nord (−Z) in Bildrichtung. Die Kamera dreht sich nur selten.
    if (yaw !== this.north) { this.north = yaw; setStyle(this.needle, 'transform', `rotate(${((Math.atan2(-sin, -cos) * 180) / Math.PI).toFixed(0)}deg)`); }
  }
  /** Scheibe mit Klassenzeichen und kleiner Nase in Blickrichtung */
  private badge(g: G, a: Actor, t: number, u: number, color: string, glyph: string, on: boolean) {
    const { x, y } = this, r = 7 * u, q = r * 1.62, strokes = on ? crestStrokes(glyph) : null; g.globalAlpha = on ? 1 : 0.5;
    if (!a.downed) { const c = Math.cos(t), s = Math.sin(t); g.beginPath(); turned(g, x, y, c, s, r * 1.62, 0, true); turned(g, x, y, c, s, r * 0.7, r * 0.72); turned(g, x, y, c, s, r * 0.7, -r * 0.72); g.closePath(); ink(g, color, u); }
    dot(g, x, y, r, color, 1.5 * u); if (strokes) { g.setTransform(q / 48, 0, 0, q / 48, x - q / 2, y - q / 2); for (const k of strokes) k(g); g.setTransform(1, 0, 0, 1, 0, 0); } else { const img = crestImage(glyph); if (img.complete && img.naturalWidth) g.drawImage(img, x - q / 2, y - q / 2, q, q); } g.globalAlpha = 1;
  }
  private hero(g: G, t: number, u: number, color: string) {
    const { x, y } = this, c = Math.cos(t), s = Math.sin(t); g.beginPath(); turned(g, x, y, c, s, 8.4 * u, 0, true); turned(g, x, y, c, s, -5.4 * u, 4.3 * u); turned(g, x, y, c, s, -3.4 * u, 0); turned(g, x, y, c, s, -5.4 * u, -4.3 * u); g.closePath(); ink(g, color, u);
  }
}
type G = CanvasRenderingContext2D;
const ink = (g: G, color: string, u: number) => { g.lineWidth = 1.6 * u; g.strokeStyle = INK.edge; g.stroke(); g.fillStyle = color; g.fill(); };
/** Punkt einer gedrehten Form anfügen, ohne den Zustand der Leinwand zu sichern */
const turned = (g: G, x: number, y: number, c: number, s: number, dx: number, dy: number, first = false) => { const X = x + dx * c - dy * s, Y = y + dx * s + dy * c; if (first) g.moveTo(X, Y); else g.lineTo(X, Y); };
const dot = (g: G, x: number, y: number, r: number, c: string, line = r / 2.7) => { g.beginPath(); g.arc(x, y, r, 0, TWO); ink(g, c, line); };
type Stroke = (g: G) => void;
const engraved = new Map<string, Stroke[] | null>();
/** Klassenzeichen als Pfade: Ein SVG müsste der Browser für jedes Bild neu auswerten (in WebKit der größte Einzelposten der Karte). null, wenn ein Zeichen anderes enthält als Pfade; dann gilt `crestImage`. */
function crestStrokes(id: string): Stroke[] | null {
  let l = engraved.get(id); if (l !== undefined) return l; l = []; const src = glyphFor(id), parts = src.match(/<path [^>]*\/>/g) ?? [];
  for (const p of parts) {
    const at = Object.fromEntries([...p.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!])), path = new Path2D(at.d), line = at.class === 'gl', w = +(at['stroke-width'] ?? 1); if (!at.d || Object.keys(at).some((k) => !['d', 'class', 'stroke-width'].includes(k)) || !['gl', 'g2', undefined].includes(at.class)) { l = null; break; }
    l.push(line ? (g) => { g.strokeStyle = INK.edge; g.lineWidth = w; g.lineCap = 'round'; g.stroke(path); g.lineCap = 'butt'; } : (g) => { g.fillStyle = INK.edge; if (at.class) g.globalAlpha = 0.5; g.fill(path, 'evenodd'); g.globalAlpha = 1; });
  }
  if (l && parts.join('') !== src.trim()) l = null; engraved.set(id, l); return l;
}
const crests = new Map<string, HTMLImageElement>(); /** so viele davon sind geladen */ let arrived = 0;
/** Klassenzeichen in Tusche als Bild, einmal je Zeichen. Es gelten dieselben Regeln wie für `.ic` im Stylesheet. */
function crestImage(id: string): HTMLImageElement {
  let i = crests.get(id); if (i) return i; i = new Image(); i.onload = () => arrived++; crests.set(id, i);
  i.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 48 48" color="${INK.edge}" fill="${INK.edge}" fill-rule="evenodd"><style>.g2{opacity:.5}.gl{fill:none;stroke:${INK.edge};stroke-linecap:round;stroke-linejoin:round}</style>${glyphFor(id)}</svg>`)}`; return i;
}
const diamond = (g: G, x: number, y: number, r: number, c: string) => { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); ink(g, c, r / 4); };
/** Boot von oben, Bug bei 1 */ const hull = (g: G, x: number, y: number, a: number, r: number) => { const c = Math.cos(a), s = Math.sin(a), p = (u: number, v: number) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r] as const; g.beginPath(); g.moveTo(...p(1.2, 0)); g.quadraticCurveTo(...p(0.35, 0.72), ...p(-0.9, 0.42)); g.lineTo(...p(-0.9, -0.42)); g.quadraticCurveTo(...p(0.35, -0.72), ...p(1.2, 0)); g.closePath(); ink(g, '#c79a5c', r / 7); };
const star = (g: G, x: number, y: number, r: number, c: string) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TWO, q = i % 2 ? r * 0.38 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); ink(g, c, r / 6); };
/** Pfeil mit Schaft wie `pointer()` in svg.ts, Spitze bei 1 */
const ARROW = [[1, 0], [0.02, 0.62], [0.2, 0.17], [-1, 0.17], [-1, -0.17], [0.2, -0.17], [0.02, -0.62]] as const;
const arrow = (g: G, x: number, y: number, a: number, r: number, c: string) => { const co = Math.cos(a), si = Math.sin(a); g.beginPath(); for (let i = 0; i < ARROW.length; i++) turned(g, x, y, co, si, ARROW[i]![0] * r, ARROW[i]![1] * r, !i); g.closePath(); ink(g, c, r / 7); };
