/**
 * Was die Laufprobe (walker.ts) ruhen lässt, und wie danach alles wieder wird wie zuvor. Nur mit Messblatt (`?messen`) geladen.
 */
/** Malbefehle der 2D-Leinwand, die etwas auf die Karte bringen */ const STROKES = ['clearRect', 'drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData'] as const;
type Loose = Record<string, ((...a: unknown[]) => unknown) | undefined>;

/** Zählt, in wie vielen Bildern die kleine Karte neu gemalt wurde, und lässt sie auf Wunsch stehen: Gerechnet wird weiter, nur das Malen entfällt */
export class MapTap {
  hold = false; private seen = new WeakSet<HTMLCanvasElement>(); private fresh = false;
  constructor(private painted: () => void, private find: () => HTMLCanvasElement | null = () => document.querySelector<HTMLCanvasElement>('.minimap canvas')) {}
  /** Die Spielanzeige entsteht je Karte neu: ab und zu nachsehen */
  look() {
    const cv = this.find(); if (!cv || this.seen.has(cv)) return; this.seen.add(cv); const g = cv.getContext('2d') as unknown as Loose | null; if (!g) return;
    for (const name of STROKES) { const own = g[name]; if (own) g[name] = (...a) => { if (this.hold) return undefined; if (!this.fresh) { this.fresh = true; this.painted(); } return own.apply(g, a); }; }
  }
  /** Ein Bild ist zu Ende */ frame() { this.fresh = false; }
}

/** Wie Pixel aus dem Feld gelesen werden; gilt beim Nachholen wieder */ const STORE = ['UNPACK_ROW_LENGTH', 'UNPACK_SKIP_PIXELS', 'UNPACK_SKIP_ROWS', 'UNPACK_ALIGNMENT', 'UNPACK_FLIP_Y_WEBGL', 'UNPACK_PREMULTIPLY_ALPHA_WEBGL'] as const;
interface BufferDebt { data: ArrayBufferView & ArrayLike<number> & { BYTES_PER_ELEMENT: number }; from: number; to: number }
interface ImageDebt { texture: WebGLTexture; store: unknown[]; args: unknown[] }
/**
 * Hält das Auffrischen bestehender Puffer und Texturen zurück. Neues geht immer durch, denn ohne seinen Inhalt zeichnete die Grafikkarte Unsinn. Three.js schickt Ausschnitte lebender Felder:
 * Beim Nachholen genügt darum je Puffer der größte Ausschnitt und je Teilbild der letzte Aufruf, der Inhalt ist dann der neueste.
 */
export class UploadHold {
  private on = false; private buffers = new Map<WebGLBuffer, BufferDebt>(); private images = new Map<WebGLTexture, Map<string, ImageDebt>>(); private young = new WeakSet<object>(); private off: () => void;
  /** übersprungene Aufrufe */ held = 0;
  constructor(private ctx: WebGL2RenderingContext) {
    const calls = ctx as unknown as Loose, undo: (() => void)[] = [], wrap = (name: string, make: (own: (...a: unknown[]) => unknown) => (...a: unknown[]) => unknown) => { const own = calls[name]!, mine = Object.hasOwn(ctx, name); calls[name] = make((...a) => own.apply(ctx, a)); undo.push(() => { if (mine) calls[name] = own; else delete calls[name]; }); };
    for (const name of ['createBuffer', 'createTexture']) wrap(name, (own) => () => { const made = own() as object; if (this.on && made) this.young.add(made); return made; });
    wrap('bufferSubData', (own) => (...a) => { if (!this.on || !this.keepBuffer(a)) own(...a); });
    wrap('texSubImage2D', (own) => (...a) => { if (!this.on || !this.keepImage(a)) own(...a); });
    this.off = () => undo.reverse().forEach((f) => f());
  }
  private keepBuffer([target, at, data, from, n]: unknown[]): boolean {
    const { ctx } = this, list = data as BufferDebt['data'], first = Number(from ?? 0), buffer = ctx.getParameter(target === ctx.ARRAY_BUFFER ? ctx.ARRAY_BUFFER_BINDING : target === ctx.ELEMENT_ARRAY_BUFFER ? ctx.ELEMENT_ARRAY_BUFFER_BINDING : ctx.UNIFORM_BUFFER_BINDING) as WebGLBuffer | null;
    if (!buffer || this.young.has(buffer) || !ArrayBuffer.isView(data) || !list.BYTES_PER_ELEMENT || at !== first * list.BYTES_PER_ELEMENT) return false; const to = n ? first + Number(n) : list.length, old = this.buffers.get(buffer); if (old && old.data !== list) return false;
    this.buffers.set(buffer, { data: list, from: Math.min(first, old?.from ?? first), to: Math.max(to, old?.to ?? to) }); this.held++; return true;
  }
  private keepImage(a: unknown[]): boolean {
    const { ctx } = this, texture = a[0] === ctx.TEXTURE_2D ? (ctx.getParameter(ctx.TEXTURE_BINDING_2D) as WebGLTexture | null) : null; if (!texture || this.young.has(texture) || a.length < 9 || !ArrayBuffer.isView(a[8])) return false;
    const list = this.images.get(texture) ?? new Map<string, ImageDebt>(); this.images.set(texture, list); list.set(a.slice(1, 6).join(), { texture, store: STORE.map((k) => ctx.getParameter(ctx[k])), args: a }); this.held++; return true;
  }
  set(on: boolean) { if (on === this.on) return; this.on = on; if (!on) this.settle(); }
  /** Alles Zurückgehaltene nachholen. Gebunden ist danach dasselbe wie davor */
  private settle() {
    const { ctx } = this; if (ctx.isContextLost()) { this.buffers.clear(); this.images.clear(); return; }
    // COPY_WRITE_BUFFER gehört zu keinem Netz: Die Bindungen von Three.js bleiben unberührt
    for (const [buffer, d] of this.buffers) if (ctx.isBuffer(buffer)) { ctx.bindBuffer(ctx.COPY_WRITE_BUFFER, buffer); ctx.bufferSubData(ctx.COPY_WRITE_BUFFER, d.from * d.data.BYTES_PER_ELEMENT, d.data as unknown as ArrayBufferView<ArrayBuffer>, d.from, d.to - d.from); } ctx.bindBuffer(ctx.COPY_WRITE_BUFFER, null);
    const bound = ctx.getParameter(ctx.TEXTURE_BINDING_2D) as WebGLTexture | null, store = STORE.map((k) => ctx.getParameter(ctx[k]) as number), use = (values: readonly unknown[]) => STORE.forEach((k, i) => ctx.pixelStorei(ctx[k], values[i] as number));
    for (const list of this.images.values()) for (const d of list.values()) if (ctx.isTexture(d.texture)) { ctx.bindTexture(ctx.TEXTURE_2D, d.texture); use(d.store); (ctx.texSubImage2D as (...a: unknown[]) => void)(...d.args); }
    use(store); ctx.bindTexture(ctx.TEXTURE_2D, bound); this.buffers.clear(); this.images.clear();
  }
  /** Nachholen und alle Umleitungen entfernen */ end() { this.set(false); this.off(); }
}

/** Eigener Stand eines Reglers: Zahlen, Listen, Tabellen und was darin steckt. Zeiten der Uhr (`last`) laufen weiter */
type Shot = Map<string, unknown>; const CLOCK = new Set(['last']);
const plain = (v: unknown): boolean => v === null || typeof v !== 'object' || Array.isArray(v) || v instanceof Map || Object.getPrototypeOf(v) === Object.prototype;
export function snapshot(o: object): Shot { return new Map(Object.entries(o).filter(([k, v]) => typeof v !== 'function' && !CLOCK.has(k)).map(([k, v]) => [k, plain(v) ? structuredClone(v) : snapshot(v as object)])); }
export function restore(o: object, shot: Shot) { const own = o as Record<string, unknown>; for (const [k, v] of shot) { const old = own[k]; if (!plain(old)) restore(old as object, v as Shot); else own[k] = structuredClone(v); } }
/** Gleicher Stand? Für die Prüfung danach */ export const same = (a: Shot, b: Shot): boolean => text(a) === text(b);
const text = (s: Shot): string => JSON.stringify([...s], (_, v: unknown) => (v instanceof Map ? [...(v as Map<unknown, unknown>)] : typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));
