/** Übernimmt Skelett und Hautgewichte der GLB: verteilt sie auf die Spielknochen, trennt links und rechts und bindet selbst nur, was die GLB nicht hergibt (fehlende Glieder, Kiefer, Tuch, Haare, Waffen). */
import { Vector3 } from 'three';
import type { Rig } from '../../src/render/figures/core/rig';
import { fitTo, posedBones, standingOf, toStance, type Fitted, type Measures } from './anpassung';
import type { Settings, Vec3 } from './angaben';
import { SLOTS, type Soup } from './glb';
import { bind, capped, held, loose, matches, soften, stiffen, type Bone, type Skinned, type Weights } from './gewichte';
import type { Joint } from './haltung';
import { LIMBS, coreCount, limbBones, mirrored, sided, type Side } from './namen';
import { followBelow } from './lagen';
import { pointNormals, type Mesh } from './netz';
import { assign, limbName, type Assignment } from './zuordnung';
import type { Template } from './vorbild';

export interface Takeover { rig: Rig; bound: Weights; fitted: Fitted; report: SkeletonReport }
export interface SkeletonReport {
  /** Knochen in der GLB */ bones: number; /** was zu melden ist, Wichtiges zuerst */ gaps: string[]; notes: string[];
  /** je Knochen der GLB: Name, Lage im Modell (m), Spielknochen */ table: { name: string; at: Vec3; to: string }[]; ratios: Record<string, number>; /** Anteil der Punkte, die der Umwandler selbst gebunden hat */ own: number;
}
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const SIDES = ['L', 'R'] as const, PAIRS = ['fore', 'hind'] as const;

/**
 * `old` = Netz des bisherigen Modells, `bones` = dessen Knochen mit Dicke. `rules` nennt nach dem Anpassen je Punkt die erlaubten Knochen und ob ein Bereich der Angaben sie verlangt.
 * Verschiebt die Punkte des Netzes in die Grundhaltung.
 */
export function takeOver(mesh: Mesh, soup: Soup, s: Settings, t: Template, old: Skinned, bones: Bone[], rules: (joints: readonly Joint[]) => { allowed: (v: number) => readonly number[] | null; asked: (v: number) => boolean }, cell: number): Takeover {
  const figure = t.figure!, { rig } = figure, sk = soup.skeleton!, skin = soup.skin!, m = rig.names.length, n = mesh.P.length / 3, mass = new Float64Array(sk.names.length);
  skin.index.forEach((b, i) => { mass[b]! += skin.weight[i]!; });
  const a = assign(sk, mass, rig, s.skeleton ?? {}), W = spread(mesh, soup, a, rig, [...t.own, ...(s.without ?? [])]), sure = Float64Array.from({ length: n }, (_, v) => { let sum = 0; for (let b = 0; b < m; b++) sum += W[v * m + b]!; return sum; });
  for (let v = 0; v < n; v++) for (let b = 0; b < m; b++) W[v * m + b]! /= sure[v]! || 1;
  dropStrays(W, rig, n); separate(mesh, W, a, rig); soften(mesh, W, m, 2);
  const hipsAt = a.at.get('legL') ?? a.at.get('legR'); const shift = rig.kind !== 'quad' && hipsAt ? followBelow(mesh, W, m, coreCount(rig.kind), { low: hemOf(mesh, a), high: hipsAt[1] }) : null;
  const fitted = fitTo(rig, figure.quad?.spec, standingOf(figure), a, s.pose?.joints ?? {}, measure(mesh, W, rig, old), s.skeleton?.fit === false, !!s.skeleton?.ownHead);
  // Eigene Bindung für alles, was die GLB nicht kennt; an ihrem Rand geht sie weich in die übernommenen Gewichte über
  const free = new Set(rig.names.flatMap((name, i) => (ownBone(name, i) ? [i] : []))), { allowed, asked } = rules(fitted.joints); let own = 0;
  if (bones.some((b) => free.has(b.id)) || sure.some((x) => !x)) {
    const posed = posedBones(bones, fitted, figure.tip), w = bind(mesh, rig, posed, allowed, cell), foreign = strangers(mesh, W, rig, posed, a), jaw = rig.kind === 'quad' ? rig.id('jaw') : -1, head = rig.id('head');
    for (let v = 0; v < n; v++) {
      const all = !sure[v] || asked(v); let share = 0;
      const mine = [0, 1, 2, 3].map((k) => [w.index[v * 4 + k]!, w.weight[v * 4 + k]!] as [number, number]).filter(([b, x]) => x > 0 && (all || (free.has(b) && !foreign(b, v)))).map(([b, x]): [number, number] => [b, b === jaw && !all ? x * W[v * m + head]! : x]); // der Kiefer ist ein Teil des Kopfs
      for (const [, x] of mine) share += x; if (share <= 0) continue; if (share > 0.5) own++;
      for (let b = 0; b < m; b++) W[v * m + b]! *= 1 - share; for (const [b, x] of mine) W[v * m + b]! += x;
    }
  }
  stiffen(mesh, W, m); const bound = capped(W, n, rig.names.map((_, i) => i));
  shift?.forEach((x, i) => { mesh.P[i]! += x; }); toStance(mesh.P, bound, fitted.joints, rig.kind === 'quad');
  return { rig: fitted.rig, bound, fitted, report: { bones: sk.names.length, gaps: gapsOf(a), notes: [...a.notes, ...warnings(fitted)], ratios: fitted.ratios, own: own / n, table: sk.names.map((name, i) => ({ name, at: [0, 1, 2].map((k) => sk.pos[i * 3 + k]!) as Vec3, to: a.shares[i]!.map(([b, x]) => (x > 0.99 ? b : `${b} ${Math.round(x * 100)} %`)).join(' + ') })) } };

  /** Bindet der Umwandler diesen Knochen selbst? */
  function ownBone(name: string, i: number): boolean {
    if (a.missing.some((g) => limbBones(a.kind, g.pair, g.side).includes(name))) return true;
    if (Object.values(s.skeleton?.bones ?? {}).includes(name)) return false;
    return name === 'jaw' || loose(name) || held(name) || (i >= coreCount(rig.kind) && !(a.at.has('tail0') && /^tail\d+$/.test(name)));
  }
}

/** Gewichte der GLB als Tafel Punkt × Spielknochen; Ecken am selben Ort werden gemittelt. Was an Knochen aus `without` hinge, bekommt der nächste darüber. */
function spread(mesh: Mesh, soup: Soup, a: Assignment, rig: Rig, without: readonly string[]): Float64Array {
  const m = rig.names.length, W = new Float64Array((mesh.P.length / 3) * m), { index, weight } = soup.skin!, free = (b: number): number => (rig.parent[b]! >= 0 && without.some((p) => matches(p, rig.names[b]!)) ? free(rig.parent[b]!) : b), to = a.shares.map((l) => l.map(([b, x]) => [free(rig.id(b)), x] as const));
  mesh.T.forEach((v, c) => { for (let k = 0; k < SLOTS; k++) { const w = weight[c * SLOTS + k]!; if (w) for (const [b, x] of to[index[c * SLOTS + k]!]!) W[v * m + b]! += w * x; } });
  return W;
}
/** Knochen, die weiter als zwei Gelenke vom stärksten entfernt sind, haben dort nichts zu suchen (Hand am Oberschenkel) */
function dropStrays(W: Float64Array, rig: Rig, n: number) {
  const m = rig.names.length, up = (b: number) => { const l = [b]; while (rig.parent[b]! >= 0) l.push((b = rig.parent[b]!)); return l; }, ways = rig.names.map((_, i) => up(i)), far = ways.map((x) => ways.map((y) => { const i = x.findIndex((b) => y.includes(b)); return i + y.indexOf(x[i]!); }));
  for (let v = 0; v < n; v++) {
    let best = 0, sum = 0; for (let b = 1; b < m; b++) if (W[v * m + b]! > W[v * m + best]!) best = b;
    for (let b = 0; b < m; b++) if (far[best]![b]! > 3) W[v * m + b] = 0; else sum += W[v * m + b]!;
    if (sum) for (let b = 0; b < m; b++) W[v * m + b]! /= sum;
  }
}
/**
 * Links und rechts trennen. Hängt ein Punkt an beiden Seiten, bekommt seine eigene Seite alles; an der Mittelnaht (Schritt, Brust zwischen den Vorderbeinen) übernimmt der Rumpf.
 * Die Innenseiten der Schenkel liegen auch an der Mitte, zeigen aber zur Seite und gehören dem Bein.
 */
function separate(mesh: Mesh, W: Float64Array, a: Assignment, rig: Rig) {
  const m = rig.names.length, N = pointNormals(mesh), n = mesh.P.length / 3;
  for (const pair of PAIRS) {
    const limb = LIMBS[rig.kind][pair], sides = SIDES.map((s) => limbBones(rig.kind, pair, s).map((b) => rig.id(b))), roots = SIDES.map((s) => new Set([rig.id(sided(limb.bones[0], s))])), torso = rig.id(limb.parent);
    const tops = SIDES.map((s) => a.at.get(sided(limb.bones[0], s))).filter((p) => p !== undefined); if (!tops.length) continue;
    const half = tops.reduce((s, p) => s + Math.abs(p[0] - a.mid), 0) / tops.length, height = tops.reduce((s, p) => s + p[1], 0) / tops.length, band = Math.max(0.012, half * 0.4), other = (b: number) => rig.id(mirrored(rig.names[b]!));
    for (let v = 0; v < n; v++) {
      const sum = sides.map((l) => l.reduce((s, b) => s + W[v * m + b]!, 0)) as [number, number]; if (!sum[0] && !sum[1]) continue;
      const x = mesh.P[v * 3]! - a.mid, y = mesh.P[v * 3 + 1]!, flat = 1 - Math.abs(N[v * 3]!), seam = flat * smooth(1 - (height - 1 * half - y) / (1.5 * half)), mine = Math.max(...sum) > 0.75 * (sum[0] + sum[1]) ? (sum[0] >= sum[1] ? 0 : 1) : x > 0 ? 0 : 1;
      for (const b of sides[1 - mine]!) { const w = W[v * m + b]!; if (!w) continue; W[v * m + b] = 0; W[v * m + torso]! += w * seam; W[v * m + other(b)]! += w * (1 - seam); }
      const reach = smooth((x * (mine ? -1 : 1)) / band), over = x * (mine ? -1 : 1) < -band ? 1 : seam;
      for (const b of roots[mine]!) { const w = W[v * m + b]! * (1 - reach) * over; W[v * m + b]! -= w; W[v * m + torso]! += w; }
    }
  }
}
/**
 * Tuch und Haar des bisherigen Modells greifen nur nach dem, was zu ihnen gehören kann: nie nach einem Arm, an dem sie nicht hängen,
 * und nach einem Bein nur so weit hinunter, wie das neue Modell dort Stoff hat. Sonst zieht ein kurzer Lendenschurz an Wade und Hand.
 */
function strangers(mesh: Mesh, W: Float64Array, rig: Rig, posed: readonly Bone[], a: Assignment): (bone: number, v: number) => boolean {
  if (rig.kind === 'quad') return () => false;
  const m = rig.names.length, core = coreCount(rig.kind), limbs = PAIRS.flatMap((pair) => SIDES.map((s) => ({ arm: pair === 'fore', bones: limbBones(rig.kind, pair, s).map((b) => rig.id(b)) })));
  const rootOf = (b: number) => { let i = b; while (i >= core) i = rig.parent[i]!; return i; }, low = new Map<number, number>();
  for (const { id, a, b } of posed) if (id >= core) low.set(rootOf(id), Math.min(low.get(rootOf(id)) ?? Infinity, a[1], b[1]));
  const hem = hemOf(mesh, a);
  return (bone, v) => {
    if (bone < core || held(rig.names[bone]!)) return false;
    const root = rootOf(bone);
    return limbs.some((l) => !l.bones.includes(root) && l.bones.reduce((sum, b) => sum + W[v * m + b]!, 0) > 0.6 && (l.arm || mesh.P[v * 3 + 1]! < Math.max(hem, low.get(root) ?? -Infinity) - 0.05));
  };
}
/** Saum: So weit reicht der Stoff von der Hüfte hinunter. Ein Rock oder Schurz geht über die Mitte, nackte Beine nicht, auch wenn sie sich fast berühren. */
export function hemOf(mesh: Mesh, a: Pick<Assignment, 'at' | 'kind' | 'mid'>): number {
  const hips = SIDES.map((s) => a.at.get(sided(LIMBS[a.kind].hind.bones[0], s))).filter((p) => p !== undefined); if (!hips.length) return -Infinity;
  const top = Math.min(...hips.map((p) => p[1])), band = 0.04, filled = new Set<number>(), { P, T } = mesh, bandAt = (y: number) => Math.floor((top - y) / band);
  for (let t = 0; t < T.length; t += 3) {
    let low = Infinity, high = -Infinity; // Höhen, in denen das Dreieck die Mitte überquert
    for (let e = 0; e < 3; e++) {
      const p = T[t + e]! * 3, q = T[t + ((e + 1) % 3)]! * 3, x = P[p]! - a.mid, z = P[q]! - a.mid; if (x * z > 0 || x === z) continue;
      const y = P[p + 1]! + ((P[q + 1]! - P[p + 1]!) * x) / (x - z); low = Math.min(low, y); high = Math.max(high, y);
    }
    if (high < low) continue;
    for (let k = bandAt(high); k <= bandAt(low); k++) filled.add(k);
  }
  let k = 0; while (filled.has(k)) k++;
  return top - k * band;
}
/** Maße des Modells an den übernommenen Gewichten */
function measure(mesh: Mesh, W: Float64Array, rig: Rig, old: Skinned): Measures {
  const m = rig.names.length, n = mesh.P.length / 3, { P } = mesh, known = new Map<string, number[]>();
  const points = (names: string[]): number[] => { const key = names.join(); let l = known.get(key); if (!l) { const ids = names.filter((b) => rig.has(b)).map((b) => rig.id(b)); l = []; for (let v = 0; v < n; v++) if (ids.reduce((s, b) => s + W[v * m + b]!, 0) > 0.5) l.push(v); known.set(key, l); } return l; };
  /** Größe eines Teils: Ausdehnung seiner Fläche ohne die äußersten vier Hundertstel. So zählt nicht, wie dicht ein Netz ist, und kaum, was innen verborgen liegt oder als Horn herausragt. */
  const spanOf = (at: ArrayLike<number>, faces: ArrayLike<number>, part: Set<number>) => {
    const spots: { c: Vector3; area: number }[] = []; let all = 0;
    for (let t = 0; t < faces.length; t += 3) {
      const tri = [faces[t]!, faces[t + 1]!, faces[t + 2]!]; if (!tri.every((v) => part.has(v))) continue;
      const [p, q, r] = tri.map((v) => new Vector3(at[v * 3], at[v * 3 + 1], at[v * 3 + 2])) as [Vector3, Vector3, Vector3], c = p.clone().add(q).add(r).divideScalar(3), area = q.sub(p).cross(r.sub(p)).length(); all += area; spots.push({ c, area });
    }
    const width = (k: number) => { spots.sort((a, b) => a.c.getComponent(k) - b.c.getComponent(k)); let sum = 0, low = NaN, high = 0; for (const { c, area } of spots) { sum += area; if (Number.isNaN(low) && sum > all * 0.04) low = c.getComponent(k); if (sum < all * 0.96) high = c.getComponent(k); } return high - low; };
    return spots.length > 8 ? width(0) + width(1) + width(2) : 0;
  };
  const place = (v: number): Vec3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!], heads = ['head', 'jaw'].filter((b) => rig.has(b)).map((b) => rig.id(b)), before = new Set<number>();
  for (let v = 0; v < old.count; v++) { let best = 0; for (let k = 1; k < 4; k++) if (old.weight[v * 4 + k]! > old.weight[v * 4 + best]!) best = k; if (heads.includes(old.index[v * 4 + best]!)) before.add(v); }
  const now = spanOf(P, mesh.T, new Set(points(['head', 'jaw']))), was = spanOf(old.position, old.faces, before);
  return {
    head: now && was ? Math.min(1.6, Math.max(0.6, now / was)) : 1,
    sole: (side, pair) => { const foot = sided(LIMBS[rig.kind][pair].bones[2], side), l = points(rig.kind === 'quad' ? [foot] : [foot, 'toe' + side]); return l.length ? l.reduce((low, v) => Math.min(low, P[v * 3 + 1]!), Infinity) : null; },
    center: (bone) => { const l = points([bone]); return l.length < 6 ? null : (l.reduce((s, v) => { const p = place(v); return [s[0] + p[0] / l.length, s[1] + p[1] / l.length, s[2] + p[2] / l.length] as Vec3; }, [0, 0, 0] as Vec3)); },
    reach: (bone, from) => { const l = points([bone]); return l.length < 6 ? null : l.reduce((far, v) => Math.max(far, P[v * 3 + 2]! - from[2]), 0); },
  };
}
const gapsOf = (a: Assignment): string[] => [...a.missing.map((g) => `${limbName(a.kind, g.pair, g.side as Side)} fehlt (${g.why}). Der Umwandler bindet es selbst.`), ...(a.tailMissing ? ['Schwanz fehlt. Der Umwandler bindet ihn selbst; hat das Modell keinen: "without": ["tail*"].'] : [])];
/** Maße, bei denen die Bewegungen sichtbar anders wirken */
function warnings(f: Fitted): string[] {
  return Object.entries(f.ratios).filter(([, r]) => r < 0.75 || r > 1.33).map(([part, r]) => `${part}: ${r.toFixed(2).replace('.', ',')}-fache Größe gegenüber dem bisherigen Modell${part === 'Arm' ? ', Schläge reichen im Bild entsprechend anders' : ''}`);
}
