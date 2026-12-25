/**
 * Köpfe der beiden Kater: Schädel, Jochbeine, Backen, Nasenrücken und Schnurrkissen als eine gewachsene Fläche (cats_form.ts), darauf mandelförmige Augen mit beweglichen Lidern, Ohrtüten, Nase, Maul und Schnurrhaare.
 * Punkte in Kopfmaß um die Schädelmitte; `h` bringt sie an den Körper.
 */
import type { Rig, V3 } from '../core/rig';
import { noise3, type Paint, type Sculpt } from '../core/sculpt';
import { bone, carve, drawSkin, egg, join, skinOf, type Field } from './cats_form';
import { blend, lit, shade, surf, type CatBuild, type Fn, type Tone } from './cats';
import { PAD_TOP, type Coat } from './cats_coat';
import { CAT } from './cats_rows';

const TAU = Math.PI * 2, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export interface CatHead { h: (x: number, y: number, z: number) => V3; inv: (p: V3) => V3; /** Schädel und Fellzeichnung in Körperlage, damit das Halsfell bündig anschließt */ solid: Field; coat: Coat }

export function catHead(rig: Rig, s: Sculpt, b: CatBuild, mix: Tone, d: (n: number, min?: number) => number, fine: boolean): CatHead {
  const E = { ...CAT.eye, ...b.eye }, R = E.r, k = b.head, O: V3 = [0, CAT.head[1] + 0.02, CAT.head[2] + 0.028], h = (x: number, y: number, z: number): V3 => [O[0] + x * k, O[1] + y * k, O[2] + z * k], inv = (p: V3): V3 => [(p[0] - O[0]) / k, (p[1] - O[1]) / k, (p[2] - O[2]) / k];
  for (const [nm, m] of [['L', 1], ['R', -1]] as const) { rig.bone('x_ear' + nm, 'head', h(m * 0.031, 0.031, -0.008)); for (const e of ['x_eye', 'x_lid', 'x_low']) rig.bone(e + nm, 'head', h(m * E.x, E.y, E.z)); }
  rig.bone('x_tongue', 'jaw', h(0, b.skull.nose - 0.0133, 0.012));
  const flat = (c: string, o: Partial<Paint> = {}): Paint => ({ c, raw: true, noise: 0.04, ...o }), DARK = flat(b.rim), INK = flat('#1b1420', { ao: false }), LIP = flat(b.lip, { ao: false }), WHITE = flat('#fffaf0', { ao: false, noise: 0 }), HAIRS = { ...WHITE, hair: true, glow: 0.12 }, plain = mix(0), coat = b.coat;

  // ---------------------------------------------------------------- Schädel
  // Auge: Ebene leicht nach außen gedreht, der äußere Winkel steht höher als der innere
  const cs = Math.cos(E.out), sn = Math.sin(E.out), cl = Math.cos(E.slant), sl = Math.sin(E.slant);
  /** Punkt im Auge: x zur Schläfe hin, y nach oben, z heraus; `sl` schon eingerechnet */ const eye = (m: number, x: number, y: number, z: number): V3 => { const a = x * cl - y * sl, c = x * sl + y * cl; return [m * (E.x + a * cs + z * sn), E.y + c, E.z - a * sn + z * cs]; };
  /** Lage im Auge, 1 = Rand der Lidspalte: rund, nur zur Nase hin läuft sie in einen tiefer liegenden Winkel aus */ const slit = (x: number, y: number, z: number): [number, number] => { const px = Math.abs(x) - E.x, py = y - E.y, pz = z - E.z, a = px * cs - pz * sn, w = px * sn + pz * cs, u = a * cl + py * sl, v = -a * sl + py * cl, i = clamp01(-u / E.a), n = 2 - 0.5 * i, q = Math.abs(u) / (E.a * (1 + 0.12 * i)), r = v + E.b * 0.22 * i * i; return [(q ** n + (Math.abs(r) / (r > 0 ? E.b : E.b * 0.92)) ** n) ** (1 / n), w]; };
  // Maße aus der Ansicht: halbe Breite W auf Augenhöhe, flacher breiter Scheitel, Wangenknochen, darunter ein Keil zum schmalen Kinn. Von der Seite, an Fotos ausgemessen: Die Stirn steigt über den Augen steil und rundet erst oben zu den Ohren ab, auf Augenhöhe liegt eine weiche Kerbe, davor steht die Nase vor; die Augen sitzen weit hinten an den Seiten, das Kinn liegt zurück. Davor steht die Schnauze als eigener Körper: gerader Nasenrücken, zwei Kissen, Nase vorn
  const { W, nose: ny, crown, chin: so, broad: bw, temple: tw, form: F } = b.skull, ey = E.y, ck = b.skull.jowl, mid = (ey + ny) / 2, parts: [Field, number][] = [
    [egg([0, crown - 0.0345, -0.012], [(W - 0.0005) * tw, 0.0335, 0.043]), 0], [egg([0, crown - 0.0165, F.top[0]], [W * 0.93 * tw, 0.0162, F.top[1]], 0.12), 0.014], [bone([-W * 0.42 * tw, crown - 0.0195, -0.011], [W * 0.42 * tw, crown - 0.0195, -0.011], 0.0165, 0.0165), 0.016], [egg([0, ...F.brow[0]], F.brow[1], 0.2), 0.012], [egg([0, mid + 0.004, 0.006], [W * 0.88, 0.0255, 0.026]), 0.012], [egg([W * 0.6, ny + b.skull.cheek, 0], [W * 0.42 * ck, 0.0205 * ck, 0.0235]), 0.014],
    [egg([0, ny - 0.0115, 0.012], [0.0205 * bw, 0.0145, 0.028]), 0.013], [egg([0, ny - 0.0045, F.snout[1]], [0.0178 * bw, 0.0128, 0.0195]), b.fluff ? 0.016 : 0.012], [bone([0, F.stop[0], F.stop[1]], [0, ny + F.tip[0], F.tip[1]], F.stop[2], F.tip[2]), 0.007], [egg([0.0088 * bw, ny - 0.0056, F.snout[0]], [0.0108 * bw, 0.0092, 0.0112]), b.fluff ? 0.012 : 0.009],
  ];
  const solid: Field = (x, y, z) => { const a = Math.abs(x); let q = parts[0]![0](a, y, z); for (let i = 1; i < parts.length; i++) q = join(q, parts[i]![0](a, y, z), parts[i]![1]); return q; };
  const shape: Field = (x, y, z) => { const q = solid(x, y, z); if (z < 0.012 || q > 0.01) return q; const [e, w] = slit(x, y, z); return w < -0.004 ? q : carve(q, (e - 1) * E.b * 0.9, 0.0035); };
  /** Tiefe der Gesichtsfläche an (x, y) */ const front = (x: number, y: number, f: Field = solid) => { let a = 0.012, c = 0.085; for (let i = 0; i < 16; i++) { const q = (a + c) / 2; if (f(x, y, q) < 0) a = q; else c = q; } return a; }, on = (x: number, y: number, up = 0.0004): V3 => h(x, y, front(x, y) + up);
  /** Die Zeichnung ist für die Nase auf −0,0108 beschrieben: die Augen auf 0,005: Höhe dorthin umrechnen */ const drawn = (y: number) => (y > ey ? 0.005 + ((y - ey) * (crown - 0.005)) / (crown - ey) : 0.005 + ((y - ey) * 0.0158) / (ey - ny));
  const PINK = b.bridge ? [0.12, 0.3, 0.5, 0.7, 0.9, 1].map((t) => flat(blend(b.white, b.bridge!, t), { face: true, noise: 0.05 })) : null, onHead = (f: Coat) => (p: V3): Paint => { const [x, y0, z] = inv(p), y = drawn(y0); if (z > 0.02) { const [e, w] = slit(x, y0, z); if (e < 1.14 && w > -0.004) return DARK; } if (PINK && z > 0.04 && y > -0.014) { const p = clamp01(1.5 - Math.abs(x) / 0.0052) * clamp01((0.0045 - y) / 0.014); if (p > 0.08) return PINK[Math.min(PINK.length - 1, Math.floor(p * PINK.length))]!; } return mix(Math.abs(x) > 0.002 && y < -0.0095 && z > 0.04 ? Math.max(f(x, y, z), (x > 0 ? coat.padL : coat.padR)(x, y, z)) : f(x, y, z), lit(shape, x, y0, z, 0.0022)); };
  const fur = onHead(coat.head);
  // Maul: Unter der Lefze ist der Schädel vorn ausgeschnitten, darin sitzt der Unterkiefer als eigener Körper aus derselben Form. Geschlossen liegt die Lefze ein Stück über dem Kiefer, offen sieht man in den Rachen. Hinter dem Mundwinkel zieht die Wange mit
  const D = ny + 0.0108, chin = egg([0, ny - 0.0168, 0.0272 + so], [0.0116 * bw, 0.0094, 0.0132]), lipY = (x: number) => { const a = Math.abs(x); return ny - 0.0116 - 0.0024 * Math.min(1, a / 0.007) - 0.17 * Math.max(0, a - 0.0108); }, back = front(0.0148, lipY(0.0148)) - 0.004;
  const skull: Field = (x, y, z) => { const q = shape(x, y, z); return z < back - 0.01 ? q : Math.max(q, -Math.max(y - lipY(x) + 0.0008, back - z)); }, whole: Field = (x, y, z) => join(solid(x, y, z), chin(x, y, z), b.fluff ? 0.01 : 0.008), jaw: Field = (x, y, z) => { const up = y - lipY(x); return Math.max(whole(x, y, z) + 0.0007 + clamp01((up + 0.002) / 0.003) * 0.0014, up - 0.0008, back - 0.007 - z); };
  /** wie weit ein Punkt der Schädelhaut dem Kiefer folgt */ const follow = (x: number, y: number, z: number) => { const a = clamp01((z - back + 0.024) / 0.024), c = clamp01((lipY(x) - 0.0012 - y) / 0.0065); return a * a * (3 - 2 * a) * c * c * (3 - 2 * c); };
  const hold = (x: number, y: number, z: number): (string | number)[] => { const f = follow(...inv([x, y, z])); return f > 0.01 ? ['head', 1 - f, 'jaw', f] : ['head', 1]; };
  /** Haarstrich: Vom Maul aus strahlt das Fell über Stirn und Backen nach hinten, auf beiden Seiten gleich */ const grain = (q: V3): V3 => { const dy = q[1] - ny + 0.024, dz = 0.05 - q[2]; return [Math.sqrt(q[0] * q[0] + dy * dy + dz * dz) * k, Math.atan2(q[0], dy) * 0.036 * k, 0.1]; };
  const THROAT = flat('#4a1d26', { ao: false }), GUM = flat('#8e4b50', { ao: false }), inside = (p: V3, f: Field): Paint | null => { const [x, y, z] = inv(p), q = f(x, y, z); return q > -0.0021 || z < back - 0.0015 || y > lipY(x) + 0.003 ? null : q > -0.0042 ? GUM : THROAT; };
  s.later(function* () {
    const m = yield* skinOf(skull, [-0.07, -0.062, -0.06], [0.07, 0.058, 0.074], fine ? 0.0029 : 0.0042), part = s.begin({ skin: hold, crease: 100 });
    yield* drawSkin(m, (q) => { const p = h(...q); if (b.fluff && q[2] < 0.022) { const w = 1 + 0.022 * noise3(q[0] * 120, q[1] * 190 + 5, q[2] * 120); for (let a = 0; a < 3; a++) p[a] = O[a]! + (p[a]! - O[a]!) * w; } return s.vert(p, inside(p, solid) ?? fur(p), hold, 0, 0, 1, grain(q)); }, (q) => (q[2] > 0.02 && slit(...q)[0] < 1.3 ? 0 : coat.head(q[0], drawn(q[1]), q[2])), (a, c, e, f) => s.quad(a, c, e, f), fine ? 2 : 1); s.end(part);
  } as () => Generator<void, void, void>);
  const lump = (o: V3, r: V3, hue: (p: V3) => Paint, skin: string, n = 16) => surf(s, (u, v) => { const a = u * TAU, p = (v - 0.5) * Math.PI, c = Math.cos(p); return h(o[0] + Math.sin(a) * c * r[0], o[1] + Math.sin(p) * r[1], o[2] + Math.cos(a) * c * r[2]); }, { nu: d(n), nv: d(n * 0.6), paint: hue, skin, from: h(...o), line: false });
  s.later(function* () {
    const m = yield* skinOf(jaw, [-0.036, ny - 0.034, back - 0.014], [0.036, ny - 0.006, 0.066], fine ? 0.0026 : 0.004), part = s.begin({ skin: 'jaw', crease: 100 }), onChin = (p: V3): Paint => { const [x, y, z] = inv(p); return chin(x, y, z) < 0.0012 ? mix(coat.chin(x, y - D, z), (y - ny + 0.017) * 90 - 0.1) : b.fluff ? fur(p) : plain; };
    yield* drawSkin(m, (q) => { const p = h(...q); return s.vert(p, inside(p, whole) ?? onChin(p), 'jaw', 0, 0, 1, [p[2] - p[1] * 0.35, p[1] * 0.9 + p[0] * 0.8, 0.1]); }, () => 0, (a, c, e, f) => s.quad(a, c, e, f), 1); s.end(part);
  } as () => Generator<void, void, void>);
  lump([0, ny - 0.0133, 0.0222 + Math.max(so, 0.0051)], [0.0078, 0.0036, 0.0112], () => flat('#cc8386'), 'x_tongue', 14); // Zunge

  // ---------------------------------------------------------------- Nase und Maul
  { const N = flat(b.nose, { noise: 0.05 }), N2 = flat(shade(b.nose, 0.8), { noise: 0.05 }), z = front(0, ny); surf(s, (u, v) => { const a = u * TAU, p = (v - 0.5) * Math.PI, c = Math.cos(p), y = Math.sin(p), w = (b.fluff ? 0.0098 : 0.0082) * (0.55 + 0.5 * y); return h(Math.sin(a) * c * w, ny + y * (b.fluff ? 0.0056 : 0.005) + 0.0008 * Math.abs(Math.sin(a) * c) * Math.max(0, y), z - 0.0021 + Math.cos(a) * c * 0.0036); }, { nu: d(16), nv: d(10), paint: (_p, _u, v) => (v < 0.34 ? N2 : N), skin: 'head', from: h(0, ny, z - 0.0021), line: false });
    const HOLE = b.fluff ? flat(shade(b.nose, 0.46), { ao: false }) : INK; for (const m of [1, -1]) s.tube([h(m * 0.0024, ny - 0.0021, z + 0.0011), h(m * 0.0039, ny - 0.0012, z + 0.0006), h(m * 0.005, ny + 0.0002, z - 0.0006)], (t) => 0.00062 * k * (1 - t * 0.6), HOLE, { skin: 'head', seg: 5, steps: 5, noOcc: true, line: false });
    s.tube([on(0, ny - 0.0040), on(0, ny - 0.0070), on(0, lipY(0) + 0.0002)], 0.0008 * k, LIP, { skin: 'head', seg: 4, steps: 3, noOcc: true, line: false }); }
  for (const m of [1, -1] as const) {
    s.tube((b.fluff ? [0, 0.003, 0.006, 0.0088, 0.0108] : [0, 0.003, 0.0068, 0.0108, 0.0142]).map((x) => on(m * x, lipY(x) + 0.0002)), (b.fluff ? 0.0006 : 0.00085) * k, LIP, { skin: 'head', seg: 4, steps: 10, noOcc: true, line: false });
    if (b.fluff && m > 0) s.tube([0, 0.0016, 0.0032, 0.0046].map((x) => on(x, lipY(x) - 0.0001, 0.0006)), (t) => (0.0009 + 0.0006 * t) * k, flat('#4a3a3a', { ao: false }), { skin: 'head', seg: 5, steps: 6, noOcc: true, line: false }); // der dunkle Fleck beginnt schon an der Lippe
    if (b.fangs) { const z = front(m * 0.0066, ny - 0.0125); s.horn([h(m * 0.0066, ny - 0.0125, z - 0.0012), h(m * 0.0067, ny - 0.0136, z), h(m * 0.0066, ny - 0.0145, z - 0.0006)], 0.0007 * k, WHITE, { skin: 'head', seg: 5, steps: 3, noOcc: true, line: false }); }
  }

  // ---------------------------------------------------------------- Augen: Augapfel mit gestreifter Iris, stehender Pupille und Lichtpunkt; er dreht sich dem Blick nach
  for (const m of [1, -1] as const) {
    const S = m > 0 ? 'L' : 'R', at = (x: number, y: number, z: number): V3 => h(m * (E.x + x * cs + z * sn), E.y + y, E.z - x * sn + z * cs), EB = 'x_eye' + S, IR = [flat(b.iris, { glow: 0.15, ao: false }), flat(shade(b.iris, 0.82), { glow: 0.11, ao: false }), flat(shade(b.iris, 0.62), { glow: 0.05, ao: false })], PUP = flat('#0b0910', { ao: false, noise: 0 }), pw = b.pupil, ph = E.b * 0.76;
    const dome = (ring: (q: number, a: number) => [number, number], paint: (q: number, a: number) => Paint, n: number, r = R) => surf(s, (u, v) => { const a = u * TAU, [x, y] = ring(v, a), z = Math.sqrt(Math.max(0, r * r - x * x - y * y)); return at(x, y, z); }, { nu: d(26), nv: n, paint: (_p, u, v) => paint(v, u * TAU), skin: EB, from: at(0, 0, -0.01), line: false, noOcc: true });
    dome((q, a) => [Math.sin(a) * pw * q, Math.cos(a) * ph * q], () => PUP, 2);
    dome((q, a) => [Math.sin(a) * lerp(pw * 0.98, R * 0.985, q), Math.cos(a) * lerp(ph * 0.98, R * 0.985, q)], (q, a) => (q > 0.8 ? IR[2]! : Math.sin(a * 13 + Math.sin(a * 5) * 2) > 0.25 && q > 0.15 ? IR[1]! : IR[0]!), 5);
    const cv = Math.cos(E.out - E.verge), sv = Math.sin(E.out - E.verge), spark = (x: number, y: number): V3 => { const z = Math.sqrt(R * R - x * x - y * y) - 0.0002, q = m * x; return h(m * (E.x + q * cv + z * sv), E.y + y, E.z - q * sv + z * cv); }; // in beiden Augen an derselben Stelle der Pupille; flach auf dem Augapfel, sonst schaut der Punkt durchs geschlossene Lid
    s.ball(spark(-0.0014, 0.0028), [0.0011 * k, 0.0012 * k, 0.0003 * k], { ...WHITE, glow: 0.5 }, { skin: 'head', seg: 7, rows: 5, noOcc: true, line: false }); s.ball(spark(0.0016, -0.0028), [0.0005 * k, 0.0005 * k, 0.0003 * k], { ...WHITE, glow: 0.3 }, { skin: 'head', seg: 5, rows: 4, noOcc: true, line: false });
    // Lider: Schalen über dem Augapfel, offen verschwinden sie im Schädel
    const lid = (up: 1 | -1, bn: string) => surf(s, (u, v) => { const a = (u - 0.5) * Math.PI * 1.02, p = v * Math.PI * 0.55, r = R * 1.11; return h(...eye(m, Math.sin(a) * Math.cos(p) * r, up * Math.sin(p) * r, Math.cos(a) * Math.cos(p) * r)); }, { nu: d(16), nv: d(8), paint: (p) => { const [x, y, z] = inv(p); return mix(coat.head(x, drawn(y) + up * 0.004, Math.max(z, 0.03))); }, skin: bn, from: h(...eye(m, 0, 0, 0)), line: false, noOcc: true });
    lid(1, 'x_lid' + S); lid(-1, 'x_low' + S); s.tube([-1, -0.5, 0, 0.5, 1].map((e) => h(...eye(m, Math.sin(e * 1.4) * R * 1.105, 0.0003, Math.cos(e * 1.4) * R * 1.105))), 0.00045 * k, DARK, { skin: 'x_lid' + S, seg: 4, steps: 10, noOcc: true, line: false }); // Wimpernrand: bei geschlossenem Auge ein Bogen

    // ---------------------------------------------------------------- Ohren: Tüten mit breitem Fuß und gerundeter Spitze, innen heller, davor Haarbüschel
    // Drei Ecken je Ohr: innen vorn auf dem Scheitel, außen weiter hinten an der Schläfe, Spitze; die Muschel öffnet sich schräg nach außen. Der Fuß folgt der Schädelfläche und reicht ein Stück unter das Fell, so sitzt es überall an
    const [IX, IY, OX, OY, TX, TY] = b.ear3, [IZ, OZ, TZ] = b.earZ, nl = Math.hypot(OX - IX, IZ - OZ), nx = (IZ - OZ) / nl, nz = (OX - IX) / nl, EA = 'x_ear' + S, top = (x: number, z: number) => { let a = 0.0, c = 0.08; for (let i = 0; i < 14; i++) { const q = (a + c) / 2; if (solid(x, q, z) < 0) a = q; else c = q; } return a; }, ear = (off: number, w: number): Fn => (u, v) => {
      const e = clamp01(0.5 + (u - 0.5) * w), bulge = Math.sin(Math.PI * Math.min(1, v * 0.92)) * (1 - v * 0.35), ex = lerp(IX, OX, e), ey0 = lerp(IY, OY, e), n = 4 * e * (1 - e), x = lerp((IX + OX) / 2, TX, v) + (ex - (IX + OX) / 2) * lerp(1 - v, Math.sqrt(1 - v), b.earRound * (0.15 + 0.85 * e)) + Math.max(0, e - 0.5) * bulge * 0.0085, one = 1 - v ** 2.6, zb = lerp(lerp(IZ, OZ, e), TZ, v), cup = -one * n * lerp(0.0165, 0.004, v) * (0.35 + 0.65 * Math.min(1, v * 5)) + off * (1 - v * 0.75);
      const y = lerp(ey0, TY, Math.sin(v * Math.PI / 2 * 0.86) / Math.sin(Math.PI / 2 * 0.86)) - (1 - n) * v ** 6 * 0.001, z = zb + cup * nz; if (v > 0) return h(m * (x + cup * nx), y, z);
      return h(m * (ex + cup * nx), Math.min(ey0, top(ex + cup * nx, z)) - 0.006, z); };
    const IN = flat(b.ear, { face: true, noise: 0.1 }), IN2 = flat(shade(b.ear, 0.76), { face: true, noise: 0.1 }), IN3 = flat(shade(b.ear, 0.58), { face: true, noise: 0.1 });
    surf(s, ear(-0.0038, 1), { nu: d(14), nv: d(12), paint: () => plain, skin: EA, from: h(m * 0.034, 0.05, 0.03) }); surf(s, ear(0.0008, 0.94), { nu: d(12), nv: d(12), paint: (_p, u, v) => (Math.abs(u - 0.5) > 0.43 || v > 0.94 ? plain : v < 0.22 ? IN3 : v < 0.42 && Math.abs(u - 0.5) < 0.3 ? IN2 : IN), skin: EA, from: h(m * 0.034, 0.05, -0.05), line: false });
    const E0 = ear(0.0035, 0.9), tuft = flat(b.fluff ? '#a8a09b' : '#6b6062', { hair: true }), rows = fine ? 13 : 4; // lange helle Haare vom inneren Rand quer in die Muschel
    for (let i = 0; i < rows; i++) { const t = i / (rows - 1), u0 = 0.1 + 0.1 * (i % 3) / 2, v0 = lerp(0.2, 0.62, t), l = lerp(0.44, 0.2, t) * (1 + 0.2 * Math.sin(i * 2.9)), p = E0(u0, v0), q = E0(u0 + l * 0.75, v0 + l * 0.42), e = E0(u0 + l * 1.5, v0 + l * 0.95); q[2] += 0.0035 * k; e[2] += 0.0015 * k; s.tube([p, q, e], (w) => (fine ? 0.00062 : 0.0014) * k * (1 - w * 0.8), tuft, { skin: EA, seg: 3, steps: 5, noOcc: true, line: false, caps: false }); }

    // ---------------------------------------------------------------- Schnurrhaare und Brauen: lange weiße Borsten
    const hair = (x: number, y: number, q: V3, r: V3, w: number) => { const p: V3 = [x, y, front(x, y) - 0.001], arc = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const t = i / 8, e = 1 - t, at = (a: number): number => e * e * p[a]! + 2 * e * t * (2 * q[a]! - (p[a]! + r[a]!) / 2) + t * t * r[a]!; return h(m * at(0), at(1), at(2)); }); s.tube(arc, (t) => w * k * (1 - t * 0.78), HAIRS, { skin: 'head', seg: 3, steps: 8, noOcc: true, line: false, caps: false }); }, many = b.fangs && m < 0 ? 5 : 7;
    for (let i = 0; i < many; i++) { const t = i / (many - 1), y = ny - 0.0027 - (i % 3) * 0.0034, x = 0.0145 + (i % 2) * 0.0028; hair(x, y, [0.041 + 0.006 * Math.sin(i * 2.1), y + lerp(0.009, -0.012, t), 0.045 + so - 0.006 * (i % 2)], [0.079 + 0.012 * Math.sin(i * 1.7), y + lerp(0.007, -0.044, t), 0.038 - 0.008 * (i % 3)], 0.00042); }
    hair(0.017, ey + 0.0135, [0.021, ey + 0.032, 0.043], [0.031, ey + 0.052, 0.041], 0.00024); hair(0.0205, ey + 0.013, [0.031, ey + 0.029, 0.039], [0.049, ey + 0.042, 0.033], 0.00022);
    if (b.fluff && m > 0) for (let i = 0; i < (fine ? 14 : 4); i++) { const t = i / (fine ? 13 : 3), x = lerp(0.0095, 0.0205, t), y = ey + lerp(0.0112, 0.0082, t) + 0.0012 * Math.sin(i * 2.7), l = 0.0135 + 0.0035 * Math.sin(i * 1.9), a = lerp(0.12, 1.05, t), ex = x + Math.sin(a) * l, ye = y + Math.cos(a) * l; hair(x, y, [(x + ex) / 2 - 0.0006, (y + ye) / 2 + 0.0006, front((x + ex) / 2, (y + ye) / 2) + 0.0009], [ex, ye, front(ex, ye) + 0.0012], 0.0004); } // weißer Haarfächer über dem linken Auge
  }
  // Vom weißen Schnurrkissen stehen am oberen Rand feine helle Haare ins Schwarze
  if (b.fangs && fine) {
    const side = (y: number, z: number) => { let a = 0, c = 0.05; for (let i = 0; i < 14; i++) { const q = (a + c) / 2; if (solid(q, y, z) < 0) a = q; else c = q; } return a; }, raw = (y: number) => ey + ((y - 0.005) * (ey - ny)) / 0.0158, at = (y: number, z: number): V3 => h(side(y, z) + 0.0002, y, z);
  }
  return { h, inv, solid: (x, y, z) => solid(...inv([x, y, z])) * k, coat: (x, y, z) => { const p = inv([x, y, z]); return coat.head(p[0], drawn(p[1]), Math.min(0.0185, p[2])); } };
}
