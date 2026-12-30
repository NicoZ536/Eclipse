/** Ausrüstung: vom Modell des Spiels zum Netz der Werkstatt und zurück in das Format, das Hand, Rüstung und Boden zeichnen. */
import * as THREE from 'three';
import { findBase } from '../../../data/items';
import type { ItemLook, Solid, Tone } from '../../../data/items/looks/solids';
import { groundTones, looseParts } from '../../../render/fx/lootGear';
import { Geo, SURF } from '../../../render/geo/Geo';
import type { Look, MeshData } from '../../../render/imported/format';
import { Body } from './body';
import { readGeometry } from './build';
import { type Mesh, SURF_STEP, TONES, emptyMesh, faces, points } from './mesh';

export const lookOfItem = (id: string): ItemLook | null => findBase(id.replace(/#.*$/, ''))?.look?.() ?? null;
/** Körper eines Stücks laut Bauplan; `#side`, `#shoulder`, `#back` sind seine übrigen Teile */
const solidsOf = (look: ItemLook, part: string): readonly Solid[] => (part === 'side' ? look.side : part === 'shoulder' ? look.spots?.shoulder : part === 'back' ? look.spots?.back : look.main) ?? [];
/** Welche Teile ein Stück hat, außer dem Hauptteil */
export const sidesOf = (id: string): string[] => { const l = lookOfItem(id); return l ? ['side', 'shoulder', 'back'].filter((p) => solidsOf(l, p).length && !(p === 'side' && l.side === l.main)) : []; };

/** Netz einer Modelldatei. Gegenstände färben ihre Stoffe nach der Farbtafel des Stücks. */
export function readData(d: MeshData, look: ItemLook | null = null): Mesh {
  const lining = d.lining?.[0], list = lining?.length ? Uint32Array.from([...d.lists[0], ...lining]) : d.lists[0], known = new Int32Array(d.n).fill(-1), from: number[] = []; for (const v of list) if (known[v]! < 0) { known[v] = from.length; from.push(v); }
  const m = emptyMesh(from.length, list.length / 3), tones = look && groundTones(look); from.forEach((v, i) => {
    const l = d.looks[d.look[v]!]!, own = l.tone && tones ? tones(l.tone) : null, c = own ? own.c : l.c, glow = own ? own.glow : l.glow ?? 0, surf = own ? own.surf : l.surf ?? (l.metal ? SURF.metal : SURF.plain);
    for (let k = 0; k < 3; k++) { m.pos[i * 3 + k] = d.position[v * 3 + k]!; m.nor[i * 3 + k] = d.normal[v * 3 + k]!; m.col[i * 4 + k] = Math.sqrt(Math.min(1, Math.max(0, c[k]!))); } m.col[i * 4 + 3] = Math.min(1, ((d.shade[v]! / 255) * 1.4 * (l.lining ? 0.45 : 1)) / 1.25); m.mat[i * 4] = glow; m.mat[i * 4 + 2] = surf * SURF_STEP; m.mat[i * 4 + 3] = surf === SURF.metal ? 0.6 : 0; m.uv[i * 2] = d.hatch[v * 2]!; m.uv[i * 2 + 1] = d.hatch[v * 2 + 1]!; m.tone[i] = l.tone ? Math.max(0, TONES.indexOf(l.tone)) : 0;
  }); list.forEach((v, i) => { m.idx[i] = known[v]!; }); return m;
}
/** Netz aus dem Bauplan, für Stücke ohne Modelldatei */
export function solidMesh(id: string): Mesh | null {
  const look = lookOfItem(id); if (!look) return null; const list = looseParts(solidsOf(look, id.split('#')[1] ?? ''), look), geo = new Geo(3), tones: number[] = []; for (const [p, k, tone] of list) { geo.add(p, k); while (tones.length < geo.tone.length) tones.push(TONES.indexOf(tone)); } if (!tones.length) return null; const m = readGeometry(geo.build(false)); m.tone.set(tones); return m;
}
/** Netz der Werkstatt im Format der Modelldateien. Stoffe behalten ihre Farbtafel, so leuchten seltene Stücke weiter; Umgefärbtes trägt seine eigene Farbe. */
export function toData(near: Mesh): MeshData {
  let mid = near; if (faces(near) > 2600) { const b = Body.from(near); b.apply({ do: 'thin', to: 2400 / faces(near) }); mid = b.mesh(); }
  const all = mid === near ? [near] : [near, mid], n = all.reduce((s, m) => s + points(m), 0), looks: Look[] = [], known = new Map<string, number>(), places = new Map<string, number>(), position = new Float32Array(n * 3), normal = new Float32Array(n * 3), look = new Uint16Array(n), shade = new Uint8Array(n), hatch = new Float32Array(n * 2), place = new Uint32Array(n), lists: Uint32Array[] = []; let at = 0;
  for (const m of all) {
    lists.push(m.idx.map((v) => v + at)); for (let i = 0; i < points(m); i++, at++) {
      const tone = TONES[m.tone[i]!] || undefined, c = [0, 1, 2].map((k) => Math.round(m.col[i * 4 + k]! ** 2 * 40) / 40) as [number, number, number], surf = Math.round(m.mat[i * 4 + 2]! / SURF_STEP), glow = Math.round(m.mat[i * 4]! * 10) / 10, key = tone ?? `${c.join()}|${surf}|${glow}`; let l = known.get(key);
      if (l === undefined) { known.set(key, (l = looks.length)); looks.push({ c, chart: 0, ...(surf ? { surf } : {}), ...(surf === SURF.metal ? { metal: 0.6 } : {}), ...(glow ? { glow } : {}), ...(tone ? { tone: tone as Tone } : {}) }); }
      const p = `${m.pos[i * 3]!.toFixed(4)},${m.pos[i * 3 + 1]!.toFixed(4)},${m.pos[i * 3 + 2]!.toFixed(4)}`; let q = places.get(p); if (q === undefined) places.set(p, (q = places.size)); place[at] = q; look[at] = l; shade[at] = Math.round(Math.min(1, (m.col[i * 4 + 3]! * 1.25) / 1.4) * 255); position.set(m.pos.subarray(i * 3, i * 3 + 3), at * 3); normal.set(m.nor.subarray(i * 3, i * 3 + 3), at * 3); hatch.set(m.uv.subarray(i * 2, i * 2 + 2), at * 2);
    }
  }
  const box = new THREE.Box3().setFromArray(position), first = lists[0]! as Uint32Array<ArrayBuffer>, second = (lists[1] ?? first) as Uint32Array<ArrayBuffer>; return { kind: 'item', n, places: places.size, origin: n ? (box.min.toArray() as [number, number, number]) : [0, 0, 0], step: 1e-4, crease: 0.76, looks, charts: [{ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], r: 0 }], place, position, normal, look, shade, thick: new Uint8Array(places.size), hatch, skinIndex: new Uint8Array(0), skinWeight: new Float32Array(0), lists: [first, second, second] };
}
