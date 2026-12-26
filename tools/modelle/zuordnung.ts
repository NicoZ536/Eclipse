/**
 * Findet im Skelett der GLB die Knochen des Spiels. Die Lage der Ketten entscheidet, Namen helfen nur (namen.ts): Beim Generator fehlen Glieder, heißen falsch oder tragen mittendrin namenlose Knochen.
 * Rumpf ist der Weg von der Wurzel zum Kopf. Was davon abzweigt, wird nach Seite, Höhe und Länge zu Arm, Bein oder Schwanz; alles Übrige bewegt sich mit dem Knochen, an dem es hängt.
 */
import type { Rig } from '../../src/render/figures/core/rig';
import type { Vec3 } from './angaben';
import type { Skeleton } from './glb';
import { matches } from './gewichte';
import { LIMBS, limbBones, meaningOf, meaningOfBone, sided, type Kind, type Meaning, type Side } from './namen';

type Pair = 'fore' | 'hind';
export type Share = [bone: string, share: number];
export interface Gap { pair: Pair; side: Side; why: string }
export interface Assignment {
  kind: Kind; /** Mittelebene des Modells */ mid: number;
  /** je Knochen der GLB seine Anteile an Spielknochen */ shares: Share[][];
  /** Lage der gefundenen Spielknochen in der Haltung der GLB */ at: Map<string, Vec3>; /** Spitze des Schwanzes */ tailTip?: Vec3;
  /** Glieder, die das Skelett nicht hergibt */ missing: Gap[]; /** Die Figur hat einen Schwanz, das Skelett nicht */ tailMissing: boolean;
  notes: string[];
}
export interface HandMade { /** Knochen der GLB → Spielknochen, '' = gehört zum Elternknochen */ bones?: Record<string, string>; /** Spielknochen, die der Umwandler selbst bindet */ own?: readonly string[] }

const SIDE: Record<Side, string> = { L: 'links', R: 'rechts' };
export const limbName = (kind: Kind, pair: Pair, side: Side): string => `${LIMBS[kind][pair].name} ${SIDE[side]}`;
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dist = (a: Vec3, b: Vec3) => Math.hypot(...minus(a, b));
const median = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
const lengthOf = (l: Vec3[]) => l.reduce((s, p, i) => (i ? s + dist(p, l[i - 1]!) : 0), 0);
/** Punkt auf einem Linienzug, `t` = Anteil seiner Länge */
function pointOn(l: Vec3[], t: number): Vec3 {
  let way = lengthOf(l) * t;
  for (let i = 1; i < l.length; i++) { const d = dist(l[i]!, l[i - 1]!); if (way <= d || i === l.length - 1) return mix(l[i - 1]!, l[i]!, d ? Math.min(1, way / d) : 0); way -= d; }
  return l[0]!;
}
/** Verteilt einen Wert auf die zwei nächsten Mitten */
function between(bones: string[], centers: number[], v: number): Share[] {
  let i = 0; while (i < centers.length - 1 && v > centers[i + 1]!) i++;
  if (i === centers.length - 1 || v <= centers[i]!) return [[bones[i]!, 1]];
  const f = (v - centers[i]!) / (centers[i + 1]! - centers[i]!); return ([[bones[i]!, 1 - f], [bones[i + 1]!, f]] as Share[]).filter(([, s]) => s > 1e-6);
}

interface Chain { pair: Pair; side: Side; /** Wurzel bis Spitze */ path: number[]; all: number[]; /** Gelenke im Weg: oben, Mitte, Ende */ joints: [number, number, number]; mass: number; length: number }

/** `mass` = Summe der Gewichte je Knochen. Wirft, wenn sich nicht einmal Rumpf und Kopf finden lassen. */
export function assign(sk: Skeleton, mass: ArrayLike<number>, rig: Rig, hand: HandMade = {}): Assignment {
  const kind = rig.kind, count = sk.names.length, notes: string[] = [], P = Array.from({ length: count }, (_, i): Vec3 => [sk.pos[i * 3]!, sk.pos[i * 3 + 1]!, sk.pos[i * 3 + 2]!]);
  const children = P.map((_, i) => sk.parent.flatMap((p, j) => (p === i ? [j] : []))), below = (i: number): number[] => [i, ...children[i]!.flatMap(below)], ownWish = (bone: string) => (hand.own ?? []).some((p) => matches(p, bone));
  const pathTo = (i: number, from = -1): number[] => { const l: number[] = []; for (let j = i; j >= 0; j = sk.parent[j]!) { l.unshift(j); if (j === from) break; } return l; };
  for (const name of Object.keys(hand.bones ?? {})) if (!sk.names.includes(name)) throw new Error(`\`skeleton.bones\`: Knochen ${name} gibt es in der GLB nicht`);
  const firm = sk.names.map((n) => hand.bones?.[n]), meaning = sk.names.map((n, i): Meaning | null => { const b = firm[i]; if (b === undefined) return meaningOf(n, kind); if (b && !rig.has(b)) throw new Error(`\`skeleton.bones\`: Spielknochen ${b} gibt es nicht`); return b ? meaningOfBone(b) : { part: 'loose' }; });
  const tall = Math.max(...P.map((p) => p[1])), size = Math.max(...[0, 1, 2].map((k) => Math.max(...P.map((p) => p[k]!)) - Math.min(...P.map((p) => p[k]!))));

  // 1. Rumpf: der Weg von der Wurzel zum Kopf
  const roots = P.flatMap((_, i) => (sk.parent[i]! < 0 ? [i] : [])).sort((a, b) => below(b).length - below(a).length || a - b), root = roots[0]!;
  const ahead = (i: number) => (kind === 'quad' ? P[i]![2] + P[i]![1] * 0.5 : P[i]![1]), rough = median(P.map((p) => p[0])), heads = below(root).filter((i) => meaning[i]?.part === 'head' && ahead(i) > median(P.map((_, j) => ahead(j))));
  const headEnd = heads.length ? heads.reduce((a, b) => (pathTo(b).length > pathTo(a).length ? b : a)) : below(root).filter((i) => !children[i]!.length && Math.abs(P[i]![0] - rough) < size * 0.05).sort((a, b) => ahead(b) - ahead(a) || a - b)[0];
  if (headEnd === undefined || headEnd === root) throw new Error('weder Rumpf noch Kopf zu erkennen');
  const main = pathTo(headEnd), onMain = new Set(main), mid = main.reduce((s, i) => s + P[i]![0], 0) / main.length;
  const stance = median(P.filter((p) => p[1] < tall * 0.25).map((p) => Math.abs(p[0] - mid)).filter((x) => x > tall * 0.01)) || tall * 0.08, band = stance * 0.35;

  // 2. Abzweige einordnen. Führt ein Knochen zu mehreren Seiten, gehört er noch zum Rumpf.
  const trunk = new Set<number>(), attached = new Map<number, number>(), branches: { from: number; at: number }[] = [], found: Chain[] = [], gaps: Gap[] = []; let tail: number[] = [];
  const sideOf = (path: number[]): Side | null => { const far = path.slice(path.length >> 1), x = far.reduce((s, i) => s + P[i]![0] - mid, 0) / far.length; return Math.abs(x) < band ? null : x > 0 ? 'L' : 'R'; };
  const queue = [...main.flatMap((i) => children[i]!.filter((c) => !onMain.has(c)).map((c) => ({ from: c, at: i }))), ...roots.slice(1).map((c) => ({ from: c, at: root }))];
  while (queue.length) {
    const { from, at } = queue.shift()!, all = below(from), ends = all.filter((i) => !children[i]!.length), sides = new Set(ends.map((e) => sideOf(pathTo(e, from)))), own = meaning[from]?.part;
    const same = all.filter((i) => meaning[i]?.part === own && meaning[i]?.side === meaning[from]?.side).length, limbLike = (own === 'fore' || own === 'hind') && same * 2 >= all.length;
    const fork = all.length > 1 && !limbLike && (sides.size > 1 || (own === 'trunk' && all.some((i) => { const p = meaning[i]?.part; return p === 'fore' || p === 'hind' || p === 'tail'; })));
    if (fork) { trunk.add(from); queue.push(...children[from]!.map((c) => ({ from: c, at: from }))); if (own && own !== 'trunk') notes.push(`„${sk.names[from]}“ verzweigt sich zu beiden Seiten und zählt darum zum Rumpf`); }
    else branches.push({ from, at });
  }
  const headFrom = headStart();
  /** Mitte des Rumpfs auf seiner langen Achse: davor sitzen Vorderbeine, darüber Arme */
  const waist = middle();
  for (const b of branches) place(b.from, b.at);
  for (const pair of ['fore', 'hind'] as const) for (const side of ['L', 'R'] as const) settleLimb(pair, side);

  // 3. Lagen und Anteile
  const at = new Map<string, Vec3>(), shares: Share[][] = P.map(() => []), limbOf = new Map(found.map((c) => [`${c.pair}${c.side}`, c]));
  for (const c of found) takeLimb(c);
  const line = trunkLine(), axis = kind === 'quad' ? 2 : 1;
  const tailTip = takeTrunkAndHead();
  const tailMissing = rig.has('tail0') && !at.has('tail0');
  // Was nirgends dazugehört, folgt dem Knochen, an dem es hängt
  const follow = (i: number): Share[] => { if (shares[i]!.length) return shares[i]!; const p = attached.get(i) ?? sk.parent[i]!; return (shares[i] = p >= 0 ? follow(p) : [['hips', 1]]); };
  P.forEach((_, i) => follow(i));
  sk.names.forEach((_, i) => { const b = firm[i]; if (b) { shares[i] = [[b, 1]]; if (!at.has(b)) at.set(b, P[i]!); } });
  return { kind, mid, shares, at, ...(tailTip ? { tailTip } : {}), missing: gaps, tailMissing, notes };

  /** Liegen die Ansätze der Glieder in zwei Gruppen, teilt ihre Mitte sie; sonst die Mitte des Rumpfs */
  function middle(): number {
    const k = kind === 'quad' ? 2 : 1, tops = branches.map((b) => below(b.from)).filter((l) => l.length > 2 && sideOf(l) && (kind === 'biped' || Math.min(...l.map((i) => P[i]![1])) < tall * 0.3)).map((l) => P[l[0]!]![k]!), high = Math.max(...tops), low = Math.min(...tops);
    if (tops.length > 1 && high - low > tall * 0.2) return (high + low) / 2;
    return kind === 'quad' ? median([...main.slice(0, headFrom), ...trunk].map((i) => P[i]![2])) : tall * 0.66;
  }
  /** Stelle auf dem Weg, an der der Hals beginnt */
  function headStart(): number {
    const isHead = main.map((i) => meaning[i]?.part === 'head');
    for (let i = 1; i < main.length; i++) if (isHead[i] && isHead.slice(i).filter(Boolean).length * 2 >= main.length - i) return i;
    let last = 0; main.forEach((i, k) => { if (branches.some((b) => b.at === i && sideOf(below(b.from)))) last = k; }); notes.push('Kopf und Hals tragen keine bekannten Namen, sie folgen aus der Lage'); return Math.min(main.length - 1, last + 1);
  }
  function place(from: number, at: number) {
    const all = below(from), end = all.reduce((a, b) => (lengthOf(pathTo(b, from).map((i) => P[i]!)) > lengthOf(pathTo(a, from).map((i) => P[i]!)) + 1e-9 ? b : a), from); let path = pathTo(end, from); attached.set(from, at);
    const votes = new Map<string, number>(); for (const i of all) { const m = meaning[i]; if (m && m.part !== 'loose') { const key = m.part === 'fore' || m.part === 'hind' ? `${m.part}${m.side ?? ''}` : m.part; votes.set(key, (votes.get(key) ?? 0) + (firm[i] ? 1000 : 1)); } }
    const [label = '', trust = 0] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [], wished = trust >= 1000, named = /^(fore|hind)([LR]?)$/.exec(label);
    const side = wished && named?.[2] ? (named[2] as Side) : label === 'tail' && Math.min(...all.map((i) => P[i]![1])) > tall * 0.12 ? null : sideOf(path), low = Math.min(...all.map((i) => P[i]![1])), top = P[path.find((i) => Math.abs(P[i]![0] - mid) > band) ?? from]!;
    if (!side) { // Mitte: Schwanz oder ein loser Teil (Umhang, Kiefer), der mit seinem Elternknochen geht
      if (all.length > 1 && (label === 'tail' || (kind === 'quad' && !label && P[end]![2] < waist && P[end]![2] < P[at]![2])) && path.length > tail.length) { if (label !== 'tail') notes.push(`Kette ab „${sk.names[from]}“ liegt hinten in der Mitte und zählt als Schwanz`); tail = path; }
      return;
    }
    const grounded = low < tall * (kind === 'quad' ? 0.25 : 0.16), upper = kind === 'quad' ? top[2] > waist : top[1] > waist;
    const pair: Pair = wished && named ? (named[1] as Pair) : upper ? 'fore' : 'hind', limb = wished || (kind === 'quad' ? grounded : pair === 'fore' || grounded);
    if (!named && (all.length < 3 || !limb)) return;
    if (!limb || path.length < 3) { if (named) gaps.push({ pair, side, why: `die Kette „${sk.names[from]}“ hört nach ${path.length} Knochen auf` }); return; }
    const said = named && (named[1] !== pair || (named[2] && named[2] !== side));
    if (said) notes.push(`Kette ab „${sk.names[from]}“ heißt ${limbName(kind, named[1] as Pair, (named[2] || side) as Side)}, liegt aber als ${limbName(kind, pair, side)}; es zählt die Lage`);
    else if (named) for (const i of path) { const m = meaning[i]; if (m && (m.part === 'fore' || m.part === 'hind' ? m.part !== pair || (m.side && m.side !== side) : m.part !== 'loose')) notes.push(`„${sk.names[i]}“ gehört der Lage nach zum ${limbName(kind, pair, side)}`); }
    // Führt die Kette an der Hand vorbei in einen Finger, zählt der Weg zur Hand trotzdem
    const joints = pick(path, pair); if (!joints) { gaps.push({ pair, side, why: `in der Kette „${sk.names[from]}“ fehlen Gelenke` }); return; }
    path = path.slice(); found.push({ pair, side, path, all, joints, mass: all.reduce((s, i) => s + mass[i]!, 0), length: lengthOf(path.slice(joints[0]).map((i) => P[i]!)) });
  }
  /** Welche drei Knochen eines Wegs sind Hüfte, Knie und Knöchel (Schulter, Ellbogen, Hand)? Namen zuerst, sonst die Teilung, die den Gliedern des Spiels am nächsten kommt. */
  function pick(path: number[], pair: Pair): [number, number, number] | null {
    const bones = LIMBS[kind][pair].bones, role = bones.map((b) => path.findIndex((i) => meaning[i]?.role === b)); if (role.every((r) => r >= 0) && role[0]! < role[1]! && role[1]! < role[2]!) return role as [number, number, number];
    const p = path.map((i) => P[i]!), rest = bones.map((b) => rig.at(sided(b, 'L')) as Vec3), l0 = dist(rest[0]!, rest[1]!), l1 = dist(rest[1]!, rest[2]!);
    // Knochen in der Mittelebene und ein Schlüsselbein kommen vor dem ersten Gelenk
    let a = p.findIndex((q) => Math.abs(q[0] - mid) > band); if (a < 0) a = 0;
    if (kind === 'biped' && pair === 'fore' && path.length - a >= 4 && dist(p[a]!, p[a + 1]!) < 0.75 * dist(p[a + 1]!, p[a + 2]!)) a++;
    if (path.length - a < 3) a = path.length - 3; if (a < 0) return null;
    const goal = kind === 'quad' ? 0.18 : pair === 'hind' ? rest[2]![1] / rest[0]![1] : 0; let best: [number, number, number] | null = null, low = Infinity;
    for (let b = a + 1; b < path.length - 1; b++) for (let c = b + 1; c < path.length; c++) {
      const u = lengthOf(p.slice(a, b + 1)), v = lengthOf(p.slice(b, c + 1)), over = lengthOf(p.slice(c)); if (u + v < 1e-6) continue;
      const height = kind === 'quad' || pair === 'hind' ? Math.max(0, Math.abs(p[c]![1] / Math.max(1e-6, p[a]![1]) - goal) - (kind === 'quad' ? 0.08 : 0.03)) : Math.max(0, over / (u + v) - 0.35);
      const cost = Math.abs(u / (u + v) - l0 / (l0 + l1)) * 2 + height * 3 + (c - a - 2) * 0.04; if (cost < low - 1e-9) { low = cost; best = [a, b, c]; }
    }
    return best;
  }
  /** Eine Kette je Glied; fehlt sie oder taugt sie nichts, bindet der Umwandler selbst. */
  function settleLimb(pair: Pair, side: Side) {
    const mine = found.filter((c) => c.pair === pair && c.side === side).sort((a, b) => b.mass - a.mass || b.length - a.length), other = found.filter((c) => c.pair === pair && c.side !== side).sort((a, b) => b.mass - a.mass)[0], name = limbName(kind, pair, side);
    let why = gaps.find((g) => g.pair === pair && g.side === side)?.why ?? 'im Skelett der GLB gibt es keine Kette dafür'; for (let i = gaps.length - 1; i >= 0; i--) if (gaps[i]!.pair === pair && gaps[i]!.side === side) gaps.splice(i, 1);
    const drop = (c: Chain) => { found.splice(found.indexOf(c), 1); }; for (const extra of mine.slice(1)) { drop(extra); notes.push(`Zweite Kette für ${name} (ab „${sk.names[extra.path[0]!]}“) bleibt unbenutzt`); }
    const c = mine[0];
    if (c) {
      if (limbBones(kind, pair, side).some(ownWish)) { drop(c); why = 'so in den Angaben verlangt'; }
      else if (other && c.mass < other.mass * 0.12) { drop(c); why = 'die Kette trägt fast keine Gewichte'; }
      else if (other && c.length < other.length * 0.55) { drop(c); why = 'die Kette ist viel kürzer als die der Gegenseite'; }
      else { if (other && c.length > other.length * 1.3) notes.push(`${name} ist im Skelett ${Math.round((c.length / other.length - 1) * 100)} % länger als die Gegenseite`); return; }
    }
    gaps.push({ pair, side, why });
  }
  function takeLimb({ pair, side, path, joints: [a, b, c] }: Chain) {
    const [upper, middle, end] = LIMBS[kind][pair].bones.map((n) => sided(n, side)) as [string, string, string], put = (bone: string, k: number) => at.set(bone, P[path[k]!]!); put(upper, a); put(middle, b); put(end, c);
    const collar = kind === 'biped' && pair === 'fore' ? path.findIndex((i, k) => k < a && (meaning[i]?.role === 'sh' || Math.abs(P[i]![0] - mid) > band * 0.5)) : -1; if (collar >= 0) put('sh' + side, collar);
    let toe = kind === 'biped' && pair === 'hind' ? path.findIndex((i) => meaning[i]?.role === 'toe') : -1; if (toe < 0 && kind === 'biped' && pair === 'hind' && path.length > c + 1) toe = c + 1; if (toe > c) put('toe' + side, toe); else toe = -1;
    path.forEach((i, k) => { shares[i] = k < a ? (collar >= 0 && k >= collar ? [['sh' + side, 1]] : []) : [[k < b ? upper : k < c ? middle : toe >= 0 && k >= toe ? 'toe' + side : end, 1]]; });
  }
  /** Knochen des Rumpfs entlang seiner langen Achse; eine Wurzel am Boden zählt nicht mit */
  function trunkLine(): number[] {
    const l = [...main.slice(0, headFrom), ...trunk], floor = kind === 'quad' ? median(l.map((i) => P[i]![1])) * 0.55 : tall * 0.25, k = kind === 'quad' ? 2 : 1;
    return l.filter((i) => P[i]![1] > floor).sort((i, j) => P[i]![k]! - P[j]![k]! || i - j);
  }
  function takeTrunkAndHead(): Vec3 | undefined {
    const neck = main.slice(headFrom), points = [...line.map((i) => P[i]!), P[neck[0]!]!], level = (v: number): Vec3 => { // Punkt der Rumpflinie auf dieser Höhe der langen Achse
      let i = 1; while (i < points.length - 1 && v > points[i]![axis]!) i++; const p = points[i - 1]!, q = points[Math.min(i, points.length - 1)]!, d = q[axis]! - p[axis]!, r = mix(p, q, d > 1e-6 ? Math.min(1, Math.max(0, (v - p[axis]!) / d)) : 0); r[axis] = v; return r;
    };
    const mean = (pair: Pair, k: number) => { const l = (['L', 'R'] as const).flatMap((s) => { const c = limbOf.get(pair + s); return c ? [P[c.path[c.joints[0]]!]!] : []; }); return l.length ? l.reduce((s, p) => s + p[k]!, 0) / l.length : null; }, T = (n: string) => rig.at(n) as Vec3;
    // Kopf: der letzte Knochen des Wegs, der etwas bewegt
    let last = neck.findIndex((i) => meaning[i]?.role === 'head'); if (last < 0) { last = neck.length - 1; while (last > 0 && mass[neck[last]!]! < 1e-3 * mass[neck[last - 1]!]!) last--; }
    const headAt = P[neck[last]!]!, first = P[neck[0]!]!; at.set('head', headAt);
    if (kind === 'quad') {
      const z0 = mean('hind', 2) ?? points[0]![2], z1 = mean('fore', 2) ?? first[2] - 0.1 * (first[2] - z0), share = (n: string) => (T(n)[2] - T('backLU')[2]) / (T('frontLU')[2] - T('backLU')[2]);
      for (const n of ['hips', 'spine', 'chest']) at.set(n, level(z0 + (z1 - z0) * share(n)));
      const arc = last ? neck.slice(0, last + 1).map((i) => P[i]!) : [mix(at.get('chest')!, headAt, 0.35), headAt]; at.set('neck', arc[0]!); at.set('neck2', pointOn(arc, 0.5));
    } else {
      const y0 = mean('hind', 1) ?? points[0]![1]; if (last) at.set('neck', first); else at.set('neck', mix(level(y0 + (headAt[1] - y0) * 0.5), headAt, 0.8));
      const top = at.get('neck')!, share = (n: string) => (T(n)[1] - T('hips')[1]) / (T('neck')[1] - T('hips')[1]); for (const n of ['hips', 'spine', 'chest']) at.set(n, level(y0 + (top[1] - y0) * share(n)));
      at.set('hips', [mid, y0, mean('hind', 2) ?? at.get('hips')![2]]);
    }
    const names = ['hips', 'spine', 'chest'], stops = [...names, 'neck'].map((n) => at.get(n)![axis]!), centers = names.map((_, i) => (stops[i]! + stops[i + 1]!) / 2);
    line.forEach((i, k) => { shares[i] = between(names, centers, (points[k]![axis]! + points[k + 1]![axis]!) / 2); }); for (const i of [...main.slice(0, headFrom), ...trunk]) if (!shares[i]!.length) shares[i] = [['hips', 1]];
    const arc = neck.slice(0, last + 1).map((i) => P[i]!), whole = lengthOf(arc) || 1;
    neck.forEach((i, k) => { shares[i] = k >= last ? [['head', 1]] : kind === 'biped' ? [['neck', 1]] : between(['neck', 'neck2'], [0.25, 0.75], (lengthOf(arc.slice(0, k + 1)) + lengthOf(arc.slice(0, k + 2))) / 2 / whole); });
    const chain = rig.chains.find((c) => c.name === 'tail'); if (!chain || tail.length < 2 || ownWish('tail0')) return undefined;
    const p = tail.map((i) => P[i]!), end = p[p.length - 1]!, prior = p[p.length - 2]!, whip = [...p, mix(prior, end, 1.9)], total = lengthOf(whip), rings = Array.from({ length: chain.count }, (_, i) => 'tail' + i);
    rings.forEach((n, i) => at.set(n, pointOn(whip, i / chain.count))); tail.forEach((i, k) => { shares[i] = between(rings, rings.map((_, r) => (r + 0.5) / chain.count), (lengthOf(whip.slice(0, k + 1)) + lengthOf(whip.slice(0, k + 2))) / 2 / total); });
    return whip[whip.length - 1]!;
  }
}
