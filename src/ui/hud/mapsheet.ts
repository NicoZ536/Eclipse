/**
 * Gestochene Landkarte: rechnet eine Rasterkarte einmalig in Linienpfade um (Küste, Schraffen, Bäume, Bodenzeichen)
 * und zeichnet sie in beliebigem Maßstab. Blattkoordinaten in Metern: u nach rechts, v nach unten, wie im Kamerabild.
 */
import { GROUND, SOLID, type PropKind } from '../../contracts/ids';
import type { LevelMap } from '../../contracts/sim';
import { coastOf, traceSteps } from './contour';
import type { Fog } from './fog';
import { fromView, toView } from './logic';
import { SYMBOLS, drawSymbol, groundMark, type SymbolId } from './mapsymbols';

export interface MapView { /** Blattmitte */ u: number; v: number; /** Pixel je Meter */ k: number; w: number; h: number }
export interface Bounds { u0: number; v0: number; u1: number; v1: number }
interface Stamp { id: SymbolId; u: number; v: number; s: number }

const INK = '#160f24', RIM = 13, /** Maskenpunkte je Zelle und Richtung */ GRAIN = 3, /** Teilstriche je Paket */ PACK = 260, /** Zeichen je Häppchen */ STAMPS = 24, /** Streifen der Lavierung */ BANDS = 10;
/** Lavierung je Boden bzw. Umgebung: Rot, Grün, Blau, Deckkraft */
const WASH: Record<number, [number, number, number, number]> = {
  [GROUND.grass]: [126, 142, 84, 0.42], [GROUND.path]: [190, 150, 84, 0.42], [GROUND.stone]: [138, 134, 130, 0.4], [GROUND.dirt]: [166, 130, 80, 0.42], [GROUND.shallow]: [84, 140, 166, 0.55], [GROUND.ash]: [112, 104, 100, 0.45],
  [GROUND.tile]: [156, 146, 126, 0.42], [GROUND.corrupted]: [122, 84, 172, 0.5], [GROUND.moss]: [104, 132, 74, 0.5], [GROUND.ember]: [204, 96, 48, 0.55], [GROUND.wood]: [160, 112, 66, 0.48], [GROUND.field]: [206, 168, 84, 0.46],
};
const RIM_WASH: Record<number, [number, number, number, number]> = { [SOLID.water]: [74, 126, 156, 0.5], [SOLID.lava]: [204, 78, 36, 0.55], [SOLID.void]: [44, 36, 78, 0.5], [SOLID.forest]: [92, 112, 74, 0.26], [SOLID.cliff]: [120, 106, 88, 0.24], [SOLID.wall]: [110, 100, 92, 0.3], [SOLID.ruin]: [126, 114, 98, 0.24] };
const PROP: Partial<Record<PropKind, [SymbolId, number]>> = {
  tree_dead: ['deadtree', 1.1], tree_pine: ['pine', 1.2], tree_twisted: ['deadtree', 1.2], tree_giant: ['tree', 2.3], charred_tree: ['deadtree', 1.1], rock_large: ['rock', 1.3], obsidian: ['rock', 1.2], house_ruin: ['house', 2.2], gatehouse: ['tower', 2.4], tower_ruin: ['tower', 2.4], tent: ['tent', 1.5],
  statue: ['stele', 1.2], statue_giant: ['stele', 2.4], obelisk: ['stele', 1.6], monolith: ['stele', 1.6], pillar: ['pillar', 0.9], pillar_broken: ['pillar', 0.8], chain_pillar: ['pillar', 1], gravestone: ['grave', 0.9], arch: ['arch', 1.7], arch_broken: ['arch', 1.6], giant_ribs: ['arch', 2], chimney: ['tower', 1.7], glass_kiln: ['house', 1.9], roof_buried: ['house', 1.7], fire_bowl: ['pillar', 1.6], coal_heap: ['rock', 1.5], telescope: ['pillar', 1.6], cask: ['rock', 1.4], giant_skull: ['arch', 2.2], crane: ['pillar', 1.3], well: ['pillar', 1], altar: ['pillar', 1.1], crystal_violet: ['crystal', 1.2], crystal_blue: ['crystal', 1.2], eclipse_shard: ['crystal', 1.8], rift: ['crystal', 1.4],
  path_altar: ['stele', 1.5], b_smithy: ['house', 3.6], b_archive: ['tower', 3.6], b_sanctuary: ['house', 3.6], b_market: ['tent', 3.4], b_training: ['tent', 3.2], b_portal: ['arch', 3.8],
};
/** Reproduzierbarer Zufall je Ort. */
const hash = (a: number, b: number, s = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Striche derselben Feder in Paketen von höchstens `PACK` Teilstrichen: So lässt sich das Zeichnen auf mehrere Bilder verteilen. */
export class Strokes {
  readonly parts: Path2D[] = []; private room = 0; private u = 0; private v = 0; private cut = true;
  /** Pfad mit Platz für `n` weitere Teilstriche */
  next(n = 1): Path2D { if ((this.room -= n) < 0) { this.parts.push(new Path2D()); this.room = PACK - n; } return this.parts[this.parts.length - 1]!; }
  line(u0: number, v0: number, u1: number, v1: number) { const p = this.next(); p.moveTo(u0, v0); p.lineTo(u1, v1); }
  /** Langer Linienzug: läuft über Paketgrenzen weiter, die runden Enden schließen die Naht. */
  from(u: number, v: number) { this.u = u; this.v = v; this.cut = true; }
  to(u: number, v: number) { const n = this.parts.length, p = this.next(); if (this.cut || n !== this.parts.length) p.moveTo(this.u, this.v); p.lineTo(u, v); this.u = u; this.v = v; this.cut = false; }
  /** Geschlossener Zug aus u,v-Folgen */
  ring(l: ArrayLike<number>) { this.from(l[0]!, l[1]!); for (let i = 2; i < l.length; i += 2) this.to(l[i]!, l[i + 1]!); this.to(l[0]!, l[1]!); }
}
type Rim = 'hatch' | 'water' | 'lava' | 'void' | 'brick';

/** Arbeit in Häppchen: jeder `yield` ist eine Stelle, an der das Bild ausgeliefert werden darf. */
export type Work = Generator<void, void, void>;
/** Führt Arbeit höchstens `ms` lang weiter; true = fertig. */
export function advance(w: Work, ms: number): boolean { const end = performance.now() + ms; do { if (w.next().done) return true; } while (performance.now() < end); return false; }

/**
 * Leinwand, in die Bildpunkte geschrieben werden. Ohne den Hinweis liegt sie bei der Grafikeinheit, und WebKit wartet beim Hineinschreiben, bis dort alles Frühere fertig ist: Im Prüfbrowser stand das Bild rund eine Sekunde nach
 * dem Loslaufen dafür 85 bis 106 ms still, einmal je Karte. So liegt sie im Hauptspeicher, und erst das fertige Blatt nimmt sie auf.
 */
const written = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const tap = document.createElement('canvas'); tap.width = tap.height = 1;
/** Browser merken sich Zeichenbefehle und führen sie erst beim ersten Gebrauch aus, dann alle auf einmal. Ein abgegriffener Punkt löst das schrittweise aus.
 * Danach muss die Abnahme leer sein: Hielte sie das Blatt noch fest, würde es vor dem nächsten Strich jedes Mal ganz kopiert. Zurücklesen gliche dasselbe aus, wartet in Safari aber auf den Grafikprozess.
 * Safari (WebKit) zeichnet abseits des Hauptfadens und kopiert beim Abgreifen immer das ganze Blatt: rund 1 ms je Strich statt 0,04 (gemessen in WebKitGTK). Dort entfällt es, das Blatt wird dasselbe. */
const EAGER = !/^Apple/.test(globalThis.navigator?.vendor ?? ''), settle = (c: HTMLCanvasElement) => { if (!EAGER) return; tap.getContext('2d')!.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); tap.width = 1; };

/** Gesamtblatt in kleinem Maßstab, ohne Nebel vorgezeichnet */
export interface Overview { img: HTMLCanvasElement; u0: number; v0: number; scale: number }

export class MapSheet {
  readonly bounds: Bounds; /** fertig entworfen und vorgezeichnet */ ready = false; private coast = new Strokes(); private shade = new Strokes(); private rim: Record<Rim, Strokes> = { hatch: new Strokes(), water: new Strokes(), lava: new Strokes(), void: new Strokes(), brick: new Strokes() };
  private marks = new Strokes(); private hot = new Strokes(); private stamps: Stamp[] = []; private wash!: HTMLCanvasElement; private veil: HTMLCanvasElement | null = null; private veilAt = -1; /** Schwelle je Maskenpunkt */ private grain!: Uint8Array; private plain!: Overview; private lines: Float32Array[]; private work: Work;
  constructor(readonly map: LevelMap, readonly yaw: number, private fog: Fog) {
    const lines = (this.lines = coastOf(map).map((l) => this.toSheet(l))), b = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity };
    for (const l of lines) for (let i = 0; i < l.length; i += 2) { b.u0 = Math.min(b.u0, l[i]!); b.u1 = Math.max(b.u1, l[i]!); b.v0 = Math.min(b.v0, l[i + 1]!); b.v1 = Math.max(b.v1, l[i + 1]!); }
    this.bounds = lines.length ? b : { u0: 0, v0: 0, u1: map.w, v1: map.h }; this.work = this.draft();
  }
  /** Zeichnet höchstens `ms` lang weiter. Die Anzeige ruft das nach dem Betreten der Welt je Bild, damit das Fenster später sofort aufgeht. */
  advance(ms: number): boolean { return this.ready || (this.ready = advance(this.work, ms)); }
  private *draft(): Work {
    const { map } = this, dist = yield* this.distances();
    for (const l of this.lines) { this.coast.ring(l); yield* this.hachures(l); }
    yield* this.shoreLines(dist); yield* this.scatter(dist); yield* this.paintWash(dist); yield;
    for (const p of map.props) { const s = PROP[p.kind]; if (!s || p.hidden) continue; const q = this.uv(p.x, p.z); this.stamps.push({ id: s[0], u: q.x, v: q.y, s: s[1] * Math.min(1.4, p.scale || 1) }); }
    this.stamps.sort((x, y) => x.v - y.v); yield* this.weave();
    const b = this.bounds, pad = 14, w = b.u1 - b.u0 + pad * 2, h = b.v1 - b.v0 + pad * 2, scale = Math.min(7, 1000 / Math.max(w, h)), img = document.createElement('canvas'); img.width = Math.ceil(w * scale); img.height = Math.ceil(h * scale);
    this.plain = { img, u0: b.u0 - pad, v0: b.v0 - pad, scale }; yield* this.ink(img.getContext('2d')!, { u: b.u0 - pad + w / 2, v: b.v0 - pad + h / 2, k: scale, w: w * scale, h: h * scale }, 1); // Breite und Höhe in Pixeln, sonst rutscht das Blatt aus dem Bild
  }
  /** Gesamtblatt mit dem jetzigen Nebel; `into` wird wiederverwendet. */
  overview(into?: Overview | null): Overview {
    const { img, u0, v0, scale } = this.plain, c = into?.img ?? document.createElement('canvas'), g = c.getContext('2d')!; if (c.width !== img.width) { c.width = img.width; c.height = img.height; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-in'; g.setTransform(scale, 0, 0, scale, -u0 * scale, -v0 * scale); this.worldImage(g, this.mask()); g.globalCompositeOperation = 'source-over'; return { img: c, u0, v0, scale };
  }
  uv(x: number, z: number) { return toView(x, z, this.yaw); }
  world(u: number, v: number) { return fromView(u, v, this.yaw); }
  private toSheet(l: Float32Array) { const o = new Float32Array(l.length); for (let i = 0; i < l.length; i += 2) { const p = this.uv(l[i]!, l[i + 1]!); o[i] = p.x; o[i + 1] = p.y; } return o; }
  private fillAt(u: number, v: number) { const p = this.world(u, v), x = Math.floor(p.x), z = Math.floor(p.z), { w, h, fill, solid } = this.map; return x < 0 || z < 0 || x >= w || z >= h ? SOLID.forest : solid[z * w + x] ? fill[z * w + x]! : -1; }

  /** Abstand jeder Zelle zur begehbaren Fläche (Schritte, gedeckelt). */
  private *distances(): Generator<void, Float32Array, void> {
    const { w, h, solid } = this.map, N = w * h, d = new Float32Array(N), q = new Int32Array(N); let head = 0, tail = 0;
    for (let i = 0; i < N; i++) if (solid[i]) d[i] = 99; else q[tail++] = i;
    for (let s = 1; s <= RIM + 1 && head < tail; s++) {
      yield; const to = (j: number) => { if (j >= 0 && j < N && d[j]! > s) { d[j] = s; q[tail++] = j; } }, slant = s % 2 === 1;
      for (const end = tail; head < end; head++) { const i = q[head]!, x = i % w; if (s === 1 && x && x < w - 1 && !solid[i - 1] && !solid[i + 1] && !solid[i - w] && !solid[i + w]) continue; to(i - w); to(i + w); if (x) { to(i - 1); if (slant) { to(i - w - 1); to(i + w - 1); } } if (x < w - 1) { to(i + 1); if (slant) { to(i - w + 1); to(i + w + 1); } } }
    }
    return d;
  }
  /** Schraffen an Felsen, Mauern und Leere; Licht von links oben, also dichter und länger nach rechts unten. */
  private *hachures(l: Float32Array): Work {
    let run = 0; const n = l.length;
    for (let i = 0; i < n; i += 2) {
      if (i % 1200 === 0) yield;
      const j = (i + 2) % n, du = l[j]! - l[i]!, dv = l[j + 1]! - l[i + 1]!, d = Math.hypot(du, dv); if (!d) continue;
      const nu = -dv / d, nv = du / d, dark = (nu + nv) * 0.7071; // Normale nach außen
      if (dark > -0.15) this.shade.line(l[i]!, l[i + 1]!, l[j]!, l[j + 1]!);
      if ((run += d) < (dark > 0 ? 0.42 : 0.62)) continue; run = 0; const u = l[i]!, v = l[i + 1]!, k = this.fillAt(u + nu * 1.3, v + nv * 1.3), r = hash(i, n);
      if (k === SOLID.cliff || k === SOLID.void) { const len = (k === SOLID.void ? 2.6 : 1.7) + r * 1.8 + Math.max(0, dark) * 1.3, p = k === SOLID.void ? this.rim.void : this.rim.hatch; p.line(u + nu * 0.25, v + nv * 0.25, u + nu * len + dv * 0.2, v + nv * len - du * 0.2); }
      else if (k === SOLID.wall || k === SOLID.ruin) { const len = k === SOLID.wall ? 1.15 : 0.5 + r * 0.9; this.rim.brick.line(u, v, u + (nu * 0.6 + 0.8) * len * 0.8, v + (nv * 0.6 + 0.8) * len * 0.8); }
      else if (k === SOLID.forest || k === 0) { const len = 0.35 + r * 0.45 + Math.max(0, dark) * 0.5; this.rim.hatch.line(u + nu * 0.2, v + nv * 0.2, u + nu * len, v + nv * len); }
    }
  }
  /** Wasser- und Lavalinien folgen der Küste in wachsendem Abstand. */
  private *shoreLines(dist: Float32Array): Work {
    const { w, h, fill, solid } = this.map; if (!fill.some((f, i) => solid[i] && (f === SOLID.water || f === SOLID.lava))) return; let n = 0;
    for (const [at, gap] of [[1.2, 0], [2.3, 2], [3.7, 4], [5.5, 6], [7.6, 9]] as const) {
      yield; const f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = Math.max(0, Math.min(1, 0.52 + (at - dist[i]!) * 0.5));
      yield; for (const line of yield* traceSteps(f, w, h, 1)) {
        if ((n += line.length) > 1200) { n = 0; yield; } const l = this.toSheet(line); let ink: Strokes | null = null;
        for (let i = 0; i < l.length; i += 2) {
          const x = Math.floor(line[i]!), z = Math.floor(line[i + 1]!), k = x >= 0 && z >= 0 && x < w && z < h && solid[z * w + x] ? fill[z * w + x] : 0, next = k === SOLID.water ? this.rim.water : k === SOLID.lava ? this.rim.lava : null, skip = gap && (i / 2) % 23 < gap; 
          if (!next || skip) { ink = null; continue; } if (ink === next) next.to(l[i]!, l[i + 1]!); else { ink = next; next.from(l[i]!, l[i + 1]!); } }
      }
    }
  }
  /** Bäume und Trümmer im Umland, Bodenzeichen auf den Wegen – auf versetztem Raster in Blattkoordinaten. */
  private *scatter(dist: Float32Array): Work {
    const { w, h, ground, solid, fill } = this.map, b = this.bounds, step = 2.25;
    for (let r = Math.floor((b.v0 - RIM) / step); r < (b.v1 + RIM) / step; r++) { yield; for (let c = Math.floor((b.u0 - RIM) / step); c < (b.u1 + RIM) / step; c++) {
      const a = hash(c, r, 1), e = hash(c, r, 2), u = (c + (r & 1) * 0.5 + (a - 0.5) * 0.7) * step, v = (r + (e - 0.5) * 0.7) * step, p = this.world(u, v), x = Math.floor(p.x), z = Math.floor(p.z); if (x < 0 || z < 0 || x >= w || z >= h) continue;
      const i = z * w + x, d = dist[i]!, q = hash(c, r, 3);
      if (!solid[i]) { if (q < 0.34) { const pen = (ground[i] === GROUND.ember ? this.hot : this.marks).next(4); groundMark(ground[i]!, u, v, a, pen, pen); } continue; }
      if (d < 1.8 || d > RIM || q < (d - 3) / (RIM - 1)) continue;
      if (fill[i] === SOLID.forest || fill[i] === 0) this.stamps.push({ id: a > 0.62 ? 'pine' : a < 0.1 ? 'deadtree' : 'tree', u, v, s: 1.15 + e * 0.6 });
      else if ((fill[i] === SOLID.ruin && q > 0.55) || (fill[i] === SOLID.cliff && q > 0.8)) this.stamps.push({ id: fill[i] === SOLID.ruin && a > 0.72 ? 'house' : 'rock', u, v, s: 1 + e });
      else if (fill[i] === SOLID.void && q > 0.72) { this.rim.void.line(u - 0.35, v, u + 0.35, v); this.rim.void.line(u, v - 0.35, u, v + 0.35); }
    } }
  }
  private *paintWash(dist: Float32Array): Work {
    const { w, h, ground, solid, fill } = this.map, c = document.createElement('canvas'); c.width = w; c.height = h; const g = written(c), d = g.createImageData(w, h), o = d.data;
    for (let i = 0; i < w * h; i++) { if (i % 6000 === 0) yield; const t = solid[i] ? RIM_WASH[fill[i]!] : WASH[ground[i]!]; if (!t) continue; const fade = solid[i] ? Math.max(0, 1 - dist[i]! / 9) : 0.85 + hash(i % w, (i / w) | 0, 5) * 0.3; o[i * 4] = t[0]; o[i * 4 + 1] = t[1]; o[i * 4 + 2] = t[2]; o[i * 4 + 3] = t[3] * fade * 255; }
    g.putImageData(d, 0, 0); this.wash = c;
  }
  /** Strichlagen für den Nebelrand: hängen nur vom Ort ab, darum einmal vorab. */
  private *weave(): Work {
    const W = this.map.w * GRAIN, H = this.map.h * GRAIN, o = (this.grain = new Uint8Array(W * H)), sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    for (let z = 0; z < H; z++) { if (z % 24 === 0) yield; for (let x = 0; x < W; x++) { const wx = x / GRAIN, wz = z / GRAIN, u = wz * sn - wx * cs, v = -(wx * sn + wz * cs), c = Math.floor((u + v) * 1.35); o[z * W + x] = (0.18 + hash(c, Math.floor((u - v) * 0.16 + hash(c, 7) * 5)) * 0.72) * 255; } }
  }
  /** Nebelmaske, deren Rand in schräge Strichlagen ausfranst. */
  private mask(): HTMLCanvasElement {
    if (this.veil && this.veilAt === this.fog.version) return this.veil; this.veilAt = this.fog.version;
    const { w, h } = this.map, W = w * GRAIN, H = h * GRAIN, c = (this.veil ??= document.createElement('canvas')); if (c.width !== W) { c.width = W; c.height = H; } const g = written(c), d = g.createImageData(W, H), a = new Uint32Array(d.data.buffer), f = this.fog.cells, grain = this.grain;
    for (let z = 0, i = 0; z < H; z++) { const row = ((z / GRAIN) | 0) * w; for (let x = 0; x < W; x++, i++) if (f[row + ((x / GRAIN) | 0)]! > grain[i]!) a[i] = 0xff000000; }
    g.putImageData(d, 0, 0); return c;
  }
  /** Weltausrichtung (Rasterbilder) auf das Blatt legen. */
  private worldImage(g: CanvasRenderingContext2D, img: HTMLCanvasElement) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); g.save(); g.transform(-c, -s, s, -c, 0, 0); g.drawImage(img, 0, 0, this.map.w, this.map.h); g.restore(); }

  /** Zeichnet den Ausschnitt in den vollen Zeichenbereich, schrittweise und mit Nebel; `px` = Gerätepixel je CSS-Pixel. */
  *paint(g: CanvasRenderingContext2D, view: MapView, px: number): Work {
    yield* this.ink(g, view, px); const mask = this.mask(); yield; const k = view.k * px; g.setTransform(k, 0, 0, k, (view.w * px) / 2 - view.u * k, (view.h * px) / 2 - view.v * k);
    g.globalCompositeOperation = 'destination-in'; this.worldImage(g, mask); g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); settle(g.canvas); yield;
  }
  private *ink(g: CanvasRenderingContext2D, view: MapView, px: number): Work {
    const k = view.k * px, W = view.w * px, H = view.h * px, hw = view.w / view.k / 2 + 4, hh = view.h / view.k / 2 + 6; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); settle(g.canvas); yield; g.setTransform(k, 0, 0, k, W / 2 - view.u * k, H / 2 - view.v * k); g.lineCap = g.lineJoin = 'round';
    // Bei kleinem Maßstab etwas kräftiger stechen, damit die Linien nicht verschwinden
    const b = Math.max(1, 5.2 / view.k), { rim } = this, layers: [Path2D[], number, string][] = [[this.marks.parts, 0.13, '#4d4232'], [this.hot.parts, 0.17, '#8a3a14'], [rim.hatch.parts, 0.13, INK], [rim.brick.parts, 0.17, INK], [rim.void.parts, 0.2, '#2a1f42'], [rim.water.parts, 0.13, '#2b4a5c'], [rim.lava.parts, 0.18, '#8a3a14'], [this.coast.parts, 0.2, INK], [this.shade.parts, 0.42, INK]];
    // Lavierung in Streifen auf ganzen Pixeln: Als ein Stück ist das gedrehte, vergrößerte Bild der teuerste Strich des Blatts
    for (let y = 0, band = Math.ceil(H / BANDS); y < H; y += band) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, y, W, band); g.clip(); g.setTransform(k, 0, 0, k, W / 2 - view.u * k, H / 2 - view.v * k); this.worldImage(g, this.wash); g.restore(); settle(g.canvas); yield; }
    for (const [paths, w, color] of layers) for (const p of paths) { g.strokeStyle = color; g.lineWidth = w * b; g.stroke(p); settle(g.canvas); yield; }
    let n = 0; for (const s of this.stamps) if (Math.abs(s.u - view.u) < hw && s.v - view.v < hh + 3 && view.v - s.v < hh) { if (++n % STAMPS === 0) { settle(g.canvas); yield; } drawSymbol(g, SYMBOLS[s.id], s.u, s.v, s.s, b); }
    settle(g.canvas); yield;
  }
  /** Rechteck der aufgedeckten Fläche. */
  revealed(extra: { x: number; z: number }[]): Bounds {
    const { w, h, solid } = this.map, f = this.fog.cells, b = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity }, add = (x: number, z: number, r: number) => { const p = this.uv(x, z); b.u0 = Math.min(b.u0, p.x - r); b.u1 = Math.max(b.u1, p.x + r); b.v0 = Math.min(b.v0, p.y - r); b.v1 = Math.max(b.v1, p.y + r); };
    for (let z = 0; z < h; z += 2) for (let x = 0; x < w; x += 2) if (f[z * w + x]! > 110 && !solid[z * w + x]) add(x, z, 2); for (const e of extra) add(e.x, e.z, 5); return b.u0 < b.u1 ? b : this.bounds;
  }
}
let last: MapSheet | null = null;
/** Die zuletzt geöffnete Karte bleibt fertig gezeichnet liegen. */
export function sheetFor(map: LevelMap, yaw: number, fog: Fog): MapSheet { if (!last || last.map !== map || Math.abs(Math.atan2(Math.sin(last.yaw - yaw), Math.cos(last.yaw - yaw))) > 0.03) last = new MapSheet(map, yaw, fog); return last; }
