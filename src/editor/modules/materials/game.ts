import type * as T from 'three';
import type { Kit } from '../../game/kit';
import { engraveUniforms } from '../../../render/style/engraving';
import { slim } from '../../../render/figures/core/slim';
import type { MatProps, ShaderText } from '../../../pack/shape/materials';
import { type MaterialsApplied, type Seen, eachMesh, running } from '../../../pack/view/materials';
import { type ShaderFault, tryShader } from '../../../pack/view/materials/compile';
import { KINDS, type Kind } from '../../../pack/view/materials/names';
import { keptOf, weavable } from '../../../pack/view/materials/patch';

export interface MatRow { key: string; label: string; kind: Kind; /** Netze, die es tragen */ meshes: number; /** einzelne Materialien unter diesem Namen */ count: number }
export type UniKind = 'number' | 'color' | 'vector' | 'texture' | 'fixed';
export interface UniInfo { name: string; kind: UniKind; value: number | number[] | null; /** Farbe samt Stärke */ tone?: { c: string; k: number }; texture?: TexInfo; note?: string }
export interface TexInfo { name: string; w: number; h: number; layers: number; format: string; type: string; bytes: number; mips: boolean; wrap: string; filter: string; space: string; /** lässt sich zeichnen */ shown: boolean }
export interface MatInfo { key: string; label: string; kind: Kind; type: string; meshes: number; count: number; /** Fassungen des Shaders */ variants: { id: string; label: string }[]; props: Required<Pick<MatProps, 'side' | 'blending' | 'wireframe' | 'depthWrite' | 'depthTest'>> & { transparent: boolean }; color?: { c: string; k: number }; emissive?: { c: string; k: number }; uniforms: UniInfo[]; /** nimmt Farbabgleich und Bildauflage an */ gradable: boolean; /** Schraffur ist im Shader fest eingebaut und darüber regelbar */ hatched: boolean; sphere: boolean }
export interface Trial { faults: ShaderFault[]; /** ungültige Werte im Bild */ broken: number; /** Anteil des Bilds, der dadurch schwarz würde */ dark: number }
export interface Picture { w: number; h: number; data: Uint8ClampedArray }
export interface MaterialsPart {
  rows(): MatRow[]; info(key: string): MatInfo | null; /** von vorn nach hinten, was an dieser Stelle zu sehen ist */ pick(x: number, y: number): string[]; /** Materialien eines Objekts der Szene */ of(ref: string, bounds: { center: { x: number; y: number; z: number }; radius: number } | null): string[];
  preview(key: string, o: { shape: 'sphere' | 'object'; before: boolean; w: number; h: number }): Picture | null; source(key: string, id?: string): (ShaderText & { id: string }) | null; test(key: string, id: string, text: ShaderText): Trial; blink(key: string): void;
  texture(key: string, uni: string, o: { channel: 'rgb' | 'r' | 'g' | 'b' | 'a'; layer: number; max: number }): Picture | null; textures(): { mat: string; label: string; uni: string; info: TexInfo; shared: number }[]; lacks(from: string, to: string): string[]; memory(): { textures: number; geometries: number; programs: number; bytes: number };
  readonly live: MaterialsApplied; kinds: typeof KINDS;
}
const MASK = 1 << 30;

/** Materialien der laufenden Szene untersuchen und proben. Verändert wird hier nichts Bleibendes; das tut der Projektabschnitt. */
export default (kit: Kit): MaterialsPart => {
  const { THREE } = kit, live = running.get(kit)!, gl = () => live.inside.gl, SIDE = { [THREE.FrontSide]: 'front', [THREE.BackSide]: 'back', [THREE.DoubleSide]: 'double' } as const, BLEND: Record<number, MatProps['blending']> = { [THREE.NormalBlending]: 'normal', [THREE.AdditiveBlending]: 'additive', [THREE.MultiplyBlending]: 'multiply', [THREE.NoBlending]: 'none' };
  const list = (key: string): Seen[] => { const l = live.seen().get(key); if (l) return l; const s = live.spare(key); return s ? [s] : []; }; /** Stelle des letzten Klicks, für die Vorschau am Objekt */ let spot: { key: string; x: number; y: number; from: string } | null = null; /** Blick, zu dem die Stelle gehört */ const eye = () => { const s = kit.view.size, p = live.view().camera.position; return [s.w, s.h, p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)].join(); };
  const toneOf = (c: T.Color) => { const k = Math.max(1, c.r, c.g, c.b); return { c: `#${new THREE.Color(c.r / k, c.g / k, c.b / k).getHexString()}`, k: Number(k.toFixed(3)) }; };

  // ---- Zeichnen in ein kleines Bild
  /** Blendet alle Netze aus bis auf die gewünschten. Lichter bleiben, sonst übersetzte Three.js jeden Shader neu. */
  const masked = <R>(scene: T.Scene, keep: (m: T.Mesh) => boolean, work: (all: T.Mesh[]) => R): R => { const was: [T.Object3D, number][] = [], all: T.Mesh[] = [], back = scene.background; scene.background = null; /* sonst füllt sie jedes Nebenbild ganz */ eachMesh(scene, (m) => { was.push([m, m.layers.mask]); all.push(m); m.layers.mask = keep(m) ? m.layers.mask : MASK; }); try { return work(all); } finally { scene.background = back; for (const [m, k] of was) m.layers.mask = k; } };
  /** Zustand des Renderers für ein Nebenbild sichern. Schatten bleiben die des letzten Bildes. */
  const aside = <R>(w: number, h: number, work: () => R): R => { const g = gl(), target = g.getRenderTarget(), auto = g.autoClear, shadow = g.shadowMap.autoUpdate, need = g.shadowMap.needsUpdate, colour = g.getClearColor(new THREE.Color()), alpha = g.getClearAlpha(); g.shadowMap.autoUpdate = false; g.shadowMap.needsUpdate = false; const res = engraveUniforms.uResolution.value, rw = res.x, rh = res.y; res.set(w, h); try { return work(); } finally { res.set(rw, rh); g.setRenderTarget(target); g.autoClear = auto; g.shadowMap.autoUpdate = shadow; g.shadowMap.needsUpdate = need; g.setClearColor(colour, alpha); } };
  const floats = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: false, stencilBuffer: true });
  const read = (rt: T.WebGLRenderTarget) => { const raw = new Uint16Array(rt.width * rt.height * 4); gl().readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, raw); return raw; }, half = (v: number) => THREE.DataUtils.fromHalfFloat(v), sharp = (v: number) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055));
  /** Bild mit Belichtung und sanfter Kappung wie im Spiel, Zeilen von oben nach unten */
  const picture = (rt: T.WebGLRenderTarget, linear = true, clear = true): Picture => { const raw = read(rt), { width: w, height: h } = rt, data = new Uint8ClampedArray(w * h * 4), k = linear ? gl().toneMappingExposure : 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4; for (let c = 0; c < 3; c++) { const v = Math.max(0, half(raw[i + c]!) * k); data[o + c] = sharp(v > 0.8 ? 0.8 + (0.2 * (v - 0.8)) / (v - 0.6) : v); } data[o + 3] = clear ? Math.round(255 * Math.min(1, Math.max(0, half(raw[i + 3]!)))) : 255; } return { w, h, data }; };

  /** Eine Stelle des Bildes, ein Bildpunkt groß: So entscheidet die echte Tiefe, auch bei Stapeln, Skeletten und im Shader verformten Netzen. */
  const pick = (x: number, y: number): string[] => {
    const { scene, camera } = live.view(), cam = camera as T.PerspectiveCamera, size = kit.view.size, rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, stencilBuffer: true }), px = new Uint8Array(4), hits: { key: string; solid: boolean; order: number }[] = []; let order = 0;
    if (!cam.isPerspectiveCamera) return []; const view = cam.view ? { ...cam.view } : null; cam.setViewOffset(size.w, size.h, x, y, 1, 1);
    try {
      aside(1, 1, () => masked(scene, () => false, (all) => {
        const g = gl(); g.autoClear = false; g.setRenderTarget(rt); g.setClearColor(0x000000, 0); g.clear(true, true, true); const solid = (m: T.Mesh) => { const a = Array.isArray(m.material) ? m.material[0]! : m.material; return a.depthWrite && !a.transparent; }, mats = (m: T.Mesh) => (Array.isArray(m.material) ? m.material : [m.material]);
        for (const m of [...all].filter((o) => mats(o).some((a) => a.visible && a.colorWrite)).sort((a, b) => Number(solid(b)) - Number(solid(a)))) {
          let up: T.Object3D | null = m, shown = true; while (up) { if (!up.visible) shown = false; up = up.parent; } if (!shown) continue; const mask = m.layers.mask; m.layers.mask = 1; g.clear(true, false, false); g.render(scene, cam); m.layers.mask = mask; g.readRenderTargetPixels(rt, 0, 0, 1, 1, px);
          if (px[0] || px[1] || px[2] || px[3]) hits.push({ key: live.name(mats(m)[0]!).key, solid: solid(m), order: order++ });
        }
      }));
    } finally { if (view?.enabled) cam.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height); else cam.clearViewOffset(); rt.dispose(); }
    // Bei Deckendem gewinnt der letzte Treffer (er lag vor den früheren); Durchscheinendes liegt davor.
    const front = hits.filter((h) => h.solid).reverse(), glass = hits.filter((h) => !h.solid).reverse(), keys = [...new Set([...front.slice(0, 1), ...glass, ...front.slice(1)].map((h) => h.key))].filter((k) => !k.startsWith('technik.')); if (keys[0]) for (const key of keys.slice(0, 1)) spot = { key, x, y, from: eye() }; return keys;
  };

  // ---- Vorschau
  const balls = new Map<boolean, T.Mesh>(); const REAL = new Set(['position', 'normal', 'uv', 'color', 'hatchDir', 'outlineNormal', 'aCol', 'aMat', 'aMove', 'aUv', 'aMid', 'aFar', 'aTint', 'aFlow', 'skinIndex', 'skinWeight']);
  /** Kugel mit allem, was die Materialien des Spiels an Netzen lesen, auf neutrale Werte gestellt */
  const sphere = (figure: boolean): T.Mesh => {
    const had = balls.get(figure); if (had) return had; const g = new THREE.SphereGeometry(1, 64, 40), n = g.attributes.position!.count, put = (name: string, size: number, v: readonly number[]) => { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(v, i * size); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
    put('color', 3, [0.62, 0.55, 0.45]); put('hatchDir', 3, [0, 0, 0]); put('aCol', 4, [0.8, 0.75, 0.68, 0.8]); put('aMat', 4, figure ? [0, 0.72, 0, 0] : [0, 0, 0, 0]); put('aMove', 4, [0, 0, 0, 0]); put('aMid', 4, [0, 0, 0, 0]); put('aFar', 4, [0, 0, 0, 1]); put('aTint', 4, [1, 1, 1, 1]); put('aFlow', 4, [0, 0, 0, 0]); g.setAttribute('outlineNormal', g.attributes.normal!); const uv = g.attributes.uv!, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = uv.getX(i) / 8; a[i * 2 + 1] = uv.getY(i) / 8; } g.setAttribute('aUv', new THREE.BufferAttribute(a, 2)); if (figure) slim(g); const ball = new THREE.Mesh(g); ball.frustumCulled = false; balls.set(figure, ball); return ball;
  };
  const roundable = (m: T.Material) => { const names = [...live.patch(m).source(gl()).vertex.matchAll(/\battribute\s+\w+\s+([^;]+);/g)].flatMap((x) => x[1]!.split(',').map((s) => s.trim())); return names.every((n) => REAL.has(n)) && !live.name(m).key.startsWith('technik.'); };
  /** Ruhegestalt einer Figur an ihrem Platz; die bewegte zu messen kostete jeden Punkt einzeln */
  const bodyOf = (m: T.Mesh) => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return { center: (m.parent ?? m).localToWorld(c), radius: Math.max(0.5, s.length() / 2) }; };
  const preview: MaterialsPart['preview'] = (key, o) => {
    const l = list(key), s = l.find((x) => x.meshes.some((m) => m.visible)) ?? l[0]; if (!s) return null; const { scene, camera } = live.view(), rt = floats(o.w, o.h), shoot = () => aside(o.w, o.h, () => {
        const g = gl(); g.setRenderTarget(rt); g.setClearColor(0x000000, 0); g.autoClear = true;
        if (o.shape === 'sphere') {
          if (!roundable(s.material)) return null; const m = sphere(s.name.kind === 'figur' || /\bvStip\b/.test(live.patch(s.material).source(g).fragment)), cam = new THREE.PerspectiveCamera(28, o.w / o.h, 0.1, 50), main = camera as T.PerspectiveCamera, dir = main.getWorldDirection(new THREE.Vector3()), at = main.position.clone().addScaledVector(dir, 6); m.material = s.material; m.position.copy(at); m.updateMatrixWorld(true); cam.position.copy(at).addScaledVector(dir, -4.7); cam.quaternion.copy(main.quaternion); cam.updateMatrixWorld(true);
          scene.add(m); try { masked(scene, (x) => x === m, () => g.render(scene, cam)); } finally { scene.remove(m); }
        } else {
          const cam = (camera as T.PerspectiveCamera).clone(), size = kit.view.size, mine = new Set(l.flatMap((x) => x.meshes)); let cx = size.w / 2, cy = size.h / 2, w = size.w; const zoom = 0.34;
          const b = (s.meshes[0] as T.SkinnedMesh | undefined)?.isSkinnedMesh ? bodyOf(s.meshes[0]!) : null; if (!b && spot?.key === key && spot.from === eye()) { cx = spot.x; cy = spot.y; w = size.w * zoom; } else if (b) { const c = b.center, dir = cam.getWorldDirection(new THREE.Vector3()); cam.position.copy(c).addScaledVector(dir, -5 * b.radius); cam.fov = 24; cam.aspect = o.w / o.h; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); w = 0; }
          if (w) { const h = (w * o.h) / o.w; cam.aspect = size.w / size.h; cam.setViewOffset(size.w, size.h, cx - w / 2, cy - h / 2, w, h); } masked(scene, (x) => mine.has(x), () => g.render(scene, cam));
        }
        const p = picture(rt); return o.shape === 'sphere' && !p.data.some((v, i) => i % 4 === 3 && v > 0) ? null : p; // Gras zieht sich zur Wurzel zusammen: keine Kugel
      });
    try { return o.before ? live.without(shoot) : shoot(); } finally { rt.dispose(); }
  };

  // ---- Shader
  const at = (key: string, id?: string) => { for (const s of list(key)) { const src = live.patch(s.material).source(gl()); if (!id || src.id === id) return { s, src }; } return null; };
  const shot = (w: number, h: number) => { const { scene, camera } = live.view(), rt = floats(w, h); try { return aside(w, h, () => { const g = gl(); g.setRenderTarget(rt); g.setClearColor(0x000000, 0); g.autoClear = true; g.render(scene, camera); return read(rt); }); } finally { rt.dispose(); } };
  const test: MaterialsPart['test'] = (key, id, text) => {
    const hit = at(key, id); if (!hit) throw new Error('Dieses Material ist gerade nicht im Bild.'); const v = live.view(), faults = tryShader({ gl: gl(), scene: v.scene, camera: v.camera, target: live.inside.post?.target ?? null }, hit.s.meshes[0]!, live.patch(hit.s.material).twin(), text); if (faults.length) return { faults, broken: 0, dark: 0 };
    // Übersetzt heißt noch nicht brauchbar: Ungültige Werte wandern über den Leuchthof ins ganze Bild. Also einmal klein daneben zeichnen und vergleichen.
    const W = 128, H = 72, before = shot(W, H); live.trial(key, id, text); let after: Uint16Array; try { after = shot(W, H); } finally { live.trial(key, id, null); } let broken = 0, dark = 0; const bad = (x: number) => (x & 0x7c00) === 0x7c00, lum = (a: Uint16Array, i: number) => half(a[i]!) + half(a[i + 1]!) + half(a[i + 2]!);
    for (let i = 0; i < after.length; i += 4) { const b = bad(after[i]!) || bad(after[i + 1]!) || bad(after[i + 2]!); if (b && !(bad(before[i]!) || bad(before[i + 1]!) || bad(before[i + 2]!))) broken++; else if (lum(after, i) < 0.004 && lum(before, i) > 0.02) dark++; } return { faults, broken, dark: dark / (W * H) };
  };

  // ---- Texturen
  const FORMAT: Record<number, [string, number]> = { [THREE.RGBAFormat]: ['RGBA', 4], [THREE.RGBFormat]: ['RGB', 3], [THREE.RGFormat]: ['RG', 2], [THREE.RedFormat]: ['R', 1], [THREE.DepthFormat]: ['Tiefe', 1], [THREE.DepthStencilFormat]: ['Tiefe und Schablone', 1], [THREE.RedIntegerFormat]: ['R ganzzahlig', 1] }, TYPE: Record<number, [string, number]> = { [THREE.UnsignedByteType]: ['8 Bit', 1], [THREE.HalfFloatType]: ['16 Bit Gleitkomma', 2], [THREE.FloatType]: ['32 Bit Gleitkomma', 4], [THREE.UnsignedIntType]: ['32 Bit ganzzahlig', 4], [THREE.UnsignedInt248Type]: ['24 + 8 Bit', 4], [THREE.UnsignedInt101111Type]: ['11/11/10 Bit', 4 / 3] };
  const texInfo = (t: T.Texture): TexInfo => {
    const img = (t.image ?? {}) as { width?: number; height?: number; depth?: number }, w = img.width ?? 0, h = img.height ?? 0, layers = (t as T.DataArrayTexture).isDataArrayTexture || (t as unknown as { isArrayTexture?: boolean }).isArrayTexture ? img.depth ?? 1 : 1, f = FORMAT[t.format] ?? [`Format ${t.format}`, 4], ty = TYPE[t.type] ?? [`Art ${t.type}`, 1], mips = t.generateMipmaps || (t.mipmaps?.length ?? 0) > 1;
    return { name: t.name || (t.isRenderTargetTexture ? 'gezeichnet' : ''), w, h, layers, format: f[0], type: ty[0], bytes: Math.round(w * h * layers * f[1] * ty[1] * (mips ? 4 / 3 : 1)), mips, wrap: t.wrapS === THREE.RepeatWrapping ? 'gekachelt' : t.wrapS === THREE.MirroredRepeatWrapping ? 'gespiegelt gekachelt' : 'am Rand gehalten', filter: t.magFilter === THREE.NearestFilter ? 'hart' : 'weich', space: t.colorSpace === THREE.SRGBColorSpace ? 'sRGB' : 'linear', shown: w > 0 && !(t as T.DepthTexture).isDepthTexture && !(t as T.CubeTexture).isCubeTexture && t.format !== THREE.RedIntegerFormat && !(t as T.Data3DTexture).isData3DTexture };
  };
  const quad = (() => { const cam = new THREE.Camera(), make = (array: boolean) => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, pick: { value: new THREE.Vector4(1, 1, 1, 0) }, mode: { value: 0 }, layer: { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform ${array ? 'highp sampler2DArray' : 'sampler2D'} t; uniform vec4 pick; uniform float mode,layer; void main(){ vec4 c=${array ? 'texture(t,vec3(v,layer))' : 'texture2D(t,v)'}; gl_FragColor=mode<.5?vec4(c.rgb,1.):vec4(vec3(dot(c,pick)),1.); }` }), scene = new THREE.Scene(), mats = { flat: make(false), stack: make(true) }, mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mats.flat); mesh.frustumCulled = false; scene.add(mesh); return { cam, scene, mesh, mats }; })();
  const uniformsOf = (s: Seen): [string, T.IUniform][] => { const all = live.patch(s.material).uniforms(gl()), builtin = (s.material as T.ShaderMaterial).isShaderMaterial ? {} : { ...THREE.ShaderLib.standard.uniforms, ...THREE.ShaderLib.phong.uniforms, ...THREE.ShaderLib.lambert.uniforms }; return Object.entries(all).filter(([n]) => !(n in builtin) && !n.startsWith('uPack') && !/^(clippingPlanes|batching|bone|morph|lightProbe)/.test(n)); };

  return {
    live, kinds: KINDS, pick, preview, test,
    rows: () => [...live.seen()].map(([key, l]) => ({ key, label: l[0]!.name.label, kind: l[0]!.name.kind, count: l.length, meshes: l.reduce((n, s) => n + s.meshes.length, 0) })),
    info(key) {
      const l = list(key), s = l[0]; if (!s) return null; const m = s.material as T.MeshLambertMaterial, p = live.patch(m), src = p.source(gl()), base = { ...p.game.props, color: p.game.color, emissive: p.game.emissive }, by = new Map<string, string>(); for (const x of l) { const v = live.patch(x.material).source(gl()); if (!by.has(v.id)) by.set(v.id, /\bsightKeep\b/.test(v.fragment) ? 'mit Sichtfenster' : /uDissolve[\s\S]*edgeBurn/.test(v.fragment) ? 'beim Auflösen' : 'üblich'); }
      const names = new Map<string, number>(), variants = [...by].map(([id, label]) => { const n = (names.get(label) ?? 0) + 1; names.set(label, n); return { id, label: n > 1 ? `${label} ${n}` : label }; });
      const uniforms = uniformsOf(s).map(([name, u]): UniInfo => { const v = u.value as unknown; if (typeof v === 'number') return { name, kind: 'number', value: v }; if (v && (v as T.Color).isColor) return { name, kind: 'color', value: (v as T.Color).toArray(), tone: toneOf(v as T.Color) }; if (v && (v as T.Texture).isTexture) return { name, kind: 'texture', value: null, texture: texInfo(v as T.Texture) }; const a = (v as { toArray?(): number[] } | null)?.toArray?.(); if (a && a.length <= 4) return { name, kind: 'vector', value: a }; return { name, kind: 'fixed', value: null, note: v === null || v === undefined ? 'leer' : Array.isArray(v) ? `${v.length} Werte, vom Spiel geführt` : 'vom Spiel geführt' }; });
      const paints = m.type !== 'ShaderMaterial' && !key.startsWith('welt.') || key.startsWith('welt.stich') || key.startsWith('eigen.') && !(m as unknown as T.ShaderMaterial).isShaderMaterial && !/\bvec3 alb=vec3\(1\.\)/.test(src.fragment); const out: MatInfo = { key, label: s.name.label, kind: s.name.kind, type: m.type, meshes: l.reduce((n, x) => n + x.meshes.length, 0), count: l.length, variants, props: { side: SIDE[base.side], blending: BLEND[base.blending] ?? 'normal', wireframe: !!base.wireframe, depthWrite: base.depthWrite, depthTest: base.depthTest, transparent: base.transparent }, ...(paints && base.color ? { color: toneOf(base.color) } : {}), ...(paints && base.emissive ? { emissive: toneOf(base.emissive) } : {}), uniforms, gradable: weavable(src.fragment), hatched: /\bhatchK=\d/.test(src.fragment), sphere: roundable(m) }; return out;
    },
    of(ref, bounds) {
      const id = Number(ref.slice(ref.indexOf(':') + 1)), fig = ref.startsWith('actor:') ? kit.parts.stage?.figs.get(id) : null, keys = new Set<string>(); if (fig) { eachMesh(fig.root, (m) => { for (const x of Array.isArray(m.material) ? m.material : [m.material]) { const k = live.name(x).key; if (!k.startsWith('technik.') && m.visible) keys.add(k); } }); spot = null; }
      if (!keys.size && bounds) { const c = bounds.center, p = kit.view.project(c.x, c.y, c.z), s = kit.view.size; if (p.visible && p.x >= 0 && p.y >= 0 && p.x < s.w && p.y < s.h) for (const k of pick(p.x, p.y)) keys.add(k); } return [...keys].sort((a, b) => Number(b.startsWith('figur.')) - Number(a.startsWith('figur.')));
    },
    source: (key, id) => at(key, id)?.src ?? null,
    blink(key) { const meshes = list(key).flatMap((s) => s.meshes); let n = 0; const was = meshes.map((m) => m.layers.mask), step = () => { n++; const hide = n % 2 === 1 && n < 6; meshes.forEach((m, i) => { m.layers.mask = hide ? MASK : was[i]!; }); if (n < 6) kit.window.setTimeout(step, 130); }; step(); },
    texture(key, uni, o) {
      const s = list(key)[0]; if (!s) return null; const kept = keptOf(gl(), s.material).uniforms?.[uni]?.value as T.Texture | undefined, t = kept?.isTexture ? kept : (live.patch(s.material).uniforms(gl())[uni]?.value as T.Texture | undefined); if (!t?.isTexture) return null; const i = texInfo(t); if (!i.shown) return null;
      const k = Math.min(1, o.max / Math.max(i.w, i.h)), rt = floats(Math.max(1, Math.round(i.w * k)), Math.max(1, Math.round(i.h * k))), { mats, mesh, scene, cam } = quad, stack = i.layers > 1 || !!(t as unknown as { isArrayTexture?: boolean }).isArrayTexture, mat = stack ? mats.stack : mats.flat, u = mat.uniforms; mesh.material = mat; u.t!.value = t; u.layer!.value = Math.min(i.layers - 1, o.layer); u.mode!.value = o.channel === 'rgb' ? 0 : 1; u.pick!.value.set(+(o.channel === 'r'), +(o.channel === 'g'), +(o.channel === 'b'), +(o.channel === 'a'));
      try { return aside(rt.width, rt.height, () => { const g = gl(); g.setRenderTarget(rt); g.autoClear = true; g.render(scene, cam); return picture(rt, false, false); }); } finally { u.t!.value = null; rt.dispose(); }
    },
    textures() { const by = new Map<T.Texture, { mat: string; label: string; uni: string; info: TexInfo; shared: number }>(); for (const [key, l] of live.seen()) for (const s of l.slice(0, 1)) for (const [uni, u] of uniformsOf(s)) { const t = u.value as T.Texture | null; if (!t?.isTexture) continue; const e = by.get(t); if (e) e.shared++; else by.set(t, { mat: key, label: s.name.label, uni, info: texInfo(t), shared: 1 }); } return [...by.values()].sort((a, b) => b.info.bytes - a.info.bytes); },
    lacks(from, to) { const mesh = list(from)[0]?.meshes[0], m = list(to)[0]?.material; return mesh && m ? live.lacks(mesh, m) : ['']; },
    memory() { const i = gl().info; return { textures: i.memory.textures, geometries: i.memory.geometries, programs: i.programs?.length ?? 0, bytes: [...new Set(this.textures().map((t) => t.info))].reduce((n, t) => n + t.bytes, 0) }; },
  };
};
