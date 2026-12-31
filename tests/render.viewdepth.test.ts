import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { carriesDepth, installViewDepth, NOTHING, TAG_FROM, TAGGED, withViewDepth, WRITES_DEPTH } from '../src/render/core/viewDepth';
import { createFigureMaterial } from '../src/render/figures/core/material';
import { createSolids } from '../src/render/fx/solids';
import type { FxCtx } from '../src/render/fx/types';
import { qualityFor } from '../src/render/quality';

const C = { BLEND: 1, DEPTH_TEST: 2, ONE: 1, ZERO: 0, COLOR_BUFFER_BIT: 0x4000, DEPTH_BUFFER_BIT: 0x100, READ_FRAMEBUFFER: 8, DEPTH_STENCIL_ATTACHMENT: 9 };
/** Grafik, die mitschreibt, was wirklich ankommt */
function card() {
  const log: string[] = [], note = (n: string) => (...a: unknown[]) => { log.push(`${n} ${a.join()}`); };
  const ctx = { ...C, ...Object.fromEntries(['colorMask', 'shaderSource', 'enable', 'disable', 'depthMask', 'blendFunc', 'blendFuncSeparate', 'clearColor', 'clear', 'blitFramebuffer', 'invalidateFramebuffer'].map((n) => [n, note(n)])) } as unknown as WebGL2RenderingContext;
  const gl = { getContext: () => ctx, setRenderTarget() {} } as unknown as THREE.WebGLRenderer; installViewDepth(gl, ctx);
  const rt = new THREE.WebGLRenderTarget(4, 4), other = new THREE.WebGLRenderTarget(4, 4); carriesDepth(rt); let mask = 'true,true,true,true';
  /** Farbmaske, mit der gerade gezeichnet würde */ const now = () => { for (const l of log.splice(0)) if (l.startsWith('colorMask ')) mask = l.slice(10); return mask.split(',').map((x) => (x === 'true' ? 1 : 0)).join(''); };
  return { ctx, gl, rt, other, log, now };
}

describe('Entfernung im Alpha', () => {
  it('Alpha wird genau dann geschrieben, wenn auch Tiefe geschrieben wird', () => {
    const { ctx, gl, rt, other, now } = card(); gl.setRenderTarget(rt); ctx.enable(C.DEPTH_TEST); ctx.colorMask(true, true, true, true); ctx.depthMask(true); expect(now(), 'deckend').toBe('1111');
    ctx.depthMask(false); expect(now(), 'Himmel und Tuschelinie').toBe('1110'); ctx.depthMask(true); ctx.enable(C.BLEND); ctx.blendFuncSeparate(770, 771, 1, 771); expect(now(), 'durchscheinend').toBe('1110');
    ctx.blendFuncSeparate(1, 0, 1, 0); expect(now(), 'Brocken: mischt, ersetzt aber').toBe('1111'); ctx.disable(C.BLEND); ctx.colorMask(false, false, false, false); expect(now(), 'Tiefendurchgang der Geister').toBe('0001');
    ctx.depthMask(false); expect(now(), 'Maske des Sichtfensters').toBe('0000'); ctx.colorMask(true, true, true, true); ctx.depthMask(true); ctx.disable(C.DEPTH_TEST); expect(now(), 'ohne Tiefenprüfung schreibt auch niemand Tiefe').toBe('1110');
    gl.setRenderTarget(other); expect(now(), 'andere Ziele wie gewohnt').toBe('1111'); gl.setRenderTarget(null); expect(now()).toBe('1111');
  });
  it('löscht auf „nichts gezeichnet“, mit offener Maske, und lässt die Löschfarbe danach stehen', () => {
    const { ctx, gl, rt, log } = card(); ctx.clearColor(0.1, 0.2, 0.3, 1); gl.setRenderTarget(rt); log.length = 0; ctx.clear(C.COLOR_BUFFER_BIT | C.DEPTH_BUFFER_BIT);
    expect(log).toEqual(['colorMask true,true,true,true', `clearColor 0.1,0.2,0.3,${NOTHING}`, 'clear 16640', 'clearColor 0.1,0.2,0.3,1', 'colorMask true,true,true,false']); gl.setRenderTarget(null); log.length = 0; ctx.clear(C.COLOR_BUFFER_BIT); expect(log).toEqual(['clear 16384']);
  });
  it('verwirft Tiefe und Stencil der geglätteten Szene vor dem Auflösen, sonst nie', () => {
    const { ctx, gl, rt, log } = card(), blit = (bits: number) => { log.length = 0; ctx.blitFramebuffer(0, 0, 4, 4, 0, 0, 4, 4, bits, 0); return log.map((l) => l.split(' ')[0]); };
    expect(blit(C.COLOR_BUFFER_BIT)).toEqual(['blitFramebuffer']); gl.setRenderTarget(rt); expect(blit(C.COLOR_BUFFER_BIT)).toEqual(['invalidateFramebuffer', 'blitFramebuffer']); expect(blit(C.COLOR_BUFFER_BIT | C.DEPTH_BUFFER_BIT)).toEqual(['blitFramebuffer']);
  });
  it('ergänzt nur Shader, die Tiefe schreiben, und auch dann, wenn sie vorzeitig enden', () => {
    const head = 'layout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n', body = 'float f(){ return 1.; }\nvoid main() {\n if(f()>2.) { gl_FragColor=vec4(0.); return; } gl_FragColor=vec4(1.);\n}';
    expect(withViewDepth(head + body)).toBe(head + body); const t = withViewDepth(`#define OPAQUE\n${head}${body}`); expect(t).toContain('void ownMain() {'); expect(t.match(/void main\(/g)).toHaveLength(1); expect(t).toContain('1./gl_FragCoord.w');
    expect(withViewDepth(`#define WRITES_DEPTH \n${head}${body}`)).toContain('ownMain'); expect(withViewDepth('#define OPAQUE\nprecision lowp float; out vec4 c; void main(){ c=vec4(1.); }')).not.toContain('ownMain');
  });
  it('Kennungen bleiben auch halb gemischt erkennbar', () => { for (const d of [1, 30, NOTHING, 900]) expect((TAGGED + d) / 2).toBeGreaterThan(TAG_FROM); expect(TAG_FROM).toBeGreaterThan(NOTHING); });
  it('Brocken decken ganz und melden ihre Entfernung selbst', () => {
    const made: THREE.ShaderMaterial[] = [], scene = { add: (o: THREE.Mesh) => { made.push(o.material as THREE.ShaderMaterial); }, remove() {} }; createSolids({ scene, q: qualityFor('medium') } as unknown as FxCtx, {} as never, { value: 0 });
    const m = made[0]!; expect(m.defines).toMatchObject(WRITES_DEPTH); expect([m.depthWrite, m.blendDst, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([true, THREE.ZeroFactor, THREE.OneFactor, THREE.ZeroFactor]); for (const x of m.fragmentShader.matchAll(/fxOut\((?!vec3)[^;]*;/g)) expect(x[0]).toMatch(/,1\.,0\.\);$/);
  });
  it('Geister tragen ihre Entfernung nach, mit denselben Löchern wie im Bild, und schreiben dabei keine Farbe', () => {
    const { trace, material } = createFigureMaterial(true), m = trace as THREE.MeshLambertMaterial, build = (x: THREE.Material) => { const s = { vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader, uniforms: {} as Record<string, unknown> }; x.onBeforeCompile(s as never, null as never); return s; };
    expect(m.defines).toMatchObject(WRITES_DEPTH); expect([m.colorWrite, m.depthWrite, m.blendSrcAlpha, m.blendDstAlpha]).toEqual([false, true, THREE.OneFactor, THREE.ZeroFactor]);
    const s = build(m), own = build(material); expect(s.vertexShader).toContain('uFigOutline * uLineW'); expect(s.fragmentShader.match(/discard/g)).toHaveLength(2); expect(s.uniforms.uDissolve).toBe(own.uniforms.uDissolve); expect(createFigureMaterial(false).trace).toBeUndefined();
  });
});
