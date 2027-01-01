/**
 * Gebackene Texturen (core/textures.ts) zweier Bauten: Prüfsumme jeder Schicht, größte Abweichung und die Zeit vom Auftrag bis zum fertigen Bild.
 *   node e2e/backen.mjs <bau> [andererBau] [--kern webkit|chromium]
 * Gezeichnet wird wirklich. Endet mit 1, wenn sich eine Schicht unterscheidet.
 */
import { resolve } from 'node:path';
import { openPage } from './hauptfaden/fenster.mjs'; import { serve } from './hauptfaden/seite.mjs';
const args = process.argv.slice(2), at = args.indexOf('--kern'), core = at < 0 ? 'webkit' : args.splice(at, 2)[1], builds = args.map((p) => resolve(p));
/** Läuft in der Seite */
async function bake() {
  const r = window.__app.render, gl = r.gl, c = gl.getContext(), { tex } = r, out = {}, all = Uint8Array.from({ length: tex.ground.depth }, (_, i) => i), ms = {}; let t = performance.now(), longest = 0, last = t;
  for (const s of tex.floors(gl, all)) { longest = Math.max(longest, performance.now() - last); if (s === 'wait') await new Promise((ok) => setTimeout(ok, 1)); last = performance.now(); } c.finish(); ms.floors = performance.now() - t; ms.longest = longest;
  const fb = c.createFramebuffer(), old = c.getParameter(c.FRAMEBUFFER_BINDING), read = (w, h) => { const d = new Uint8Array(w * h * 4); c.readPixels(0, 0, w, h, c.RGBA, c.UNSIGNED_BYTE, d); return d; }; c.bindFramebuffer(c.FRAMEBUFFER, fb); const raw = (x) => gl.properties.get(x.texture).__webglTexture, put = (name, d) => { let h = 2166136261; for (const v of d) h = Math.imul(h ^ v, 16777619) >>> 0; out[name] = { h, d }; };
  for (let i = 0; i < tex.ground.depth; i++) for (const l of [0, 3]) { c.framebufferTextureLayer(c.FRAMEBUFFER, c.COLOR_ATTACHMENT0, raw(tex.ground), l, i); put(`Boden ${i}${l ? ` Stufe ${l}` : ''}`, read(512 >> l, 512 >> l)); }
  for (const k of ['detail', 'sprites']) { c.framebufferTexture2D(c.FRAMEBUFFER, c.COLOR_ATTACHMENT0, c.TEXTURE_2D, raw(tex[k]), 0); put(k, read(tex[k].width, tex[k].height)); } c.bindFramebuffer(c.FRAMEBUFFER, old);
  return { ms, sums: Object.fromEntries(Object.entries(out).map(([k, v]) => { let s = ''; for (let i = 0; i < v.d.length; i += 8190) s += String.fromCharCode(...v.d.subarray(i, i + 8190)); return [k, [v.h, btoa(s)]]; })), error: c.getError() };
}
const got = []; for (const root of builds) {
  const s = await serve(root), b = await openPage(core); try { await b.go(`http://127.0.0.1:${s.address().port}/?debug&zeichnet`); for (let i = 0; i < 600 && !(await b.run(`return window.__app?.screen === 'title'`)); i++) await new Promise((ok) => setTimeout(ok, 100)); await b.run('__app.frame = () => {}'); got.push(await b.run(`return (${bake})()`)); } finally { await b.end(); s.close(); }
  const { ms, error } = got.at(-1); console.log(`${root.split('/').pop()} (${core}): alle Böden ${Math.round(ms.floors)} ms, längster Schritt ${Math.round(ms.longest)} ms${error ? `, Fehler ${error}` : ''}`);
}
let odd = 0; if (got[1]) for (const k in got[0].sums) { const [a, b] = got.map((g) => g.sums[k]); if (!a || !b) { console.log(`${k}: fehlt`); odd++; continue; } if (a[0] === b[0]) continue; odd++; const x = Buffer.from(a[1], 'base64'), y = Buffer.from(b[1], 'base64'); let n = 0, most = 0; x.forEach((v, i) => { const d = Math.abs(v - y[i]); if (d) n++; most = Math.max(most, d); }); console.log(`${k}: ${n} von ${x.length} Werten anders, höchstens um ${most}`); }
if (got[1]) console.log(odd ? `${odd} Schichten verschieden` : `alle ${Object.keys(got[0].sums).length} Schichten bytegleich`); process.exit(odd ? 1 : 0);
