/**
 * Setzt getragene Stücke an den Körper aus der Datei. Jedes Stück ist für ein Nennmaß gebaut (Kopf von data/items/looks/armor.ts); hier rückt jeder Punkt so, dass sein Abstand vom Nennmaß zum Abstand von der gemessenen Oberfläche wird.
 * Gilt für Baupläne und Modelldateien gleich, denn beide zeichnen im selben Rahmen.
 */
import type { MeshData } from '../../imported/format';
import { ARM_OUT, type Rig, type V3 } from '../core/rig';
import type { Placed } from '../core/sculpt';
import { finishSteps, hypot3, type Steps } from '../core/tables';
import { shellSteps, type Shell, type ShellSpec } from './shell';

export type Limb = 'head' | 'shoulder' | 'fore' | 'thigh' | 'shin' | 'trunk';
/** Maße eines Helden, die sich nicht messen lassen */
export interface Build {
  /** Schädelmitte über dem Kopfknochen (auf Augenhöhe) und davor; `tilt` neigt Stücke nach vorn, damit sie in der Haltung der Figur gerade sitzen */ skull: { y: number; z: number; tilt?: number };
  /** Stücke am Kopf, an der Schulter, auf Brust und Rücken so viel größer als das Nennmaß */ crest: number; shoulder: number; chest: number; back: number;
  /** Mitte der Brust über dem Brustknochen */ chestY: number;
  /** Ein Rock verdeckt die Beine bis auf diese Höhe über dem Boden, Stiefel bleiben darunter. Zum Bein zählt nur, was so nah am Knochen liegt (m) */ skirt?: { hem: number; leg: number };
  /** halbe Breite einer Stoffbahn vor den Beinen (m): darunter trägt Beinschutz nicht auf */ apron?: number;
  /** Rückenstücke liegen so weit vor der Haut (Umhang, Haar), m */ cloak: number;
}

const SPECS: Record<Limb, ShellSpec> = {
  head: { bone: 'head', from: ['head'], up: 0.5, down: 0.3, dome: true, reach: 0.4, calm: -1 },
  shoulder: { bone: 'armL', tilt: ARM_OUT - 0.12, from: ['shL', 'armL', 'chest'], up: 0.24, down: 0.24, dome: true, reach: 0.21, inner: 0.085, calm: 1 },
  fore: { bone: 'foreL', tilt: ARM_OUT, from: ['foreL', 'handL', 'armL'], up: 0.06, down: 0.27, reach: 0.16 },
  thigh: { bone: 'legL', from: ['legL', 'legR', 'hips', 'shinL', 'spine'], up: 0.09, down: 0.5, reach: 0.4, half: true },
  shin: { bone: 'shinL', from: ['shinL', 'footL', 'legL', 'toeL', 'shinR', 'legR', 'hips'], up: 0.12, down: 0.47, reach: 0.4, half: true },
  trunk: { bone: 'chest', from: ['chest', 'spine', 'shL', 'shR', 'hips'], up: 0.32, down: 0.42, reach: 0.4, calm: 1 },
};
/** Nennmaß des Fußes im Rahmen des Schienbeins: halbe Breite, Ferse und Spitze, Sohle; darüber geht er in den Schaft über */
const FOOT = { x: 0.068, z0: -0.085, z1: 0.235, sole: -0.54, top: -0.43, blend: 0.03 };
/** Nennmaß der Haut, auf der die Stücke gebaut sind: Halbmesser je Höhe unter dem Gelenk */
const SKIN = { fore: (y: number) => 0.056 + 0.036 * Math.min(0.03, y), thigh: (y: number) => 0.101 + 0.06 * Math.min(0.02, y), shin: (y: number) => (y > -0.34 ? 0.0655 + 0.045 * Math.min(0, y) : 0.0502 + (-0.34 - y) * 0.09) };
/** Nennlängen vom Gelenk zum nächsten */
const LONG = { fore: ['foreL', 'handL', 0.27], thigh: ['legL', 'shinL', 0.46], shin: ['shinL', 'footL', 0.45] } as const;
const DOME: Record<'head' | 'shoulder', V3> = { head: [0.108, 0.155, 0.122], shoulder: [0.096, 0.088, 0.102] };
/** Luft zwischen Haut und Stück (m); darin liegt auch, was das gröbere Netz der Spielansicht einebnet */
export const AIR = 0.007;
/** ab hier gilt ein Punkt als abstehend und folgt der weichen Hülle: Geweih, Krempe und Dorn verziehen sich so nicht */
const NEAR = 0.035, WIDE = 0.12;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v)), ease = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

export type Place = (p: V3) => Placed;
/** Sieht das ganze Stück, bevor es die Punkte einzeln setzt */
export type Seat = (points: readonly V3[]) => Place;
/** Starr getragenes Stück: Beutel am Gürtel, Buch auf dem Rücken, Maske am Kopf */
export interface Pin { limb: Limb; side?: 1 | -1; /** Stelle auf der Oberfläche: Winkel ab vorn, Höhe über dem Gelenk */ angle: number; y: number; k: number; /** Drehung um die Hochachse, Neigung, Rolle */ turn?: number; lean?: number; roll?: number; /** zusätzlicher Abstand für Umhang und Haar (m) */ off?: number; /** hängt an diesem Knochen statt an der Stelle, die es berührt: Schild auf dem Umhang */ on?: string }
/** Körper einer Figur mit allen Hüllen und dem Weg zurück in den Bauplan */
export class BodyFit {
  private readonly shift = new Map<string, V3>();
  constructor(private readonly d: MeshData, rig: Rig, readonly build: Build) {
    for (const [names, pos] of [[d.fit?.bones ?? [], d.fit?.pos ?? []], [d.bones!, d.rest!]] as const) names.forEach((b, i) => { if (rig.has(b)) this.shift.set(b, rig.at(b).map((v, k) => v - pos[i * 3 + k]!) as V3); });
  }
  shell(limb: Limb | 'bare', side: 1 | -1 = 1): Shell { return finishSteps(this.shellSteps(limb, side)); }
  private shellSteps(limb: Limb | 'bare', side: 1 | -1): Steps<Shell> {
    if (limb === 'bare') return shellSteps(this.d, 'bare', { ...SPECS.shin, reach: this.build.skirt!.leg, bare: 0.045 }, side);
    if (limb !== 'head') return shellSteps(this.d, limb, SPECS[limb], limb === 'trunk' ? 1 : side);
    const { y, z } = this.build.skull; return shellSteps(this.d, `head ${y} ${z}`, { ...SPECS.head, off: [0, y, z] }, 1);
  }
  /** Vermisst ein Glied vorab in Schritten */
  *ready(limb: Limb, side: 1 | -1): Steps { yield* this.shellSteps(limb, side); if (limb === 'shin' && this.build.skirt) yield* this.shellSteps('bare', side); }
  rest(bone: string): V3 { const i = this.d.bones!.indexOf(bone) * 3; return [this.d.rest![i]!, this.d.rest![i + 1]!, this.d.rest![i + 2]!]; }
  /** Der Bauplan zeichnet am alten Skelett; danach zieht jeder Punkt mit seinen Knochen um. Hier geht es den Weg vorab zurück. */
  home(p: V3, hold: [string, number][]): Placed {
    const out: V3 = [...p], flat: (string | number)[] = [];
    for (const [b, k] of hold) { flat.push(b, k); const s = this.shift.get(b); if (s) for (let e = 0; e < 3; e++) out[e]! += s[e]! * k; }
    return { p: out, hold: flat };
  }

  /** Arm und Bein: Rohr um den Knochen */
  tube(limb: 'fore' | 'thigh' | 'shin', side: 1 | -1): Seat {
    const outer = this.shell(limb, side), under = limb === 'shin' && this.build.skirt, shell = under ? this.shell('bare', side) : outer;
    const [from, to, nominal] = LONG[limb], a = this.rest(from), b = this.rest(to), long = hypot3(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / nominal, skin = SKIN[limb], half = limb !== 'fore' ? 0.004 - shell.o[0] : -Infinity, foot = limb === 'shin' ? this.foot(side) : null, apron = limb === 'thigh' ? this.build.apron ?? 0 : 0;
    const place: Place = (p) => {
      const y = p[1] * long, r = hypot3(p[0], p[2], 0), was = skin(p[1]), lap = apron && p[2] > 0 ? ease((apron + 0.03 - (shell.o[0] + p[0] * 1.2)) / 0.03) : 0, gap = (r - was) * (1 - 0.9 * lap), s = shell.spot(p[0], y, p[2]), cloth = under ? outer.exact(p[0], y, p[2]) : 0;
      let far = rise(s.r + (s.soft - s.r) * ease((gap - NEAR) / (WIDE - NEAR)), r, was, gap), hold = shell;
      if (under && y + shell.o[1] > under.hem) { far = Math.min(far, Math.max(0.02, cloth - 0.025)); hold = outer; } // Unter dem Rock kommt nichts durch den Stoff, es geht mit ihm
      const k = r > 1e-5 ? far / r : 0, leg: V3 = [Math.max(half, p[0] * k), y, p[2] * k], t = foot ? ease((FOOT.top + FOOT.blend - p[1]) / (2 * FOOT.blend)) : 0;
      if (!t) return this.home(shell.toRest(leg), hold.hold(p[0], y, p[2]));
      const shoe = foot!(p, long), mixed = leg.map((v, e) => v + (shoe[e]! - v) * t) as V3; mixed[1] = Math.max(0.003 - shell.o[1], mixed[1]);
      const toe = ease((mixed[2] - 0.07) / 0.06); return this.home(shell.toRest(mixed), t > 0.5 ? [[side > 0 ? 'footL' : 'footR', 1 - toe], [side > 0 ? 'toeL' : 'toeR', toe]] : hold.hold(p[0], y, p[2]));
    };
    return () => place;
  }
  /** Schuh: Kasten des Fußes auf Kasten des Fußes */
  private foot(side: 1 | -1): (p: V3, long: number) => V3 {
    const { d } = this, shell = this.shell('shin', side), own = ['foot', 'toe'].map((n) => d.bones!.indexOf(n + (side > 0 ? 'L' : 'R'))), low = Math.min(0.09, this.rest('footL')[1] * 0.8), box = [9, -9, 9, -9] as [number, number, number, number];
    for (const v of new Set(d.lists[1])) { let w = 0; for (let k = 0; k < 4; k++) if (own.includes(d.skinIndex[v * 4 + k]!)) w += d.skinWeight[v * 4 + k]!; if (w < 0.6 || d.position[v * 3 + 1]! > low || (this.build.skirt && d.position[v * 3 + 1]! > 0.06)) continue; const [x, , z] = shell.toLocal(d.position[v * 3]!, d.position[v * 3 + 1]!, d.position[v * 3 + 2]!); box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z); }
    const mid = (box[0] + box[1]) / 2, wide = ((box[1] - box[0]) / 2 + AIR) / FOOT.x, z0 = box[2] - AIR, z1 = box[3] + AIR, ground = 0.003 - shell.o[1];
    return (p, long) => [mid + p[0] * wide, ground + ((p[1] - FOOT.sole) / (FOOT.top - FOOT.sole)) * (FOOT.top * long - ground), z0 + ((p[2] - FOOT.z0) / (FOOT.z1 - FOOT.z0)) * (z1 - z0)];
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
      if (limb === 'shoulder') out[0] = Math.max(-0.07, out[0]!); // zum Hals hin endet es im Körper
      return this.home(shell.toRest(out), shell.hold(...at));
    };
    return () => place;
  }
  /** Brustzier: Die Bildebene des Stücks legt sich um den Rumpf, +z zeigt nach außen */
  front(size: number): Seat {
    const shell = this.shell('trunk'), y0 = this.build.chestY, wide = shell.exact(0, y0, 1);
    return () => (p) => {
      const y = y0 + p[1] * size, a = clamp((p[0] * size) / wide, -1.35, 1.35), s = shell.spot(Math.sin(a), y, Math.cos(a)), r = s.r + AIR + (p[2] > 0 ? p[2] * size : p[2] * 0.3);
      return this.home(shell.toRest([Math.sin(a) * r, y, Math.cos(a) * r]), shell.hold(Math.sin(a), y, Math.cos(a)));
    };
  }
  /** Starr an einer Stelle der Oberfläche: rückt so weit heraus, dass kein Punkt im Körper steckt, und liegt dort an */
  pin(o: Pin): Seat {
    const shell = this.shell(o.limb, o.side ?? 1), [ax, , az] = shell.axes, dx = Math.sin(o.angle), dz = Math.cos(o.angle), hold: [string, number][] = o.on ? [[o.on, 1]] : shell.hold(dx * ax, o.y, dz * az), turned = turner(o), air = AIR + (o.off ?? 0);
    const skin = (x: number, y: number, z: number) => { const r = hypot3(x / ax, z / az, 0); return shell.spot(x, y, z).r / (r || 1) * hypot3(x, z, 0); }; // gemessene Entfernung von der Achse
    return (points) => {
      const local = points.map(turned); let out = 0;
      for (let round = 0; round < 6; round++) { let more = 0; for (const [x, y, z] of local) { const px = x + dx * out, pz = z + dz * out; if (px * dx + pz * dz < 0.02) { more = Math.max(more, 0.03); continue; } more = Math.max(more, skin(px, y + o.y, pz) + air - hypot3(px, pz, 0)); } if (more < 0.002) break; out += more; }
      return (p) => { const [x, y, z] = turned(p); return this.home(shell.toRest([x + dx * out, y + o.y, z + dz * out]), hold); };
    };
  }
  /** Schwebt neben der Figur: Lage zum Brustknochen */
  float(at: V3, o: Pick<Pin, 'k' | 'turn' | 'lean'>): Seat { const c = this.rest('chest'), turned = turner(o); return () => (p) => { const q = turned(p); return this.home([q[0] + at[0] + c[0], q[1] + at[1] + c[1], q[2] + at[2] + c[2]], [['chest', 1]]); }; }
}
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
