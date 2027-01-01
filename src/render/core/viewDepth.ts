/**
 * Blicktiefe im Alphakanal. Die Kontur (post.ts) braucht je Bildpunkt die Entfernung. Als Tiefentextur war das der zweitgrößte Posten im Speicherverkehr: Tiefe und Stencil der geglätteten Szene gingen in den
 * Speicher, wurden dort aufgelöst und noch einmal gespeichert, 23 Byte je Bildpunkt und Bild. Das Farbbild hat vier Kanäle zu 16 Bit, und Alpha trug nur eine Kennung. Jetzt steht dort die Entfernung, die Tiefe
 * selbst verlässt die Kacheln des Grafikchips nie. 16 Bit Gleitkomma sind bei 30 m auf 1,6 cm genau, die Schwellen der Kontur liegen bei 18 cm.
 *
 * Alpha im Ziel der Szene: Entfernung in Metern; über `TAGGED` = ohne Kontur (Rauch, Funken, ausgedünnte Flächen im Sichtfenster); unter 1 = Deckung eines Strichs im Sichtfenster (Glättung über Alpha), auch ohne Kontur.
 */
import * as THREE from 'three';

/** Kennung „ohne Kontur“. Auch gemittelt mit dem Hintergrund liegt sie über der Schwelle, ab der sie gilt */ export const TAGGED = 4096, TAG_FROM = 1000;
/** Entfernung, wo nichts gezeichnet wurde */ export const NOTHING = 160;
/** Deckender Stoff, der trotzdem mischt (Brocken der Effekte), meldet sich mit diesem Schalter an. Seine Mischart muss Alpha ersetzen: One, Zero */ export const WRITES_DEPTH = { WRITES_DEPTH: '' } as const;

/**
 * Einstellungen eines Netzes, das zu einem durchscheinenden Stoff mit eigener Tiefe (Geister, Fotos) nur die Entfernung nachträgt: Dessen Alpha ist schon als Deckung vergeben, in einem Zug geht nicht beides.
 * Gezeichnet wird es mit demselben Netz direkt nach ihm; Farbe schreibt es nie. Dazu gehört der Schalter WRITES_DEPTH.
 */
export const DISTANCE_ONLY = { transparent: true, depthWrite: true, colorWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor } satisfies THREE.MaterialParameters;

/** Stoff, der überall deckt und keine Kennung trägt (Boden): Die Abfragen entfallen */ export const ALL_SOLID = { ALL_SOLID: '' } as const;

/** 1/gl_FragCoord.w ist die Entfernung entlang der Blickachse. Unter 1 kommt nur, wer seine Projektion verkleinert (still.ts): Dort bleibt Alpha gewöhnliche Deckung */
const TAIL = `\nvoid main(){ ownMain();\n#if defined(ALL_SOLID)\n pc_fragColor.a=max(1.,1./gl_FragCoord.w);\n#elif defined(OPAQUE)||defined(ALPHA_TO_COVERAGE)||defined(WRITES_DEPTH)\n if(pc_fragColor.a>8.) pc_fragColor.a=${TAGGED}.; else if(pc_fragColor.a>.98) pc_fragColor.a=max(1.,1./gl_FragCoord.w);\n#endif\n}\n`;
/** Hängt die Entfernung an einen Fragmentshader von Three.js; alles andere bleibt, wie es ist */
export function withViewDepth(text: string): string {
  if (!/#define (OPAQUE|ALPHA_TO_COVERAGE|WRITES_DEPTH)\b/.test(text) || !/out highp vec4 pc_fragColor/.test(text)) return text;
  const m = [...text.matchAll(/void\s+main\s*\(\s*(?:void)?\s*\)/g)].at(-1); return m ? `${text.slice(0, m.index)}void ownMain()${text.slice(m.index + m[0].length)}${TAIL}` : text;
}

/** Ziele, deren Alpha die Entfernung trägt */ const targets = new WeakSet<THREE.WebGLRenderTarget>();
export const carriesDepth = (rt: THREE.WebGLRenderTarget) => { targets.add(rt); };
interface State { /** es wird gerade in ein solches Ziel gezeichnet */ on: boolean; refresh(): void }
const states = new WeakMap<object, State>(), wrapped = new WeakSet<object>();

/**
 * Alpha wird genau dann geschrieben, wenn auch Tiefe geschrieben wird: Himmel, Tuschelinien und Durchscheinendes lassen die Entfernung stehen, der Tiefendurchgang der Geister schreibt nur sie. Three.js kennt für
 * Alpha keine eigene Maske, darum wird hier am Kontext mitgelesen. Am Kontext auch deshalb, weil jeder Stoff davon betroffen ist, eigene Shader eingeschlossen.
 */
export function installViewDepth(gl: THREE.WebGLRenderer, ctx: WebGL2RenderingContext) {
  if (typeof ctx.shaderSource !== 'function' || typeof ctx.colorMask !== 'function') return;
  const raw = { mask: ctx.colorMask, source: ctx.shaderSource, enable: ctx.enable, disable: ctx.disable, depth: ctx.depthMask, func: ctx.blendFunc, separate: ctx.blendFuncSeparate, tint: ctx.clearColor, clear: ctx.clear, blit: ctx.blitFramebuffer };
  let color = [true, true, true, true], depth = true, test = false, blend = false, replaces = true, sent = '', hue = [0, 0, 0, 0];
  const send = (r: boolean, g: boolean, b: boolean, a: boolean) => { const key = `${r}${g}${b}${a}`; if (key !== sent) { sent = key; raw.mask.call(ctx, r, g, b, a); } };
  const state: State = { on: false, refresh() { send(color[0]!, color[1]!, color[2]!, state.on ? depth && test && (!blend || replaces) : color[3]!); } }; states.set(ctx, state);
  ctx.shaderSource = (s, t) => raw.source.call(ctx, s, withViewDepth(t));
  ctx.colorMask = (...m) => { color = m; state.refresh(); };
  ctx.depthMask = (v) => { depth = v; raw.depth.call(ctx, v); if (state.on) state.refresh(); };
  const toggle = (cap: number, v: boolean) => { if (cap === ctx.BLEND) blend = v; else if (cap === ctx.DEPTH_TEST) test = v; else return; if (state.on) state.refresh(); };
  ctx.enable = (cap) => { raw.enable.call(ctx, cap); toggle(cap, true); }; ctx.disable = (cap) => { raw.disable.call(ctx, cap); toggle(cap, false); };
  const factors = (a: number, b: number) => { const v = a === ctx.ONE && b === ctx.ZERO; if (v !== replaces) { replaces = v; if (state.on) state.refresh(); } };
  ctx.blendFunc = (a, b) => { raw.func.call(ctx, a, b); factors(a, b); }; ctx.blendFuncSeparate = (a, b, c, d) => { raw.separate.call(ctx, a, b, c, d); factors(c, d); };
  ctx.clearColor = (...c) => { hue = c; raw.tint.call(ctx, ...c); };
  ctx.clear = (bits) => {
    if (!state.on || !(bits & ctx.COLOR_BUFFER_BIT)) return raw.clear.call(ctx, bits); const [r, g, b, a] = hue as [number, number, number, number];
    send(true, true, true, true); raw.tint.call(ctx, r, g, b, NOTHING); raw.clear.call(ctx, bits); raw.tint.call(ctx, r, g, b, a); state.refresh();
  };
  /* Aufgelöst wird nur die Farbe. Tiefe und Stencil sind danach wertlos: Verworfen, solange der Durchgang der Szene noch offen ist, speichert sie der Grafikchip gar nicht erst. Nur beide zusammen, einzeln übergeht es ANGLE */
  ctx.blitFramebuffer = (...a) => { if (state.on && !(a[8] & ctx.DEPTH_BUFFER_BIT)) ctx.invalidateFramebuffer(ctx.READ_FRAMEBUFFER, [ctx.DEPTH_STENCIL_ATTACHMENT]); raw.blit.apply(ctx, a); };
  const lost = () => { color = [true, true, true, true]; depth = replaces = true; test = blend = false; sent = ''; hue = [0, 0, 0, 0]; }; (ctx.canvas as Partial<HTMLCanvasElement> | undefined)?.addEventListener?.('webglcontextlost', lost);
  if (wrapped.has(gl)) return; wrapped.add(gl); const aim = gl.setRenderTarget;
  gl.setRenderTarget = function (rt, ...more) { aim.call(this, rt, ...more); const s = states.get(gl.getContext()), on = !!rt && targets.has(rt as THREE.WebGLRenderTarget); if (s && s.on !== on) { s.on = on; s.refresh(); } };
}
/** Ohne Kantenglättung entfällt das Auflösen: Nach der Szene von Hand verwerfen */
export function dropDepth(gl: THREE.WebGLRenderer) { const c = gl.getContext() as WebGL2RenderingContext; c.invalidateFramebuffer(c.FRAMEBUFFER, [c.DEPTH_STENCIL_ATTACHMENT]); }
