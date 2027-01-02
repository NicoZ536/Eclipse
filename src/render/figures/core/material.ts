/**
 * Figurenmaterial im Kupferstich-Stil: baut auf `engravedMaterial` auf und ergänzt Zustände über Uniforms je Figur.
 * Schraffur läuft in Flächenkoordinaten (Attribut hatchDir = Bogenlänge quer, längs, Linienwinkel) und folgt so Gliedmaßen, Platten und
 * Stofffall. Der Tuscherand liegt als umgestülpte Hülle in derselben Geometrie (hatchDir.z < 0): eine Figur = ein Zeichenaufruf.
 */
import * as THREE from 'three';
import { setTurn, TURN } from '../../core/order';
import { DISTANCE_ONLY, WRITES_DEPTH } from '../../core/viewDepth';
import { engraveUniforms, engravedMaterial } from '../../style/engraving';
import { SLIM_GLSL } from './slim';

export interface FigureUniforms {
  [k: string]: THREE.IUniform;
  /** Spielerfarbe */ uTint: THREE.IUniform<THREE.Color>;
  /** Farbsatz: Buntrichtung der umzufärbenden Familie (xy), Öffnung (z), Helligkeit (w; 0 = aus) ; dazu Zielton und geringste Buntheit (w). Plätze: Gewand, Futter, Zierrat */ uDye: THREE.IUniform<THREE.Vector4[]>; uDyeTo: THREE.IUniform<THREE.Vector4[]>;
  /** Farbe des Tuscherands: rgb + Anteil (0 = Tusche) */ uLine: THREE.IUniform<THREE.Vector4>; /** Breitenfaktor des Rands */ uLineW: THREE.IUniform<number>;
  /** rgb + Stärke */ uFlash: THREE.IUniform<THREE.Vector4>; uWash: THREE.IUniform<THREE.Vector4>;
  uGlow: THREE.IUniform<number>; uTime: THREE.IUniform<number>;
  /** 0 = heil, 1 = aufgelöst */ uDissolve: THREE.IUniform<number>; uDissolveCol: THREE.IUniform<THREE.Color>;
  /** zusätzliches Licht von vorn, für Figuren, deren Zeichnung auch im Schatten zu lesen sein muss */ uLamp: THREE.IUniform<number>; /** dunkle Farbe zweifarbigen Fells */ uPelt: THREE.IUniform<THREE.Color>; /** Deckkraft (Rasterblende); negativ: die ergänzende Hälfte des Rasters, siehe blend.ts */ uFade: THREE.IUniform<number>; /** 1: macht der Kamera Platz. Das Raster trägt dann keine Kontur, sonst umrandet der Kantenpass jedes Loch und die Figur wird schwarz */ uAside: THREE.IUniform<number>; uIce: THREE.IUniform<number>; uSpirit: THREE.IUniform<THREE.Color>; uCorona: THREE.IUniform<THREE.Color>;
}
/** Was der Shader einer Figur können muss; beides hängt nur an der Bildstufe. Was fehlt, steht auch nicht im Shader, sonst rechnete es jeder Bildpunkt umsonst mit. */
export interface FigureKit { /** Goldkante im eigenen Shader; im Spiel zeichnet sie der Kantenpass */ rim?: boolean; /** empfängt Schatten (nur auf Hoch) */ shade?: boolean }
export interface FigureMaterial { material: THREE.MeshLambertMaterial; u: FigureUniforms; kit: FigureKit; /** Geister: trägt nach dem Bild die Entfernung nach */ trace?: THREE.Material;
  /**
   * Fassung mit `discard` (Auflösen, Verblassen) wählen. Nur solange nötig: Schon sein Vorkommen im Shader nimmt Apple-Chips das frühe Verwerfen verdeckter Flächen,
   * jede heile Figur rechnete dann auch für Bildpunkte, die etwas anderes verdeckt.
   */ cut(on: boolean): void }
/** Kantenlicht der verfinsterten Sonne, für alle Figuren gemeinsam (Region kann es umfärben) */
export const figureCorona = { value: new THREE.Color('#ffd58a') };
/** Versatz des Linienwinkels, der eine Fläche als punktiert kennzeichnet (Haut, Fell, Stein) */
export const STIPPLE = 10;
/** In `hatchDir.z` dazu: Innenseite einer offenen Schale. Sie liegt im eigenen Schatten und bekommt keine Koronakante */
export const INSIDE = 50;
/** … und als feines Haar: im ganzen Bild nur wenige Punkte breit, eine Tuschekontur würde es zudecken */
export const HAIR = 20;
/** … und als Fell mit eigener Zeichnung: punktiert, aber ohne Goldkante, die sich wie ein heller Streifen liest */
export const COAT = 30;
/** … und als Fell zweier Farben: Der Weißanteil steht im Metallkanal, die Kante zwischen beiden entsteht je Bildpunkt aus einzelnen Haaren */
export const PELT = 40;
/** Vektor hatchDir.z der Hüllvertices */
export const HULL = -9;
/** … und der Hülle eines Tuchs, dessen Gegenlage am selben Ort liegt: Sie rückt weitere 18 mm in die Tiefe, sonst stieße sie im groben Netz dunkel durch die Falten. Nur in der Tiefe: Längs der Normalen verschoben stünde sie am Haar als dicker schwarzer Rand über. */
export const AIRY = -11;

const VERT_HEAD = /* glsl */ `attribute vec4 aMat; varying vec4 vMatl; varying vec3 vRest; varying float vPuls; varying float vSmall; varying float vStip; varying float vPelt; varying vec3 vTon; uniform float uLineW, uFigOutline; uniform vec4 uLine; uniform vec2 uFigRes;\n${SLIM_GLSL}\n#include <common>`;
const NOISE = /* glsl */ `float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float fn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** Auflösen und Verblassen nehmen ganze Bildpunkte heraus */
const DISSOLVE = 'float dn = fn3(vRest * 9.) * .65 + fn3(vRest * 23.) * .35; dn = dn * .8 + .2 * (1. - clamp(vRest.y * .5, 0., 1.)); float d = uDissolve * 1.15; if (dn < d) discard; if (dn + 2. * fwidth(dn) < d) return;'; /* `discard` beendet den Shader unter Metal nicht, siehe docs/befunde/opt6-p14.md */
const VANISH = 'if (uFade < 1.) { float bay = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (uFade < 0. ? bay <= -uFade : bay > uFade) discard; }';
/** Nur die Entfernung eines Geists (viewDepth.ts), mit denselben Löchern und derselben Kennung wie sein Bild */
const TRACE = `varying vec3 vRest; varying float vStip; uniform float uDissolve, uFade, uAside;\n${NOISE}\nvoid main() { if (uDissolve > 0.) { ${DISSOLVE} } ${VANISH} gl_FragColor = vec4(0., 0., 0., vStip > 1.5 && vStip < 2.5 || uAside > .5 ? 64. : 1.); }`;
const FRAG_HEAD = /* glsl */ `
varying vec4 vMatl; varying vec3 vRest; varying float vPuls; varying vec3 vTon;
#define vColor vec4(vTon, 1.)
#define vHull (vStip < -.5 ? 1. : 0.)
varying float vPelt; uniform vec3 uPelt, uTint, uDissolveCol, uSpirit, uCorona; uniform float uGlow, uTime, uDissolve, uFade, uAside, uIce, uLamp; uniform vec4 uFlash, uWash, uLine, uDye[3], uDyeTo[3];
// Farbsatz: Nur Töne der gewählten Familie wechseln, Haut, Knochen, Stahl und Leuchtendes bleiben; der Tonwert wandert mit
vec3 dyed(vec3 now, vec3 c, vec4 d, vec4 to, float on) { vec2 q = vec2(c.r - c.g, .5 * (c.r + c.g) - c.b); float l = dot(c, vec3(.3, .6, .1)), s = length(q); return mix(now, to.rgb * min(l * d.w, .82), on * smoothstep(to.w, to.w * 1.25 + .06, s / max(l, .01)) * smoothstep(d.z - .1, d.z, dot(q, d.xy) / max(s, 1e-4))); }
${NOISE}
#include <common>`;

/** Was die Ecken den Bildpunkten mitgeben, liegt auf kachelnden Chips für jede Ecke im Speicher. Darum geht nur mit, was der Stoff liest, und nichts Festes: Die Schraffur kennt nur Lage und Richtung in der Fläche */
const STITCH = `varying vec4 vStich;
#define vEngPos vec3(vStich.xy, .37)
#define vEngDir vec3(vStich.zw, 0.)
#define vEngNrm vec3(0., 0., 1.)`;
function patch(s: { vertexShader: string; fragmentShader: string }, ghost: boolean, cut: boolean, { rim, shade }: FigureKit) {
  /** Auflösen, Geister und Goldkante rechnen mit der Ruhelage; eine heile Figur braucht davon nur den Takt des Leuchtens */ const whole = ghost || cut || !!rim;
  s.vertexShader = s.vertexShader.replace('#include <common>', VERT_HEAD)
    // Die Felder liegen eng (slim.ts)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = slimNormal(), hatch = slimHatch();').replace('#include <color_vertex>', 'vTon = slimColor();').replace('#include <color_pars_vertex>', '').replace('#include <fog_pars_vertex>', '').replace('#include <fog_vertex>', '').replace('varying vec3 vEngPos; varying vec3 vEngNrm;', 'varying vec4 vStich;').replace('varying vec3 vEngDir;', '')
    .replace('vEngPos = position; vEngNrm = normal;', `vMatl = aMat; ${whole ? 'vRest = position;' : 'vPuls = position.y * 5. + position.x * 3.;'} float vHull = step(hatch.z, -1.); float hInside = step(45., hatch.z), hKind = hatch.z - 50. * hInside; vStip = step(5., hKind) + step(15., hKind) + step(25., hKind) + step(35., hKind) + .25 * hInside - vHull; vPelt = aMat.x; vMatl.x *= step(vStip, 3.5); vStich = vec4(hatch.xy, cos(hKind), sin(hKind));`)
    .replace('vEngDir = hatchDir.xyz;', '')
    .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
      vSmall = smoothstep(190., 45., projectionMatrix[1][1] * uFigRes.y * .5 / gl_Position.w); // Pixel je Meter: klein im Bild → weniger, breitere Linien
      if (vHull > .5) { vec2 oD = (projectionMatrix * vec4(normalize(transformedNormal), 0.)).xy; oD /= max(length(oD), 1e-4); gl_Position.xy += oD * uFigOutline * uLineW * 2. / uFigRes * gl_Position.w; vec4 oB = projectionMatrix * (mvPosition - vec4(0., 0., .02 + .05 * vSmall + .018 * step(hatch.z, -10.)${ghost || rim ? '' : ' + .16 * uLine.a'}, 0.)); gl_Position.z = oB.z / oB.w * gl_Position.w; } // farbige Umrisse liegen hinter dem Körper: nur die Außenlinie zeigt die Farbe`);
  // Auf Spielgröße tragen wenige breite Linien plus flacher Tonwert die Form; feine Schraffur würde dort flimmern
  const dots = `
float figDots(vec2 c, float dark) { // Punktraster in Flächenkoordinaten, Größe in Oktaven an die Bildschirmgröße gebunden
  float lod = log2(max(max(fwidth(c.x), fwidth(c.y)), 1e-6) * uLinePx * (.44 + 1.44 * vSmall)), fl = floor(lod), t = lod - fl, k = 0.; // nah feiner, sonst sieht Haut nach Stoppeln aus
  for (int i = 0; i < 2; i++) { float s = exp2(fl + float(i)); vec2 q = c / s; q.x += .5 * floor(q.y); vec2 id = floor(q), j = fract(sin(vec2(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)))) * 43758.5) - .5; float d = length(fract(q) - .5 - j * .35), r = sqrt(clamp(dark, 0., 1.)) * .40, w = fwidth(q.y) * .9 + .02; k += (1. - smoothstep(r - w, r + w, d)) * step(.01, dark) * (i == 0 ? 1. - t : t); }
  return clamp(k, 0., 1.);
}
// Stichlinien schwellen mit dem Schatten an: an der Lichtkante haarfein und abgesetzt, zur Tiefe hin satt, erst dort mit Kreuzlage
float figLines(float lt) {
  float mid = smoothstep(.62, .40, lt), low = smoothstep(.40, .06, lt); if (mid + 2. * fwidth(mid) <= .01) return 0.;
  vec2 p = vEngPos.xy + .010 * sin(vEngPos.yx * 7.3 + 1.7) + .004 * sin(vEngPos.yx * 23.), a = vEngDir.xy, b = normalize(vec2(-a.y, a.x) + a * .45);
  float c = dot(p, a), d = dot(p, vec2(-a.y, a.x)), v = .5 + .28 * sin(d * 9. + 2.3 * sin(c * 5.)) + .22 * sin(d * 23. - c * 11.);
  float met = smoothstep(.15, .45, vMatl.x), fw = fwidth(c) * mix(1., .7, met * smoothstep(5., 9., uLinePx)); // Platte: feiner und schmaler gestochen als Tuch, sonst stehen auf hellem Metall Zebrastreifen
  float h = engLine(c, fw, (.15 * mid + .33 * low) * (.55 + .9 * v) * mix(1., .58, met)) * mix(smoothstep(.30, .52, v + .45 * mid - .2), 1., smoothstep(.02, .3, low));
  float e = dot(p, b), deep = smoothstep(.18, .02, lt); return max(h, engLine(e, fwidth(e), .26 * deep * (.5 + v)));
}
// Fell: Haare längs der Wuchsrichtung in drei Breiten; jede verschwindet, bevor sie schmaler als ein Bildpunkt wird
float figFur(vec2 p) {
  float w = fwidth(p.y), c = p.y + .0008 * sin(p.x * 60. + p.y * 25.), f = 0.;
  f += (fn3(vec3(p.x * 45., c * 260., 2.)) - .5) * .30 * smoothstep(1., .45, w * 260.);
  f += (fn3(vec3(p.x * 90. + 5., c * 640., 6.)) - .5) * .42 * smoothstep(1., .45, w * 640.);
  return f + (fn3(vec3(p.x * 170. + 9., c * 1500., 9.)) - .5) * .40 * smoothstep(1., .45, w * 1500.);
}
// Kante zwischen dunklem und weißem Fell: Aus dem weichen Verlauf der Netzpunkte werden Haarspitzen, die im Haarstrich ineinandergreifen
vec3 figPelt(vec3 now) {
  const vec3 pale = vec3(.791, .838, .939); float w = vPelt; if (w < .015 || w > .985) return now; vec2 p = vEngPos.xy; float q = fwidth(p.y), c = p.y + .0012 * sin(p.x * 45. + p.y * 30.);
  float n = (fn3(vec3(p.x * 30., c * 380., 4.)) - .5) * .4 * smoothstep(1., .4, q * 380.) + (fn3(vec3(p.x * 55. + 3., c * 1000., 7.)) - .5) * .8 * smoothstep(1., .4, q * 1000.) + (fn3(vec3(p.x * 90. + 8., c * 2300., 2.)) - .5) * .7 * smoothstep(1., .4, q * 2300.);
  float soft = max(.14, fwidth(w)), e = smoothstep(.5 - soft, .5 + soft, w + n * smoothstep(0., .2, w) * smoothstep(1., .8, w));
  vec3 dark = mix(max((now - pale * w) / (1. - w), uPelt * .8), uPelt, smoothstep(.25, .55, w)), light = mix(pale, clamp((now - uPelt * (1. - w)) / w, 0., 1.), smoothstep(.45, .75, w));
  return mix(dark, light, e);
}
float figInk(float tone, float lt) { return vStip > 2.5 ? 0. : vStip > .5 ? figDots(vEngPos.xy, (1. - tone) * .85 - .06 - uLamp * .5) : figLines(lt); } // Fell zeichnen allein die Haare, Punkte sähen dort nach Haut aus
`;
  s.fragmentShader = 'varying float vSmall; varying float vStip;\n' + s.fragmentShader.replace('* uLinePx)', '* uLinePx * (1. + 1.2 * vSmall))')
    .replace('float ink = engHatch(tone) * uHatch * uEngHatch;', 'float ink = mix(figInk(tone, lt), smoothstep(.45, 1., 1. - tone) * .4, vSmall * .9) * uHatch * uEngHatch;')
    .replace('varying vec3 vEngPos; varying vec3 vEngNrm;', STITCH).replace('varying vec3 vEngDir;', '').replace('#include <color_pars_fragment>', '').replace('#include <fog_pars_fragment>', THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;', '#define vFogDepth vViewPosition.z'))
    .replace('#include <common>', FRAG_HEAD).replace('void main() {', dots + 'void main() {')
    .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
      ${cut ? `float edgeBurn = 0.;
      if (uDissolve > 0.) { ${DISSOLVE} edgeBurn = smoothstep(d + .09, d, dn); }
      ${VANISH}` : ''}
      if (vHull > .5) { // Tuscherand
        vec3 lc = mix(mix(uInk, vColor.rgb * uInk * 2., .3), uLine.rgb, uLine.a); ${ghost ? 'lc = mix(uSpirit * 1.25, uLine.rgb, uLine.a);' : ''} ${cut ? 'lc = mix(lc, uDissolveCol * 1.6, edgeBurn);' : ''} lc = mix(lc, uFlash.rgb, uFlash.a * .6); gl_FragColor = vec4(lc, ${ghost ? '.85' : '1.'});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>${cut ? '\n        if (uAside > .5) gl_FragColor.a = 64.;' : ''}
        return; }
      if (vStip > 3.5) diffuseColor.rgb = figPelt(diffuseColor.rgb);
      float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1));
      if (uDye[0].w + uDye[1].w + uDye[2].w > 0.) { vec3 was = diffuseColor.rgb; for (int i = 0; i < 3; i++) if (uDye[i].w > 0.) diffuseColor.rgb = dyed(diffuseColor.rgb, was, uDye[i], uDyeTo[i], 1. - vMatl.z); } // immer vom Ausgangston aus, sonst gälte frisch Gefärbtes als nächste Familie
      diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (lum * 1.9 + .12), vMatl.w);
      diffuseColor.rgb = mix(diffuseColor.rgb, uWash.rgb * (lum * 1.1 + .25), uWash.a);
      if (uIce > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .74, .9) * (.6 + .7 * lum), uIce * .85);`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
      if (vMatl.z > 0.) { float pulse = .88 + .12 * sin(uTime * 2.6 + ${whole ? 'vRest.y * 5. + vRest.x * 3.' : 'vPuls'}); totalEmissiveRadiance += vColor.rgb * vMatl.z * vMatl.z * 1.8 * uGlow * pulse; }${cut ? '\n      totalEmissiveRadiance += uDissolveCol * edgeBurn * 2.;' : ''}`)
    .replace('#include <aomap_fragment>', /* glsl */ `
      // Tonwerte für den Stich: gebackene Verschattung wird Schraffur, Metall bekommt harte Glanzbänder aus Papierweiß
      vec3 fN = normalize(vNormal), upV = viewMatrix[1].xyz; /* die Kamera dreht nur, die Länge ist 1 */ ${ghost || rim ? 'vec3 fV = normalize(vViewPosition);' : ''}
      diffuseColor.rgb *= 1. - .8 * vMatl.z; // Leuchtendes trägt seine Farbe über die Emission, sonst bleicht es aus
      if (vStip > 2.5) { float fu = figFur(vEngPos.xy); diffuseColor.rgb *= 1. + fu * mix(2., .55, smoothstep(.015, .12, dot(diffuseColor.rgb, vec3(.3, .59, .11)))); diffuseColor.rgb += vec3(.02, .02, .022) * smoothstep(.15, .9, dot(fN, upV)) * clamp(.7 + 1.6 * fu, 0., 1.6); } // dunkles Fell glänzt oben grau
      vec3 alb0 = diffuseColor.rgb; float form = vMatl.y * 1.4;
      if (vMatl.x > 0.) { // Glanzbänder nur auf Metall, das meiste ist Tuch und Haut
        float ry = dot(reflect(-normalize(vViewPosition), fN), upV), band = smoothstep(.12, .5, ry) * (1. - .75 * smoothstep(.72, .92, ry)) + .8 * smoothstep(.95, .985, ry);
        form *= mix(1., .62 + 1.0 * band, vMatl.x * (.75 - .45 * vSmall));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .83, .76), vMatl.x * smoothstep(.40, .44, ry) * smoothstep(.80, .76, ry) * (.5 - .3 * vSmall)); // klein im Bild: ruhige Fläche statt Flecken
      }
      // Zwei Lichtstufen mit klarer Kante, dazwischen ein schmaler Halbton; Schatten als violettblaue Lasur
      vec3 light0 = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(alb0, vec3(.02)); float lt = (dot(light0, vec3(.3, .59, .11)) + .2 + .1 * dot(fN, upV) + (uLamp > 0. ? uLamp * (.55 + .45 * dot(fN, normalize(vViewPosition))) : 0.)) * form, aw = fwidth(lt) * .8 + .008;
      float sHalf = smoothstep(.36 - aw, .36 + aw, lt), sLit = smoothstep(.60 - aw, .60 + aw, lt), sDeep = smoothstep(.17 - aw, .17 + aw, lt);
      float stepped = mix(mix(.20, .42, sDeep), mix(.68, .98, sLit), sHalf);
      stepped = mix(stepped, mix(mix(.40, .62, sDeep), mix(.90, 1.16, sLit), sHalf), vSmall); // klein im Bild: Die Kamera sieht fast nur Schattenseiten und die Kontur frisst den Rand, also hellere Flächen, gleiche Stufen
      diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, 1. + .12 * vSmall);
      diffuseColor.rgb *= mix(mix(mix(vec3(.60, .55, .92), vec3(.74, .69, .98), sDeep), vec3(1.), sHalf), vec3(1.), max(.35 * vSmall, step(2.5, vStip) * .72)); // Fell behält auch im Schatten seinen Ton, die Lasur legt sich nur als Hauch darüber
      vec3 hue = light0 / max(dot(light0, vec3(.3, .59, .11)), .02);
      reflectedLight.directDiffuse = vec3(0.); reflectedLight.indirectDiffuse = diffuseColor.rgb * stepped * mix(vec3(1.), hue, .35);`)
    .replace('#include <opaque_fragment>', /* glsl */ `
      ${ghost ? 'float lumG = dot(outgoingLight, vec3(.3, .6, .1)), fres = pow(1. - abs(dot(fN, fV)), 2.); float drift = fn3(vRest * vec3(5., 2.5, 5.) - vec3(0., uTime * .7, 0.)); float ink_ = 1. - smoothstep(.12, .55, lumG); float dk_ = smoothstep(.3, .42, ink_) * .55 + smoothstep(.8, .9, ink_) * .45; outgoingLight = mix(mix(uSpirit, vec3(.93, .97, .9), .3) * 1.12, uSpirit * .16 + uInk * .5, dk_) + uSpirit * fres * .5 + vColor.rgb * vMatl.z; diffuseColor.a = clamp(.66 + dk_ * .3 + fres * .3 + drift * .15 + vMatl.z, 0., 1.) * smoothstep(-.05, .7, vRest.y + drift * .25);' : ''}
      ${rim ? `// Koronakante: Rand Richtung schwarze Sonne (links oben im Bild) in fahlem Gold
      float rimE = 1. - abs(dot(fN, fV)), rimS = dot(normalize(fN.xy + vec2(1e-4)), vec2(-.49, .872)); float cor = step(vStip, 1.5) * step(abs(fract(vStip + .5) - .5), .12) /* Innenseiten tragen ein Viertel dazu */ * smoothstep(.60 - .14 * vSmall, .66 - .1 * vSmall, rimE) * smoothstep(.34, .42, rimS) * (1. - vMatl.z);
      cor *= smoothstep(1.5, 5., fwidth(rimE) / max(length(fwidth(vRest)), 1e-5)) * smoothstep(.22, .4, abs(vEngDir.y)); // nur an gewölbten Kanten; längs schraffiertes Tuch und Haar bekommen keine Goldbänder
      outgoingLight = mix(outgoingLight, uCorona * 1.02, cor * .85);
` : ''}
      outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
      #include <opaque_fragment>
      if (vStip > 1.5 && vStip < 2.5) gl_FragColor.a = 64.; // Kennung für den Kantenpass (post.ts): keine Kontur${cut ? '\n      if (uAside > .5) gl_FragColor.a = 64.;' : ''}`);
  if (!shade) { const off = '#undef USE_SHADOWMAP\n'; s.vertexShader = off + s.vertexShader; s.fragmentShader = off + s.fragmentShader; }
}

/** Fertige Shadertexte je Fassung: Jede Figur hat ihr eigenes Material, das Zusammensetzen lohnt nur einmal */
const texts = new Map<string, { vertexShader: string; fragmentShader: string }>();
export function createFigureMaterial(ghost = false, kit: FigureKit = {}): FigureMaterial {
  const u: FigureUniforms = {
    uTint: { value: new THREE.Color('#5a3fa0') }, uDye: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uDyeTo: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uLine: { value: new THREE.Vector4(0, 0, 0, 0) }, uLineW: { value: 1 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uWash: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGlow: { value: 1 }, uTime: { value: 0 }, uDissolve: { value: 0 }, uDissolveCol: { value: new THREE.Color('#b06bff') }, uFade: { value: 1 }, uAside: { value: 0 }, uLamp: { value: 0 }, uPelt: { value: new THREE.Color('#29292f') }, uIce: { value: 0 }, uSpirit: { value: new THREE.Color('#44e6cf') }, uCorona: figureCorona,
  };
  const material = engravedMaterial(ghost ? { transparent: true, depthWrite: true } : {}, { space: 'object', dirAttribute: true }), base = material.onBeforeCompile;
  let cut = false; const key = () => (ghost ? 'fig-ghost' : 'fig') + (kit.rim ? '-rim' : '') + (kit.shade ? '-shade' : '') + (cut ? '-cut' : '');
  material.onBeforeCompile = (s, r) => {
    const own = { uFigOutline: engraveUniforms.uOutlinePx, uFigRes: engraveUniforms.uResolution }, k = key(), t = texts.get(k); if (t) { s.vertexShader = t.vertexShader; s.fragmentShader = t.fragmentShader; Object.assign(s.uniforms, engraveUniforms, material.userData.engrave, u, own); return; }
    base.call(material, s, r); Object.assign(s.uniforms, u, own); patch(s, ghost, cut, kit); texts.set(k, { vertexShader: s.vertexShader, fragmentShader: s.fragmentShader });
  };
  material.customProgramCacheKey = key;
  return { material, u, kit, trace: ghost ? traceOf(u) : undefined, cut(on) { if (on !== cut) { cut = on; setTurn(material, on ? TURN.cut : TURN.whole); material.needsUpdate = true; } } };
}
/** Dieselbe Hülle, dieselben Uniforms, aber nur die Entfernung: Der Rand eines Geists bekäme sonst keine Kontur, denn der Tiefendurchgang vorweg kennt nur den Körper */
function traceOf(u: FigureUniforms): THREE.Material {
  const m = engravedMaterial(DISTANCE_ONLY, { space: 'object', dirAttribute: true }), base = m.onBeforeCompile; m.defines = { ...WRITES_DEPTH }; m.customProgramCacheKey = () => 'fig-trace';
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, u, { uFigOutline: engraveUniforms.uOutlinePx, uFigRes: engraveUniforms.uResolution }); patch(s, true, true, {}); s.fragmentShader = TRACE; }; return m;
}
