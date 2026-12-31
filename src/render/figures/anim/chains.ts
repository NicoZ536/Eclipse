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
import { B, type ChainDef, type Rig } from '../core/rig';
import { PLAIN, RULES, type ClothRule } from '../../../sim/rules';

interface Sim {
  def: ChainDef; n: number; len: Float64Array;
  /** Ruhelage relativ zum Elternknochen */ rest: Float64Array; /** Ruherichtung je Glied (Länge 1) */ dir: Float64Array;
  /** Punkte im Raum des Elternknochens nach dem vorletzten und dem letzten Schritt, dazu ihr Tempo in Metern je Schritt */ l0: Float64Array; l1: Float64Array; v: Float64Array;
  /** Elternknochen → Welt: drei Achsen und Ursprung, dahinter seine Außenrichtung im Weltraum. Jetzt, in diesem und im vorigen Bild, im vorigen Schritt */ m: Float64Array; is: Float64Array; was: Float64Array; at: Float64Array; /** Außenrichtung, dieselben Zahlen wie in m */ d: Float64Array;
  /** Weltpunkte: im laufenden Schritt und zum Zeigen */ x: Float64Array; r: Float64Array; /** Nachgiebigkeit je Punkt: sinkt, solange Körper und Längen gegeneinander ziehen, und erholt sich danach */ soft: Float64Array; /** zuletzt gezeigte Punkte im Raum des Elternknochens */ seen: Float64Array; /** Tempo der Ruhepunkte in der Welt: gemessen und geglättet (m/s) */ go: Float64Array; air: Float64Array; /** dasselbe im vorigen Schritt */ late: Float64Array; /** Weg des Punkts im laufenden Schritt, bevor Stöße und Längen ihn ändern (m) */ pace: Float64Array;
  /** Rückstellung und Dämpfung je Schritt, Anteil von Trägheit und Fahrtwind */ pull: number; /** zusätzliche Dämpfung im Liegen: Dort trägt der Boden den Stoff, er schwingt nicht */ damp: number; /** Anteil der Nachgiebigkeit nach einer Umkehr */ back: number; calm: number; drift: number; /** so weit darf jeder Punkt gegenüber der Ruhelage zum Körper hin (negativ, m): ein kleiner Winkel, aber nie über die Mitte des Elternknochens hinaus */ low: Float64Array;
  /** so aufrecht steht der Elternknochen 0..1 */ stand: number; /** so sehr ruht der Saum auf dem Boden 0..1 */ rests: number; /** liegt auf anderen Bahnen (Robe, Umhang) */ top: boolean; /** Haar über dem Umhang */ over: boolean; /** Umhang */ cape: boolean; /** Zahlen aus der Beschreibung, griffbereit */ pad: number; near: boolean; collide: boolean; tame: number; /** Phase von Welle und Wind je Punkt, viermal Sinus und Kosinus: Seitenlage und Nummer verschieben sie. Mit dem Takt der Figur (`beat`) genügen so zwei Produkte je Schwingung */ phase: Float64Array;
  /** Ruheabstand zum seitlichen Nachbarn bei gleichem Elternknochen */ gap: Float64Array | null; /** Haar: folgt der Nähe der Kamera */ hair: boolean; /** liegt still, solange es zu klein im Bild ist; `woke`: gerade wieder aufgewacht */ still: boolean; woke: boolean;
}
/** Kollisionskörper: Kapsel zwischen zwei Knochen */
export interface Capsule { a: number; b: number; r: number; /** Stab in der Hand `a` statt Körper: So weit ragt er hinter sie (m). Nur Umhänge weichen ihm aus */ tail?: number }
/** Rumpf und Beine eines Zweibeiners; `boot`: Halbmesser der Stiefel, wenn ein Umhang bis in die Bahn der Füße reicht */
export const bipedCaps = (rig: Rig, boot = 0): Capsule[] => { const b = rig.body, k = b.shW / 0.205; return [{ a: B.hips, b: B.chest, r: 0.12 * k }, { a: B.chest, b: B.neck, r: 0.13 * k }, { a: B.legL, b: B.shinL, r: 0.1 }, { a: B.legR, b: B.shinR, r: 0.1 }, { a: B.shinL, b: B.footL, r: 0.065 }, { a: B.shinR, b: B.footR, r: 0.065 }, ...(boot ? [{ a: B.footL, b: B.toeL, r: boot }, { a: B.footR, b: B.toeR, r: boot }] : [])]; };

const inv = new THREE.Matrix4(), AIM = new THREE.Vector3(), LID = new Float64Array(3);
/** Glieder des Umhangs unter dem Haar, siehe `lie`: Anfang, Weg, Länge im Quadrat */ const EDGES = new Float64Array(192), /** … und wie weit der Umhang dort zur Seite reicht: kleinste und größte Querlage je Gelenk */ BREADTH = new Float64Array(64);
/** Querlage und Tiefe der Punkte einer Kette, siehe `lay`. Einmal vorgerechnet gelten sie für alle Hindernisse, bis `hold` die Kette ändert */ const BEHIND = new Float64Array(3), FLAT = new Float64Array(96), DEEP = new Float64Array(96);
/** Dazu ihre kleinste Tiefe mit und ohne Aufhängung, tiefste und höchste Querlage */ const SPAN = new Float64Array(4), /** Hindernisse für `raise`: gewünschte Tiefe und Querlage des Punkts, siehe `knob` */ KNOBS = new Float64Array(256);
/** Rechenschritt in Sekunden; so viele holt ein Bild höchstens nach, danach geht der Stoff kurz langsamer */
const H = 1 / 60, MOST = 8;
/** Fahrtwind: höchste Beschleunigung (m/s²) und Glättung je Schritt */ const GUST = 50, SOFT = 1 - Math.exp(-H * 40);
/** So viel breiter als hoch wölbt sich ein Bein oder Rumpf unter dem Stoff: Auch die Bahnen daneben weichen aus */ const WIDE = 2.3;
/** Am Rand steigt der Hügel gerade an statt senkrecht (Anteil der Wölbung): Sonst kippte Stoff, der dort aufliegt, immer wieder darüber und zitterte */ const RIM = 0.6, RIM_ROOT = Math.sqrt(RIM);
/** So schnell darf ein Punkt am Körper höchstens wandern (m/s, Modellmaß). Beine sind langsamer; schneller ist nur Stoff, der von einem Bein abrutscht – das soll er sichtbar tun, nicht springen */ const SLIP = 6.5, /** … und so viel schneller, wenn ihn ein zurücktretender Fuß nach außen stößt: Sonst bliebe er hinter der Ferse zurück und sie stünde hindurch */ KICK = 3;
/** Wehen: Im Fahrtwind läuft eine Welle den Stoff hinab und hebt ihn nach außen (Beschleunigung je m/s, bis zu diesem Tempo); an Roben, die schon die Beine bewegen, schwächer */ const WAVE = 3.4, WAVE_ROBE = 1.2, WAVE_TOP = 7;
/** So schnell klingt der Flug des Umhangs ab (1/s) */ const FLIGHT_FADE = 6;
/** Umhang und Haar schleppen in der Drehung nach: Zuschlag auf den seitlichen Fahrtwind */ const TRAIL = 2;
/** Unter einem Rückenteil gibt die Grenze so schnell nach (m je m) */ const FLARE = 1.5;
/** Ragt ein Stab nach hinten unter den Umhang, hebt er ihn: Abstand des Stoffs vom Stab, volle und größte Breite der Beule, Abstand der Messpunkte (m) */ const ROD = 0.085, BUMP_FULL = 0.12, BUMP_WIDE = 0.34, ROD_STEP = 0.11;
/** Weiter neben dem Umhang als das (m) liegt kein Haar mehr auf ihm: Schwingt er zur Seite weg, fällt es, statt sich über leerer Luft aufzustellen */ const BESIDE = 0.12;
/** Abstand einer Stofflage zur darunter (m) */ const LAYER = 0.06;
/** Dämpfungsmaß der Rückstellung: Tuch schwingt fast ungebremst aus, den Rest nimmt ihm die Luft */ const LIMP = 0.15, SWING = 0.3;
/** Von der Formkraft des Schnitts bleibt so viel: Tuch hängt an seinem Gewicht, nicht an einer Feder. Roben halten ihre Glocke etwas fester */ const LOOSE = 0.6, LOOSE_ROBE = 0.7, /** … aber nie weniger als das: Noch lockerer Stoff knüllt sich */ SLACK = 0.011;
/** Trägheit: Der Stoff macht keine Tempoänderung des Körpers von selbst mit, die Aufhängung muss ihn ziehen. Höchste Beschleunigung daraus (m/s²) */ const JOLT = 400;
/** Kehrt ein Punkt um, behält er diesen Anteil seiner Nachgiebigkeit: Ein Schwung verliert dabei kaum etwas, ein Zittern stirbt nach wenigen Schritten. Roben klemmen beim Knien zwischen Bein und Boden und beruhigen sich darum schneller */ const BACK = 0.85, BACK_ROBE = 0.5;
/** Reibung am Boden, solange die Figur steht: Anteil des Tempos je Schritt */ const RUB = 0.3, /** … und höchstes Tempo, mit dem er nachrutscht (m/s) */ CREEP = 0.6;
/** Haar aus der Ferne: So viel bleibt von Trägheit und Fahrtwind, so viel fester hält es seine Form */ const FAR_FLOW = 0.35, FAR_HOLD = 2.2;
/** Ausschlag der Brise an den Spitzen, ganz nah (m), und ab welcher Nähe sich die Bewegung ganz zeigt */ const BREEZE = 0.016, SHOW = 0.15;
/** So groß muss ein Meter im Bild sein (Bildpunkte), damit sich Haar überhaupt regt; bei der achtfachen Größe fällt es ganz frei */ const HAIR_FROM = 18;
/** Nähe 0..1 aus der Größe im Bild; ohne Bild (Werkzeuge, Tests) gilt ganz nah */
export const hairNear = (size: number): number => (size > 0 ? Math.min(1, Math.max(0, Math.log2(size / HAIR_FROM) / 3)) : 1);
/** Punkt p (Versatz i) mit den Matrixelementen e nach out (Versatz k) */
function put(e: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array, k: number) { out[k] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!; out[k + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!; out[k + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!; }

/** Zwischen zwei Lagen: Anteil f von b */
function between(a: Float64Array, b: Float64Array, f: number, out: Float64Array) { if (f > 0.9999) out.set(b); else for (let i = 0; i < b.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * f; }
/** Achse k im Bogen statt auf der Sehne drehen: Sonst wäre jede Drehung zwischen zwei Bildern ein Vieleck, das am Stoff ruckt */
function arc(a: Float64Array, b: Float64Array, f: number, out: Float64Array, k: number) {
  const ax = a[k]!, ay = a[k + 1]!, az = a[k + 2]!, bx = b[k]!, by = b[k + 1]!, bz = b[k + 2]!, A = Math.sqrt(ax * ax + ay * ay + az * az), B = Math.sqrt(bx * bx + by * by + bz * bz), w = Math.acos(Math.min(1, Math.max(-1, (ax * bx + ay * by + az * bz) / (A * B || 1)))); if (w < 1e-3 || w > 3) return;
  const L = (A + (B - A) * f) / Math.sin(w), p = (L * Math.sin(w * (1 - f))) / A, q = (L * Math.sin(w * f)) / B; out[k] = ax * p + bx * q; out[k + 1] = ay * p + by * q; out[k + 2] = az * p + bz * q;
}

/** Schwingungen: Welle, zweite Welle, Wind, zweiter Wind (rad/s) */ const BEATS = [8.3, 12.7, 1.7, 3.1], /** Auf und Ab der Brise */ LULL = 0.43;
function phases(n: number, across: number, first: number): Float64Array { const f = new Float64Array(n * 8 + 8); for (let i = 1; i <= n; i++) [across - i * 1.1, -i * 1.7 - across * 1.6, first * 0.7 + i * 0.8, i].forEach((a, k) => { f[i * 8 + k * 2] = Math.sin(a); f[i * 8 + k * 2 + 1] = Math.cos(a); }); return f; }

export class ChainSim {
  /** Steifigkeit, Dämpfung, Schwere und Wind aus dem Inhaltspaket; neutral, wenn nichts gesetzt ist. In `cut` stehen dieselben vier Zahlen: Aus dem gemeinsamen Objekt gelesen, verwarf V8 die übersetzte Rechnung immer wieder, und der Stoff kostete das Zehnfache */
  private rule: Readonly<ClothRule> = PLAIN; private cut = new Float64Array([PLAIN.stiff, PLAIN.damping, PLAIN.gravity, PLAIN.wind]);
  get tune() { return this.rule; } set tune(r: Readonly<ClothRule>) { if (r === this.rule) return; this.rule = r; this.cut[0] = r.stiff; this.cut[1] = r.damping; this.cut[2] = r.gravity; this.cut[3] = r.wind; }
  private sims: Sim[]; private fresh = true; private lx = 0; private ly = 0; private lz = 0; wind = 0; private t = Math.random() * 20; /** Sinus und Kosinus jeder Schwingung in diesem Schritt */ private beat = new Float64Array(8); private lull = 0; private solid: boolean; /** Robenbahnen am Rücken, auf denen andere Bahnen aufliegen */ private under: Sim[] = []; /** Umhänge, auf denen langes Haar aufliegt */ private capes: Sim[] = []; /** seit dem letzten Schritt vergangen */ private acc = 0;
  /** Anfang und Achse aller Kapseln im Weltraum: jetzt, in diesem und im vorigen Bild */ private capsAt: Float64Array; private capsIs: Float64Array; private capsWas: Float64Array;
  /** Lagen aller Ketten hintereinander, je 15 Zahlen: So genügt ein Kopieraufruf je Figur */ private mAt: Float64Array; private mIs: Float64Array; private mWas: Float64Array;
  /** Kapseln des Körpers; dahinter steht höchstens ein Stab */ private bodies: number; /** die erste Kapsel ist der Rumpf */ private seated = false;
  constructor(private S: BoneState, defs: ChainDef[], private caps: Capsule[], /** Held, Begleiter, Bewohner: Wer fällt, dessen Stoff legt sich schlaff auf den Boden. Gegnern hält der Schnitt ihn in Form */ private limp = true) {
    this.bodies = caps.filter((c) => !c.tail).length;
    const all = () => new Float64Array(defs.length * 15), mAt = (this.mAt = all()), mIs = (this.mIs = all()), mWas = (this.mWas = all());
    this.sims = defs.map((def, at) => {
      const n = def.count, p = S.rest[def.parent]!, pt = Array.from({ length: n + 1 }, (_, i) => (i < n ? S.rest[def.first + i]! : new THREE.Vector3(...def.tip))), k = n * 3 + 3, F = () => new Float64Array(k), rest = F(), dir = new Float64Array(n * 3), len = new Float64Array(n), low = new Float64Array(n + 1), v = new THREE.Vector3();
      pt.forEach((q, i) => { v.copy(q).sub(p).toArray(rest, i * 3); if (i < n) { v.copy(pt[i + 1]!).sub(q).normalize().toArray(dir, i * 3); len[i] = q.distanceTo(pt[i + 1]!); } });
      if (def.radial) { const [a, b, c] = def.radial, l = Math.hypot(a, b, c) || 1; for (let i = 1, way = 0; i <= n; i++) { way += len[i - 1]!; low[i] = Math.min(0, Math.max(-(def.sag ?? (def.parent === 0 ? 0.2 : 0.3)) * way, 0.03 - (rest[i * 3]! * a + rest[i * 3 + 1]! * b + rest[i * 3 + 2]! * c) / l)); } }
      const free = def.stiff < 0.01, robe = def.parent === 0, pull = def.stiff * (free ? 1 : robe ? LOOSE_ROBE : Math.min(1, Math.max(LOOSE, SLACK / def.stiff))), calm = Math.exp(-(free ? Math.max(def.drag * H, 2 * SWING * Math.sqrt(pull)) : 2 * LIMP * Math.sqrt(pull)));
      const row = (f: Float64Array) => f.subarray(at * 15, at * 15 + 15), m = row(mAt); return { def, pad: def.pad, near: !!def.radial, collide: def.collide, tame: def.lift ? Math.cos(def.lift) : 0, phase: phases(n, rest[0]! * 3.2 + def.first * 0.02, def.first), n, len, low, rest, dir, l0: F(), l1: F(), v: F(), m, d: m.subarray(12), is: row(mIs), was: row(mWas), at: new Float64Array(15), x: F(), r: F(), seen: F(), go: F(), air: F(), late: F(), damp: 1, back: robe ? BACK_ROBE : BACK, pace: new Float64Array(n + 1), soft: new Float64Array(n + 1).fill(1), pull, calm, drift: def.drag * H * H, gap: null, stand: 1, rests: 0, top: false, over: false, cape: false, hair: !!def.hair, still: false, woke: false };
    });
    for (const s of this.sims) { const o = this.sims[s.def.side]; if (o && o.def.parent === s.def.parent) s.gap = Float64Array.from({ length: Math.min(s.n, o.n) + 1 }, (_, i) => Math.hypot(s.rest[i * 3]! - o.rest[i * 3]!, s.rest[i * 3 + 1]! - o.rest[i * 3 + 1]!, s.rest[i * 3 + 2]! - o.rest[i * 3 + 2]!)); }
    const low = Math.max(-9, ...this.sims.filter((s) => s.def.parent === 0 && s.def.collide && (s.def.radial?.[2] ?? 0) < -0.2).map((s) => { this.under.push(s); return S.rest[s.def.first]!.y; }));
    if (this.under.length) for (const s of this.sims) s.top = s.def.parent !== 0 && !!s.def.collide && (s.def.radial?.[2] ?? 0) < -0.5 && s.def.tip[1] < low - 0.1;
    // Langes Haar fällt über den Umhang: Der steht nach unten hin immer weiter ab, das Haar hängt lotrecht und stieße sonst mit den Spitzen hindurch
    const back = (s: Sim) => s.def.parent !== 0 && !!s.def.collide && (s.def.radial?.[2] ?? 0) < -0.5; this.capes = this.sims.filter((s) => (s.cape = back(s) && !s.hair)); this.seated = caps[0]?.a === B.hips && caps[0].b === B.chest; if (this.capes.length) { this.folds = Math.min(...this.capes.map((o) => o.n)); this.line = new Float64Array(this.folds * 3 + 3); }
    if (this.capes.length) for (const s of this.sims) if (s.hair && back(s) && this.capes.some((o) => s.def.tip[1] < S.rest[o.def.first]!.y - 0.2)) { s.top = true; s.over = true; }
    for (const s of this.sims) if (s.def.lid) this.lids.set(s, new Float64Array(8));
    this.solid = defs.some((d) => d.collide); this.hairy = defs.some((d) => d.hair); this.capsAt = new Float64Array(caps.length * 6); this.capsIs = this.capsAt.slice(); this.capsWas = this.capsAt.slice();
  }
  /** Maßstab der Figur und Höhe des Bodens in diesem Bild */ private scale = 1; private floor = 0; /** Dauer des Bildes und Anteil des laufenden Schritts */ private dt = 0; private part = 0;
  /** Matrixelemente der Figur in diesem Bild */ private world: ArrayLike<number> = inv.elements;
  reset() { this.fresh = true; }
  /** Ebenen getragener Rückenteile im Weltraum: Richtung nach außen und Abstand, dazu die Hochachse der Brust und die Höhe, unter der die Grenze nachgibt */ private lids = new Map<Sim, Float64Array>();
  private placeLids(e: ArrayLike<number>) {
    for (const [s, f] of this.lids) {
      const { at, slope, down } = s.def.lid!, q = this.S.q[B.chest]!, p = this.S.p[B.chest]!, k = this.S.s[B.chest]! * this.scale, turn = (x: number, y: number, z: number, to: number) => { AIM.set(x, y, z).normalize().applyQuaternion(q); const a = e[0]! * AIM.x + e[4]! * AIM.y + e[8]! * AIM.z, b = e[1]! * AIM.x + e[5]! * AIM.y + e[9]! * AIM.z, c = e[2]! * AIM.x + e[6]! * AIM.y + e[10]! * AIM.z, l = Math.sqrt(a * a + b * b + c * c) || 1; f[to] = a / l; f[to + 1] = b / l; f[to + 2] = c / l; };
      turn(0, slope, -1, 0); turn(0, 1, 0, 4); put(e, p.x, p.y, p.z, LID, 0);
      f[3] = f[0]! * LID[0]! + f[1]! * LID[1]! + f[2]! * LID[2]! + (at / Math.sqrt(1 + slope * slope)) * k; f[7] = f[4]! * LID[0]! + f[5]! * LID[1]! + f[6]! * LID[2]! - down * k;
    }
  }
  /** Nähe der Kamera, 0..1: gewünscht und weich nachgeführt */ private want = 1; private near = -1; private hairy: boolean;
  /** Größe eines Meters im Bild (Bildpunkte): Nah fällt das Haar frei und fängt die Brise, fern hält es seine Form, ganz fern ruht es */
  view(size: number) { this.want = hairNear(size); }
  /** Haar, das zu klein im Bild ist, rechnet nicht mit; vorher ist seine Bewegung schon weich ausgeblendet */
  private rouse(dt: number) {
    if (this.near < 0) this.near = this.want; else this.near += (this.want - this.near) * (1 - Math.exp(-dt * 5));
    if (this.want === 0 && this.near < 0.004) this.near = 0; const still = this.near === 0;
    for (const s of this.sims) {
      if (!s.hair) continue;
      if (s.still && !still) { s.l0.set(s.rest); s.l1.set(s.rest); s.seen.set(s.rest); s.v.fill(0); s.soft.fill(1); s.at.set(s.m); s.woke = true; }
      s.still = still;
    }
  }
  /** Zieht die gezeigten Punkte zur Ruhelage am Elternknochen; w ist der Anteil, der von der gerechneten Lage bleibt */
  private calmed(s: Sim, w: number) {
    const { r, rest, m, n } = s;
    for (let j = 0; j <= n * 3; j += 3) for (let k = 0; k < 3; k++) { const a = m[k]! * rest[j]! + m[k + 3]! * rest[j + 1]! + m[k + 6]! * rest[j + 2]! + m[k + 9]!; r[j + k] = w ? a + (r[j + k]! - a) * w : a; }
  }
  /** Lage des Elternknochens einer Kette und ihre Außenrichtung im Weltraum */
  private place(s: Sim, e: ArrayLike<number>, twin: Sim | null) {
    if (twin) { const m = s.m, o = twin.m; for (let j = 0; j < 12; j++) m[j] = o[j]!; this.face(s); return; } // Bahnen einer Robe hängen am selben Knochen
    const S = this.S, k = s.def.parent, q = S.q[k]!, p = S.p[k]!, sc = S.s[k]!, m = s.m, x = q.x, y = q.y, z = q.z, w = q.w;
    const a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w), f = 1 - 2 * (x * x + z * z), g = 2 * (y * z + x * w), h = 2 * (x * z + y * w), i = 2 * (y * z - x * w), l = 1 - 2 * (x * x + y * y);
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!;
    m[0] = e0 * a + e4 * b + e8 * c; m[1] = e1 * a + e5 * b + e9 * c; m[2] = e2 * a + e6 * b + e10 * c; m[3] = e0 * d + e4 * f + e8 * g; m[4] = e1 * d + e5 * f + e9 * g; m[5] = e2 * d + e6 * f + e10 * g; m[6] = e0 * h + e4 * i + e8 * l; m[7] = e1 * h + e5 * i + e9 * l; m[8] = e2 * h + e6 * i + e10 * l; put(e, p.x, p.y, p.z, m, 9); if (sc !== 1) for (let j = 0; j < 9; j++) m[j]! *= sc; this.face(s);
  }
  /** Außenrichtung im Weltraum */
  private face(s: Sim) {
    const m = s.m, r = s.def.radial, body = s.def.onto; if (r && body !== undefined) { // vom Körper aus, auf dem die Kette liegt
      const o = AIM.set(r[0], r[1], r[2]).applyQuaternion(this.S.q[body]!), e = this.world, x = e[0]! * o.x + e[4]! * o.y + e[8]! * o.z, y = e[1]! * o.x + e[5]! * o.y + e[9]! * o.z, z = e[2]! * o.x + e[6]! * o.y + e[10]! * o.z, n = Math.sqrt(x * x + y * y + z * z) || 1; m[12] = x / n; m[13] = y / n; m[14] = z / n;
    } else if (r) { const rx = r[0], ry = r[1], rz = r[2], u = m[0]! * rx + m[3]! * ry + m[6]! * rz, v = m[1]! * rx + m[4]! * ry + m[7]! * rz, t = m[2]! * rx + m[5]! * ry + m[8]! * rz, n = Math.sqrt(u * u + v * v + t * t) || 1; m[12] = u / n; m[13] = v / n; m[14] = t / n; }
  }
  /** Punkt j (Dreierversatz) aus dem Raum des Elternknochens in die Welt */
  private lead(s: Sim, r: Float64Array, j: number, out: Float64Array) { const m = s.m, x = r[j]!, y = r[j + 1]!, z = r[j + 2]!; out[j] = m[0]! * x + m[3]! * y + m[6]! * z + m[9]!; out[j + 1] = m[1]! * x + m[4]! * y + m[7]! * z + m[10]!; out[j + 2] = m[2]! * x + m[5]! * y + m[8]! * z + m[11]!; }
  /** Ruheabstand zweier Ketten an verschiedenen Knochen (Modellmaß) */
  private apart(s: Sim, o: Sim, j: number, scale: number): number { const a = s.m, b = o.m, r = s.rest, q = o.rest; let l = 0; for (let k = 0; k < 3; k++) { const d = a[k]! * r[j]! + a[k + 3]! * r[j + 1]! + a[k + 6]! * r[j + 2]! + a[k + 9]! - (b[k]! * q[j]! + b[k + 3]! * q[j + 1]! + b[k + 6]! * q[j + 2]! + b[k + 9]!); l += d * d; } return Math.sqrt(l) / scale; }
  step(world: THREE.Matrix4, dt: number, scale: number) {
    const { sims } = this; if (!sims.length) return; const e = world.elements, wx = e[12]!, wy = e[13]!, wz = e[14]!; this.world = e; this.scale = scale; this.dt = dt; this.floor = wy + 0.02; if ((wx - this.lx) ** 2 + (wy - this.ly) ** 2 + (wz - this.lz) ** 2 > 9) this.fresh = true; this.lx = wx; this.ly = wy; this.lz = wz;
    for (let i = 0; i < sims.length; i++) this.place(sims[i]!, e, i && sims[i - 1]!.def.parent === sims[i]!.def.parent ? sims[i - 1]! : null); if (this.solid) this.placeCaps(e); if (this.lids.size) this.placeLids(e); if (this.hairy) this.rouse(dt);
    if (this.fresh) { this.fresh = false; this.acc = 0; for (const s of sims) { s.l0.set(s.rest); s.l1.set(s.rest); s.seen.set(s.rest); s.v.fill(0); s.soft.fill(1); s.go.fill(0); s.air.fill(0); s.late.fill(0); s.at.set(s.m); } this.mWas.set(this.mAt); this.capsWas.set(this.capsAt); }
    else {
      this.acc += dt; const due = Math.floor(this.acc / H + 1e-6); this.acc = Math.max(0, this.acc - due * H);
      if (due) {
        // Jeder Schritt sieht den Körper dort, wo er zu dessen Zeitpunkt war: sonst träfe ein Tempowechsel bei wenigen Bildern auf einen Schlag. Fällt der einzige Schritt genau auf dieses Bild, steht alles schon richtig
        const whole = due === 1 && 1 - this.acc / dt > 0.9999; if (!whole) { this.mIs.set(this.mAt); this.capsIs.set(this.capsAt); }
        for (let i = due - 1; i >= 0; i--) { const f = Math.min(1, Math.max(0, 1 - (this.acc + i * H) / dt)); if (!whole) between(this.mWas, this.mIs, f, this.mAt); for (const s of sims) { if (f < 0.9999) for (let k = 0; k < 9; k += 3) arc(s.was, s.is, f, s.m, k); if (!s.still) this.blow(s); } if (i >= MOST) continue; if (this.solid && !whole) between(this.capsWas, this.capsIs, f, this.capsAt); this.advance(); }
        if (!whole) { this.mAt.set(this.mIs); this.capsAt.set(this.capsIs); }
      }
      this.mWas.set(this.mAt); this.capsWas.set(this.capsAt);
    }
    // Zeigen: zwischen den letzten beiden Schritten überblenden; die Beine bewegen sich auch dazwischen, darum zuletzt noch einmal nach außen schieben und die Längen halten
    this.part = Math.min(1, this.acc / H); const shown = this.near < SHOW ? this.near / SHOW : 1;
    for (const s of sims) { if (s.still) { this.calmed(s, 0); continue; } this.blend(s); this.fit(s, s.r); if (!s.top) this.ease(s, s.r); if (s.hair && shown < 1) this.calmed(s, shown * shown * (3 - 2 * shown)); }
    if (this.under.length) for (const s of sims) if (s.top && !s.over && !s.still) { this.cover(s); this.hold(s, s.r); this.ease(s, s.r); }
    if (this.capes.length) this.sweep(); if (this.capes.length) for (const s of sims) if (s.over && !s.still) { this.cover(s); this.bed(s); this.lie(s); this.hold(s, s.r, this.laid()); if (this.lie(s)) this.hold(s, s.r, this.laid()); this.ease(s, s.r); }
    this.write(world);
  }
  /** Gezeigte Punkte: Anteil k zwischen den letzten beiden Schritten, mit der heutigen Lage des Elternknochens in die Welt */
  private blend(s: Sim) {
    const k = this.part, { r, l0, l1, n, m } = s, a = m[0]!, b = m[1]!, c = m[2]!, d = m[3]!, e = m[4]!, f = m[5]!, g = m[6]!, h = m[7]!, i = m[8]!, u = m[9]!, v = m[10]!, w = m[11]!;
    for (let j = 0, end = n * 3; j <= end; j += 3) { const p = l0[j]!, q = l0[j + 1]!, o = l0[j + 2]!, x = p + (l1[j]! - p) * k, y = q + (l1[j + 1]! - q) * k, z = o + (l1[j + 2]! - o) * k; r[j] = a * x + d * y + g * z + u; r[j + 1] = b * x + e * y + h * z + v; r[j + 2] = c * x + f * y + i * z + w; }
  }
  /** So schnell fliegt der Umhang am Körper (m/s), klingt weich aus: So viel schneller darf das Haar auf ihm wandern, und so weit darf es sich mit ihm aufstellen */ private flight = 0; private hems = new Float64Array(24);
  private laid() { return Math.min(1, Math.max(0, this.flight - 1) / 2); }
  private sweep() {
    const { capes, hems } = this; let way = 0;
    for (let q = 0; q < capes.length; q++) { const { seen, n } = capes[q]!, e = n * 3, h = q * 3, x = seen[e]! - hems[h]!, y = seen[e + 1]! - hems[h + 1]!, z = seen[e + 2]! - hems[h + 2]!; way = Math.max(way, x * x + y * y + z * z); hems[h] = seen[e]!; hems[h + 1] = seen[e + 1]!; hems[h + 2] = seen[e + 2]!; }
    const now = Math.min(30, Math.sqrt(way) / Math.max(this.dt, 1 / 240)); this.flight = Math.max(now, this.flight * Math.exp(-this.dt * FLIGHT_FADE));
  }
  /** Gezeigte Punkte wandern am Körper höchstens mit SLIP */
  private ease(s: Sim, x: Float64Array) {
    const { m, seen, n } = s, q = 1 / (m[0]! * m[0]! + m[1]! * m[1]! + m[2]! * m[2]! || 1), most = (SLIP + (CREEP - SLIP) * s.rests) * Math.max(this.dt, 1 / 240) + (s.over ? this.flight * 3 * this.dt : 0), end = n * 3; let late = false;
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 3; j <= end; j += 3) {
        const cx = x[j]! - m[9]!, cy = x[j + 1]! - m[10]!, cz = x[j + 2]! - m[11]!, lx = (m[0]! * cx + m[1]! * cy + m[2]! * cz) * q, ly = (m[3]! * cx + m[4]! * cy + m[5]! * cz) * q, lz = (m[6]! * cx + m[7]! * cy + m[8]! * cz) * q;
        if (pass) { seen[j] = lx; seen[j + 1] = ly; seen[j + 2] = lz; continue; }
        const ux = lx - seen[j]!, uy = ly - seen[j + 1]!, uz = lz - seen[j + 2]!, l2 = ux * ux + uy * uy + uz * uz, kicked = s.cape && (m[0]! * ux + m[3]! * uy + m[6]! * uz) * m[12]! + (m[1]! * ux + m[4]! * uy + m[7]! * uz) * m[13]! + (m[2]! * ux + m[5]! * uy + m[8]! * uz) * m[14]! > 0, top = kicked ? most * KICK : most; if (l2 <= top * top) { seen[j] = lx; seen[j + 1] = ly; seen[j + 2] = lz; continue; }
        const k = top / Math.sqrt(l2) - 1; late = true; x[j]! += (m[0]! * ux + m[3]! * uy + m[6]! * uz) * k; x[j + 1]! += (m[1]! * ux + m[4]! * uy + m[7]! * uz) * k; x[j + 2]! += (m[2]! * ux + m[5]! * uy + m[8]! * uz) * k;
      }
      if (!late) return; if (!pass) this.hold(s, x, s.over ? this.laid() : 0); // danach gilt für alle die neue Lage
    }
  }
  /** Wie schnell sich die Ruhepunkte seit dem vorigen Schritt durch die Welt bewegt haben: daraus wird der Fahrtwind */
  private blow(s: Sim) {
    const { m, at: was, rest, go, n } = s, k = 1 / H, a = (m[0]! - was[0]!) * k, b = (m[1]! - was[1]!) * k, c = (m[2]! - was[2]!) * k, d = (m[3]! - was[3]!) * k, e = (m[4]! - was[4]!) * k, f = (m[5]! - was[5]!) * k, g = (m[6]! - was[6]!) * k, h = (m[7]! - was[7]!) * k, i = (m[8]! - was[8]!) * k, u = (m[9]! - was[9]!) * k, v = (m[10]! - was[10]!) * k, w = (m[11]! - was[11]!) * k;
    for (let j = 3; j <= n * 3; j += 3) { const x = rest[j]!, y = rest[j + 1]!, z = rest[j + 2]!; go[j] = a * x + d * y + g * z + u; go[j + 1] = b * x + e * y + h * z + v; go[j + 2] = c * x + f * y + i * z + w; } for (let j = 0; j < 15; j++) was[j] = m[j]!; if (s.woke) { s.woke = false; s.air.set(go); s.late.set(go); }
  }
  /** Hinaus aus dem Körper, dann Längen, Boden und Körpergrenze */
  private fit(s: Sim, x: Float64Array) { if (s.collide) this.collide(s, x); if (s.cape) { const rod = this.bodies < this.caps.length; if (!s.collide || !s.near) this.lay(s, x); const kicked = this.seated && this.seat(s, x), held = rod && this.rod(s, x); if (kicked || held) { this.hold(s, x); this.lay(s, x); if (kicked) this.seat(s, x); if (held) this.rod(s, x); /* die Gliedlänge nimmt einen Teil des Hubs zurück */ } } this.hold(s, x); }
  private advance() {
    const { sims } = this; this.t += H; for (let k = 0; k < 4; k++) { const a = this.t * BEATS[k]!; this.beat[k * 2] = Math.sin(a); this.beat[k * 2 + 1] = Math.cos(a); } this.lull = Math.sin(this.t * LULL);
    for (const s of sims) if (!s.still) this.swing(s); for (const s of sims) if (!s.still) this.tie(s);
    for (const s of sims) if (!s.still) { this.fit(s, s.x); this.settle(s); }
  }
  /** Schwere, Wind, Fahrtwind und Rückstellung */
  private swing(s: Sim) {
    const { n, def, m, rest, l1, v, x, go, air, late, pace } = s, { wind, beat: T } = this, near = s.hair ? this.near : 1, flow = FAR_FLOW + (1 - FAR_FLOW) * near, pull = Math.min(1, s.pull * (FAR_HOLD + (1 - FAR_HOLD) * near) * this.cut[0]!), drift = s.drift * flow * this.cut[3]!, F = s.phase, dx = m[12]!, dy = m[13]!, dz = m[14]!, fall = def.gravity * this.cut[2]! * RULES.gravity * H * H, most = GUST * H * H; this.lead(s, rest, 0, x);
    // Aufrecht hält der Schnitt den Stoff in Form; liegt oder rollt die Figur, zählt fast nur noch die Schwere
    const up = Math.min(1, Math.max(0, m[4]! / (Math.sqrt(m[3]! * m[3]! + m[4]! * m[4]! + m[5]! * m[5]!) || 1) / 0.6)), stand = up * up * (3 - 2 * up), form = pull * (this.limp ? 0.02 + 0.98 * stand : 0.12 + 0.88 * stand), tang = def.radial ? (def.radial[2] <= -1 ? 0.06 : 0.4) * (this.limp ? stand : 1) /* auf der Seite liegend wäre seitlich senkrecht: Der Umhang stünde wie ein Brett */ : 0, wave = def.radial ? (def.parent === 0 ? WAVE_ROBE : WAVE) * H * H : 0, gust = wind * this.cut[3]! * H * H, waft = s.hair ? BREEZE * near * near * (0.7 + 0.3 * this.lull) : 0, trail = def.radial && def.parent !== 0 ? TRAIL : 0;
    s.damp = this.limp ? 0.84 + 0.16 * up : 0.72 + 0.28 * up; s.stand = stand;
    for (let i = 1, j = 3, o = 8; i <= n; i++, j += 3, o += 8) {
      const rx = rest[j]!, ry = rest[j + 1]!, rz = rest[j + 2]!, ax = m[0]! * rx + m[3]! * ry + m[6]! * rz + m[9]!, ay = m[1]! * rx + m[4]! * ry + m[7]! * rz + m[10]!, az = m[2]! * rx + m[5]! * ry + m[8]! * rz + m[11]!; this.lead(s, l1, j, x); const ox = x[j]!, oy = x[j + 1]!, oz = x[j + 2]!;
      air[j]! += (go[j]! - air[j]!) * SOFT; air[j + 1]! += (go[j + 1]! - air[j + 1]!) * SOFT; air[j + 2]! += (go[j + 2]! - air[j + 2]!) * SOFT; let fx = -air[j]! * drift, fy = -air[j + 1]! * drift, fz = -air[j + 2]! * drift; if (trail) { const q = fx * dx + fz * dz; fx += (fx - dx * q) * trail; fz += (fz - dz * q) * trail; } const f = Math.sqrt(fx * fx + fy * fy + fz * fz); if (f > most) { const q = most / f; fx *= q; fy *= q; fz *= q; }
      { // Trägheit: gegen die Tempoänderung des Ruhepunkts; auf und ab halb so stark, sonst hüpft der Saum mit jedem Schritt
        const ix = go[j]! - late[j]!, iy = go[j + 1]! - late[j + 1]!, iz = go[j + 2]! - late[j + 2]!; late[j] = go[j]!; late[j + 1] = go[j + 1]!; late[j + 2] = go[j + 2]!;
        const l = Math.sqrt(ix * ix + iy * iy + iz * iz), q = -H * flow * Math.min(1, (JOLT * H) / (l || 1)); fx += ix * q; fy += iy * q * 0.5; fz += iz * q;
      }
      if (wave) { const pass = Math.min(WAVE_TOP, Math.sqrt(air[j]! * air[j]! + air[j + 2]! * air[j + 2]!)), q = pass * wave * (0.5 + 0.8 * (T[0]! * F[o + 1]! + T[1]! * F[o]!) + 0.45 * (T[2]! * F[o + 3]! + T[3]! * F[o + 2]!)) * (i / n) * flow; fx += dx * q; fy += dy * q; fz += dz * q; }
      const vx = v[j]!, vy = v[j + 1]!, vz = v[j + 2]!, k = form * (1 - (0.35 * (i - 1)) / n), g = gust || waft ? ((T[4]! * F[o + 5]! + T[5]! * F[o + 4]!) * 0.6 + (T[6]! * F[o + 7]! + T[7]! * F[o + 6]!) * 0.3) * (gust + (waft * k * i) / n) : 0;
      let px = x[j]! + m[0]! * vx + m[3]! * vy + m[6]! * vz + fx + g, py = x[j + 1]! + m[1]! * vx + m[4]! * vy + m[7]! * vz + fy - fall, pz = x[j + 2]! + m[2]! * vx + m[5]! * vy + m[8]! * vz + fz + g * 0.6; px += (ax - px) * k; py += (ay - py) * k; pz += (az - pz) * k;
      if (tang) { const q = (px - ax) * dx + (py - ay) * dy + (pz - az) * dz; px -= (px - ax - dx * q) * tang; pz -= (pz - az - dz * q) * tang; } // Bahnen wandern nicht seitlich aus
      x[j] = px; x[j + 1] = py; x[j + 2] = pz; pace[i] = Math.sqrt((px - ox) ** 2 + (py - oy) ** 2 + (pz - oz) ** 2);
    }
  }
  /**
   * Gliedlängen genau halten, von der Aufhängung zur Spitze; dabei hängt kein Punkt weiter zum Körper hin als erlaubt: Fehlt es nach außen, wird das Glied bei gleicher Länge nach außen gedreht.
   * Ebenso legt sich ein Glied, das in den Boden ragte, flach auf ihn. Die Körpergrenze geht vor: In der Rolle taucht der Umhang lieber kurz unter den Boden, als durch den Leib gedrückt zu werden.
   */
  private hold(s: Sim, x: Float64Array, /** aufgelegtes Haar darf so flach liegen wie der fliegende Umhang unter ihm (0..1) */ laid = 0) {
    const scale = this.scale * this.S.s[s.def.parent]!, floor = this.floor, { n, len, m, rest, low } = s, { near, tame } = s, dx = m[12]!, dy = m[13]!, dz = m[14]!, ground = Math.min(floor, x[1]!), gx = m[0]! * dx + m[1]! * dy + m[2]! * dz, gy = m[3]! * dx + m[4]! * dy + m[5]! * dz, gz = m[6]! * dx + m[7]! * dy + m[8]! * dz, go = m[9]! * dx + m[10]! * dy + m[11]! * dz; // taucht beim Abrollen schon die Aufhängung unter, gilt ihre Höhe: sonst klappte der Stoff mit einem Schlag um
    const lid = s.def.lid ? this.lids.get(s)! : null;
    const steep = tame * (1 - laid), back = s.def.guard ? s.def.radial : null; if (back) { const [a, b, c] = back; let l = 0; for (let k = 0; k < 3; k++) { BEHIND[k] = m[k]! * a + m[k + 3]! * b + m[k + 6]! * c; l += BEHIND[k]! ** 2; } l = 1 / Math.sqrt(l || 1); for (let k = 0; k < 3; k++) BEHIND[k]! *= l; }
    for (let i = 0, j = 3; i < n; i++, j += 3) {
      const px = x[j - 3]!, py = x[j - 2]!, pz = x[j - 1]!, L = len[i]! * scale; let cx = x[j]! - px, cy = x[j + 1]! - py, cz = x[j + 2]! - pz; const k = L / (Math.sqrt(cx * cx + cy * cy + cz * cz) || 1); cx *= k; cy *= k; cz *= k;
      if (steep && cy > -steep * L) { const w = Math.sqrt((L * L * (1 - steep * steep)) / (cx * cx + cz * cz || 1)); cx *= w; cy = -steep * L; cz *= w; }
      if (py + cy < ground) { cy = Math.min(L, ground - py); const h = Math.sqrt(cx * cx + cz * cz), q = Math.sqrt(Math.max(0, L * L - cy * cy)); if (h > 1e-6) { cx *= q / h; cz *= q / h; } else { cx = q; cz = 0; } }
      if (near) {
        const out = cx * dx + cy * dy + cz * dz, least = low[i + 1]! * scale + gx * rest[j]! + gy * rest[j + 1]! + gz * rest[j + 2]! + go - px * dx - py * dy - pz * dz;
        if (out < least) { const to = Math.min(L, least); let ux = cx - dx * out, uy = cy - dy * out, uz = cz - dz * out; const q = Math.sqrt(Math.max(0, L * L - to * to)) / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= q; uy *= q; uz *= q; cx = ux + dx * to; cy = uy + dy * to; cz = uz + dz * to; }
      }
      if (back) { // eigene Ebene, dieselbe Drehung noch einmal
        const bx = BEHIND[0]!, by = BEHIND[1]!, bz = BEHIND[2]!, out = cx * bx + cy * by + cz * bz, least = -0.015 * scale - (px - m[9]!) * bx - (py - m[10]!) * by - (pz - m[11]!) * bz;
        if (out < least) { const to = Math.min(L, least); let ux = cx - bx * out, uy = cy - by * out, uz = cz - bz * out; const q = Math.sqrt(Math.max(0, L * L - to * to)) / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= q; uy *= q; uz *= q; cx = ux + bx * to; cy = uy + by * to; cz = uz + bz * to; }
      }
      if (lid) { // Unter dem Rückenteil hindurch: Glied bei gleicher Länge nach innen drehen
        const ax = lid[0]!, ay = lid[1]!, az = lid[2]!, out = cx * ax + cy * ay + cz * az, most = lid[3]! + FLARE * Math.max(0, lid[7]! - (px + cx) * lid[4]! - (py + cy) * lid[5]! - (pz + cz) * lid[6]!) - px * ax - py * ay - pz * az;
        if (out > most) { const to = Math.max(-L, most), ux = cx - ax * out, uy = cy - ay * out, uz = cz - az * out, q = Math.sqrt(Math.max(0, L * L - to * to)) / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); cx = ux * q + ax * to; cy = uy * q + ay * to; cz = uz * q + az * to; }
      }
      if (s.hair && dy < -0.4 && py + cy < ground) { // Auf dem Rücken liegend zeigt „nach außen“ in den Boden: Dort breitet sich das Haar auf ihm aus, statt lotrecht darin zu verschwinden
        cy = Math.min(L, ground - py); const h = Math.sqrt(cx * cx + cz * cz), q = Math.sqrt(Math.max(0, L * L - cy * cy)); if (h > 1e-3 * L) { cx *= q / h; cz *= q / h; } else { cx = q; cz = 0; }
      }
      x[j] = px + cx; x[j + 1] = py + cy; x[j + 2] = pz + cz;
    }
  }
  /** Seitliche Nachbarn weder auseinanderreißen noch zusammenfallen lassen */
  private tie(s: Sim) {
    const { scale } = this, { x, n } = s, q = s.def.side < 0 ? undefined : this.sims[s.def.side]; if (!q) return; const y = q.x, near = this.S.s[s.def.parent]!, least = this.limp ? 0.7 * (0.15 + 0.85 * s.stand) : 0.7 /* liegt die Figur auf der Seite, fällt die obere Bahn auf die untere */;
    for (let i = 1, j = 3, m = Math.min(n, q.n); i <= m; i++, j += 3) {
      const want = (s.gap ? s.gap[i]! * near : this.apart(s, q, j, scale)) * scale, cx = x[j]! - y[j]!, cy = x[j + 1]! - y[j + 1]!, cz = x[j + 2]! - y[j + 2]!, l = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1, k = l > want * 1.12 ? want * 1.12 : l < want * least ? want * least : 0; if (!k) continue;
      const f = ((l - k) / l) * 0.5; x[j]! -= cx * f; x[j + 1]! -= cy * f; x[j + 2]! -= cz * f; y[j]! += cx * f; y[j + 1]! += cy * f; y[j + 2]! += cz * f;
    }
  }
  /** Weltpunkte zurück in den Raum des Elternknochens. Das neue Tempo folgt dem wirklich zurückgelegten Weg, wird durch Stöße und Längenhalt aber nie größer als davor */
  private settle(s: Sim) {
    const { m, x, v, n, pace, soft, air } = s, end = n * 3, slow = (s.rests = x[end + 1]! < this.floor + 0.004 ? Math.max(0, 1 - Math.abs(air[end]!) - Math.abs(air[end + 2]!)) : 0), /* Liegt der Saum auf dem Boden, trägt der den Stoff: Er rutscht langsam nach, statt mit einem Schlag umzuknicken; im Lauf zieht ihn die Figur mit */ calm = (this.cut[1]! === 1 ? s.calm : s.calm ** this.cut[1]!) * s.damp * (1 - RUB * slow), l = s.l0, o = s.l1, q = 1 / (m[0]! * m[0]! + m[1]! * m[1]! + m[2]! * m[2]! || 1), unit = Math.sqrt(q); s.l0 = o; s.l1 = l; l[0] = s.rest[0]!; l[1] = s.rest[1]!; l[2] = s.rest[2]!;
    for (let i = 1, j = 3; i <= n; i++, j += 3) {
      const cx = x[j]! - m[9]!, cy = x[j + 1]! - m[10]!, cz = x[j + 2]! - m[11]!, ox = o[j]!, oy = o[j + 1]!, oz = o[j + 2]!; let vx = (m[0]! * cx + m[1]! * cy + m[2]! * cz) * q - ox, vy = (m[3]! * cx + m[4]! * cy + m[5]! * cz) * q - oy, vz = (m[6]! * cx + m[7]! * cy + m[8]! * cz) * q - oz;
      if (vx * (ox - l[j]!) + vy * (oy - l[j + 1]!) + vz * (oz - l[j + 2]!) < 0) soft[i]! *= s.back; else soft[i] = Math.min(1, soft[i]! * 1.2 + 0.004); const y = soft[i]!; vx *= y; vy *= y; vz *= y; // Kehrt der Weg ständig um, wird er immer kürzer: sonst zittert der Stoff an der Auflage
      l[j] = ox + vx; l[j + 1] = oy + vy; l[j + 2] = oz + vz; const now = Math.sqrt(vx * vx + vy * vy + vz * vz), top = pace[i]! * unit, k = now > top ? (calm * top) / now : calm; v[j] = vx * k; v[j + 1] = vy * k; v[j + 2] = vz * k;
    }
  }
  /** Kapseln einmal je Figur in den Weltraum legen: Anfang und Achse */
  private placeCaps(e: ArrayLike<number>) { const { caps, S, capsAt: c } = this; for (let i = 0, j = 0; i < caps.length; i++, j += 6) { const k = caps[i]!, a = S.p[k.a]!, b = S.p[k.b]!; put(e, a.x, a.y, a.z, c, j); if (k.tail) { AIM.set(0, 0, -k.tail * S.s[k.a]!).applyQuaternion(S.q[k.a]!).add(b); put(e, AIM.x, AIM.y, AIM.z, c, j + 3); } else put(e, b.x, b.y, b.z, c, j + 3); c[j + 3]! -= c[j]!; c[j + 4]! -= c[j + 1]!; c[j + 5]! -= c[j + 2]!; } }
  /** Aus den Kapseln hinausschieben: mit Außenrichtung immer nach außen, sonst auf kürzestem Weg */
  private collide(s: Sim, x: Float64Array) {
    const { n, d, pad } = s, { caps, capsAt, scale } = this, end = n * 3;
    if (s.near) { this.press(s, x); return; }
    for (let q = 0, c = 0; q < this.bodies; q++, c += 6) {
      const ax = capsAt[c]!, ay = capsAt[c + 1]!, az = capsAt[c + 2]!, bx = capsAt[c + 3]!, by = capsAt[c + 4]!, bz = capsAt[c + 5]!, r = (caps[q]!.r + pad) * scale, il = 1 / (bx * bx + by * by + bz * bz || 1), r2 = r * r;
      for (let j = 3; j <= end; j += 3) { let cx = x[j]! - ax, cy = x[j + 1]! - ay, cz = x[j + 2]! - az, t = (cx * bx + cy * by + cz * bz) * il; if (t < 0) t = 0; else if (t > 1) t = 1; cx -= bx * t; cy -= by * t; cz -= bz * t; const l2 = cx * cx + cy * cy + cz * cz; if (l2 >= r2) continue; const l = Math.sqrt(l2); if (l > 1e-4) { const k = (r - l) / l; x[j]! += cx * k; x[j + 1]! += cy * k; x[j + 2]! += cz * k; } }
    }
  }
  /**
   * Alle Kapseln auf einmal, je Kapsel dasselbe wie `bump` mit WIDE. Gerechnet wird in Tiefe (entlang der Außenrichtung) und Querlage: Stöße ändern nur die Tiefe, die Querlage je Punkt gilt für alle Kapseln.
   * Die meisten Punkte liegen schon weiter außen, als eine Kapsel je reicht; das zeigt ein einziger Vergleich.
   */
  private press(s: Sim, x: Float64Array) {
    const { d, pad } = s, end = s.n * 3, { caps, capsAt, scale } = this, dx = d[0]!, dy = d[1]!, dz = d[2]!, iw = 1 / WIDE;
    this.lay(s, x); const least = SPAN[1]!; let moved = false;
    for (let q = 0, c = 0; q < this.bodies; q++, c += 6) {
      const ax = capsAt[c]!, ay = capsAt[c + 1]!, az = capsAt[c + 2]!, bx = capsAt[c + 3]!, by = capsAt[c + 4]!, bz = capsAt[c + 5]!, r = (caps[q]!.r + pad) * scale, ao = ax * dx + ay * dy + az * dz, bo = bx * dx + by * dy + bz * dz, clear = ao + r + (bo > 0 ? bo : 0); if (least >= clear) continue;
      for (let j = 3; j <= end; j += 3) {
        const deep = DEEP[j]!; if (deep >= clear) continue;
        const ex = bx - dx * bo, ey = by - dy * bo, ez = bz - dz * bo, r2 = r * r; let cx = FLAT[j]! - ax + dx * ao, cy = FLAT[j + 1]! - ay + dy * ao, cz = FLAT[j + 2]! - az + dz * ao, t = (cx * ex + cy * ey + cz * ez) / (ex * ex + ey * ey + ez * ez + r2 * 0.04); if (t < 0) t = 0; else if (t > 1) t = 1; cx = (cx - ex * t) * iw; cy -= ey * t; cz = (cz - ez * t) * iw;
        const edge = 1 - (cx * cx + cy * cy + cz * cz) / r2; if (edge <= 0) continue; const out = deep - ao - bo * t, need = r * (edge < RIM ? edge / RIM_ROOT : Math.sqrt(edge)); if (out >= need) continue;
        moved = true; DEEP[j] = deep + (out >= 0 ? need - out : need - out * edge * Math.max(0, 1 + out / (4 * r)));
      }
    }
    if (moved) for (let j = 3; j <= end; j += 3) { const o = DEEP[j]!; x[j] = FLAT[j]! + dx * o; x[j + 1] = FLAT[j + 1]! + dy * o; x[j + 2] = FLAT[j + 2]! + dz * o; }
  }
  /** Das hintere Ende eines Stabs unter dem Umhang: Die Bahnen darüber heben sich, statt sich durchstoßen zu lassen. Hält die Hand ihn hinter dem Rücken, liegt er schon draußen. */
  private rod(s: Sim, x: Float64Array): boolean {
    const { d, m, n } = s, { capsAt: c, scale } = this, k = this.bodies * 6, dx = d[0]!, dy = d[1]!, dz = d[2]!, hx = c[k]!, hy = c[k + 1]!, hz = c[k + 2]!, ax = c[k + 3]!, ay = c[k + 4]!, az = c[k + 5]!, back = ax * dx + ay * dy + az * dz, held = (hx - m[9]!) * dx + (hy - m[10]!) * dy + (hz - m[11]!) * dz, share = Math.min(1, 1 - held / (0.1 * scale)) * s.stand * Math.min(1, (hy + ay - this.floor) / (0.3 * scale)) /* im Liegen und Knien liegen Stab und Saum am Boden */; if (back <= 0 || share <= 0) return false;
    const long = Math.sqrt(ax * ax + ay * ay + az * az), step = (ROD_STEP * scale) / long; let count = 0;
    for (let f = 1; f > 0.05 && count < 60; f -= step, count++) this.knob(count, d, hx + ax * f, hy + ay * f, hz + az * f, ROD * scale); return this.raise(s, x, count, share);
  }
  /** Gurt, Gesäß und Fersen liegen zwischen zwei Gelenken des Umhangs: Im Ausfall spannte sich das Glied dazwischen sonst durch sie hindurch */
  private seat(s: Sim, x: Float64Array): boolean {
    const { capsAt: c, caps, scale, bodies } = this; this.knob(0, s.d, c[0]!, c[1]!, c[2]!, (caps[0]!.r + s.pad) * scale); this.raise(s, x, 1, s.stand); let count = 0;
    for (let q = 1, k = 6; q < bodies; q++, k += 6) if (caps[q]!.a === B.footL || caps[q]!.a === B.footR) this.knob(count++, s.d, c[k]!, c[k + 1]!, c[k + 2]!, caps[q]!.r * scale); // im Ausfall steht die Ferse des hinteren Stiefels hoch
    return this.raise(s, x, count, s.stand); // ob ein Fuß den Umhang hebt
  }
  /** Vorarbeit für `press` und `raise`: jeden Punkt in Querlage und Tiefe entlang der Außenrichtung zerlegen */
  private lay(s: Sim, x: Float64Array) {
    const d = s.d, dx = d[0]!, dy = d[1]!, dz = d[2]!, end = s.n * 3; let least = Infinity, low = Infinity, high = -Infinity;
    for (let j = end; j >= 0; j -= 3) { const px = x[j]!, py = x[j + 1]!, pz = x[j + 2]!, o = px * dx + py * dy + pz * dz, y = py - dy * o; FLAT[j] = px - dx * o; FLAT[j + 1] = y; FLAT[j + 2] = pz - dz * o; DEEP[j] = o; if (y < low) low = y; if (y > high) high = y; if (!j) SPAN[1] = least; if (o < least) least = o; }
    SPAN[0] = least; SPAN[2] = low; SPAN[3] = high;
  }
  /** Hindernis Nummer i am Punkt p: Dort soll der Stoff um `room` weiter außen liegen */
  private knob(i: number, d: Float64Array, px: number, py: number, pz: number, room: number) { const dx = d[0]!, dy = d[1]!, dz = d[2]!, base = px * dx + py * dy + pz * dz, k = i * 4; KNOBS[k] = base + room; KNOBS[k + 1] = px - dx * base; KNOBS[k + 2] = py - dy * base; KNOBS[k + 3] = pz - dz * base; }
  /**
   * Hebt die Bahn, bis sie an jedem der ersten `count` Hindernisse in KNOBS weit genug außen liegt; die Bahnen daneben gehen weich mit. Vorher muss `lay` die Bahn zerlegt haben.
   * Gehoben wird entlang der Außenrichtung: Die Querlage bleibt, und die kleinste Tiefe bleibt eine untere Grenze. Beides sortiert die meisten Hindernisse mit einem Vergleich aus.
   */
  private raise(s: Sim, x: Float64Array, count: number, share: number): boolean {
    const d = s.d, dx = d[0]!, dy = d[1]!, dz = d[2]!, scale = this.scale, end = s.n * 3, wide = BUMP_WIDE * scale, most = wide * wide, soft = wide - BUMP_FULL * scale, least = SPAN[0]!, low = SPAN[2]! - wide, high = SPAN[3]! + wide; let hit = false;
    for (let k = 0; k < count * 4; k += 4) {
      const need = KNOBS[k]!; if (least >= need) continue; // liegt schon weiter außen
      const fy = KNOBS[k + 2]!; if (fy <= low || fy >= high) continue; const fx = KNOBS[k + 1]!, fz = KNOBS[k + 3]!, up = fy + wide, down = fy - wide; let to = DEEP[0]!, ax = FLAT[0]!, ay = FLAT[1]!, az = FLAT[2]!;
      for (let j = 3; j <= end; j += 3) {
        const o = to, qx = ax, qy = ay, qz = az; to = DEEP[j]!; ax = FLAT[j]!; ay = FLAT[j + 1]!; az = FLAT[j + 2]!; if ((o >= need && to >= need) || (qy >= up && ay >= up) || (qy <= down && ay <= down)) continue;
        const lx = ax - qx, ly = ay - qy, lz = az - qz, wx = fx - qx, wy = fy - qy, wz = fz - qz, along = wx * lx + wy * ly + wz * lz, l2 = lx * lx + ly * ly + lz * lz, t = along <= 0 ? 0 : along >= l2 ? 1 : along / l2, gap = need - o - (to - o) * t; if (gap <= 0) continue; // quer zur Außenrichtung: Fußpunkt auf dem Glied
        const gx = wx - lx * t, gy = wy - ly * t, gz = wz - lz * t, far = gx * gx + gy * gy + gz * gz; if (far >= most) continue; hit = true;
        const lift = (gap * share * Math.min(1, (wide - Math.sqrt(far)) / soft)) / ((1 - t) * (1 - t) + t * t), a = j > 3 ? lift * (1 - t) : 0, b = lift * t; x[j - 3]! += dx * a; x[j - 2]! += dy * a; x[j - 1]! += dz * a; x[j]! += dx * b; x[j + 1]! += dy * b; x[j + 2]! += dz * b; DEEP[j - 3]! += a; DEEP[j] = to += b;
      }
    }
    return hit;
  }
  /** Umhang und langes Haar liegen auf der Robe: Jedes Glied der Bahnen darunter ist ein flacher Wulst */
  private cover(s: Sim) { const { scale } = this; for (const o of this.under) { const { r: y, n } = o, d = s.d, q = o.d; if (d[0]! * q[0]! + d[1]! * q[1]! + d[2]! * q[2]! < 0.2) continue; for (let j = 0; j < n * 3; j += 3) this.bump(s.r, s.n * 3, d, y, j, LAYER * scale, 4); } }
  /** Anteil jeder Umhangbahn an der Linie, auf der eine Haarsträhne aufliegt, nach ihrer jetzigen Seitenlage: Im Drehsprung wandert das Haar über die Bahnen */
  private share(s: Sim): Float64Array {
    const { capes } = this, d = s.d, h = Math.sqrt(d[0]! * d[0]! + d[2]! * d[2]!) || 1, lx = -d[2]! / h, lz = d[0]! / h, mid = (o: Sim) => { const j = Math.min(o.n, s.n) * 3, r = o.r; return ((r[0]! + r[j]!) * lx + (r[2]! + r[j + 2]!) * lz) / 2; }, x = mid(s), w = this.part3; let sum = 0;
    let gap = 1; for (let q = 0; q < capes.length; q++) { w[q] = mid(capes[q]!); if (q) gap = Math.max(q > 1 ? gap : 0.02, Math.abs(w[q]! - w[q - 1]!)); }
    for (let q = 0; q < capes.length; q++) sum += w[q] = Math.max(0, 1 - Math.abs(w[q]! - x) / gap);
    if (sum < 1e-3) { w.fill(0); let near = 0, best = Infinity; for (let q = 0; q < capes.length; q++) { const far = Math.abs(mid(capes[q]!) - x); if (far < best) { best = far; near = q; } } w[near] = 1; sum = 1; } for (let q = 0; q < capes.length; q++) w[q]! /= sum; return w;
  }
  /** … und in Ruhe: Daran hält sich das Haar, sobald der Umhang nicht mehr fliegt */
  private settled(s: Sim): Float64Array {
    const { capes, S } = this, x = S.rest[s.def.first]!.x + s.rest[s.n * 3]! * 0.5, at = capes.map((o) => S.rest[o.def.first]!.x + o.rest[o.n * 3]! * 0.5), gap = capes.length > 1 ? Math.abs(at[1]! - at[0]!) || 1 : 1, k = at.map((v) => Math.max(0, 1 - Math.abs(v - x) / gap)), sum = k.reduce((a, b) => a + b, 0) || 1; return Float64Array.from(k, (v) => v / sum);
  }
  private shares = new Map<Sim, Float64Array>(); private part3 = new Float64Array(8); private line = new Float64Array(0); /** Glieder der kürzesten Umhangbahn */ private folds = 0;
  /** Die Stofflinie unter einer Strähne legen: Glieder für `lie`, Knicke für `raise` */ private knobs = 0;
  private bed(s: Sim) {
    const { capes, scale, line: c } = this, n = this.folds, d = s.d, end = n * 3, fly = this.laid();
    let rest = this.shares.get(s); if (!rest) this.shares.set(s, (rest = this.settled(s))); const w = fly ? this.share(s) : rest; if (fly) for (let q = 0; q < capes.length; q++) w[q] = rest[q]! + (w[q]! - rest[q]!) * fly;
    for (let j = 0; j < end + 3; j++) c[j] = 0; for (let q = 0; q < capes.length; q++) { const k = w[q]!; if (!k) continue; const r = capes[q]!.r; for (let j = 0; j < end + 3; j++) c[j]! += r[j]! * k; }
    const h = Math.sqrt(d[0]! * d[0]! + d[2]! * d[2]!) || 1, bx = d[0]! / h, bz = d[2]! / h, E = EDGES, room = LAYER * scale; // waagerecht nach hinten; gerechnet wird in der Ebene aus hinten und oben
    for (let i = 0, e = 0; i < end; i += 3, e += 6) { const ab = c[i]! * bx + c[i + 2]! * bz, ay = c[i + 1]!, eb = c[i + 3]! * bx + c[i + 5]! * bz - ab, ey = c[i + 4]! - ay, l2 = eb * eb + ey * ey || 1; E[e] = ab; E[e + 1] = ay; E[e + 2] = eb; E[e + 3] = ey; E[e + 4] = l2; E[e + 5] = 1 / l2; }
    for (let i = 0, o = 0; i <= end; i += 3, o += 2) { let least = Infinity, most = -Infinity; for (let q = 0; q < capes.length; q++) { const r = capes[q]!.r, side = r[i + 2]! * bx - r[i]! * bz; if (side < least) least = side; if (side > most) most = side; } BREADTH[o] = least; BREADTH[o + 1] = most; }
    let k = 0; for (let i = 0; i < end; i += 3) for (let f = 0.5; f <= 1; f += 0.5) this.knob(k++, d, c[i]! + (c[i + 3]! - c[i]!) * f, c[i + 1]! + (c[i + 4]! - c[i + 1]!) * f, c[i + 2]! + (c[i + 5]! - c[i + 2]!) * f, room); this.knobs = k;
  }
  /** Langes Haar liegt auf dem Umhang, auch wenn der waagerecht weht: Jeder Punkt bleibt auf der Außenseite der Stofflinie unter ihm, die `bed` gelegt hat. Quer zur Bahn wandert nichts. Liefert, ob sich etwas bewegt hat. */
  private lie(s: Sim): boolean {
    const n = this.folds, d = s.d, x = s.r, h = Math.sqrt(d[0]! * d[0]! + d[2]! * d[2]!) || 1, bx = d[0]! / h, bz = d[2]! / h, E = EDGES, room = LAYER * this.scale; let moved = false;
    for (let j = 3; j <= s.n * 3; j += 3) {
      const py = x[j + 1]!, pb = x[j]! * bx + x[j + 2]! * bz; let best = Infinity, at = 0, along = 0;
      for (let e = 0, last = n * 6; e < last; e += 6) { const eb = E[e + 2]!, ey = E[e + 3]!, wb = pb - E[e]!, wy = py - E[e + 1]!, t = (wb * eb + wy * ey) * E[e + 5]!, u = t < 0 ? 0 : t > 1 ? 1 : t, qb = wb - eb * u, qy = wy - ey * u, far = qb * qb + qy * qy; if (far < best) { best = far; at = e; along = t; } }
      const eb = E[at + 2]!, ey = E[at + 3]!, l = Math.sqrt(E[at + 4]!), nb = -ey / l, ny = eb / l, u = along < 0 ? 0 : along > 1 ? 1 : along, side = (pb - E[at]! - eb * u) * nb + (py - E[at + 1]! - ey * u) * ny; if (side >= room) continue;
      const k = at === 0 && along < 0 ? 0 : at === n * 6 - 6 && along > 1 ? Math.max(0, 1 - ((along - 1) * l) / (room * 2)) : 1, o = at / 3, across = x[j + 2]! * bx - x[j]! * bz, far = Math.max(BREADTH[o]! + (BREADTH[o + 2]! - BREADTH[o]!) * u - across, across - BREADTH[o + 1]! - (BREADTH[o + 3]! - BREADTH[o + 1]!) * u, 0) / (BESIDE * this.scale), push = far < 1 ? (room - side) * k * (1 - far) : 0; if (push > 0) { moved = true; x[j]! += bx * nb * push; x[j + 1]! += ny * push; x[j + 2]! += bz * nb * push; } // über dem Ansatz und hinter dem Saum liegt kein Stoff
    }
    const share = Math.min(1, Math.max(0, 1 + d[1]! / 0.4)); if (share <= 0) return moved; this.lay(s, x); return this.raise(s, x, this.knobs, share) || moved; // knickt der Umhang zwischen zwei Haarpunkten, hebt der Knick sie mit; nicht auf dem Rücken liegend
  }
  /**
   * Punkte über eine Kapsel (Anfang a, Achse b) nach außen heben. Von außen gesehen ist sie ein sanfter Hügel, seitlich breiter als hoch; gemessen wird quer zur Außenrichtung zum nächsten Achsenpunkt.
   * Alles läuft am Rand auf null aus, auch der Weg eines Punkts, der hinter der Achse liegt: Ein Rand, an dem der Schub einsetzt, ließe den Stoff springen.
   */
  private bump(x: Float64Array, end: number, d: Float64Array, y: Float64Array, at: number, r: number, wide: number) {
    const ax = y[at]!, ay = y[at + 1]!, az = y[at + 2]!, bx = y[at + 3]! - ax, by = y[at + 4]! - ay, bz = y[at + 5]! - az;
    const dx = d[0]!, dy = d[1]!, dz = d[2]!, bo = bx * dx + by * dy + bz * dz, ex = bx - dx * bo, ey = by - dy * bo, ez = bz - dz * bo, r2 = r * r, ie = 1 / (ex * ex + ey * ey + ez * ez + r2 * 0.04), iw = 1 / wide, ir = 1 / r2, clear = r + (bo > 0 ? bo : 0);
    for (let j = 3; j <= end; j += 3) {
      const px = x[j]! - ax, py = x[j + 1]! - ay, pz = x[j + 2]! - az, po = px * dx + py * dy + pz * dz; if (po >= clear) continue; // liegt schon weiter außen, als die Kapsel je reicht
      let cx = px - dx * po, cy = py - dy * po, cz = pz - dz * po, t = (cx * ex + cy * ey + cz * ez) * ie; if (t < 0) t = 0; else if (t > 1) t = 1; cx = (cx - ex * t) * iw; cy -= ey * t; cz = (cz - ez * t) * iw;
      const edge = 1 - (cx * cx + cy * cy + cz * cz) * ir; if (edge <= 0) continue; const out = po - bo * t, need = r * (edge < RIM ? edge / RIM_ROOT : Math.sqrt(edge)); if (out >= need) continue;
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
