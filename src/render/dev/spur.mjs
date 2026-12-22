/**
 * Spur der Grafikschnittstelle: hängt sich vor dem Laden der Seite an WebGL2 und schreibt mit, was ein Bild aufhalten kann. Für stocker.mjs und e2e/ruckler.mjs.
 * Seite: await page.addInitScript(spur, { draw: false }). Danach window.__spur: `frame` und `label` setzt der Ablauf, `list` sammelt die Funde.
 * Arten: programm (Übersetzen), geloescht, zeichenzustand (Safari baut je Programm × Attributlage × Mischung × Zielformat einen eigenen Zustand, erst dabei entsteht
 * der Maschinencode), geometrie (neuer Puffer), puffer (erneuter Upload über 64 KB), textur (neu), texturdaten (über 64 KB), ziel (Bildpuffer angelegt), warten (Abfrage über 2 ms).
 */
export const spur = (/** @type {{ draw?: boolean }} */ o = {}) => {
  const P = WebGL2RenderingContext.prototype, G = WebGL2RenderingContext, BIG = 65536;
  const S = (window.__spur = { frame: 0, label: 'Laden', list: [], on: true, draw: o.draw !== false, /** aktueller Zeichenaufruf, setzt der Ablauf */ who: null, count: { draws: 0, uploads: 0, kb: 0 }, /** Inhalt → Zeile der Fundliste, zum Benennen */ keep: true });
  const add = (kind, x = {}) => { if (S.on) S.list.push({ kind, frame: S.frame, label: S.label, who: S.who, stack: new Error().stack.split('\n').slice(3, 12).map((l) => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\//, '(').replace(/\?[^:)]*/, '')).filter((l) => !/deps\/|node_modules|<anonymous>|stockplan/.test(l)).slice(0, 3), ...x }); };
  const wrap = (k, f) => { const g = P[k]; if (g) P[k] = function (...a) { return f.call(this, g, a); }; };
  const src = new WeakMap(), prog = new WeakMap(), ids = new WeakMap(); let n = 0; const id = (v) => { if (!v) return 0; let i = ids.get(v); if (!i) ids.set(v, (i = ++n)); return i; };
  // ---- Programme
  wrap('shaderSource', function (g, a) { src.set(a[0], a[1]); return g.apply(this, a); });
  wrap('attachShader', function (g, a) { let p = prog.get(a[0]); if (!p) prog.set(a[0], (p = { name: '?', len: 0, attr: null, seen: new Map() })); const s = src.get(a[1]) ?? '', m = /#define SHADER_NAME (\S+)/.exec(s); if (m) p.name = m[1]; p.len += s.length; p.defs = (p.defs ?? '') + [...s.slice(0, 6000).matchAll(/^#define ((?:USE|DOUBLE|FLIP|ALPHA|DEPTH|NUM|SHADOWMAP|STRIP|BILL)\w*(?: [\w.]+)?)$/gm)].map((x) => x[1]).join(' '); p.text = (p.text ?? '') + s; return g.apply(this, a); });
  wrap('linkProgram', function (g, a) { const p = prog.get(a[0]); add('programm', { name: p?.name, len: p?.len, id: id(a[0]), text: p?.text, defs: p?.defs }); return g.apply(this, a); });
  wrap('deleteProgram', function (g, a) { if (a[0]) add('geloescht', { name: prog.get(a[0])?.name, len: prog.get(a[0])?.len, id: id(a[0]) }); return g.apply(this, a); });
  // ---- Puffer
  const bound = new Map(), known = new WeakSet(), size = (d, off = 0, len = 0) => (typeof d === 'number' ? d : !d ? 0 : len ? len * (d.BYTES_PER_ELEMENT ?? 1) : (d.byteLength ?? 0) - off * (d.BYTES_PER_ELEMENT ?? 1));
  let vao = null; const vaos = new WeakMap(), none = { at: new Map(), v: 0, key: '' }, lay = () => { if (!vao) return none; let q = vaos.get(vao); if (!q) vaos.set(vao, (q = { at: new Map(), v: 0, key: '' })); return q; };
  wrap('bindBuffer', function (g, a) { bound.set(a[0], a[1]); return g.apply(this, a); });
  wrap('bufferData', function (g, a) { const b = bound.get(a[0]), bytes = size(a[1], a[3], a[4]), fresh = b && !known.has(b); if (b) known.add(b); S.count.uploads++; S.count.kb += bytes / 1024; if (fresh) add('geometrie', { bytes, data: a[1] }); else if (bytes > BIG) add('puffer', { bytes, data: a[1] }); return g.apply(this, a); });
  wrap('bufferSubData', function (g, a) { const bytes = size(a[2], a[3], a[4]); S.count.uploads++; S.count.kb += bytes / 1024; if (bytes > BIG) add('puffer', { bytes, data: a[2] }); return g.apply(this, a); });
  // ---- Attributlage
  wrap('bindVertexArray', function (g, a) { vao = a[0]; return g.apply(this, a); });
  const at = (i) => { const q = lay(); let e = q.at.get(i); if (!e) q.at.set(i, (e = { on: false, f: '', d: 0 })); q.v++; q.key = ''; return e; };
  wrap('enableVertexAttribArray', function (g, a) { at(a[0]).on = true; return g.apply(this, a); }); wrap('disableVertexAttribArray', function (g, a) { at(a[0]).on = false; return g.apply(this, a); });
  wrap('vertexAttribPointer', function (g, a) { at(a[0]).f = `${a[1]}x${a[2]}${a[3] ? 'n' : ''}/${a[4]}+${a[4] ? a[5] % a[4] : 0}`; return g.apply(this, a); }); wrap('vertexAttribIPointer', function (g, a) { at(a[0]).f = `${a[1]}xi${a[2]}/${a[3]}+${a[3] ? a[4] % a[3] : 0}`; return g.apply(this, a); }); wrap('vertexAttribDivisor', function (g, a) { at(a[0]).d = a[1]; return g.apply(this, a); });
  // ---- Texturen und Ziele
  const tex = new Map(), texOf = new WeakMap(); let unit = 0; wrap('activeTexture', function (g, a) { unit = a[0]; return g.apply(this, a); }); wrap('bindTexture', function (g, a) { tex.set(`${unit}:${a[0]}`, a[1]); return g.apply(this, a); });
  const now = (t) => tex.get(`${unit}:${t >= G.TEXTURE_CUBE_MAP_POSITIVE_X && t <= G.TEXTURE_CUBE_MAP_NEGATIVE_Z ? G.TEXTURE_CUBE_MAP : t}`), pix = (d, w, h) => (d?.byteLength ?? (d && (d.width || d.videoWidth) ? (d.width ?? d.videoWidth) * (d.height ?? d.videoHeight) * 4 : w && h ? w * h * 4 : 0));
  const made = (t, fmt, w, h, data) => { const q = now(t); if (!q) return; const old = texOf.get(q); texOf.set(q, { fmt, w, h }); if (!old || old.w !== w || old.h !== h) add('textur', { size: `${w}x${h}`, data }); };
  wrap('texStorage2D', function (g, a) { made(a[0], a[2], a[3], a[4]); return g.apply(this, a); }); wrap('texStorage3D', function (g, a) { made(a[0], a[2], a[3], a[4]); return g.apply(this, a); });
  wrap('texImage2D', function (g, a) { if (a.length > 6) made(a[0], a[2], a[3], a[4], a[8]); else made(a[0], a[2], a[5]?.width, a[5]?.height, a[5]); return g.apply(this, a); }); wrap('texImage3D', function (g, a) { made(a[0], a[2], a[3], a[4], a[9]); return g.apply(this, a); });
  wrap('texSubImage2D', function (g, a) { const d = a.length > 7 ? a[8] : a[6], b = a.length > 7 ? pix(d, a[4], a[5]) : pix(d); S.count.uploads++; S.count.kb += b / 1024; if (b > BIG) add('texturdaten', { bytes: b, data: d }); return g.apply(this, a); });
  wrap('texSubImage3D', function (g, a) { const b = pix(a[10], a[5], a[6]); S.count.uploads++; S.count.kb += b / 1024; if (b > BIG) add('texturdaten', { bytes: b, data: a[10] }); return g.apply(this, a); });
  let rb = null; const rbs = new WeakMap(), fbs = new WeakMap(); let fb = null; wrap('bindRenderbuffer', function (g, a) { rb = a[1]; return g.apply(this, a); });
  wrap('renderbufferStorage', function (g, a) { if (rb) rbs.set(rb, `${a[1]}x1`); add('ziel', { size: `${a[2]}x${a[3]}` }); return g.apply(this, a); }); wrap('renderbufferStorageMultisample', function (g, a) { if (rb) rbs.set(rb, `${a[2]}x${a[1]}`); add('ziel', { size: `${a[3]}x${a[4]} ×${a[1]}` }); return g.apply(this, a); });
  const fbo = () => { let f = fbs.get(fb); if (!f) fbs.set(fb, (f = new Map())); return f; }; let dirty = true; wrap('bindFramebuffer', function (g, a) { if (a[0] !== G.READ_FRAMEBUFFER) { fb = a[1]; dirty = true; } return g.apply(this, a); });
  wrap('framebufferTexture2D', function (g, a) { if (fb && a[0] !== G.READ_FRAMEBUFFER) { fbo().set(a[1], a[3] ? () => `${texOf.get(a[3])?.fmt}` : null); dirty = true; } return g.apply(this, a); }); wrap('framebufferTextureLayer', function (g, a) { if (fb) { fbo().set(a[1], a[2] ? () => `${texOf.get(a[2])?.fmt}` : null); dirty = true; } return g.apply(this, a); });
  wrap('framebufferRenderbuffer', function (g, a) { if (fb && a[0] !== G.READ_FRAMEBUFFER) { const r = a[3]; fbo().set(a[1], r ? () => rbs.get(r) : null); dirty = true; } return g.apply(this, a); });
  // ---- Mischung und Zeichnen
  const st = { blend: false, a2c: false, f: '1,0', e: 'add', mask: '1111' }; let key = '';
  for (const [k, v] of [['enable', true], ['disable', false]]) wrap(k, function (g, a) { if (a[0] === G.BLEND) { st.blend = v; dirty = true; } else if (a[0] === G.SAMPLE_ALPHA_TO_COVERAGE) { st.a2c = v; dirty = true; } return g.apply(this, a); });
  for (const k of ['blendFunc', 'blendFuncSeparate']) wrap(k, function (g, a) { st.f = a.join(); dirty = true; return g.apply(this, a); }); for (const k of ['blendEquation', 'blendEquationSeparate']) wrap(k, function (g, a) { st.e = a.join(); dirty = true; return g.apply(this, a); }); wrap('colorMask', function (g, a) { st.mask = a.map(Number).join(''); dirty = true; return g.apply(this, a); });
  let cur = null; wrap('useProgram', function (g, a) { cur = a[0]; return g.apply(this, a); });
  const state = () => { if (dirty) { dirty = false; key = `${st.blend ? `misch ${st.f};${st.e}` : 'deckend'}${st.a2c ? ' a2c' : ''} maske ${st.mask} ziel ${fb ? [...fbo()].filter(([, v]) => v).map(([k, v]) => `${k}:${v()}`).join(' ') : 'schirm'}`; } return key; };
  const drawn = (gl) => {
    S.count.draws++; const p = cur && prog.get(cur); if (!p) return; const q = lay(), k = state(); let m = p.seen.get(q); if (m && m.v === q.v && m.keys.has(k)) return; if (!m || m.v !== q.v) p.seen.set(q, (m = { v: q.v, keys: new Set() })); m.keys.add(k);
    if (!p.attr) { p.attr = []; p.all = new Set(); for (let i = 0; i < gl.getProgramParameter(cur, gl.ACTIVE_ATTRIBUTES); i++) { const s = gl.getActiveAttrib(cur, i), l = gl.getAttribLocation(cur, s.name); if (l >= 0) for (let j = 0; j < (s.type === gl.FLOAT_MAT4 ? 4 : 1); j++) p.attr.push([l + j, s.name]); } }
    const full = p.attr.map(([l, nm]) => { const e = q.at.get(l); return `${nm}=${e?.on ? `${e.f}${e.d ? `÷${e.d}` : ''}` : 'fest'}`; }).join(' ') + ' | ' + k; if (p.all.has(full)) return; const first = !p.all.size; p.all.add(full); add('zeichenzustand', { name: p.name, len: p.len, id: id(cur), first, state: full, other: first ? '' : [...p.all][p.all.size - 2] });
  };
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(k, function (g, a) { drawn(this); if (S.draw) g.apply(this, a); });
  const ext = P.getExtension; P.getExtension = function (nm) { const e = ext.call(this, nm); if (e && nm === 'WEBGL_multi_draw' && !e.__spur) { e.__spur = true; const gl = this; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) { const g = e[k]; e[k] = (...a) => { drawn(gl); if (S.draw) g.apply(e, a); }; } } return e; };
  for (const k of ['clear', 'blitFramebuffer', 'clearBufferfv', 'clearBufferfi']) wrap(k, function (g, a) { if (S.draw) return g.apply(this, a); });
  // ---- Abfragen, die auf den Grafikprozess warten
  for (const k of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getError', 'finish', 'readPixels', 'checkFramebufferStatus', 'getParameter']) wrap(k, function (g, a) { const t = performance.now(), v = g.apply(this, a), d = performance.now() - t; if (d > 2) add('warten', { name: k, ms: +d.toFixed(1) }); return v; });
};
/** V8-Profil auf Bilder verteilen: `spans` = [Beginn, Ende] in performance.now(). Der Anker (Funktion __anker, läuft einmal am Anfang) verbindet beide Uhren; `clock` merkt sich den Abstand für weitere Profile derselben Seite. */
export function blame(profile, anchor, spans, clock, top = 4) {
  const by = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n) => { const f = n.callFrame; return `${f.functionName || '(namenlos)'} ${f.url.split('/').pop().split('?')[0]}`.trim(); }, at = []; let t = profile.startTime / 1000; for (const d of profile.timeDeltas) at.push((t += d / 1000));
  const first = profile.samples.findIndex((s) => { for (let i = s; i; i = up.get(i)) if (by.get(i).callFrame.functionName === '__anker') return true; return false; }); if (first >= 0) clock.shift = at[first] - anchor; const { shift } = clock; if (shift === undefined) return spans.map(() => null);
  return spans.map(([a, b]) => {
    const self = new Map(), all = new Map(); let gc = 0, sum = 0; const from = a + shift, to = b + shift; let lo = 0, hi = at.length; while (lo < hi) { const m = (lo + hi) >> 1; if (at[m] < from) lo = m + 1; else hi = m; }
    for (let i = lo; i < at.length && at[i] <= to; i++) { const d = profile.timeDeltas[i + 1] / 1000 || 0, n = by.get(profile.samples[i]), k = name(n); sum += d; if (n.callFrame.functionName === '(garbage collector)') gc += d; self.set(k, (self.get(k) ?? 0) + d); const seen = new Set(); for (let j = n.id; j; j = up.get(j)) { const q = by.get(j), z = name(q); if (!q.callFrame.url || seen.has(z)) continue; seen.add(z); all.set(z, (all.get(z) ?? 0) + d); } }
    const best = (m, k) => [...m].filter(([z]) => !/^\((idle|root)\)/.test(z)).sort((x, y) => y[1] - x[1]).slice(0, k).map(([z, v]) => `${z} ${v.toFixed(1)}`);
    return { gc: +gc.toFixed(1), sum: +sum.toFixed(1), self: best(self, top), all: best(all, 40) };
  });
}
