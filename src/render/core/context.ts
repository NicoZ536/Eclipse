/**
 * Vier Dinge, die Three.js nicht regelt. Keines ändert das Bild, alle sparen auf dem iPhone Arbeit oder Wartezeit. Nachgelesen im Quelltext von ANGLE, das WebGL in Safari auf Metal übersetzt.
 */
import * as THREE from 'three';

/**
 * Leinwand ohne Durchsicht. Three.js fordert immer eine durchsichtige an: Safari meldet sie dem Zusammensetzer dann als durchscheinend (`DisplayBufferDisplayDelegate::create(!attributes.alpha, …)` in WebKits
 * RemoteGraphicsContextGLProxyCocoa.mm), und er mischt in jedem Bild den ganzen Bildschirm mit der leeren Seite dahinter. Unser Schlussbild deckt überall. Beim Löschen und Zeichnen kostet das nichts: ANGLE
 * nimmt nur den Alphakanal vom Schreiben aus. Gezeichnet wird ins Bildziel der Nachbearbeitung, darum ohne eigene Tiefe und Glättung.
 */
export function solidContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | undefined {
  const ctx = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null; if (!ctx) return undefined;
  if (lane.ctx !== ctx) { lane.ctx = ctx; lane.fit?.(ctx); } return ctx;
}
/** Der sparsame Weg zur Grafik (lean/way.ts) ist aus und wird auch nicht geladen, bis ihn jemand mit `?sammeln` oder die Grafikprobe verlangt: Ein Gewinn ist nur gezählt, nicht am Gerät gemessen */
export const lane: { /** Kontext des Spiels */ ctx: WebGL2RenderingContext | null; fit: ((ctx: WebGL2RenderingContext) => void) | null } = { ctx: null, fit: null };
/** Vor dem Renderer aufrufen */
export async function leanByAddress(search = location.search) { if (/[?&]sammeln\b/.test(search)) lane.fit = (await import('../lean/way')).fit; }

/** `WEBGL_provoking_vertex`, fehlt in den Typen von TypeScript */ interface Provoking { FIRST_VERTEX_CONVENTION_WEBGL: number; provokingVertexWEBGL(mode: number): void }

/**
 * Aufgelöst wird die Kantenglättung mit `blitFramebuffer`, unter Metal ein eigener Durchgang über das ganze Bild: Er lüde zuerst Farbe, Tiefe und Stencil seines Ziels aus dem Speicher, um sie gleich
 * vollständig zu überschreiben. Ein Löschen davor erspart das Laden. Verwerfen (`invalidateFramebuffer`) taugt dafür nicht: Den Stencil allein verwirft ANGLE bei gemeinsamer Tiefe nicht, und je nach Fassung
 * gälte danach auch die Tiefe als leer, aus der die Kontur entsteht.
 */
function resolveClean(gl: THREE.WebGLRenderer, ctx: WebGL2RenderingContext) {
  const blit = ctx.blitFramebuffer;
  ctx.blitFramebuffer = function (...a) {
    const rt = gl.getRenderTarget(), { color, depth, stencil } = gl.state.buffers;
    if (rt && rt.samples > 0 && !rt.scissorTest && a[4] === 0 && a[5] === 0 && a[6] === rt.width && a[7] === rt.height) {
      const deep = (a[8] & ctx.DEPTH_BUFFER_BIT) !== 0; color.setMask(true); if (deep) { depth.setMask(true); stencil.setMask(0xff); }
      ctx.clear((a[8] & ctx.COLOR_BUFFER_BIT) | (deep ? ctx.DEPTH_BUFFER_BIT | (rt.stencilBuffer ? ctx.STENCIL_BUFFER_BIT : 0) : 0));
    }
    blit.apply(ctx, a);
  };
}

/**
 * Teilstücke von Puffern auf das 4-Byte-Raster erweitern. Für alles andere schreibt ANGLE unter Metal unmittelbar in den Puffer und wartet dafür, bis die Grafikeinheit alle Bilder davor fertig hat; der laufende
 * Durchgang wird beendet und danach neu geladen (`BufferMtl::setSubDataImpl`). Indexlisten aus 16-Bit-Zahlen traf das bei jeder ungeraden Stelle, also ständig, wenn die Kamera sich bewegt. Mit vollem Raster nimmt es
 * einfach einen neuen Puffer. Die Nachbarwerte stammen aus demselben Feld, auf der Grafikkarte ändert sich an ihnen nichts. Eine ungerade Gesamtlänge muss der Aufrufer vermeiden, siehe `even`.
 */
function alignUploads(ctx: WebGL2RenderingContext) {
  const send = ctx.bufferSubData as (target: number, at: number, data: ArrayBufferView, from?: number, n?: number) => void;
  ctx.bufferSubData = function (target: number, at: number, data: AllowSharedBufferSource, from: number = 0, n: number = 0) {
    const list = data as Uint16Array, size = list.BYTES_PER_ELEMENT, per = 4 / size; if (!(size < 4) || at !== from * size) { if (n || from) send.call(ctx, target, at, list, from, n); else send.call(ctx, target, at, list); return; }
    const first = from - (from % per), end = Math.min(list.length, Math.ceil((from + (n || list.length - from)) / per) * per); send.call(ctx, target, first * size, list, first, end - first);
  } as typeof ctx.bufferSubData;
}
/** Länge einer 16-Bit-Liste, die nachträglich in Teilen hochgeladen wird: gerade, damit auch ihr Ende ins Raster passt */
export const even = (n: number) => n + (n % 2);

/** Bisher angelegte Puffer je Kontext in Byte */ const made = new WeakMap<object, { n: number }>();
/** Zählt mit, was für neue Netze wirklich hinübergeht (ship.ts): Was schon oben liegt, schickt Three.js nicht noch einmal. Teilstücke zählen nicht, sie kommen in jedem Bild vor und sind klein. */
function countBuffers(ctx: WebGL2RenderingContext) {
  if (typeof ctx.bufferData !== 'function') return; const sum = { n: 0 }, make = ctx.bufferData as (target: number, data: AllowSharedBufferSource | number | null, usage: number) => void; made.set(ctx, sum);
  ctx.bufferData = function (target: number, data: AllowSharedBufferSource | number | null, usage: number) { if (data && typeof data === 'object') sum.n += data.byteLength; make.call(ctx, target, data, usage); } as typeof ctx.bufferData;
}
export const madeBytes = (ctx: object): number => made.get(ctx)?.n ?? 0;

/** schon eingerichtet */ export const tuned = new WeakSet<object>();
/** Nach dem Anlegen und nach jedem Kontextverlust aufrufen */
export function tuneContext(gl: THREE.WebGLRenderer) {
  const ctx = gl.getContext() as WebGL2RenderingContext;
  // `flat` nimmt in WebGL den letzten Eckpunkt, Metal kennt nur den ersten: ANGLE schriebe für jeden Effekt eigene Indexlisten, je Bild in einem Rechendurchgang. Unsere `flat`-Werte gelten je Exemplar und sind an allen Ecken gleich.
  const flat = ctx.getExtension('WEBGL_provoking_vertex') as Provoking | null; flat?.provokingVertexWEBGL(flat.FIRST_VERTEX_CONVENTION_WEBGL);
  if (!tuned.has(ctx) && typeof ctx.blitFramebuffer === 'function') { tuned.add(ctx); resolveClean(gl, ctx); countBuffers(ctx); alignUploads(ctx); }
}
