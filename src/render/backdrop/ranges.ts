import * as THREE from 'three';
import { Rng } from '../../core/rng';
import { fbm2, noise2, noise3, ridge3 } from '../core/noise';
import { box, lathe, Part, type V3 } from '../geo/Part';
import { DISPLAY_GLSL, NIGHT_GLSL, type NightUniforms } from './nightGlsl';

const VERT = /* glsl */`attribute vec4 aR; varying vec3 vP,vN; varying vec4 vR; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vR=aR; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */`varying vec3 vP,vN; varying vec4 vR; ${NIGHT_GLSL}
void main(){ vec3 n=normalize(vN),v=normalize(vP-cameraPosition); vec2 q=sunQ(v); float r=length(q),dist=distance(vP,cameraPosition);
 vec2 L=-q/max(r,.4); vec2 n2=vec2(dot(n,uSunX),dot(n,uSunY)); float lam=dot(n2,L); float near=exp(-max(r-1.2,0.)*.34);
 // Streiflicht der Korona: zugewandte Flanken hell, Gegenseite Tusche; Kämme glimmen
 float tone=.05+.95*smoothstep(-.05,.85,lam)*mix(.10,1.,near); tone+=.16*smoothstep(.55,.95,n.y)*near; tone*=vR.z; float crest=smoothstep(.93,1.,vR.y)*near; tone+=crest*.35;
 float hz=clamp(vR.x+(1.-vR.x)*smoothstep(-1.,-20.-dist*.12,vP.y),0.,1.); float ht=hazeTone(q);
 // Strichlage nach Flanke: links- und rechtsgeneigte Fallstriche, in den Tiefen gekreuzt
 float k=1./(4.+dist*.05); vec3 p=vP+.05*dist*.02*sin(vP.yzx*.9); float side=step(0.,n.x); vec3 A=mix(vec3(.90,.42,.2),vec3(.90,-.42,.2),side),B=mix(vec3(.25,-.95,.2),vec3(.25,.95,.2),side);
 float c=dot(p,A)*k*8.,c2=dot(p,B)*k*8.; float ink=lineSet(c,max(length(vec2(dFdx(c),dFdy(c))),1e-6),clamp(1.02-tone*1.08,0.,.82)); ink=max(ink,lineSet(c2,max(length(vec2(dFdx(c2),dFdy(c2))),1e-6),clamp((.30-tone)*2.,0.,.5)));
 vec3 hc=nightWash(ht); float hl=lineSet(vP.y*k*9.+.3*sin(vP.x*k*.7),max(fwidth(vP.y*k*9.),1e-6),.34*(1.-ht)); hc=mix(hc,nightInk(ht),hl*smoothstep(.35,.9,hz)*.8);
 vec3 wash=mix(nightWash(tone*.80),hc,hz), line=mix(nightInk(tone),hc,hz*.80); gl_FragColor=vec4(mix(wash,line,ink*(1.-hz*.55)),1.);
 ${DISPLAY_GLSL} }`;

/** Sammelt facettierte Bergteile; aR = Dunst, Höhenlage (1 = Kamm), Grundton, frei. */
class Massif {
  pos: number[] = []; nor: number[] = []; r: number[] = [];
  add(p: Part, haze: number, tone = 1, crest?: (v: number) => number) {
    const { v, f } = p; for (let i = 0; i < f.length; i += 3) {
      const a = f[i]! * 3, b = f[i + 1]! * 3, c = f[i + 2]! * 3, ux = v[b]! - v[a]!, uy = v[b + 1]! - v[a + 1]!, uz = v[b + 2]! - v[a + 2]!, wx = v[c]! - v[a]!, wy = v[c + 1]! - v[a + 1]!, wz = v[c + 2]! - v[a + 2]!;
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z) || 1;
      for (const q of [a, b, c]) { this.pos.push(v[q]!, v[q + 1]!, v[q + 2]!); this.nor.push(x / l, y / l, z / l); this.r.push(haze, crest ? crest(q / 3) : 0, tone, 0); }
    } return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(this.r), 4)); g.computeBoundingSphere(); return g; }
}
interface Range { d: number; haze: number; /** halbe Talbreite */ gap: number; /** Höhe Talmitte / Flanken / Zacken über Augenhöhe */ low: number; high: number; jag: number; freq: number; seed: number; n: number; rows: number; depth: number; w: number }
/** Bergkette quer zum Blick: Kammlinie mit Talöffnung, darunter Sporne und Rinnen. */
function range(o: Range): { part: Part; top: (x: number) => number; crest: (v: number) => number } {
  const top = (x: number) => { const s = Math.min(1, Math.max(0, (Math.abs(x) - o.gap) / (o.gap * 1.7))), e = s * s * (3 - 2 * s), rg = ridge3(x * o.freq, 1.7, o.seed, 4, o.seed); return o.low + (o.high - o.low) * e * (0.75 + 0.5 * noise2(x * o.freq * 0.5, o.seed, 3)) + (rg - 0.55) * 2.6 * o.jag * (0.75 + 0.5 * e) + (noise2(x * o.freq * 9, 2, o.seed) - 0.5) * o.jag * 0.22; };
  const p = new Part(), nx = o.n + 1, floor = -o.d * 0.42; for (let j = 0; j <= o.rows; j++) for (let i = 0; i <= o.n; i++) {
    const s = j / o.rows, x = (i / o.n - 0.5) * o.w, h = top(x), y = h + (floor - h) * s ** 1.15, f = o.freq * 1.9, spur = ridge3(x * f + s * 0.5, s * 1.1, o.seed + 5, 3, o.seed);
    p.vert(x + (noise3(x * f * 2, s * 6, 1, o.seed) - 0.5) * (o.w / o.n) * 0.8 * (j ? 1 : 0), y + (j ? (noise3(x * f * 2.5, s * 9, 4, o.seed) - 0.5) * o.jag * 0.35 : 0), -o.d + o.depth * (s + (spur - 0.5) * 1.5 * Math.sin(Math.min(1, s * 1.6 + 0.08) * Math.PI)));
  }
  for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.n; i++) { const a = j * nx + i, b = a + nx; (i + j) % 2 ? p.tri(a, b, b + 1).tri(a, b + 1, a + 1) : p.tri(a, b, a + 1).tri(a + 1, b, b + 1); }
  return { part: p, top, crest: (v) => (v < nx ? 1 : 0.6 * (1 - Math.floor(v / nx) / o.rows)) };
}
/** Tanne als gestaffelte, ausgefranste Kegel */
function pine(h: number, r: Rng): Part { const p = new Part(); for (let i = 0; i < 4; i++) { const t = i / 4, w = h * 0.24 * (1 - t * 0.82) * r.range(0.8, 1.2), y = h * (0.1 + t * 0.72), hh = h * 0.36, s = p.v.length / 3; for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + i; p.vert(Math.sin(a) * w, y - (k % 2) * h * 0.05, Math.cos(a) * w); } const c = p.vert(r.range(-0.02, 0.02) * h, y + hh, 0); for (let k = 0; k < 5; k++) p.tri(s + k, s + ((k + 1) % 5), c); } return p; }
/** Ruinenturm mit gebrochener Krone und Schießscharten */
function tower(rad: number, h: number, sides: number, seed: number, broken: number): Part {
  const p = lathe([[rad * 1.25, 0], [rad * 1.12, h * 0.1], [rad, h * 0.16], [rad * 0.96, h * 0.4], [rad * 0.93, h * 0.62], [rad * 0.92, h * 0.8], [rad * 1.16, h * 0.84], [rad * 1.16, h * 0.9], [rad * 1.12, h]], sides, 0, true).rotY(seed);
  p.breakTop(h * (1 - broken), h * 0.16 * (broken + 0.25), 1.2 / rad, seed); for (let i = 0; i < sides; i += 2) { const a = (i / sides) * 6.283 + seed; p.add(box(rad * 0.34, h * 0.085, rad * 0.24, 0, 1).rotY(a).move(Math.sin(a) * rad * 1.08, h * (0.985 - broken * 1.4), Math.cos(a) * rad * 1.08)); } return p;
}
/** gotische Spitze */
const spire = (rad: number, h: number, seed: number): Part => lathe([[rad, 0], [rad * 0.94, h * 0.45], [rad * 1.2, h * 0.47], [rad * 1.18, h * 0.51], [rad * 0.8, h * 0.54], [rad * 0.32, h * 0.8], [0.001, h]], 6, 0, false).rotY(seed);
/** verfallene Bogenbrücke über die Schlucht; Lücke in der Mitte */
function viaduct(x0: number, x1: number, y: number, depth: number, piers: number, w: number, cut: [number, number]): Part {
  const p = new Part(), n = piers * 12, span = (x1 - x0) / piers, strip = (from: number, to: number) => { let prev: number[] | null = null; for (let i = from; i <= to; i++) { const x = x0 + ((x1 - x0) * i) / n, u = (((x - x0) / span) % 1 + 1) % 1, a = (u - 0.5) / 0.38, arch = Math.abs(a) < 1 ? y - w * 1.0 - span * 0.55 * (1 - Math.sqrt(1 - a * a)) - (Math.abs(a) > 0.96 ? depth * 0.5 : 0) : y - depth, jag = Math.min(i - from, to - i) < 3 ? noise2(i * 0.7, x0) * w * 1.5 : 0, up = y - jag + (noise2(x * 0.9, 3) - 0.5) * w * 0.3;
    const q = [p.vert(x, up, w), p.vert(x, arch, w), p.vert(x, up, -w), p.vert(x, arch, -w)]; if (prev) { p.quad(prev[0]!, prev[1]!, q[1]!, q[0]!); p.quad(prev[2]!, prev[0]!, q[0]!, q[2]!); p.quad(prev[1]!, prev[3]!, q[3]!, q[1]!); } prev = q; } };
  strip(0, Math.round(n * cut[0])); strip(Math.round(n * cut[1]), n); for (let i = 0; i <= piers; i++) { const x = x0 + span * i; if ((i / piers > cut[0] && i / piers < cut[1])) continue; p.add(box(w * 0.9, depth, w * 2.6, 0, 1).taper(0, depth, 1.25, 1).move(x, y - depth, 0)); } return p;
}

/** Felskörper von oben nach unten aufgebaut: Umriss mit Klüften, Schichtstufen und Kanten. Oberkante bei y = 0, Mitte 0/0. */
export function crag(rx: number, rz: number, h: number, seed: number, o: { sides?: number; rows?: number; flare?: number; top?: number; strata?: number; lean?: V3 } = {}): Part {
  const S = o.sides ?? 40, R = o.rows ?? 16, p = new Part(), lean = o.lean ?? [0, 0, 0];
  const rad = (a: number, t: number) => { const c = Math.cos(a), s = Math.sin(a), y = t * h, col = ridge3(c * 1.9 + seed, y * 0.05, s * 1.9, 3, seed), st = noise3(Math.floor(y * (o.strata ?? 0.5) + noise2(c * 2, s * 2, seed) * 2), Math.round(a * 3), seed, seed); return 1 + fbm2(c * 1.1 + seed, s * 1.1, 2, seed) * 0.4 - (1 - col) * 0.42 * Math.min(1, 0.35 + t * 3) + (st - 0.5) * 0.2 + (o.flare ?? 0.5) * t; };
  for (let j = 0; j <= R; j++) { const t = (j / R) ** 1.35; for (let i = 0; i < S; i++) { const a = (i / S) * 6.283, k = rad(a, t); p.vert(Math.sin(a) * rx * k + lean[0] * t, -h * t + (noise2(i * 0.6, j, seed) - 0.5) * (h / R) * 0.7 * (j ? 1 : 0.25), Math.cos(a) * rz * k + lean[2] * t); } }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const m = (i + 1) % S, a = j * S + i, b = j * S + m, c = a + S, d = b + S; (i + j) % 2 ? p.tri(a, c, d).tri(a, d, b) : p.tri(a, c, b).tri(b, c, d); }
  let prev = 0; const bed = (x: number, z: number, k: number) => { const q = noise2(x * 3.2, z * 3.2, seed) * 0.7 + noise2(x * 7, z * 7, seed + 1) * 0.3; return (o.top ?? 1) * ((Math.floor(q * 5) / 5 - 0.45) * 0.34 + (q - 0.5) * 0.08) * Math.min(1, Math.max(0, (k - 0.42) * 4)); };
  for (const k of [0.95, 0.86, 0.76, 0.65, 0.53, 0.4, 0.22]) { const s = p.v.length / 3; for (let i = 0; i < S; i++) { const a = (i / S) * 6.283, q = rad(a, 0) * k, x = Math.sin(a), z = Math.cos(a); p.vert(x * rx * q, bed(x * k, z * k, k), z * rz * q); } for (let i = 0; i < S; i++) { const m = (i + 1) % S; p.quad(prev + i, prev + m, s + m, s + i); } prev = s; }
  const c = p.vert(0, 0, 0); for (let i = 0; i < S; i++) p.tri(prev + i, prev + ((i + 1) % S), c); return p.autoUV();
}

/** Steilwand aus senkrechten Felssäulen verschiedener Höhe, mit Fugen und Schichtabsätzen; nur die dem Blick zugewandte Seite. */
function bluff(rx: number, rz: number, h: number, seed: number, cells: number): Part {
  const p = new Part(), S = cells * 7, R = 34, V = (u: number, t: number): V3 => {
    const a = (u - 0.5) * 4.1, w = u * cells + (noise2(u * 9, t * 4.5, seed) - 0.5) * 1.7, id = Math.floor(w), f = w - id, joint = Math.min(1, Math.min(f, 1 - f) * 5), H = noise3(id * 1.9, 3.7, 0.5, seed), top = (H - 0.5) * h * 0.24 - Math.abs(u - 0.5) * h * 0.1, y = top + (-h - top) * t ** 1.2, bed = Math.floor(y * 0.42 + H * 5 + noise2(u * 14, 1, seed)), step = noise3(id * 2.3, bed * 1.7, 0.5, seed + 3) - 0.5;
    const k = 1 + (noise3(id * 2.7, 9.1, 0.5, seed) - 0.5) * 0.34 - (1 - joint) * 0.10 + step * 0.13 + t * 0.42 + fbm2(u * 22, y * 0.35, 2, seed) * 0.05 + fbm2(u * 3 + 5, y * 0.16, 2, seed + 7) * 0.13; return [Math.sin(a) * rx * k, y + (noise2(u * 40, t * 30, seed) - 0.5) * 0.5, Math.cos(a) * rz * k]; };
  for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) p.vert(...V(i / S, j / R)); const n = S + 1;
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * n + i, b = a + n; (i * 7 + j * 3) % 5 > 2 ? p.tri(a, b, b + 1).tri(a, b + 1, a + 1) : p.tri(a, b, a + 1).tri(a + 1, b, b + 1); }
  const s = p.v.length / 3; for (let i = 0; i <= S; i++) { const [x, y, z] = V(i / S, 0); p.vert(x * 0.72, y + 0.5 + noise2(i, seed) * 0.8, z * 0.72 - 1); } for (let i = 0; i < S; i++) p.quad(i, i + 1, s + i + 1, s + i); return p;
}

/** Alle Fernschichten in einem Netz. Ursprung = Kameraort (y = Augenhöhe 0), Talachse = -Z. */
export function createRanges(u: NightUniforms): THREE.Mesh {
  const m = new Massif(), r = new Rng(77);
  const layers: Range[] = [
    { d: 520, haze: 0.80, gap: 60, low: 8, high: 74, jag: 20, freq: 0.022, seed: 3, n: 170, rows: 5, depth: 90, w: 1100 },
    { d: 350, haze: 0.62, gap: 52, low: 0, high: 58, jag: 17, freq: 0.034, seed: 8, n: 170, rows: 7, depth: 70, w: 760 },
    { d: 225, haze: 0.42, gap: 34, low: -14, high: 40, jag: 11, freq: 0.066, seed: 12, n: 170, rows: 9, depth: 50, w: 480 },
    { d: 135, haze: 0.24, gap: 22, low: -17, high: 25, jag: 7, freq: 0.12, seed: 21, n: 150, rows: 11, depth: 32, w: 300 },
    { d: 78, haze: 0.10, gap: 14, low: -14.5, high: 13, jag: 4.2, freq: 0.2, seed: 34, n: 130, rows: 12, depth: 20, w: 170 },
  ];
  const tops = layers.map((l) => { const g = range(l); m.add(g.part, l.haze, 1, g.crest); return g.top; });
  // Zitadelle unter der Finsternis, auf dem fernen Kamm
  for (let i = 0; i < 15; i++) { const x = (i - 7) * 5.2 + r.range(-1.6, 1.6), k = 1 - Math.abs(i - 7) / 9, y = tops[1]!(x) - 6; m.add(spire(r.range(2, 3.3) * (0.7 + k * 0.6), 12 + 40 * k * k * r.range(0.75, 1.1), i).move(x, y, -352 + r.range(-6, 6)), 0.5, 0.8); }
  // Ruinentürme auf den Schultern
  for (const [x, l, rad, h, b] of [[-31, 3, 2.3, 17, 0.12], [-24.5, 3, 1.5, 9, 0.35], [39, 3, 2.6, 15, 0.3], [-62, 2, 3.4, 26, 0.1], [54, 2, 3, 24, 0.05], [63, 2, 2.2, 14, 0.4], [22.5, 4, 1.5, 9.5, 0.22], [27, 4, 1, 5, 0.4]] as const) m.add(tower(rad, h, 9, x, b).move(x, tops[l]!(x) - 1.6, -layers[l]!.d + 1), layers[l]!.haze * 0.9, 0.9);
  m.add(viaduct(-36, 36, -7.5, 34, 7, 1.5, [0.40, 0.66]).move(0, 0, -112), 0.2, 0.95);
  // Wälder: dichter an den Kämmen, in Gruppen
  for (const [l, n, h] of [[2, 150, 6.5], [3, 230, 4.4], [4, 210, 3.1]] as const) { const L = layers[l]!; for (let i = 0; i < n; i++) { const x = r.range(-0.42, 0.42) * L.w; if (noise2(x * 0.09, l, 5) < 0.42) continue; const s = r.next() ** 1.6 * 0.22, t = tops[l]!(x); m.add(pine(h * r.range(0.7, 1.35), r).move(x, t + (-L.d * 0.42 - t) * s ** 1.15 - 0.5, -L.d + L.depth * s * 1.6 + 0.4), L.haze * 0.92, 0.55); } }
  // Schluchtwände im Mittelgrund
  m.add(bluff(10, 13, 46, 5, 13).move(-23, 9, -44).scale(1.5), 0.02, 0.8); m.add(bluff(6, 9, 38, 9, 9).move(-13, -0.5, -49).scale(1.5), 0.05, 0.85); m.add(bluff(11, 11, 46, 14, 13).move(25.5, 9.5, -46).scale(1.5), 0.03, 0.8);
  const mesh = new THREE.Mesh(m.build(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG })); return mesh;
}
