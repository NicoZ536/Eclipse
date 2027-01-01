/** Vor dem Spiel: Zeichenbefehle lassen sich stumm schalten. Ohne Grafikkarte kostet fast nur das Zeichnen Zeit. */
export function mute() {
  const P = WebGL2RenderingContext.prototype; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = P[n]; P[n] = function (...x) { if (!window.__stumm) f.apply(this, x); }; }
  const get = P.getExtension; P.getExtension = function (n) { const e = get.call(this, n); if (!e || !/multi_draw/.test(n) || e.__leise) return e; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) { const f = e[k]; if (f) e[k] = function (...x) { if (!window.__stumm) f.apply(this, x); }; } e.__leise = true; return e; };
}
