/**
 * Köpfe der beiden Kater: Schädel, Jochbeine, Backen, Nasenrücken und Schnurrkissen als eine gewachsene Fläche (cats_form.ts), darauf mandelförmige Augen mit beweglichen Lidern, Ohrtüten, Nase, Maul und Schnurrhaare.
 * Punkte in Kopfmaß um die Schädelmitte; `h` bringt sie an den Körper.
 */
import type { Rig, V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { bone, carve, drawSkin, egg, join, skinOf, type Field } from './cats_form';
import { lit, shade, surf, type CatBuild, type Fn, type Tone } from './cats';
import type { Coat } from './cats_coat';
import { CAT } from './cats_pose';

const TAU = Math.PI * 2, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export interface CatHead { h: (x: number, y: number, z: number) => V3; inv: (p: V3) => V3 }

export function catHead(rig: Rig, s: Sculpt, b: CatBuild, mix: Tone, d: (n: number, min?: number) => number, fine: boolean): CatHead {
  const E = { ...CAT.eye, ...b.eye }, R = E.r, k = b.head, O: V3 = [0, CAT.head[1] + 0.02, CAT.head[2] + 0.028], h = (x: number, y: number, z: number): V3 => [O[0] + x * k, O[1] + y * k, O[2] + z * k], inv = (p: V3): V3 => [(p[0] - O[0]) / k, (p[1] - O[1]) / k, (p[2] - O[2]) / k];
  for (const [nm, m] of [['L', 1], ['R', -1]] as const) { rig.bone('x_ear' + nm, 'head', h(m * 0.031, 0.031, -0.008)); for (const e of ['x_eye', 'x_lid', 'x_low']) rig.bone(e + nm, 'head', h(m * E.x, E.y, E.z)); }
  const flat = (c: string, o: Partial<Paint> = {}): Paint => ({ c, raw: true, noise: 0.04, ...o }), DARK = flat(b.rim), INK = flat('#1b1420', { ao: false }), LIP = flat(b.lip, { ao: false }), WHITE = flat('#fffaf0', { ao: false, noise: 0 }), plain = mix(0), coat = b.coat;

  // ---------------------------------------------------------------- Schädel
  // Auge: Ebene leicht nach außen gedreht, der äußere Winkel steht höher als der innere
  const cs = Math.cos(E.out), sn = Math.sin(E.out), cl = Math.cos(E.slant), sl = Math.sin(E.slant);
  /** Punkt im Auge: x zur Schläfe hin, y nach oben, z heraus; `sl` schon eingerechnet */ const eye = (m: number, x: number, y: number, z: number): V3 => { const a = x * cl - y * sl, c = x * sl + y * cl; return [m * (E.x + a * cs + z * sn), E.y + c, E.z - a * sn + z * cs]; };
  /** Lage im Auge, 1 = Rand der Lidspalte */ const slit = (x: number, y: number, z: number): [number, number] => { const px = Math.abs(x) - E.x, py = y - E.y, pz = z - E.z, a = px * cs - pz * sn, w = px * sn + pz * cs, u = a * cl + py * sl, v = -a * sl + py * cl; return [Math.sqrt((u / E.a) ** 2 + (v / (v > 0 ? E.b : E.b * 0.88)) ** 2), w]; };
  // Maße aus der Ansicht: halbe Breite W auf Augenhöhe, flacher breiter Scheitel, Wangenknochen, darunter ein Keil zum schmalen Kinn. Von der Seite steht die Stirn hoch und voll, die Nasenlinie fällt steil mit einem kleinen Absatz unter der Braue, das Kinn liegt zurück. Davor steht die Schnauze als eigener Körper: gerader Nasenrücken, zwei Kissen, Nase vorn
  const { W, nose: ny, crown, snout: so, broad: bw } = b.skull, ey = E.y, ck = b.skull.jowl, mid = (ey + ny) / 2, parts: [Field, number][] = [
    [egg([0, crown - 0.0345, -0.012], [W - 0.0005, 0.0335, 0.043]), 0], [egg([0, crown - 0.0165, -0.007], [W * 0.93, 0.0162, 0.031]), 0.014], [bone([-W * 0.4, crown - 0.0195, -0.006], [W * 0.4, crown - 0.0195, -0.006], 0.0165, 0.0165), 0.016], [egg([0, b.skull.brow, 0.0195], [0.0262, 0.025, b.skull.front - 0.0195]), 0.012], [egg([0, mid + 0.004, 0.009], [W * 0.88, 0.0255, 0.028]), 0.012], [egg([W * 0.6, ny + b.skull.cheek, 0.002], [W * 0.42 * ck, 0.0205 * ck, 0.0245]), 0.014],
    [egg([0, ny - 0.0115, 0.014], [0.0205 * bw, 0.0145, 0.029]), 0.013], [egg([0, ny - 0.0045, 0.0325 + so], [0.0178 * bw, 0.0128, 0.0175]), 0.008], [bone([0, ey + 0.0075, b.skull.front - 0.012], [0, ny + 0.0046, 0.0445 + so], 0.0108, 0.0076), 0.009], [egg([E.x - 0.001, ey + E.b + 0.0032, 0.0256], [0.0125, 0.0052, 0.0086], 0.3), 0.013], [egg([0.0088 * bw, ny - 0.0056, 0.0405 + so], [0.0108 * bw, 0.0092, 0.0112]), 0.004],
  ];
  const solid: Field = (x, y, z) => { const a = Math.abs(x); let q = parts[0]![0](a, y, z); for (let i = 1; i < parts.length; i++) q = join(q, parts[i]![0](a, y, z), parts[i]![1]); return q; };
  const shape: Field = (x, y, z) => { const q = solid(x, y, z); if (z < 0.012 || q > 0.01) return q; const [e, w] = slit(x, y, z); return w < -0.004 ? q : carve(q, (e - 1) * E.b * 0.9, 0.0035); };
  /** Tiefe der Gesichtsfläche an (x, y) */ const front = (x: number, y: number, f: Field = solid) => { let a = 0.012, c = 0.085; for (let i = 0; i < 16; i++) { const q = (a + c) / 2; if (f(x, y, q) < 0) a = q; else c = q; } return a; }, on = (x: number, y: number, up = 0.0004): V3 => h(x, y, front(x, y) + up);
  /** Die Zeichnung ist für die Nase auf −0,0108 beschrieben: Höhe unter den Augen dorthin umrechnen */ const drawn = (y: number) => (y > ey ? y : ey + ((y - ey) * (ey + 0.0108)) / (ey - ny));
  const PINK = b.bridge ? flat(b.bridge, { noise: 0.05 }) : null, onHead = (f: Coat) => (p: V3): Paint => { const [x, y0, z] = inv(p), y = drawn(y0); if (z > 0.02) { const [e, w] = slit(x, y0, z); if (e < 1.09 && w > -0.004) return DARK; } if (PINK && z > 0.044 && y > -0.013 && Math.abs(x) < 0.0046 - Math.max(0, y + 0.006) * 0.3 && y < 0.004) return PINK; return mix(Math.abs(x) > 0.002 && y < -0.0095 && z > 0.04 ? Math.max(f(x, y, z), (x > 0 ? coat.padL : coat.padR)(x, y, z)) : f(x, y, z), lit(shape, x, y0, z, 0.0022)); };
  const fur = onHead(coat.head);
  s.later(function* () {
    const m = yield* skinOf(shape, [-0.07, -0.062, -0.06], [0.07, 0.058, 0.074], fine ? 0.0029 : 0.0042), part = s.begin({ skin: 'head', crease: 100 });
    yield* drawSkin(m, (q) => { const p = h(...q); if (b.fluff && q[2] < 0.022) { const w = 1 + 0.02 * Math.sin(q[1] * 700 + q[0] * 260); for (let a = 0; a < 3; a++) p[a] = O[a]! + (p[a]! - O[a]!) * w; } return s.vert(p, fur(p), 'head', 0, 0, 1, [p[2] - p[1] * 0.35, p[1] * 0.9 + p[0] * 0.8, 0.1]); }, (q) => (q[2] > 0.02 && slit(...q)[0] < 1.3 ? 0 : coat.head(q[0], drawn(q[1]), q[2])), (a, c, e, f) => s.quad(a, c, e, f), fine ? 2 : 1); s.end(part);
  } as () => Generator<void, void, void>);
  const lump = (o: V3, r: V3, hue: (p: V3) => Paint, skin: string, n = 16) => surf(s, (u, v) => { const a = u * TAU, p = (v - 0.5) * Math.PI, c = Math.cos(p); return h(o[0] + Math.sin(a) * c * r[0], o[1] + Math.sin(p) * r[1], o[2] + Math.cos(a) * c * r[2]); }, { nu: d(n), nv: d(n * 0.6), paint: hue, skin, from: h(...o), line: false });
  // Kinn, Maulhöhle, Zunge
  const D = ny + 0.0108; lump([0, ny - 0.0168, 0.0272 + so], [0.0116 * bw, 0.0094, 0.0132], (p) => { const [x, y, z] = inv(p); return mix(coat.chin(x, y - D, z), (y - ny + 0.017) * 90 - 0.1); }, 'jaw', 22); lump([0, ny - 0.0108, 0.0305 + so], [0.0108, 0.0058, 0.0136], () => flat('#5e2f35'), 'head', 12); lump([0, ny - 0.0116, 0.032 + so], [0.0072, 0.0026, 0.0115], () => flat('#c9807f'), 'jaw', 10);

  // ---------------------------------------------------------------- Nase und Maul
  { const N = flat(b.nose, { noise: 0.05 }), N2 = flat(shade(b.nose, 0.8), { noise: 0.05 }), z = front(0, ny); surf(s, (u, v) => { const a = u * TAU, p = (v - 0.5) * Math.PI, c = Math.cos(p), y = Math.sin(p), w = 0.0072 * (0.55 + 0.5 * y); return h(Math.sin(a) * c * w, ny + y * 0.0046 + 0.0008 * Math.abs(Math.sin(a) * c) * Math.max(0, y), z - 0.0014 + Math.cos(a) * c * 0.0036); }, { nu: d(16), nv: d(10), paint: (_p, _u, v) => (v < 0.3 ? N2 : N), skin: 'head', from: h(0, ny, z - 0.0014), line: false });
    for (const m of [1, -1]) s.ball(h(m * 0.0034, ny - 0.0013, z + 0.0007), [0.0012 * k, 0.0008 * k, 0.0008 * k], INK, { skin: 'head', seg: 6, rows: 4, noOcc: true, line: false });
    s.tube([on(0, ny - 0.0040), on(0, ny - 0.0070), on(0, ny - 0.0104)], 0.0008 * k, LIP, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false }); }
  for (const m of [1, -1] as const) {
    s.tube([on(0, ny - 0.0104), on(m * 0.003, ny - 0.0124), on(m * 0.0068, ny - 0.0136), on(m * 0.0108, ny - 0.0139), on(m * 0.0142, ny - 0.0151)], 0.00085 * k, LIP, { skin: 'head', seg: 4, steps: 10, noOcc: true, line: false });
    if (b.fangs) { const z = front(m * 0.0066, ny - 0.0125); s.horn([h(m * 0.0066, ny - 0.0125, z - 0.0012), h(m * 0.0067, ny - 0.0146, z), h(m * 0.0066, ny - 0.0166, z - 0.0008)], 0.0011 * k, WHITE, { skin: 'head', seg: 5, steps: 3, noOcc: true, line: false }); }
  }

  // ---------------------------------------------------------------- Augen: Augapfel mit gestreifter Iris, stehender Pupille und Lichtpunkt; er dreht sich dem Blick nach
  for (const m of [1, -1] as const) {
    const S = m > 0 ? 'L' : 'R', at = (x: number, y: number, z: number): V3 => h(m * (E.x + x * cs + z * sn), E.y + y, E.z - x * sn + z * cs), EB = 'x_eye' + S, IR = [flat(b.iris, { glow: 0.15, ao: false }), flat(shade(b.iris, 0.82), { glow: 0.11, ao: false }), flat(shade(b.iris, 0.62), { glow: 0.05, ao: false })], PUP = flat('#0b0910', { ao: false, noise: 0 }), pw = b.pupil, ph = E.b * 0.84;
    const dome = (ring: (q: number, a: number) => [number, number], paint: (q: number, a: number) => Paint, n: number, r = R) => surf(s, (u, v) => { const a = u * TAU, [x, y] = ring(v, a), z = Math.sqrt(Math.max(0, r * r - x * x - y * y)); return at(x, y, z); }, { nu: d(26), nv: n, paint: (_p, u, v) => paint(v, u * TAU), skin: EB, from: at(0, 0, -0.01), line: false, noOcc: true });
    dome((q, a) => [Math.sin(a) * pw * q, Math.cos(a) * ph * q], () => PUP, 2);
    dome((q, a) => [Math.sin(a) * lerp(pw * 0.98, R * 0.985, q), Math.cos(a) * lerp(ph * 0.98, R * 0.985, q)], (q, a) => (q > 0.8 ? IR[2]! : Math.sin(a * 13 + Math.sin(a * 5) * 2) > 0.25 && q > 0.15 ? IR[1]! : IR[0]!), 5);
    s.ball(at(m * -0.0022, 0.0034, R * 0.945), [0.0015 * k, 0.0016 * k, 0.001 * k], { ...WHITE, glow: 0.5 }, { skin: 'head', seg: 7, rows: 5, noOcc: true, line: false }); s.ball(at(m * 0.0027, -0.003, R * 0.955), [0.0007 * k, 0.0007 * k, 0.0006 * k], { ...WHITE, glow: 0.3 }, { skin: 'head', seg: 5, rows: 4, noOcc: true, line: false });
    // Lider: Schalen über dem Augapfel, offen verschwinden sie im Schädel
    const lid = (up: 1 | -1, bn: string) => surf(s, (u, v) => { const a = (u - 0.5) * Math.PI * 1.02, p = v * Math.PI * 0.55, r = R * 1.055; return h(...eye(m, Math.sin(a) * Math.cos(p) * r, up * Math.sin(p) * r, Math.cos(a) * Math.cos(p) * r)); }, { nu: d(16), nv: d(8), paint: (p) => { const [x, y, z] = inv(p); return mix(coat.head(x, drawn(y) + up * 0.004, Math.max(z, 0.03))); }, skin: bn, from: h(...eye(m, 0, 0, 0)), line: false, noOcc: true });
    lid(1, 'x_lid' + S); lid(-1, 'x_low' + S); s.tube([-1, -0.5, 0, 0.5, 1].map((e) => h(...eye(m, Math.sin(e * 1.4) * R * 1.05, 0.0003, Math.cos(e * 1.4) * R * 1.05))), 0.0008 * k, LIP, { skin: 'x_lid' + S, seg: 4, steps: 10, noOcc: true, line: false }); // Wimpernrand: bei geschlossenem Auge ein Bogen

    // ---------------------------------------------------------------- Ohren: Tüten mit breitem Fuß und gerundeter Spitze, innen heller, davor Haarbüschel
    // Drei Ecken je Ohr: innen vorn auf dem Scheitel, außen weiter hinten an der Schläfe, Spitze; die Muschel öffnet sich schräg nach außen. Der Fuß folgt der Schädelfläche und reicht ein Stück unter das Fell, so sitzt es überall an
    const [IX, IY, OX, OY, TX, TY] = b.ear3, [IZ, OZ, TZ] = b.earZ, nl = Math.hypot(OX - IX, IZ - OZ), nx = (IZ - OZ) / nl, nz = (OX - IX) / nl, EA = 'x_ear' + S, top = (x: number, z: number) => { let a = 0.0, c = 0.08; for (let i = 0; i < 14; i++) { const q = (a + c) / 2; if (solid(x, q, z) < 0) a = q; else c = q; } return a; }, ear = (off: number, w: number): Fn => (u, v) => {
      const e = clamp01(0.5 + (u - 0.5) * w), bulge = Math.sin(Math.PI * Math.min(1, v * 0.92)) * (1 - v * 0.35), ex = lerp(IX, OX, e), ey0 = lerp(IY, OY, e), n = 4 * e * (1 - e), x = lerp((IX + OX) / 2, TX, v) + (ex - (IX + OX) / 2) * lerp(1 - v, Math.sqrt(1 - v), 0.45) + (e - 0.5) * bulge * 0.0085, one = 1 - v ** 2.6, zb = lerp(lerp(IZ, OZ, e), TZ, v), cup = -one * n * lerp(0.0165, 0.004, v) * (0.35 + 0.65 * Math.min(1, v * 5)) + off * (1 - v * 0.75);
      const y = lerp(ey0, TY, Math.sin(v * Math.PI / 2 * 0.86) / Math.sin(Math.PI / 2 * 0.86)) - (1 - n) * v ** 6 * 0.001, z = zb + cup * nz; if (v > 0) return h(m * (x + cup * nx), y, z);
      return h(m * (ex + cup * nx), Math.min(ey0, top(ex + cup * nx, z)) - 0.006, z); };
    const IN = flat(b.ear, { stipple: true, noise: 0.1 }), IN2 = flat(shade(b.ear, 0.76), { stipple: true, noise: 0.1 }), IN3 = flat(shade(b.ear, 0.58), { stipple: true, noise: 0.1 });
    surf(s, ear(-0.0038, 1), { nu: d(14), nv: d(12), paint: () => plain, skin: EA, from: h(m * 0.034, 0.05, 0.03) }); surf(s, ear(0.0008, 0.94), { nu: d(12), nv: d(12), paint: (_p, u, v) => (Math.abs(u - 0.5) > 0.43 || v > 0.94 ? plain : v < 0.22 ? IN3 : v < 0.42 && Math.abs(u - 0.5) < 0.3 ? IN2 : IN), skin: EA, from: h(m * 0.034, 0.05, -0.05), line: false });
    const E0 = ear(0.0035, 0.9), tuft = flat(b.fluff ? '#d3c6bb' : '#8d7c7a'); for (const [u, v0, v1, w] of [[0.12, 0.06, 0.5, 0.0022], [0.2, 0.03, 0.62, 0.0024], [0.3, 0.02, 0.52, 0.0022], [0.4, 0.02, 0.36, 0.002], [0.88, 0.05, 0.34, 0.0018]] as const) { const p = E0(u, v0), q = E0(lerp(u, 0.5, 0.35), (v0 + v1) / 2), e = E0(lerp(u, 0.5, 0.55), v1); q[2] += 0.006 * k; e[2] += 0.003 * k; s.horn([p, q, e], w * k, tuft, { skin: EA, seg: 4, steps: 4, flat: 0.5, noOcc: true, line: false }); }

    // ---------------------------------------------------------------- Schnurrhaare und Brauen: lange weiße Borsten
    const hair = (x: number, y: number, q: V3, r: V3, w: number) => s.tube([h(m * x, y, front(x, y) - 0.001), h(m * q[0], q[1], q[2]), h(m * r[0], r[1], r[2])], (t) => w * k * (1 - t * 0.78), WHITE, { skin: 'head', seg: 3, steps: 6, noOcc: true, line: false, caps: false }), many = b.fangs && m < 0 ? 5 : 7;
    for (let i = 0; i < many; i++) { const t = i / (many - 1), y = ny - 0.0027 - (i % 3) * 0.0034, x = 0.0145 + (i % 2) * 0.0028; hair(x, y, [0.041 + 0.006 * Math.sin(i * 2.1), y + lerp(0.009, -0.012, t), 0.045 + so - 0.006 * (i % 2)], [0.079 + 0.012 * Math.sin(i * 1.7), y + lerp(0.007, -0.044, t), 0.038 - 0.008 * (i % 3)], 0.00055); }
    hair(0.017, ey + 0.0135, [0.021, ey + 0.032, 0.043], [0.031, ey + 0.052, 0.041], 0.00048); hair(0.0205, ey + 0.013, [0.031, ey + 0.029, 0.039], [0.049, ey + 0.042, 0.033], 0.00042);
  }
  if (b.fangs && fine) for (const [x, y, q] of [[0.003, 0.006, 0.0045], [0.0045, 0.001, 0.004], [0.002, -0.0035, 0.003]] as const) s.tube([on(x, y), h(x * 1.15, y - q, front(x * 1.15, y - q) + 0.0008)], 0.0004 * k, WHITE, { skin: 'head', seg: 3, steps: 1, noOcc: true, line: false, caps: false }); // einzelne weiße Haare auf dem Nasenrücken
  return { h, inv };
}
