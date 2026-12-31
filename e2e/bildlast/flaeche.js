/**
 * Gerechnete Bildfläche je Shader, 1 = einmal das ganze Bild (siehe ../bildlast.mjs, `--flaeche`). Läuft vor dem Spiel und nach zaehler.js: Jeder Shader bekommt einen Schalter, der statt der Farbe eine Zahl ausgibt.
 * Deckendes ohne `discard` zählt nur, wo es am Ende zu sehen ist: Apples Chips sortieren Verdecktes vorher aus. Alles mit `discard` und alles Durchscheinende zählt an jedem Bildpunkt, der die Tiefe besteht, auch wenn der Shader ihn danach verwirft.
 * Ränder der Kantenglättung gehen anteilig ein.
 */
(() => {
  const P = WebGL2RenderingContext.prototype, source = P.shaderSource, link = P.linkProgram, use = P.useProgram, info = new Map(), texts = new WeakMap(), parts = new WeakMap(), attach = P.attachShader; let prog = null, on = false, gl = null, out = null, blend = false, pass = null, scratch = null, frame = null;
  P.shaderSource = function (s, t) { texts.set(s, t); const m = [...t.matchAll(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/g)].at(-1); if (m && /out\s+(?:highp|mediump|lowp)?\s*vec4\s+pc_fragColor/.test(t)) t = `${t.slice(0, m.index)}uniform highp vec4 uZaehl; void main(){ if(uZaehl.w>0.){ pc_fragColor=uZaehl; return; } ${t.slice(m.index + m[0].length)}`; return source.call(this, s, t); };
  P.attachShader = function (p, s) { parts.set(p, [...(parts.get(p) ?? []), s]); return attach.call(this, p, s); }; P.linkProgram = function (p) { info.set(p, { n: info.size, cut: null }); return link.call(this, p); }; P.useProgram = function (p) { prog = p; return use.call(this, p); };
  for (const [k, v] of [['enable', true], ['disable', false]]) { const f = P[k]; P[k] = function (c) { if (c === 0xbe2) blend = v; return f.call(this, c); }; }
  const bind = P.bindFramebuffer, bound = { draw: null, read: null }; P.bindFramebuffer = function (t, f) { if (t !== 0x8ca8) bound.draw = f; if (t !== 0x8ca9) bound.read = f; return bind.call(this, t, f); };
  const blit = P.blitFramebuffer;
  /** Summe der ersten beiden Kanäle des laufenden Ziels: Nummern (deckend) oder Deckung (durchscheinend) */
  const read = () => {
    const [w, h] = [pass.w, pass.h], keep = { ...bound }, cut = gl.isEnabled(0xc11); if (!scratch) { scratch = gl.createFramebuffer(); const r = gl.createRenderbuffer(), was = gl.getParameter(0x8ca7); gl.bindRenderbuffer(0x8d41, r); gl.renderbufferStorage(0x8d41, 0x881a, w, h); gl.bindRenderbuffer(0x8d41, was); bind.call(gl, 0x8d40, scratch); gl.framebufferRenderbuffer(0x8d40, 0x8ce0, 0x8d41, r); }
    bind.call(gl, 0x8ca8, keep.draw); bind.call(gl, 0x8ca9, scratch); if (cut) gl.disable(0xc11); blit.call(gl, 0, 0, w, h, 0, 0, w, h, 0x4000, 0x2600); bind.call(gl, 0x8d40, scratch); const d = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, 0x1908, 0x1406, d); bind.call(gl, 0x8ca8, keep.read); bind.call(gl, 0x8ca9, keep.draw); if (cut) gl.enable(0xc11); return d;
  };
  const note = (p, kind, area) => { const i = info.get(p), k = `${i.n}/${kind}`, e = (out[k] ??= { nr: i.n, art: kind, flaeche: 0, aufrufe: 0 }); e.flaeche += area; e.aufrufe++; };
  /** was bis hierher deckend stehen blieb */ const settle = () => { if (!pass || pass.done) return; pass.done = true; const d = read(), n = new Map(); for (let i = 0; i < d.length; i += 4) { const k = Math.round(d[i]); n.set(k, (n.get(k) ?? 0) + 1); } for (const [k, c] of n) { const p = pass.solid.get(k); if (p) note(p, 'deckend', c / (pass.w * pass.h)); } };
  const cuts = (p) => { const i = info.get(p); return (i.cut ??= window.__schnitt?.(p) ?? false); };
  const draw = (self, go) => {
    if (!on || !frame || bound.draw !== frame || !prog) return go(); gl = self; const at = self.getUniformLocation(prog, 'uZaehl'); if (!at) return go(); const mask = self.getParameter(0xc23); if (!mask[0]) return go(); /* zeichnet keine Farbe */
    const thin = blend || cuts(prog); if (!thin) { const id = info.get(prog).n + 1; pass.solid.set(id, prog); self.uniform4f(at, id, 0, 0, 1); go(); self.uniform4f(at, 0, 0, 0, 0); return; }
    const mixed = blend; settle(); const f = ['0x80c9', '0x80c8', '0x80cb', '0x80ca'].map((x) => self.getParameter(+x)), e = [self.getParameter(0x8009), self.getParameter(0x883d)], depth = self.getParameter(0xb72), hue = self.getParameter(0xc22); self.clearColor(0, 0, 0, 0); const cut = self.isEnabled(0xc11); if (cut) self.disable(0xc11); P.clear.call(self, 0x4000); if (cut) self.enable(0xc11); self.clearColor(...hue);
    self.enable(0xbe2); self.blendFunc(1, 1); self.blendEquation(0x8006); self.depthMask(false); self.uniform4f(at, 0, 1, 0, 1); go(); self.uniform4f(at, 0, 0, 0, 0); self.depthMask(depth); const d = read(); let s = 0; for (let i = 1; i < d.length; i += 4) s += d[i]; note(prog, mixed ? 'durchscheinend' : 'discard', s / (pass.w * pass.h));
    self.blendFuncSeparate(...f); self.blendEquationSeparate(...e); if (!mixed) { self.disable(0xbe2); self.uniform4f(at, info.get(prog).n + 1, 0, 0, 1); go(); self.uniform4f(at, 0, 0, 0, 0); } /* die Tiefe schreibt erst dieser Aufruf */
  };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const f = P[k]; P[k] = function (...a) { draw(this, () => f.apply(this, a)); }; }
  const ext = P.getExtension, seen = new WeakSet(); P.getExtension = function (n) { const e = ext.call(this, n), self = this; if (e && n === 'WEBGL_multi_draw' && !seen.has(e)) { seen.add(e); for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) { const f = e[k]; if (f) e[k] = (...a) => draw(self, () => f.apply(e, a)); } } return e; };
  /** `target`: Bildpuffer der Szene, `w`,`h` seine Größe; danach zeichnet `work` ein Bild */
  window.__flaeche = (target, w, h, work) => { out = {}; frame = target; pass = { w, h, solid: new Map(), done: false }; on = true; try { work(); if (!pass.done) { bind.call(gl, 0x8d40, target); settle(); } } finally { on = false; } return Object.values(out).map((e) => ({ ...e, flaeche: +e.flaeche.toFixed(4) })); };
})();
