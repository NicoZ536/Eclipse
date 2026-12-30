import type * as THREE from 'three';
import type { Kit } from '../../../game/kit';

export const STAGES = [{ key: 'shadow', label: 'Schatten' }, { key: 'draw', label: 'Bild' }, { key: 'post', label: 'Nachbearbeitung' }] as const;
/** Ein Zeichenaufruf des untersuchten Bildes */
export interface DrawCall { stage: number; object: THREE.Object3D; material: THREE.Material; geometry: THREE.BufferGeometry; calls: number; tris: number; cpu: number; gpu: number }
export interface Cost { calls: number; tris: number; cpu: number; /** NaN = nicht messbar */ gpu: number; /** Aufrufe je Stufe */ stages: [number, number, number] }
export interface ObjectCost extends Cost { id: number; name: string; kind: string; material: string; /** Exemplare in einem Aufruf */ count: number; /** Verweis in die Szene des Editors */ ref: string | null; hidden: boolean }
export interface MaterialCost extends Cost { id: number; name: string; kind: string; objects: number; textures: number; transparent: boolean }
/** Requisiten einer Art in den gemeinsamen Stapeln */ export interface PropCost { kind: string; count: number; tris: number; shadow: number }
export interface MemoryItem { name: string; bytes: number; info: string }
export interface SceneReport { /** Nummer des Bildes */ frame: number; at: number; place: string; stages: (Cost & { label: string })[]; objects: ObjectCost[]; materials: MaterialCost[]; /** Was in den Stapeln steckt, gezählt nach Dreiecken */ props: PropCost[]; /** aus Maßen und Formaten errechnet */ memory: { textures: number; geometries: number; targets: number; top: MemoryItem[] }; counts: { objects: number; visible: number; lights: number; instances: number }; gpu: boolean }

const zero = (): Cost => ({ calls: 0, tris: 0, cpu: 0, gpu: 0, stages: [0, 0, 0] });
const add = (c: Cost, d: DrawCall) => { c.calls += d.calls; c.tris += d.tris; c.cpu += d.cpu; c.gpu += d.gpu; c.stages[d.stage]! += d.calls; };
/** Bytes je Bildpunkt nach Format und Zahlentyp */
export function texelBytes(T: typeof THREE, t: Pick<THREE.Texture, 'format' | 'type'>): number { const f = t.format as number, ch = f === T.RedFormat ? 1 : f === T.RGFormat ? 2 : 4, y = t.type as number; if (f === T.DepthFormat || f === T.DepthStencilFormat || y === T.UnsignedInt101111Type || y === T.UnsignedInt248Type) return 4; return ch * (y === T.FloatType || y === T.UnsignedIntType || y === T.IntType ? 4 : y === T.HalfFloatType || y === T.UnsignedShortType || y === T.ShortType ? 2 : 1); }

/** Untersuchung der Szene: Was hat wie viel gekostet, wo steckt der Speicher, wo steht das Ding? */
export class SceneScan {
  private byId = new Map<number, THREE.Object3D>(); private hidden = new Map<THREE.Object3D, number>(); private box: { node: THREE.Object3D; until: number } | null = null;
  constructor(private kit: Kit) {}
  /** Wesen, zu dem ein Teil gehört */
  private owner(o: THREE.Object3D): { id: number; name: string } | null { const figs = this.kit.parts.stage?.figs, w = this.kit.world; if (!figs) return null; for (let p: THREE.Object3D | null = o; p; p = p.parent) for (const [id, f] of figs) if (f.root === p) return { id, name: w?.state.actors.find((a) => a.id === id)?.name ?? f.who ?? 'Figur' }; return null; }
  private matName(m: THREE.Material): string { for (const [k, x] of this.kit.parts.mats) if (x === m) return k.includes('"key"') ? `Weltmaterial ${/"key":"([^"]+)"/.exec(k)?.[1] ?? ''}`.trim() : 'Weltmaterial'; return m.name || m.type; }
  private name(o: THREE.Object3D, m: THREE.Material): string {
    const own = this.owner(o); if (own) return `${own.name}${o.name ? ` · ${o.name}` : ''}`; if (o.name) return o.name.replace(/, (hoch|niedrig)$/, ' ($1)'); for (let p = o.parent; p; p = p.parent) if (p.name && p.type !== 'Scene') return `${p.name} · ${o.type}`;
    const g = (o as THREE.Mesh).geometry, a = g?.attributes ?? {}; if ((o as THREE.BatchedMesh).isBatchedMesh) return `Stapel ${o.id}`; if (a.a0) return a.a5 ? 'Partikel' : `Effekte ${o.id}`; return this.matName(m) === m.type ? `${o.type} ${o.id}` : `${this.matName(m)} ${o.id}`;
  }
  private count(o: THREE.Object3D): number { const b = o as unknown as { isBatchedMesh?: boolean; _instanceInfo?: { visible: boolean; active: boolean }[]; isInstancedMesh?: boolean; count?: number; geometry?: { isInstancedBufferGeometry?: boolean; instanceCount?: number } }; if (b.isBatchedMesh) return b._instanceInfo?.filter((i) => i.visible && i.active).length ?? 1; if (b.isInstancedMesh) return b.count ?? 1; const n = b.geometry?.isInstancedBufferGeometry ? b.geometry.instanceCount : 1; return Number.isFinite(n) ? n! : 1; }

  report(frame: number, calls: DrawCall[], gpu: boolean): SceneReport {
    const { kit } = this, { scene } = kit.parts, stages = STAGES.map((s) => ({ ...zero(), label: s.label })), objects = new Map<THREE.Object3D, ObjectCost>(), mats = new Map<THREE.Material, MaterialCost & { seen: Set<THREE.Object3D> }>(); this.byId.clear();
    /** Schattenmaterialien gehören zum Material des Netzes */ const matOf = (d: DrawCall) => { const m = (d.object as THREE.Mesh).material; return d.stage === 0 && m && !Array.isArray(m) ? m : d.material; };
    for (const d of calls) {
      add(stages[d.stage]!, d); const m = matOf(d); let o = objects.get(d.object); if (!o) { const own = this.owner(d.object); this.byId.set(d.object.id, d.object); objects.set(d.object, (o = { ...zero(), id: d.object.id, name: d.stage === 2 ? 'Nachbearbeitung' : this.name(d.object, m), kind: d.object.type, material: d.stage === 2 ? '' : this.matName(m), count: this.count(d.object), ref: own ? `actor:${own.id}` : null, hidden: false })); } add(o, d);
      let k = mats.get(m); if (!k) mats.set(m, (k = { ...zero(), id: m.id, name: d.stage === 2 ? `Nachbearbeitung ${m.id}` : this.matName(m), kind: m.type, objects: 0, textures: this.textures(m).length, transparent: m.transparent, seen: new Set() })); add(k, d); k.seen.add(d.object); k.objects = k.seen.size;
    }
    for (const [o] of this.hidden) if (!objects.has(o)) { const own = this.owner(o), m = (o as THREE.Mesh).material as THREE.Material; this.byId.set(o.id, o); objects.set(o, { ...zero(), id: o.id, name: this.name(o, m), kind: o.type, material: this.matName(m), count: this.count(o), ref: own ? `actor:${own.id}` : null, hidden: true }); }
    const none = (c: Cost) => { if (!gpu) c.gpu = NaN; return c; }; stages.forEach(none); for (const c of [...objects.values(), ...mats.values()]) none(c);
    let all = 0, visible = 0, lights = 0, instances = 0; scene.traverse((o) => { all++; if ((o as THREE.Light).isLight) lights++; }); scene.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) { visible++; instances += this.count(o); } });
    return { frame, at: performance.now(), place: kit.world?.map.regionId ?? 'Menü', stages, objects: [...objects.values()].sort((a, b) => b.tris - a.tris), materials: [...mats.values()].map(({ seen: _, ...m }) => m).sort((a, b) => b.tris - a.tris), props: this.props([...objects.keys()]), memory: this.memory(), counts: { objects: all, visible, lights, instances }, gpu };
  }
  /** Ein Stapel zeichnet viele Dinge in einem Aufruf; hier steht, welche davon wie viel beitragen. */
  private props(drawn: THREE.Object3D[]): PropCost[] {
    const by = new Map<string, PropCost>(); for (const o of drawn) { const b = o as unknown as { userData: { kinds?: string[] }; castShadow: boolean; receiveShadow: boolean; _instanceInfo?: { visible: boolean; active: boolean; geometryIndex: number }[]; _geometryInfo?: { count: number }[] }, kinds = b.userData.kinds; if (!kinds || !b._instanceInfo || !b._geometryInfo) continue; const shadow = b.castShadow && !b.receiveShadow; b._instanceInfo.forEach((q, i) => { if (!q.visible || !q.active) return; const kind = kinds[i] ?? '?', n = (b._geometryInfo![q.geometryIndex]?.count ?? 0) / 3; let p = by.get(kind); if (!p) by.set(kind, (p = { kind, count: 0, tris: 0, shadow: 0 })); if (shadow) p.shadow += n; else { p.count++; p.tris += n; } }); }
    return [...by.values()].sort((a, b) => b.tris + b.shadow - a.tris - a.shadow);
  }
  private textures(m: THREE.Material): THREE.Texture[] { const out = new Set<THREE.Texture>(), look = (v: unknown) => { if (v && typeof v === 'object' && (v as THREE.Texture).isTexture) out.add(v as THREE.Texture); }; for (const k in m) look((m as unknown as Record<string, unknown>)[k]); const u = (m as THREE.ShaderMaterial).uniforms; for (const k in u) look(u[k]?.value); return [...out]; }
  /** Grafikspeicher nach Maßen: Three.js nennt nur Stückzahlen, die Größe folgt aus Kantenlänge, Format und Verkleinerungsstufen. */
  private memory(): SceneReport['memory'] {
    const T = this.kit.THREE, seen = new Set<object>(), top: MemoryItem[] = []; let textures = 0, geometries = 0, targets = 0; const tex = (t: THREE.Texture, target = false) => { if (seen.has(t.source)) return; seen.add(t.source); const i = t.image as { width?: number; height?: number; depth?: number } | null; if (!i?.width || !i.height) return; const b = i.width * i.height * (i.depth ?? 1) * texelBytes(T, t) * (t.generateMipmaps || t.mipmaps?.length ? 4 / 3 : 1); if (target) targets += b; else textures += b; top.push({ name: t.name || (target ? 'Bildziel' : `Textur ${t.id}`), bytes: b, info: `${i.width} × ${i.height}` }); };
    this.kit.parts.scene.traverse((o) => {
      const m = o as THREE.Mesh, g = m.geometry; if (g && !seen.has(g)) { seen.add(g); let b = g.index?.array.byteLength ?? 0; for (const k in g.attributes) { const a = g.attributes[k] as THREE.BufferAttribute & { data?: { array: ArrayLike<number> & { byteLength: number } } }, arr = a.data?.array ?? a.array; if (!arr || seen.has(arr)) continue; seen.add(arr); b += arr.byteLength; } geometries += b; if (b > 200_000) top.push({ name: this.name(o, (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material), bytes: b, info: `Netz, ${Math.round((g.attributes.position?.count ?? 0) / 1000)}k Punkte` }); }
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) for (const t of this.textures(x)) tex(t); const s = (o as THREE.DirectionalLight).shadow?.map; if (s) { if (s.depthTexture) tex(s.depthTexture, true); }
    });
    const post = this.kit.parts.post as { target?: THREE.WebGLRenderTarget; mips?: THREE.WebGLRenderTarget[]; sums?: THREE.WebGLRenderTarget[] } | null; for (const t of [post?.target, ...(post?.mips ?? []), ...(post?.sums ?? [])]) if (t) { const n = Math.max(1, t.samples), b = t.width * t.height * (texelBytes(T, t.texture) + (t.depthBuffer ? 4 : 0)) * (n > 1 ? n + 1 : 1); targets += b; if (b > 200_000) top.push({ name: t === post?.target ? 'Bildziel der Szene' : 'Leuchthof', bytes: b, info: `${t.width} × ${t.height}${n > 1 ? `, ${n}-fach geglättet` : ''}` }); }
    return { textures, geometries, targets, top: top.sort((a, b) => b.bytes - a.bytes).slice(0, 30) };
  }

  /** Rahmt ein Ding im Bild für einige Sekunden ein; gibt seine Mitte zurück. */
  locate(id: number): { x: number; y: number; z: number; r: number } | null {
    const o = this.byId.get(id), T = this.kit.THREE; if (!o?.parent) return null; const b = new T.Box3().setFromObject(o); if (b.isEmpty() || !Number.isFinite(b.min.x)) return null; const { view } = this.kit; view.clear('profiler'); const node = new T.Box3Helper(b, new T.Color('#d9b36a')); (node.material as THREE.LineBasicMaterial).depthTest = false; view.layer('profiler').add(node); this.box = { node, until: performance.now() + 4000 }; const c = b.getCenter(new T.Vector3()); return { x: c.x, y: c.y, z: c.z, r: b.getSize(new T.Vector3()).length() / 2 };
  }
  /** Nimmt ein Ding aus dem Bild, ohne die Welt zu ändern: So zeigt sich sofort, was es kostet. */
  hide(id: number, on: boolean): boolean { const o = this.byId.get(id); if (!o) return false; if (on && !this.hidden.has(o)) { this.hidden.set(o, o.layers.mask); o.layers.mask = 0; } else if (!on && this.hidden.has(o)) { o.layers.mask = this.hidden.get(o)!; this.hidden.delete(o); } return true; }
  get hiddenCount() { return this.hidden.size; }
  showAll() { for (const [o, m] of this.hidden) o.layers.mask = m; this.hidden.clear(); }
  /** je Bild: Rahmen ausblenden */ tick(now: number) { if (this.box && now > this.box.until) { this.box = null; this.kit.view.clear('profiler'); } }
  forget() { this.hidden.clear(); this.byId.clear(); }
}
