/**
 * Gemeinsamer Zeichenstil: handkolorierter Kupferstich.
 * Licht wird nicht als Verlauf gezeigt, sondern als anschwellende Tuschelinien, in den Tiefen als Kreuzschraffur.
 * Linien sind Schnitte paralleler Ebenen mit der Oberfläche, folgen also der Form, und hängen am Objekt (Ruhepose) oder an
 * der Welt. Die Dichte wechselt in Oktaven nach Bildschirmgröße, jede zweite Linie dünnt dabei aus: kein Flimmern, kein Moiré.
 */
import * as THREE from 'three';

/** Für alle Materialien gemeinsam; zur Laufzeit änderbar (Region, Qualität, Finsternis). */
export const engraveUniforms = {
  /** Tuschefarbe */ uInk: { value: new THREE.Color('#160f24') },
  /** Papier-/Lichttönung */ uPaper: { value: new THREE.Color('#f1e6cf') },
  /** Linienabstand in physischen Pixeln (mit Pixelverhältnis setzen: ~4.5 × dpr) */ uLinePx: { value: 5 },
  /** 0 = flächig koloriert, 1 = voll schraffiert */ uHatch: { value: 1 },
  /** Umriss-Halbbreite in physischen Pixeln */ uOutlinePx: { value: 1.6 },
  uResolution: { value: new THREE.Vector2(1280, 720) },
};

export interface EngraveOptions {
  /** 'object' für bewegte/skelettierte Körper, 'world' für Umgebung und Instancing */ space?: 'object' | 'world';
  /** Schraffurstärke dieses Materials (Boden ruhiger, ~0.5) */ hatch?: number;
  /** Liest vec3-Attribut `hatchDir` (Ebenennormale im Objektraum) statt der Standardrichtungen */ dirAttribute?: boolean;
  /** Helligkeitsversatz der Tonwerte, + = heller */ bias?: number;
}

/**
 * Linienfunktionen für eigene Shader; braucht die Uniforms uLinePx.
 * Ableitungen (fwidth) stehen immer vor einer Verzweigung: In ungleichmäßigem Ablauf sind sie nicht festgelegt.
 */
export const ENGRAVE_GLSL = /* glsl */ `
// Weiche Stufe: engS(x) für x = 0..1; Übergänge halber Breite e um m rechnen sich als engS((v - m) * r + 0.5) mit r = 0.5 / e, dann teilen sich mehrere Kanten eine Division.
float engS(float x) { x = clamp(x, 0.0, 1.0); return x * x * (3.0 - 2.0 * x); }
// Eine Linienschar. width 0..1 = Anteil Tusche; liefert Deckung 0..1. Gerade Linien bleiben beim Oktavwechsel liegen und
// schwellen auf doppelte Breite, ungerade dünnen aus: Lage und Gesamtdeckung sind über den Zoom hinweg stetig. fw = Änderung von c je Bildpunkt.
float engLine(float c, float fw, float width) {
  if (width <= 0.0) return 0.0;
  fw = max(fw, 1e-6); float lod = log2(fw * uLinePx), fl = floor(lod), t = lod - fl, k = exp2(-fl);
  float r = 0.5 / (fw * k * 0.8 + 0.01), even = abs(fract(c * k * 0.5 + 0.5) - 0.5) * 2.0;
  float we = 0.5 * width * (1.0 + t), wo = 0.5 * width * (1.0 - t);
  return max(engS((we - even) * r + 0.5), engS((wo + even - 1.0) * r + 0.5) * engS(wo * 12.5)) * engS(width * 8.3333333);
}
float engLines(float c, float width) { return engLine(c, fwidth(c), width); }
// Unruhe der Hand: 0..1, fest am Ort. Strichstärke schwillt damit an und ab, helle Striche brechen ab.
float engWaver(vec3 p) { return 0.5 + 0.28 * sin(p.x * 2.3 + 1.9 * sin(p.z * 1.7 + p.y)) + 0.22 * sin(p.z * 3.1 - p.y * 2.7 + 1.6 * sin(p.x * 2.9)); }
// Schraffur an Punkt p (Ruhe- oder Weltlage) mit Normale n; a0 = Vorzugsrichtung (0 = nach Lage der Fläche).
float engHatchAt(vec3 p, vec3 n, vec3 a0, float tone) {
  float dark = 1.0 - tone; if (dark + 2.0 * fwidth(dark) <= 0.16) return 0.0; // im Licht steht keine Tusche; der Zuschlag hält ganze Bildpunktgruppen zusammen, damit die Ableitungen unten stimmen
  p += 0.035 * sin(p.yzx * 5.3 + 1.7) + 0.012 * sin(p.zxy * 17.0); // ruhige Hand, keine Maschine
  bool flat_ = abs(n.y) > 0.72;
  vec3 a = flat_ ? vec3(0.8244, 0.1206, 0.5529) : vec3(0.2125, 0.9659, 0.1545), b = flat_ ? vec3(0.1700, 0.1200, 0.9781) : vec3(0.5931, 0.7415, -0.3138);
  if (dot(a0, a0) > 0.1) { a = normalize(a0); b = normalize(cross(a, n) + a * 0.45); }
  float ca = dot(p, a), cb = dot(p, b), fa = fwidth(ca), fb = fwidth(cb), h = 0.0;
  if (dark > 0.16) { float v = engWaver(p); h = engLine(ca, fa, clamp((dark - 0.16) * 0.95, 0.0, 0.72) * (0.62 + 0.76 * v)) * smoothstep(0.02, 0.2, v + dark * 1.1 - 0.45); }
  if (dark > 0.68) { float v = engWaver(p.zxy * 1.3 + 4.0); h = max(h, engLine(cb, fb, clamp((dark - 0.68) * 1.5, 0.0, 0.5) * (0.5 + v)) * smoothstep(0.25, 0.5, v)); } // Kreuzlage nur in der Tiefe
  return h;
}
vec3 engShake(vec3 p, bool dots) { vec3 f = dots ? vec3(4.1, 0.7, 13.0) : vec3(5.3, 1.7, 17.0); return p + (dots ? 0.05 : 0.035) * sin(p.yzx * f.x + f.y) + (dots ? 0.02 : 0.012) * sin(p.zxy * f.z); }
// beide Scharen eines Rasters: dots = Punkte, sonst Striche; flat_ = liegende Fläche
vec2 engAxes(vec3 p, bool flat_, bool dots) {
  vec3 a = flat_ ? vec3(0.8244, 0.1206, 0.5529) : dots ? vec3(0.4983, 0.8305, 0.2491) : vec3(0.2125, 0.9659, 0.1545);
  vec3 b = flat_ ? (dots ? vec3(-0.4989, 0.1197, 0.8584) : vec3(0.1700, 0.1200, 0.9781)) : dots ? vec3(0.5872, -0.6992, -0.4078) : vec3(0.5931, 0.7415, -0.3138); return vec2(dot(p, a), dot(p, b));
}
// Druckraster des Weltmaterials: Strichlage wie engHatchAt oder, mit k > 0.5, Punktierung (Stein, Moos, Laub) aus den Schnittpunkten zweier Scharen.
// Beide teilen sich einen Rechenweg; je Bildpunkt zählt nur eines.
float engPrint(vec3 p, vec3 n, float tone, float k) {
  float dark = 1.0 - tone, mixed = fwidth(k); bool dots = k > 0.5; mixed += fwidth(mixed); // gilt so für ganze Bildpunktgruppen
  if (dark + 2.0 * fwidth(dark) <= (dots ? 0.063 : 0.16)) return 0.0; // wie oben
  // Lage der Linien im eigenen Raster; an der Grenze zum anderen liest auch der Nachbarpunkt dieses, sonst stimmte die Änderung zu ihm nicht
  bool flat_ = abs(n.y) > 0.72; vec3 at = engShake(p, dots); vec2 c = engAxes(at, flat_, dots), f = fwidth(c);
  if (mixed > 0.0) { vec2 fd = fwidth(engAxes(engShake(p, true), flat_, true)), fh = fwidth(engAxes(engShake(p, false), flat_, false)); f = dots ? fd : fh; }
  p = at;
  float v = engWaver(p), w = dots ? clamp(dark * 0.95 - 0.06, 0.0, 0.6) * (0.75 + 0.5 * v) : clamp((dark - 0.16) * 0.95, 0.0, 0.72) * (0.62 + 0.76 * v), h = engLine(c.x, f.x, w);
  if (dots) return h > 0.0 ? min(h, engLine(c.y, f.y, w)) : 0.0;
  h *= smoothstep(0.02, 0.2, v + dark * 1.1 - 0.45);
  if (dark > 0.68) { v = engWaver(p.zxy * 1.3 + 4.0); h = max(h, engLine(c.y, f.y, clamp((dark - 0.68) * 1.5, 0.0, 0.5) * (0.5 + v)) * smoothstep(0.25, 0.5, v)); }
  return h;
}
`;
const VERT_HEAD = /* glsl */ `
varying vec3 vEngPos; varying vec3 vEngNrm;
#ifdef ENG_DIR
attribute vec3 hatchDir; varying vec3 vEngDir;
#endif
`;
const FRAG_HEAD = /* glsl */ `
varying vec3 vEngPos; varying vec3 vEngNrm;
#ifdef ENG_DIR
varying vec3 vEngDir;
#endif
uniform vec3 uInk; uniform vec3 uPaper; uniform float uLinePx; uniform float uHatch; uniform float uEngHatch; uniform float uEngBias;
${ENGRAVE_GLSL}
float engHatch(float tone) {
  #ifdef ENG_DIR
  return engHatchAt(vEngPos, normalize(vEngNrm), vEngDir, tone);
  #else
  return engHatchAt(vEngPos, normalize(vEngNrm), vec3(0.0), tone);
  #endif
}
`;
const FRAG_BODY = /* glsl */ `
{
  vec3 engLit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  float engAlb = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.02);
  float engL = dot(engLit, vec3(0.299, 0.587, 0.114)) / engAlb;
  vec3 engTint = engLit / max(diffuseColor.rgb, vec3(0.02)); engTint /= max(max(engTint.r, engTint.g), max(engTint.b, 0.001));
  float tone = clamp(engL * 1.05 + uEngBias, 0.0, 1.0);
  float ink = engHatch(tone) * uHatch * uEngHatch;
  float flatTone = mix(0.34, 1.0, smoothstep(0.02, 0.85, tone));
  vec3 wash = diffuseColor.rgb * mix(vec3(1.0), engTint, 0.75) * uPaper * flatTone * 1.12;
  vec3 line = mix(uInk, diffuseColor.rgb * uInk * 2.0, 0.35);
  float glow = clamp(dot(totalEmissiveRadiance, vec3(0.5)), 0.0, 1.0);
  outgoingLight = mix(wash, line, ink * (1.0 - glow * 0.85)) + totalEmissiveRadiance;
}
`;

/** Rüstet ein beleuchtetes Three-Material (bevorzugt MeshLambertMaterial) auf den Stichstil um. */
export function engrave<T extends THREE.MeshLambertMaterial | THREE.MeshStandardMaterial>(mat: T, o: EngraveOptions = {}): T {
  const { space = 'object', hatch = 1, dirAttribute = false, bias = 0 } = o, prev = mat.onBeforeCompile;
  const local = { uEngHatch: { value: hatch }, uEngBias: { value: bias } }; mat.userData.engrave = local;
  mat.onBeforeCompile = (s, r) => {
    prev.call(mat, s, r); Object.assign(s.uniforms, engraveUniforms, local);
    const def = dirAttribute ? '#define ENG_DIR\n' : '';
    s.vertexShader = def + VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${space === 'object' ? 'vEngPos = position; vEngNrm = normal;' : `vec4 engW = vec4(position, 1.0); vec3 engN = normal;
      #ifdef USE_INSTANCING
        engW = instanceMatrix * engW; engN = mat3(instanceMatrix) * engN;
      #endif
      #ifdef USE_BATCHING
        engW = batchingMatrix * engW; engN = mat3(batchingMatrix) * engN;
      #endif
      vEngPos = (modelMatrix * engW).xyz; vEngNrm = mat3(modelMatrix) * engN;`}
      #ifdef ENG_DIR
        vEngDir = hatchDir;
      #endif`);
    s.fragmentShader = def + FRAG_HEAD + s.fragmentShader.replace('#include <opaque_fragment>', FRAG_BODY + '\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => `engrave:${space}:${dirAttribute}`;
  return mat;
}
/** Standardmaterial des Spiels: matte Kolorierung über Vertexfarben. */
export const engravedMaterial = (p: THREE.MeshLambertMaterialParameters = {}, o: EngraveOptions = {}) => engrave(new THREE.MeshLambertMaterial({ vertexColors: true, ...p }), o);

/** Geglättete Normalen für den Umriss (nötig bei facettierter Geometrie). */
export function addOutlineNormals(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.attributes.position!, n = g.attributes.normal!, m = new Map<string, THREE.Vector3>(), key = (i: number) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); let v = m.get(k); if (!v) m.set(k, (v = new THREE.Vector3())); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
  const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) m.get(key(i))!.clone().normalize().toArray(out, i * 3);
  g.setAttribute('outlineNormal', new THREE.BufferAttribute(out, 3)); return g;
}
/** Tuscherand als umgestülpte Hülle mit konstanter Bildschirmbreite. Dasselbe Skelett/dieselbe Geometrie als zweites Mesh rendern. */
export function outlineMaterial(color?: THREE.ColorRepresentation, scale = 1): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: color ?? 0x160f24, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uOutlinePx: engraveUniforms.uOutlinePx, uResolution: engraveUniforms.uResolution });
    // Die Hüllnormale läuft durch Skelett und Instanzmatrix, indem sie `objectNormal` ersetzt.
    s.vertexShader = 'attribute vec3 outlineNormal; uniform float uOutlinePx; uniform vec2 uResolution;\n' + s.vertexShader
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
        vec3 oN = outlineNormal;
        #ifdef USE_SKINNING
          mat4 oS = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; oN = (bindMatrixInverse * oS * bindMatrix * vec4(oN, 0.0)).xyz;
        #endif
        #ifdef USE_INSTANCING
          oN = mat3(instanceMatrix) * oN;
        #endif
        #ifdef USE_BATCHING
          oN = mat3(batchingMatrix) * oN;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec2 oD = (projectionMatrix * vec4(normalize(normalMatrix * oN), 0.0)).xy; oD /= max(length(oD), 1e-4);
        gl_Position.xy += oD * uOutlinePx * ${scale.toFixed(2)} * 2.0 / uResolution * gl_Position.w; gl_Position.z += 0.0004 * gl_Position.w;`)
      .replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1');
  };
  m.customProgramCacheKey = () => `ink:${scale}`;
  return m;
}
