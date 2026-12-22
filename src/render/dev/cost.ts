/** Kostenaufschlüsselung der Entwicklungsseite: wer zeichnet wie viel, was wird während des Spiels übersetzt oder hochgeladen. Zählt Arbeit, keine Bildraten. */
import * as THREE from 'three';
import type { RenderApi } from '../../contracts/app';

interface Row { calls: number; tris: number; ms: number }
type Any = Record<string, any>;
/** Hängt sich an Renderer und GL-Kontext; `take()` liefert den Stand je Bild und setzt zurück, `stop()` nimmt alles zurück. */
export function watchCost(r: RenderApi, /** jeden Aufruf abwarten und stoppen: Rechenaufwand der Shader im Softwarerenderer, taugt nur als Verhältnis */ timed = false) {
  const gl = (r as unknown as { gl: THREE.WebGLRenderer }).gl, ctx = gl.getContext() as unknown as Any, rows = new Map<string, Row>(), late: string[] = [], up = { buffers: 0, bufferKb: 0, textures: 0, links: 0, sub: 0, subKb: 0, uniforms: 0, binds: 0 }; let frames = 0;
  const undo: (() => void)[] = [], wrap = (o: Any, k: string, before: (...a: any[]) => void) => { const own = Object.hasOwn(o, k), f = o[k]; o[k] = function (this: unknown, ...a: unknown[]) { before(...a); return f.apply(this, a); }; undo.push(() => { if (own) o[k] = f; else delete o[k]; }); };
  const bytes = (d: any) => (typeof d === 'number' ? d : d?.byteLength ?? 0);
  wrap(ctx, 'bufferData', (_t, d) => { up.buffers++; up.bufferKb += bytes(d) / 1024; }); wrap(ctx, 'bufferSubData', (_t, _o, d, _s, n) => { up.sub++; up.subKb += (n ? n * (d.BYTES_PER_ELEMENT ?? 1) : bytes(d)) / 1024; }); for (const k of ['texImage2D', 'texStorage2D', 'texSubImage2D']) wrap(ctx, k, () => up.textures++); wrap(ctx, 'linkProgram', () => up.links++); wrap(ctx, 'useProgram', () => up.binds++);
  for (const k of ['uniform1f', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1i', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv', 'uniformMatrix3fv', 'uniformMatrix4fv']) wrap(ctx, k, () => up.uniforms++);
  const one = new Uint8Array(4), /** Lesen aus dem Bildpuffer wartet wirklich, `finish` nicht */ wait = () => { const b = ctx.getParameter(ctx.READ_FRAMEBUFFER_BINDING); ctx.bindFramebuffer(ctx.READ_FRAMEBUFFER, null); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, one); ctx.bindFramebuffer(ctx.READ_FRAMEBUFFER, b); };
  const G = gl as unknown as Any, draw = G.renderBufferDirect, name = (o: Any, m: Any) => { let p: Any | null = o; while (p && !p.userData?.part && !p.name) p = p.parent; return `${o.type}${p ? ` ${p.userData?.part ?? p.name}` : ''} · ${m.type}${m.name ? ` ${m.name}` : ''} ${m.isShaderMaterial ? `#${m.fragmentShader.length}` : m.customProgramCacheKey?.().slice(0, 28) ?? ''}${m.transparent ? ' ~' : ''}`; };
  G.renderBufferDirect = (cam: Any, scene: Any, geo: Any, mat: Any, obj: Any, group: Any) => {
    if (timed) wait(); const t0 = performance.now(), i = gl.info.render, c = i.calls, t = i.triangles, n = gl.info.programs?.length ?? 0; draw.call(gl, cam, scene, geo, mat, obj, group); if (timed) wait(); const dt = performance.now() - t0, key = `${mat.isMeshDepthMaterial ? 'SCHATTEN ' : ''}${name(obj, mat)}`; let q = rows.get(key); if (!q) rows.set(key, (q = { calls: 0, tris: 0, ms: 0 })); q.calls += i.calls - c; q.tris += i.triangles - t; q.ms += dt;
    if ((gl.info.programs?.length ?? 0) > n) late.push(`Bild ${frames}: ${key}`);
  };
  return {
    late, frame() { frames++; },
    /** nach Dreiecken sortiert, Mittel je Bild */ take(top = 24) { const n = Math.max(1, frames), all = [...rows].map(([k, v]) => [k, +(v.calls / n).toFixed(1), Math.round(v.tris / n), +(v.ms / n).toFixed(2)] as const).sort((a, b) => (timed ? b[3] - a[3] : b[2] - a[2])), shadow = all.filter(([k]) => k.startsWith('SCHATTEN')); const out = { frames, calls: +all.reduce((s, q) => s + q[1], 0).toFixed(1), tris: all.reduce((s, q) => s + q[2], 0), shadowCalls: +shadow.reduce((s, q) => s + q[1], 0).toFixed(1), shadowTris: shadow.reduce((s, q) => s + q[2], 0), up: Object.fromEntries(Object.entries(up).map(([k, v]) => [k, +(v / n).toFixed(2)])), rows: all.slice(0, top).map((q) => q.join(' | ')), late: [...late] }; rows.clear(); frames = 0; for (const k in up) (up as Any)[k] = 0; return out; },
    stop() { for (const f of undo) f(); G.renderBufferDirect = draw; },
  };
}
