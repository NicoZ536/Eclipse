/**
 * Gesichter der beiden Kater: Augen mit beweglichen Lidern, Zunge, Eckzähne, Ohrhaare und Schnurrhaare. Schädel, Ohren, Nase und Maul gehören zur Haut (cats_skin.ts); hier kommt dazu, was sich darin bewegt oder daraus hervorsteht.
 */
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { shade, surf, type CatBuild, type Tone } from './cats';
import { EAR, faceAt, halfSkin, type CatFrame } from './cats_skin';

const TAU = Math.PI * 2, lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function catHead(rig: Rig, s: Sculpt, b: CatBuild, f: CatFrame, mix: Tone, d: (n: number, min?: number) => number, fine: boolean) {
  const { at: E, r: R, out } = f.eye, [ear0, ear1] = b.mesh.ear, root: V3 = [(ear0![0]! + ear1![0]!) / 2, (ear0![1]! + ear1![1]!) / 2, (ear0![2]! + ear1![2]!) / 2], lip = b.mesh.lip, mouth = lip[0]!;
  for (const [nm, m] of [['L', 1], ['R', -1]] as const) { rig.bone('x_ear' + nm, 'head', [m * root[0], root[1], root[2]]); for (const e of ['x_eye', 'x_lid', 'x_low']) rig.bone(e + nm, 'head', [m * E[0], E[1], E[2]]); }
  rig.bone('x_tongue', 'jaw', [0, mouth[1]! - 0.001, mouth[2]! - 0.034]);
  const flat = (c: string, o: Partial<Paint> = {}): Paint => ({ c, raw: true, noise: 0.04, ...o }), DARK = flat(b.rim), WHITE = flat('#fffaf0', { ao: false, noise: 0 }), HAIRS = { ...WHITE, c: '#f3f5fb', hair: true, glow: 0.12 };
  /** Lippe: Höhe und Tiefe im Abstand x von der Mitte */ const lipAt = (x: number): V3 => { let i = 1; while (i < lip.length - 1 && lip[i]![0]! < x) i++; const p = lip[i - 1]!, q = lip[i]!, t = Math.min(1, Math.max(0, (x - p[0]!) / (q[0]! - p[0]! || 1))); return [x, lerp(p[1]!, q[1]!, t), lerp(p[2]!, q[2]!, t)]; };

  // Zunge, im geschlossenen Maul unsichtbar
  { const o: V3 = [0, mouth[1]! - 0.0032, mouth[2]! - 0.021]; surf(s, (u, v) => { const a = u * TAU, p = (v - 0.5) * Math.PI, c = Math.cos(p); return [o[0] + Math.sin(a) * c * 0.0082, o[1] + Math.sin(p) * 0.0022, o[2] + Math.cos(a) * c * 0.0145]; }, { nu: d(14), nv: d(8), paint: () => flat('#cc8386'), skin: 'x_tongue', from: o, line: false }); }
  // Ohrhaare: helle, lange Haare aus der inneren Kante quer über die Muschel
  if (b.tuft && fine) {
    const tip = b.mesh.ear[2]!, hue = flat(b.tuft, { ao: false, noise: 0 }), shell = halfSkin(b.mesh), inner: V3[] = []; for (let i = 0; i < shell.n; i++) if (shell.mark[i] === EAR) inner.push([shell.at[i * 3]!, shell.at[i * 3 + 1]!, shell.at[i * 3 + 2]!]);
    /** nächster Punkt der Muschel, `lift` davor */ const on = (x: number, y: number, lift: number): V3 => { let best = 1, z = root[2]; for (const p of inner) { const q = Math.hypot(p[0] - x, p[1] - y); if (q < best) { best = q; z = p[2]; } } return [x, y, z + lift]; };
    const low = Math.min(...inner.map((p) => p[1])), HAIRS_EAR = 15;
    s.later(() => { for (const m of [1, -1]) for (let i = 0; i < HAIRS_EAR; i++) {
      const t = (i + 1) / HAIRS_EAR, y = lerp(low + 0.001, tip[1]! - 0.011, t), row = inner.filter((p) => Math.abs(p[1] - y) < 0.002).map((p) => p[0]), x0 = Math.min(...row), wide = Math.max(...row) - x0, l = Math.min(0.02, wide) * (0.72 + 0.2 * Math.sin(i * 2.7));
      s.tube([on(x0 + 0.0018, y, -0.0002), on(x0 + 0.0014 + l * 0.5, y + l * 0.3, 0.0013), on(x0 + l, y + l * 0.44, 0.0008)].map((p) => [m * p[0], p[1], p[2]] as V3), (q) => 0.00016 + 0.00034 * Math.sin(Math.PI * Math.min(1, q * 1.3 + 0.08)) * (1 - q * 0.4), hue, { skin: 'x_ear' + (m > 0 ? 'L' : 'R'), seg: 3, steps: 6, noOcc: true, line: false, caps: false });
    } });
  }
  if (b.fangs) for (const m of [1, -1]) { const [x, y, z] = lipAt(0.0066); s.horn([[m * x, y + 0.0016, z - 0.0012], [m * (x + 0.0001), y - 0.0008, z + 0.0002], [m * x, y - 0.0026, z - 0.0004]], 0.00072, WHITE, { skin: 'head', seg: 6, steps: 4, noOcc: true, line: false }); }

  // Nasenspiegel als eigenes Teil mit klarem Rand: oben breit, unten spitz, darin zwei Nasenlöcher
  const L = b.nose.leather;
  if (L) s.later(() => {
    const leather = (q: number, v: number): V3 => { const w = L.w * Math.min(1, 0.72 + v * 2.2) * (1 - Math.max(0, (v - 0.12) / 0.88) ** 1.5) + 0.0009, x = q * w, y = L.top - (1 - q * q) * 0.0004 - v * L.h; return [x, y, faceAt(b.mesh, Math.abs(x), y) + 0.0009 * (1 - q ** 4) * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.86)) - 0.0001]; };
    const soft = { ao: false, face: true, glow: 0.1 }, rim = flat(shade(b.nose.c, 0.84), soft), mid = flat(b.nose.c, soft); surf(s, (u, v) => leather(u * 2 - 1, v), { nu: d(16), nv: d(12), paint: (_p, u, v) => (Math.abs(u * 2 - 1) > 0.9 || v > 0.92 ? rim : mid), skin: 'head', from: [0, L.top, 0.2], line: false, noOcc: true });
    for (const m of [1, -1]) s.tube([[0.4, 0.46], [0.56, 0.38], [0.7, 0.25]].map(([q, v]) => { const p = leather(m * q!, v!); return [p[0], p[1], p[2] + 0.0001] as V3; }), (t) => 0.00062 * (1 - t * 0.55), flat(shade(b.nose.c, 0.5), { ao: false }), { skin: 'head', seg: 5, steps: 5, noOcc: true, line: false });
  });

  for (const m of [1, -1] as const) {
    const S = m > 0 ? 'L' : 'R', cs = Math.cos(out), sn = Math.sin(out);
    // Augapfel mit gestreifter Iris, stehender Pupille und Lichtpunkt; er dreht sich dem Blick nach. x zeigt zur Schläfe, y nach oben, z heraus
    const at = (x: number, y: number, z: number): V3 => [m * (E[0] + x * cs + z * sn), E[1] + y, E[2] - x * sn + z * cs], IR = [flat(b.iris, { glow: 0.15, ao: false }), flat(shade(b.iris, 0.82), { glow: 0.11, ao: false }), flat(shade(b.iris, 0.62), { glow: 0.05, ao: false })], PUP = flat('#0b0910', { ao: false, noise: 0 }), pw = b.pupil[0], ph = b.pupil[1];
    const dome = (ring: (q: number, a: number) => [number, number], paint: (q: number, a: number) => Paint, n: number) => surf(s, (u, v) => { const a = u * TAU, [x, y] = ring(v, a), z = Math.sqrt(Math.max(0, R * R - x * x - y * y)); return at(x, y, z); }, { nu: d(28), nv: n, paint: (_p, u, v) => paint(v, u * TAU), skin: 'x_eye' + S, from: at(0, 0, -0.01), line: false, noOcc: true });
    dome((q, a) => [Math.sin(a) * pw * q, Math.cos(a) * ph * q], () => PUP, 2);
    dome((q, a) => [Math.sin(a) * lerp(pw * 0.98, R * 0.99, q), Math.cos(a) * lerp(ph * 0.98, R * 0.99, q)], (q, a) => (q > 0.72 ? IR[2]! : Math.sin(a * 13 + Math.sin(a * 5) * 2) > 0.25 && q > 0.12 ? IR[1]! : IR[0]!), 6);
    // in beiden Augen an derselben Stelle der Pupille; flach auf dem Augapfel, sonst schaut der Punkt durchs geschlossene Lid
    const turn = out - f.eye.verge, cv = Math.cos(turn), sv = Math.sin(turn), spark = (x: number, y: number): V3 => { const z = Math.sqrt(R * R - x * x - y * y) - 0.0002, q = m * x; return [m * (E[0] + q * cv + z * sv), E[1] + y, E[2] - q * sv + z * cv]; };
    s.ball(spark(-0.0019, 0.0034), [0.0013, 0.0014, 0.0003], { ...WHITE, glow: 0.5 }, { skin: 'head', seg: 7, rows: 5, noOcc: true, line: false }); s.ball(spark(0.002, -0.0034), [0.0006, 0.0006, 0.0003], { ...WHITE, glow: 0.3 }, { skin: 'head', seg: 5, rows: 4, noOcc: true, line: false });
    // Lider: Schalen dicht über dem Augapfel; offen verschwinden sie hinter dem Lidrand der Haut
    const RL = R * 1.048, lid = (up: 1 | -1, bn: string) => surf(s, (u, v) => { const a = (u - 0.5) * Math.PI * 1.04, p = v * Math.PI * 0.55; return at(Math.sin(a) * Math.cos(p) * RL, up * Math.sin(p) * RL, Math.cos(a) * Math.cos(p) * RL); }, { nu: d(18), nv: d(8), paint: (p) => mix(b.coat(p[0], p[1] + up * 0.004, p[2])), skin: bn, from: at(0, 0, 0), line: false, noOcc: true });
    lid(1, 'x_lid' + S); lid(-1, 'x_low' + S); s.tube([-1, -0.5, 0, 0.5, 1].map((e) => at(Math.sin(e * 1.4) * RL, 0.0002, Math.cos(e * 1.4) * RL)), 0.0005, DARK, { skin: 'x_lid' + S, seg: 4, steps: 10, noOcc: true, line: false }); // Wimpernrand: bei geschlossenem Auge ein Bogen

    // Schnurrhaare und Brauen: lange weiße Borsten im weichen Bogen von der Haut weg
    const hair = (x: number, y: number, q: V3, r: V3, w: number) => { const p: V3 = [x, y, faceAt(b.mesh, x, y) - 0.0012], arc = Array.from({ length: 9 }, (_, i) => { const t = i / 8, e = 1 - t, on = (a: number): number => e * e * p[a]! + 2 * e * t * (p[a]! + q[a]!) + t * t * (p[a]! + r[a]!); return [m * on(0), on(1), on(2)] as V3; }); s.tube(arc, (t) => w * (1 - t * 0.8), HAIRS, { skin: 'head', seg: 3, steps: 8, noOcc: true, line: false, caps: false }); }, many = fine ? 8 : 5;
    s.later(() => { for (let i = 0; i < many; i++) { const t = i / (many - 1), row = i % 3, col = Math.floor(i / 3), x = 0.0122 + row * 0.0011 + col * 0.0031, y = mouth[1]! + 0.0098 - row * 0.0033 + (col - 1) * 0.0006, l = 1 + 0.16 * Math.sin(i * 2.3); hair(x, y, [0.034 * l, lerp(0.012, -0.004, t), 0.002 - 0.004 * row], [0.071 * l, lerp(0.012, -0.036, t), -0.014 - 0.006 * row], 0.00044); }
      hair(E[0] - 0.002, E[1] + 0.0172, [0.003, 0.019, 0.013], [0.013, 0.043, 0.009], 0.00026); hair(E[0] + 0.0035, E[1] + 0.0165, [0.01, 0.017, 0.01], [0.031, 0.034, 0], 0.00024); });
  }
}
