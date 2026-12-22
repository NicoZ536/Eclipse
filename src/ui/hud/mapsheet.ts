/**
 * Gestochene Landkarte: rechnet eine Rasterkarte einmalig in Linienpfade um (Küste, Schraffen, Bäume, Bodenzeichen)
 * und zeichnet sie in beliebigem Maßstab. Blattkoordinaten in Metern: u nach rechts, v nach unten, wie im Kamerabild.
 */
import { GROUND, SOLID, type PropKind } from '../../contracts/ids';
import type { LevelMap } from '../../contracts/sim';
import { coastOf, traceContours } from './contour';
import type { Fog } from './fog';
import { fromView, toView } from './logic';
import { SYMBOLS, drawSymbol, groundMark, type SymbolId } from './mapsymbols';

export interface MapView { /** Blattmitte */ u: number; v: number; /** Pixel je Meter */ k: number; w: number; h: number }
export interface Bounds { u0: number; v0: number; u1: number; v1: number }
interface Stamp { id: SymbolId; u: number; v: number; s: number }

const INK = '#1b1a2a', RIM = 13;
/** Lavierung je Boden bzw. Umgebung: Rot, Grün, Blau, Deckkraft */
const WASH: Record<number, [number, number, number, number]> = {
  [GROUND.grass]: [126, 142, 84, 0.42], [GROUND.path]: [190, 150, 84, 0.42], [GROUND.stone]: [138, 134, 130, 0.4], [GROUND.dirt]: [166, 130, 80, 0.42], [GROUND.shallow]: [84, 140, 166, 0.55], [GROUND.ash]: [112, 104, 100, 0.45],
  [GROUND.tile]: [156, 146, 126, 0.42], [GROUND.corrupted]: [122, 84, 172, 0.5], [GROUND.moss]: [104, 132, 74, 0.5], [GROUND.ember]: [204, 96, 48, 0.55], [GROUND.wood]: [160, 112, 66, 0.48],
};
const RIM_WASH: Record<number, [number, number, number, number]> = { [SOLID.water]: [74, 126, 156, 0.5], [SOLID.lava]: [204, 78, 36, 0.55], [SOLID.void]: [44, 36, 78, 0.5], [SOLID.forest]: [92, 112, 74, 0.26], [SOLID.cliff]: [120, 106, 88, 0.24], [SOLID.wall]: [110, 100, 92, 0.3], [SOLID.ruin]: [126, 114, 98, 0.24] };
const PROP: Partial<Record<PropKind, [SymbolId, number]>> = {
  tree_dead: ['deadtree', 1.1], tree_pine: ['pine', 1.2], tree_twisted: ['deadtree', 1.2], tree_giant: ['tree', 2.3], charred_tree: ['deadtree', 1.1], rock_large: ['rock', 1.3], obsidian: ['rock', 1.2], house_ruin: ['house', 2.2], gatehouse: ['tower', 2.4], tower_ruin: ['tower', 2.4], tent: ['tent', 1.5],
  statue: ['stele', 1.2], statue_giant: ['stele', 2.4], obelisk: ['stele', 1.6], monolith: ['stele', 1.6], pillar: ['pillar', 0.9], pillar_broken: ['pillar', 0.8], chain_pillar: ['pillar', 1], gravestone: ['grave', 0.9], arch: ['arch', 1.7], arch_broken: ['arch', 1.6], giant_ribs: ['arch', 2], well: ['pillar', 1], altar: ['pillar', 1.1], crystal_violet: ['crystal', 1.2], crystal_blue: ['crystal', 1.2], eclipse_shard: ['crystal', 1.8], rift: ['crystal', 1.4],
  b_smithy: ['house', 3.6], b_archive: ['tower', 3.6], b_sanctuary: ['house', 3.6], b_market: ['tent', 3.4], b_training: ['tent', 3.2], b_portal: ['arch', 3.8],
};
/** Reproduzierbarer Zufall je Ort. */
const hash = (a: number, b: number, s = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export class MapSheet {
  readonly bounds: Bounds; private coast = new Path2D(); private shade = new Path2D(); private rim: Record<'hatch' | 'water' | 'lava' | 'void' | 'brick', Path2D> = { hatch: new Path2D(), water: new Path2D(), lava: new Path2D(), void: new Path2D(), brick: new Path2D() };
  private marks = new Path2D(); private hot = new Path2D(); private stamps: Stamp[] = []; private wash: HTMLCanvasElement; private veil: HTMLCanvasElement | null = null; private veilAt = -1;
  constructor(readonly map: LevelMap, readonly yaw: number, private fog: Fog) {
    const { w, h } = map, dist = this.distances(), lines = coastOf(map).map((l) => this.toSheet(l)), b = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity };
    for (const l of lines) { this.trace(this.coast, l); for (let i = 0; i < l.length; i += 2) { b.u0 = Math.min(b.u0, l[i]!); b.u1 = Math.max(b.u1, l[i]!); b.v0 = Math.min(b.v0, l[i + 1]!); b.v1 = Math.max(b.v1, l[i + 1]!); } }
    this.bounds = lines.length ? b : { u0: 0, v0: 0, u1: w, v1: h }; for (const l of lines) this.hachures(l);
    this.shoreLines(dist); this.scatter(dist); this.wash = this.paintWash(dist);
    for (const p of map.props) { const s = PROP[p.kind]; if (!s) continue; const q = this.uv(p.x, p.z); this.stamps.push({ id: s[0], u: q.x, v: q.y, s: s[1] * Math.min(1.4, p.scale || 1) }); }
    this.stamps.sort((x, y) => x.v - y.v);
  }
  uv(x: number, z: number) { return toView(x, z, this.yaw); }
  world(u: number, v: number) { return fromView(u, v, this.yaw); }
  private toSheet(l: Float32Array) { const o = new Float32Array(l.length); for (let i = 0; i < l.length; i += 2) { const p = this.uv(l[i]!, l[i + 1]!); o[i] = p.x; o[i + 1] = p.y; } return o; }
  private trace(p: Path2D, l: Float32Array) { p.moveTo(l[0]!, l[1]!); for (let i = 2; i < l.length; i += 2) p.lineTo(l[i]!, l[i + 1]!); p.closePath(); }
  private fillAt(u: number, v: number) { const p = this.world(u, v), x = Math.floor(p.x), z = Math.floor(p.z), { w, h, fill, solid } = this.map; return x < 0 || z < 0 || x >= w || z >= h ? SOLID.forest : solid[z * w + x] ? fill[z * w + x]! : -1; }

  /** Abstand jeder Zelle zur begehbaren Fläche (Schritte, gedeckelt). */
  private distances() {
    const { w, h, solid } = this.map, d = new Float32Array(w * h).fill(99); let q: number[] = []; for (let i = 0; i < d.length; i++) if (!solid[i]) { d[i] = 0; q.push(i); }
    for (let s = 1; s <= RIM + 1 && q.length; s++) { const n: number[] = []; for (const i of q) { const x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w, s % 2 && x ? i - w - 1 : -1, s % 2 && x < w - 1 ? i - w + 1 : -1, s % 2 && x ? i + w - 1 : -1, s % 2 && x < w - 1 ? i + w + 1 : -1]) if (j >= 0 && j < d.length && d[j]! > s) { d[j] = s; n.push(j); } } q = n; }
    return d;
  }
  /** Schraffen an Felsen, Mauern und Leere; Licht von links oben, also dichter und länger nach rechts unten. */
  private hachures(l: Float32Array) {
    let run = 0; const n = l.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n, du = l[j]! - l[i]!, dv = l[j + 1]! - l[i + 1]!, d = Math.hypot(du, dv); if (!d) continue;
      const nu = -dv / d, nv = du / d, dark = (nu + nv) * 0.7071; // Normale nach außen
      if (dark > -0.15) { this.shade.moveTo(l[i]!, l[i + 1]!); this.shade.lineTo(l[j]!, l[j + 1]!); }
      if ((run += d) < (dark > 0 ? 0.42 : 0.62)) continue; run = 0; const u = l[i]!, v = l[i + 1]!, k = this.fillAt(u + nu * 1.3, v + nv * 1.3), r = hash(i, n);
      if (k === SOLID.cliff || k === SOLID.void) { const len = (k === SOLID.void ? 2.6 : 1.7) + r * 1.8 + Math.max(0, dark) * 1.3, p = k === SOLID.void ? this.rim.void : this.rim.hatch; p.moveTo(u + nu * 0.25, v + nv * 0.25); p.lineTo(u + nu * len + dv * 0.2, v + nv * len - du * 0.2); }
      else if (k === SOLID.wall || k === SOLID.ruin) { const len = k === SOLID.wall ? 1.15 : 0.5 + r * 0.9; this.rim.brick.moveTo(u, v); this.rim.brick.lineTo(u + (nu * 0.6 + 0.8) * len * 0.8, v + (nv * 0.6 + 0.8) * len * 0.8); }
      else if (k === SOLID.forest || k === 0) { const len = 0.35 + r * 0.45 + Math.max(0, dark) * 0.5; this.rim.hatch.moveTo(u + nu * 0.2, v + nv * 0.2); this.rim.hatch.lineTo(u + nu * len, v + nv * len); }
    }
  }
  /** Wasser- und Lavalinien folgen der Küste in wachsendem Abstand. */
  private shoreLines(dist: Float32Array) {
    const { w, h, fill, solid } = this.map; if (!fill.some((f, i) => solid[i] && (f === SOLID.water || f === SOLID.lava))) return;
    for (const [at, gap] of [[1.2, 0], [2.3, 2], [3.7, 4], [5.5, 6], [7.6, 9]] as const) {
      const f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = Math.max(0, Math.min(1, 0.52 + (at - dist[i]!) * 0.5));
      for (const line of traceContours(f, w, h, 1)) {
        const l = this.toSheet(line); let pen: Path2D | null = null;
        for (let i = 0; i < l.length; i += 2) {
          const x = Math.floor(line[i]!), z = Math.floor(line[i + 1]!), k = x >= 0 && z >= 0 && x < w && z < h && solid[z * w + x] ? fill[z * w + x] : 0, next = k === SOLID.water ? this.rim.water : k === SOLID.lava ? this.rim.lava : null, skip = gap && (i / 2) % 23 < gap; 
          if (!next || skip) { pen = null; continue; } if (pen === next) pen.lineTo(l[i]!, l[i + 1]!); else (pen = next).moveTo(l[i]!, l[i + 1]!); }
      }
    }
  }
  /** Bäume und Trümmer im Umland, Bodenzeichen auf den Wegen – auf versetztem Raster in Blattkoordinaten. */
  private scatter(dist: Float32Array) {
    const { w, h, ground, solid, fill } = this.map, b = this.bounds, step = 2.25;
    for (let r = Math.floor((b.v0 - RIM) / step); r < (b.v1 + RIM) / step; r++) for (let c = Math.floor((b.u0 - RIM) / step); c < (b.u1 + RIM) / step; c++) {
      const a = hash(c, r, 1), e = hash(c, r, 2), u = (c + (r & 1) * 0.5 + (a - 0.5) * 0.7) * step, v = (r + (e - 0.5) * 0.7) * step, p = this.world(u, v), x = Math.floor(p.x), z = Math.floor(p.z); if (x < 0 || z < 0 || x >= w || z >= h) continue;
      const i = z * w + x, d = dist[i]!, q = hash(c, r, 3);
      if (!solid[i]) { if (q < 0.34) groundMark(ground[i]!, u, v, a, this.marks, this.hot); continue; }
      if (d < 1.8 || d > RIM || q < (d - 3) / (RIM - 1)) continue;
      if (fill[i] === SOLID.forest || fill[i] === 0) this.stamps.push({ id: a > 0.62 ? 'pine' : a < 0.1 ? 'deadtree' : 'tree', u, v, s: 1.15 + e * 0.6 });
      else if ((fill[i] === SOLID.ruin && q > 0.55) || (fill[i] === SOLID.cliff && q > 0.8)) this.stamps.push({ id: fill[i] === SOLID.ruin && a > 0.72 ? 'house' : 'rock', u, v, s: 1 + e });
      else if (fill[i] === SOLID.void && q > 0.72) { this.rim.void.moveTo(u - 0.35, v); this.rim.void.lineTo(u + 0.35, v); this.rim.void.moveTo(u, v - 0.35); this.rim.void.lineTo(u, v + 0.35); }
    }
  }
  private paintWash(dist: Float32Array) {
    const { w, h, ground, solid, fill } = this.map, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, d = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const t = solid[i] ? RIM_WASH[fill[i]!] : WASH[ground[i]!]; if (!t) continue; const fade = solid[i] ? Math.max(0, 1 - dist[i]! / 9) : 0.85 + hash(i % w, (i / w) | 0, 5) * 0.3; d.data.set([t[0], t[1], t[2], Math.min(255, t[3] * fade * 255)], i * 4); }
    g.putImageData(d, 0, 0); return c;
  }
  /** Nebelmaske, deren Rand in schräge Strichlagen ausfranst. */
  private mask(): HTMLCanvasElement {
    if (this.veil && this.veilAt === this.fog.version) return this.veil; this.veilAt = this.fog.version;
    const { w, h } = this.map, N = 3, c = (this.veil ??= document.createElement('canvas')); c.width = w * N; c.height = h * N; const g = c.getContext('2d')!, d = g.createImageData(w * N, h * N), f = this.fog.cells, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    for (let z = 0; z < h * N; z++) for (let x = 0; x < w * N; x++) {
      const s = f[((z / N) | 0) * w + ((x / N) | 0)]!; if (!s) continue; let a = 255;
      if (s < 250) { const wx = x / N, wz = z / N, u = wz * sn - wx * cs, v = -(wx * sn + wz * cs), along = (u - v) * 0.16, across = (u + v) * 1.35, n = hash(Math.floor(across), Math.floor(along + hash(Math.floor(across), 7) * 5)); a = s / 255 > 0.18 + n * 0.72 ? 255 : 0; }
      d.data[(z * w * N + x) * 4 + 3] = a;
    }
    g.putImageData(d, 0, 0); return c;
  }
  /** Weltausrichtung (Rasterbilder) auf das Blatt legen. */
  private worldImage(g: CanvasRenderingContext2D, img: HTMLCanvasElement) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); g.save(); g.transform(-c, -s, s, -c, 0, 0); g.drawImage(img, 0, 0, this.map.w, this.map.h); g.restore(); }

  /** Zeichnet den Ausschnitt in den vollen Zeichenbereich; `px` = Gerätepixel je CSS-Pixel. */
  paint(g: CanvasRenderingContext2D, view: MapView, px: number) {
    const k = view.k * px, W = view.w * px, H = view.h * px, hw = view.w / view.k / 2 + 4, hh = view.h / view.k / 2 + 6; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.setTransform(k, 0, 0, k, W / 2 - view.u * k, H / 2 - view.v * k); g.lineCap = g.lineJoin = 'round';
    // Bei kleinem Maßstab etwas kräftiger stechen, damit die Linien nicht verschwinden
    const b = Math.max(1, 5.2 / view.k), line = (p: Path2D, w: number, color = INK) => { g.strokeStyle = color; g.lineWidth = w * b; g.stroke(p); };
    this.worldImage(g, this.wash); line(this.marks, 0.13, '#4a4335'); line(this.hot, 0.17, '#a8431c');
    line(this.rim.hatch, 0.13); line(this.rim.brick, 0.17); line(this.rim.void, 0.2, '#2a2348'); line(this.rim.water, 0.13, '#2c566e'); line(this.rim.lava, 0.18, '#a8391a'); line(this.coast, 0.2); line(this.shade, 0.42);
    for (const s of this.stamps) if (Math.abs(s.u - view.u) < hw && s.v - view.v < hh + 3 && view.v - s.v < hh) drawSymbol(g, SYMBOLS[s.id], s.u, s.v, s.s, b);
    g.globalCompositeOperation = 'destination-in'; this.worldImage(g, this.mask()); g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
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
