/**
 * Stege in den groben Netzstufen: Beim Vereinfachen wächst eine Hand, die in Ruhe am Kleid liegt, mit dem Leib zusammen. Hebt die Figur den Arm, spannt sich dort eine schwarze Haut,
 * denn die Tuschehülle entsteht aus einer groben Stufe. Als Steg gilt eine lange Kante zwischen einem Glied und einem Knochen, die im feinen Netz nirgends aneinandergrenzen.
 */
import { decodeModel, type MeshData } from '../../src/render/imported/format';
import { written } from './innenseiten';

/** Kürzere Kanten (m) sind Nachbarschaft am Gelenk, kein Steg */
const LEAST = 0.1;
/** Grenzen beide Knochen auch im feinen Netz aneinander, darf die Kante der Hülle so viel länger sein als dort: An der Achsel zieht sich der Steg sonst bis zur Hüfte */
const LONGER = 4;
/** So viel Gewicht teilt die umgesetzte Ecke mit ihren Nachbarn, sonst zöge sich die neue Kante in Bewegung lang */
const ALIKE = 0.35;
/** Glieder, die sich vom Leib lösen. In Spieldateien nur die Arme: Dort sind die groben Stufen selbst der Körper, und ein Rock über Schienbein und Fuß bekäme Löcher. In Nahdateien (`hull`) dienen sie nur der Tuschehülle */
const ARM = /^(arm|fore|hand)[LR]$/, LIMB = /^(arm|fore|hand|shin|foot|toe)[LR]$/;
/** Knochen, die im Glied aufeinander folgen */
const CHAINS = [['chest', 'sh', 'arm', 'fore', 'hand', 'wpn'], ['hips', 'leg', 'shin', 'foot', 'toe']];
/** In der Hülle gilt sonst (Rock, Taille, Haar) erst eine so lange Kante (m) als Steg, und nur zwischen Knochen, die im feinen Netz nirgends aneinandergrenzen */
const LEAST_CLOTH = 0.2;

/** Bleiben, wie sie sind. lodge_warden und belfry_warden: Unter Umhang und Rückenplatte gehen Ärmel und Rücken der groben Stufen ineinander über, getrennt klaffte dort ein Loch. npc_veyra: Ihre Datei wird gesondert gepflegt */
export const KEEP: ReadonlySet<string> = new Set(['belfry_warden', 'lodge_warden', 'npc_veyra']);

const measure = (d: MeshData, a: number, b: number) => Math.hypot(...[0, 1, 2].map((k) => d.position[a * 3 + k]! - d.position[b * 3 + k]!));
/** Anteil der Knochengewichte, den zwei Punkte gemeinsam haben (0 bis 1) */
function shared(d: MeshData, a: number, b: number): number {
  let sum = 0;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (d.skinIndex[a * 4 + i] === d.skinIndex[b * 4 + k]) sum += Math.min(d.skinWeight[a * 4 + i]!, d.skinWeight[b * 4 + k]!);
  return sum;
}
/** Knochen mit dem größten Anteil je Punkt */
function mainBones(d: MeshData): Uint8Array {
  return Uint8Array.from({ length: d.n }, (_, v) => {
    const share = new Map<number, number>(); let best = 0, most = -1;
    for (let k = 0; k < 4; k++) { const b = d.skinIndex[v * 4 + k]!, w = (share.get(b) ?? 0) + d.skinWeight[v * 4 + k]!; share.set(b, w); if (w > most) { most = w; best = b; } }
    return best;
  });
}
/** Folgen beide Knochen im selben Arm oder Bein aufeinander? Von der Schulter zur Hand spannt sich sonst eine Sehne über den gebeugten Ellbogen */
const joined = (a: string, b: string) => CHAINS.some((chain) => { const x = chain.indexOf(a.replace(/[LR]$/, '')), y = chain.indexOf(b.replace(/[LR]$/, '')), side = (s: string) => /[LR]$/.exec(s)?.[0]; return x >= 0 && y >= 0 && Math.abs(x - y) <= 1 && (!side(a) || !side(b) || side(a) === side(b)); });

/** Liegen beide im selben Arm oder an seiner Schulter? */
const sameArm = (a: string, b: string) => [a, b].every((n) => /^(chest|(sh|arm|fore|hand|wpn)[LR])$/.test(n)) && (a === 'chest' || b === 'chest' || a.slice(-1) === b.slice(-1));

/** Prüft Punktpaare: Wäre eine Kante zwischen ihnen ein Steg? Mit `fresh` (neue Kante) zählt jede zwischen Knochen, die im feinen Netz nirgends aneinandergrenzen, auch eine kurze */
function judge(d: MeshData, hull: boolean): (a: number, b: number, fresh?: boolean) => boolean {
  const bones = d.bones!, main = mainBones(d), key = (a: number, b: number) => Math.min(a, b) * 256 + Math.max(a, b), known = new Map<number, number>(), fine = d.lists[0];
  for (let t = 0; t < fine.length; t += 3) for (let q = 0; q < 3; q++) { const a = fine[t + q]!, b = fine[t + ((q + 1) % 3)]!, k = key(main[a]!, main[b]!); known.set(k, Math.max(known.get(k) ?? 0, measure(d, a, b))); }
  return (a, b, fresh = false) => {
    const x = bones[main[a]!]!, y = bones[main[b]!]!; if (x === y || joined(x, y) || (!hull && sameArm(x, y))) return false;
    const usual = known.get(key(main[a]!, main[b]!)), limb = [x, y].some((n) => (hull ? LIMB : ARM).test(n)); if (fresh && usual === undefined) return true;
    return measure(d, a, b) > (limb && (hull || usual === undefined) ? Math.max(LEAST, LONGER * (usual ?? 0)) : hull && usual === undefined ? LEAST_CLOTH : Infinity);
  };
}

/** Findet die Stege einer Stufe: Anfang des Dreiecks in der Liste */
export function bridges(d: MeshData, level: 1 | 2, hull: boolean): number[] {
  if (!d.bones?.length || d.cuts) return []; // zerlegte Figuren: Ihre Glieder sind schon getrennt und je für sich geschlossen
  const T = d.lists[level], bridge = judge(d, hull), out: number[] = [];
  for (let t = 0; t < T.length; t += 3) if ([0, 1, 2].some((q) => bridge(T[t + q]!, T[t + ((q + 1) % 3)]!))) out.push(t);
  return out;
}

/** Trennt die Stege: Die fremde Ecke rückt auf den Punkt der eigenen Seite, der ihr in Ruhe am nächsten liegt. So bleibt die Fläche geschlossen, folgt aber nur noch einem Körperteil */
export function unbridged(file: Uint8Array, hull: boolean): { file: Uint8Array; cut: number; lost: number } {
  const d = decodeModel(file.slice().buffer); let cut = 0, lost = 0; if (!d.bones?.length || d.cuts) return { file, cut, lost };
  const bridge = judge(d, hull), fine = [...new Set(d.lists[0])], lists = d.lists.map((T, level) => {
    const found = new Set(level ? bridges(d, level as 1 | 2, hull) : []); if (!found.size) return T; cut += found.size;
    const out: number[] = [];
    for (let t = 0; t < T.length; t += 3) {
      const tri = [T[t]!, T[t + 1]!, T[t + 2]!]; if (!found.has(t)) { out.push(...tri); continue; }
      const up = facing(d, tri); let best = Infinity, moved: number[] | null = null;
      for (let q = 0; q < 3; q++) {
        const a = tri[(q + 1) % 3]!, b = tri[(q + 2) % 3]!; if (bridge(a, b)) continue;
        for (const v of fine) {
          const far = measure(d, v, tri[q]!); if (far >= best || d.place[v] === d.place[a] || d.place[v] === d.place[b] || bridge(v, a, true) || bridge(v, b, true) || shared(d, v, a) < ALIKE || shared(d, v, b) < ALIKE) continue;
          const next = tri.map((x, k) => (k === q ? v : x)), way = facing(d, next); if (way.reduce((s, x, k) => s + x * up[k]!, 0) > 0) { best = far; moved = next; }
        }
      }
      if (moved) out.push(...moved); else lost++;
    }
    return Uint32Array.from(out);
  });
  return cut ? { file: written(d, { lists, ...(d.lining ? { lining: d.lining } : {}) }), cut, lost } : { file, cut, lost };
}
/** Richtung eines Dreiecks, Länge gleich doppelte Fläche */
function facing(d: MeshData, [a, b, c]: number[]): number[] {
  const P = d.position, e = [0, 1, 2].map((k) => P[b! * 3 + k]! - P[a! * 3 + k]!), g = [0, 1, 2].map((k) => P[c! * 3 + k]! - P[a! * 3 + k]!);
  return [e[1]! * g[2]! - e[2]! * g[1]!, e[2]! * g[0]! - e[0]! * g[2]!, e[0]! * g[1]! - e[1]! * g[0]!];
}
