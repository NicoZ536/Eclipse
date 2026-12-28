/** Macht aus der Textur ruhige Farbflächen: jedes Dreieck bekommt eine von wenigen Farben, Flecken gehen in ihrer Umgebung auf, und die Töne folgen den Farbregeln des Stils. */
import { Color, SRGBColorSpace } from 'three';
import { SURF } from '../../src/render/geo/Geo';
import type { Look, Stuff } from '../../src/render/imported/format';
import type { Area, Mouth, Settings, Surface, Vec3 } from './angaben';
import type { Picture } from './bild';
import type { Material, Soup } from './glb';
import { areas as areasOf, faceNormals, neighbours, type Mesh } from './netz';

export type Lab = Vec3;
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export function toLab([r, g, b]: readonly number[]): Lab {
  const l = Math.cbrt(0.4122214708 * r! + 0.5363325363 * g! + 0.0514459929 * b!), m = Math.cbrt(0.2119034982 * r! + 0.6806995451 * g! + 0.1073969566 * b!), s = Math.cbrt(0.0883024619 * r! + 0.2817188376 * g! + 0.6299787005 * b!);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function fromLab([L, a, b]: Lab): Vec3 {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => Math.min(1, Math.max(0, x))) as Vec3;
}
const labOf = (hex: string): Lab => toLab(new Color(hex).toArray());
/** Oberfläche, die ein Stoff ohne eigene Angabe bekommt */
const STUFF_SURFACE: Record<Stuff, Surface> = { stone: 'stone', rock: 'stone', wood: 'wood', bark: 'wood', metal: 'metal', cloth: 'cloth', clothB: 'cloth', leafA: 'leaf', leafB: 'leaf', moss: 'leaf', bone: 'stone', glow: 'plain', warm: 'plain' };
const far = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ---------------------------------------------------------------- Textur

function texel(map: Picture, u: number, v: number): Vec3 {
  const x = Math.min(map.width - 1, Math.floor((u - Math.floor(u)) * map.width)), y = Math.min(map.height - 1, Math.floor((v - Math.floor(v)) * map.height)), o = (y * map.width + x) * 4;
  return [map.data[o]!, map.data[o + 1]!, map.data[o + 2]!];
}
/** Probepunkte im Dreieck, nie auf dem Rand: Dort läge schon die Nachbarfläche der Textur */
const PROBES: Vec3[] = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) PROBES.push([(i + 0.4) / 4.2, (j + 0.4) / 4.2, 1 - (i + j + 0.8) / 4.2]);
export interface Probe { color: Vec3; /** mittlere Abweichung (Oklab) */ spread: number; metal: number; emissive: Vec3 }
export function probe(s: Soup, f: number): Probe {
  const m: Material = s.materials[s.material[f]!]!, sum = [0, 0, 0], glow = [0, 0, 0], labs: Lab[] = [];
  let metal = 0;
  for (const w of PROBES) {
    const mix = (list: Float32Array, size: number, k: number) => w[0] * list[f * 3 * size + k]! + w[1] * list[(f * 3 + 1) * size + k]! + w[2] * list[(f * 3 + 2) * size + k]!;
    const u = mix(s.uv, 2, 0), v = mix(s.uv, 2, 1), t = m.colorMap ? texel(m.colorMap, u, v) : null, c = [0, 1, 2].map((k) => (t ? LINEAR[t[k]!]! : 1) * m.color[k]! * mix(s.tone, 3, k));
    labs.push(toLab(c)); for (let k = 0; k < 3; k++) sum[k]! += c[k]! / PROBES.length;
    metal += ((m.metalMap ? texel(m.metalMap, u, v)[2] / 255 : 1) * m.metal) / PROBES.length;
    const e = m.emissiveMap ? texel(m.emissiveMap, u, v) : null; for (let k = 0; k < 3; k++) glow[k]! += ((e ? LINEAR[e[k]!]! : 1) * m.emissive[k]!) / PROBES.length;
  }
  const mean = toLab(sum);
  return { color: sum as Vec3, spread: labs.reduce((n, l) => n + far(l, mean), 0) / labs.length, metal, emissive: glow as Vec3 };
}
/** Trägt dieses Dreieck eine Farbkante? Dann lohnt es, es zu teilen. */
export const mixed = (s: Soup, f: number): boolean => probe(s, f).spread > 0.035;
/** Dasselbe für das Gesicht, wo auch blasse Striche zählen */
export const subtle = (s: Soup, f: number): boolean => probe(s, f).spread > 0.018;

// ---------------------------------------------------------------- Bereiche und Farben

/** Farben und Eigenschaften je Fläche. `label` je Dreieck; `area` = Nummer des Bereichs aus den Angaben, sonst −1 */
export interface Painted { looks: (Omit<Look, 'chart' | 'back'> & { area: number; /** Haut */ bare?: boolean })[]; label: Uint16Array; /** dieselben Farben, wie sie in der Textur stehen */ texture: Vec3[] }

const inside = (box: [Vec3, Vec3], p: Vec3) => p.every((v, k) => v >= Math.min(box[0][k]!, box[1][k]!) && v <= Math.max(box[0][k]!, box[1][k]!));
/** Mittelpunkte der Gruppen einer Farbmenge: vom hellsten Gewicht aus immer die fernste Farbe dazu, dann verschieben. Ohne Zufall, also immer gleich. */
function cluster(labs: Lab[], weight: Float64Array, faces: number[], count: number, least: number): Lab[] {
  if (!faces.length) return [];
  const mean: Lab = [0, 0, 0]; let all = 0;
  for (const f of faces) { all += weight[f]!; for (let k = 0; k < 3; k++) mean[k]! += labs[f]![k]! * weight[f]!; }
  const centers: Lab[] = [mean.map((v) => v / (all || 1)) as Lab], gap = new Float64Array(faces.length).fill(Infinity);
  while (centers.length < count) {
    const last = centers[centers.length - 1]!; let best = -1, at = -1;
    faces.forEach((f, i) => { gap[i] = Math.min(gap[i]!, far(labs[f]!, last)); const score = gap[i]! ** 2 * Math.sqrt(weight[f]!); if (score > best) { best = score; at = i; } });
    if (gap[at]! < least) break;
    centers.push([...labs[faces[at]!]!] as Lab);
  }
  for (let round = 0; round < 12; round++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (const f of faces) { const q = sum[nearest(centers, labs[f]!)]!, w = weight[f]!; for (let k = 0; k < 3; k++) q[k]! += labs[f]![k]! * w; q[3]! += w; }
    sum.forEach((q, i) => { if (q[3]) centers[i] = [q[0]! / q[3], q[1]! / q[3], q[2]! / q[3]]; });
  }
  // Was sich kaum unterscheidet, wird eine Fläche
  for (let i = 0; i < centers.length; i++) for (let j = centers.length - 1; j > i; j--) if (far(centers[i]!, centers[j]!) < least) centers.splice(j, 1);
  return centers;
}
function nearest(centers: Lab[], c: Lab): number { let best = 0, d = Infinity; centers.forEach((q, i) => { const e = far(q, c); if (e < d) { d = e; best = i; } }); return best; }

/** So viel Farbabstand (Oklab) wiegt eine ganz andersfarbige Nachbarschaft auf */
const CALM = 0.12;
/** Am Kopf viel weniger: Der Mund ist nur ein schmaler Strich, die Haut darum schluckt ihn sonst */
const CALM_HEAD = 0.03;
/** Zieht Flächen glatt: Ein Dreieck folgt seinen Nachbarn, wenn seine Farbe das zulässt; Reste unter `least` m² gehen in der Nachbarfläche auf. */
function calm(mesh: Mesh, size: Float64Array, label: Uint16Array, cost: (f: number, l: number) => number, locked: (l: number) => boolean, leastAt: (f: number) => number, pullAt: (f: number) => number) {
  const near = neighbours(mesh), n = label.length;
  for (let round = 0; round < 12; round++) {
    let moved = 0;
    for (let f = 0; f < n; f++) {
      if (locked(label[f]!)) continue;
      const around = near[f]!, rim = around.reduce((s, e) => s + e.length, 0) || 1, score = (l: number) => cost(f, l) + pullAt(f) * (1 - around.reduce((s, e) => s + (label[e.to] === l ? e.length : 0), 0) / rim);
      let best = label[f]!, low = score(best) - 1e-9;
      for (const e of around) { const l = label[e.to]!; if (l === best || locked(l)) continue; const c = score(l); if (c < low) { low = c; best = l; } }
      if (best !== label[f]) { label[f] = best; moved++; }
    }
    if (!moved) break;
  }
  for (let round = 0; round < 4; round++) {
    const seen = new Uint8Array(n); let moved = false;
    for (let f = 0; f < n; f++) {
      if (seen[f]) continue;
      const patch = [f], own = label[f]!, border = new Map<number, number>(); let total = 0; seen[f] = 1;
      for (let i = 0; i < patch.length; i++) { const p = patch[i]!; total += size[p]!; for (const e of near[p]!) { if (label[e.to] !== own) border.set(label[e.to]!, (border.get(label[e.to]!) ?? 0) + e.length); else if (!seen[e.to]) { seen[e.to] = 1; patch.push(e.to); } } }
      if (total >= leastAt(f) || locked(own) || !border.size) continue;
      const to = [...border].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
      if (locked(to)) continue;
      for (const p of patch) label[p] = to;
      moved = true;
    }
    if (!moved) break;
  }
}

/** Farbregeln aus GRAFIKSTIL.md und GRAFIKSTIL-UMSETZUNG.md */
export function styled(c: Vec3, o: { env: boolean; glow: boolean; vivid: boolean; wash: boolean }): Vec3 {
  const color = new Color(...c), hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl, SRGBColorSpace);
  if (o.wash && !o.glow) {
    if (o.env) hsl.l = 0.46 + hsl.l * 0.42;
    else if (hsl.l > 0.075) { hsl.s *= hsl.s > 0.5 ? 0.7 : 0.85; hsl.l **= 0.7; } // Dunkles Leder und Eisen bleiben dunkel, Mitten werden heller
  }
  const red = hsl.h < 0.035 || hsl.h > 0.965;
  if (o.glow) { if (red && hsl.s > 0.6) hsl.h = 0.065; } // Rot gehört den Angriffen: Glut statt Rot
  else {
    hsl.s = Math.min(hsl.s, o.vivid || !o.env ? 0.65 : 0.25);
    if (red && hsl.s > 0.42 && hsl.l > 0.25) hsl.s = 0.42;
    hsl.l = Math.min(0.95, Math.max(0.055, hsl.l));
  }
  return color.setHSL(hsl.h, hsl.s, hsl.l, SRGBColorSpace).toArray() as Vec3;
}
const lum = ([r, g, b]: readonly number[]) => 0.3 * r! + 0.6 * g! + 0.1 * b!;
/** mittlere Helligkeit einer Fläche in Spielerfarbe: Der Shader macht daraus `Farbe × (Helligkeit × 1,9 + 0,12)` */
const TINT_LUM = 0.42;
/** Hautton: Der Schatten auf der Haut darf dunkler sein, der Farbton muss passen */
const SKIN = 0.06, isSkin = (l: Lab, skin: Lab) => Math.hypot((l[0] - skin[0]) * 0.35, l[1] - skin[1], l[2] - skin[2]) < SKIN;
/** So viel mehr als Helligkeit zählt der Farbton beim Zusammenfassen: Dunkelbraunes Leder und dunkelblaues Tuch bleiben getrennt */
const HUE = 1.7, heavy = ([L, a, b]: Lab, k: number): Lab => [L, a * k, b * k];
/** Farben für Haut, Haar, Augen und Mund */
const HEAD_COLORS = 14;
/** Helme und Masken brauchen weniger, sonst zerfallen sie in Flecken, die sich nicht mehr vereinfachen lassen */
const HELMET_COLORS = 10;

/** Seitliche Lage der Nasenspitze: Mitte der vordersten Punkte knapp über dem Mund */
export function noseAt(P: ArrayLike<number>, y: number): number {
  const near: { x: number; z: number }[] = [];
  for (let i = 0; i < P.length; i += 3) if (P[i + 1]! > y && P[i + 1]! < y + 0.07) near.push({ x: P[i]!, z: P[i + 2]! });
  near.sort((a, b) => b.z - a.z); const tip = near.slice(0, Math.max(1, Math.round(near.length * 0.01)));
  return tip.length ? tip.reduce((sum, p) => sum + p.x, 0) / tip.length : 0;
}
/** So weit (m) wölbt sich das Gesicht von der Mundmitte zu den Winkeln zurück */
const LIP_DEPTH = 0.03;
/** Liegt der Punkt auf den Lippen? `more` vergrößert die Form rundum (m). Die Tiefe prüft `front`. */
export function onMouth(m: Mouth, x: number, y: number, more = 0): boolean {
  const half = (m.width ?? 0.05) / 2, side = (x - (m.x ?? 0)) / half, middle = m.y + (m.smile ?? 0.006) * side ** 2;
  if (Math.abs(x - (m.x ?? 0)) > half + more) return false;
  return Math.abs(y - middle) <= ((m.height ?? 0.009) / 2) * Math.sqrt(Math.max(0, 1 - side ** 2)) + more;
}

/** `faceFrom` = Höhe (m), ab der bei Zweibeinern der Kopf beginnt: Augen, Brauen und Mund sind klein und bekommen eigene, feinere Farben */
export function paint(s: Soup, mesh: Mesh, o: Settings, faceFrom = Infinity): Painted {
  const n = mesh.T.length / 3, size = areasOf(faceNormals(mesh)), probes = Array.from({ length: n }, (_, f) => probe(s, f)), labs = probes.map((p) => toLab(p.color)), rules: Area[] = [...(o.areas ?? []), ...(o.mouth ? [{ paint: o.mouth.paint, tones: 1, stipple: true, noise: 0.03 }] : [])], MOUTH = o.mouth ? rules.length - 1 : -1;
  const middle = (f: number): Vec3 => [0, 1, 2].map((k) => (mesh.P[mesh.T[f * 3]! * 3 + k]! + mesh.P[mesh.T[f * 3 + 1]! * 3 + k]! + mesh.P[mesh.T[f * 3 + 2]! * 3 + k]!) / 3) as Vec3;
  // 1. Wem gehört ein Dreieck: Bereich der Angaben, sonst leuchtend, metallisch oder gewöhnlich
  const wanted = rules.map((r) => (r.color ? labOf(r.color) : null)), GLOW = rules.length, METAL = GLOW + 1, HEAD = GLOW + 2, REST = GLOW + 3, high = (f: number) => middle(f)[1] > faceFrom, face = !!o.skin;
  // Der Mund sitzt auf der vordersten Fläche des Gesichts, nicht am Hinterkopf
  const lips = new Set<number>();
  if (o.mouth) {
    const found = labs.flatMap((_, f) => { const p = middle(f); return onMouth(o.mouth!, p[0], p[1]) ? [{ f, z: p[2] }] : []; }), front = Math.max(...found.map((q) => q.z));
    for (const q of found) if (q.z > front - LIP_DEPTH) lips.add(q.f);
  }
  const plain = o.kind === 'item' ? Number.MAX_VALUE : 0;
  const owner = probes.map((p, f) => {
    if (lips.has(f)) return MOUTH;
    // Passen mehrere Bereiche, gewinnt der mit der ähnlichsten Farbe; ein Kasten ohne Farbe gilt bei Figuren und Requisiten immer, bei Gegenständen (Stoffzonen) nur für den Rest
    let hit = -1, low = Infinity;
    rules.forEach((r, i) => { if (i === MOUTH) return; const d = wanted[i] ? far(wanted[i]!, labs[f]!) : r.within ?? plain; if ((!wanted[i] || d <= (r.within ?? 0.09)) && d < low && (!r.box || inside(r.box, middle(f)))) { hit = i; low = d; } });
    return hit >= 0 ? hit : Math.max(...p.emissive) > 0.12 ? GLOW : p.metal > 0.55 ? METAL : high(f) ? HEAD : REST;
  });
  for (const [i, r] of rules.entries()) if (!owner.includes(i)) console.warn(`  Bereich ${i + 1} (${r.color ?? 'Kasten'}) trifft keine Fläche`);
  // 2. Farben je Gruppe
  const weighed = labs.map((l) => heavy(l, HUE));
  const centers: { lab: Lab; group: number }[] = [], label = new Uint16Array(n);
  for (let g = 0; g <= REST; g++) {
    const faces: number[] = []; owner.forEach((w, f) => { if (w === g) faces.push(f); });
    const source = g === GLOW ? probes.map((p) => heavy(toLab(p.emissive), HUE)) : weighed, first = centers.length, found = cluster(source, size, faces, g === REST ? o.colors ?? 16 : g === HEAD ? (face ? HEAD_COLORS : HELMET_COLORS) : rules[g]?.tones ?? (g === METAL ? 4 : 2), g === HEAD ? 0.04 : 0.05);
    for (const lab of found) centers.push({ lab: heavy(lab, 1 / HUE), group: g });
    for (const f of faces) label[f] = first + nearest(found, source[f]!);
  }
  // 3. Flächen beruhigen. Leuchtendes ist oft klein und bleibt.
  const glowing = (l: number) => centers[l]!.group === GLOW || centers[l]!.group === MOUTH || (rules[centers[l]!.group]?.glow ?? 0) > 0;
  calm(mesh, size, label, (f, l) => far(heavy(centers[l]!.lab, HUE), weighed[f]!), glowing, (f) => (o.specks ?? (o.kind === 'item' ? 0.8 : high(f) ? (face ? 0.25 : 0.6) : 12)) / 1e4, (f) => (face && high(f) ? CALM_HEAD : CALM));
  // 4. Töne nach den Regeln des Stils
  const skin = o.skin ? labOf(o.skin.color) : null, wish = o.skin?.paint ? labOf(o.skin.paint) : null, env = o.kind === 'prop', looks = centers.map(({ lab, group }) => {
    const bare = !!skin && group >= HEAD && isSkin(lab, skin), r: Area = rules[group] ?? (bare ? { stipple: true, noise: 0.05 } : {}), glow = r.glow ?? (r.stuff === 'glow' || r.stuff === 'warm' ? 0.8 : group === GLOW ? 0.8 : 0), metal = r.metal ?? (group === METAL ? 0.4 : 0), surf = r.surf ?? (r.stuff ? STUFF_SURFACE[r.stuff] : group === METAL ? 'metal' : o.surf ?? 'stone');
    const base = r.paint ? (new Color(r.paint).toArray() as Vec3) : fromLab(lab), c = bare && wish ? fromLab(lab.map((v, k) => v + (wish[k]! - skin[k]!)) as Lab) : r.tint || r.paint ? base : styled(base, { env, glow: glow > 0, vivid: !!r.vivid, wash: o.wash ?? true });
    return { c, area: group < rules.length ? group : -1, ...(bare ? { bare } : {}), noise: r.noise ?? o.noise ?? (glow ? 0 : 0.14), ...(metal ? { metal } : {}), ...(glow ? { glow } : {}), ...(r.tint ? { tint: r.tint } : {}), ...(r.stipple ?? o.stipple ? { stipple: true } : {}), ...(r.angle !== undefined ? { angle: r.angle } : {}), ...(env ? { surf: SURF[surf] } : {}), ...(r.tone ? { tone: r.tone } : {}), ...(r.stuff ? { stuff: r.stuff, k: 1 } : {}), ...(r.sway ? { sway: r.sway } : {}) } satisfies Painted['looks'][number];
  });
  // Stoffe des Gebiets: gemerkt wird nur, wie viel heller oder dunkler eine Farbe als ihr Stoff im Mittel ist
  const stuffs = new Map<string, { sum: number; all: number }>();
  label.forEach((l, f) => { const { stuff, c } = looks[l]!; if (!stuff) return; const s = stuffs.get(stuff) ?? { sum: 0, all: 0 }; s.sum += lum(c) * size[f]!; s.all += size[f]!; stuffs.set(stuff, s); });
  for (const l of looks) { const s = l.stuff && stuffs.get(l.stuff); if (s && s.sum) l.k = Math.round(Math.min(1.3, Math.max(0.72, (lum(l.c) * s.all) / s.sum)) * 100) / 100; }
  // Spielerfarbe: Der Grundton wird grau, seine Abstufung bleibt
  for (const [i, r] of rules.entries()) {
    if (!r.tint || r.paint) continue;
    let sum = 0, all = 0; label.forEach((l, f) => { if (looks[l]!.area === i) { sum += lum(looks[l]!.c) * size[f]!; all += size[f]!; } });
    const k = all && sum ? TINT_LUM / (sum / all) : 1;
    for (const l of looks) if (l.area === i) { const v = Math.min(0.75, lum(l.c) * k); l.c = [v * 0.98, v * 0.98, v * 1.04]; }
  }
  return { ...merged(looks, label, (i) => !!(rules[i]?.bones || rules[i]?.keep)), texture: centers.map(({ lab }) => fromLab(lab)) };
}
/** Bereiche, die am Ende gleich aussehen, werden einer: Sonst hält ihre unsichtbare Grenze beim Vereinfachen Punkte fest, die anderswo fehlen. `own` = Bereich mit eigenen Knochen, er bleibt für sich. */
function merged(looks: Painted['looks'], label: Uint16Array, own: (area: number) => boolean): Pick<Painted, 'looks' | 'label'> {
  const kinds = new Map<string, number>(), kept: Painted['looks'] = [];
  const to = looks.map((look) => {
    const key = JSON.stringify({ ...look, area: own(look.area) ? look.area : -1 }); let at = kinds.get(key);
    if (at === undefined) { kinds.set(key, (at = kept.length)); kept.push(look); }
    return at;
  });
  return { looks: kept, label: label.map((l) => to[l]!) };
}
