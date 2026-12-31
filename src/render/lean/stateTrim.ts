/**
 * Zustände erst beim Zeichnen setzen, und nur, was dann anders ist als zuletzt. Three.js bindet jede Textur auf den Platz, der im jeweiligen Programm an der Reihe ist: Dieselbe Nebelkarte wandert je Bild ein
 * Dutzend Mal um. Nach jedem Durchgang und jedem Hochladen löst es Bindungen, die gleich darauf wiederkommen, und es setzt Ausschnitte, die niemand beachtet.
 *
 * Hier behält jede Textur ihren Platz, solange welche frei sind, und das Programm erfährt einmal, wo sie liegt. Netz, Schalter und Ausschnitt gehen unmittelbar vor dem Zeichnen oder Löschen hinüber.
 * Gezeichnet wird in derselben Reihenfolge mit denselben Werten.
 */
const INDEX = 0x8893;
/** So viele Plätze hat jedes Gerät mit WebGL 2 über beide Stufen */ const UNITS = 32, /** Nach so vielen Programmwechseln (rund sechs Bilder) zählt früherer Gebrauch halb */ FADE = 256;
/** Art der Textur je Ziel und je Kennung im Schattierer */
const TARGETS = [0x0de1, 0x8513, 0x806f, 0x8c1a], kindOf = (target: number) => (target === 0x0de1 ? 0 : target === 0x806f ? 2 : target === 0x8c1a ? 3 : 1 /* Würfel samt seinen Seiten */);
const SAMPLERS: Record<number, number> = { 0x8b5e: 0, 0x8b62: 0, 0x8dca: 0, 0x8dd2: 0, 0x8b60: 1, 0x8dc5: 1, 0x8dcc: 1, 0x8dd4: 1, 0x8b5f: 2, 0x8dcb: 2, 0x8dd3: 2, 0x8dc1: 3, 0x8dc4: 3, 0x8dcf: 3, 0x8dd7: 3 };
/** Steht für die Stelle einer Textur (oder Liste) im Programm; `slots` sind die Plätze, die Three.js vergibt, `units` die wirklichen */
class Sampler { readonly slots: Int32Array; readonly units: Int32Array; constructor(readonly door: WebGLUniformLocation, readonly kind: number, readonly n: number) { this.slots = new Int32Array(n); this.units = new Int32Array(n); } }
interface Desk { list: Sampler[]; found: Map<string, Sampler>; types: Map<string, { kind: number; n: number }> | null; /** Stand, für den alles sitzt */ seen: number }

type Any = (...a: never[]) => unknown;
/** Nach einem Kontextverlust beginnt die Grafikkarte von vorn. Am Fenster und in der Einfangphase, damit es vor Three.js geschieht, das sich im selben Ereignis neu einrichtet. Gibt das Abmelden zurück */
export function onRestored(ctx: WebGL2RenderingContext, reset: () => void): () => void {
  const on = (e: Event) => { if (e.target === ctx.canvas) reset(); }; globalThis.addEventListener?.('webglcontextrestored', on, true); return () => globalThis.removeEventListener?.('webglcontextrestored', on, true);
}
/** Einmal je Kontext, bevor Three.js ihn benutzt. Gibt zurück, was ihn wirkungslos macht (way.ts) */
export function trimState(ctx: WebGL2RenderingContext) {
  /** ungebunden: je Art ein eigener Platz, sonst teilten sich zwei Arten einen */ const NONE = TARGETS.map(() => ({})), desks = new WeakMap<WebGLProgram, Desk>(), params = new WeakMap<object, Map<number, number>>();
  let desk: Desk | null = null, slot = 0, unit = 0, state = 0, turn = 0; const want: object[] = [], units: (object | null)[] = [], stamp = new Float64Array(UNITS), uses = new Uint32Array(UNITS), where = new Map<object, number>();
  let mesh: WebGLVertexArrayObject | null = null, meshUp: WebGLVertexArrayObject | null = null; const caps = new Map<number, boolean>(), capsUp = new Map<number, boolean>(), box = new Int32Array(4); const turned: number[] = []; let boxNew = false;
  const reset = () => { desk = null; slot = unit = 0; state++; want.length = 0; units.fill(null, 0, UNITS); stamp.fill(-1); uses.fill(0); where.clear(); mesh = meshUp = null; caps.clear(); capsUp.clear(); turned.length = 0; boxNew = false; }; units.length = UNITS; reset();
  const stop = onRestored(ctx, reset);

  // ---- Texturen
  const { activeTexture, bindTexture, deleteTexture, uniform1i, uniform1iv, getActiveUniform, getUniformLocation, getProgramParameter, useProgram } = ctx;
  const focus = (u: number) => { if (u !== unit) { unit = u; activeTexture.call(ctx, ctx.TEXTURE0 + u); } }, wanted = (s: number, kind: number) => want[s * 4 + kind] ?? NONE[kind]!;
  /**
   * Platz einer Textur; hat sie keinen, weicht die am seltensten gebrauchte, bei Gleichstand die am längsten ungenutzte. Nur nach der Zeit zu gehen, wäre das Schlechteste: Ein Bild braucht mehr Texturen, als es
   * Plätze gibt, und immer in derselben Folge, also träfe es jedes Mal genau die nächste. So teilen sich wenige Plätze, was übrig ist, und alles andere bleibt liegen.
   */
  const seat = (t: object, kind: number): number => {
    let u = where.get(t); if (u === undefined) { u = -1; for (let i = 0; i < UNITS; i++) if (stamp[i]! < turn && (u < 0 || uses[i]! < uses[u]! || (uses[i] === uses[u] && stamp[i]! < stamp[u]!))) u = i; uses[u] = 0; const old = units[u]; if (old) { where.delete(old); state++; } focus(u); bindTexture.call(ctx, TARGETS[kind]!, t === NONE[kind] ? null : (t as WebGLTexture)); units[u] = t; where.set(t, u); } stamp[u] = turn; return u;
  };
  ctx.activeTexture = (t) => { slot = t - ctx.TEXTURE0; };
  ctx.bindTexture = (target, t) => { const k = kindOf(target), i = slot * 4 + k, to = t ?? NONE[k]!; if ((want[i] ?? NONE[k]) !== to) { want[i] = to; state++; } };
  ctx.deleteTexture = (t) => { if (t) { const u = where.get(t); if (u !== undefined) { where.delete(t); units[u] = null; stamp[u] = -1; uses[u] = 0; } for (let i = 0; i < want.length; i++) if (want[i] === t) want[i] = NONE[i & 3]!; state++; } deleteTexture.call(ctx, t); };
  /** Texturen des Programms auf ihre Plätze */
  const settle = (d: Desk) => {
    if (++turn % FADE === 0) for (let i = 0; i < UNITS; i++) uses[i]! >>= 1; const { list } = d; let all = true;
    for (const s of list) for (let i = 0; i < s.n; i++) { const t = want[s.slots[i]! * 4 + s.kind] ?? NONE[s.kind]!, was = s.units[i]!, u = units[was] === t ? was : where.get(t); if (u !== was) all = false; if (u !== undefined) { stamp[u] = turn; uses[u]!++; } } // meist liegt jede, wo sie lag. Erst merken, dann verdrängen
    d.seen = state; if (all) return;
    for (const s of list) { let moved = false; for (let i = 0; i < s.n; i++) { const u = seat(wanted(s.slots[i]!, s.kind), s.kind); if (s.units[i] !== u) { s.units[i] = u; moved = true; } } if (moved) { if (s.n === 1) uniform1i.call(ctx, s.door, s.units[0]!); else uniform1iv.call(ctx, s.door, s.units); } } d.seen = state;
  };
  // Alles, was die gerade gebundene Textur meint, braucht sie auf dem wirklichen Platz
  for (const k of ['texImage2D', 'texImage3D', 'texSubImage2D', 'texSubImage3D', 'texStorage2D', 'texStorage3D', 'compressedTexImage2D', 'compressedTexImage3D', 'compressedTexSubImage2D', 'compressedTexSubImage3D', 'copyTexImage2D', 'copyTexSubImage2D', 'copyTexSubImage3D', 'generateMipmap', 'texParameterf', 'getTexParameter'] as const) {
    const f = ctx[k] as unknown as Any; if (typeof f !== 'function') continue; ctx[k] = ((target: number, ...a: never[]) => { const kind = kindOf(target); turn++; focus(seat(wanted(slot, kind), kind)); return f.call(ctx, target as never, ...a); }) as never;
  }
  /** Three.js wiederholt sie bei jedem Hochladen; sie hängen an der Textur */ const { texParameteri } = ctx;
  ctx.texParameteri = (target, k, v) => { const kind = kindOf(target), t = wanted(slot, kind); let had = params.get(t); if (!had) params.set(t, (had = new Map())); if (had.get(k) === v) return; had.set(k, v); turn++; focus(seat(t, kind)); texParameteri.call(ctx, target, k, v); };

  // Three.js fragt nach jedem Festwert und dann nach seiner Stelle: Texturen bekommen unsere
  const deskOf = (p: WebGLProgram) => { let d = desks.get(p); if (!d) desks.set(p, (d = { list: [], found: new Map(), types: null, seen: -1 })); return d; };
  /** Festwerte je Programm, nur einmal erfragt */ const actives = new WeakMap<WebGLProgram, WebGLActiveInfo[]>();
  const activeOf = (p: WebGLProgram) => { let l = actives.get(p); if (!l) { l = []; for (let i = 0, n = getProgramParameter.call(ctx, p, ctx.ACTIVE_UNIFORMS) as number; i < n; i++) { const u = getActiveUniform.call(ctx, p, i); if (u) l.push(u); } actives.set(p, l); } return l; };
  ctx.getProgramParameter = (p: WebGLProgram, k: number) => (k === ctx.ACTIVE_UNIFORMS ? activeOf(p).length : getProgramParameter.call(ctx, p, k)); ctx.getActiveUniform = (p, i) => activeOf(p)[i] ?? null;
  const typesOf = (p: WebGLProgram, d: Desk) => { if (!d.types) { d.types = new Map(); for (const u of activeOf(p)) { const kind = SAMPLERS[u.type]; if (kind !== undefined) d.types.set(u.name, { kind, n: u.size }); } } return d.types; };
  ctx.getUniformLocation = (p, name) => { const d = deskOf(p), had = d.found.get(name); if (had) return had; const door = getUniformLocation.call(ctx, p, name), t = door && typesOf(p, d).get(name); if (!t) return door; const s = new Sampler(door, t.kind, t.n); d.list.push(s); d.found.set(name, s); d.seen = -1; return s; };
  ctx.uniform1i = (l, x) => { if (l instanceof Sampler) { if (l.slots[0] !== x) { l.slots[0] = x; if (desk) desk.seen = -1; } } else uniform1i.call(ctx, l, x); };
  ctx.uniform1iv = ((l: WebGLUniformLocation | null, v: Int32List, ...more: number[]) => { if (l instanceof Sampler) { for (let i = 0; i < l.n; i++) l.slots[i] = v[i]!; if (desk) desk.seen = -1; } else (uniform1iv as Any).call(ctx, ...([l, v, ...more] as never[])); }) as never;
  ctx.useProgram = (p) => { desk = p ? deskOf(p) : null; useProgram.call(ctx, p); };

  // ---- Netz
  const { bindVertexArray, deleteVertexArray } = ctx, spread = () => { if (mesh !== meshUp) { meshUp = mesh; bindVertexArray.call(ctx, mesh); } };
  ctx.bindVertexArray = (v) => { mesh = v; }; ctx.deleteVertexArray = (v) => { if (v) { if (mesh === v) mesh = null; if (meshUp === v) meshUp = null; } deleteVertexArray.call(ctx, v); };
  /** Was in das gebundene Netz schreibt */ const into = (k: string, only?: number) => { const o = ctx as unknown as Record<string, Any>, f = o[k]; if (typeof f === 'function') o[k] = (...a) => { if (only === undefined || a[0] === only) spread(); return f.apply(ctx, a); }; };
  for (const k of ['enableVertexAttribArray', 'disableVertexAttribArray', 'vertexAttribPointer', 'vertexAttribIPointer', 'vertexAttribDivisor']) into(k); for (const k of ['bufferData', 'bufferSubData']) into(k, INDEX); const { bindBuffer } = ctx; ctx.bindBuffer = (t, b) => { if (t === INDEX) spread(); bindBuffer.call(ctx, t, b); };

  // ---- Schalter und Ausschnitt
  const { enable, disable, scissor } = ctx, flip = (c: number, v: boolean) => { if (caps.get(c) !== v) { caps.set(c, v); turned.push(c); } };
  ctx.enable = (c) => flip(c, true); ctx.disable = (c) => flip(c, false); ctx.scissor = (x, y, w, h) => { if (boxNew || box[0] !== x || box[1] !== y || box[2] !== w || box[3] !== h) { box[0] = x; box[1] = y; box[2] = w; box[3] = h; boxNew = true; } };
  const set = () => { if (turned.length) { for (let i = 0; i < turned.length; i++) { const c = turned[i]!, v = caps.get(c)!; if (capsUp.get(c) !== v) { capsUp.set(c, v); (v ? enable : disable).call(ctx, c); } } turned.length = 0; } if (boxNew && caps.get(0x0c11 /* Ausschnitt gilt */)) { boxNew = false; scissor.call(ctx, box[0]!, box[1]!, box[2]!, box[3]!); } };

  // ---- Zeichnen
  const ready = () => { if (desk && desk.seen !== state) settle(desk); spread(); set(); }, before = (o: object, k: string, first: () => void) => ahead(o as Record<string, Any>, k, first);
  for (const k of DRAWS) before(ctx, k, ready); for (const k of ['clear', 'clearBufferfv', 'clearBufferiv', 'clearBufferuiv', 'clearBufferfi', 'blitFramebuffer']) before(ctx, k, set); withMultiDraw(ctx, (e, k) => before(e, k, ready));
  return () => { stop(); reset(); };
}
/** `first` vor jedem Aufruf. Bis sechs Angaben ohne Feld dazwischen, überzählige beachtet WebGL nicht */
export function ahead(o: Record<string, Any>, k: string, first: () => void) {
  const f = o[k]; if (typeof f !== 'function') return; if (f.length > 6 || k.startsWith('multi') || k.startsWith('blit')) o[k] = (...a) => { first(); return f.apply(o, a); }; else o[k] = (a, b, c, d, e, g) => { first(); f.call(o, a, b, c, d, e, g); };
}
export const DRAWS = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'] as const;
/** Die Mehrfachaufrufe sitzen in einer Erweiterung, die der Kontext immer als dasselbe Ding herausgibt */
export function withMultiDraw(ctx: WebGL2RenderingContext, each: (ext: object, name: string) => void) {
  const seen = new WeakSet<object>(), get = ctx.getExtension as Any;
  ctx.getExtension = ((name: string) => { const e = get.call(ctx, name as never) as object | null; if (e && name === 'WEBGL_multi_draw' && !seen.has(e)) { seen.add(e); for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) each(e, k); } return e; }) as never;
}
