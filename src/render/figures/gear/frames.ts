/**
 * Setzt getragene Stücke an den Körper aus der Datei. Jedes Stück ist für ein Nennmaß gebaut (Kopf von data/items/looks/armor.ts); hier rückt jeder Punkt so, dass sein Abstand vom Nennmaß zum Abstand von der gemessenen Oberfläche wird.
 * Gilt für Baupläne und Modelldateien gleich, denn beide zeichnen im selben Rahmen.
 */
import type { MeshData } from '../../imported/format';
import { ARM_OUT, type Lid, type Rig, type V3 } from '../core/rig';
import type { Placed } from '../core/sculpt';
import { finishSteps, hypot3, type Steps } from '../core/tables';
import { shellSteps, type Shell, type ShellSpec } from './shell';

export type Limb = 'head' | 'shoulder' | 'fore' | 'thigh' | 'shin' | 'trunk';
/** Maße eines Helden, die sich nicht messen lassen */
export interface Build {
  /** Schädelmitte über dem Kopfknochen (auf Augenhöhe) und davor; `tilt` neigt Stücke nach vorn, damit sie in der Haltung der Figur gerade sitzen */ skull: { y: number; z: number; tilt?: number };
  /** Stücke am Kopf, an der Schulter, auf Brust und Rücken so viel größer als das Nennmaß */ crest: number; shoulder: number; chest: number; back: number;
  /** Mitte der Brust über dem Brustknochen */ chestY: number;
  /** Ein Rock verdeckt die Beine bis auf diese Höhe über dem Boden, Stiefel bleiben darunter. Zum Bein zählt nur, was so nah am Knochen liegt (m) */ skirt?: { hem: number; leg: number; /** bodenlang: Schuh und Schaft schwingen mit dem Stoff statt mit dem Bein */ long?: boolean };
  /** halbe Breite einer Stoffbahn vor den Beinen (m): darunter trägt Beinschutz nicht auf */ apron?: number;
  /** so weit dürfen Schulterstücke hinter das Gelenk reichen: Dort beginnt der Umhang (m) */ behind?: number;
  /** Offenes Haar oder ein Mantel fällt über den Rücken: `lid` hält ihn unter dem Rückenteil, `over` ist so viel Luft für seine Dicke (m), `y` rückt das Teil in der Höhe */ drape?: { lid: Lid; over: number; /** … darunter ein Umhang, der so viel tiefer bleibt */ under?: number; y?: number };
  /** Rückenstücke liegen so weit vor der Haut (Umhang, Haar), m */ cloak: number;
}

const SPECS: Record<Limb, ShellSpec> = {
  head: { bone: 'head', from: ['head'], up: 0.5, down: 0.3, dome: true, reach: 0.4, calm: -1 },
  shoulder: { bone: 'armL', tilt: ARM_OUT - 0.12, from: ['shL', 'armL', 'chest'], up: 0.24, down: 0.24, dome: true, reach: 0.21, inner: 0.085, calm: 1 },
  fore: { bone: 'foreL', tilt: ARM_OUT, from: ['foreL', 'handL'], up: 0.06, down: 0.27, reach: 0.16 },
  thigh: { bone: 'legL', from: ['legL', 'hips', 'shinL', 'spine'], up: 0.09, down: 0.5, reach: 0.4 },
  shin: { bone: 'shinL', from: ['shinL', 'footL', 'legL', 'toeL'], up: 0.12, down: 0.47, reach: 0.4 },
  trunk: { bone: 'chest', from: ['chest', 'spine', 'shL', 'shR', 'hips'], up: 0.32, down: 0.42, reach: 0.4, calm: 1 },
};
/** Ein Rock gehört zu beiden Beinen */
const SKIRT: Partial<Record<Limb, readonly string[]>> = { thigh: ['legL', 'legR', 'hips', 'shinL', 'shinR', 'spine'], shin: ['shinL', 'footL', 'legL', 'toeL', 'shinR', 'legR', 'footR', 'hips'] };
/** Nennmaß des Fußes im Rahmen des Schienbeins: halbe Breite, Ferse und Spitze, Sohle; darüber geht er in den Schaft über */
const FOOT = { x: 0.06, z0: -0.075, z1: 0.2, sole: -0.54, top: -0.43, blend: 0.03 };
/** Nennmaß der Haut, auf der die Stücke gebaut sind: Halbmesser je Höhe unter dem Gelenk */
const SKIN = { fore: (y: number) => 0.056 + 0.036 * Math.min(0.03, y), thigh: (y: number) => 0.101 + 0.06 * Math.min(0.02, y), shin: (y: number) => (y > -0.34 ? 0.0655 + 0.045 * Math.min(0, y) : 0.0502 + (-0.34 - y) * 0.09) };
/** Nennlängen vom Gelenk zum nächsten */
const LONG = { fore: ['foreL', 'handL', 0.27], thigh: ['legL', 'shinL', 0.46], shin: ['shinL', 'footL', 0.45] } as const;
const DOME: Record<'head' | 'shoulder', V3> = { head: [0.108, 0.155, 0.122], shoulder: [0.096, 0.088, 0.102] };
/** Luft zwischen Haut und Stück (m); darin liegt auch, was das gröbere Netz der Spielansicht einebnet */
export const AIR = 0.007;
/** so nah über dem Nennmaß liegt ein Punkt auf der Haut auf (m) */
const THIN = 0.012;
/** ab hier gilt ein Punkt als abstehend und folgt der weichen Hülle: Geweih, Krempe und Dorn verziehen sich so nicht */
const NEAR = 0.035, WIDE = 0.12;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)), ease = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

export type Place = (p: V3) => Placed;
/** Sieht das ganze Stück, bevor es die Punkte einzeln setzt */
export type Seat = (points: readonly V3[]) => Place;
/** Starr getragenes Stück: Beutel am Gürtel, Buch auf dem Rücken, Maske am Kopf */
export interface Pin { limb: Limb; side?: 1 | -1; /** Stelle auf der Oberfläche: Winkel ab vorn, Höhe über dem Gelenk */ angle: number; y: number; k: number; /** Drehung um die Hochachse, Neigung, Rolle */ turn?: number; lean?: number; roll?: number; /** zusätzlicher Abstand für Umhang und Haar (m) */ off?: number; /** liegt ganz hinter dieser Ebene: Abstand auf Höhe des Knochens, Zunahme je Meter nach unten */ past?: { at: number; slope: number }; /** hängt an diesem Knochen statt an der Stelle, die es berührt: Schild auf dem Umhang */ on?: string }
const feetOf = new WeakMap<MeshData, { [side: number]: readonly [number, number, number, number] }>();
/** Schuh des Körpers als Rohr um seine Längsachse: Scheiben von der Ferse zur Spitze, Winkel um die Achse */
/** Luft vor der Spitze und hinter der Ferse (m): Vorlagen sind dort runder als der Schuh des Körpers */
const TOE = 0.014;
const LAST = { rows: 16, around: 24, axis: 0.012 };
const lastsOf = new WeakMap<MeshData, { [side: number]: Float32Array }>();
const shoesOf = new WeakMap<MeshData, { [side: number]: readonly number[] }>();
/** Körper einer Figur mit allen Hüllen und dem Weg zurück in den Bauplan */
export class BodyFit {
  /** je Knochen der Datei: Nummer im Skelett und Weg von der Ruhelage der Datei zurück in den Bauplan */
  private readonly ids: number[]; private readonly shift: V3[];
  constructor(private readonly d: MeshData, private readonly rig: Rig, readonly build: Build) {
    this.ids = d.bones!.map((b) => rig.id(b)); this.shift = d.bones!.map((b, i) => rig.at(b).map((v, k) => v - d.rest![i * 3 + k]!) as V3);
  }
  shell(limb: Limb | 'bare', side: 1 | -1 = 1): Shell { return finishSteps(this.shellSteps(limb, side)); }
  private shellSteps(limb: Limb | 'bare', side: 1 | -1): Steps<Shell> {
    if (limb === 'bare') return shellSteps(this.d, 'bare', { ...SPECS.shin, reach: this.build.skirt!.leg, bare: 0.045, pure: 0.9 }, side);
    if (limb !== 'head') return shellSteps(this.d, limb, { ...SPECS[limb], ...(this.build.skirt && SKIRT[limb] ? { from: SKIRT[limb]!, half: true } : {}) }, limb === 'trunk' ? 1 : side);
    const { y, z } = this.build.skull; return shellSteps(this.d, `head ${y} ${z}`, { ...SPECS.head, off: [0, y, z] }, 1);
  }
  /** Vermisst ein Glied vorab in Schritten */
  *ready(limb: Limb, side: 1 | -1): Steps { yield* this.shellSteps(limb, side); if (limb === 'shin' && this.build.skirt) yield* this.shellSteps('bare', side); }
  rest(bone: string): V3 { const i = this.d.bones!.indexOf(bone) * 3; return [this.d.rest![i]!, this.d.rest![i + 1]!, this.d.rest![i + 2]!]; }
  private bone(name: string): number { return this.d.bones!.indexOf(name); }
  /** Der Bauplan zeichnet am alten Skelett; danach zieht jeder Punkt mit seinen Knochen um. Hier geht es den Weg vorab zurück. `hold` nennt Knochen der Datei. */
  private home(p: V3, hold: readonly number[], away?: V3, low = false): Placed {
    const out: V3 = [p[0], p[1], p[2]], own: number[] = [];
    for (let e = 0; e < hold.length; e += 2) { const b = hold[e]!, k = hold[e + 1]!, s = this.shift[b]!; own.push(this.ids[b]!, k); out[0] += s[0] * k; out[1] += s[1] * k; out[2] += s[2] * k; }
    return away ? { p: out, hold: own, out: away, low } : { p: out, hold: own };
  }
  /** … dasselbe für etwas, das an einem Knochen des Bauplans hängt (Umhang) */
  private homeOn(p: V3, name: string): Placed { const at = this.d.fit?.bones.indexOf(name) ?? -1, b = this.rig.at(name); return { p: at < 0 ? p : (p.map((v, k) => v + b[k]! - this.d.fit!.pos[at * 3 + k]!) as V3), hold: [this.rig.id(name), 1] }; }

  /** Arm und Bein: Rohr um den Knochen */
  tube(limb: 'fore' | 'thigh' | 'shin', side: 1 | -1, /** Stück aus einer Datei: Es bringt seinen eigenen Schuh mit, der den des Körpers ganz bedecken muss, und besteht aus wenigen großen Flächen */ shod = false): Seat {
    const outer = this.shell(limb, side), under = limb === 'shin' && this.build.skirt, shell = under ? this.shell('bare', side) : outer;
    const [from, to, nominal] = LONG[limb], a = this.rest(from), b = this.rest(to), long = hypot3(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / nominal, skin = SKIN[limb], half = limb === 'fore' ? -Infinity : (this.build.skirt ? 0.004 : -0.02) - shell.o[0], // nicht ins andere Bein
       foot = limb === 'shin' ? this.foot(side, shod ? TOE : 0) : null, feet = ['foot', 'toe'].map((n) => this.bone(n + (side > 0 ? 'L' : 'R'))), apron = limb === 'thigh' ? this.build.apron ?? 0 : 0, /** unter einem Umhang liegt der Beinschutz hinten flach an */ tail = limb === 'thigh' && !!this.build.behind;
    const place: Place = (p) => {
      const y = p[1] * long, r0 = hypot3(p[0], p[2], 0), was = skin(p[1]), r = shod && r0 < was && r0 > was * 0.5 ? was : r0 /* Mitte einer großen Fläche: läge als Sehne im Bein */, lap = apron && p[2] > 0 ? ease((apron + 0.03 - (shell.o[0] + p[0] * 1.2)) / 0.03) : 0, gap = (r - was) * (1 - 0.9 * lap) * (tail && p[2] < 0 ? 1 - 0.75 * ease(-p[2] / 0.06) : 1), s = shell.spot(p[0], y, p[2]), cloth = under ? outer.exact(p[0], y, p[2]) : 0; let hidden = 0;
      let far = rise(s.r + (s.soft - s.r) * ease((gap - NEAR) / (WIDE - NEAR)), r, was, gap);
      if (under && y + shell.o[1] > under.hem) { far = Math.min(far, Math.max(0.02, under.long ? cloth * 0.55 : cloth - 0.03)); if (!under.long) hidden = ease((y + shell.o[1] - under.hem - 0.04) / 0.05) * ease((gap - 0.008) / 0.02); /* der Schaft selbst bleibt am Bein */ } // Unter dem Rock kommt nichts durch den Stoff
      const k = r0 > 1e-5 ? far / r0 : 0, leg: V3 = [Math.max(half, p[0] * k), y, p[2] * k], t = foot ? ease((FOOT.top + FOOT.blend - p[1]) / (2 * FOOT.blend)) : 0, mine = (under && under.long ? outer : shell).hold(leg[0], y, leg[2]), hold = hidden ? [...mine.map((v, e) => (e % 2 ? v * (1 - hidden) : v)), ...outer.hold(leg[0], y, leg[2]).map((v, e) => (e % 2 ? v * hidden : v))] : mine; // … und bleibt darunter, wenn das Knie sich beugt: Was der Stoff bedeckt, geht mit ihm
      if (!t) return this.home(shell.toRest(leg), hold, shell.turn(p[0], 0, p[2]), gap < THIN);
      const own = foot!(p, long), shoe = shod ? this.over(side, own) : own, blend = leg.map((v, e) => v + (shoe[e]! - v) * t) as V3, mixed = shod ? this.over(side, blend) : blend; mixed[1] = shod && p[1] < FOOT.sole + 0.012 ? -0.005 - shell.o[1] /* unter der Sohle des Körpers, von unten sieht man sie bei der Rolle */ : Math.max(0.003 - shell.o[1], mixed[1]);
      if (under && mixed[1] + shell.o[1] > under.hem - 0.012) { const wide = hypot3(mixed[0], mixed[2], 0), k = Math.min(1, Math.max(0.02, outer.exact(mixed[0], mixed[1] + 0.02, mixed[2]) - 0.02) / (wide || 1)); mixed[0] *= k; mixed[2] *= k; }
      const toe = ease((mixed[2] - 0.07) / 0.06); return this.home(shell.toRest(mixed), t <= 0.5 ? hold : under && under.long ? this.shoeHold(side) : [feet[0]!, 1 - toe, feet[1]!, toe]);
    };
    return () => place;
  }
  /** Kasten des Fußes im Rahmen des Schienbeins: links, rechts, hinten, vorn; je Körperdatei einmal gemessen */
  private footBox(side: 1 | -1): readonly [number, number, number, number] {
    const { d } = this; let had = feetOf.get(d); if (!had) feetOf.set(d, (had = {})); const known = had[side]; if (known) return known;
    const shell = this.shell('shin', side), own = ['footL', 'toeL', 'footR', 'toeR'].map((n) => this.bone(n)), top = this.build.skirt ? Math.min(0.06, this.build.skirt.hem - 0.03) /* der Saum zählt nicht zum Schuh */ : Math.min(0.09, this.rest('footL')[1] * 0.8), box: [number, number, number, number] = [9, -9, 9, -9];
    for (let v = 0; v < d.n; v++) { let w = 0; for (let k = 0; k < 4; k++) if (own.includes(d.skinIndex[v * 4 + k]!)) w += d.skinWeight[v * 4 + k]!; if (w < 0.6 || d.position[v * 3 + 1]! > top) continue; const [x, , z] = shell.toLocal(d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!); if (x < -shell.o[0]) continue; /* anderer Fuß; unter langen Röcken hängen beide an beiden Beinen */ box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z); }
    return (had[side] = box);
  }
  /** Halbmesser des Schuhs um seine Längsachse, je Körperdatei einmal gemessen; Lücken füllen die Nachbarn */
  private last(side: 1 | -1): Float32Array {
    const { d } = this; let had = lastsOf.get(d); if (!had) lastsOf.set(d, (had = {})); if (had[side]) return had[side];
    const box = this.footBox(side), shell = this.shell('shin', side), { rows, around, axis } = LAST, mid = (box[0] + box[1]) / 2, top = Math.min(0.15, (this.build.skirt?.hem ?? 1) - 0.03), own = ['footL', 'toeL', 'footR', 'toeR'].map((n) => this.bone(n)), raw = new Float32Array(rows * around), L: V3[] = [], share: number[] = [];
    for (let v = 0; v < d.n; v++) { let w = 0; for (let k = 0; k < 4; k++) if (own.includes(d.skinIndex[v * 4 + k]!)) w += d.skinWeight[v * 4 + k]!; share.push(w); L.push(shell.toLocal(d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!)); }
    const list = d.lists[0]; for (let t = 0; t < list.length; t += 3) {
      const [a, b, c] = [list[t]!, list[t + 1]!, list[t + 2]!]; if (share[a]! + share[b]! + share[c]! < 1.8) continue;
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) {
        const u = i / 4, v = j / 4, w = 1 - u - v, [x, y, z] = [0, 1, 2].map((k) => L[a]![k]! * u + L[b]![k]! * v + L[c]![k]! * w) as V3, high = y + shell.o[1]; if (high > top || x < box[0] - 0.01 || x > box[1] + 0.01 || z < box[2] || z > box[3]) continue;
        const r = hypot3(x - mid, high - axis, 0), cell = Math.min(rows - 1, Math.floor(((z - box[2]) / (box[3] - box[2])) * rows)) * around + (Math.round((Math.atan2(x - mid, high - axis) / (2 * Math.PI)) * around) + around) % around; raw[cell] = Math.max(raw[cell]!, r);
      }
    }
    const out = new Float32Array(raw.length); for (let r = 0; r < rows; r++) for (let a = 0; a < around; a++) for (let q = Math.max(0, r - 1); q <= Math.min(rows - 1, r + 1); q++) for (const e of [-1, 0, 1]) out[r * around + a] = Math.max(out[r * around + a]!, raw[q * around + ((a + e + around) % around)]!);
    return (had[side] = out);
  }
  /** Rückt einen Punkt des Stiefels aus dem Schuh des Körpers heraus */
  private over(side: 1 | -1, p: V3): V3 {
    const box = this.footBox(side), shell = this.shell('shin', side), last = this.last(side), { rows, around, axis } = LAST, mid = (box[0] + box[1]) / 2, x = p[0] - mid, y = p[1] + shell.o[1] - axis, r = hypot3(x, y, 0); if (p[2] < box[2] + 0.02 && y < 0.08) p = [p[0], p[1], Math.min(p[2], box[2] - AIR * 1.5)]; /* gerade Ferse */ if (r < 0.004) return p;
    const row = Math.min(rows - 1, Math.max(0, Math.floor(((p[2] - box[2]) / (box[3] - box[2])) * rows))), reach = (a: number) => last[row * around + ((Math.round((a / (2 * Math.PI)) * around) + around) % around)]! + AIR * 1.5;
    if (y <= 0) { const wide = reach(x < 0 ? -Math.PI / 2 : Math.PI / 2); return [Math.abs(x) > wide * 0.6 ? mid + Math.sign(x) * Math.max(Math.abs(x), wide) : p[0], p[1], p[2]]; } // Sohlenrand: nur zur Seite
    const k = Math.max(1, reach(Math.atan2(x, y)) / r); return [mid + x * k, y * k + axis - shell.o[1], p[2]];
  }
  /** Woran der Schuh des Körpers im Mittel hängt */
  private shoeHold(side: 1 | -1): readonly number[] {
    const { d } = this; let had = shoesOf.get(d); if (!had) shoesOf.set(d, (had = {})); if (had[side]) return had[side];
    const box = this.footBox(side), shell = this.shell('shin', side), sum = new Float64Array(d.bones!.length), out: number[] = [];
    for (let v = 0; v < d.n; v++) { if (d.position[v * 3 + 1]! > 0.04) continue; const [x, , z] = shell.toLocal(d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!); if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue; for (let k = 0; k < 4; k++) sum[d.skinIndex[v * 4 + k]!]! += d.skinWeight[v * 4 + k]!; }
    const top = [...sum.keys()].sort((a, b) => sum[b]! - sum[a]!).slice(0, 4), all = top.reduce((n, b) => n + sum[b]!, 0); for (const b of top) if (sum[b]! > 0) out.push(b, sum[b]! / all);
    return (had[side] = out);
  }
  /** Schuh: Kasten des Nennfußes auf Kasten des Fußes */
  private foot(side: 1 | -1, toe: number): (p: V3, long: number) => V3 {
    const box = this.footBox(side), shell = this.shell('shin', side);
    const mid = (box[0] + box[1]) / 2, wide = ((box[1] - box[0]) / 2 + AIR) / FOOT.x, z0 = box[2] - AIR - toe, z1 = box[3] + AIR + toe, ground = 0.003 - shell.o[1];
    return (p, long) => [mid + p[0] * wide, ground + Math.max(0, (p[1] - FOOT.sole) / (FOOT.top - FOOT.sole)) ** 1.4 * (FOOT.top * long - ground), z0 + ((p[2] - FOOT.z0) / (FOOT.z1 - FOOT.z0)) * (z1 - z0)];
  }
  /** Kopf und Schulter: Kuppel, darunter ein Rohr */
  dome(limb: 'head' | 'shoulder', side: 1 | -1, size: number): Seat {
    const shell = this.shell(limb, side), was = DOME[limb], now = shell.axes, tall = limb === 'shoulder' ? now[1] / was[1] : size, tilt = limb === 'head' ? this.build.skull.tilt ?? 0 : 0, c = Math.cos(tilt), t = Math.sin(tilt);
    const place: Place = ([x, py, pz]) => {
      const p: V3 = [x, py * c - pz * t, pz * c + py * t];
      const up = p[1] >= 0, q: V3 = [p[0] / was[0], up ? p[1] / was[1] : 0, p[2] / was[2]], n = hypot3(...q) || 1e-6, y = up ? 0 : p[1] * Math.min(1.35, tall);
      const at: V3 = [q[0] / n * now[0], up ? (q[1] / n) * now[1] : y, (q[2] / n) * now[2]], s = shell.spot(...at), gap = hypot3(...p.map((v, k) => (k === 1 && !up ? 0 : v - (q[k]! / n) * was[k]!)) as V3) * (n < 1 ? -1 : 1);
      const r = s.r + (s.soft - s.r) * ease((gap - NEAR) / (WIDE - NEAR)), out: V3 = [0, 0, 0], len = hypot3(at[0], up ? at[1] : 0, at[2]) || 1;
      for (let k = 0; k < 3; k++) {
        if (k === 1 && !up) { out[1] = y; continue; }
        const dir = at[k]! / len, skin = at[k]! * r + dir * AIR; // Haut an dieser Stelle
        out[k] = n < 0.7 ? skin * (n / 0.7) * 0.8 : skin + (p[k]! - (q[k]! / n) * was[k]!) * (gap > 0 ? 1 + (size - 1) * ease(gap / 0.05) : sunk(gap) / (gap || 1));
      }
      if (limb === 'shoulder') { out[0] = Math.max(-0.07, out[0]!); /* zum Hals hin endet es im Körper */ if (this.build.behind) out[2] = Math.max(-this.build.behind, out[2]!); }
      return this.home(shell.toRest(out), shell.hold(...at), shell.turn(...at), gap < THIN);
    };
    return () => place;
  }
  /** Brustzier: Die Bildebene des Stücks legt sich um den Rumpf, +z zeigt nach außen */
  front(size: number): Seat {
    const shell = this.shell('trunk'), y0 = this.build.chestY, wide = shell.exact(0, y0, 1);
    return () => (p) => {
      const y = y0 + p[1] * size, a = clamp((p[0] * size) / wide, -1.35, 1.35), s = shell.spot(Math.sin(a), y, Math.cos(a)), r = s.r + AIR + (p[2] > 0 ? p[2] * Math.min(1, size) * 0.85 : p[2] * 0.3);
      return this.home(shell.toRest([Math.sin(a) * r, y, Math.cos(a) * r]), shell.hold(Math.sin(a), y, Math.cos(a)), shell.turn(Math.sin(a), 0, Math.cos(a)), p[2] < THIN);
    };
  }
  /** Umhang auf dem Rücken: Das Tuch folgt der Rundung und hängt starr am Brustkorb, die Kapuze liegt im Nacken auf. Über `top` wird der Rumpf nicht mehr gemessen */
  back({ y: y0, k, flat, off, top }: { y: number; k: number; flat: number; off: number; top: number }): Seat {
    const shell = this.shell('trunk'), hold = shell.hold(0, 0, -1); // ein Halt für das ganze Tuch: Hinge jede Ecke an eigenen Knochen, spannte es im verdrehten Rumpf quer durch den Rücken
    return () => (p) => {
      const y = y0 + p[1] * k, at = Math.min(y, top), over = Math.max(0, y - top), x = -p[0] * k, dx = clamp(x / 0.2, -0.75, 0.75), dz = -Math.sqrt(1 - dx * dx); let deep = 0;
      for (const e of [0, 0.25, -0.25]) for (const h of [0, 0.06, -0.06]) { const u = clamp(dx + e, -0.9, 0.9), w = Math.sqrt(1 - u * u); deep = Math.max(deep, shell.spot(u, Math.min(top, at + h), -w).r * w - Math.abs(e) * 0.06); } // weiter gemessen als der einzelne Punkt: Tuch spannt sich über Mulden
      const out = deep + AIR + off + Math.max(-0.004, p[2] * k * flat) + (p[2] > SEWN ? 0.04 : 0) + over * 0.35;
      return this.home(shell.toRest([x, y, -out]), hold, shell.turn(dx, 0, dz), p[2] < THIN);
    };
  }
  /** Starr an einer Stelle der Oberfläche: rückt so weit heraus, dass kein Punkt im Körper steckt, und liegt dort an */
  pin(o: Pin): Seat {
    const shell = this.shell(o.limb, o.side ?? 1), [ax, , az] = shell.axes, dx = Math.sin(o.angle), dz = Math.cos(o.angle), hold = shell.hold(dx * ax, o.y, dz * az), turned = turner(o), air = AIR + (o.off ?? 0);
    return (points) => {
      const local = points.map(turned); let out = 0;
      for (let round = 0; round < 20; round++) { let more = 0; for (const [x, y, z] of local) { const px = x + dx * out, pz = z + dz * out, deep = Math.max(shell.reach(px, y + o.y, pz) + air - hypot3(px, pz, 0), o.past ? o.past.at - o.past.slope * (y + o.y) + pz : 0); if (deep > more) more = Math.min(deep, 0.03); } if (more < 0.002) break; out += more; }
      return (p) => { const [x, y, z] = turned(p); const at = shell.toRest([x + dx * out, y + o.y, z + dz * out]); return o.on ? this.homeOn(at, o.on) : this.home(at, hold); };
    };
  }
  /** Schwebt neben der Figur: Lage zum Brustknochen */
  float(at: V3, o: Pick<Pin, 'k' | 'turn' | 'lean'>): Seat { const c = this.rest('chest'), turned = turner(o); return () => (p) => { const q = turned(p); return this.home([q[0] + at[0] + c[0], q[1] + at[1] + c[1], q[2] + at[2] + c[2]], [this.bone('chest'), 1]); }; }
}
/** Was am Bauplan eines Umhangs weiter vorn sitzt (m), ist aufgenäht und bleibt über dem Tuch, auch wenn es flach liegt */ const SEWN = 0.031;
/** dreht und vergrößert ein starres Stück um seine Mitte: Rolle, Neigung, Drehung */
function turner({ k, turn = 0, lean = 0, roll = 0 }: Pick<Pin, 'k' | 'turn' | 'lean' | 'roll'>): (p: V3) => V3 {
  const c = Math.cos(turn), s = Math.sin(turn), cl = Math.cos(lean), sl = Math.sin(lean), cr = Math.cos(roll), sr = Math.sin(roll);
  return (p) => { const x = (p[0] * cr - p[1] * sr) * k, y = (p[0] * sr + p[1] * cr) * k, z = p[2] * k, up = y * cl - z * sl, fore = y * sl + z * cl; return [x * c + fore * s, up, fore * c - x * s]; };
}
/** Neuer Halbmesser eines Punkts: Haut, Luft und sein alter Abstand; was tief im Körper lag (Mitte eines Deckels), bleibt darin */
function rise(skin: number, r: number, was: number, gap: number): number {
  const inner = 0.7 * was; return r < inner ? (r / inner) * (skin - 0.3 * was) : skin + AIR + (gap > 0 ? gap * (0.7 + 0.3 * ease(gap / 0.06)) : sunk(gap));
}
/** Was nur wenig unter dem Nennmaß liegt, bleibt über der Haut; Wurzeln von Dornen und Geweih stecken darin */
const sunk = (gap: number) => (gap > -0.02 ? gap * 0.3 : gap + 0.014);
