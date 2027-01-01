/**
 * Was zwischen zwei Bildern neu auf die Grafikkarte kam oder sonst geschah. Nur mit Messblatt (`?messen`) geladen: Nur dann zählen die Aufrufe des Kontexts mit, die Speicher anlegen (sie kommen selten vor).
 * Genannt wird nur Gezähltes. Dass es den Hänger verursacht hat, ist damit nicht bewiesen; wurde nichts gezählt, steht „unbekannt“.
 */
import type * as THREE from 'three';
import { madeBytes } from './core/context';

/** Warum kein Bild kommt; das Erste, das gilt, bekommt die Zeit */ const REASONS = ['Seite im Hintergrund', 'Kontextverlust', 'Laden'] as const;
export type Reason = (typeof REASONS)[number];
interface Program { name: string; type?: string; id?: number; cacheKey?: string; fragmentShader?: object }
/** Werte, die Three.js jedem Programm mitgibt: Sie unterscheiden nichts */ const COMMON = new Set(['viewMatrix', 'cameraPosition', 'isOrthographic', 'toneMappingExposure', 'logarithmicDepthBufFC']);
export interface Count {
  programs: string[]; textures: number; textureBytes: number; /** Format ohne bekannte Größe dabei */ vague: boolean; targets: number; nets: number; netBytes: number;
  /** Aufgefrischtes in Bestehendem: Aufrufe und Bytes für Puffer und Texturen */ sends: number; sendBytes: number; paints: number; paintBytes: number;
  notes: string[]; /** ms je Grund */ away: Map<Reason, number>; /** längster Abstand zweier Weckrufe */ asleep: number;
}
const none = (): Count => ({ programs: [], textures: 0, textureBytes: 0, vague: false, targets: 0, nets: 0, netBytes: 0, sends: 0, sendBytes: 0, paints: 0, paintBytes: 0, notes: [], away: new Map(), asleep: 0 });

/** Byte je Bildpunkt nach innerem Format (WebGL2) */
const PIXEL: Record<number, number> = {
  0x8229: 1, 0x8232: 1, 0x822b: 2, 0x822d: 2, 0x81a5: 2, 0x8d62: 2, 0x8056: 2, 0x8057: 2, 0x8051: 3, 0x8c41: 3, // R8 R8UI RG8 R16F DEPTH16 RGB565 RGBA4 RGB5_A1 RGB8 SRGB8
  0x8058: 4, 0x8c43: 4, 0x8059: 4, 0x8c3a: 4, 0x8c3d: 4, 0x822e: 4, 0x822f: 4, 0x8236: 4, 0x8d7c: 4, 0x81a6: 4, 0x88f0: 4, 0x8cac: 4, // RGBA8 SRGB8_A8 RGB10_A2 R11G11B10F RGB9_E5 R32F RG16F R32UI RGBA8UI DEPTH24 D24S8 D32F
  0x881a: 8, 0x8230: 8, 0x8cad: 8, 0x881b: 6, 0x8815: 12, 0x8814: 16, 0x8d70: 16, 0x1908: 4, 0x1907: 3, 0x1903: 1, // RGBA16F RG32F D32FS8 RGB16F RGB32F RGBA32F RGBA32UI RGBA RGB RED
};
/** Kanäle je Format, Bytes je Kanal nach Typ: für Teilbilder */ const CHANNELS: Record<number, number> = { 0x1903: 1, 0x8d94: 1, 0x8227: 2, 0x8228: 2, 0x1907: 3, 0x1908: 4, 0x8d99: 4 }, WIDTH: Record<number, number> = { 0x1401: 1, 0x1403: 2, 0x140b: 2, 0x1405: 4, 0x1406: 4 };
const CUBE = 0x8513;
export const size = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} kB`);
const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export class Causes {
  /** seit Beginn des laufenden Bildes */ private now = none(); /** vom vorigen bis zu diesem Beginn */ private last = none();
  private active = new Set<Reason>(); private since = performance.now(); private woke = NaN;
  private gl: THREE.WebGLRenderer | null = null; private known = new WeakSet<object>(); /** Text je Schattierer */ private sources = new WeakMap<object, string>(); private geometries = 0; private made = 0;

  attach(gl: unknown) {
    const r = (this.gl = gl as THREE.WebGLRenderer), ctx = r.getContext() as WebGL2RenderingContext, calls = ctx as unknown as Record<string, ((...a: unknown[]) => unknown) | undefined>;
    this.geometries = r.info.memory.geometries; this.made = madeBytes(ctx); for (const p of r.info.programs ?? []) this.known.add(p);
    const tap = (name: string, count: (a: unknown[]) => void) => { const own = calls[name]; if (own) calls[name] = (...a) => { count(a); return own.apply(ctx, a); }; };
    // Als Auslöser zählt nur Anlegen. Auffrischen (Knochen der Figuren, Gras, Listen der Stapel) geschieht in fast jedem Bild und steht getrennt davon in `sends` und `paints`
    tap('texStorage2D', ([target, levels, format, w, h]) => this.texture(format, Number(w) * Number(h) * (target === CUBE ? 6 : 1), Number(levels)));
    tap('texStorage3D', ([, levels, format, w, h, d]) => this.texture(format, Number(w) * Number(h) * Number(d), Number(levels)));
    tap('texImage2D', (a) => {
      if (a[1] !== 0) return; if (a.length >= 9) return this.texture(a[2], Number(a[3]) * Number(a[4]), 1);
      const image = a[5] as { width?: number; height?: number } | null; this.texture(a[2], (image?.width ?? NaN) * (image?.height ?? NaN), 1);
    });
    tap('shaderSource', ([shader, text]) => { this.sources.set(shader as object, String(text)); });
    tap('createFramebuffer', () => { this.now.targets++; });
    tap('bufferSubData', ([, , data, from, n]) => { const d = data as ArrayBufferView & { length?: number; BYTES_PER_ELEMENT?: number }, size = d.BYTES_PER_ELEMENT ?? 1; this.now.sends++; this.now.sendBytes += n ? Number(n) * size : d.byteLength - Number(from ?? 0) * size; });
    tap('texSubImage2D', (a) => { const image = a[6] as { width?: number; height?: number } | null, [w, h, format, type] = a.length >= 9 ? [a[4], a[5], a[6], a[7]] : [image?.width, image?.height, a[4], a[5]]; this.now.paints++; this.now.paintBytes += Number(w ?? 0) * Number(h ?? 0) * (CHANNELS[Number(format)] ?? 4) * (WIDTH[Number(type)] ?? 1); });
  }
  /** Name des Stoffs; ohne ihn Art, Nummer und woran man das Programm erkennt: seine Kennung oder die ersten eigenen Werte im Text */
  private nameOf(p: Program): string {
    if (p.name) return p.name; const key = /,([^,(){}\n]{2,40})$/.exec(p.cacheKey ?? '')?.[1], source = (p.fragmentShader && this.sources.get(p.fragmentShader)) || '';
    const own = [...source.matchAll(/^\s*uniform\s+(?:\w+\s+)?\w+\s+(\w+)/gm)].map((m) => m[1]!).filter((n) => !COMMON.has(n)).slice(0, 3), hint = key && !/^(true|false|\d+)$/.test(key) ? key : /Shader/.test(p.type ?? '') ? own.join(' ') : '';
    return [p.type ?? 'ohne Namen', p.id, hint && `[${hint}]`].filter(Boolean).join(' ');
  }
  private texture(format: unknown, pixels: number, levels: number) {
    const bytes = pixels * (PIXEL[Number(format)] ?? NaN) * (levels > 1 ? 4 / 3 : 1); this.now.textures++;
    if (Number.isFinite(bytes)) this.now.textureBytes += bytes; else this.now.vague = true;
  }
  /** Etwas Benennbares geschah, etwa der Aufbau einer Karte */ note(text: string) { if (!this.now.notes.includes(text)) this.now.notes.push(text); }
  /** Ein Grund, warum kein Bild kommt, beginnt oder endet */
  set(reason: Reason, on: boolean, now = performance.now()) { if (this.active.has(reason) === on) return; this.pass(now); if (on) this.active.add(reason); else this.active.delete(reason); }
  /** Weckruf der Anzeige, auch wenn nichts gezeichnet wird */
  wake(now = performance.now()) { if (!Number.isNaN(this.woke)) this.now.asleep = Math.max(this.now.asleep, now - this.woke); this.woke = now; }
  private pass(now: number) { const why = REASONS.find((r) => this.active.has(r)); if (why) this.now.away.set(why, (this.now.away.get(why) ?? 0) + Math.max(0, now - this.since)); this.since = now; }

  /** Ein Bild beginnt: Alles bisher Gezählte gehört zum Abstand davor */
  cut(now = performance.now()) {
    this.pass(now); const c = this.now, info = this.gl?.info;
    if (info) {
      for (const p of (info.programs ?? []) as unknown as Program[]) if (!this.known.has(p)) { this.known.add(p); c.programs.push(this.nameOf(p)); }
      c.nets = Math.max(0, info.memory.geometries - this.geometries); this.geometries = info.memory.geometries;
      const made = madeBytes(this.gl!.getContext()); c.netBytes = made - this.made; this.made = made;
    }
    this.last = c; this.now = none();
  }
  /** Zahlen zum Abstand vor dem laufenden Bild */ get counts(): Readonly<Count> { return this.last; }
  /** Kurzer Auslöser für Zählungen: Art ohne Anzahl und Größe */
  kind(): string {
    const c = this.last, out = [...c.notes.map((n) => n.split(' ')[0]!), ...c.away.keys()]; if (c.programs.length) out.push('neue Programme'); if (c.targets) out.push('Umbau der Bildziele'); if (c.textures && !c.targets) out.push('neue Texturen'); if (c.nets || c.netBytes) out.push('neue Netze');
    return [...new Set(out)].join(' + ');
  }
  /** Was zum Abstand vor dem laufenden Bild gehört */
  text(): string {
    const c = this.last, out = [...c.notes]; for (const [why, ms] of c.away) out.push(`${why} ${Math.round(ms)} ms`);
    if (c.programs.length) out.push(`${many(c.programs.length, 'Programm', 'Programme')} (${c.programs.slice(0, 6).join(', ')}${c.programs.length > 6 ? ' …' : ''})`);
    if (c.textures) out.push(`${many(c.textures, 'Textur', 'Texturen')} (${c.textureBytes ? size(c.textureBytes) : 'Bytes unbekannt'}${c.vague && c.textureBytes ? ', dazu unbekannte' : ''})`);
    if (c.targets) out.push(many(c.targets, 'Bildziel', 'Bildziele'));
    if (c.nets) out.push(`${many(c.nets, 'Netz', 'Netze')} (${c.netBytes ? size(c.netBytes) : 'Bytes unbekannt'})`); else if (c.netBytes) out.push(`Netzdaten (${size(c.netBytes)})`);
    return out.join(', ') || 'unbekannt';
  }
  /** Eine lange Lücke aufteilen: Seite im Hintergrund, Kontextverlust, Laden. Was übrig bleibt, ist Stillstand, wenn auch keine Weckrufe kamen */
  absence(ms: number): string {
    const c = this.last, out: string[] = []; let rest = ms;
    for (const why of REASONS) { const t = Math.min(rest, c.away.get(why) ?? 0); if (t >= 50) out.push(`${why} ${(t / 1000).toFixed(1)} s`); rest -= t; }
    if (rest >= 200) out.push(`${c.asleep - (ms - rest) >= rest * 0.5 ? 'Stillstand (keine Weckrufe)' : 'Grund unbekannt (Weckrufe liefen weiter)'} ${(rest / 1000).toFixed(1)} s`); return out.join(', ');
  }
}
