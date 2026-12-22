/**
 * Wegfindung auf dem Kartenraster: Freiraumkarte (Wände, Hindernisse, geschlossene Tore) plus Flussfelder,
 * die sich alle Akteure mit demselben Ziel teilen. Deterministisch, ohne Zustand in WorldState.
 */
import type { Actor, Gate, LevelMap, PropPlacement } from '../../contracts/sim';
import type { World } from '../World';
import { resolveCircle } from '../movement';

const INF = 65535;
/** weiteste Suche in Zellen */
const REACH = 90;
/** Freiraumklassen (klein, mittel, groß): so viel Platz braucht die Zellmitte. Die letzten beiden sind der Notbehelf für schiefe Engstellen zwischen Hindernissen (klein, mittel) und beachten keine verstellten Schritte. */
const CLASSES = [0.45, 0.72, 1.3, 0.25, 0.72];
const TIGHT = 3, TIGHT_MID = 4;
const isMid = (cls: number) => cls === 1 || cls === TIGHT_MID;
/** Reihenfolge der Versuche je Größenklasse */
const TRIES = [[0, TIGHT], [1, TIGHT_MID], [2]];
/** größter mittlerer Körper (Elite der Verfluchten Ritter) */
const MID_BODY = 0.69;
/** Abstand der freiesten Stelle von der Zellmitte; bleibt klar innerhalb der Zelle */
const SPOT = 0.35;
/** so weit prüft die genaue Kollisionsprobe eine Gerade */
const SIGHT = 7;
/** Eindringtiefe, die unterwegs zwischen Standpunkten geduldet wird. Das Netz selbst verlangt die Hälfte: Was es verspricht, muss auch leicht versetzt noch gehen. */
const GRAZE = 0.05;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
/** je eine von zwei Gegenrichtungen aus DX/DZ */
const HALF = [0, 2, 4, 5];
const FIELD_LIMIT = 28, REBUILD_TICKS = 14, REBUILDS_PER_TICK = 3;

interface Field { key: number; cls: number; goal: number; gx: number; gz: number; built: number; used: number; version: number; cost: Uint16Array }

/** Freiraum der Karte ohne Tore: hängt nur an Fels und Hindernissen und ändert sich nie. Schlichte Felder, also zwischen Fäden übertragbar. */
export interface NavBase { base: Float32Array; baseWide: Float32Array; baseSlim: Float32Array; jam: Uint8Array; jamMid: Uint8Array; spot: Uint8Array; spotSlim: Uint8Array }
const prepared = new WeakMap<LevelMap, NavBase>();
/** Rechnet den Freiraum vorab, etwa im Helfer neben `generateLevel`: Er kostet 50 bis 150 ms, die sonst im ersten Schritt der Welt anfallen und dort alle Räume anhalten. */
export const prepareNav = (map: LevelMap): NavBase => new Nav(map).ground;
/** Übernimmt vorab Gerechnetes. Vor dem ersten Schritt aufrufen, mit genau dem Kartenobjekt, das die Welt erhält. */
export const adoptNav = (map: LevelMap, ground: NavBase) => { prepared.set(map, ground); };

export const sizeClass = (radius: number) => (radius <= 0.47 ? 0 : radius <= 0.85 ? 1 : 2);

export class Nav {
  readonly w: number; readonly h: number; /** nach dem Aufbau nur noch gelesen */ readonly ground: NavBase;
  private base: Float32Array; private clear: Float32Array;
  /** bester Freiraum irgendwo in der Zelle: Zwei Zellen breite Türen messen an den Zellmitten nur 0,5 m */
  private baseWide: Float32Array; private wide: Float32Array; private baseSlim: Float32Array; private slim: Float32Array;
  /** Bit d gesetzt: Der Schritt zur Nachbarzelle DX/DZ[d] ist verstellt, obwohl beide Zellmitten frei sind (kleine Requisite dazwischen) */
  private jam: Uint8Array;
  /** dasselbe für mittlere Körper, geprüft von Standpunkt zu Standpunkt */
  private jamMid: Uint8Array;
  /** freieste Stelle der Zelle für mittlere Körper: 0 = Mitte, sonst Richtung DX/DZ[n - 1] */
  private spot: Uint8Array; private spotSlim: Uint8Array;
  private sig = ''; private version = 0;
  private fields: Field[] = []; private buckets: number[][] = Array.from({ length: 16 }, () => []);
  private gates: Gate[] = [];
  private tick = -1; private built = 0;
  /** Zähler für Tests und Leistungsmessung */ rebuilds = 0;
  /** Suchweite in Metern; Fernziele (Testspieler) dürfen sie erhöhen */ reach = REACH;

  constructor(private map: LevelMap) {
    this.w = map.w; this.h = map.h;
    const n = this.w * this.h, done = prepared.get(map); this.clear = new Float32Array(n); this.wide = new Float32Array(n); this.slim = new Float32Array(n);
    this.ground = done?.base.length === n ? done : { base: new Float32Array(n), baseWide: new Float32Array(n), baseSlim: new Float32Array(n), jam: new Uint8Array(n), jamMid: new Uint8Array(n), spot: new Uint8Array(n), spotSlim: new Uint8Array(n) };
    ({ base: this.base, baseWide: this.baseWide, baseSlim: this.baseSlim, jam: this.jam, jamMid: this.jamMid, spot: this.spot, spotSlim: this.spotSlim } = this.ground);
    if (this.ground !== done) this.computeBase();
  }

  // ------------------------------------------------------------ Freiraum
  private computeBase() {
    const { w, h, base, map } = this;
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      const i = z * w + x;
      if (map.solid[i] === 1) { base[i] = -1; continue; }
      let best = 2;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx >= 0 && nz >= 0 && nx < w && nz < h && map.solid[nz * w + nx] !== 1) continue;
        const ex = Math.max(0, Math.abs(dx) - 0.5), ez = Math.max(0, Math.abs(dz) - 0.5), d = Math.hypot(ex, ez);
        if (d < best) best = d;
      }
      base[i] = best;
    }
    for (const p of map.props) if (p.collide > 0) this.carve(base, p.x, p.z, p.collide + 2, (x, z) => Math.hypot(x - p.x, z - p.z) - p.collide);
    const near = new Map<number, PropPlacement[]>(), bucket = (v: number) => Math.floor(v / 4), key = (x: number, z: number) => bucket(x) * 4096 + bucket(z);
    for (const p of map.props) if (p.collide > 0) {
      const q = p.collide + 1.5; for (let bx = bucket(p.x - q); bx <= bucket(p.x + q); bx++) for (let bz = bucket(p.z - q); bz <= bucket(p.z + q); bz++) { const k = bx * 4096 + bz, l = near.get(k); if (l) l.push(p); else near.set(k, [p]); }
    }
    this.baseWide.set(base); this.baseSlim.set(base);
    for (let i = 0; i < base.length; i++) {
      if (base[i]! < 0 || base[i]! >= 1.2) continue; const cx = (i % w) + 0.5, cz = ((i / w) | 0) + 0.5, props = near.get(key(cx, cz)) ?? []; let best = base[i]!, room = best, at = 0;
      for (let d = 0; d < 8; d++) { const c = this.pointClearance(cx + DX[d]! * 0.5, cz + DZ[d]! * 0.5, props); best = Math.max(best, c); const q = this.pointClearance(cx + DX[d]! * SPOT, cz + DZ[d]! * SPOT, props); if (q > room + 0.02) { room = q; at = d + 1; } }
      if (base[i]! < CLASSES[1]! && base[i]! >= 0.2) { this.baseWide[i] = best; this.spot[i] = at; }
      if (base[i]! < CLASSES[0]!) { this.baseSlim[i] = room; this.spotSlim[i] = at; }
    }
    this.link(0, 0.45, this.baseSlim, this.jam); this.link(1, MID_BODY, this.baseWide, this.jamMid);
  }
  /** Mittlere Körper: Ein Schritt gilt nur, wenn der Körper wirklich von Standpunkt zu Standpunkt passt. */
  private link(cls: number, body: number, room: Float32Array, jam: Uint8Array) {
    const { w, h, base } = this, need = CLASSES[cls]!, roomy = body + 0.36;
    // Auch Zellen, die nur am Ziel als offen gelten (Freiraum ab 0,25)
    const usable = (i: number) => room[i]! >= need || base[i]! >= 0.25;
    for (let i = 0; i < base.length; i++) if (usable(i)) for (const d of HALF) {
      const x = i % w, z = (i / w) | 0, nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (!usable(j) || (base[i]! >= roomy && base[j]! >= roomy)) continue;
      const a = this.stand(x, z, cls), b = this.stand(nx, nz, cls); if (!this.sweep(a.x, a.z, b.x, b.z, body, GRAZE / 2)) { jam[i]! |= 1 << d; jam[j]! |= 1 << (d < 4 ? d + 1 : 11 - d); }
    }
  }
  private pointClearance(x: number, z: number, props: PropPlacement[]): number {
    const { w, h, map } = this; let best = 2;
    for (let cz = Math.floor(z - 1); cz <= Math.floor(z + 1); cz++) for (let cx = Math.floor(x - 1); cx <= Math.floor(x + 1); cx++) {
      if (cx >= 0 && cz >= 0 && cx < w && cz < h && map.solid[cz * w + cx] !== 1) continue;
      best = Math.min(best, Math.hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1)));
    }
    for (const p of props) best = Math.min(best, Math.hypot(x - p.x, z - p.z) - p.collide); return best;
  }
  private carve(out: Float32Array, x: number, z: number, r: number, d: (x: number, z: number) => number) {
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(this.w - 1, Math.floor(x + r)), z0 = Math.max(0, Math.floor(z - r)), z1 = Math.min(this.h - 1, Math.floor(z + r));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) { const i = cz * this.w + cx; out[i] = Math.min(out[i]!, d(cx + 0.5, cz + 0.5)); }
  }
  /** Tore (auch Geheimwände) ändern sich zur Laufzeit; dann gelten alle Felder als veraltet. Fels bleibt, wie er ist. */
  sync(w: World) {
    if (this.tick === w.state.tick) return;
    this.tick = w.state.tick; this.built = 0; this.gates = w.state.gates;
    let sig = ''; for (const g of w.state.gates) sig += g.closed ? '1' : '0';
    if (this.version && sig === this.sig) return;
    this.sig = sig; this.version++;
    this.clear.set(this.base); this.wide.set(this.baseWide); this.slim.set(this.baseSlim); for (const g of w.state.gates) if (g.closed) this.addGate(g);
  }
  private addGate(g: Gate) {
    const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), half = g.len / 2;
    for (const out of [this.clear, this.wide, this.slim]) this.carve(out, g.x, g.z, half + 2.3, (x, z) => { const al = Math.max(-half, Math.min(half, (x - g.x) * ux + (z - g.z) * uz)); return Math.hypot(x - g.x - ux * al, z - g.z - uz * al) - 0.3; });
  }
  /** freier Radius um die Zellmitte an dieser Stelle, negativ = blockiert */
  clearance(x: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z); return cx < 0 || cz < 0 || cx >= this.w || cz >= this.h ? -1 : this.clear[cz * this.w + cx]!;
  }
  fits(x: number, z: number, radius: number) { return this.clearance(x, z) >= CLASSES[sizeClass(radius)]!; }
  /** Ist die gerade Strecke für diesen Radius begehbar? */
  walkable(ax: number, az: number, bx: number, bz: number, radius: number): boolean {
    const need = CLASSES[sizeClass(radius)]!, d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.45));
    for (let i = 1; i <= n; i++) { const t = i / n; if (this.clearance(ax + (bx - ax) * t, az + (bz - az) * t) < need) return false; }
    return true;
  }

  // ------------------------------------------------------------ Flussfelder
  /** Feld zum Ziel; `undefined`, wenn das Rechenbudget dieses Ticks erschöpft ist. `key` > 0 bezeichnet ein bewegtes Ziel (Akteur-ID); leicht veraltete Felder werden weiterverwendet. */
  private field(x: number, z: number, cls: number, key: number): Field | null | undefined {
    let gx = Math.floor(x), gz = Math.floor(z); if (gx < 0 || gz < 0 || gx >= this.w || gz >= this.h) return null;
    if (this.clear[gz * this.w + gx]! < 0.25) { const o = this.nearestOpen(gx, gz); if (!o) return null; gx = o[0]; gz = o[1]; }
    const goal = gz * this.w + gx, k = key || -goal - 1;
    let f = this.fields.find((e) => e.key === k && e.cls === cls);
    if (f && f.version === this.version && (f.goal === goal || (this.tick - f.built < REBUILD_TICKS && Math.abs(f.gx - gx) + Math.abs(f.gz - gz) < 5))) { f.used = this.tick; return f; }
    if (this.built >= REBUILDS_PER_TICK) return f && f.version === this.version ? f : undefined;
    if (!f) {
      if (this.fields.length >= FIELD_LIMIT) { f = this.fields.reduce((a, b) => (b.used < a.used ? b : a)); f.key = k; f.cls = cls; }
      else this.fields.push((f = { key: k, cls, goal, gx, gz, built: 0, used: 0, version: 0, cost: new Uint16Array(this.w * this.h) }));
    }
    f.goal = goal; f.gx = gx; f.gz = gz; f.built = f.used = this.tick; f.version = this.version; this.built++; this.rebuilds++;
    this.flood(f); return f;
  }
  /** Ziel liegt in Fels oder Hindernis: nächste freie Zelle am Rand nehmen. */
  private nearestOpen(gx: number, gz: number): [number, number] | null {
    let best: [number, number] | null = null, bd = Infinity;
    for (let r = 1; r <= 7 && !best; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const x = gx + dx, z = gz + dz; if (x < 0 || z < 0 || x >= this.w || z >= this.h || this.clear[z * this.w + x]! < CLASSES[0]!) continue;
      const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  }
  private flood(f: Field) {
    const { w, h, clear, buckets } = this, need = CLASSES[f.cls]!, cost = f.cost, max = this.reach * 10; cost.fill(INF); for (const b of buckets) b.length = 0;
    // Zielumgebung großzügig: Ein Held an der Wand bleibt auch für große Gegner erreichbar.
    const room = isMid(f.cls) ? this.wide : f.cls === 0 ? this.slim : clear, lax = isMid(f.cls) ? 1 : 2, open = (i: number) => room[i]! >= need || (clear[i]! >= 0.25 && Math.abs((i % w) - f.gx) <= lax && Math.abs(Math.floor(i / w) - f.gz) <= lax);
    const jam = this.jamFor(f.cls); cost[f.goal] = 0; buckets[0]!.push(f.goal); let left = 1;
    for (let c = 0; left > 0 && c < max; c++) {
      const b = buckets[c & 15]!;
      for (let n = 0; n < b.length; n++) {
        const i = b[n]!; left--; if (cost[i] !== c) continue; const x = i % w, z = (i / w) | 0;
        for (let d = 0; d < 8; d++) {
          const nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
          const j = nz * w + nx; if (!open(j)) continue; if (d > 3 && !(open(z * w + nx) && open(nz * w + x))) continue; if (jam && jam[i]! & (1 << d) && !this.atGoal(f, i, j)) continue;
          const nc = c + (d > 3 ? 14 : 10); if (nc < cost[j]!) { cost[j] = nc; buckets[nc & 15]!.push(j); left++; }
        }
      }
      b.length = 0;
    }
  }
  /** Wo man in dieser Zelle am besten steht: in der Mitte, mittlere Körper neben Hindernissen an der freiesten Stelle */
  private stand(x: number, z: number, cls: number) {
    const i = z * this.w + x, s = isMid(cls) ? this.spot[i]! : cls === 0 ? this.spotSlim[i]! : 0; return { x: x + 0.5 + (s ? DX[s - 1]! * SPOT : 0), z: z + 0.5 + (s ? DZ[s - 1]! * SPOT : 0) };
  }
  /** Direkt am Ziel gelten Sperren für mittlere Körper nicht: In Schlagweite kommen sie auch, wenn sie den Platz des Helden nicht ganz erreichen. */
  private atGoal(f: Field, i: number, j: number) {
    const w = this.w, by = (c: number) => Math.max(Math.abs((c % w) - f.gx), Math.abs(((c / w) | 0) - f.gz)) <= 1; return f.cls === 1 && by(i) && by(j);
  }
  private jamFor(cls: number) { return cls >= TIGHT ? null : cls === 1 ? this.jamMid : this.jam; }
  /** Weglänge in Metern oder Infinity */
  pathLength(ax: number, az: number, bx: number, bz: number, radius: number, key = 0): number {
    const r = this.route(ax, az, bx, bz, radius, key); return r ? r.f.cost[r.i]! / 10 : Infinity;
  }
  /** Feld und Startzelle; kleine und mittlere Akteure dürfen sich notfalls durch Engstellen zwängen. */
  private route(ax: number, az: number, bx: number, bz: number, radius: number, key: number): { f: Field; i: number } | null | undefined {
    const cls = sizeClass(radius);
    for (const c of TRIES[cls]!) { const f = this.field(bx, bz, c, key); if (!f) return f; const i = this.start(f, ax, az, radius); if (i >= 0) return { f, i }; }
    return null;
  }
  /** Liegt zwischen zwei nahen Punkten weder Wand noch geschlossenes Tor? */
  private touches(ax: number, az: number, bx: number, bz: number): boolean {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2); for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (this.map.solid[Math.floor(z) * this.w + Math.floor(x)] === 1 || this.crossesGate(x, z)) return false; } return true;
  }
  private crossesGate(x: number, z: number): boolean {
    for (const g of this.gates) if (g.closed) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z; if (Math.abs(dx * ux + dz * uz) < g.len / 2 + 0.3 && Math.abs(dx * uz - dz * ux) < 0.25) return true; } return false;
  }
  /** Beste Startzelle: die eigene oder die günstigste in der Nähe. Zellen hinter einer Requisite zählen nur, wenn keine andere erreichbar ist; sonst drückt der Akteur dagegen. */
  private start(f: Field, x: number, z: number, radius: number): number {
    const cx = Math.floor(x), cz = Math.floor(z), own = cz * this.w + cx; if (cx >= 0 && cz >= 0 && cx < this.w && cz < this.h && f.cost[own]! < INF) return own;
    let best = -1, bc = Infinity, behind = -1, hc = Infinity;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.h) continue;
      const j = nz * this.w + nx, c = f.cost[j]!; if (c === INF || this.map.solid[j] === 1 || !this.touches(x, z, nx + 0.5, nz + 0.5)) continue; const v = c + Math.hypot(dx, dz) * 20;
      const p = this.stand(nx, nz, f.cls); if (v < bc && this.sweep(x, z, p.x, p.z, radius)) { bc = v; best = j; } else if (v < hc) { hc = v; behind = j; }
    }
    return best >= 0 ? best : behind;
  }
  /**
   * Nächster Wegpunkt Richtung Ziel; `null` = nicht erreichbar, `undefined` = noch nicht berechnet. Kürzt den Weg ab, solange die Gerade frei ist.
   * Gewählt wird der erreichbare Standpunkt mit der kleinsten Summe aus Restweg und halber Entfernung: Unterwegs dorthin kann kein anderer besser werden, der Akteur pendelt also nicht.
   * Halb, weil benachbarte Standpunkte bis zu 1,7 m auseinanderliegen, im Netz aber nur eine Zelle zählen; sonst bliebe er auf einem Standpunkt stehen.
   */
  waypoint(ax: number, az: number, bx: number, bz: number, radius: number, key = 0): { x: number; z: number } | null | undefined {
    if (this.walkable(ax, az, bx, bz, radius) && this.sweep(ax, az, bx, bz, radius)) return { x: bx, z: bz };
    const r = this.route(ax, az, bx, bz, radius, key); if (!r) return r; const f = r.f, { w, h } = this, cost = f.cost; if (cost[r.i] === 0) return { x: bx, z: bz };
    const list: { x: number; z: number; v: number }[] = []; let here = Infinity;
    const add = (c: number) => { const p = this.stand(c % w, (c / w) | 0, f.cls), d = Math.hypot(p.x - ax, p.z - az), v = cost[c]! / 10 + d * 0.5; if (d < 0.1) here = Math.min(here, v); else if (d < SIGHT) list.push({ ...p, v }); };
    // Der Weg selbst, so weit man sieht
    let i = r.i, first: { x: number; z: number } | null = null;
    for (let s = 0; s < 9 && cost[i]! > 0; s++) { const n = this.next(f, i); if (n < 0) break; i = n; first ??= this.stand(i % w, (i / w) | 0, f.cls); add(i); }
    // Die Zellen ringsum für alle, die neben dem Netz stehen
    const cx = Math.floor(ax), cz = Math.floor(az); for (let z = Math.max(0, cz - 1); z <= Math.min(h - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(w - 1, cx + 1); x++) if (cost[z * w + x]! < INF) add(z * w + x);
    list.sort((p, q) => p.v - q.v);
    for (const p of list) { if (p.v > here) return first ?? list[0]!; /* schon am besten Platz: weiter, notfalls streifend, nie zurück */ if (this.sweep(ax, az, p.x, p.z, radius, f.cls < TIGHT ? GRAZE : 0)) return { x: p.x, z: p.z }; }
    if (cost[cz * w + cx] === INF) { const out = this.escape(f, ax, az, radius); if (out) return out; }
    for (const p of list) if (this.sweep(ax, az, p.x, p.z, radius)) return { x: p.x, z: p.z };
    return first ?? { x: bx, z: bz };
  }
  /**
   * Nische zwischen Requisiten, die das Zellnetz nicht kennt: tastet die Umgebung in 20-cm-Schritten nach dem nächsten Standpunkt im Netz ab.
   * Liefert den weitesten Punkt dieses Weges, der in gerader Linie frei ist. Selten nötig, deshalb darf es etwas kosten.
   */
  private escape(f: Field, ax: number, az: number, radius: number): { x: number; z: number } | null {
    const step = 0.2, N = 17, S = N * 2 + 1, from = new Int16Array(S * S).fill(-1), todo = [N * S + N], at = (k: number) => ({ x: ax + ((k % S) - N) * step, z: az + (((k / S) | 0) - N) * step }); from[todo[0]!] = todo[0]!;
    for (const k of todo) {
      const p = at(k), cx = Math.floor(p.x), cz = Math.floor(p.z);
      if (cx >= 0 && cz >= 0 && cx < this.w && cz < this.h && f.cost[cz * this.w + cx]! < INF) {
        const q = this.stand(cx, cz, f.cls); if (Math.hypot(q.x - p.x, q.z - p.z) < step && this.sweep(p.x, p.z, q.x, q.z, radius, GRAZE)) { let n = k; while (from[n] !== n) { const m = at(n); if (this.sweep(ax, az, m.x, m.z, radius, GRAZE)) return m; n = from[n]!; } return q; }
      }
      const gx = k % S, gz = (k / S) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = gx + DX[d]!, nz = gz + DZ[d]!, j = nz * S + nx; if (nx < 0 || nz < 0 || nx >= S || nz >= S || from[j] !== -1) continue;
        const m = at(j), c = resolveCircle(this.map, this.gates, m.x, m.z, radius); if (Math.hypot(c.x - m.x, c.z - m.z) > GRAZE) continue; from[j] = k; todo.push(j);
      }
    }
    return null;
  }
  /** Nachbarzelle mit dem kürzesten Restweg, -1 = keine */
  private next(f: Field, i: number): number {
    const { w, h } = this, cost = f.cost, jam = this.jamFor(f.cls), x = i % w, z = (i / w) | 0; let bi = -1, bc = cost[i]!;
    for (let d = 0; d < 8; d++) {
      const nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (cost[j]! >= bc) continue;
      if (d > 3 && (cost[z * w + nx] === INF || cost[nz * w + x] === INF)) continue; if (jam && jam[i]! & (1 << d) && !this.atGoal(f, i, j)) continue; bc = cost[j]!; bi = j;
    }
    return bi;
  }
  /** Genaue Prüfung der Geraden mit dem Körperkreis; leichtes Streifen ist erlaubt, am Ziel auch Anstehen. Mit `graze` gilt genau diese Eindringtiefe, auch am Ziel. */
  private sweep(ax: number, az: number, bx: number, bz: number, radius: number, graze = 0): boolean {
    const d = Math.hypot(bx - ax, bz - az), n = Math.min(24, Math.ceil(d / 0.3)), dx = (bx - ax) / (d || 1), dz = (bz - az) / (d || 1);
    for (let i = 1; i <= n; i++) {
      const t = Math.min(d, i * 0.3), x = ax + dx * t, z = az + dz * t, p = resolveCircle(this.map, this.gates, x, z, radius);
      if (p.hit && Math.hypot(p.x - x, p.z - z) > (graze || 0.07)) return !graze && t > d - radius - 0.4;
    }
    return true;
  }
}

const navs = new WeakMap<World, Nav>();
export function navOf(w: World): Nav { let n = navs.get(w); if (!n) navs.set(w, (n = new Nav(w.map))); n.sync(w); return n; }

/**
 * Bewegungsrichtung zu einem Punkt (Radiant), null = unerreichbar, undefined = Weg wird noch berechnet. Wegpunkte gelten einige Ticks;
 * kommt der Akteur nicht vom Fleck, weicht er kurz seitlich aus.
 */
export function heading(w: World, a: Actor, tx: number, tz: number, key = 0): number | null | undefined {
  const m = a.mem, now = w.state.tick, n = navOf(w);
  if (m.navUntil === undefined || now >= m.navUntil || Math.hypot(tx - m.navTx, tz - m.navTz) > 1.2 || Math.hypot(m.navX - a.x, m.navZ - a.z) < 0.35) {
    const p = n.waypoint(a.x, a.z, tx, tz, a.radius, key);
    if (p === undefined) { m.navUntil = now + 1; if (m.navOk !== true || Math.hypot(m.navX - a.x, m.navZ - a.z) < 0.35) return undefined; }
    else { m.navOk = !!p; if (p) { m.navX = p.x; m.navZ = p.z; } m.navTx = tx; m.navTz = tz; m.navUntil = now + 7 + (a.id % 4); }
  } else if (m.navOk && m.navX === m.navTx && m.navZ === m.navTz) { m.navX = m.navTx = tx; m.navZ = m.navTz = tz; }
  // Festhängen erkennen: alle halbe Sekunde Fortschritt messen
  if (m.stuckAt === undefined || now - m.stuckAt > 45) { m.stuckAt = now; m.stuckX = a.x; m.stuckZ = a.z; }
  else if (now - m.stuckAt >= 30) {
    const moved = Math.hypot(a.x - m.stuckX, a.z - m.stuckZ); if (moved < 0.25 && Math.hypot(tx - a.x, tz - a.z) > a.radius + 0.8 && !a.action) { m.freeUntil = now + 24; m.freeSide = w.rng.chance(0.5) ? 1.4 : -1.4; }
    m.stuckAt = now; m.stuckX = a.x; m.stuckZ = a.z;
  }
  if (!m.navOk) return null;
  const dir = Math.atan2(m.navX - a.x, m.navZ - a.z); return m.freeUntil > now ? dir + m.freeSide : dir;
}
/** Setzt die Bewegungsabsicht zu einem Punkt. Liefert false, wenn kein Weg existiert. */
export function walkTo(w: World, a: Actor, x: number, z: number, speed = 1, key = 0): boolean {
  const h = heading(w, a, x, z, key); if (h === null) return false; if (h === undefined) return true;
  a.intent.mx = Math.sin(h); a.intent.mz = Math.cos(h); a.intent.speed = speed; return true;
}
