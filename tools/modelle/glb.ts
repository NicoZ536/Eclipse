/** Liest GLB-Dateien zu einem Dreieckshaufen mit Farben, samt Skelett und Hautgewichten, falls vorhanden. Bewegungen und Kameras darin werden übergangen. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { decodePicture, type Picture } from './bild';

export interface Material {
  /** Faktoren, linear */ color: [number, number, number]; metal: number; emissive: [number, number, number];
  colorMap?: Picture; metalMap?: Picture; emissiveMap?: Picture;
}
/** Dreiecke mit eigenen Ecken: je Ecke Lage, Bildlage und Farbfaktor, je Dreieck ein Material */
export interface Soup { position: Float64Array; uv: Float32Array; tone: Float32Array; material: Uint16Array; materials: Material[]; /** nur mit Skelett */ skin?: Skin; skeleton?: Skeleton }
/** Knochen je Ecke: `SLOTS` Nummern im Skelett und ihre Gewichte */
export interface Skin { index: Uint16Array; weight: Float32Array }
export const SLOTS = 8;
/** Skelett der GLB in der Haltung, in der das Modell dasteht. Eltern sind Knochen (−1 = keiner), Lagen in Metern der Datei */
export interface Skeleton { names: string[]; parent: number[]; pos: Float64Array }
/** Die `SLOTS` stärksten Einträge einer Knochenliste, gleiche zusammengefasst */
export function strongest(list: readonly (readonly [bone: number, weight: number])[]): [number, number][] {
  const sum = new Map<number, number>(); for (const [b, w] of list) if (w > 0) sum.set(b, (sum.get(b) ?? 0) + w);
  return [...sum].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, SLOTS);
}

interface View { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; extensions?: Record<string, MeshoptView> }
interface MeshoptView { buffer: number; byteOffset?: number; byteLength: number; byteStride: number; count: number; mode: string; filter?: string }
interface Accessor { bufferView?: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string; sparse?: unknown }
interface TextureRef { index: number; texCoord?: number; extensions?: { KHR_texture_transform?: { offset?: number[]; scale?: number[]; rotation?: number } } }
interface Gltf {
  scene?: number; scenes?: { nodes?: number[] }[]; extensionsRequired?: string[];
  nodes?: { name?: string; skin?: number; mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[];
  skins?: { joints: number[]; inverseBindMatrices?: number }[];
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number; material?: number; mode?: number }[] }[];
  materials?: { pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: TextureRef; metallicFactor?: number; metallicRoughnessTexture?: TextureRef }; emissiveFactor?: number[]; emissiveTexture?: TextureRef }[];
  textures?: { source?: number; extensions?: Record<string, { source: number }> }[]; images?: { bufferView?: number; mimeType?: string; uri?: string }[];
  accessors?: Accessor[]; bufferViews?: View[]; buffers?: { byteLength: number }[];
}
type Primitive = NonNullable<Gltf['meshes']>[number]['primitives'][number];
const SIZES: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const READERS: Record<number, [bytes: number, read: (v: DataView, at: number) => number, full: number]> = {
  5120: [1, (v, at) => v.getInt8(at), 127], 5121: [1, (v, at) => v.getUint8(at), 255], 5122: [2, (v, at) => v.getInt16(at, true), 32767],
  5123: [2, (v, at) => v.getUint16(at, true), 65535], 5125: [4, (v, at) => v.getUint32(at, true), 1], 5126: [4, (v, at) => v.getFloat32(at, true), 1],
};
const KNOWN = new Set(['EXT_meshopt_compression', 'KHR_meshopt_compression', 'KHR_mesh_quantization', 'KHR_texture_transform', 'EXT_texture_webp', 'KHR_materials_unlit']);

export async function readGlb(file: Uint8Array): Promise<Soup> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('keine GLB-Datei');
  let json: Gltf | null = null, bin = new Uint8Array();
  for (let at = 12; at < file.length; ) {
    const size = view.getUint32(at, true), kind = view.getUint32(at + 4, true), body = file.subarray(at + 8, at + 8 + size);
    if (kind === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(body)) as Gltf;
    else if (kind === 0x004e4942) bin = new Uint8Array(body);
    at += 8 + size;
  }
  if (!json) throw new Error('GLB ohne Beschreibung');
  const strange = (json.extensionsRequired ?? []).filter((e) => !KNOWN.has(e));
  if (strange.length) throw new Error(`GLB braucht ${strange.join(', ')}; bitte ohne exportieren (Meshopt ist erlaubt)`);
  await MeshoptDecoder.ready;
  return new Reader(json, bin).soup();
}

class Reader {
  private views = new Map<number, { data: DataView; stride: number }>(); private pictures = new Map<number, Promise<Picture>>();
  private position: number[] = []; private uv: number[] = []; private tone: number[] = []; private material: number[] = []; private skinIndex: number[] = []; private skinWeight: number[] = [];
  /** Lage jedes Knotens; Knoten → Nummer im Skelett */ private world: Matrix4[] = []; private bones = new Map<number, number>(); private above: number[] = [];
  constructor(private g: Gltf, private bin: Uint8Array) {}

  async soup(): Promise<Soup> {
    const { g } = this, materials: Material[] = [];
    for (const m of g.materials ?? []) materials.push(await this.readMaterial(m));
    materials.push({ color: [1, 1, 1], metal: 0, emissive: [0, 0, 0] }); // für Netze ohne Material
    const roots = g.scenes?.[g.scene ?? 0]?.nodes ?? (g.nodes ?? []).map((_, i) => i);
    for (const n of roots) this.locate(n, -1, new Matrix4());
    for (const n of [...new Set((g.skins ?? []).flatMap((s) => s.joints))].sort((a, b) => a - b)) if (this.world[n]) this.bones.set(n, this.bones.size);
    for (const n of roots) this.visit(n);
    if (!this.material.length) throw new Error('GLB ohne Dreiecke');
    return { position: Float64Array.from(this.position), uv: Float32Array.from(this.uv), tone: Float32Array.from(this.tone), material: Uint16Array.from(this.material), materials, ...this.skeleton() };
  }
  private skeleton(): Pick<Soup, 'skin' | 'skeleton'> {
    if (!this.bones.size || !this.skinWeight.some((w) => w > 0)) return {};
    const nodes = [...this.bones.keys()], at = new Vector3();
    return {
      skin: { index: Uint16Array.from(this.skinIndex), weight: Float32Array.from(this.skinWeight) },
      skeleton: { names: nodes.map((n) => this.g.nodes![n]!.name ?? `Knoten ${n}`), parent: nodes.map((n) => this.boneAbove(this.above[n]!)), pos: Float64Array.from(nodes.flatMap((n) => at.setFromMatrixPosition(this.world[n]!).toArray())) },
    };
  }
  /** der Knoten selbst oder sein nächster Vorfahr, der ein Knochen ist */
  private boneAbove(n: number): number { while (n >= 0 && !this.bones.has(n)) n = this.above[n]!; return n < 0 ? -1 : this.bones.get(n)!; }

  private view(i: number): { data: DataView; stride: number } {
    let known = this.views.get(i);
    if (known) return known;
    const v = this.g.bufferViews![i]!, packed = v.extensions?.EXT_meshopt_compression ?? v.extensions?.KHR_meshopt_compression;
    if (packed) {
      const from = packed.byteOffset ?? 0, out = new Uint8Array(packed.count * packed.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, packed.count, packed.byteStride, this.bin.subarray(from, from + packed.byteLength), packed.mode, packed.filter);
      known = { data: new DataView(out.buffer), stride: packed.byteStride };
    } else known = { data: new DataView(this.bin.buffer, this.bin.byteOffset + (v.byteOffset ?? 0), v.byteLength), stride: v.byteStride ?? 0 };
    this.views.set(i, known);
    return known;
  }
  private numbers(i: number): { values: Float64Array; size: number; count: number } {
    const a = this.g.accessors![i]!, size = SIZES[a.type]!, [bytes, read, full] = READERS[a.componentType]!, values = new Float64Array(a.count * size);
    if (a.sparse) throw new Error('GLB mit dünn besetzten Feldern wird nicht gelesen');
    if (a.bufferView === undefined) return { values, size, count: a.count };
    const { data, stride } = this.view(a.bufferView), step = stride || bytes * size, from = a.byteOffset ?? 0;
    for (let k = 0; k < a.count; k++) for (let c = 0; c < size; c++) { const v = read(data, from + k * step + c * bytes); values[k * size + c] = a.normalized ? Math.max(-1, v / full) : v; }
    return { values, size, count: a.count };
  }
  private picture(ref: TextureRef | undefined): Promise<Picture> | undefined {
    if (!ref) return undefined;
    const t = this.g.textures![ref.index]!, source = t.source ?? t.extensions?.EXT_texture_webp?.source;
    if (source === undefined) throw new Error('GLB: Textur ohne lesbares Bild');
    let p = this.pictures.get(source);
    if (!p) {
      const image = this.g.images![source]!;
      if (image.bufferView === undefined) throw new Error('GLB: Bild liegt nicht in der Datei');
      const { data } = this.view(image.bufferView);
      this.pictures.set(source, (p = decodePicture(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), image.mimeType ?? 'image/png')));
    }
    return p;
  }
  private async readMaterial(m: NonNullable<Gltf['materials']>[number]): Promise<Material> {
    const pbr = m.pbrMetallicRoughness ?? {}, colorMap = await this.picture(pbr.baseColorTexture), metalMap = await this.picture(pbr.metallicRoughnessTexture), emissiveMap = await this.picture(m.emissiveTexture);
    const three = (l: number[] | undefined, d: number): [number, number, number] => [l?.[0] ?? d, l?.[1] ?? d, l?.[2] ?? d];
    // Ohne eigene Metallkarte sagt der Faktor nichts: Viele Generatoren lassen ihn auf 1 stehen
    return { color: three(pbr.baseColorFactor, 1), metal: metalMap ? pbr.metallicFactor ?? 1 : 0, emissive: three(m.emissiveFactor, 0), ...(colorMap ? { colorMap } : {}), ...(metalMap ? { metalMap } : {}), ...(emissiveMap ? { emissiveMap } : {}) };
  }

  private locate(i: number, parent: number, above: Matrix4) {
    const n = this.g.nodes![i]!, own = new Matrix4();
    if (n.matrix) own.fromArray(n.matrix);
    else own.compose(new Vector3(...(n.translation ?? [0, 0, 0])), new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])));
    this.world[i] = above.clone().multiply(own); this.above[i] = parent;
    for (const c of n.children ?? []) this.locate(c, i, this.world[i]!);
  }
  private visit(i: number) {
    const n = this.g.nodes![i]!;
    if (n.mesh !== undefined) for (const p of this.g.meshes![n.mesh]!.primitives) this.add(p, i);
    for (const c of n.children ?? []) this.visit(c);
  }
  /** Bewegung und Knochen je Punkt eines Netzes mit Haut: Die Lage seines eigenen Knotens zählt dort nicht (glTF), nur die der Knochen. */
  private dress(p: Primitive, skin: NonNullable<Gltf['skins']>[number]): ((k: number) => { move: Matrix4; bones: [number, number][] }) | null {
    const sets = [0, 1, 2, 3].flatMap((s) => (p.attributes[`JOINTS_${s}`] === undefined || p.attributes[`WEIGHTS_${s}`] === undefined ? [] : [{ joints: this.numbers(p.attributes[`JOINTS_${s}`]!).values, weights: this.numbers(p.attributes[`WEIGHTS_${s}`]!).values }]));
    if (!sets.length) return null;
    const bind = skin.inverseBindMatrices === undefined ? null : this.numbers(skin.inverseBindMatrices).values;
    const moves = skin.joints.map((n, j) => { if (!this.world[n]) throw new Error('GLB: Knochen außerhalb der Szene'); const m = this.world[n]!.clone(); return bind ? m.multiply(new Matrix4().fromArray(bind, j * 16)) : m; });
    return (k) => {
      const all = sets.flatMap(({ joints, weights }) => [0, 1, 2, 3].map((c): [number, number] => [joints[k * 4 + c]!, weights[k * 4 + c]!])), l = strongest(all), sum = l.reduce((s, [, w]) => s + w, 0);
      if (l.some(([j]) => !moves[j])) throw new Error('GLB: Punkt an einem unbekannten Knochen');
      if (!sum) return { move: moves[0]!, bones: [] };
      const move = new Matrix4(); move.elements.fill(0);
      for (const [j, w] of l) for (let e = 0; e < 16; e++) move.elements[e]! += (moves[j]!.elements[e]! * w) / sum;
      return { move, bones: l.map(([j, w]) => [this.bones.get(skin.joints[j]!)!, w / sum]) };
    };
  }
  private add(p: Primitive, node: number) {
    if ((p.mode ?? 4) !== 4) return; // nur Dreiecke
    const { g } = this, at = this.numbers(p.attributes.POSITION!), material = p.material ?? g.materials?.length ?? 0, pbr = g.materials?.[material]?.pbrMetallicRoughness;
    const ref = pbr?.baseColorTexture ?? g.materials?.[material]?.emissiveTexture, uvSet = p.attributes[`TEXCOORD_${ref?.texCoord ?? 0}`], uv = uvSet === undefined ? null : this.numbers(uvSet), move = ref?.extensions?.KHR_texture_transform;
    const colors = p.attributes.COLOR_0 === undefined ? null : this.numbers(p.attributes.COLOR_0), index = p.indices === undefined ? null : this.numbers(p.indices).values;
    const skinIndex = g.nodes![node]!.skin, skin = skinIndex === undefined ? null : this.dress(p, g.skins![skinIndex]!), world = this.world[node]!;
    // Starres Teil an einem Knochen (Waffe in der Hand): hängt ganz an ihm
    const holder = skin ? -1 : this.boneAbove(node), rigid: [number, number][] = holder < 0 ? [] : [[holder, 1]], known = new Map<number, ReturnType<NonNullable<typeof skin>>>();
    const dressed = (k: number) => { if (!skin) return { move: world, bones: rigid }; let d = known.get(k); if (!d) known.set(k, (d = skin(k))); return d; };
    const first = index ? index[0]! : 0, turned = dressed(first).move.determinant() < 0, count = index ? index.length : at.count, v = new Vector3(), [ou = 0, ov = 0] = move?.offset ?? [], [su = 1, sv = 1] = move?.scale ?? [], cs = Math.cos(move?.rotation ?? 0), sn = Math.sin(move?.rotation ?? 0);
    for (let t = 0; t + 2 < count; t += 3) {
      this.material.push(material);
      for (const e of turned ? [0, 2, 1] : [0, 1, 2]) {
        const k = index ? index[t + e]! : t + e;
        const { move: to, bones } = dressed(k); for (let c = 0; c < SLOTS; c++) { this.skinIndex.push(bones[c]?.[0] ?? 0); this.skinWeight.push(bones[c]?.[1] ?? 0); }
        v.fromArray(at.values, k * 3).applyMatrix4(to); this.position.push(v.x, v.y, v.z);
        const a = (uv?.values[k * 2] ?? 0) * su, b = (uv?.values[k * 2 + 1] ?? 0) * sv; this.uv.push(ou + a * cs + b * sn, ov - a * sn + b * cs);
        for (let c = 0; c < 3; c++) this.tone.push(colors ? colors.values[k * colors.size + c]! : 1);
      }
    }
  }
}

/** Skelett und Gewichte eines Prüfmodells: je Punkt bis `SLOTS` Knochen */
export interface Rigging { skeleton: Skeleton; skin: Skin; /** Knoten über dem Skelett, wie ihn Exporteure setzen (Maßstab, Drehung): Die Datei stellt das Modell trotzdem an dieselbe Stelle */ armature?: { rotation: [number, number, number, number]; scale: number } }
/** Schreibt eine einfache GLB mit einer Farbtextur, auf Wunsch mit Skelett (Prüfmodelle) */
export function writeGlb(m: { position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint32Array; png: Uint8Array; rig?: Rigging }): Uint8Array {
  const views: View[] = [], blobs: Uint8Array[] = [], accessors: object[] = []; let at = 0;
  const put = (a: Float32Array | Uint32Array | Uint16Array | Uint8Array) => { const p = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), size = Math.ceil(p.length / 4) * 4, b = new Uint8Array(size); b.set(p); blobs.push(b); views.push({ buffer: 0, byteOffset: at, byteLength: p.length }); at += size; return views.length - 1; };
  const field = (a: Parameters<typeof put>[0], componentType: number, type: string, more: object = {}) => { accessors.push({ bufferView: put(a), componentType, count: a.length / SIZES[type]!, type, ...more }); return accessors.length - 1; };
  const n = m.position.length / 3, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  m.position.forEach((x, i) => { min[i % 3] = Math.min(min[i % 3]!, x); max[i % 3] = Math.max(max[i % 3]!, x); });
  const attributes: Record<string, number> = { POSITION: field(m.position, 5126, 'VEC3', { min, max }), NORMAL: field(m.normal, 5126, 'VEC3'), TEXCOORD_0: field(m.uv, 5126, 'VEC2') }, indices = field(m.index, 5125, 'SCALAR'), image = put(m.png);
  let nodes: object[] = [{ mesh: 0 }], roots = [0], skins: object[] | undefined;
  if (m.rig) {
    const { skeleton, skin, armature } = m.rig, count = skeleton.names.length, spot = (i: number) => new Vector3().fromArray(skeleton.pos, i * 3), wide = Array.from({ length: n }, (_, v) => skin.weight.subarray(v * SLOTS + 4, v * SLOTS + 8).some((w) => w > 0)).some(Boolean);
    for (let s = 0; s < (wide ? 2 : 1); s++) {
      const pick = <T extends Float32Array | Uint16Array>(list: T, out: T): T => { for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) out[v * 4 + k] = list[v * SLOTS + s * 4 + k]!; return out; };
      attributes[`JOINTS_${s}`] = field(pick(skin.index, new Uint16Array(n * 4)), 5123, 'VEC4'); attributes[`WEIGHTS_${s}`] = field(pick(skin.weight, new Float32Array(n * 4)), 5126, 'VEC4');
    }
    // Knoten 0 = Netz, 1 = Gestell, ab 2 die Knochen; ihre Ruhelage hat keine eigene Drehung
    const frame = new Matrix4().compose(new Vector3(), new Quaternion(...(armature?.rotation ?? [0, 0, 0, 1])), new Vector3().setScalar(armature?.scale ?? 1)), back = frame.clone().invert(), bind = new Float32Array(count * 16), children = (p: number) => skeleton.parent.flatMap((q, i) => (q === p ? [i + 2] : []));
    for (let i = 0; i < count; i++) new Matrix4().makeTranslation(spot(i).applyMatrix4(back)).premultiply(frame).invert().toArray(bind, i * 16);
    const kids = (list: number[]) => (list.length ? { children: list } : {});
    nodes = [{ mesh: 0, skin: 0 }, { name: 'Armature', rotation: armature?.rotation ?? [0, 0, 0, 1], scale: [1, 1, 1].map(() => armature?.scale ?? 1), ...kids(children(-1)) }, ...skeleton.names.map((name, i) => { const p = skeleton.parent[i]!, own = spot(i).applyMatrix4(back); if (p >= 0) own.sub(spot(p).applyMatrix4(back)); return { name, translation: own.toArray(), ...kids(children(i)) }; })];
    roots = [0, 1]; skins = [{ joints: skeleton.names.map((_, i) => i + 2), inverseBindMatrices: field(bind, 5126, 'MAT4') }];
  }
  const json = JSON.stringify({
    asset: { version: '2.0', generator: 'eclipse-pruefmodelle' }, scene: 0, scenes: [{ nodes: roots }], nodes, meshes: [{ primitives: [{ attributes, indices, material: 0 }] }], ...(skins ? { skins } : {}),
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 } }], textures: [{ source: 0 }], images: [{ bufferView: image, mimeType: 'image/png' }], buffers: [{ byteLength: at }], bufferViews: views, accessors,
  });
  const text = new TextEncoder().encode(json.padEnd(Math.ceil(json.length / 4) * 4)), out = Buffer.alloc(28 + text.length + at);
  out.writeUInt32LE(0x46546c67); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(text.length, 12); out.writeUInt32LE(0x4e4f534a, 16); out.set(text, 20);
  out.writeUInt32LE(at, 20 + text.length); out.writeUInt32LE(0x004e4942, 24 + text.length); let o = 28 + text.length; for (const b of blobs) { out.set(b, o); o += b.length; }
  return out;
}
