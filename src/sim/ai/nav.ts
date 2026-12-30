/**
 * Wegfindung auf dem Kartenraster: Freiraumkarte (Wände, Hindernisse, geschlossene Tore) plus Flussfelder,
 * die sich alle Akteure mit demselben Ziel teilen. Deterministisch, ohne Zustand in WorldState.
 */
import type { Actor, Gate, LevelMap } from '../../contracts/sim';
import type { World } from '../World';
import { resolveAt } from '../movement';
import { allBodies, bodiesNear, bodyDist, lintelsOf, looseKey, looseOf, type Body } from '../colliders';
import { hypot } from '../../core/math';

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
/** So viele Zellen weit sucht jemand den Anschluss ans Netz, der in eine Nische geraten ist */
const ASTRAY = 4;
/** so weit prüft die genaue Kollisionsprobe eine Gerade */
const SIGHT = 7;
/** Eindringtiefe, die unterwegs zwischen Standpunkten geduldet wird. Das Netz selbst verlangt die Hälfte: Was es verspricht, muss auch leicht versetzt noch gehen. */
const GRAZE = 0.05;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
/** je eine von zwei Gegenrichtungen aus DX/DZ */
const HALF = [0, 2, 4, 5];
/** So viele Ticks ohne kürzeren Restweg gelten als Stillstand */
const STALL = 120;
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
  /** Tore, wie sie beim letzten Abgleich standen (1 = zu) */ private shut: number[] = []; /** ebenso die vergänglichen Körper */ private stood = ''; private version = 0;
  private fields: Field[] = []; /** Fächer der Ausbreitung; gezählt statt gekürzt, sonst gäben sie ihren Speicher bei jedem Feld wieder ab */ private buckets: number[][] = Array.from({ length: 16 }, () => []); private fill = new Int32Array(16);
  /** 1 = Zelle unter einem niedrigen Bogen: für große Körper zu */ private low: Uint8Array;
  private gates: Gate[] = []; /** Zwischenspeicher eines Flussfelds */ private pass: Uint8Array;
  private tick = -1; private built = 0; /** Tick des letzten Umwegs */ private searched = -99;
  /** Zähler für Tests und Leistungsmessung */ rebuilds = 0;
  /** Suchweite in Metern; Fernziele (Testspieler) dürfen sie erhöhen */ reach = REACH;

  constructor(private map: LevelMap) {
    this.w = map.w; this.h = map.h;
    const n = this.w * this.h, done = prepared.get(map); this.clear = new Float32Array(n); this.wide = new Float32Array(n); this.slim = new Float32Array(n); this.pass = new Uint8Array(n);
    this.ground = done?.base.length === n ? done : { base: new Float32Array(n), baseWide: new Float32Array(n), baseSlim: new Float32Array(n), jam: new Uint8Array(n), jamMid: new Uint8Array(n), spot: new Uint8Array(n), spotSlim: new Uint8Array(n) };
    ({ base: this.base, baseWide: this.baseWide, baseSlim: this.baseSlim, jam: this.jam, jamMid: this.jamMid, spot: this.spot, spotSlim: this.spotSlim } = this.ground);
    if (this.ground !== done) this.computeBase();
    this.low = new Uint8Array(n); for (const b of lintelsOf(map)) this.eachCell(b.x + b.dx / 2, b.z + b.dz / 2, b.r + 1.3 + hypot(b.dx, b.dz) / 2, (i, x, z) => { if (bodyDist(b, x, z) < CLASSES[2]!) this.low[i] = 1; });
  }

  // ------------------------------------------------------------ Freiraum
  private computeBase() {
    const { w, h, base, map } = this;
    const away: number[] = []; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) away.push(hypot(Math.max(0, Math.abs(dx) - 0.5), Math.max(0, Math.abs(dz) - 0.5)));
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      const i = z * w + x;
      if (map.solid[i] === 1) { base[i] = -1; continue; }
      let best = 2;
      for (let dz = -2, k = 0; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++, k++) {
        const nx = x + dx, nz = z + dz; if (away[k]! >= best || (nx >= 0 && nz >= 0 && nx < w && nz < h && map.solid[nz * w + nx] !== 1)) continue; best = away[k]!;
      }
      base[i] = best;
    }
    for (const b of allBodies(map)) this.carve(base, b.x + b.dx / 2, b.z + b.dz / 2, b.r + 2 + hypot(b.dx, b.dz) / 2, (x, z) => bodyDist(b, x, z));
    this.baseWide.set(base); this.baseSlim.set(base);
    for (let i = 0; i < base.length; i++) {
      if (base[i]! < 0 || base[i]! >= CLASSES[1]!) continue; const wide = base[i]! >= 0.2, cx = (i % w) + 0.5, cz = ((i / w) | 0) + 0.5, props = bodiesNear(map, cx, cz); let best = base[i]!, room = best, at = 0;
      for (let d = 0; d < 8; d++) { if (wide) best = Math.max(best, this.pointClearance(cx + DX[d]! * 0.5, cz + DZ[d]! * 0.5, props)); const q = this.pointClearance(cx + DX[d]! * SPOT, cz + DZ[d]! * SPOT, props); if (q > room + 0.02) { room = q; at = d + 1; } }
      if (wide) { this.baseWide[i] = best; this.spot[i] = at; }
      if (base[i]! < CLASSES[0]!) { this.baseSlim[i] = room; this.spotSlim[i] = at; }
    }
    this.link(0, 0.45, this.baseSlim, this.jam); this.link(1, MID_BODY, this.baseWide, this.jamMid);
  }
  /** Mittlere Körper: Ein Schritt gilt nur, wenn der Körper wirklich von Standpunkt zu Standpunkt passt. */
  private link(cls: number, body: number, room: Float32Array, jam: Uint8Array) {
    const { w, h, base } = this, need = CLASSES[cls]!, roomy = body + 0.36;
    /** Ohne Tore und vergängliche Körper sagt der Freiraum allein, wo sicher nichts anstößt */ const sure = !this.gates.length && !looseOf(this.map).length;
    // Auch Zellen, die nur am Ziel als offen gelten (Freiraum ab 0,25)
    const usable = (i: number) => room[i]! >= need || base[i]! >= 0.25;
    for (let i = 0; i < base.length; i++) if (usable(i)) for (const d of HALF) {
      const x = i % w, z = (i / w) | 0, nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (!usable(j) || (base[i]! >= roomy && base[j]! >= roomy)) continue;
      this.place(x, z, cls); const ax = this.sx, az = this.sz; this.place(nx, nz, cls); if (!this.sweep(ax, az, this.sx, this.sz, body, GRAZE / 2, 0.12, sure)) { jam[i]! |= 1 << d; jam[j]! |= 1 << (d < 4 ? d + 1 : 11 - d); }
    }
  }
  private pointClearance(x: number, z: number, props: Body[]): number {
    const { w, h, map } = this; let best = 2;
    for (let cz = Math.floor(z - 1); cz <= Math.floor(z + 1); cz++) for (let cx = Math.floor(x - 1); cx <= Math.floor(x + 1); cx++) {
      if (cx >= 0 && cz >= 0 && cx < w && cz < h && map.solid[cz * w + cx] !== 1) continue;
      const ex = x < cx ? cx - x : x > cx + 1 ? x - cx - 1 : 0, ez = z < cz ? cz - z : z > cz + 1 ? z - cz - 1 : 0; if (ex >= best || ez >= best) continue; best = Math.min(best, hypot(ex, ez));
    }
    for (let i = 0; i < props.length; i++) best = Math.min(best, bodyDist(props[i]!, x, z)); return best;
  }
  private carve(out: Float32Array, x: number, z: number, r: number, d: (x: number, z: number) => number) {
    this.eachCell(x, z, r, (i, cx, cz) => { out[i] = Math.min(out[i]!, d(cx, cz)); });
  }
  private eachCell(x: number, z: number, r: number, fn: (i: number, x: number, z: number) => void) {
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(this.w - 1, Math.floor(x + r)), z0 = Math.max(0, Math.floor(z - r)), z1 = Math.min(this.h - 1, Math.floor(z + r));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) fn(cz * this.w + cx, cx + 0.5, cz + 0.5);
  }
  /** Tore (auch Geheimwände) ändern sich zur Laufzeit; dann gelten alle Felder als veraltet. Fels bleibt, wie er ist. */
  sync(w: World) {
    if (this.tick === w.state.tick) return;
    this.tick = w.state.tick; this.built = 0; this.gates = w.state.gates;
    const { gates, shut } = this; let same = shut.length === gates.length; for (let i = 0; i < gates.length; i++) { const v = +gates[i]!.closed; if (shut[i] !== v) { same = false; shut[i] = v; } } shut.length = gates.length; const stood = looseKey(this.map); if (stood !== this.stood) { same = false; this.stood = stood; }
    if (this.version && same) return;
    this.version++;
    this.clear.set(this.base); this.wide.set(this.baseWide); this.slim.set(this.baseSlim); for (const g of w.state.gates) if (g.closed) this.addGate(g);
    for (const b of looseOf(this.map)) for (const out of [this.clear, this.wide, this.slim]) this.carve(out, b.x, b.z, b.r + 2, (x, z) => bodyDist(b, x, z));
  }
  private addGate(g: Gate) {
    const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), half = g.len / 2;
    for (const out of [this.clear, this.wide, this.slim]) this.carve(out, g.x, g.z, half + 2.3, (x, z) => { const al = Math.max(-half, Math.min(half, (x - g.x) * ux + (z - g.z) * uz)); return hypot(x - g.x - ux * al, z - g.z - uz * al) - 0.3; });
  }
  /** freier Radius um die Zellmitte an dieser Stelle, negativ = blockiert */
  clearance(x: number, z: number): number {
    const cx = Math.floor(x), cz = Math.floor(z); return cx < 0 || cz < 0 || cx >= this.w || cz >= this.h ? -1 : this.clear[cz * this.w + cx]!;
  }
  fits(x: number, z: number, radius: number) { return this.clearance(x, z) >= CLASSES[sizeClass(radius)]! && !this.barred(x, z, radius); }
  private barred(x: number, z: number, radius: number) { return sizeClass(radius) === 2 && this.low[Math.floor(z) * this.w + Math.floor(x)] === 1; }
  /** Ist die gerade Strecke für diesen Radius begehbar? */
  walkable(ax: number, az: number, bx: number, bz: number, radius: number): boolean {
    const need = CLASSES[sizeClass(radius)]!, d = hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.45));
    for (let i = 1; i <= n; i++) { const t = i / n; const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (this.clearance(x, z) < need || this.barred(x, z, radius)) return false; }
    return true;
  }

  // ------------------------------------------------------------ Flussfelder
  /** Feld zum Ziel; `undefined`, wenn das Rechenbudget dieses Ticks erschöpft ist. `key` > 0 bezeichnet ein bewegtes Ziel (Akteur-ID); leicht veraltete Felder werden weiterverwendet. */
  private field(x: number, z: number, cls: number, key: number): Field | null | undefined {
    let gx = Math.floor(x), gz = Math.floor(z); if (gx < 0 || gz < 0 || gx >= this.w || gz >= this.h) return null;
    if (this.clear[gz * this.w + gx]! < 0.25) { const o = this.nearestOpen(gx, gz); if (!o) return null; gx = o[0]; gz = o[1]; }
    const goal = gz * this.w + gx, k = key || -goal - 1;
    let f: Field | undefined; for (const e of this.fields) if (e.key === k && e.cls === cls) { f = e; break; }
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
    const { w, h, clear, buckets, fill } = this, need = CLASSES[f.cls]!, cost = f.cost, max = this.reach * 10; cost.fill(INF); fill.fill(0);
    // Zielumgebung großzügig: Ein Held an der Wand bleibt auch für große Gegner erreichbar.
    const room = isMid(f.cls) ? this.wide : f.cls === 0 ? this.slim : clear, lax = isMid(f.cls) ? 1 : 2, jam = this.jamFor(f.cls), pass = this.pass.fill(0), low = f.cls === 2 ? this.low : null;
    /** 2 = offen, 1 = zu; jede Zelle wird höchstens einmal bewertet */
    const { gx, gz } = f, open = (i: number) => (pass[i] ||= (room[i]! >= need && !low?.[i]) || (clear[i]! >= 0.25 && Math.abs((i % w) - gx) <= lax && Math.abs(((i / w) | 0) - gz) <= lax) ? 2 : 1) === 2;
    cost[f.goal] = 0; buckets[0]![fill[0]!++] = f.goal; let left = 1;
    const spread = (from: number) => { for (let c = from; left > 0 && c < max; c++) {
      const at = c & 15, b = buckets[at]!, size = fill[at]!, near = c + 10, far = c + 14, kn = near & 15, kf = far & 15, bn = buckets[kn]!, bf = buckets[kf]!; let nn = fill[kn]!, nf = fill[kf]!; // in das eigene Fach kommt beim Leeren nichts hinzu
      for (let n = 0; n < size; n++) {
        const i = b[n]!; left--; if (cost[i] !== c) continue; const x = i % w, shut = jam ? jam[i]! : 0;
        const e = x < w - 1 && open(i + 1), o = x > 0 && open(i - 1), s = i + w < cost.length && open(i + w), u = i >= w && open(i - w);
        if (e && !(shut & 1) && near < cost[i + 1]!) { cost[i + 1] = near; bn[nn++] = i + 1; left++; }
        if (o && !(shut & 2) && near < cost[i - 1]!) { cost[i - 1] = near; bn[nn++] = i - 1; left++; }
        if (s && !(shut & 4) && near < cost[i + w]!) { cost[i + w] = near; bn[nn++] = i + w; left++; }
        if (u && !(shut & 8) && near < cost[i - w]!) { cost[i - w] = near; bn[nn++] = i - w; left++; }
        // Schräg nur, wo beide geraden Nachbarn offen sind
        if (e && s && !(shut & 16) && far < cost[i + w + 1]! && open(i + w + 1)) { cost[i + w + 1] = far; bf[nf++] = i + w + 1; left++; }
        if (e && u && !(shut & 32) && far < cost[i - w + 1]! && open(i - w + 1)) { cost[i - w + 1] = far; bf[nf++] = i - w + 1; left++; }
        if (o && s && !(shut & 64) && far < cost[i + w - 1]! && open(i + w - 1)) { cost[i + w - 1] = far; bf[nf++] = i + w - 1; left++; }
        if (o && u && !(shut & 128) && far < cost[i - w - 1]! && open(i - w - 1)) { cost[i - w - 1] = far; bf[nf++] = i - w - 1; left++; }
      }
      fill[at] = 0; fill[kn] = nn; fill[kf] = nf;
    } }; spread(0);
    // Verstellte Schritte direkt am Ziel nur für Zellen, die sonst gar keinen Weg hätten; wer außen herum kommt, geht außen herum
    if (!jam || f.cls !== 1) return; fill.fill(0); const late: number[] = [];
    for (let z = f.gz - 1; z <= f.gz + 1; z++) for (let x = f.gx - 1; x <= f.gx + 1; x++) { const i = z * w + x; if (x < 0 || z < 0 || x >= w || z >= h || cost[i] === INF) continue; for (let d = 0; d < 8; d++) { const nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (jam[i]! & (1 << d) && this.atGoal(f, i, j) && open(j) && cost[j] === INF && (d < 4 || (open(z * w + nx) && open(nz * w + x)))) late.push(j, cost[i]! + (d > 3 ? 14 : 10)); } }
    for (let k = 0; k < late.length; k += 2) { const j = late[k]!, c = late[k + 1]!; if (c < cost[j]!) { cost[j] = c; buckets[c & 15]![fill[c & 15]!++] = j; left = 1; spread(c); } }
  }
  /** Wo man in dieser Zelle am besten steht: in der Mitte, mittlere Körper neben Hindernissen an der freiesten Stelle */
  private stand(x: number, z: number, cls: number) { this.place(x, z, cls); return { x: this.sx, z: this.sz }; }
  /** dasselbe nach `sx`, `sz`: Jeder Gegner fragt je Schritt nach bis zu 18 Standpunkten */ private sx = 0; private sz = 0;
  private place(x: number, z: number, cls: number) {
    const i = z * this.w + x, s = isMid(cls) ? this.spot[i]! : cls === 0 ? this.spotSlim[i]! : 0; this.sx = x + 0.5 + (s ? DX[s - 1]! * SPOT : 0); this.sz = z + 0.5 + (s ? DZ[s - 1]! * SPOT : 0);
  }
  /** Direkt am Ziel gelten Sperren für mittlere Körper nicht: In Schlagweite kommen sie auch, wenn sie den Platz des Helden nicht ganz erreichen. */
  private atGoal(f: Field, i: number, j: number) {
    const w = this.w, by = (c: number) => Math.max(Math.abs((c % w) - f.gx), Math.abs(((c / w) | 0) - f.gz)) <= 1; return f.cls === 1 && by(i) && by(j);
  }
  private jamFor(cls: number) { return cls >= TIGHT ? null : cls === 1 ? this.jamMid : this.jam; }
  /** Weglänge in Metern oder Infinity; `astray` siehe `route` */
  pathLength(ax: number, az: number, bx: number, bz: number, radius: number, key = 0, astray = false): number {
    const r = this.route(ax, az, bx, bz, radius, key, astray) ?? (astray ? this.snug(null, ax, az, bx, bz, radius, key) : null); return r ? r.f.cost[r.i]! / 10 : Infinity;
  }
  /** Hängt diese Stelle selbst am Wegenetz zu b? Anders als `pathLength`, das von einer Nische aus auch die nächste offene Zelle nimmt: Dort kommt man heraus, aber nicht wieder hinein. */
  reachable(x: number, z: number, bx: number, bz: number, radius: number): boolean {
    const own = Math.floor(z) * this.w + Math.floor(x); for (const c of TRIES[sizeClass(radius)]!) { const f = this.field(bx, bz, c, 0); if (!f) return false; if (f.cost[own]! < INF) return true; } return false;
  }
  /** Feld und Startzelle; kleine und mittlere Akteure dürfen sich notfalls durch Engstellen zwängen. `astray`: Wer in eine Nische abseits des Netzes geraten ist, sucht den Anschluss weiter weg, statt für immer stehen zu bleiben. */
  private route(ax: number, az: number, bx: number, bz: number, radius: number, key: number, astray = false): { f: Field; i: number } | null | undefined {
    const cls = sizeClass(radius);
    for (const c of TRIES[cls]!) { const f = this.field(bx, bz, c, key); if (!f) return f; const i = this.start(f, ax, az, radius); if (i >= 0) return { f, i }; }
    if (astray) for (const c of TRIES[cls]!) { const f = this.field(bx, bz, c, key); if (!f) return f; const i = this.start(f, ax, az, radius, ASTRAY); if (i >= 0) return { f, i }; }
    return null;
  }
  /**
   * Letzter Ausweg für mittlere Körper in einer Tasche außerhalb ihres Netzes: Ihre Startzelle läge hinter einer Mauerecke, oder sie hätten gar keinen Weg und blieben stehen.
   * Dort führt sie das kleine Netz; ob sie durch die Lücken passen, prüfen `waypoint` und `detour` mit dem wahren Halbmesser. `null`, solange das eigene Netz sie trägt.
   */
  private snug(r: { f: Field; i: number } | null, ax: number, az: number, bx: number, bz: number, radius: number, key: number): { f: Field; i: number } | null {
    const own = Math.floor(az) * this.w + Math.floor(ax); if (sizeClass(radius) !== 1 || (r && r.f.cost[own]! < INF)) return null;
    const f = this.field(bx, bz, 0, key); return f && f.cost[own]! < INF ? { f, i: own } : null;
  }
  /** Liegt zwischen zwei nahen Punkten weder Wand noch geschlossenes Tor? */
  private touches(ax: number, az: number, bx: number, bz: number): boolean {
    const d = hypot(bx - ax, bz - az), n = Math.ceil(d / 0.2); for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (this.map.solid[Math.floor(z) * this.w + Math.floor(x)] === 1 || this.crossesGate(x, z)) return false; } return true;
  }
  private crossesGate(x: number, z: number): boolean {
    for (const g of this.gates) if (g.closed) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z; if (Math.abs(dx * ux + dz * uz) < g.len / 2 + 0.3 && Math.abs(dx * uz - dz * ux) < 0.25) return true; } return false;
  }
  /** Beste Startzelle: die eigene oder die günstigste in der Nähe. Zellen hinter einer Requisite zählen nur, wenn keine andere erreichbar ist; sonst drückt der Akteur dagegen. */
  private start(f: Field, x: number, z: number, radius: number, within = 2): number {
    const cx = Math.floor(x), cz = Math.floor(z), own = cz * this.w + cx; if (cx >= 0 && cz >= 0 && cx < this.w && cz < this.h && f.cost[own]! < INF) return own;
    let best = -1, bc = Infinity, behind = -1, hc = Infinity;
    for (let dz = -within; dz <= within; dz++) for (let dx = -within; dx <= within; dx++) {
      const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.h) continue;
      const j = nz * this.w + nx, c = f.cost[j]!; if (c === INF || this.map.solid[j] === 1 || !this.touches(x, z, nx + 0.5, nz + 0.5)) continue; const v = c + hypot(dx, dz) * 20;
      const p = this.stand(nx, nz, f.cls); if (v < bc && this.sweep(x, z, p.x, p.z, radius)) { bc = v; best = j; } else if (v < hc) { hc = v; behind = j; }
    }
    return best >= 0 ? best : behind;
  }
  /** Standpunkte in Reichweite, der beste zuerst; wiederverwendet statt je Aufruf neu angelegt. `here`: Wert des Platzes, auf dem man schon steht */
  private nearX = new Float64Array(18); private nearZ = new Float64Array(18); private nearV = new Float64Array(18); private near = 0; private here = Infinity;
  private weigh(f: Field, c: number, ax: number, az: number) {
    this.place(c % this.w, (c / this.w) | 0, f.cls); const { sx, sz, nearX: X, nearZ: Z, nearV: V } = this, d = hypot(sx - ax, sz - az), v = f.cost[c]! / 10 + d * 0.5; if (d < 0.1) { this.here = Math.min(this.here, v); return; } if (d >= SIGHT) return;
    let k = this.near++; for (; k > 0 && V[k - 1]! > v; k--) { X[k] = X[k - 1]!; Z[k] = Z[k - 1]!; V[k] = V[k - 1]!; } X[k] = sx; Z[k] = sz; V[k] = v; // gleich Gute bleiben in der Reihenfolge, in der sie kamen
  }
  /**
   * Nächster Wegpunkt Richtung Ziel; `null` = nicht erreichbar, `undefined` = noch nicht berechnet. Kürzt den Weg ab, solange die Gerade frei ist.
   * Gewählt wird der erreichbare Standpunkt mit der kleinsten Summe aus Restweg und halber Entfernung: Unterwegs dorthin kann kein anderer besser werden, der Akteur pendelt also nicht.
   * Halb, weil benachbarte Standpunkte bis zu 1,7 m auseinanderliegen, im Netz aber nur eine Zelle zählen; sonst bliebe er auf einem Standpunkt stehen.
   */
  waypoint(ax: number, az: number, bx: number, bz: number, radius: number, key = 0): { x: number; z: number } | null | undefined {
    if (this.walkable(ax, az, bx, bz, radius) && this.sweep(ax, az, bx, bz, radius)) return { x: bx, z: bz };
    const r = this.route(ax, az, bx, bz, radius, key, true); if (r === undefined) return r; if (r) return this.follow(r, ax, az, bx, bz, radius);
    const s = this.snug(r, ax, az, bx, bz, radius, key); return s && this.follow(s, ax, az, bx, bz, radius);
  }
  /** Wegpunkt auf einem gegebenen Feld */
  private follow(r: { f: Field; i: number }, ax: number, az: number, bx: number, bz: number, radius: number): { x: number; z: number } {
    const f = r.f, { w, h } = this, cost = f.cost; if (cost[r.i] === 0) return { x: bx, z: bz };
    this.near = 0; this.here = Infinity;
    // Der Weg selbst, so weit man sieht
    let i = r.i, has = false, fx = 0, fz = 0;
    for (let s = 0; s < 9 && cost[i]! > 0; s++) { const n = this.next(f, i); if (n < 0) break; i = n; this.weigh(f, i, ax, az); if (!has) { has = true; fx = this.sx; fz = this.sz; } }
    // Die Zellen ringsum für alle, die neben dem Netz stehen
    const cx = Math.floor(ax), cz = Math.floor(az); for (let z = Math.max(0, cz - 1); z <= Math.min(h - 1, cz + 1); z++) for (let x = Math.max(0, cx - 1); x <= Math.min(w - 1, cx + 1); x++) if (cost[z * w + x]! < INF) this.weigh(f, z * w + x, ax, az);
    const { nearX: X, nearZ: Z, nearV: V, near: n, here } = this;
    for (let k = 0; k < n; k++) { if (V[k]! > here) return has ? { x: fx, z: fz } : { x: X[0]!, z: Z[0]! }; /* schon am besten Platz: weiter, notfalls streifend, nie zurück */ if (this.sweep(ax, az, X[k]!, Z[k]!, radius, f.cls < TIGHT ? GRAZE : 0)) return { x: X[k]!, z: Z[k]! }; }
    if (cost[cz * w + cx] === INF) { const out = this.escape(f, ax, az, radius); if (out) return out; }
    for (let k = 0; k < n; k++) if (this.sweep(ax, az, X[k]!, Z[k]!, radius)) return { x: X[k]!, z: Z[k]! };
    return has ? { x: fx, z: fz } : { x: bx, z: bz };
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
        const q = this.stand(cx, cz, f.cls); if (hypot(q.x - p.x, q.z - p.z) < step && this.sweep(p.x, p.z, q.x, q.z, radius, GRAZE)) { let n = k; while (from[n] !== n) { const m = at(n); if (this.sweep(ax, az, m.x, m.z, radius, GRAZE)) return m; n = from[n]!; } return q; }
      }
      const gx = k % S, gz = (k / S) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = gx + DX[d]!, nz = gz + DZ[d]!, j = nz * S + nx; if (nx < 0 || nz < 0 || nx >= S || nz >= S || from[j] !== -1) continue;
        const m = at(j), c = resolveAt(this.map, this.gates, m.x, m.z, radius); if (hypot(c.x - m.x, c.z - m.z) > GRAZE) continue; from[j] = k; todo.push(j);
      }
    }
    return null;
  }
  /**
   * Umweg, wo das Zellnetz etwas verspricht, das für diesen Körper nicht geht: sucht im 20-cm-Raster mit dem echten Halbmesser die Stelle, die dem Ziel
   * wirklich näher ist, und liefert die Ecken des Weges dorthin. Kostet einige Millisekunden, deshalb nur nach langem Stillstand und höchstens zehnmal je Sekunde.
   */
  detour(ax: number, az: number, bx: number, bz: number, radius: number, key = 0): number[] | null {
    if (this.tick - this.searched < 6) return null; const r = this.route(ax, az, bx, bz, radius, key, true); if (r === undefined) return null; this.searched = this.tick; const s = this.snug(r, ax, az, bx, bz, radius, key);
    return (r && this.probe(r, ax, az, bx, bz, radius)) ?? (s && (this.probe(s, ax, az, bx, bz, radius, 60) /* gleich ganz hinaus, sonst zöge ihn das eigene Netz zurück */ ?? this.probe(s, ax, az, bx, bz, radius, 30) ?? this.probe(s, ax, az, bx, bz, radius)));
  }
  /** `gain`: um so viel (in Zehntelmetern) muss der Restweg am Ende des Umwegs kürzer sein */
  private probe(r: { f: Field; i: number }, ax: number, az: number, bx: number, bz: number, radius: number, gain = 15): number[] | null {
    const step = 0.2, N = 34, S = N * 2 + 1, cost = r.f.cost, close = cost[r.i]! <= 10, goal = Math.max(10, cost[r.i]! - gain), from = new Int16Array(S * S).fill(-1), walk = new Uint16Array(S * S), todo = [N * S + N], at = (k: number) => ({ x: ax + ((k % S) - N) * step, z: az + (((k / S) | 0) - N) * step });
    from[todo[0]!] = todo[0]!; let best = -1, bv = Infinity;
    for (const k of todo) {
      const w = walk[k]!; if (w * 2 >= bv) break; const p = at(k), cx = Math.floor(p.x), cz = Math.floor(p.z), e = hypot(p.x - bx, p.z - bz);
      // Trennt ihn nur noch eine Requisite vom Ziel, zählt der Abstand selbst
      const c = close ? (e < 1 ? e * 10 : INF) : cx < 0 || cz < 0 || cx >= this.w || cz >= this.h ? INF : cost[cz * this.w + cx]!; if (c <= goal && w * 2 + c < bv) { bv = w * 2 + c; best = k; }
      const gx = k % S, gz = (k / S) | 0;
      for (let d = 0; d < 4; d++) {
        const nx = gx + DX[d]!, nz = gz + DZ[d]!, j = nz * S + nx; if (nx < 0 || nz < 0 || nx >= S || nz >= S || from[j] !== -1) continue;
        // Gleich am Anfang darf er etwas tiefer stecken: Vielleicht klemmt er gerade
        const m = at(j), q = resolveAt(this.map, this.gates, m.x, m.z, radius); if (hypot(q.x - m.x, q.z - m.z) > (w < 4 ? 0.15 : GRAZE)) continue; from[j] = k; walk[j] = w + 1; todo.push(j);
      }
    }
    if (best < 0) return null; const line = [best]; while (from[line[0]!] !== line[0]) line.unshift(from[line[0]!]!);
    const out: number[] = []; let x = ax, z = az;
    for (let i = 1; i < line.length; i++) { const n = line[i + 1]; if (n !== undefined) { const q = at(n); if (this.sweep(x, z, q.x, q.z, radius, GRAZE, 0.12)) continue; } const p = at(line[i]!); out.push(p.x, p.z); x = p.x; z = p.z; }
    return out;
  }
  /** Nachbarzelle mit dem kürzesten Restweg, -1 = keine */
  private next(f: Field, i: number): number {
    const { w, h } = this, cost = f.cost, jam = this.jamFor(f.cls), x = i % w, z = (i / w) | 0; let bi = -1, bc = cost[i]!;
    // Erst die freien Schritte, ein verstellter am Ziel nur, wenn sonst nichts näher heranführt
    for (let turn = 0, turns = jam && f.cls === 1 ? 2 : 1; turn < turns && bi < 0; turn++) for (let d = 0; d < 8; d++) {
      const nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (cost[j]! >= bc) continue;
      if (d > 3 && (cost[z * w + nx] === INF || cost[nz * w + x] === INF)) continue; if (jam && jam[i]! & (1 << d) && !(turn && this.atGoal(f, i, j))) continue; bc = cost[j]!; bi = j;
    }
    return bi;
  }
  /** Genaue Prüfung der Geraden mit dem Körperkreis; leichtes Streifen ist erlaubt, am Ziel auch Anstehen. Mit `graze` gilt genau diese Eindringtiefe, auch am Ziel. */
  private sweep(ax: number, az: number, bx: number, bz: number, radius: number, graze = 0, step = 0.3, /** `base` gilt hier ohne Einschränkung */ sure = false): boolean {
    const d = hypot(bx - ax, bz - az), n = Math.min(24, Math.ceil(d / step)), dx = (bx - ax) / (d || 1), dz = (bz - az) / (d || 1);
    for (let i = 1; i <= n; i++) {
      const t = Math.min(d, i * step), x = ax + dx * t, z = az + dz * t; if (sure) { const cx = Math.floor(x), cz = Math.floor(z), mx = x - cx - 0.5, mz = z - cz - 0.5, room = this.base[cz * this.w + cx]! - radius - 1e-4; /* Dreiecksungleichung: Was der Zellmitte fern genug ist, berührt auch hier nicht */ if (room > 0 && mx * mx + mz * mz < room * room) continue; }
      const p = resolveAt(this.map, this.gates, x, z, radius);
      // Zwischen zwei Körpern heben sich die Schübe auf, deshalb zählt auch der Abstand zu jedem einzelnen
      if (p.hit && (hypot(p.x - x, p.z - z) > (graze || 0.07) || pressed(bodiesNear(this.map, x, z), x, z, radius - (graze || 0.07)))) return !graze && t > d - radius - 0.4;
    }
    return true;
  }
}

/** Reicht einer der Körper näher als `gap` heran? */
function pressed(l: Body[], x: number, z: number, gap: number): boolean { for (let i = 0; i < l.length; i++) if (bodyDist(l[i]!, x, z) < gap) return true; return false; }
const navs = new WeakMap<World, Nav>();
/** Vergisst alles über den Freiraum einer Karte, deren Körper sich geändert haben (colliders.ts, `reshape`); das Netz entsteht beim nächsten Schritt neu. */
export function renewNav(map: LevelMap, w?: World | null) { prepared.delete(map); if (w) navs.delete(w); }
/** Die Welt hat eine geänderte Karte bekommen (Inhaltspaket): Wege beim nächsten Fragen neu rechnen */
export const dropNav = (w: World) => { navs.delete(w); };
export function navOf(w: World): Nav { let n = navs.get(w); if (!n) navs.set(w, (n = new Nav(w.map))); n.sync(w); return n; }

/** Stößt sein Körper auf dem nächsten halben Schritt zu diesem Punkt an etwas Festes? */
function butts(w: World, a: Actor, p: { x: number; z: number }): boolean { const d = hypot(p.x - a.x, p.z - a.z) || 1; return resolveAt(w.map, w.state.gates, a.x + ((p.x - a.x) / d) * 0.25, a.z + ((p.z - a.z) / d) * 0.25, a.radius).hit; }

/**
 * Bewegungsrichtung zu einem Punkt (Radiant), null = unerreichbar, undefined = Weg wird noch berechnet. Wegpunkte gelten einige Ticks;
 * kommt der Akteur nicht vom Fleck, weicht er kurz seitlich aus.
 */
export function heading(w: World, a: Actor, tx: number, tz: number, key = 0): number | null | undefined {
  const m = a.mem, now = w.state.tick, n = navOf(w);
  if (m.way && (now > m.wayUntil || hypot(tx - m.restX, tz - m.restZ) > Math.max(3, hypot(tx - a.x, tz - a.z) * 0.6))) m.way = null; // je weiter weg das Ziel, desto weiter darf es laufen, ohne dass der Umweg hier verfällt
  if (m.way) { while (m.way.length && hypot(m.way[0] - a.x, m.way[1] - a.z) < 0.2) m.way.splice(0, 2); if (!m.way.length) { m.way = null; m.navUntil = m.restAt = now; m.rest = Infinity; } else { m.navX = m.way[0]; m.navZ = m.way[1]; m.navOk = true; } }
  if (m.way) { /* der Umweg gilt, bis er abgelaufen ist */ }
  else if (m.navUntil === undefined || now >= m.navUntil || hypot(tx - m.navTx, tz - m.navTz) > 1.2 || hypot(m.navX - a.x, m.navZ - a.z) < 0.35) {
    const p = n.waypoint(a.x, a.z, tx, tz, a.radius, key);
    if (p === undefined) { m.navUntil = now + 1; if (m.navOk !== true || hypot(m.navX - a.x, m.navZ - a.z) < 0.35) return undefined; }
    else {
      m.navOk = !!p; if (p) { m.navX = p.x; m.navZ = p.z; } m.navTx = tx; m.navTz = tz; m.navUntil = now + 7 + (a.id % 4);
      // Wer pendelt, bewegt sich: Es zählt, ob der Restweg sinkt. Bleibt er zwei Sekunden gleich, hilft nur ein genau geprüfter Umweg.
      const rest = !p ? 0 : p.x === tx && p.z === tz ? hypot(tx - a.x, tz - a.z) - 1 : n.pathLength(a.x, a.z, tx, tz, a.radius, key, true);
      if (rest < 0.5 || m.restX === undefined || hypot(tx - m.restX, tz - m.restZ) > 1.2 || now - m.restSeen > 45 || rest < m.rest - 0.4) { m.rest = rest; m.restAt = now; m.restX = tx; m.restZ = tz; }
      else if (now - m.restAt >= STALL && rest < Infinity) { m.restAt = now; const way = n.detour(a.x, a.z, tx, tz, a.radius, key); if (way) { m.way = way; m.wayUntil = now + 360; } }
      // Läuft das Ziel umher, beginnt die Zählung oben immer von vorn. Darum zählt auch der eigene Platz: Wer so lange nicht fortkommt und dabei gegen etwas Festes drückt, klemmt an einer Ecke. Wer nur hinter anderen ansteht, wartet weiter.
      if (rest < 0.5 || m.holdX === undefined || hypot(a.x - m.holdX, a.z - m.holdZ) > 0.6 || now - m.restSeen > 45 || a.action || m.way) { m.holdX = a.x; m.holdZ = a.z; m.holdAt = now; }
      else if (now - m.holdAt >= STALL && rest < Infinity && p && butts(w, a, p)) { m.holdAt = now; const way = n.detour(a.x, a.z, tx, tz, a.radius, key); if (way) { m.way = way; m.wayUntil = now + 360; m.restX = tx; m.restZ = tz; } }
      m.restSeen = now;
    }
  } else if (m.navOk && m.navX === m.navTx && m.navZ === m.navTz) { m.navX = m.navTx = tx; m.navZ = m.navTz = tz; }
  // Festhängen erkennen: alle halbe Sekunde Fortschritt messen
  if (m.stuckAt === undefined || now - m.stuckAt > 45) { m.stuckAt = now; m.stuckX = a.x; m.stuckZ = a.z; }
  else if (now - m.stuckAt >= 30) {
    const moved = hypot(a.x - m.stuckX, a.z - m.stuckZ); if (moved < 0.25 && hypot(tx - a.x, tz - a.z) > a.radius + 0.8 && !a.action) { m.freeUntil = now + 24; m.freeSide = w.rng.chance(0.5) ? 1.4 : -1.4; }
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
