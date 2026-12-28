/// <reference path="./meshopt.d.ts" />
/**
 * Zerlegt eine fertige Figurendatei in Einzelteile: Jedes Teil sitzt starr an seinem Knochen, statt dass sich Platten über ein Gelenk ziehen. Aufruf: node tools/modelle/zerlegen.mjs, Angabe `modular`.
 * Geschnitten wird je Netzstufe entlang vorhandener Kanten, zuletzt, nach Händen und Entspannen: In der Ruhehaltung liegt jeder Punkt, wo er lag. Die Schnittlinie ist ein kleinster Schnitt: Die Gewichte sagen,
 * was zu welchem Teil gehört, dazwischen sucht sie den kürzesten Weg durch Kehlen und Farbkanten. Beide Schnittflächen schließt eine Kappe, gewölbt um den Drehpunkt (Kugelgelenk), die im Nachbarteil verschwindet.
 * Gelenke, die `soft` bleiben, werden nicht geschnitten: Dort gelten die bisherigen weichen Gewichte weiter.
 */
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { THICK_STEP, type Look, type MeshData } from '../../src/render/imported/format';
import type { Joint } from './gelenke';
import { encodeModel } from './schreiben';
import type { Pose } from './spannung';

const V = (P: ArrayLike<number>, i: number) => new Vector3(P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!);
/** Farbkante und Kehle machen eine Kante billig für den Schnitt, ein Grat teuer */
const HUE = 0.45, GROOVE = 0.25, RIDGE = 1.3;
/** Grundpreis je Kante (m): Wenige lange Kanten geben einen ruhigen Rand und kleine Kappen */
const EACH = 0.008;
/** So viele Dreiecke dürfen die Kappen einer Netzstufe zusammen kosten, als Anteil */
const BUDGET = 0.045;
/** Farbstreifen am Schnitt, die im Mittel schmaler sind (m) oder kleiner (m²), gehen in der Nachbarfarbe desselben Teils auf: Sonst zerfiele eine Zierkante in Splitter auf beiden Seiten */
const SLIVER = 0.02, CRUMB = 0.0006;
/** Ab diesem Gewicht am eigenen Teil gelten die Gewichte der Vorlage unverändert */
const SURE = 0.95;
/** Geprüfte Drehungen je Gelenk */
const TURNS = 22;
/** So tief (m) liegt jede Kappe in der Ruhehaltung mindestens unter der Haut */
const DEEP = 0.004;
/** Bis zu diesem Abstand (m) vom Wunschort weicht der Schnitt für eine gute Kante aus */
const ROAM = 0.05;

interface Net { faces: Uint32Array; /** Ort je Ecke, Orte an derselben Stelle zusammengefasst */ at: Uint32Array; middle: Float64Array; normal: Float64Array; area: Float64Array; /** Nachbarn: Dreieck, Dreieck, Länge, Preis */ next: { to: number; length: number; price: number }[][]; /** Kanten, die schon die Vorlage offen lässt */ open: Set<string> }
function netOf(d: MeshData, list: Uint32Array, home: Uint32Array): Net {
  const n = list.length / 3, at = Uint32Array.from(list, (v) => home[d.place[v]!]!), middle = new Float64Array(n * 3), normal = new Float64Array(n * 3), area = new Float64Array(n), next: Net['next'] = Array.from({ length: n }, () => []), edges = new Map<string, number[]>();
  for (let f = 0; f < n; f++) {
    const [a, b, c] = [0, 1, 2].map((k) => V(d.position, list[f * 3 + k]!)) as [Vector3, Vector3, Vector3], m = a.clone().add(b).add(c).divideScalar(3), q = b.clone().sub(a).cross(c.clone().sub(a)), l = q.length();
    m.toArray(middle, f * 3); q.divideScalar(l || 1).toArray(normal, f * 3); area[f] = l / 2;
    for (let k = 0; k < 3; k++) { const p = at[f * 3 + k]!, r = at[f * 3 + ((k + 1) % 3)]!; if (p === r) continue; const key = p < r ? `${p},${r}` : `${r},${p}`, had = edges.get(key); if (had) had.push(f * 3 + k); else edges.set(key, [f * 3 + k]); }
  }
  const open = new Set<string>(); for (const [key, l] of edges) if (l.length === 1) open.add(key);
  for (const l of edges.values()) for (const x of l) for (const y of l) {
    const f = (x / 3) | 0, g = (y / 3) | 0; if (f === g) continue;
    const p = V(d.position, list[x]!), r = V(d.position, list[f * 3 + ((x + 1) % 3)]!), length = p.distanceTo(r), turn = Math.acos(Math.min(1, Math.max(-1, V(normal, f).dot(V(normal, g))))), hollow = V(middle, g).sub(V(middle, f)).dot(V(normal, f)) > 0;
    const hue = colour(d, list[f * 3]!) !== colour(d, list[g * 3]!) ? HUE : 1, bend = Math.min(1, turn / 0.9), price = EACH + length * hue * (hollow ? 1 + (GROOVE - 1) * bend : 1 + (RIDGE - 1) * bend);
    next[f]!.push({ to: g, length, price });
  }
  return { faces: list, at, middle, normal, area, next, open };
}
/** Dreieck in `to`, das dem Dreieck `f` in `from` am nächsten liegt und in dieselbe Richtung zeigt */
function alike(to: Net, from: Net, f: number): number {
  const x = from.middle[f * 3]!, y = from.middle[f * 3 + 1]!, z = from.middle[f * 3 + 2]!, u = from.normal[f * 3]!, v = from.normal[f * 3 + 1]!, w = from.normal[f * 3 + 2]!; let best = 0, low = Infinity;
  for (let g = 0; g < to.area.length; g++) {
    const o = g * 3, far = (to.middle[o]! - x) ** 2 + (to.middle[o + 1]! - y) ** 2 + (to.middle[o + 2]! - z) ** 2, turn = 1 - (to.normal[o]! * u + to.normal[o + 1]! * v + to.normal[o + 2]! * w), cost = far + turn * 0.0006;
    if (cost < low) { low = cost; best = g; }
  }
  return best;
}
const colour = (d: MeshData, v: number) => d.looks[d.look[v]!]!.c.join();

/** Kleinster Schnitt (Dinic) zwischen „gehört hinter das Gelenk“ und „davor“. `wish` je Dreieck: Preis dafür, davor (+) oder dahinter (−) zu landen */
export function minCut(wish: Float64Array, links: readonly (readonly [number, number, number])[]): Uint8Array {
  const n = wish.length, S = n, T = n + 1, head = new Int32Array(n + 2).fill(-1), to: number[] = [], cap: number[] = [], next: number[] = [];
  const add = (a: number, b: number, x: number, y: number) => { to.push(b); cap.push(x); next.push(head[a]!); head[a] = to.length - 1; to.push(a); cap.push(y); next.push(head[b]!); head[b] = to.length - 1; };
  wish.forEach((w, i) => { if (w > 0) add(S, i, w, 0); else if (w < 0) add(i, T, -w, 0); }); for (const [a, b, w] of links) add(a, b, w, w);
  const level = new Int32Array(n + 2), at = new Int32Array(n + 2), EPS = 1e-9;
  const flood = () => { level.fill(-1); level[S] = 0; const q = [S]; for (let i = 0; i < q.length; i++) for (let e = head[q[i]!]!; e >= 0; e = next[e]!) if (cap[e]! > EPS && level[to[e]!]! < 0) { level[to[e]!] = level[q[i]!]! + 1; q.push(to[e]!); } return level[T]! >= 0; };
  while (flood()) {
    at.set(head);
    for (;;) { // ein Weg nach dem anderen, ohne Rekursion
      const path: number[] = []; let v = S;
      while (v !== T) {
        let e = at[v]!; while (e >= 0 && !(cap[e]! > EPS && level[to[e]!]! === level[v]! + 1)) e = next[e]!; at[v] = e;
        if (e >= 0) { path.push(e); v = to[e]!; } else { if (!path.length) break; level[v] = -1; const back = path.pop()!; v = to[back ^ 1]!; }
      }
      if (v !== T) break; let flow = Infinity; for (const e of path) flow = Math.min(flow, cap[e]!); for (const e of path) { cap[e]! -= flow; cap[e ^ 1]! += flow; }
    }
  }
  return Uint8Array.from({ length: n }, (_, i) => (level[i]! >= 0 ? 1 : 0));
}

/** zusammenhängende Gruppen unter den Dreiecken `of`, größte zuerst */
function groups(net: Net, of: readonly number[], also: (f: number, g: number) => boolean = () => true): number[][] {
  const left = new Set(of), out: number[][] = [];
  for (const f of of) { if (!left.delete(f)) continue; const l = [f]; for (let i = 0; i < l.length; i++) for (const { to } of net.next[l[i]!]!) if (left.has(to) && also(l[i]!, to)) { left.delete(to); l.push(to); } out.push(l); }
  const size = (l: number[]) => l.reduce((s, f) => s + net.area[f]!, 0); return out.map((l) => [l, size(l)] as const).sort((a, b) => b[1] - a[1]).map(([l]) => l);
}

export interface CutReport { joint: string; /** Dreiecke der Kappen und Länge der Schnittlinie (m) je Netzstufe nah, Spielansicht, fern */ caps: number[]; rim: number[]; loops: number[]; /** Haut (m²), die eindeutig zur einen Seite gehört und auf der anderen landet, je Netzstufe: Dann liegt der Schnitt falsch */ astray: number[]; /** Lage des Schnitts auf dem Glied je Netzstufe: 0 am Drehpunkt, 1 am nächsten Gelenk */ along: number[] }
export interface Taken { file: Uint8Array; joints: CutReport[]; /** Dreiecke je Stufe vorher und nachher */ before: number[]; after: number[] }
/** Zerlegt eine Datei. `parentOf`: Elternknochen im Skelett des Spiels, auch für Ketten */
export function takeApart(d: MeshData, joints: readonly Joint[], parentOf: (bone: string) => string | null, /** Haltungen aus dem Spiel (posen.ts): Keine Kappe stößt darin durch die Haut des Nachbarteils */ poses: readonly Pose[] = []): Taken {
  if (d.cuts) throw new Error('schon zerlegt: erst neu umwandeln'); if (!d.bones || !d.rest) throw new Error('keine Figur');
  const bones = d.bones, known = joints.filter((j) => bones.includes(j.bone)), m = bones.length;
  const placeAt = new Float64Array(d.places * 3), W = new Float64Array(d.places * m); { const seen = new Uint8Array(d.places); for (let v = 0; v < d.n; v++) { const p = d.place[v]!; if (seen[p]) continue; seen[p] = 1; for (let k = 0; k < 3; k++) placeAt[p * 3 + k] = d.position[v * 3 + k]!; for (let k = 0; k < 4; k++) W[p * m + d.skinIndex[v * 4 + k]!]! += d.skinWeight[v * 4 + k]!; } }
  const home = new Uint32Array(d.places); { const spots = new Map<string, number>(); for (let p = 0; p < d.places; p++) { const key = `${placeAt[p * 3]},${placeAt[p * 3 + 1]},${placeAt[p * 3 + 2]}`, had = spots.get(key); if (had === undefined) spots.set(key, p); home[p] = had ?? p; } }
  /** Teil eines Knochens: der nächste geschnittene darüber, −1 = Rumpf */
  const partOf = (bone: string): number => { for (let b: string | null = bone; b; b = parentOf(b)) { const i = known.findIndex((j) => j.bone === b); if (i >= 0) return i; } return -1; };
  const belongs = bones.map(partOf), up = known.map((j) => { const p = parentOf(j.bone); return p ? partOf(p) : -1; });
  const under = known.map((j) => bones.map((b) => { for (let q: string | null = b; q; q = parentOf(q)) if (q === j.bone) return true; return false; }));
  const restOf = (bone: string) => V(d.rest!, bones.indexOf(bone)), pivots = known.map((j) => restOf(j.bone));
  /** Richtung des Glieds hinter dem Gelenk: zum nächsten Gelenk, sonst weg vom Elternknochen */
  const span = known.map(() => 0.3), along = known.map((j, i) => { const child = bones.find((b) => parentOf(b) === j.bone && !b.startsWith('x_') && !b.startsWith('wpn')), dir = child ? restOf(child).sub(pivots[i]!) : new Vector3(); if (dir.length() < 0.02) { const p = parentOf(j.bone); if (p && bones.includes(p)) dir.copy(pivots[i]!).sub(restOf(p)); } span[i] = Math.max(0.02, dir.length()); return dir.normalize(); });

  /** Drehungen des Teils hinter dem Gelenk gegen das davor, die im Spiel vorkommen: Ruhe und die am weitesten auseinanderliegenden */
  const turns = known.map((j) => {
    const near = parentOf(j.bone), a = bones.indexOf(j.bone), b = near ? bones.indexOf(near) : -1, all = [new Quaternion()], picked = [new Quaternion()]; if (b < 0) return picked;
    const spin = (M: Pose, k: number) => { const o = k * 12; return new Quaternion().setFromRotationMatrix(new Matrix4().set(M[o]!, M[o + 1]!, M[o + 2]!, 0, M[o + 4]!, M[o + 5]!, M[o + 6]!, 0, M[o + 8]!, M[o + 9]!, M[o + 10]!, 0, 0, 0, 0, 1)); };
    for (const M of poses) all.push(spin(M, b).invert().multiply(spin(M, a)));
    const far = all.map((q) => q.angleTo(picked[0]!)); while (picked.length < TURNS) { let k = 0; far.forEach((x, i) => { if (x > far[k]!) k = i; }); if (far[k]! < 0.15) break; const q = all[k]!; picked.push(q); all.forEach((x, i) => { far[i] = Math.min(far[i]!, x.angleTo(q)); }); }
    return picked;
  });

  // Ausgabe: Punkte und Orte entstehen je Teil neu
  const place: number[] = [], position: number[] = [], look: number[] = [], shade: number[] = [], thick: number[] = [], skinIndex: number[] = [], skinWeight: number[] = [], looks: Look[] = d.looks.map((l) => ({ ...l })), spots = new Map<string, number>(), points = new Map<string, number>();
  const skins = new Map<string, [number, number][]>();
  const skinOf = (p: number, part: number) => {
    const key = `${p},${part}`; let l = skins.get(key); if (l) return l; const w = spread(part), o = home[p]! * m; l = []; let sum = 0;
    for (let b = 0; b < m; b++) { const x = w[o + b]!; if (x > 0.004) l.push([b, x]); }
    l = l.sort((a, b) => b[1] - a[1]).slice(0, 4); for (const e of l) sum += e[1];
    skins.set(key, (l = sum > 0.02 ? l.map(([b, x]): [number, number] => [b, x / sum]) : [[part < 0 ? nearestTrunk(p) : bones.indexOf(known[part]!.bone), 1]])); return l;
  };
  /** Nachbarn der Orte über die Kanten aller Netzstufen */
  const beside = new Map<number, Set<number>>(); for (const T of d.lists) for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = home[d.place[T[t + k]!]!]!, b = home[d.place[T[t + ((k + 1) % 3)]!]!]!; if (a !== b) for (const [x, y] of [[a, b], [b, a]] as const) { const l = beside.get(x); if (l) l.add(y); else beside.set(x, new Set([y])); } }
  /** Gewichte aller Orte, wenn sie zu `part` gehörten. Wer kaum an diesem Teil hing, erbt von den Nachbarn, die es tun: Den winzigen Rest hochgerechnet, zöge jeder Punkt anderswohin */
  const spreads = new Map<number, Float32Array>();
  function spread(part: number): Float32Array {
    let w = spreads.get(part); if (w) return w; spreads.set(part, (w = new Float32Array(d.places * m))); const own = new Float32Array(d.places * m), hold = new Float32Array(d.places), spots = [...beside.keys()];
    for (const p of spots) { let sum = 0; for (let b = 0; b < m; b++) if (belongs[b] === part) sum += W[p * m + b]!; if (sum <= 0) continue; hold[p] = Math.min(1, sum / SURE) ** 2; for (let b = 0; b < m; b++) if (belongs[b] === part) w[p * m + b] = own[p * m + b] = W[p * m + b]! / sum; }
    const loose = spots.filter((p) => hold[p]! < 1), row = new Float64Array(m);
    for (let round = 0; round < 80; round++) for (let q = 0; q < loose.length; q++) {
      const p = loose[round % 2 ? loose.length - 1 - q : q]!, h = hold[p]!; let all = 0; row.fill(0);
      for (const o of beside.get(p)!) { let some = 0; for (let b = 0; b < m; b++) { const x = w[o * m + b]!; row[b]! += x; some += x; } if (some > 0.5) all++; }
      if (all) for (let b = 0; b < m; b++) w[p * m + b] = h * own[p * m + b]! + ((1 - h) * row[b]!) / all;
    }
    return w;
  }
  const nearestTrunk = (p: number) => { let best = 0, low = Infinity; bones.forEach((_, b) => { if (belongs[b] !== -1) return; const l = V(d.rest!, b).distanceTo(V(placeAt, p)); if (l < low) { low = l; best = b; } }); return best; };
  /** Ort der Vorlage je neuem Ort */ const source = new Map<number, number>();
  const spot = (key: string) => { let i = spots.get(key); if (i === undefined) spots.set(key, (i = spots.size)); return i; };
  const put = (pl: number, p: Vector3 | null, l: number, sh: number, th: number, skin: readonly [number, number][], from?: number) => { const i = place.length; place.push(pl); if (p) position.push(p.x, p.y, p.z); else position.push(d.position[from! * 3]!, d.position[from! * 3 + 1]!, d.position[from! * 3 + 2]!); look.push(l); shade.push(sh); thick.push(th); for (let k = 0; k < 4; k++) { skinIndex.push(skin[k]?.[0] ?? 0); skinWeight.push(skin[k]?.[1] ?? 0); } return i; };
  const copy = (v: number, part: number, l = d.look[v]!) => { const key = `${v},${part},${l}`; let i = points.get(key); if (i === undefined) points.set(key, (i = put(spot(`${d.place[v]},${part}`), null, l, d.shade[v]!, d.thick[v]!, skinOf(d.place[v]!, part), v))); source.set(place[i]!, home[d.place[v]!]!); return i; };
  /** Farbfläche einer Kappe: Kopie der Nachbarfarbe mit Vermerk, denn sie zählt nicht für die Richtungen am Rand */
  const capLooks = new Map<number, number>(), capLook = (l: number) => { let i = capLooks.get(l); if (i === undefined) { capLooks.set(l, (i = looks.length)); looks.push({ ...d.looks[l]!, cap: true }); } return i; };

  const report: CutReport[] = known.map((j) => ({ joint: j.name, caps: [], rim: [], loops: [], astray: [], along: [] }));
  /** Teile der feinsten Stufe: Die gröberen schneiden an derselben Stelle, sonst bewegte sich die Figur je nach Entfernung anders */
  let finest: { net: Net; part: Int32Array } | null = null;
  const lists = d.lists.map((list, level) => {
    const around = new Map<string, number[]>(), net = netOf(d, list, home), count = list.length / 3, part = new Int32Array(count).fill(-1), out: number[] = [];
    const like = finest && Int32Array.from({ length: count }, (_, f) => alike(finest!.net, net, f)), inPart = (p: number, i: number) => { for (let q = p; q >= 0; q = up[q]!) if (q === i) return true; return false; };
    known.forEach((j, i) => {
      const mine = [...part.keys()].filter((f) => part[f] === up[i]); if (!mine.length) return; const slot = new Map(mine.map((f, k) => [f, k])), pull = like ? 1 : j.cut.pull ?? 1, shift = like ? 0 : j.cut.shift ?? 0;
      // Anteil hinter dem Gelenk, 0 bis 1; die Verschiebung wirkt längs des Glieds
      const share = (f: number) => { if (like) return inPart(finest!.part[like[f]!]!, i) ? 1 : 0; let s = 0; for (let k = 0; k < 3; k++) { const p = d.place[list[f * 3 + k]!]!; for (let b = 0; b < m; b++) if (under[i]![b]) s += W[p * m + b]!; } return s / 3; };
      const wish = Float64Array.from(mine, (f) => { let s = share(f) * 2 - 1; if (shift && Math.abs(s) < 0.999) { const t = V(net.middle, f).sub(pivots[i]!).dot(along[i]!); s = Math.max(-1, Math.min(1, (t - shift) / 0.04)); } else if (shift) { const t = V(net.middle, f).sub(pivots[i]!).dot(along[i]!); if (s > 0 && t < shift) s = -0.5; else if (s < 0 && t > shift && t < 0) s = 0.5; } return (s * net.area[f]! * pull) / ROAM * (Math.abs(s) > 0.94 && !like ? 8 : 1); });
      const links = mine.flatMap((f, k) => net.next[f]!.flatMap(({ to, price }) => { const g = slot.get(to); return g !== undefined && g > k ? [[k, g, price] as const] : []; }));
      const side = minCut(wish, links); let behind = mine.filter((_, k) => side[k]), before = mine.filter((_, k) => !side[k]);
      // Getrennte Stücke (Schnallen, lose Platten) gehen ganz zu einer Seite; Inseln, die der Schnitt hinterlässt, zurück zum Nachbarn
      const inside = new Set(behind);
      for (const shell of groups(net, mine)) { const own = shell.filter((f) => inside.has(f)); const tiny = shell.length <= 24; if (!tiny && (!own.length || own.length === shell.length)) continue; const size = (l: number[]) => l.reduce((s, f) => s + net.area[f]!, 0); if (size(shell) < 0.012) { const beside = touching(shell).filter((f) => slot.has(f)), all = beside.length ? beside.filter((f) => inside.has(f)).length * 2 > beside.length : size(own) > size(shell) / 2; for (const f of shell) if (all) inside.add(f); else inside.delete(f); continue; }
        for (const g of groups(net, own).slice(1)) if (size(g) < size(own) * 0.12) for (const f of g) inside.delete(f);
        const rest = shell.filter((f) => !inside.has(f)); for (const g of groups(net, rest).slice(1)) if (size(g) < size(rest) * 0.05) for (const f of g) inside.add(f); }
      behind = mine.filter((f) => inside.has(f)); before = mine.filter((f) => !inside.has(f)); if (!behind.length || !before.length) return; for (const f of behind) part[f] = i;
      report[i]!.astray.push(mine.reduce((sum, f) => { const x = like ? 0.5 : share(f); return sum + ((inside.has(f) ? x < 0.2 : x > 0.8) ? net.area[f]! : 0); }, 0));
    });
    finest ??= { net, part };
    const dye = tidy(d, net, part);
    for (let f = 0; f < count; f++) for (let k = 0; k < 3; k++) out.push(copy(list[f * 3 + k]!, part[f]!, dye[f]));
    /** Dreiecke, die ein Stück an einem Eckpunkt berühren, ohne eine Kante mit ihm zu teilen */
    function touching(shell: readonly number[]): number[] { const own = new Set(shell), spots = new Set(shell.flatMap((f) => [0, 1, 2].map((k) => net.at[f * 3 + k]!))), out: number[] = []; for (let f = 0; f < count; f++) if (!own.has(f) && [0, 1, 2].some((k) => spots.has(net.at[f * 3 + k]!))) out.push(f); return out; }
    const rims = known.map((_, i) => rimsOf(d, net, part, i, up[i]!)), edges = rims.reduce((s, r) => s + r.loops.reduce((q, l) => q + l.length, 0), 0) || 1;
    /** Punkte des Zwischenrings je Randpunkt: so viele, wie der Rest des Kontingents hergibt, höchstens aber, was die Rundung braucht */
    const dense = Math.min(0.6, Math.max(0, (count * BUDGET - edges * 2) / 4 / edges));
    known.forEach((j, i) => {
      const { loops, length } = rims[i]!; let made = 0;
      for (const loop of loops) for (const outer of [true, false]) made += close(loop, j, i, outer);
      report[i]!.caps.push(made); report[i]!.rim.push(length); report[i]!.loops.push(loops.length); const spots = loops.flat(); report[i]!.along.push(spots.reduce((s, r) => s + V(d.position, r.v).sub(pivots[i]!).dot(along[i]!), 0) / (spots.length || 1) / span[i]!);
    });
    seal();
    return Uint32Array.from(out);

    /** Was danach noch offen steht, wo sich drei Teile treffen oder zwei ohne gemeinsames Gelenk, wird flach geschlossen */
    function seal() {
      const seen = new Map<string, number>(), at = new Map<number, number>(), twin = new Map<number, number>();
      for (let t = 0; t < out.length; t += 3) for (let k = 0; k < 3; k++) { const a = out[t + k]!, b = out[t + ((k + 1) % 3)]!; at.set(place[a]!, a); const key = `${place[a]},${place[b]}`; seen.set(key, (seen.get(key) ?? 0) + 1); }
      const next = new Map<number, number[]>();
      for (const [key, times] of seen) { const [a, b] = key.split(',').map(Number) as [number, number], x = source.get(a), y = source.get(b); if (a === b || (x !== undefined && y !== undefined && net.open.has(x < y ? `${x},${y}` : `${y},${x}`))) continue; for (let k = seen.get(`${b},${a}`) ?? 0; k < times; k++) { const l = next.get(b); if (l) l.push(a); else next.set(b, [a]); } }
      const corner = (p: number) => { let i = twin.get(p); if (i === undefined) { const v = at.get(p)!, l = look[v]!; twin.set(p, (i = put(p, new Vector3().fromArray(position, v * 3), l < d.looks.length ? capLook(l) : l, shade[v]!, thick[v]!, [0, 1, 2, 3].map((k): [number, number] => [skinIndex[v * 4 + k]!, skinWeight[v * 4 + k]!]).filter((e) => e[1] > 0)))); } return i; };
      const fan = (l: number[]) => { for (let k = 1; k + 1 < l.length; k++) out.push(corner(l[0]!), corner(l[k]!), corner(l[k + 1]!)); };
      for (const start of [...next.keys()]) while (next.get(start)?.length) { const ring: number[] = []; let q = start; for (;;) { const i = ring.indexOf(q); if (i >= 0) { fan(ring.slice(i)); ring.length = i; } const to = next.get(q)?.pop(); if (to === undefined) break; ring.push(q); q = to; } if (ring.length >= 2) fan([...ring, q]); }
    }
    /** Mittlere Helligkeit eines Teils: Ein Rand tief in der Kehle ist fast schwarz, eine aufgedeckte Kappe wäre es sonst auch */
    function bright(of: number): number { let sum = 0, all = 0; for (let f = 0; f < count; f++) if (part[f] === of) { sum += d.shade[list[f * 3]!]! * net.area[f]!; all += net.area[f]!; } return all ? sum / all : 0; }
    /** Dreiecke eines Teils in Reichweite des Gelenks */
    function near(of: number, i: number, ball: boolean): readonly number[] { const key = `${of},${i},${ball}`; let l = around.get(key); if (!l) { l = []; for (let f = 0; f < count; f++) if (part[f] === of && (!ball || V(net.middle, f).distanceTo(pivots[i]!) < 0.45)) l.push(f); around.set(key, l); } return l; }
    /** Schließt einen Rand: `outer` = das Teil hinter dem Gelenk, seine Kappe wölbt sich in das davor */
    function close(ring: readonly Rim[], j: Joint, i: number, outer: boolean): number {
      const loop = outer ? ring : [...ring].reverse(), own = outer ? i : up[i]!, other = outer ? up[i]! : i, n = loop.length, J = pivots[i]!, pts = loop.map((r) => V(d.position, r.v)), first = out.length;
      const mid = pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(n), axis = new Vector3(); pts.forEach((p, k) => axis.add(p.clone().sub(mid).cross(pts[(k + 1) % n]!.clone().sub(mid)))); if (axis.length() < 1e-9) axis.copy(along[i]!).multiplyScalar(outer ? -1 : 1); axis.normalize();
      // Farbe und Helligkeit: die der Haut ringsum. Am Rand selbst liegt der dunkle Ton der Kehle, eine Kappe darin sähe aus wie ein Loch
      const size = Math.max(...pts.map((p) => p.distanceTo(mid))), votes = new Map<number, number>(); let light = 0, all = 0;
      for (let f = 0; f < count; f++) { if (part[f] !== own || V(net.middle, f).distanceTo(mid) > size * 1.5) continue; votes.set(dye[f]!, (votes.get(dye[f]!) ?? 0) + net.area[f]!); light += d.shade[list[f * 3]!]! * net.area[f]!; all += net.area[f]!; }
      const hues = new Map<string, number>(); for (const [l, x] of votes) { const c = d.looks[l]!.c.join(); hues.set(c, (hues.get(c) ?? 0) + x); }
      const hue = [...hues].sort((a, b) => b[1] - a[1])[0]?.[0], wide = [...votes].filter(([l]) => d.looks[l]!.c.join() === hue).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (outer ? ring[0]!.out : ring[0]!.in), tone = capLook(j.cut.paint ? nearestLook(d, j.cut.paint, wide) : wide), dim = Math.max(all ? light / all : 0, bright(own) * 0.92), stone = !!d.looks[wide]!.stipple, th = Math.round(loop.reduce((s, r) => s + d.thick[r.v]!, 0) / n);
      // Kappe eines Rands, der den Drehpunkt umschließt, ist ein Stück Kugel um ihn; andere Ränder schließt eine flache Kuppe
      const radius = pts.reduce((s, p) => s + p.distanceTo(mid), 0) / n, aside = mid.clone().sub(J), off = aside.clone().addScaledVector(axis, -aside.dot(axis)).length(), ball = off < radius * 0.75, center = ball ? J : mid.clone().addScaledVector(axis, -radius * 0.9);
      const fill = j.cut.fill ?? 0.92, reach = (dir: Vector3) => { let low = Infinity; for (const q of ball ? turns[i]! : [turns[i]![0]!]) low = Math.min(low, hit(d.position, net, near(other, i, ball), center, dir.clone().applyQuaternion(outer ? q : q.clone().invert()))); return low; }, flat = pts.map((p) => p.distanceTo(center)).sort((a, b) => a - b), small = flat[Math.floor(n * 0.25)]!;
      const bow = (dir: Vector3, r: number) => center.clone().addScaledVector(dir, Math.min(r, reach(dir) * fill)), skin: [number, number][] = skinAt(own, loop, center);
      const capPoint = (key: string, p: Vector3) => put(spot(`cap,${level},${i},${outer},${ring[0]!.v},${key}`), p, tone, dim, th, skin);
      const rim = loop.map((r) => rimPoint(r.v, own, tone));
      let last = rim, lastAt = loop.map((_, k) => k / n);
      const c = Math.max(stone && level < 2 ? 4 : 0, Math.floor(n * dense));
      if (n >= 4 && c >= 3) {
        const next: number[] = [], nextAt: number[] = [];
        for (let k = 0; k < c; k++) { const x = (k / c) * n, a = pts[Math.floor(x) % n]!, b = pts[(Math.floor(x) + 1) % n]!, p = a.clone().lerp(b, x % 1).sub(center), r = p.length(), dir = p.divideScalar(r || 1).lerp(axis, 0.4); if (dir.length() < 1e-3) dir.copy(axis); dir.normalize(); const rough = stone ? 0.84 + 0.16 * (((k * 7 + ring[0]!.v) % 5) / 4) : 1; /* Stein bricht in Flächen */ next.push(capPoint(`${k}`, bow(dir, (r + (small * 0.98 - r) * 0.6) * (outer ? 1 : 0.8) * rough))); nextAt.push(k / c); }
        band(last, lastAt, next, nextAt); last = next; lastAt = nextAt;
      }
      if (!outer && edges * 2 > count * BUDGET) { for (let k = 1; k + 1 < n; k++) out.push(rim[0]!, rim[k]!, rim[k + 1]!); return n - 2; } // verdeckte Seite, wo jedes Dreieck zählt
      const top = capPoint('top', outer ? bow(axis, small * 0.96) : center.clone().addScaledVector(axis, Math.min(small * 0.55, reach(axis) * fill * 0.7))); for (let k = 0; k < last.length; k++) out.push(last[k]!, last[(k + 1) % last.length]!, top);
      sink(first, new Set(rim), ball ? J : mid.clone().addScaledVector(axis, -radius * 0.3), ball ? reach : null, fill);
      return (out.length - first) / 3;
    }
    /** Zieht die Kappe nach innen, bis sie überall unter der Haut des ganzen Körpers liegt */
    function sink(first: number, fixed: ReadonlySet<number>, to: Vector3, reach: ((dir: Vector3) => number) | null, fill: number) {
      const at = (v: number) => new Vector3(position[v * 3]!, position[v * 3 + 1]!, position[v * 3 + 2]!);
      for (let round = 0; round < 9; round++) {
        const pull = new Set<number>();
        for (let t = first; t < out.length; t += 3) {
          const tri = out.slice(t, t + 3), free = tri.filter((v) => !fixed.has(v)), P = tri.map(at); if (!free.length) continue;
          for (const w of free.length === 3 ? [[1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]] : [tri.map((v) => (fixed.has(v) ? 1 : 1.4)), tri.map((v) => (fixed.has(v) ? 0.25 : 1))]) {
            const sum = w[0]! + w[1]! + w[2]!, q = new Vector3().addScaledVector(P[0]!, w[0]! / sum).addScaledVector(P[1]!, w[1]! / sum).addScaledVector(P[2]!, w[2]! / sum), dir = q.clone().sub(to), far = dir.length(); dir.normalize(); q.addScaledVector(dir, DEEP);
            if (inner(d.position, list, q) < 0.5 || (reach && far > reach(dir) * (fill + 0.05))) { for (const v of free) pull.add(v); break; }
          }
        }
        if (!pull.size) return; for (const v of pull) at(v).lerp(to, 0.16).toArray(position, v * 3);
      }
    }
    /** Streifen zwischen zwei Ringen mit verschieden vielen Punkten */
    function band(a: number[], at: number[], b: number[], bt: number[]) {
      let i = 0, k = 0; while (i < a.length || k < b.length) { const na = i < a.length ? at[i + 1] ?? 1 : Infinity, nb = k < b.length ? bt[k + 1] ?? 1 : Infinity; if (na <= nb) { out.push(a[i]!, a[(i + 1) % a.length]!, b[k % b.length]!); i++; } else { out.push(a[i % a.length]!, b[(k + 1) % b.length]!, b[k]!); k++; } }
    }
    function rimPoint(v: number, own: number, tone: number) { const key = `rim,${d.place[v]},${own},${tone}`; let q = points.get(key); if (q === undefined) points.set(key, (q = put(spot(`${d.place[v]},${own}`), null, tone, d.shade[v]!, d.thick[v]!, skinOf(d.place[v]!, own), v))); return q; }
    /** Die Kappe folgt dem Mittel ihres Rands: Am weichen Rumpf geht sie so mit der Kante mit */
    function skinAt(own: number, loop: readonly Rim[], _c: Vector3): [number, number][] { const sum = new Map<number, number>(); for (const r of loop) for (const [b, w] of skinOf(d.place[r.v]!, own)) sum.set(b, (sum.get(b) ?? 0) + w / loop.length); const l = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = l.reduce((s, e) => s + e[1], 0); return l.map(([b, w]) => [b, w / all]); }
  }) as unknown as [Uint32Array, Uint32Array, Uint32Array];

  const { n: _n, places: _p, origin: _o, step: _s, place: _pl, position: _po, normal: _no, look: _lo, shade: _sh, thick: _th, hatch: _ha, skinIndex: _si, skinWeight: _sw, lists: _li, ...head } = d;
  const file = encodeModel({ head: { ...head, looks, cuts: known.map((j) => j.name) }, place, position: Float64Array.from(position), look: Uint16Array.from(look), shade: Float64Array.from(shade, (x) => (x / 255) * 1.4), thick: Float64Array.from(thick, (x) => x * THICK_STEP), skinIndex: Uint8Array.from(skinIndex), skinWeight: Float32Array.from(skinWeight), near: lists[0], mid: lists[1], far: lists[2] });
  return { file, joints: report, before: d.lists.map((l) => l.length / 3), after: lists.map((l) => l.length / 3) };
}

/** Die feinste Stufe mit höchstens `target` Dreiecken. Sie behält ihre Punkte, Farbkanten und harten Kanten; es fallen nur die weg, deren Fehlen man am wenigsten sieht. */
export async function slimmed(d: MeshData, target: number): Promise<MeshData> {
  const list = d.lists[0]; if (list.length / 3 <= target) return d; await MeshoptSimplifier.ready;
  const width = 6, extra = new Float32Array(d.n * width); for (let v = 0; v < d.n; v++) { extra.set(d.normal.subarray(v * 3, v * 3 + 3), v * width); extra.set(d.looks[d.look[v]!]!.c, v * width + 3); }
  const [out] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(list), d.position, 3, extra, width, [0.3, 0.3, 0.3, 0.4, 0.4, 0.4], null, target * 3, 10, ['ErrorAbsolute']);
  return { ...d, lists: [Uint32Array.from(out), d.lists[1], d.lists[2]] };
}
/** Farbfläche je Dreieck, nachdem schmale Streifen und Krümel am Schnitt in ihrem größten Nachbarn auf derselben Seite aufgegangen sind */
function tidy(d: MeshData, net: Net, part: Int32Array): Uint16Array {
  const { faces } = net, out = Uint16Array.from({ length: part.length }, (_, f) => d.look[faces[f * 3]!]!), hue = (f: number) => d.looks[out[f]!]!.c.join(), glows = (f: number) => (d.looks[out[f]!]!.glow ?? 0) > 0;
  for (let round = 0; round < 3; round++) {
    const seen = new Uint8Array(part.length); let changed = false;
    for (let start = 0; start < part.length; start++) {
      if (seen[start] || !net.next[start]!.some(({ to }) => part[to] !== part[start])) continue;
      const own = hue(start), patch = [start], beside = new Map<number, number>(); let area = 0, rim = 0; seen[start] = 1;
      for (let i = 0; i < patch.length; i++) { const f = patch[i]!; area += net.area[f]!; for (const { to, length } of net.next[f]!) { if (part[to] !== part[f]) rim += length; else if (hue(to) !== own) beside.set(out[to]!, (beside.get(out[to]!) ?? 0) + length); else if (!seen[to]) { seen[to] = 1; patch.push(to); } } }
      if (!beside.size || glows(start) || (area >= CRUMB && area / (rim || 1e-6) >= SLIVER / 2)) continue;
      const to = [...beside].sort((a, b) => b[1] - a[1])[0]![0]; for (const f of patch) out[f] = to; changed = true;
    }
    if (!changed) break;
  }
  return out;
}
interface Rim { /** Punkt am Rand */ v: number; /** Farbfläche der Kante zum nächsten Randpunkt: hinter und vor dem Gelenk */ out: number; in: number }
/** Ränder zwischen Teil `own` und dem davor, gegen den Umlauf der eigenen Dreiecke: So herum zeigt die Kappe des Teils nach außen */
function rimsOf(d: MeshData, net: Net, part: Int32Array, own: number, before: number): { loops: Rim[][]; length: number } {
  const next = new Map<number, { to: number; v: number; out: number; in: number }[]>(); let length = 0;
  for (let f = 0; f < part.length; f++) if (part[f] === own) for (let k = 0; k < 3; k++) {
    const a = net.at[f * 3 + k]!, b = net.at[f * 3 + ((k + 1) % 3)]!, g = net.next[f]!.find(({ to }) => part[to] === before && has(net, to, a) && has(net, to, b)); if (a === b || !g) continue;
    if (net.next[f]!.some(({ to }) => part[to] === own && has(net, to, a) && has(net, to, b))) continue;
    const va = net.faces[f * 3 + k]!, vb = net.faces[f * 3 + ((k + 1) % 3)]!; length += V(d.position, va).distanceTo(V(d.position, vb));
    const l = next.get(b), e = { to: a, v: vb, out: d.look[va]!, in: d.look[net.faces[g.to * 3]!]! }; if (l) l.push(e); else next.set(b, [e]);
  }
  const loops: Rim[][] = [];
  for (const start of [...next.keys()]) while (next.get(start)?.length) {
    const ring: Rim[] = [], seen = new Map<number, number>(); let q = start;
    for (;;) { if (seen.has(q)) { const i = seen.get(q)!; if (ring.length - i >= 3) loops.push(ring.slice(i)); ring.length = i; for (const [key, at] of [...seen]) if (at >= i) seen.delete(key); } const e = next.get(q)?.pop(); if (!e) break; seen.set(q, ring.length); ring.push({ v: e.v, out: e.out, in: e.in }); q = e.to; }
    if (ring.length >= 3) loops.push(ring); // offener Rand der Vorlage: der Bogen schließt sich über die Sehne
  }
  return { loops, length };
}
const has = (net: Net, f: number, p: number) => net.at[f * 3] === p || net.at[f * 3 + 1] === p || net.at[f * 3 + 2] === p;
/** Abstand der Dreiecke `among` von `o` in Richtung `dir` (m) */
function hit(P: Float32Array, { faces }: Net, among: readonly number[], o: Vector3, dir: Vector3): number {
  let best = 0.6;
  for (const f of among) {
    const a = faces[f * 3]! * 3, b = faces[f * 3 + 1]! * 3, c = faces[f * 3 + 2]! * 3, e1x = P[b]! - P[a]!, e1y = P[b + 1]! - P[a + 1]!, e1z = P[b + 2]! - P[a + 2]!, e2x = P[c]! - P[a]!, e2y = P[c + 1]! - P[a + 1]!, e2z = P[c + 2]! - P[a + 2]!;
    const px = dir.y * e2z - dir.z * e2y, py = dir.z * e2x - dir.x * e2z, pz = dir.x * e2y - dir.y * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
    const tx = o.x - P[a]!, ty = o.y - P[a + 1]!, tz = o.z - P[a + 2]!, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dir.x * qx + dir.y * qy + dir.z * qz) / det; if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 0.004 && t < best) best = t;
  }
  return best;
}
/** Umlaufzahl: 1 im Körper, 0 davor, auch wenn das Netz kleine Löcher hat */
export function inner(P: ArrayLike<number>, list: ArrayLike<number>, o: Vector3): number {
  let sum = 0;
  for (let t = 0; t < list.length; t += 3) {
    const a = list[t]! * 3, b = list[t + 1]! * 3, c = list[t + 2]! * 3, ax = P[a]! - o.x, ay = P[a + 1]! - o.y, az = P[a + 2]! - o.z, bx = P[b]! - o.x, by = P[b + 1]! - o.y, bz = P[b + 2]! - o.z, cx = P[c]! - o.x, cy = P[c + 1]! - o.y, cz = P[c + 2]! - o.z;
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz);
    sum += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb);
  }
  return sum / (2 * Math.PI);
}
const lin = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
/** Farbfläche, die einer Farbe am nächsten kommt; Feld der Schraffur wie am Rand, wenn möglich */
function nearestLook(d: MeshData, hex: string, near: number): number { const c = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); let best = 0, low = Infinity; d.looks.forEach((l, i) => { const e = Math.hypot(...l.c.map((x, k) => Math.sqrt(x) - Math.sqrt(c[k]!))) + (l.chart === d.looks[near]!.chart ? 0 : 0.002); if (e < low) { low = e; best = i; } }); return best; }
