import * as THREE from 'three';
import { type MatEdit, type ParamValue, type ShaderText, type TexRef, isTone, sum } from '../../shape/materials';

/** Felder, die Three.js je Material führt, aber nicht in den Typen nennt */
interface Kept { uniforms?: Record<string, THREE.IUniform>; currentProgram?: { getUniforms(): unknown } }
export const keptOf = (gl: THREE.WebGLRenderer, m: THREE.Material): Kept => (gl.properties as unknown as { get(m: THREE.Material): Kept }).get(m);
/** Quelltext, wie ihn das Spiel an Three.js gibt; Bausteine (`#include`) sind noch nicht aufgelöst */
export interface Source extends ShaderText { /** Prüfsumme: erkennt dieselbe Fassung wieder */ id: string }
type Compile = THREE.Material['onBeforeCompile'];
/** Der Teil des Shaders, den die Änderung zur Laufzeit steuert */
const HEAD = /* glsl */ `
uniform vec4 uPackTint,uPackTone; uniform float uPackHue,uPackHatch;
uniform sampler2D uPackMap; uniform vec4 uPackMapK; uniform mat4 uPackInv; uniform vec2 uPackRes;
`;
const LUM = 'vec3(.2126,.7152,.0722)';
/** Bild auf jede Fläche legen: von drei Seiten, gewichtet nach der Lage der Fläche. Die Ableitungen stehen außerhalb jeder Verzweigung. */
const OVERLAY = (at: string) => /* glsl */ `
 { vec3 pp=${at},pn=abs(normalize(cross(dFdx(pp),dFdy(pp))+1e-9)); pn=pn*pn*pn; pn/=pn.x+pn.y+pn.z; pp/=uPackMapK.x;
 vec4 pt=texture2D(uPackMap,pp.zy)*pn.x+texture2D(uPackMap,pp.xz*vec2(1.,-1.))*pn.y+texture2D(uPackMap,pp.xy)*pn.z; float pl=dot(max(c.rgb,0.),${LUM}),pk=uPackMapK.y*pt.a;
 c.rgb=mix(c.rgb,uPackMapK.z>.5?pt.rgb*(.12+1.7*pl):c.rgb*pt.rgb*1.6,pk); }`;
const GRADE = (thick: boolean) => /* glsl */ `
 if(uPackHue!=0.){ float hs=sin(uPackHue),hc=cos(uPackHue); vec3 ax=vec3(.57735); c.rgb=c.rgb*hc+cross(ax,c.rgb)*hs+ax*dot(ax,c.rgb)*(1.-hc); }
 c.rgb=max(c.rgb,0.)*uPackTint.rgb; float lu=dot(c.rgb,${LUM}); c.rgb=max(mix(vec3(lu),c.rgb,uPackTone.y),0.); c.rgb=.18*pow(c.rgb/.18+1e-6,vec3(uPackTone.z))*uPackTone.x;
 if(uPackTone.w<1.){ c.a=min(c.a,1.)*uPackTone.w;${thick ? ' c.rgb*=uPackTone.w;' : ''} }`;

/** Lage des Bildpunkts in Metern: Figuren und Bewegliches in ihrer Ruhelage, damit nichts auf ihnen schwimmt; sonst aus der Tiefe zurückgerechnet */
export function placeOf(fragment: string): string {
  const has = (type: string, name: string) => new RegExp(`varying\\s+${type}\\s+[^;]*\\b${name}\\b`).test(fragment); if (has('vec3', 'vEngPos') || /#define\s+vEngPos\b/.test(fragment)) return 'vEngPos'; if (has('vec3', 'vEng')) return 'vEng'; if (has('vec4', 'vEng')) return 'vEng.xyz'; if (has('vec3', 'vWPos')) return 'vWPos'; return 'packAt()';
}
const PACK_AT = 'vec3 packAt(){ vec4 q=uPackInv*vec4(gl_FragCoord.xy/uPackRes*2.-1.,gl_FragCoord.z*2.-1.,1.); return q.xyz/q.w; }\n';
const MAIN = /\bvoid\s+main\s*\(\s*(?:void)?\s*\)/;
/** Was am Shader selbst ergänzt werden muss */ export interface Needs { grade: boolean; map: boolean; hatch: boolean; thick: boolean }
export function needsOf(e: MatEdit, m: THREE.Material): Needs { const l = e.look ?? {}; return { grade: l.tint !== undefined || l.bright !== undefined || l.sat !== undefined || l.contrast !== undefined || l.hue !== undefined || l.opacity !== undefined, map: !!e.overlay, hatch: l.hatch !== undefined, thick: m.premultipliedAlpha || (m.blending === THREE.CustomBlending && m.blendSrc === THREE.OneFactor) }; }
/** Setzt Farbabgleich und Bildauflage hinter das Hauptprogramm. Alles davor bleibt Wort für Wort gleich. */
export function weave(fragment: string, n: Needs): string {
  let f = fragment; if (n.hatch) f = f.replace(/\bhatchK=(\d+(?:\.\d+)?)/, 'hatchK=$1*uPackHatch'); if (!n.grade && !n.map) return n.hatch ? HEAD + f : f; if (!MAIN.test(f) || /\bout\s+vec4\b/.test(f)) return n.hatch ? HEAD + f : f;
  return `${HEAD}${f.replace(MAIN, 'void packMain()')}\n${PACK_AT}void main(){ packMain(); vec4 c=gl_FragColor;${n.map ? OVERLAY(placeOf(f)) : ''}${n.grade ? GRADE(n.thick) : ''}\n gl_FragColor=c; }`;
}
/** Kann dieser Shader Farbabgleich und Bildauflage tragen? */ export const weavable = (fragment: string) => MAIN.test(fragment) && !/\bout\s+vec4\b/.test(fragment);

const LIB: Record<string, keyof typeof THREE.ShaderLib> = { MeshLambertMaterial: 'lambert', MeshBasicMaterial: 'basic', MeshStandardMaterial: 'standard', MeshPhongMaterial: 'phong', MeshDepthMaterial: 'depth', SpriteMaterial: 'sprite', PointsMaterial: 'points', LineBasicMaterial: 'basic', LineDashedMaterial: 'dashed' };
const sources = new WeakMap<THREE.Material, { made: string; src: Source }>();

const SIDE = { front: THREE.FrontSide, back: THREE.BackSide, double: THREE.DoubleSide } as const, BLEND = { normal: THREE.NormalBlending, additive: THREE.AdditiveBlending, multiply: THREE.MultiplyBlending, none: THREE.NoBlending } as const;
type Props = Pick<THREE.Material, 'side' | 'blending' | 'depthWrite' | 'depthTest' | 'visible' | 'transparent' | 'premultipliedAlpha'> & { wireframe?: boolean };
type Coloured = THREE.Material & { color?: THREE.Color; emissive?: THREE.Color; wireframe?: boolean };

/** Schreibt einen Wert in denselben Aufbau, den das Spiel benutzt. Liefert false, wenn er nicht passt. */
export function writeValue(into: THREE.IUniform, v: ParamValue): boolean {
  const now = into.value as unknown; if (typeof v === 'number') { if (typeof now !== 'number') return false; into.value = v; return true; }
  if (isTone(v)) { if (!(now instanceof THREE.Color)) return false; now.set(v.c).multiplyScalar(v.k); return true; }
  if (Array.isArray(v)) { const t = now as { fromArray?(a: number[]): void; toArray?(): number[] } | null; if (!t?.fromArray || t.toArray?.().length !== v.length) return false; t.fromArray(v); return true; } return false;
}
/** Ohne Abschnitte, die an einem nicht gesetzten Schalter hängen */
export const activeText = (t: string) => t.replace(/#ifdef (\w+)\n((?:(?!#if)[\s\S])*?)#endif/g, (all, name: string, body: string) => (new RegExp(`#define ${name}\\b`).test(t) ? all : /#else/.test(body) ? body.slice(body.indexOf('#else') + 5) : ''));
/** Eigener Behälter für einen Wert: Viele Uniforms teilen sich mehrere Materialien, geändert werden soll nur eines. */
export const ownBox = (from: THREE.IUniform): THREE.IUniform => { const v = from.value as { clone?(): unknown; isTexture?: boolean } | null; return { value: v && typeof v === 'object' && !v.isTexture && v.clone ? v.clone() : from.value }; };

export interface Scope { gl: THREE.WebGLRenderer; /** löst einen Verweis auf; null = noch nicht geladen oder nicht da */ texture(t: TexRef, like?: THREE.Texture | null): THREE.Texture | null; inverse: THREE.Matrix4; size: THREE.Vector2 }
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;

/**
 * Hängt Abweichungen an ein laufendes Material und nimmt sie spurlos wieder ab. Reglerwerte sind Uniforms und wirken sofort; neu übersetzt wird nur, wenn der Shader selbst anders aussieht.
 */
export class Patch {
  private readonly was: { compile: Compile; made: () => string; vertex: string; fragment: string; props: Props; color?: THREE.Color; emissive?: THREE.Color }; private edit: MatEdit = {}; private text: ShaderText | null = null; private stamp = ''; private needs: Needs = { grade: false, map: false, hatch: false, thick: false };
  /** ersetzte Uniforms und das Original aus dem Spiel */ private boxes = new Map<string, { own: THREE.IUniform; game: THREE.IUniform }>();
  private readonly fixed = { uPackTint: { value: new THREE.Vector4(1, 1, 1, 1) }, uPackTone: { value: new THREE.Vector4(1, 1, 1, 1) }, uPackHue: { value: 0 }, uPackHatch: { value: 1 }, uPackMap: { value: WHITE as THREE.Texture }, uPackMapK: { value: new THREE.Vector4(1, 0, 0, 0) }, uPackInv: { value: new THREE.Matrix4() }, uPackRes: { value: new THREE.Vector2(1, 1) } };
  constructor(readonly m: THREE.Material) {
    const s = m as THREE.ShaderMaterial, c = m as Coloured; this.was = { compile: m.onBeforeCompile, made: m.customProgramCacheKey, vertex: s.vertexShader, fragment: s.fragmentShader, props: { side: m.side, blending: m.blending, depthWrite: m.depthWrite, depthTest: m.depthTest, visible: m.visible, transparent: m.transparent, premultipliedAlpha: m.premultipliedAlpha, wireframe: c.wireframe }, color: c.color?.clone(), emissive: c.emissive?.clone() };
  }
  /** Einstellungen, wie das Spiel sie vorgibt */ get game(): Readonly<{ props: Props; color?: THREE.Color; emissive?: THREE.Color }> { return this.was; }
  /** Quelltext des Spiels, ohne Änderungen */
  source(gl: THREE.WebGLRenderer): Source {
    const { m, was } = this, made = was.made.call(m), known = sources.get(m); if (known?.made === made) return known.src; const s = m as THREE.ShaderMaterial; let t: ShaderText;
    if (s.isShaderMaterial) t = { vertex: was.vertex, fragment: was.fragment }; else { const lib = THREE.ShaderLib[LIB[m.type] ?? 'basic'], p = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms), defines: {} }; was.compile.call(m, p as never, gl); t = { vertex: p.vertexShader, fragment: p.fragmentShader }; }
    const src = { ...t, id: sum(`${t.vertex}\n${t.fragment}`) }; sources.set(m, { made, src }); return src;
  }
  /** Setzt die Abweichungen. `text` ist die geprüfte Fassung des Shaders; ungeprüfte kommen nie bis hierher. */
  set(edit: MatEdit, text: ShaderText | null, gl: THREE.WebGLRenderer): void {
    this.part(gl); const { m, was, fixed } = this, l = edit.look ?? {}, p = edit.props ?? {}, c = m as Coloured; this.edit = edit; this.text = text; this.needs = needsOf(edit, m);
    const tint = new THREE.Color(l.tint ?? '#ffffff'); fixed.uPackTint.value.set(tint.r, tint.g, tint.b, 1); fixed.uPackTone.value.set(l.bright ?? 1, l.sat ?? 1, l.contrast ?? 1, l.opacity ?? 1); fixed.uPackHue.value = ((l.hue ?? 0) * Math.PI) / 180; fixed.uPackHatch.value = l.hatch ?? 1; if (edit.overlay) fixed.uPackMapK.value.set(edit.overlay.size, edit.overlay.k, edit.overlay.mode === 'replace' ? 1 : 0, 0);
    const o = { ...was.props, side: p.side ? SIDE[p.side] : was.props.side, blending: p.blending ? BLEND[p.blending] : was.props.blending, depthWrite: p.depthWrite ?? was.props.depthWrite, depthTest: p.depthTest ?? was.props.depthTest, visible: p.hidden ? false : was.props.visible, wireframe: p.wireframe ?? was.props.wireframe, transparent: was.props.transparent || (l.opacity ?? 1) < 1 || (!!p.blending && p.blending !== 'none'), premultipliedAlpha: was.props.premultipliedAlpha || p.blending === 'multiply' };
    let stale = false; for (const k of ['side', 'blending', 'transparent', 'premultipliedAlpha'] as const) if (m[k] !== o[k]) stale = true; Object.assign(m, { side: o.side, blending: o.blending, depthWrite: o.depthWrite, depthTest: o.depthTest, visible: o.visible, transparent: o.transparent, premultipliedAlpha: o.premultipliedAlpha }); if (was.props.wireframe !== undefined) c.wireframe = o.wireframe;
    if (was.color) { c.color!.copy(was.color); if (p.color) c.color!.set(p.color.c).multiplyScalar(p.color.k); } if (was.emissive) { c.emissive!.copy(was.emissive); if (p.emissive) c.emissive!.set(p.emissive.c).multiplyScalar(p.emissive.k); }
    const n = this.needs, stamp = n.grade || n.map || n.hatch || text ? `|p${+n.grade}${+n.map}${+n.hatch}${+n.thick}${text ? sum(`${text.vertex}\n${text.fragment}`) : ''}` : ''; if (stamp !== this.stamp) { this.stamp = stamp; stale = true; this.wire(gl); }
    if (stale) m.needsUpdate = true; for (const [name, b] of [...this.boxes]) if (edit.uniforms?.[name] === undefined && edit.textures?.[name] === undefined) { this.boxes.delete(name); this.put(gl, name, b.game); }
  }
  /** Schlägt den eigenen Text ein: bei ShaderMaterial direkt, sonst beim Übersetzen */
  private wire(gl: THREE.WebGLRenderer) {
    const { m, was, stamp } = this, s = m as THREE.ShaderMaterial; if (!stamp) { m.onBeforeCompile = was.compile; m.customProgramCacheKey = was.made; if (s.isShaderMaterial) { s.vertexShader = was.vertex; s.fragmentShader = was.fragment; } return; }
    m.customProgramCacheKey = () => was.made.call(m) + stamp;
    if (s.isShaderMaterial) { const t = this.text ?? { vertex: was.vertex, fragment: was.fragment }; s.vertexShader = t.vertex; s.fragmentShader = weave(t.fragment, this.needs); Object.assign(s.uniforms, this.fixed); const kept = keptOf(gl, m).uniforms; if (kept) Object.assign(kept, this.fixed); return; }
    m.onBeforeCompile = (p, r) => { was.compile.call(m, p, r); if (this.text) { p.vertexShader = this.text.vertex; p.fragmentShader = this.text.fragment; } p.fragmentShader = weave(p.fragmentShader, this.needs); Object.assign(p.uniforms, this.fixed); for (const [name, b] of this.boxes) p.uniforms[name] = b.own; };
  }
  /** Manche Shader teilen sich die ganze Liste ihrer Uniforms; ein eigener Wert darf nur hier landen. */
  private shared: Record<string, THREE.IUniform> | null = null;
  private part(gl: THREE.WebGLRenderer) { const s = this.m as THREE.ShaderMaterial; if (!s.isShaderMaterial || this.shared) return; const kept = keptOf(gl, s); this.shared = s.uniforms; const u = { ...s.uniforms }; if (kept.uniforms === s.uniforms) kept.uniforms = u; s.uniforms = u; }
  private put(gl: THREE.WebGLRenderer, name: string, box: THREE.IUniform) { const kept = keptOf(gl, this.m).uniforms, s = this.m as THREE.ShaderMaterial; if (kept && name in kept) kept[name] = box; if (s.isShaderMaterial && name in s.uniforms) s.uniforms[name] = box; }
  /** Alle Uniforms, die das Material gerade benutzt, mit den Werten des Spiels */
  uniforms(gl: THREE.WebGLRenderer): Record<string, THREE.IUniform> { const s = this.m as THREE.ShaderMaterial, all = { ...(keptOf(gl, this.m).uniforms ?? {}), ...(s.isShaderMaterial ? s.uniforms : {}) }; for (const [name, b] of this.boxes) all[name] = b.game; for (const k of Object.keys(this.fixed)) delete all[k]; return all; }
  /** Vor jedem Bild: Das Spiel hat seine Werte gesetzt, jetzt kommen die eigenen darüber. */
  frame(s: Scope): void {
    const { edit, fixed, m } = this, names = new Set([...Object.keys(edit.uniforms ?? {}), ...Object.keys(edit.textures ?? {})]);
    if (names.size) {
      const kept = keptOf(s.gl, m).uniforms ?? (m as THREE.ShaderMaterial).uniforms;
      if (kept) for (const name of names) {
        let b = this.boxes.get(name); const live = kept[name]; if (!live) continue; if (!b || live !== b.own) { b = { game: live, own: ownBox(live) }; this.boxes.set(name, b); this.put(s.gl, name, b.own); }
        const v = edit.uniforms?.[name], t = edit.textures?.[name]; if (v !== undefined) writeValue(b.own, v); else if (t) b.own.value = s.texture(t, b.game.value as THREE.Texture | null) ?? b.game.value;
      }
    }
    if (edit.overlay) { fixed.uPackMap.value = s.texture(edit.overlay.tex) ?? WHITE; fixed.uPackInv.value.copy(s.inverse); fixed.uPackRes.value.copy(s.size); if (fixed.uPackMap.value === WHITE) fixed.uPackMapK.value.y = 0; else fixed.uPackMapK.value.y = edit.overlay.k; }
    const kept = this.stamp ? keptOf(s.gl, m).uniforms : null; if (kept && kept.uPackTint !== this.fixed.uPackTint) Object.assign(kept, this.fixed);
  }
  release(gl: THREE.WebGLRenderer): void { this.set({}, null, gl); if (this.shared) { const s = this.m as THREE.ShaderMaterial, kept = keptOf(gl, this.m); if (kept.uniforms === s.uniforms) kept.uniforms = this.shared; s.uniforms = this.shared; this.shared = null; } }
  /** Zweites Material nach dem Stand des Spiels: gleicher Shader, gemeinsame Laufzeitwerte (Uhr, Licht), eigene Einstellungen. */
  twin(): THREE.Material {
    const { m, was } = this, s = m as THREE.ShaderMaterial, { userData, uniforms } = s; m.userData = {}; if (s.isShaderMaterial) s.uniforms = {}; /* beides wird gleich geteilt; `clone` kopierte es samt Texturen */ let c: Coloured; try { c = m.clone() as Coloured; } finally { m.userData = userData; if (s.isShaderMaterial) s.uniforms = uniforms; } const t = c as unknown as THREE.ShaderMaterial; Object.assign(c, was.props.wireframe === undefined ? { ...was.props, wireframe: undefined } : was.props); if (was.color) c.color!.copy(was.color); if (was.emissive) c.emissive!.copy(was.emissive);
    if (s.isShaderMaterial) { const u = { ...(this.shared ?? s.uniforms) }; for (const [name, b] of this.boxes) if (name in u) u[name] = b.game; t.uniforms = u; t.vertexShader = was.vertex; t.fragmentShader = was.fragment; } c.onBeforeCompile = was.compile; c.customProgramCacheKey = was.made; c.userData = m.userData; c.name = m.name; return c;
  }
}
