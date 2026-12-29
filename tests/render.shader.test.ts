import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type WorldMatOpts, createWorldUniforms, worldMaterial } from '../src/render/core/world';
import { ENGRAVE_GLSL } from '../src/render/style/engraving';
import { GROUND_FRAG, GROUND_STYLE } from '../src/render/fx/zonesGround';

/** Fertiger Shadertext eines Weltmaterials vor dem Einsetzen der Bausteine von Three.js */
function source(o: WorldMatOpts = {}) {
  const m = worldMaterial(createWorldUniforms(), { value: 2 }, o), l = THREE.ShaderLib.lambert!, s = { uniforms: {}, vertexShader: l.vertexShader, fragmentShader: l.fragmentShader };
  m.onBeforeCompile(s as never, null as never); return s;
}
const body = (src: string, head: string) => { const a = src.indexOf(head); expect(a).toBeGreaterThanOrEqual(0); let d = 0; for (let i = src.indexOf('{', a); i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && !--d) return src.slice(a, i + 1); } return ''; };
const even = (s: string) => (s.match(/{/g) ?? []).length === (s.match(/}/g) ?? []).length;

describe('Bausteine der Shader', () => {
  it('rechnet den Winkel einer Bodenzone genau für die Stile, die ihn zeichnen, und findet jeden Stil', () => {
    const polar = +/#define POLAR (\d+)/.exec(GROUND_FRAG)![1]!, main = GROUND_FRAG.slice(GROUND_FRAG.indexOf('void main()'));
    for (const [name, id] of Object.entries(GROUND_STYLE)) { const fn = `s${name[0]!.toUpperCase()}${name.slice(1)}`, b = body(GROUND_FRAG, `void ${fn}()`), uses = /\bA\b/.test(b) && !b.includes('vec2 A='); expect(id < 32 && ((polar >> id) & 1) === 1, name).toBe(uses); expect(main.split(`${fn}();`).length, name).toBe(2); }
  });
  it('jeder Bodenstil hat eine eigene Nummer, und die Auswahl verzweigt sauber', () => {
    expect(new Set(Object.values(GROUND_STYLE)).size).toBe(Object.keys(GROUND_STYLE).length); const main = GROUND_FRAG.slice(GROUND_FRAG.indexOf('void main()'));
    // Zwei `else` ohne `if` hintereinander übersetzt kein Grafiktreiber: So etwas entsteht leicht beim Zusammenführen
    expect(main).not.toMatch(/else s\w+\(\);\s*else/); expect(even(GROUND_FRAG)).toBe(true); const pick = (s: number) => { const src = main.slice(main.indexOf('if(s<8)'), main.indexOf('L*=mask')); return new Function('s', `let r='';const ${[...src.matchAll(/s[A-Z]\w*(?=\(\))/g)].map((m) => `${m[0]}=()=>{r='${m[0]}'}`).join(',')};${src};return r`)(s); };
    for (const [name, id] of Object.entries(GROUND_STYLE)) expect(pick(id), name).toBe(`s${name[0]!.toUpperCase()}${name.slice(1)}`);
  });
  it('tastet den Schatten an denselben fünf Punkten ab wie Three.js, mit nur einem Winkelpaar', () => {
    const c = THREE.ShaderChunk.shadowmap_pars_fragment, at = c.indexOf('float getShadow( sampler2DShadow'), f = body(c.slice(at), 'float getShadow'), taps = [...f.matchAll(/turn \* vec2\( (-?[\d.]+), (-?[\d.]+) \)/g)].map((m) => [+m[1]!, +m[2]!]);
    expect(taps.length).toBe(5); expect(f).toContain('mat2 turn'); expect(f).not.toContain('vogelDiskSample');
    for (const phi of [0, 1.3, 4.9]) taps.forEach(([x, y], i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653 + phi, C = Math.cos(phi), S = Math.sin(phi); expect(C * x! - S * y!).toBeCloseTo(Math.cos(a) * r, 6); expect(S * x! + C * y!).toBeCloseTo(Math.sin(a) * r, 6); });
  });
  it('überspringt dunkle und zu ferne Punktlichter und den Schatten abgewandter Flächen, ohne die Schleifen zu zerlegen', () => {
    const c = THREE.ShaderChunk.lights_fragment_begin, loops = [...c.matchAll(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*0\s*;\s*i\s*<\s*(\w+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g)], of = (n: string) => loops.find((l) => l[1] === n)![2]!;
    expect(of('NUM_POINT_LIGHTS')).toContain('if ( far < 1.0 && pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 )'); expect(even(of('NUM_POINT_LIGHTS'))).toBe(true); expect(of('NUM_POINT_LIGHTS')).toContain('RE_Direct');
    expect(of('NUM_DIR_LIGHTS')).toContain('dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow'); expect(even(c)).toBe(true);
    expect(source().fragmentShader).toContain('int i = 2; i < NUM_POINT_LIGHTS'); // die ersten Lichter gehören den Figuren
  });
  it('bildet Ableitungen im Druckraster vor jeder Verzweigung', () => {
    for (const f of ['float engPrint(', 'float engHatchAt(']) { const b = body(ENGRAVE_GLSL, f), last = Math.max(b.lastIndexOf('fwidth'), b.lastIndexOf('dFd')); expect(last).toBeGreaterThan(0); expect(b.slice(last)).toContain('engLine('); expect(b.slice(0, last)).not.toContain('engLine('); expect(b).not.toContain('engLines('); }
  });
  it('rechnet Turmlicht nur auf Karten mit Leuchtturm', () => {
    for (const o of [{}, { ground: true }, { hole: true }] as WorldMatOpts[]) {
      const lit = source(o).fragmentShader, dim = source({ ...o, dim: true }).fragmentShader; expect(lit).toContain('glowAdd+=beamInk('); expect(lit).not.toContain('#define WORLD_NO_BEAM'); expect(dim).not.toContain('beamInk(vWPos');
      expect(dim.indexOf('#define WORLD_NO_BEAM')).toBeGreaterThanOrEqual(0); expect(dim.indexOf('#define WORLD_NO_BEAM')).toBeLessThan(dim.indexOf('#ifdef WORLD_NO_BEAM')); expect(worldMaterial(createWorldUniforms(), { value: 2 }, { ...o, dim: true }).customProgramCacheKey()).not.toBe(worldMaterial(createWorldUniforms(), { value: 2 }, o).customProgramCacheKey());
    }
  });
  it('gibt dem Gelände und der Welt keine doppelten Zwischenwerte mit', () => {
    const g = source({ ground: true, fragColor: 'float sickle=0.;' }), w = source(), l = source({ local: true });
    expect(g.vertexShader).not.toContain('vEng'); expect(g.fragmentShader).not.toContain('vEng'); expect(w.vertexShader).not.toContain('vEngN'); expect(w.fragmentShader).not.toContain('vEngN'); expect(l.vertexShader).toContain('vEngN=objectNormal'); expect(l.fragmentShader).toContain('normalize(vEngN)');
    for (const s of [g, w, l]) { expect(even(s.vertexShader)).toBe(true); expect(even(s.fragmentShader)).toBe(true); }
  });
});
