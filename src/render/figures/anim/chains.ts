/**
 * Umhänge, Röcke, Haare und Ranken als Punktketten.
 * Gerechnet wird im Raum des Elternknochens, damit die Körpergrenze immer genau stimmt. Der Stoff macht dessen Bewegung aber nicht von selbst mit: Er spürt Fahrtwind und seine volle Trägheit,
 * bleibt beim Anlaufen zurück, schwingt nach Halt und Drehung weiter und läuft aus. Durch den Körper kommt er dabei nie, die Grenze in `hold` geht vor.
 * Die Gliedlängen gelten immer genau (kein Gummi), und kein Zusammenstoß gibt dem Stoff Schwung.
 * Gerechnet wird in festen Schritten von 1/60 s, jeder mit der Körperlage zu seinem Zeitpunkt; gezeigt wird überblendet: gleiche Bewegung bei jeder Bildrate.
 * Der teuerste Teil jeder Figur: Alle Punkte liegen darum in flachen Feldern, gerechnet wird mit Zahlen statt mit Vektorobjekten.
 */
import * as THREE from 'three';
import type { BoneState } from './biped';
import type { ChainDef } from '../core/rig';

interface Sim {
  def: ChainDef; n: number; len: Float64Array;
  /** Ruhelage relativ zum Elternknochen */ rest: Float64Array; /** Ruherichtung je Glied (Länge 1) */ dir: Float64Array;
  /** Punkte im Raum des Elternknochens nach dem vorletzten und dem letzten Schritt, dazu ihr Tempo in Metern je Schritt */ l0: Float64Array; l1: Float64Array; v: Float64Array;
  /** Elternknochen → Welt: drei Achsen und Ursprung, dahinter seine Außenrichtung im Weltraum. Jetzt, in diesem und im vorigen Bild, im vorigen Schritt */ m: Float64Array; is: Float64Array; was: Float64Array; at: Float64Array; /** Außenrichtung, dieselben Zahlen wie in m */ d: Float64Array;
  /** Weltpunkte: im laufenden Schritt und zum Zeigen */ x: Float64Array; r: Float64Array; /** Nachgiebigkeit je Punkt: sinkt, solange Körper und Längen gegeneinander ziehen, und erholt sich danach */ soft: Float64Array; /** zuletzt gezeigte Punkte im Raum des Elternknochens */ seen: Float64Array; /** Tempo der Ruhepunkte in der Welt: gemessen und geglättet (m/s) */ go: Float64Array; air: Float64Array; /** dasselbe im vorigen Schritt */ late: Float64Array; /** Weg des Punkts im laufenden Schritt, bevor Stöße und Längen ihn ändern (m) */ pace: Float64Array;
  /** Rückstellung und Dämpfung je Schritt, Anteil von Trägheit und Fahrtwind */ pull: number; /** zusätzliche Dämpfung im Liegen: Dort trägt der Boden den Stoff, er schwingt nicht */ damp: number; /** Anteil der Nachgiebigkeit nach einer Umkehr */ back: number; calm: number; drift: number; /** so weit darf jeder Punkt gegenüber der Ruhelage zum Körper hin (negativ, m): ein kleiner Winkel, aber nie über die Mitte des Elternknochens hinaus */ low: Float64Array;
  /** liegt auf den Bahnen der Robe */ top: boolean;
  /** Ruheabstand zum seitlichen Nachbarn bei gleichem Elternknochen */ gap: Float64Array | null;
}
/** Kollisionskörper: Kapsel zwischen zwei Knochen */
export interface Capsule { a: number; b: number; r: number }

const inv = new THREE.Matrix4();
/** Rechenschritt in Sekunden; so viele holt ein Bild höchstens nach, danach geht der Stoff kurz langsamer */
const H = 1 / 60, MOST = 8;
/** Fahrtwind: höchste Beschleunigung (m/s²) und Glättung je Schritt */ const GUST = 50, SOFT = 1 - Math.exp(-H * 40);
/** So viel breiter als hoch wölbt sich ein Bein oder Rumpf unter dem Stoff: Auch die Bahnen daneben weichen aus */ const WIDE = 2.3;
/** So schnell darf ein Punkt am Körper höchstens wandern (m/s, Modellmaß). Beine sind langsamer; schneller ist nur Stoff, der von einem Bein abrutscht – das soll er sichtbar tun, nicht springen */ const SLIP = 6.5;
/** Wehen: Im Fahrtwind läuft eine Welle den Stoff hinab und hebt ihn nach außen (Beschleunigung je m/s, bis zu diesem Tempo); an Roben, die schon die Beine bewegen, schwächer */ const WAVE = 3.4, WAVE_ROBE = 1.2, WAVE_TOP = 7;
/** Umhang und Haar schleppen in der Drehung nach: Zuschlag auf den seitlichen Fahrtwind */ const TRAIL = 2;
/** Abstand einer Stofflage zur darunter (m) */ const LAYER = 0.06;
/** Dämpfungsmaß der Rückstellung: Tuch schwingt fast ungebremst aus, den Rest nimmt ihm die Luft */ const LIMP = 0.15, SWING = 0.3;
/** Von der Formkraft des Schnitts bleibt so viel: Tuch hängt an seinem Gewicht, nicht an einer Feder. Roben halten ihre Glocke etwas fester */ const LOOSE = 0.6, LOOSE_ROBE = 0.7, /** … aber nie weniger als das: Noch lockerer Stoff knüllt sich */ SLACK = 0.011;
/** Trägheit: Der Stoff macht keine Tempoänderung des Körpers von selbst mit, die Aufhängung muss ihn ziehen. Höchste Beschleunigung daraus (m/s²) */ const JOLT = 400;
/** Kehrt ein Punkt um, behält er diesen Anteil seiner Nachgiebigkeit: Ein Schwung verliert dabei kaum etwas, ein Zittern stirbt nach wenigen Schritten. Roben klemmen beim Knien zwischen Bein und Boden und beruhigen sich darum schneller */ const BACK = 0.85, BACK_ROBE = 0.5;
/** Punkt p (Versatz i) mit den Matrixelementen e nach out (Versatz k) */
function put(e: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array, k: number) { out[k] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!; out[k + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!; out[k + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!; }

/** Zwischen zwei Lagen: Anteil f von b */
function between(a: Float64Array, b: Float64Array, f: number, out: Float64Array) { if (f > 0.9999) out.set(b); else for (let i = 0; i < b.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * f; }
/** Achse k im Bogen statt auf der Sehne drehen: Sonst wäre jede Drehung zwischen zwei Bildern ein Vieleck, das am Stoff ruckt */
function arc(a: Float64Array, b: Float64Array, f: number, out: Float64Array, k: number) {
  const ax = a[k]!, ay = a[k + 1]!, az = a[k + 2]!, bx = b[k]!, by = b[k + 1]!, bz = b[k + 2]!, A = Math.sqrt(ax * ax + ay * ay + az * az), B = Math.sqrt(bx * bx + by * by + bz * bz), w = Math.acos(Math.min(1, Math.max(-1, (ax * bx + ay * by + az * bz) / (A * B || 1)))); if (w < 1e-3 || w > 3) return;
  const L = (A + (B - A) * f) / Math.sin(w), p = (L * Math.sin(w * (1 - f))) / A, q = (L * Math.sin(w * f)) / B; out[k] = ax * p + bx * q; out[k + 1] = ay * p + by * q; out[k + 2] = az * p + bz * q;
}

export class ChainSim {
  private sims: Sim[]; private fresh = true; private lx = 0; private ly = 0; private lz = 0; wind = 0; private t = Math.random() * 20; private solid: boolean; /** Robenbahnen am Rücken, auf denen andere Bahnen aufliegen */ private under: Sim[] = []; /** seit dem letzten Schritt vergangen */ private acc = 0;
  /** Anfang und Achse aller Kapseln im Weltraum: jetzt, in diesem und im vorigen Bild */ private capsAt: Float64Array; private capsIs: Float64Array; private capsWas: Float64Array;
  constructor(private S: BoneState, defs: ChainDef[], private caps: Capsule[]) {
    this.sims = defs.map((def) => {
      const n = def.count, p = S.rest[def.parent]!, pt = Array.from({ length: n + 1 }, (_, i) => (i < n ? S.rest[def.first + i]! : new THREE.Vector3(...def.tip))), k = n * 3 + 3, F = () => new Float64Array(k), rest = F(), dir = new Float64Array(n * 3), len = new Float64Array(n), low = new Float64Array(n + 1), v = new THREE.Vector3();
      pt.forEach((q, i) => { v.copy(q).sub(p).toArray(rest, i * 3); if (i < n) { v.copy(pt[i + 1]!).sub(q).normalize().toArray(dir, i * 3); len[i] = q.distanceTo(pt[i + 1]!); } });
      if (def.radial) { const [a, b, c] = def.radial, l = Math.hypot(a, b, c) || 1; for (let i = 1, way = 0; i <= n; i++) { way += len[i - 1]!; low[i] = Math.min(0, Math.max(-(def.parent === 0 ? 0.2 : 0.3) * way, 0.03 - (rest[i * 3]! * a + rest[i * 3 + 1]! * b + rest[i * 3 + 2]! * c) / l)); } }
      const free = def.stiff < 0.01, robe = def.parent === 0, pull = def.stiff * (free ? 1 : robe ? LOOSE_ROBE : Math.min(1, Math.max(LOOSE, SLACK / def.stiff))), calm = Math.exp(-(free ? Math.max(def.drag * H, 2 * SWING * Math.sqrt(pull)) : 2 * LIMP * Math.sqrt(pull)));
      const m = new Float64Array(15); return { def, n, len, low, rest, dir, l0: F(), l1: F(), v: F(), m, d: m.subarray(12), is: new Float64Array(15), was: new Float64Array(15), at: new Float64Array(15), x: F(), r: F(), seen: F(), go: F(), air: F(), late: F(), damp: 1, back: robe ? BACK_ROBE : BACK, pace: new Float64Array(n + 1), soft: new Float64Array(n + 1).fill(1), pull, calm, drift: def.drag * H * H, gap: null, top: false };
    });
    for (const s of this.sims) { const o = this.sims[s.def.side]; if (o && o.def.parent === s.def.parent) s.gap = Float64Array.from({ length: Math.min(s.n, o.n) + 1 }, (_, i) => Math.hypot(s.rest[i * 3]! - o.rest[i * 3]!, s.rest[i * 3 + 1]! - o.rest[i * 3 + 1]!, s.rest[i * 3 + 2]! - o.rest[i * 3 + 2]!)); }
    const low = Math.max(-9, ...this.sims.filter((s) => s.def.parent === 0 && s.def.collide && (s.def.radial?.[2] ?? 0) < -0.2).map((s) => { this.under.push(s); return S.rest[s.def.first]!.y; }));
    if (this.under.length) for (const s of this.sims) s.top = s.def.parent !== 0 && !!s.def.collide && (s.def.radial?.[2] ?? 0) < -0.5 && s.def.tip[1] < low - 0.1;
    this.solid = defs.some((d) => d.collide); this.capsAt = new Float64Array(caps.length * 6); this.capsIs = this.capsAt.slice(); this.capsWas = this.capsAt.slice();
  }
  reset() { this.fresh = true; }
  /** Lage des Elternknochens einer Kette und ihre Außenrichtung im Weltraum */
  private place(s: Sim, e: ArrayLike<number>) {
    const S = this.S, k = s.def.parent, q = S.q[k]!, p = S.p[k]!, sc = S.s[k]!, m = s.m, x = q.x, y = q.y, z = q.z, w = q.w;
    const a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z + x * w), h = 2 * (x * z + y * w), i = 2 * (y * z - x * w), l = 1 - 2 * (x * x + y * y);
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, r = s.def.radial;
    m[0] = e0 * a + e4 * b + e8 * c; m[1] = e1 * a + e5 * b + e9 * c; m[2] = e2 * a + e6 * b + e10 * c; m[3] = e0 * d + e4 * f + e8 * g; m[4] = e1 * d + e5 * f + e9 * g; m[5] = e2 * d + e6 * f + e10 * g; m[6] = e0 * h + e4 * i + e8 * l; m[7] = e1 * h + e5 * i + e9 * l; m[8] = e2 * h + e6 * i + e10 * l; put(e, p.x, p.y, p.z, m, 9);
    if (r) { const rx = r[0], ry = r[1], rz = r[2], u = m[0]! * rx + m[3]! * ry + m[6]! * rz, v = m[1]! * rx + m[4]! * ry + m[7]! * rz, t = m[2]! * rx + m[5]! * ry + m[8]! * rz, n = Math.sqrt(u * u + v * v + t * t) || 1; m[12] = u / n; m[13] = v / n; m[14] = t / n; }
    if (sc !== 1) for (let j = 0; j < 9; j++) m[j]! *= sc;
  }
  /** Punkt j (Dreierversatz) aus dem Raum des Elternknochens in die Welt */
  private lead(s: Sim, r: Float64Array, j: number, out: Float64Array) { const m = s.m, x = r[j]!, y = r[j + 1]!, z = r[j + 2]!; out[j] = m[0]! * x + m[3]! * y + m[6]! * z + m[9]!; out[j + 1] = m[1]! * x + m[4]! * y + m[7]! * z + m[10]!; out[j + 2] = m[2]! * x + m[5]! * y + m[8]! * z + m[11]!; }
  /** Ruheabstand zweier Ketten an verschiedenen Knochen (Modellmaß) */
  private apart(s: Sim, o: Sim, j: number, scale: number): number { const a = s.m, b = o.m, r = s.rest, q = o.rest; let l = 0; for (let k = 0; k < 3; k++) { const d = a[k]! * r[j]! + a[k + 3]! * r[j + 1]! + a[k + 6]! * r[j + 2]! + a[k + 9]! - (b[k]! * q[j]! + b[k + 3]! * q[j + 1]! + b[k + 6]! * q[j + 2]! + b[k + 9]!); l += d * d; } return Math.sqrt(l) / scale; }
  step(world: THREE.Matrix4, dt: number, scale: number) {
    const { sims } = this; if (!sims.length) return; const e = world.elements, wx = e[12]!, wy = e[13]!, wz = e[14]!, floor = wy + 0.02; if ((wx - this.lx) ** 2 + (wy - this.ly) ** 2 + (wz - this.lz) ** 2 > 9) this.fresh = true; this.lx = wx; this.ly = wy; this.lz = wz;
    for (const s of sims) this.place(s, e); if (this.solid) this.placeCaps(e);
    if (this.fresh) { this.fresh = false; this.acc = 0; for (const s of sims) { s.l0.set(s.rest); s.l1.set(s.rest); s.seen.set(s.rest); s.v.fill(0); s.soft.fill(1); s.go.fill(0); s.air.fill(0); s.late.fill(0); s.was.set(s.m); s.at.set(s.m); } this.capsWas.set(this.capsAt); }
    else {
      this.acc += dt; const due = Math.floor(this.acc / H + 1e-6); this.acc = Math.max(0, this.acc - due * H);
      if (due) { for (const s of sims) s.is.set(s.m); this.capsIs.set(this.capsAt); }
      // Jeder Schritt sieht den Körper dort, wo er zu dessen Zeitpunkt war: sonst träfe ein Tempowechsel bei wenigen Bildern auf einen Schlag
      for (let i = due - 1; i >= 0; i--) { const f = Math.min(1, Math.max(0, 1 - (this.acc + i * H) / dt)); for (const s of sims) { between(s.was, s.is, f, s.m); if (f < 0.9999) for (let k = 0; k < 9; k += 3) arc(s.was, s.is, f, s.m, k); this.blow(s); } if (i >= MOST) continue; if (this.solid) between(this.capsWas, this.capsIs, f, this.capsAt); this.advance(scale, floor); }
      if (due) { for (const s of sims) s.m.set(s.is); this.capsAt.set(this.capsIs); } for (const s of sims) s.was.set(s.m); this.capsWas.set(this.capsAt);
    }
    // Zeigen: zwischen den letzten beiden Schritten überblenden; die Beine bewegen sich auch dazwischen, darum zuletzt noch einmal nach außen schieben und die Längen halten
    const k = Math.min(1, this.acc / H); for (const s of sims) { const { r, l0, l1, n } = s; for (let j = 0; j < n * 3 + 3; j++) r[j] = l0[j]! + (l1[j]! - l0[j]!) * k; for (let j = 0; j <= n * 3; j += 3) this.lead(s, r, j, r); this.fit(s, r, scale, floor); if (!s.top) this.ease(s, r, dt, scale, floor); }
    if (this.under.length) for (const s of sims) if (s.top) { this.cover(s, scale); this.hold(s, s.r, scale * this.S.s[s.def.parent]!, floor); this.ease(s, s.r, dt, scale, floor); }
    this.write(world);
  }
  /** Gezeigte Punkte wandern am Körper höchstens mit SLIP */
  private ease(s: Sim, x: Float64Array, dt: number, scale: number, floor: number) {
    const { m, seen, n } = s, q = 1 / (m[0]! * m[0]! + m[1]! * m[1]! + m[2]! * m[2]! || 1), most = SLIP * Math.max(dt, 1 / 240), end = n * 3; let late = false;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 3; j <= end; j += 3) {
        const cx = x[j]! - m[9]!, cy = x[j + 1]! - m[10]!, cz = x[j + 2]! - m[11]!, lx = (m[0]! * cx + m[1]! * cy + m[2]! * cz) * q, ly = (m[3]! * cx + m[4]! * cy + m[5]! * cz) * q, lz = (m[6]! * cx + m[7]! * cy + m[8]! * cz) * q;
        if (pass) { seen[j] = lx; seen[j + 1] = ly; seen[j + 2] = lz; continue; }
        const ux = lx - seen[j]!, uy = ly - seen[j + 1]!, uz = lz - seen[j + 2]!, l = Math.sqrt(ux * ux + uy * uy + uz * uz); if (l <= most) continue;
        const k = most / l - 1; late = true; x[j]! += (m[0]! * ux + m[3]! * uy + m[6]! * uz) * k; x[j + 1]! += (m[1]! * ux + m[4]! * uy + m[7]! * uz) * k; x[j + 2]! += (m[2]! * ux + m[5]! * uy + m[8]! * uz) * k;
      }
      if (!pass && late) this.hold(s, x, scale * this.S.s[s.def.parent]!, floor);
    }
  }
  /** Wie schnell sich die Ruhepunkte seit dem vorigen Schritt durch die Welt bewegt haben: daraus wird der Fahrtwind */
  private blow(s: Sim) {
    const { m, at: was, rest, go, n } = s, k = 1 / H, a = (m[0]! - was[0]!) * k, b = (m[1]! - was[1]!) * k, c = (m[2]! - was[2]!) * k, d = (m[3]! - was[3]!) * k, e = (m[4]! - was[4]!) * k, f = (m[5]! - was[5]!) * k, g = (m[6]! - was[6]!) * k, h = (m[7]! - was[7]!) * k, i = (m[8]! - was[8]!) * k, u = (m[9]! - was[9]!) * k, v = (m[10]! - was[10]!) * k, w = (m[11]! - was[11]!) * k;
    for (let j = 3; j <= n * 3; j += 3) { const x = rest[j]!, y = rest[j + 1]!, z = rest[j + 2]!; go[j] = a * x + d * y + g * z + u; go[j + 1] = b * x + e * y + h * z + v; go[j + 2] = c * x + f * y + i * z + w; } was.set(m);
  }
  /** Hinaus aus dem Körper, dann Längen, Boden und Körpergrenze */
  private fit(s: Sim, x: Float64Array, scale: number, floor: number) { if (s.def.collide) this.collide(s, x, scale); this.hold(s, x, scale * this.S.s[s.def.parent]!, floor); }
  private advance(scale: number, floor: number) {
    const { sims } = this; this.t += H; for (const s of sims) this.swing(s, scale); for (const s of sims) this.tie(s, scale);
    for (const s of sims) { this.fit(s, s.x, scale, floor); this.settle(s); }
  }
  /** Schwere, Wind, Fahrtwind und Rückstellung */
  private swing(s: Sim, scale: number) {
    const { n, def, m, rest, l1, v, x, go, air, late, pull, drift, pace } = s, { t, wind } = this, dx = m[12]!, dy = m[13]!, dz = m[14]!, fall = def.gravity * H * H, most = GUST * H * H, tang = def.radial ? (def.radial[2] <= -1 ? 0.06 : 0.4) : 0; this.lead(s, rest, 0, x);
    // Aufrecht hält der Schnitt den Stoff in Form; liegt oder rollt die Figur, zählt fast nur noch die Schwere
    const up = Math.min(1, Math.max(0, m[4]! / (Math.sqrt(m[3]! * m[3]! + m[4]! * m[4]! + m[5]! * m[5]!) || 1) / 0.6)), form = pull * (0.12 + 0.88 * up * up * (3 - 2 * up)), wave = def.radial ? (def.parent === 0 ? WAVE_ROBE : WAVE) * H * H : 0, across = rest[0]! * 3.2 + def.first * 0.02, trail = def.radial && def.parent !== 0 ? TRAIL : 0;
    s.damp = 0.72 + 0.28 * up;
    for (let i = 1, j = 3; i <= n; i++, j += 3) {
      const rx = rest[j]!, ry = rest[j + 1]!, rz = rest[j + 2]!, ax = m[0]! * rx + m[3]! * ry + m[6]! * rz + m[9]!, ay = m[1]! * rx + m[4]! * ry + m[7]! * rz + m[10]!, az = m[2]! * rx + m[5]! * ry + m[8]! * rz + m[11]!; this.lead(s, l1, j, x); const ox = x[j]!, oy = x[j + 1]!, oz = x[j + 2]!;
      air[j]! += (go[j]! - air[j]!) * SOFT; air[j + 1]! += (go[j + 1]! - air[j + 1]!) * SOFT; air[j + 2]! += (go[j + 2]! - air[j + 2]!) * SOFT; let fx = -air[j]! * drift, fy = -air[j + 1]! * drift, fz = -air[j + 2]! * drift; if (trail) { const q = fx * dx + fz * dz; fx += (fx - dx * q) * trail; fz += (fz - dz * q) * trail; } const f = Math.sqrt(fx * fx + fy * fy + fz * fz); if (f > most) { const q = most / f; fx *= q; fy *= q; fz *= q; }
      { // Trägheit: gegen die Tempoänderung des Ruhepunkts; auf und ab halb so stark, sonst hüpft der Saum mit jedem Schritt
        const ix = go[j]! - late[j]!, iy = go[j + 1]! - late[j + 1]!, iz = go[j + 2]! - late[j + 2]!; late[j] = go[j]!; late[j + 1] = go[j + 1]!; late[j + 2] = go[j + 2]!;
        const l = Math.sqrt(ix * ix + iy * iy + iz * iz), q = -H * Math.min(1, (JOLT * H) / (l || 1)); fx += ix * q; fy += iy * q * 0.5; fz += iz * q;
      }
      if (wave) { const pass = Math.min(WAVE_TOP, Math.sqrt(air[j]! * air[j]! + air[j + 2]! * air[j + 2]!)), q = pass * wave * (0.5 + 0.8 * Math.sin(t * 8.3 - i * 1.1 + across) + 0.45 * Math.sin(t * 12.7 - i * 1.7 - across * 1.6)) * (i / n); fx += dx * q; fy += dy * q; fz += dz * q; }
      const vx = v[j]!, vy = v[j + 1]!, vz = v[j + 2]!, g = (Math.sin(t * 1.7 + def.first * 0.7 + i * 0.8) * 0.6 + Math.sin(t * 3.1 + i) * 0.3) * wind * H * H, k = form * (1 - (0.35 * (i - 1)) / n);
      let px = x[j]! + m[0]! * vx + m[3]! * vy + m[6]! * vz + fx + g, py = x[j + 1]! + m[1]! * vx + m[4]! * vy + m[7]! * vz + fy - fall, pz = x[j + 2]! + m[2]! * vx + m[5]! * vy + m[8]! * vz + fz + g * 0.6; px += (ax - px) * k; py += (ay - py) * k; pz += (az - pz) * k;
      if (tang) { const q = (px - ax) * dx + (py - ay) * dy + (pz - az) * dz; px -= (px - ax - dx * q) * tang; pz -= (pz - az - dz * q) * tang; } // Bahnen wandern nicht seitlich aus
      x[j] = px; x[j + 1] = py; x[j + 2] = pz; pace[i] = Math.sqrt((px - ox) ** 2 + (py - oy) ** 2 + (pz - oz) ** 2);
    }
  }
  /**
   * Gliedlängen genau halten, von der Aufhängung zur Spitze; dabei hängt kein Punkt weiter zum Körper hin als erlaubt: Fehlt es nach außen, wird das Glied bei gleicher Länge nach außen gedreht.
   * Ebenso legt sich ein Glied, das in den Boden ragte, flach auf ihn. Die Körpergrenze geht vor: In der Rolle taucht der Umhang lieber kurz unter den Boden, als durch den Leib gedrückt zu werden.
   */
  private hold(s: Sim, x: Float64Array, scale: number, floor: number) {
    const { n, len, m, rest, low } = s, near = !!s.def.radial, tame = s.def.lift ? Math.cos(s.def.lift) : 0, dx = m[12]!, dy = m[13]!, dz = m[14]!, ground = Math.min(floor, x[1]!); // taucht beim Abrollen schon die Aufhängung unter, gilt ihre Höhe: sonst klappte der Stoff mit einem Schlag um
    for (let i = 0, j = 3; i < n; i++, j += 3) {
      const px = x[j - 3]!, py = x[j - 2]!, pz = x[j - 1]!, L = len[i]! * scale; let cx = x[j]! - px, cy = x[j + 1]! - py, cz = x[j + 2]! - pz; const k = L / (Math.sqrt(cx * cx + cy * cy + cz * cz) || 1); cx *= k; cy *= k; cz *= k;
      if (tame && cy > -tame * L) { const w = Math.sqrt((L * L * (1 - tame * tame)) / (cx * cx + cz * cz || 1)); cx *= w; cy = -tame * L; cz *= w; }
      if (py + cy < ground) { cy = Math.min(L, ground - py); const h = Math.sqrt(cx * cx + cz * cz), q = Math.sqrt(Math.max(0, L * L - cy * cy)); if (h > 1e-6) { cx *= q / h; cz *= q / h; } else { cx = q; cz = 0; } }
      if (near) {
        const rx = rest[j]!, ry = rest[j + 1]!, rz = rest[j + 2]!, out = cx * dx + cy * dy + cz * dz, least = low[i + 1]! * scale + (m[0]! * rx + m[3]! * ry + m[6]! * rz + m[9]! - px) * dx + (m[1]! * rx + m[4]! * ry + m[7]! * rz + m[10]! - py) * dy + (m[2]! * rx + m[5]! * ry + m[8]! * rz + m[11]! - pz) * dz;
        if (out < least) { const to = Math.min(L, least); let ux = cx - dx * out, uy = cy - dy * out, uz = cz - dz * out; const q = Math.sqrt(Math.max(0, L * L - to * to)) / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= q; uy *= q; uz *= q; cx = ux + dx * to; cy = uy + dy * to; cz = uz + dz * to; }
      }
      x[j] = px + cx; x[j + 1] = py + cy; x[j + 2] = pz + cz;
    }
  }
  /** Seitliche Nachbarn weder auseinanderreißen noch zusammenfallen lassen */
  private tie(s: Sim, scale: number) {
    const { x, n } = s, q = s.def.side < 0 ? undefined : this.sims[s.def.side]; if (!q) return; const y = q.x, near = this.S.s[s.def.parent]!;
    for (let i = 1, j = 3, m = Math.min(n, q.n); i <= m; i++, j += 3) {
      const want = (s.gap ? s.gap[i]! * near : this.apart(s, q, j, scale)) * scale, cx = x[j]! - y[j]!, cy = x[j + 1]! - y[j + 1]!, cz = x[j + 2]! - y[j + 2]!, l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1, k = l > want * 1.12 ? want * 1.12 : l < want * 0.7 ? want * 0.7 : 0; if (!k) continue;
      const f = ((l - k) / l) * 0.5; x[j]! -= cx * f; x[j + 1]! -= cy * f; x[j + 2]! -= cz * f; y[j]! += cx * f; y[j + 1]! += cy * f; y[j + 2]! += cz * f;
    }
  }
  /** Weltpunkte zurück in den Raum des Elternknochens. Das neue Tempo folgt dem wirklich zurückgelegten Weg, wird durch Stöße und Längenhalt aber nie größer als davor */
  private settle(s: Sim) {
    const { m, x, v, n, pace, soft } = s, calm = s.calm * s.damp, l = s.l0, o = s.l1, q = 1 / (m[0]! * m[0]! + m[1]! * m[1]! + m[2]! * m[2]! || 1), unit = Math.sqrt(q); s.l0 = o; s.l1 = l; l[0] = s.rest[0]!; l[1] = s.rest[1]!; l[2] = s.rest[2]!;
    for (let i = 1, j = 3; i <= n; i++, j += 3) {
      const cx = x[j]! - m[9]!, cy = x[j + 1]! - m[10]!, cz = x[j + 2]! - m[11]!, ox = o[j]!, oy = o[j + 1]!, oz = o[j + 2]!; let vx = (m[0]! * cx + m[1]! * cy + m[2]! * cz) * q - ox, vy = (m[3]! * cx + m[4]! * cy + m[5]! * cz) * q - oy, vz = (m[6]! * cx + m[7]! * cy + m[8]! * cz) * q - oz;
      if (vx * (ox - l[j]!) + vy * (oy - l[j + 1]!) + vz * (oz - l[j + 2]!) < 0) soft[i]! *= s.back; else soft[i] = Math.min(1, soft[i]! * 1.2 + 0.004); const y = soft[i]!; vx *= y; vy *= y; vz *= y; // Kehrt der Weg ständig um, wird er immer kürzer: sonst zittert der Stoff an der Auflage
      l[j] = ox + vx; l[j + 1] = oy + vy; l[j + 2] = oz + vz; const now = Math.sqrt(vx * vx + vy * vy + vz * vz), top = pace[i]! * unit, k = now > top ? (calm * top) / now : calm; v[j] = vx * k; v[j + 1] = vy * k; v[j + 2] = vz * k;
    }
  }
  /** Kapseln einmal je Figur in den Weltraum legen: Anfang und Achse */
  private placeCaps(e: ArrayLike<number>) { const { caps, S, capsAt: c } = this; for (let i = 0, j = 0; i < caps.length; i++, j += 6) { const k = caps[i]!, a = S.p[k.a]!, b = S.p[k.b]!; put(e, a.x, a.y, a.z, c, j); put(e, b.x, b.y, b.z, c, j + 3); c[j + 3]! -= c[j]!; c[j + 4]! -= c[j + 1]!; c[j + 5]! -= c[j + 2]!; } }
  /** Aus den Kapseln hinausschieben: mit Außenrichtung immer nach außen, sonst auf kürzestem Weg */
  private collide(s: Sim, x: Float64Array, scale: number) {
    const { n, d, def } = s, { caps, capsAt } = this, out_ = !!def.radial, end = n * 3;
    for (let q = 0, c = 0; q < caps.length; q++, c += 6) {
      const ax = capsAt[c]!, ay = capsAt[c + 1]!, az = capsAt[c + 2]!, bx = capsAt[c + 3]!, by = capsAt[c + 4]!, bz = capsAt[c + 5]!, r = (caps[q]!.r + def.pad) * scale;
      if (out_) { this.bump(x, end, d, ax, ay, az, bx, by, bz, r, WIDE); continue; }
      const l2 = bx * bx + by * by + bz * bz || 1;
      for (let j = 3; j <= end; j += 3) { let cx = x[j]! - ax, cy = x[j + 1]! - ay, cz = x[j + 2]! - az; const t = Math.min(1, Math.max(0, (cx * bx + cy * by + cz * bz) / l2)); cx -= bx * t; cy -= by * t; cz -= bz * t; const l = Math.sqrt(cx * cx + cy * cy + cz * cz); if (l < r && l > 1e-4) { const k = (r - l) / l; x[j]! += cx * k; x[j + 1]! += cy * k; x[j + 2]! += cz * k; } }
    }
  }
  /** Umhang und langes Haar liegen auf der Robe: Jedes Glied der Bahnen darunter ist ein flacher Wulst */
  private cover(s: Sim, scale: number) { for (const o of this.under) { const { r: y, n } = o, d = s.d, q = o.d; if (d[0]! * q[0]! + d[1]! * q[1]! + d[2]! * q[2]! < 0.2) continue; for (let j = 0; j < n * 3; j += 3) this.bump(s.r, s.n * 3, d, y[j]!, y[j + 1]!, y[j + 2]!, y[j + 3]! - y[j]!, y[j + 4]! - y[j + 1]!, y[j + 5]! - y[j + 2]!, LAYER * scale, 4); } }
  /**
   * Punkte über eine Kapsel (Anfang a, Achse b) nach außen heben. Von außen gesehen ist sie ein sanfter Hügel, seitlich breiter als hoch; gemessen wird quer zur Außenrichtung zum nächsten Achsenpunkt.
   * Alles läuft am Rand auf null aus, auch der Weg eines Punkts, der hinter der Achse liegt: Ein Rand, an dem der Schub einsetzt, ließe den Stoff springen.
   */
  private bump(x: Float64Array, end: number, d: Float64Array, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, wide: number) {
    const dx = d[0]!, dy = d[1]!, dz = d[2]!, bo = bx * dx + by * dy + bz * dz, ex = bx - dx * bo, ey = by - dy * bo, ez = bz - dz * bo, e2 = ex * ex + ey * ey + ez * ez + r * r * 0.04, r2 = r * r;
    for (let j = 3; j <= end; j += 3) {
      const px = x[j]! - ax, py = x[j + 1]! - ay, pz = x[j + 2]! - az, po = px * dx + py * dy + pz * dz; let cx = px - dx * po, cy = py - dy * po, cz = pz - dz * po; const t = Math.min(1, Math.max(0, (cx * ex + cy * ey + cz * ez) / e2)); cx = (cx - ex * t) / wide; cy -= ey * t; cz = (cz - ez * t) / wide;
      const edge = 1 - (cx * cx + cy * cy + cz * cz) / r2; if (edge <= 0) continue; const out = po - bo * t, need = r * Math.sqrt(edge); if (out >= need) continue;
      const push = out >= 0 ? need - out : need - out * edge * Math.max(0, 1 + out / (4 * r)); x[j]! += dx * push; x[j + 1]! += dy * push; x[j + 2]! += dz * push;
    }
  }
  /** Weltpunkte → Knochen im Modellraum */
  private write(world: THREE.Matrix4) {
    const { S, sims } = this, e = inv.copy(world).invert().elements, e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!;
    for (let c = 0; c < sims.length; c++) {
      const { def, n, r: x, dir } = sims[c]!, sc = S.s[def.parent]!, pq = S.q[def.parent]!; let qx = pq.x, qy = pq.y, qz = pq.z, qw = pq.w, px = e0 * x[0]! + e4 * x[1]! + e8 * x[2]! + e12, py = e1 * x[0]! + e5 * x[1]! + e9 * x[2]! + e13, pz = e2 * x[0]! + e6 * x[1]! + e10 * x[2]! + e14;
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const k = def.first + i, X = x[j + 3]!, Y = x[j + 4]!, Z = x[j + 5]!, bx = e0 * X + e4 * Y + e8 * Z + e12, by = e1 * X + e5 * Y + e9 * Z + e13, bz = e2 * X + e6 * Y + e10 * Z + e14, vx = dir[j]!, vy = dir[j + 1]!, vz = dir[j + 2]!; S.p[k]!.set(px, py, pz);
        // Ruherichtung mit der bisherigen Drehung mitnehmen, dann auf kürzestem Weg in die Gliedrichtung drehen
        const tx = 2 * (qy * vz - qz * vy), ty = 2 * (qz * vx - qx * vz), tz = 2 * (qx * vy - qy * vx), ax = vx + qw * tx + qy * tz - qz * ty, ay = vy + qw * ty + qz * tx - qx * tz, az = vz + qw * tz + qx * ty - qy * tx; let cx = bx - px, cy = by - py, cz = bz - pz; const l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1; cx /= l; cy /= l; cz /= l;
        let w = ax * cx + ay * cy + az * cz + 1, ux: number, uy: number, uz: number; if (w < 1e-8) { w = 0; if (Math.abs(ax) > Math.abs(az)) { ux = -ay; uy = ax; uz = 0; } else { ux = 0; uy = -az; uz = ay; } } else { ux = ay * cz - az * cy; uy = az * cx - ax * cz; uz = ax * cy - ay * cx; }
        const u = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz + w * w) || 1); ux *= u; uy *= u; uz *= u; w *= u; const nx = ux * qw + w * qx + uy * qz - uz * qy, ny = uy * qw + w * qy + uz * qx - ux * qz, nz = uz * qw + w * qz + ux * qy - uy * qx; qw = w * qw - ux * qx - uy * qy - uz * qz; qx = nx; qy = ny; qz = nz;
        S.q[k]!.set(qx, qy, qz, qw); S.s[k] = sc; px = bx; py = by; pz = bz;
      }
    }
  }
}
