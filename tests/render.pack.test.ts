/** Festwerte am Stück und Zustände erst beim Zeichnen: Was ankommt, ist dasselbe wie ohne beides, nur mit weniger Aufrufen. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { lane, leanByAddress, solidContext } from '../src/render/core/context';
import { failed, fit, leanOn, strip, takeWay } from '../src/render/lean/way';
import { trimState } from '../src/render/lean/stateTrim';
import { liveText, packUniforms, planPack } from '../src/render/lean/uniformPack';

const VERT = `#version 300 es
#define NUM_POINT 2
#define USE_FOG
precision highp float;
uniform mat4 modelViewMatrix, projectionMatrix; uniform mat4 viewMatrix; uniform mat3 normalMatrix;
#ifdef USE_MAP
uniform mat3 mapTransform;
#endif
uniform bool isOrthographic; uniform float uTime, uAmp; // uniform float uGone;
vec3 back( in vec3 dir, in mat4 viewMatrix ) { return ( vec4( dir, 0.0 ) * viewMatrix ).xyz; }
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( back( normalMatrix[ 0 ], viewMatrix ) * uTime * uAmp, isOrthographic ? 1. : 0. ); }`;
const FRAG = `#version 300 es
precision highp float;
struct PointLight { vec3 position; vec3 color; float distance; };
uniform PointLight pointLights[ 2 ]; uniform vec4 uDye[ 3 ]; uniform vec3 uTint; uniform sampler2D map, grain; uniform float uTime; uniform vec2 uPair; uniform vec3 uLocal; uniform float uList[ 4 ];
out vec4 o; float take( vec3 uLocal ) { return uLocal.x; }
void main() { vec3 c = vec3( 0. ); PointLight l; l = pointLights[ 0 ]; c += l.color * l.distance; l = pointLights[ 1 ]; c += l.position; for ( int i = 0; i < 3; i ++ ) c += uDye[ i ].rgb; o = vec4( c * uTint * uTime + uPair.xyx + uList[ 1 ] + take( uLocal ), 1. ) * texture( map, vec2( 0. ) ) * texture( grain, vec2( 0. ) ); }`;

/** Zuhörer am Fenster */ const heard = new Set<(e: Event) => void>(), G = globalThis as unknown as Record<string, unknown>;
beforeAll(() => { G.addEventListener = (_: string, f: (e: Event) => void) => heard.add(f); G.removeEventListener = (_: string, f: (e: Event) => void) => heard.delete(f); }); afterAll(() => { delete G.addEventListener; delete G.removeEventListener; });
/** Grafik, die mitschreibt und sich merkt, was gilt */
function fake() {
  const log: string[] = [], id = (x: unknown) => (x === null ? '–' : ((x as { id?: string }).id ?? String(x))), src: string[] = []; let active = 0, vao: unknown = null, program: { real: { name: string; type: number; size: number }[] } | null = null;
  const bound = new Map<string, unknown>(), values = new Map<string, unknown>(), caps = new Map<number, boolean>(), drawn: { vao: unknown; tex: Record<string, unknown>; caps: Record<number, boolean>; pack: number[] }[] = [];
  const ctx: Record<string, unknown> = {
    TEXTURE0: 100, ACTIVE_UNIFORMS: 0x8b86, LINK_STATUS: 0x8b82, canvas: {}, getExtension: () => null, isContextLost: () => false,
    shaderSource: (_s: unknown, t: string) => { src.push(t); }, compileShader: () => {}, attachShader: () => {}, linkProgram: (p: { real: unknown[]; broken?: boolean }) => { p.broken = src.slice(-2).some((t) => t.includes('uPack[') && t.includes('kaputt')); const rows = /uPack\[(\d+)\]/.exec(src.at(-1)!); p.real = [...(rows ? [{ name: 'uPack[0]', type: 0x8b52, size: +rows[1]! }] : []), { name: 'map', type: 0x8b5e, size: 1 }, { name: 'grain', type: 0x8b5e, size: 1 }]; },
    getProgramParameter: (p: { real: unknown[]; broken?: boolean }, k: number) => (k === 0x8b82 ? !p.broken : p.real.length), getActiveUniform: (p: { real: unknown[] }, i: number) => p.real[i], getUniformLocation: (p: { id: string }, n: string) => (/^(uPack\[\d+\]|map|grain|uList.*)$/.test(n) ? { id: `${p.id}.${n}` } : null), useProgram: (p: typeof program) => { program = p; log.push(`Programm ${id(p)}`); },
    activeTexture: (t: number) => { active = t - 100; log.push(`Platz ${active}`); }, bindTexture: (k: number, t: unknown) => { bound.set(`${active}:${k}`, t); log.push(`Textur ${id(t)}`); }, deleteTexture: (t: unknown) => { for (const [k, v] of bound) if (v === t) bound.set(k, null); }, texSubImage2D: (k: number) => { log.push(`hoch ${id(bound.get(`${active}:${k}`))}`); }, texParameteri: (k: number, a: number, b: number) => { log.push(`${id(bound.get(`${active}:${k}`))} ${a}=${b}`); },
    bindVertexArray: (v: unknown) => { vao = v; log.push(`Netz ${id(v)}`); }, deleteVertexArray: () => {}, bindBuffer: (t: number, b: unknown) => { log.push(`Puffer ${t === 0x8893 ? `Index von ${id(vao)}` : id(b)}`); }, enable: (c: number) => { caps.set(c, true); log.push(`an ${c}`); }, disable: (c: number) => { caps.set(c, false); log.push(`aus ${c}`); }, scissor: (...a: number[]) => { log.push(`Ausschnitt ${a.join()}`); }, clear: () => { log.push('löschen'); }, blitFramebuffer: () => {}, bufferData: () => {}, bufferSubData: () => {},
    drawElements: () => { log.push('zeichnen'); const at = (n: string) => bound.get(`${(values.get(`${id(program)}.${n}`) as number[] | undefined)?.[0] ?? 0}:${0x0de1}`); drawn.push({ vao, tex: { map: at('map'), grain: at('grain') }, caps: Object.fromEntries(caps), pack: [...((values.get(`${id(program)}.pack`) as number[] | undefined) ?? [])] }); },
  };
  for (const k of ['uniform1f', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1i', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform1iv', 'uniformMatrix3fv', 'uniformMatrix4fv']) ctx[k] = (l: unknown, ...v: unknown[]) => { log.push(`${k} ${id(l)}`); values.set(id(l), v); };
  ctx.uniform4fv = (l: { id: string }, v: Float32Array, from = 0, n = v.length - from) => { log.push('Festwerte'); const [p, row] = /^(.*)\.uPack\[(\d+)\]$/.exec(l.id)!.slice(1) as [string, string], all = (values.get(`${p}.pack`) as number[] | undefined) ?? []; for (let i = 0; i < n; i++) all[+row * 4 + i] = v[from + i]!; values.set(`${p}.pack`, all); };
  return { gl: ctx as unknown as WebGL2RenderingContext, log, drawn, src, lose: () => { bound.clear(); caps.clear(); vao = null; active = 0; for (const f of heard) f({ target: ctx.canvas } as unknown as Event); }, take: () => log.splice(0) };
}
const thing = (id: string) => ({ id }) as never, T2D = 0x0de1;
function program(gl: WebGL2RenderingContext, id: string, more = '') { const p = thing(id), v = { v: id } as never, f = { f: id } as never; gl.shaderSource(v, VERT); gl.compileShader(v); gl.shaderSource(f, FRAG + more); gl.compileShader(f); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); return p; }

describe('Sammelliste der Festwerte', () => {
  const plan = planPack(VERT, FRAG)!, names = plan.fields.map((f) => f.name);
  it('nimmt auf, was wirklich benutzt wird, und lässt stehen, was sich nicht ersetzen lässt', () => {
    for (const n of ['modelViewMatrix', 'projectionMatrix', 'viewMatrix', 'normalMatrix', 'isOrthographic', 'uTime', 'uAmp', 'uTint', 'uPair', 'uDye[0]', 'pointLights[0].color', 'pointLights[1].position']) expect(names, n).toContain(n);
    for (const n of ['mapTransform', 'uGone', 'uLocal', 'uList[0]', 'uList', 'map']) expect(names, n).not.toContain(n); // toter Zweig, Kommentar, auch ein Eingang, Liste aus Einzelzahlen, Textur
    expect(plan.fragment).toMatch(/uniform vec3 uLocal;/); expect(plan.fragment).toMatch(/uniform float uList\[ 4 \];/); expect(plan.fragment).toMatch(/uniform sampler2D map, grain;/); expect(plan.vertex).toMatch(/in mat4 viewMatrixIn/); expect(plan.vertex.startsWith('#version 300 es\nuniform highp vec4 uPack[')).toBe(true);
    expect(planPack('void main(){}', 'uniform vec3 a; void main(){ b = a; }'), 'für einen einzigen lohnt es nicht').toBeNull();
  });
  it('gibt jedem Wert eigene Plätze innerhalb der Liste, je Netz Wechselndes zuerst', () => {
    const size: Record<string, number> = { float: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4, mat3: 12, mat4: 16 }, taken = new Set<number>();
    for (const f of plan.fields) for (let i = 0; i < size[f.type]! * Math.max(1, f.size); i++) { expect(taken.has(f.at + i), `${f.name} ${i}`).toBe(false); taken.add(f.at + i); expect(f.at + i).toBeLessThan(plan.rows * 4); }
    for (const f of plan.fields) if (size[f.type]! < 4) expect((f.at & 3) + size[f.type]!, f.name).toBeLessThanOrEqual(4); const at = (n: string) => plan.fields.find((f) => f.name === n)!.at; expect(at('modelViewMatrix')).toBeLessThan(at('uTint')); expect(at('uTint')).toBeLessThan(at('pointLights[0].color'));
  });
  it('rechnet Weichen aus und behält im Zweifel alle Zweige', () => {
    const live = (t: string) => liveText(t).text.replace(/^\s*#.*$/gm, '').replace(/\s+/g, ' ').trim();
    expect(live('#define A 2\n#if A > 1 && ! defined( B )\nx\n#elif A == 2\ny\n#else\nz\n#endif\nw')).toBe('x w'); expect(live('#if defined B || C\nx\n#else\ny\n#endif')).toBe('y'); expect(live('#ifdef A\n#ifdef B\nx\n#else\ny\n#endif\n#else\nz\n#endif')).toBe('z');
    expect(live('#define A 1\n#undef A\n#ifdef A\nx\n#endif')).toBe(''); expect(live('#if __VERSION__ > 200\nx\n#else\ny\n#endif'), 'weiß nur der Übersetzer').toBe('x y'); expect([liveText('#if __VERSION__ > 200\nx\n#endif').sure, liveText('#if A > 200\nx\n#endif').sure]).toEqual([false, true]); expect(live('#if ( 2 > 1 ) && ( 0 == 0 )\nx\n#endif')).toBe('x');
  });
  it('schickt vor dem Zeichnen alles Geänderte in einem Aufruf, ohne Änderung keinen', () => {
    const { gl, drawn, take } = fake(); trimState(gl); packUniforms(gl); const p = program(gl, 'P'), all = Array.from({ length: gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number }, (_, i) => gl.getActiveUniform(p, i)!.name); expect(all).toEqual(expect.arrayContaining(['map', 'grain', ...names])); expect(all.some((n) => n.startsWith('uPack'))).toBe(false);
    const at = (n: string) => plan.fields.find((f) => f.name === n)!.at, spot = (n: string) => gl.getUniformLocation(p, n), draw = () => gl.drawElements(4, 3, 5123, 0), now = () => drawn.at(-1)!.pack; gl.useProgram(p); take();
    gl.uniform3f(spot('uTint'), 1, 2, 3); gl.uniform1f(spot('uTime'), 0.1); gl.uniform1i(spot('isOrthographic'), 1); gl.uniform2f(spot('uPair'), 8, 9); gl.uniformMatrix4fv(spot('viewMatrix'), false, Float32Array.from({ length: 16 }, (_, i) => i)); gl.uniformMatrix3fv(spot('normalMatrix'), false, [1, 2, 3, 4, 5, 6, 7, 8, 9]); gl.uniform4fv(spot('uDye[0]'), Float32Array.from({ length: 12 }, (_, i) => i + 20)); expect(take()).toEqual([]);
    draw(); expect(take().filter((s) => s === 'Festwerte')).toHaveLength(1); const v = now(); expect(v.slice(at('uTint'), at('uTint') + 3)).toEqual([1, 2, 3]); expect(v[at('uTime')]).toBe(Math.fround(0.1)); expect(v[at('isOrthographic')]).toBe(1); expect(v.slice(at('uPair'), at('uPair') + 2)).toEqual([8, 9]);
    expect(v.slice(at('viewMatrix'), at('viewMatrix') + 16)).toEqual(Array.from({ length: 16 }, (_, i) => i)); expect([0, 1, 2].map((c) => v.slice(at('normalMatrix') + c * 4, at('normalMatrix') + c * 4 + 3))).toEqual([[1, 2, 3], [4, 5, 6], [7, 8, 9]]); expect(v.slice(at('uDye[0]'), at('uDye[0]') + 12)).toEqual(Array.from({ length: 12 }, (_, i) => i + 20));
    draw(); expect(take()).toEqual(['zeichnen']); gl.uniform1f(spot('uAmp'), 7); draw(); expect(take()).toEqual(['Festwerte', 'zeichnen']); expect(now()[at('uAmp')]).toBe(7); expect(now().slice(at('uTint'), at('uTint') + 3)).toEqual([1, 2, 3]);
    const q = program(gl, 'Q'); gl.useProgram(q); gl.uniform1f(gl.getUniformLocation(q, 'uAmp'), 3); draw(); expect(now()[at('uAmp')]).toBe(3); gl.useProgram(p); draw(); expect(now()[at('uAmp')], 'jedes Programm hat seine eigenen').toBe(7);
  });
});

describe('Zustände erst beim Zeichnen', () => {
  const setup = () => { const f = fake(); trimState(f.gl); packUniforms(f.gl); const p = program(f.gl, 'P'), q = program(f.gl, 'Q'), { gl } = f, bind = (s: number, t: unknown) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(T2D, t as never); }, draw = () => gl.drawElements(4, 3, 5123, 0), use = (x: never, map: number, grain: number) => { gl.useProgram(x); gl.uniform1i(gl.getUniformLocation(x, 'map'), map); gl.uniform1i(gl.getUniformLocation(x, 'grain'), grain); }; return { ...f, p, q, bind, draw, use }; };
  it('lässt Texturen liegen, auch wenn zwei Programme sie auf vertauschten Plätzen erwarten', () => {
    const { p, q, bind, draw, use, drawn, take } = setup(), A = thing('A'), B = thing('B'); use(p, 0, 1); bind(0, A); bind(1, B); draw(); use(q, 0, 1); bind(0, B); bind(1, A); draw(); expect(drawn.map((d) => d.tex)).toEqual([{ map: A, grain: B }, { map: B, grain: A }]); take();
    for (let i = 0; i < 3; i++) { use(p, 0, 1); bind(0, A); bind(1, B); draw(); use(q, 0, 1); bind(0, B); bind(1, A); draw(); } expect(take().filter((s) => /Textur|Platz|uniform1i/.test(s))).toEqual([]); expect(drawn.at(-1)!.tex).toEqual({ map: B, grain: A });
  });
  it('findet mit vielen Texturen in jeder Reihenfolge immer die richtige, auch nach dem Löschen', () => {
    const { gl, p, q, bind, draw, use, drawn } = setup(), all = Array.from({ length: 60 }, (_, i) => thing(`T${i}`)); let s = 5; const next = (n: number) => (s = (s * 48271) % 2147483647) % n;
    for (let i = 0; i < 3000; i++) { const a = all[i % 3 ? next(8) : next(60)]!, b = all[next(60)]!; use(i % 2 ? p : q, 0, 1); bind(0, a); bind(1, b); if (i % 7 === 0) { bind(2, all[next(60)]); gl.texSubImage2D(T2D, 0, 0, 0, 1, 1, 1, 1, null); } draw(); expect(drawn.at(-1)!.tex, `Bild ${i}`).toEqual({ map: a, grain: b }); if (i % 50 === 49) { const k = next(60); gl.deleteTexture(all[k]!); all[k] = thing(`neu${i}`); } }
  });
  it('lädt in die Textur, die gerade gebunden ist, und wiederholt keine Einstellung', () => {
    const { gl, bind, take } = setup(), A = thing('A'), B = thing('B'); bind(0, A); bind(1, B); gl.texSubImage2D(T2D, 0, 0, 0, 1, 1, 1, 1, null); gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(T2D, 0, 0, 0, 1, 1, 1, 1, null); expect(take().filter((s) => s.startsWith('hoch'))).toEqual(['hoch B', 'hoch A']);
    gl.texParameteri(T2D, 1, 2); gl.texParameteri(T2D, 1, 2); bind(0, B); gl.texParameteri(T2D, 1, 2); bind(0, A); gl.texParameteri(T2D, 1, 3); expect(take().filter((s) => s.includes('='))).toEqual(['A 1=2', 'B 1=2', 'A 1=3']);
  });
  it('setzt Netz, Schalter und Ausschnitt nur, wenn sie gebraucht werden und anders sind', () => {
    const { gl, draw, take } = setup(), M = thing('M'), N = thing('N'); take(); gl.bindVertexArray(M); gl.enable(1); draw(); expect(take()).toEqual(['Netz M', 'an 1', 'zeichnen']); gl.bindVertexArray(null); gl.disable(1); gl.scissor(0, 0, 5, 5); gl.enable(1); gl.bindVertexArray(M); draw(); expect(take()).toEqual(['zeichnen']);
    gl.enable(0x0c11); gl.clear(1); expect(take()).toEqual(['an 3089', 'Ausschnitt 0,0,5,5', 'löschen']); gl.scissor(0, 0, 6, 6); gl.scissor(0, 0, 5, 5); gl.disable(0x0c11); draw(); expect(take()).toEqual(['aus 3089', 'zeichnen']);
    gl.bindVertexArray(N); gl.bindBuffer(0x8892, thing('B')); expect(take()).toEqual(['Puffer B']); gl.bindBuffer(0x8893, thing('I')); expect(take(), 'die Indexliste gehört dem Netz').toEqual(['Netz N', 'Puffer Index von N']); gl.deleteVertexArray(N); draw(); expect(take()).toEqual(['zeichnen']);
  });
  it('beginnt nach einem Kontextverlust von vorn', () => {
    const { gl, p, bind, draw, use, drawn, lose, take } = setup(), A = thing('A'), M = thing('M'); use(p, 0, 1); bind(0, A); bind(1, A); gl.bindVertexArray(M); gl.enable(1); draw(); lose(); take(); const n = program(gl, 'neu'), T = thing('T'); use(n, 0, 1); bind(0, T); bind(1, T); gl.bindVertexArray(M); gl.enable(1); draw(); expect(drawn.at(-1)).toMatchObject({ vao: M, tex: { map: T, grain: T }, caps: { 1: true } });
  });
});

describe('Der sparsame Weg ist ein Versuch', () => {
  const canvasOf = (gl: unknown) => ({ getContext: () => gl }) as unknown as HTMLCanvasElement;
  it('bleibt ohne Verlangen aus: Der Kontext behält seine eigenen Aufrufe', async () => {
    const { gl } = fake(), draw = gl.drawElements, use = gl.useProgram; await leanByAddress('?messen&einzeln'); expect(lane.fit).toBeNull(); solidContext(canvasOf(gl)); expect([gl.drawElements, gl.useProgram]).toEqual([draw, use]); expect(leanOn()).toBe(false);
    const other = fake().gl, was = other.drawElements; await leanByAddress('?messen&sammeln'); solidContext(canvasOf(other)); expect(other.drawElements).not.toBe(was); expect(leanOn()).toBe(true); strip(other); lane.fit = null; lane.ctx = null; expect(leanOn()).toBe(false);
  });
  it('fällt je Programm auf den ursprünglichen Text zurück und nennt es, die anderen bleiben gesammelt', () => {
    const { gl, src, take } = fake(), say = vi.spyOn(console, 'error').mockImplementation(() => {}); failed.clear(); fit(gl); const bad = program(gl, 'B', '\n#define SHADER_NAME Nebel\n// kaputt'), good = program(gl, 'G'); src.length = 0;
    expect(gl.getProgramParameter(bad, gl.LINK_STATUS)).toBe(true); expect(src).toEqual([VERT, FRAG + '\n#define SHADER_NAME Nebel\n// kaputt']); expect([...failed]).toEqual(['Nebel']); expect(say).toHaveBeenCalledTimes(1); expect(gl.getActiveUniform(bad, 0)!.name).toBe('map');
    src.length = 0; gl.getUniformLocation(good, 'uTint'); expect(src).toEqual([]); gl.useProgram(good); gl.uniform1f(gl.getUniformLocation(good, 'uAmp'), 2); gl.drawElements(4, 3, 5123, 0); expect(take().filter((s) => s === 'Festwerte')).toHaveLength(1); gl.useProgram(bad); gl.drawElements(4, 3, 5123, 0); expect(take()).not.toContain('Festwerte'); strip(gl); failed.clear(); say.mockRestore();
  });
  it('wechselt den Weg mit dem Kontext: abgeben, umbauen, zurückholen, und lässt danach nichts Altes stehen', async () => {
    /* echte Aufrufe liegen wie im Browser an der Vorlage */ const base = fake().gl, on: Record<string, (() => void)[]> = {}, order: string[] = []; let gone = false; const others = heard.size, canvas = { addEventListener: (n: string, f: () => void) => (on[n] ??= []).push(f) }, fire = (n: string) => setTimeout(() => { for (const f of (on[n] ?? []).splice(0)) f(); });
    const gl = Object.create(Object.assign(base, { canvas, isContextLost: () => gone, getExtension: (n: string) => (n === 'WEBGL_lose_context' ? { loseContext: () => { gone = true; order.push('ab'); fire('webglcontextlost'); }, restoreContext: () => { gone = false; order.push(Object.keys(gl).includes('useProgram') ? 'zurück, gesammelt' : 'zurück, einzeln'); fire('webglcontextrestored'); } } : null) })) as WebGL2RenderingContext;
    lane.ctx = gl; gl.blitFramebuffer = () => {}; expect(await takeWay(true)).toBe(true); expect(leanOn()).toBe(true); expect(await takeWay(false)).toBe(true); expect(Object.keys(gl)).toEqual([]); expect(leanOn()).toBe(false); expect(order).toEqual(['ab', 'zurück, gesammelt', 'ab', 'zurück, einzeln']); expect(heard.size, 'eigene Zuhörer abgemeldet').toBe(others);
    gone = true; expect(await takeWay(true)).toBe(false); lane.ctx = null; expect(await takeWay(true)).toBe(false);
  });
});
