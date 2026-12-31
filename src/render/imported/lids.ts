/**
 * Haut gezeichneter Lider (tools/modelle/gesicht.mjs). In Ruhe liegt das Oberlid auf wenige Millimeter gefaltet. Rechnete man Strichlage, Richtung und Farbe dort, dehnten sich die Punkte beim Lidschlag zu langen Strichen,
 * und das Lid stünde als eigenes Plättchen im Gesicht. Hier gilt der Ort, an dem es geschlossen liegt: Punktierung in der Dichte der Wange, Farbton, Richtung und Schatten der Haut rund ums Auge.
 */
import { finishSteps, hypot3, type Steps } from '../figures/core/tables';
import type { MeshData } from './format';

/** Weg des Lidknochens beim Lidschlag in Kopfhöhen (`OPEN` in figures/parts/fineface.ts) */
const WAY = 0.11;
/** So viel davon zählt für die Strichlage: Halb offen sollen die Punkte nicht zu eng stehen */
const UNFOLD = 0.85;
/** Umkreis der Haut in Kopfhöhen, aus dem das Lid seinen Ton nimmt */
const REACH = 0.075;
/** Ein Hauch dunkler als die Haut, damit die Falte lesbar bleibt */
const TINT = 0.94;
/** So weit (linear, je Kanal) weicht Haut vom häufigsten Ton rund ums Auge ab; Haar, Brauen und Stoff bleiben draußen */
const KIN = 0.12;
/** Dunkler (hellster Kanal, linear) ist nur Tusche oder Haar */
const DARK = 0.12;

/** So viele Abstände rechnet ein Schritt: Beim ersten Mal, noch unübersetzt, braucht Safari dafür 2 bis 3 ms */ const PAIRS = 12_000;

export interface LidSkin { /** Punkte, für die alles Weitere gilt */ points: Uint32Array; color: Float32Array; normal: Float32Array; hatch: Float32Array; shade: Uint8Array; /** Ist die Haut daneben punktiert, und in welchem Winkel laufen ihre Striche? */ stipple: boolean; angle: number }

/** Werte für alle Punkte der Lidhaut; `null`, wenn die Datei kein gezeichnetes Lid hat. `head` = Kopfhöhe des Skeletts (m) */
export const lidSkin = (d: MeshData, head: number): LidSkin | null => finishSteps(lidSteps(d, head));
/** Dasselbe in Schritten: Jeder Lidpunkt fragt die ganze Haut, am Stück hielt das ein Bild bis 30 ms auf */
export function* lidSteps(d: MeshData, head: number): Steps<LidSkin | null> {
  const names = d.bones ?? [], lid = names.indexOf('x_lid'); if (lid < 0) return null;
  const share = (v: number, want: (bone: number) => boolean) => { let sum = 0; for (let k = 0; k < 4; k++) if (d.skinWeight[v * 4 + k] && want(d.skinIndex[v * 4 + k]!)) sum += d.skinWeight[v * 4 + k]!; return sum; };
  const weight = Float32Array.from({ length: d.n }, (_, v) => share(v, (b) => b === lid)), own = new Set<number>();
  for (let v = 0; v < d.n; v++) if (weight[v]! > 0.05 && d.looks[d.look[v]!]!.stipple) own.add(d.look[v]!);
  if (!own.size) return null; yield;
  const points = Uint32Array.from({ length: d.n }, (_, v) => v).filter((v) => own.has(d.look[v]!)); yield;
  const mimic = names.map((n) => n.startsWith('x_')), skin: number[] = [], P = d.position, N = d.normal;
  // Häufigster Ton rund um die Lider = Haut
  const drawn = d.looks.map((l) => !l.stipple && !l.noise); // Weiß, Iris und Wimpern sind glatt gefärbt
  const lids = [...points].filter((v) => weight[v]! > 0.5), near = 2 * REACH * head, common = new Float64Array(d.looks.length), still: number[] = [], /** Farbflächen, aus denen Haut kommen kann */ plain = d.looks.map((l, i) => !own.has(i) && !drawn[i] && Math.max(...l.c) > DARK), seen = new Uint8Array(d.n), list = d.lists[0];
  for (let i = 0; i < list.length; i++) { if (i % 6000 === 5999) yield; const v = list[i]!; if (seen[v]) continue; seen[v] = 1; if (plain[d.look[v]!] && N[v * 3 + 2]! >= 0.15 && share(v, (b) => mimic[b]!) < 0.05) still.push(v); }
  yield;
  const middle = (g: number) => { const side = lids.filter((v) => P[v * 3]! * g > 0); return side.length ? [0, 1, 2].map((k) => side.reduce((sum, v) => sum + P[v * 3 + k]!, 0) / side.length) : null; }, eyes = [1, -1].flatMap((g) => { const m = middle(g); return m ? [m] : []; });
  for (const v of still) if (eyes.some((m) => hypot3(P[v * 3]! - m[0]!, P[v * 3 + 1]! - m[1]!, P[v * 3 + 2]! - m[2]!) < near)) common[d.look[v]!]!++;
  const main = d.looks[common.indexOf(Math.max(...common))]!.c, kin = d.looks.map((l, i) => !own.has(i) && !drawn[i] && !l.lining && l.c.every((c, k) => Math.abs(c - main[k]!) <= KIN));
  for (const v of still) if (kin[d.look[v]!]) skin.push(v);
  if (!skin.length) return null; yield;
  const n = points.length, color = new Float32Array(n * 3), normal = new Float32Array(n * 3), hatch = new Float32Array(n * 2), shade = new Uint8Array(n), reach = REACH * head, ways = new Map<string, number>(), way = d.looks.map((l) => `${l.stipple ? 1 : 0},${l.angle ?? 1.36}`), tone = Float64Array.from(d.looks.flatMap((l) => l.c)), /** Lidpunkte je Schritt */ pack = Math.max(1, Math.round(PAIRS / skin.length));
  for (let i = 0; i < n; i++) {
    if (i % pack === pack - 1) yield; const v = points[i]!, drop = weight[v]! * WAY * head, x = P[v * 3]!, y = P[v * 3 + 1]! - drop, z = P[v * 3 + 2]!, sum = new Float64Array(8);
    for (const s of skin) {
      const far = (P[s * 3]! - x) ** 2 + (P[s * 3 + 1]! - y) ** 2 + (P[s * 3 + 2]! - z) ** 2, w = Math.exp(-far / (reach * reach)) + 1e-12, l = d.look[s]!;
      for (let k = 0; k < 3; k++) { sum[k]! += w * tone[l * 3 + k]!; sum[3 + k]! += w * N[s * 3 + k]!; } sum[6]! += w * d.shade[s]!; sum[7]! += w;
      if (weight[v]! > 0.5) ways.set(way[l]!, (ways.get(way[l]!) ?? 0) + w);
    }
    const long = hypot3(sum[3]!, sum[4]!, sum[5]!) || 1; for (let k = 0; k < 3; k++) { color[i * 3 + k] = (sum[k]! / sum[7]!) * TINT; normal[i * 3 + k] = sum[3 + k]! / long; }
    shade[i] = Math.round(sum[6]! / sum[7]!);
    // ebenes Feld vor dem Gesicht: Das Feld aus der Datei kann zu einer ganz anderen Achse gehören (Krempe, Stiel)
    hatch[i * 2] = x; hatch[i * 2 + 1] = P[v * 3 + 1]! - drop * UNFOLD;
  }
  yield;
  // Gestrichelte Haut: Ihr Feld kann gespiegelt oder gedreht liegen. Eine Ausgleichsebene je Achse überträgt es auf die Lider, so laufen die Striche weiter
  const [dots, angle] = ([...ways].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '1,1.15').split(',').map(Number) as [number, number];
  if (!dots) for (const m of eyes) {
    const A = [0, 0, 0, 0, 0, 0], B = [[0, 0, 0], [0, 0, 0]], own2 = skin.filter((s) => !d.looks[d.look[s]!]!.stipple && hypot3(P[s * 3]! - m[0]!, P[s * 3 + 1]! - m[1]!, P[s * 3 + 2]! - m[2]!) < near); if (own2.length < 6) continue;
    const count = new Map<number, number>(); for (const s of own2) { const c = d.looks[d.look[s]!]!.chart; count.set(c, (count.get(c) ?? 0) + 1); } const chart = [...count].sort((a, b) => b[1] - a[1])[0]![0];
    for (const s of own2) if (d.looks[d.look[s]!]!.chart === chart) { const x = P[s * 3]! - m[0]!, y = P[s * 3 + 1]! - m[1]!; A[0]! += x * x; A[1]! += x * y; A[2]! += x; A[3]! += y * y; A[4]! += y; A[5]!++; for (const k of [0, 1]) { const h = d.hatch[s * 2 + k]!; B[k]![0]! += x * h; B[k]![1]! += y * h; B[k]![2]! += h; } }
    const [a, b, c, e, f, g] = A as [number, number, number, number, number, number], det = a * (e * g - f * f) - b * (b * g - f * c) + c * (b * f - e * c); if (Math.abs(det) < 1e-12) continue;
    const plane = B.map(([p, q, r]) => [(p! * (e * g - f * f) - b * (q! * g - f * r!) + c * (q! * f - e * r!)) / det, (a * (q! * g - f * r!) - p! * (b * g - f * c) + c * (b * r! - q! * c)) / det, (a * (e * r! - q! * f) - b * (b * r! - q! * c) + p! * (b * f - e * c)) / det]);
    points.forEach((v, i) => { if (P[v * 3]! * m[0]! <= 0) return; const x = hatch[i * 2]! - m[0]!, y = hatch[i * 2 + 1]! - m[1]!; plane.forEach(([p, q, r], k) => { hatch[i * 2 + k] = p! * x + q! * y + r!; }); });
  }
  return { points, color, normal, hatch, shade, stipple: !!dots, angle };
}
