import * as THREE from 'three';
import type { Applied, Applier, ViewHost } from '../section';
import { type MatEdit, type MaterialsData, type ParamValue, STYLE, type ShaderText, type TexRef, editFor, isCatMaterial, isTone, shape, styleAt, sum } from '../shape/materials';
import { engraveUniforms, engravedMaterial } from '../../render/style/engraving';
import type { WorldUniforms } from '../../render/core/world';
import { type ShaderFault, tryShader } from './materials/compile';
import { type MatName, nameOf } from './materials/names';
import { Patch, activeText } from './materials/patch';

/** Innenteile des Renderers; im Spiel privat, hier nur zum Lesen und für Uniforms */
interface Inside { env: { print: { off: boolean } } | null; gl: THREE.WebGLRenderer; scene: THREE.Scene; rig: { cam: THREE.PerspectiveCamera }; u: WorldUniforms; back: { scene: THREE.Scene; camera: THREE.Camera } | null; post: { fin: THREE.ShaderMaterial; target: THREE.WebGLRenderTarget } | null }
export interface Seen { name: MatName; material: THREE.Material; patch: Patch | null; meshes: THREE.Mesh[] }
export interface MaterialsApplied extends Applied<MaterialsData> {
  /** Materialien der gezeigten Szene mit ihren Netzen */ seen(): Map<string, Seen[]>;
  /** eigenes Material, das noch kein Netz trägt, für die Vorschau */ spare(key: string): Seen | null; name(m: THREE.Material): MatName; patch(m: THREE.Material): Patch; view(): { scene: THREE.Scene; camera: THREE.Camera }; readonly inside: Inside;
  /** gescheiterte Shader je Material und Fassung */ readonly faults: Map<string, ShaderFault[]>; /** Austausche, die auf ein Netz nicht passen */ readonly misfits: Map<string, string>;
  /** Shader probeweise einsetzen, ohne ihn ins Projekt zu schreiben; null nimmt ihn weg */ trial(key: string, id: string, text: ShaderText | null): void;
  /** Wert einer Stellgröße des Bildstils, wie ihn das Spiel gerade vorgibt */ styleNow(id: string): ParamValue | null; /** Gebiet, für das der Stil gilt */ place(): string;
  texture(t: TexRef, like?: THREE.Texture | null): THREE.Texture | null; /** fehlende Merkmale des Netzes; leer = passt */ lacks(mesh: THREE.Mesh, m: THREE.Material): string[];
  /** Änderungen kurz wegnehmen (Vorher und Nachher) */ bypass: boolean; /** Nebenbild ohne Änderungen zeichnen; ausgetauschte Netze behalten ihr Material */ without<R>(work: () => R): R;
}
/** Laufende Anwendung je Umgebung; der Editor liest hier Bestand und Fehler */ export const running = new WeakMap<object, MaterialsApplied>();
/** Netze einer Szene, ohne in Skelette hinabzusteigen: Dort hängen nur Knochen, davon aber Tausende. */
export function eachMesh(o: THREE.Object3D, fn: (m: THREE.Mesh) => void): void { const m = o as THREE.Mesh & { isBone?: boolean }; if (m.isBone) return; if (m.material && m.geometry) fn(m); for (const c of o.children) eachMesh(c, fn); }

/** Stellgröße: `at` liefert den Behälter, `pick` einen Teil davon */
interface Knob { box(i: Inside): THREE.IUniform | null; part?: 'x' | 'y' | 'z' | 'w' }
const ink = (k: keyof typeof engraveUniforms): Knob => ({ box: () => engraveUniforms[k] }), post = (k: string): Knob => ({ box: (i) => i.post?.fin.uniforms[k] ?? null }), air = (k: keyof WorldUniforms, part?: Knob['part']): Knob => ({ box: (i) => i.u[k] as THREE.IUniform, part });
const exposure: Knob = { box: (i) => ({ get value() { return i.gl.toneMappingExposure; }, set value(v: number) { i.gl.toneMappingExposure = v; } }) };
const KNOBS: Record<string, Knob> = { hatch: ink('uHatch'), linePx: ink('uLinePx'), ink: ink('uInk'), paper: ink('uPaper'), hullPx: ink('uOutlinePx'), edge: post('edgeK'), edgePx: post('px'), rim: post('rim'), sat: post('sat'), shade: post('lo'), light: post('hi'), exposure, bloom: post('bloomK'), vignette: post('vig'), fog: air('uFogCol'), fogDeep: air('uFogDeep'), fogNear: air('uFogP', 'x'), fogFar: air('uFogP', 'y'), moon: air('uMoonCol'), accent: air('uAccent'), wet: air('uFogP', 'w'), wind: air('uMood', 'w') };
const GRAIN = /g\*=\.925\+\.15\*(texelFetch\(grain,[^;]*?\)\.r);/;
/** Lesbare Fassung einer Kennung ohne Namen im Spiel */ const spoken = (id: string) => id.replace(/^cat_/, 'kater ').split(/[_ ]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const plainOf = (v: unknown): number[] => (typeof v === 'number' ? [v] : (v as { toArray(): number[] }).toArray());

export default {
  shape,
  mount(host: ViewHost): MaterialsApplied {
    const inside = host.render as unknown as Inside; let data: Readonly<MaterialsData> = shape.empty(), idle = true, bypass = false;
    const names = new WeakMap<THREE.Material, MatName & { /** Name, aus dem er entstand; Überblendnetze wechseln die Figur */ raw?: string }>(), patches = new Map<THREE.Material, Patch>(), faults = new Map<string, ShaderFault[]>(), checked = new Map<string, boolean>(), misfits = new Map<string, string>(), trials = new Map<string, ShaderText>();
    const own = new Map<THREE.Material, THREE.Material>(), ownBy = new Map<string, Map<THREE.Material, THREE.Material>>(), swapped = new Map<THREE.Mesh, { game: THREE.Material; ours: THREE.Material }>();
    const inverse = new THREE.Matrix4(), size = new THREE.Vector2(), images = new Map<string, THREE.Texture | null>(), alike = new Map<string, THREE.Texture>();
    const place = () => host.app.session?.map?.regionId ?? 'menue', view = () => (inside.back ? { scene: inside.back.scene, camera: inside.back.camera } : { scene: inside.scene, camera: inside.rig.cam });
    const label = (full: string): string | undefined => { /* Darsteller der Filme heißen wie ihr Vorbild */ const id = full.replace(/^film_/, ''), r = host.registry; return r.Enemies.find(id)?.name ?? r.Classes.find(id)?.name ?? r.Companions.find(id)?.name ?? r.Summons.find(id)?.name ?? (id.startsWith('npc_') ? (host as { folk?(id: string): string | undefined }).folk?.(id.slice(4)) /* nur der Editor kennt sie; im Spiel braucht niemand den Namen */ ?? spoken(id.slice(4)) : spoken(id)); };
    const name = (m: THREE.Material): MatName => { let n = names.get(m); if (!n || (n.raw !== undefined && n.raw !== m.name)) names.set(m, (n = { ...nameOf(m, label), raw: m.name })); return n; };
    const patch = (m: THREE.Material): Patch => { let p = patches.get(m); if (!p) { p = new Patch(m); patches.set(m, p); m.addEventListener('dispose', () => { patches.delete(m); dressed.delete(m); if (origin.get(name(m).key) === m) origin.delete(name(m).key); }); } return p; };

    // ---- Texturen
    const load = (id: string): THREE.Texture | null => {
      const e = data.images[id]; if (!e) return null; const key = `${id}/${sum(e.url)}`, had = images.get(key); if (had !== undefined) return had; images.set(key, null);
      const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.name = e.name; t.needsUpdate = true; images.set(key, t); }; img.src = e.url; return null;
    };
    const texture = (t: TexRef, like?: THREE.Texture | null): THREE.Texture | null => {
      if ('mat' in t) { for (const l of seen().get(t.mat) ?? []) { const v = patch(l.material).uniforms(inside.gl)[t.uni]?.value as THREE.Texture | undefined; if (v?.isTexture) return v; } return null; }
      const base = load(t.img); if (!base || !like) return base; const key = `${t.img}/${like.uuid}/${base.uuid}`; let c = alike.get(key); if (!c) { c = base.clone(); Object.assign(c, { wrapS: like.wrapS, wrapT: like.wrapT, flipY: like.flipY, colorSpace: like.colorSpace }); c.needsUpdate = true; alike.set(key, c); } return c;
    };

    // ---- Bestand
    /** Bestand eines Durchgangs */ let stock: Map<string, Seen[]> | null = null, pass = false; /** je Name ein Material des Spiels, auch wenn seine Netze gerade ein anderes tragen */ const origin = new Map<string, THREE.Material>();
    const seen = (): Map<string, Seen[]> => {
      if (stock && pass) return stock; const by = new Map<THREE.Material, Seen>(), out = new Map<string, Seen[]>(); eachMesh(view().scene, (o) => { for (const m of Array.isArray(o.material) ? o.material : [o.material]) { let s = by.get(m); if (!s) { by.set(m, (s = { name: name(m), material: m, patch: patches.get(m) ?? null, meshes: [] })); let l = out.get(s.name.key); if (!l) out.set(s.name.key, (l = [])); l.push(s); } s.meshes.push(o); if (!own.has(m) && !origin.has(s.name.key)) { origin.set(s.name.key, m); patch(m); } } }); return (stock = out);
    };
    // ---- Eigene und ausgetauschte Materialien
    const DECLARED = /\battribute\s+\w+\s+([^;]+);/g;
    const lacks = (mesh: THREE.Mesh, m: THREE.Material): string[] => { const src = activeText(patch(m).source(inside.gl).vertex), has = mesh.geometry.attributes; return [...src.matchAll(DECLARED)].flatMap((x) => x[1]!.split(',').map((s) => s.trim())).filter((a) => !(a in has) && a !== 'tangent'); };
    const makeOwn = (id: string, key: string): THREE.Material | null => {
      const def = data.own[id]; if (!def) return null; let l = ownBy.get(id); if (!l) ownBy.set(id, (l = new Map())); const from = def.of ? origin.get(def.of) : null; if (def.of && !from) return [...l.values()][0] ?? null; const base = from ?? PLAIN; let m = l.get(base); if (m) return m;
      m = from ? patch(from).twin() : engravedMaterial({ vertexColors: false, color: '#b9ae98' }, { space: 'world' }); names.set(m, { key, label: def.name, kind: 'eigen' }); l.set(base, m); own.set(m, base); return m;
    };
    const PLAIN = new THREE.Material();
    const goal = (key: string, from: THREE.Material): THREE.Material | null => { const to = data.swaps[key]; if (!to || to === key || isCatMaterial(key)) return null; if (to.startsWith('eigen.')) return makeOwn(to.slice(6), to); const m = origin.get(to); return m && m !== from ? m : null; };
    const unswap = (mesh: THREE.Mesh, s: { game: THREE.Material; ours: THREE.Material }) => { if (mesh.material === s.ours) mesh.material = s.game; swapped.delete(mesh); };

    const spare = (key: string): Seen | null => { if (!key.startsWith('eigen.')) return null; seen(); const m = makeOwn(key.slice(6), key), of = data.own[key.slice(6)]?.of; if (!m) return null; const p = patch(m), e = editFor(data, key) ?? {}; p.set(e, null, inside.gl); p.frame({ gl: inside.gl, texture, inverse, size }); return { name: names.get(m)!, material: m, patch: p, meshes: of ? seen().get(of)?.[0]?.meshes ?? [] : [] }; };
    // ---- Shader: nur übersetzbare kommen ins Bild
    const shaderFor = (key: string, e: MatEdit, m: THREE.Material, mesh: THREE.Mesh): ShaderText | null => {
      if (!e.shaders && !trials.size) return null; const id = patch(m).source(inside.gl).id, trial = trials.get(`${key}/${id}`); if (trial) return trial; const t = e.shaders?.[id]; if (!t) return null; const stamp = `${key}/${id}/${sum(`${t.vertex}\n${t.fragment}`)}`; let ok = checked.get(stamp);
      if (ok === undefined) { const v = view(), bad = tryShader({ gl: inside.gl, scene: v.scene, camera: v.camera, target: inside.post?.target ?? null }, mesh, patch(m).twin(), t); ok = !bad.length; checked.set(stamp, ok); if (ok) faults.delete(`${key}/${id}`); else faults.set(`${key}/${id}`, bad); } return ok ? t : null;
    };
    /** Vor jedem Bild einer Szene, erst wenn es etwas zu tun gibt */
    const dressed = new Map<THREE.Material, string>(); let version = 0;
    const prepare = (scene: THREE.Scene, camera: THREE.Camera) => {
      /* Der vorab gedruckte Boden weiß von geänderten Stoffen nichts: Solange etwas geändert ist, malt jeder Bildpunkt selbst */ if (inside.env) inside.env.print.off = true;
      if (scene !== view().scene) return; stock = null; pass = true; const live = !bypass, { gl } = inside, all = seen();
      if (live && Object.keys(data.swaps).length) for (const [mesh] of swapped) if (!mesh.parent) swapped.delete(mesh);
      if (live) for (const [key, l] of [...all]) if (data.swaps[key]) for (const s of l) { const to = goal(key, s.material); if (!to) continue; const miss = lacks(s.meshes[0]!, to); if (miss.length) { misfits.set(key, miss.join(', ')); continue; } misfits.delete(key); for (const mesh of s.meshes) { if (Array.isArray(mesh.material) || swapped.get(mesh)?.ours === mesh.material) continue; swapped.set(mesh, { game: mesh.material, ours: to }); mesh.material = to; stock = null; } }
      inverse.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix, camera.matrixWorldInverse).invert(); const rt = inside.post?.target; if (rt) size.set(rt.width, rt.height); else gl.getDrawingBufferSize(size);
      const scope = { gl, texture, inverse, size }; for (const [key, l] of seen()) { const e = live ? editFor(data, key) : null; for (const s of l) {
        const had = patches.get(s.material), trial = trials.size > 0 && [...trials.keys()].some((k) => k.startsWith(`${key}/`)); if (!e && !trial) { if (had && dressed.delete(s.material)) had.release(gl); continue; } const p = patch(s.material), text = shaderFor(key, e ?? {}, s.material, s.meshes[0]!), stamp = `${key}/${version}/${text ? sum(text.vertex + text.fragment) : ''}`; if (dressed.get(s.material) !== stamp) { dressed.set(s.material, stamp); p.set(e ?? {}, text, gl); } p.frame(scope); } }
      style(live); stock = null; pass = false; };

    // ---- Bildstil
    /** Wert des Spiels je Stellgröße und was zuletzt darübergeschrieben wurde: Ändert das Spiel ihn (Gebiet, Bildgröße), gilt der neue als Ausgang. */
    const base = new Map<string, { box: unknown; game: number[]; put: number[] | null }>(); let grain: { fin: THREE.ShaderMaterial; text: string } | null = null;
    const readKnob = (id: string): number[] | null => { const k = KNOBS[id], b = k?.box(inside); if (!k || !b) return null; return k.part ? [(b.value as THREE.Vector4)[k.part]] : plainOf(b.value); };
    const writeKnob = (id: string, v: number[]) => { const k = KNOBS[id]!, b = k.box(inside)!; if (k.part) (b.value as THREE.Vector4)[k.part] = v[0]!; else if (typeof b.value === 'number') b.value = v[0]!; else (b.value as THREE.Color).fromArray(v); };
    const near = (a: number[], b: number[]) => a.every((x, i) => Math.abs(x - b[i]!) < 1e-6), colour = new THREE.Color();
    const style = (live: boolean) => {
      const want = live ? styleAt(data, place()) : {}; for (const p of STYLE) {
        if (p.id === 'grain') continue; const v = want[p.id], had = base.get(p.id); if (v === undefined && !had) continue; const now = readKnob(p.id); if (!now) { base.delete(p.id); continue; } let b = had; if (!b || !b.put || b.put.length !== now.length || !near(now, b.put)) base.set(p.id, (b = { box: null, game: now, put: null }));
        if (v === undefined) { if (b.put) writeKnob(p.id, b.game); base.delete(p.id); continue; }
        const out = isTone(v) ? (colour.set(v.c), p.shown && colour.convertLinearToSRGB(), colour.multiplyScalar(v.k).toArray()) : typeof v === 'number' ? (p.mode === 'mul' ? b.game.map((x) => x * v) : [v]) : null; if (!out || out.length !== b.game.length) continue; writeKnob(p.id, out); b.put = readKnob(p.id);
      }
      const g = want.grain, fin = inside.post?.fin ?? null; if (grain && (grain.fin !== fin || g === undefined)) { if (grain.fin === fin) { fin.fragmentShader = grain.text; fin.needsUpdate = true; } grain = null; }
      if (typeof g === 'number' && fin) { if (!grain) { if (!GRAIN.test(fin.fragmentShader)) return; grain = { fin, text: fin.fragmentShader }; fin.uniforms.uPackGrain = { value: g }; fin.fragmentShader = `uniform float uPackGrain;\n${fin.fragmentShader.replace(GRAIN, 'g*=mix(1.,.925+.15*$1,uPackGrain);')}`; fin.needsUpdate = true; } fin.uniforms.uPackGrain!.value = g; }
    };
    const styleNow = (id: string): ParamValue | null => {
      const p = STYLE.find((x) => x.id === id); if (!p) return null; if (id === 'grain') return inside.post ? 1 : null; const now = readKnob(id); if (!now) return null; if (p.mode === 'mul') return 1; const b = base.get(id), v = b?.put && near(b.put, now) ? b.game : now; if (p.kind === 'number') return v[0]!;
      const k = Math.max(1, ...v); colour.setRGB(v[0]! / k, v[1]! / k, v[2]! / k); if (p.shown) colour.convertSRGBToLinear(); return { c: `#${colour.getHexString()}`, k };
    };

    // ---- Anschluss: hängt nur an den Szenen, solange etwas geändert ist
    const hooked = new Map<THREE.Scene, THREE.Scene['onBeforeRender']>(); let off: (() => void) | null = null;
    const hook = () => { stock = null; const s = view().scene; if (hooked.has(s)) return; const was = s.onBeforeRender; hooked.set(s, was); s.onBeforeRender = function (this: THREE.Scene, gl, scene, camera, ...rest) { was.call(this, gl, scene, camera, ...rest); prepare(s, camera as unknown as THREE.Camera); }; for (const [old, fn] of hooked) if (old !== s && old !== inside.scene) { old.onBeforeRender = fn; hooked.delete(old); } };
    const clearAll = () => { for (const [m, s] of [...swapped]) unswap(m, s); for (const m of dressed.keys()) patches.get(m)?.release(inside.gl); dressed.clear(); style(false); stock = null; };
    const applied: MaterialsApplied = {
      set(d) {
        data = d; version++; const empty = !trials.size && !shape.count(d); for (const [mesh, s] of [...swapped]) unswap(mesh, s); for (const [id, l] of ownBy) if (!d.own[id]) { for (const m of l.values()) { own.delete(m); m.dispose(); } ownBy.delete(id); } else for (const m of l.values()) names.set(m, { key: `eigen.${id}`, label: d.own[id]!.name, kind: 'eigen' }); misfits.clear(); for (const k of [...faults.keys()]) if (!d.edits[k.split('/')[0]!]?.shaders) faults.delete(k);
        if (empty) { if (!idle) { if (inside.env) inside.env.print.off = false; clearAll(); for (const [s, fn] of hooked) s.onBeforeRender = fn; hooked.clear(); off?.(); off = null; } idle = true; return; }
        if (idle) { idle = false; hook(); off = host.on('frame', hook); }
      },
      seen: () => { pass = false; return seen(); }, spare, name, patch, view, inside, faults, misfits, styleNow, place, texture, lacks,
      trial(key, id, text) { const k = `${key}/${id}`; if (text) trials.set(k, text); else trials.delete(k); applied.set(data as MaterialsData, host.world); },
      without(work) { const was = bypass; bypass = true; version++; try { return work(); } finally { bypass = was; version++; } },
      get bypass() { return bypass; }, set bypass(v) { bypass = v; version++; if (v) for (const [m, s] of [...swapped]) unswap(m, s); },
    };
    running.set(host, applied); return applied;
  },
} satisfies Applier<MaterialsData>;
