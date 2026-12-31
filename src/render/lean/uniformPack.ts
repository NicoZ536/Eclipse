/**
 * Festwerte eines Programms in einem Aufruf. Three.js schickt jede Zahl, Farbe und Matrix einzeln: im Gefecht fast die Hälfte aller Aufrufe an die Grafik, und in Safari geht jeder davon in einen anderen Prozess.
 * Hier liegen alle Fließkommawerte eines Programms in einer Liste `uPack[n]`. Was Three.js setzt, landet nur im Speicher; erst vor dem Zeichnen geht das Geänderte am Stück hinüber.
 *
 * Es geschieht allein an der Grenze zu WebGL, Three.js merkt nichts davon: Beim Verbinden werden die Vereinbarungen im Text durch Namen für Plätze der Liste ersetzt, danach meldet der Kontext dieselben
 * Festwerte wie sonst. Die Zahlen sind bitgleich, gerechnet wird dasselbe. Kein gemeinsamer Puffer (UBO): Fast jedes Netz bringt eigene Werte mit, der eine Aufruf bliebe also auch mit ihm.
 */
import { ahead, DRAWS, onRestored, withMultiDraw } from './stateTrim';

type Program = WebGLProgram;
/** Bis 4 KB (256 vec4) legt ANGLE die Festwerte unmittelbar in den Befehl, darüber braucht es einen Puffer (`kInlineConstDataMaxSize`). Der größte Schattierer hier hat 101 */ const MOST = 240;
/** Zeilen (vec4), Spalten je Zeile und GL-Kennung */ interface Kind { rows: number; cols: number; gl: number }
const KINDS: Record<string, Kind> = { float: { rows: 1, cols: 1, gl: 0x1406 }, bool: { rows: 1, cols: 1, gl: 0x8b56 }, vec2: { rows: 1, cols: 2, gl: 0x8b50 }, vec3: { rows: 1, cols: 3, gl: 0x8b51 }, vec4: { rows: 1, cols: 4, gl: 0x8b52 }, mat3: { rows: 3, cols: 3, gl: 0x8b5b }, mat4: { rows: 4, cols: 4, gl: 0x8b5c } };
/** Wechselt mit jedem Netz: steht vorn, dann genügt meist der Anfang der Liste */ const OWN = new Set(['modelViewMatrix', 'normalMatrix', 'bindMatrixInverse', 'modelMatrix']);
/** Gilt für das ganze Bild: steht hinten */ const SHARED = /^(viewMatrix|projectionMatrix|cameraPosition|isOrthographic|toneMappingExposure|ambientLightColor|lightProbe|bindMatrix|fog\w+|\w+(Lights|LightShadows|ShadowMatrix)\[.*)$/;

/** Ein Festwert, wie ihn Three.js kennt */ export interface Field { name: string; type: string; /** Länge einer Liste, sonst 0 */ size: number; /** erste Zahl in der Liste */ at: number }
export interface Layout { fields: Field[]; /** Länge in vec4 */ rows: number; /** Anfänge der drei Gruppen in vec4 */ starts: number[]; vertex: string; fragment: string }

const DECLARED = /\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;{}()]+);/g, STRUCT = /\bstruct\s+(\w+)\s*\{([^}]*)\}/g;
interface Found { type: string; name: string; size: number; list: boolean }
const names = (list: string): { name: string; size: number; list: boolean }[] | null => { const out = []; for (const part of list.split(',')) { const m = /^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?\s*$/.exec(part); if (!m) return null; out.push({ name: m[1]!, size: m[2] ? Number(m[2]) : 0, list: !!m[2] }); } return out; };
/** Steht die Stelle in einem Zeilenkommentar? */ const remark = (text: string, i: number) => text.slice(text.lastIndexOf('\n', i) + 1, i).includes('//');

/** Davor heißt der Name etwas anderes: eine örtliche Größe, ein Eingang, ein eigenes Kürzel */ const NEWLY = new Set('float int uint bool vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 define'.split(' '));
const word = (c: number) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95, blank = (c: number) => c === 32 || c === 9;
/** Wie kommt der Name im Text (ohne die Vereinbarungen) vor? 0 = gar nicht, 1 = benutzt, -1 = heißt auch etwas anderes, oder eine Liste wird nicht mit festen Zahlen gelesen */
function usage(text: string, { name, list, type }: Found): number {
  let used = 0; for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + name.length)) {
    const end = i + name.length; let k = i - 1; if (word(text.charCodeAt(k)) || word(text.charCodeAt(end))) continue; while (blank(text.charCodeAt(k))) k--; if (text[k] === '.') return -1;
    if (k < i - 1) { const last = k; while (word(text.charCodeAt(k))) k--; if (NEWLY.has(text.slice(k + 1, last + 1))) return -1; } used = 1;
    if (list && !(type === 'vec4' ? /^\s*\[\s*\w+\s*\]/ : /^\s*\[\s*\d+\s*\]/).test(text.slice(end, end + 24))) return -1;
  } return used;
}

const place = (type: string, at: number): string => { const row = at >> 2, k = KINDS[type]!; if (k.rows > 1) return `${type}(${Array.from({ length: k.rows }, (_, i) => `uPack[${row + i}]${k.cols === 3 ? '.xyz' : ''}`).join(',')})`; const x = `uPack[${row}]${k.cols === 4 ? '' : '.' + 'xyzw'.slice(at & 3, (at & 3) + k.cols)}`; return type === 'bool' ? `(${x}!=0.)` : x; };

/** Bedingung einer Weiche ausrechnen; `undefined`, wenn sie an etwas hängt, das erst der Übersetzer weiß */
function decide(line: string, defs: Map<string, string>): boolean | undefined {
  let open = false; const words = line.replace(/\/\/.*|\/\*.*?\*\//g, '').replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a: string, b: string) => { const n = a ?? b; if (/^(GL_|__)/.test(n)) open = true; return defs.has(n) ? '1' : '0'; }).match(/\d+(?:\.\d+)?|\w+|&&|\|\||[=!<>]=|\S/g) ?? []; let i = 0;
  const atom = (): number => {
    const w = words[i++] ?? ''; if (w === '!') return atom() ? 0 : 1; if (w === '-') return -atom(); if (w === '(') { const v: number = or(); if (words[i++] !== ')') open = true; return v; }
    let v = w; for (let k = 0; k < 8 && defs.has(v); k++) v = defs.get(v)!; if (/^(GL_|__)/.test(v)) open = true; const n = Number(v); if (/^\d/.test(v) && !Number.isNaN(n)) return n; if (!/^[A-Za-z_]\w*$/.test(v)) open = true; return 0;
  }, level = (next: () => number, ops: Record<string, (a: number, b: number) => boolean>) => (): number => { let v = next(); for (let f = ops[words[i]!]; f; f = ops[words[i]!]) { i++; v = +f(v, next()); } return v; };
  const rank: () => number = level(atom, { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }), same = level(rank, { '==': (a, b) => a === b, '!=': (a, b) => a !== b }), and = level(same, { '&&': (a, b) => !!(a && b) }), or: () => number = level(and, { '||': (a, b) => !!(a || b) });
  const whole = or(); return open || i < words.length ? undefined : !!whole;
}
/** Nur was wirklich übersetzt wird. Weichen, die sich hier nicht entscheiden lassen, bleiben mit allen Zweigen stehen: Dann taugt das Ergebnis zum Nachsehen, aber nicht zum Übersetzen (`sure` ist false) */
export function liveText(text: string): { text: string; sure: boolean } {
  const defs = new Map<string, string>(), stack: { was: boolean; taken: boolean }[] = []; let on = true, out = '', at = 0, sure = true; const ask = (line: string) => { const v = decide(line, defs); if (v === undefined && on) sure = false; return v; };
  for (const m of text.matchAll(/^[ \t]*#[ \t]*(ifdef|ifndef|if|elif|else|endif|define|undef)\b(.*)$/gm)) {
    if (on) out += text.slice(at, m.index); at = m.index + m[0].length; const k = m[1]!, rest = m[2]!.trim(), top = stack[stack.length - 1];
    if (k === 'define') { if (on) { const d = /^(\w+)(\(?)\s*(.*)$/.exec(rest); if (d) defs.set(d[1]!, d[2] ? '(' : d[3]!.trim()); out += m[0]; } }
    else if (k === 'undef') { if (on) defs.delete(rest); }
    else if (k === 'endif') { on = stack.pop()?.was ?? true; }
    else if (k === 'else' || k === 'elif') { if (!top) continue; const v = k === 'else' ? true : top.was && !top.taken ? decide(rest, defs) : false; if (v === undefined) sure = false; on = top.was && !top.taken && v !== false; if (v === true) top.taken = true; }
    else { const v: boolean | undefined = !on ? false : ask(k === 'if' ? rest : `${k === 'ifdef' ? '' : '!'}defined(${/\w+/.exec(rest)?.[0]})`); stack.push({ was: on, taken: v === true }); on = on && v !== false; }
  } return { text: on ? out + text.slice(at) : out, sure };
}
/** Zwei Bausteine von Three.js nennen einen Eingang ihrer Funktion wie den Festwert */ const TWICE = ['viewMatrix', 'ambientLightColor'];
const SHADOWS = TWICE.map((n) => [new RegExp(`\\bin (?:mat4|vec3) ${n} ?\\)\\s*\\{[^{}]*\\}`, 'g'), new RegExp(`\\b${n}\\b`, 'g'), n + 'In'] as const), unshadow = (text: string) => SHADOWS.reduce((t, [part, name, to]) => t.replace(part, (f) => f.replace(name, to)), text);

/** Plan für beide Texte; null, wenn es nichts zu sammeln gibt */
export function planPack(vertexText: string, fragmentText: string): Layout | null {
  const cut = [vertexText, fragmentText].map((t) => { const l = liveText(t), text = unshadow(l.text); return { live: text, full: l.sure ? text : unshadow(t) }; }), texts = cut.map((c) => c.live), found = new Map<string, Found>(), structs = new Map<string, { type: string; name: string }[]>(), out = new Set<string>();
  for (const text of texts) {
    for (const m of text.matchAll(STRUCT)) { const l: { type: string; name: string }[] = []; let ok = true; for (const line of m[2]!.replace(/\/\/.*/g, '').split(';')) { const q = /^\s*(\w+)\s+(\w+)\s*$/.exec(line); if (q && KINDS[q[1]!]) l.push({ type: q[1]!, name: q[2]! }); else if (line.trim()) ok = false; } if (ok) structs.set(m[1]!, l); }
    for (const m of text.matchAll(DECLARED)) {
      if (remark(text, m.index)) continue; const type = m[1]!, l = names(m[2]!); if (!l) continue;
      for (const q of l) { const struct = structs.has(type), was = found.get(q.name); if (was && (was.type !== type || was.size !== q.size)) out.add(q.name); /* Listen nur mit fester Länge */ if ((!KINDS[type] && !struct) || (struct && !q.list) || (q.list && (!(q.size > 0) || (!struct && type !== 'vec4' && type !== 'mat4')))) out.add(q.name); found.set(q.name, { type, ...q }); }
    }
  }
  const [vertex, fragment] = texts.map((t) => t.replace(DECLARED, '')) as [string, string], groups: Field[][] = [[], [], []], keep: Found[] = [];
  for (const f of found.values()) {
    if (out.has(f.name)) continue; const a = usage(vertex, f), b = usage(fragment, f); if (a < 0 || b < 0 || !(a || b)) continue; keep.push(f);
    const add = (name: string, type: string, size: number) => groups[OWN.has(name) ? 0 : SHARED.test(name) ? 2 : 1]!.push({ name, type, size, at: 0 }), struct = structs.get(f.type);
    if (struct) for (let i = 0; i < f.size; i++) for (const q of struct) add(`${f.name}[${i}].${q.name}`, q.type, 0); else add(f.list ? `${f.name}[0]` : f.name, f.type, f.size);
  }
  const fields = groups.flat(); if (fields.length < 2) return null;
  // Plätze: Große zuerst, Kleine füllen angebrochene Zeilen derselben Gruppe
  let rows = 0; const starts: number[] = []; for (const g of groups) {
    starts.push(rows); const open: { at: number; left: number }[] = [], cost = (f: Field) => KINDS[f.type]!.rows * KINDS[f.type]!.cols * Math.max(1, f.size);
    for (const f of [...g].sort((a, b) => cost(b) - cost(a))) { const k = KINDS[f.type]!, hole = k.rows === 1 && !f.size ? open.find((o) => o.left >= k.cols) : undefined; if (hole) { f.at = hole.at; hole.at += k.cols; hole.left -= k.cols; continue; } f.at = rows * 4; rows += k.rows * Math.max(1, f.size); if (k.rows === 1 && k.cols < 4 && !f.size) open.push({ at: f.at + k.cols, left: 4 - k.cols }); }
  }
  if (rows > MOST) return null; const at = new Map(fields.map((f) => [f.name, f.at])), packed = new Set(keep.map((f) => f.name));
  const rewrite = (text: string) => {
    let t = text.replace(DECLARED, (all, type: string, list: string, i: number) => {
      const l = names(list); if (!l || remark(text, i) || !l.some((q) => packed.has(q.name))) return all; let s = ''; const rest = l.filter((q) => !packed.has(q.name));
      if (rest.length) s += `uniform ${/^uniform\s+(highp|mediump|lowp)/.exec(all)?.[1] ?? ''} ${type} ${rest.map((q) => q.name + (q.list ? `[${q.size}]` : '')).join(',')};`; for (const q of l) if (packed.has(q.name) && !q.list && at.has(q.name)) s += `\n#define ${q.name} ${place(type, at.get(q.name)!)}`; return s + '\n';
    });
    for (const f of keep) if (f.list) { const struct = structs.get(f.type); t = t.replace(new RegExp(`\\b${f.name}\\s*\\[\\s*(\\w+)\\s*\\]`, 'g'), (all, i: string) => !+i && i !== '0' && f.type !== 'vec4' ? all : struct ? `${f.type}(${struct.map((q) => place(q.type, at.get(`${f.name}[${i}].${q.name}`)!)).join(',')})` : f.type === 'vec4' ? `uPack[${at.get(`${f.name}[0]`)! >> 2}+${i}]` : place(f.type, at.get(`${f.name}[0]`)! + +i * 16)); }
    // hinter die Kopfzeilen, die vor allem anderen stehen müssen
    let head = 0; for (const m of t.matchAll(/^[ \t]*#[ \t]*(?:version|extension)\b.*$/gm)) head = m.index + m[0].length; return `${t.slice(0, head)}\nuniform highp vec4 uPack[${rows}];\n${t.slice(head)}`;
  };
  return { fields, rows, starts, vertex: rewrite(cut[0]!.full), fragment: rewrite(cut[1]!.full) };
}

/** Werte eines Programms; `from` bis `to` (Zahlen) sind noch nicht oben */
class Pack {
  readonly data: Float32Array; from = 0; to: number; readonly spots = new Map<string, Spot>(); private readonly doors: (WebGLUniformLocation | null | undefined)[] = [];
  constructor(readonly plan: Layout) { this.data = new Float32Array(plan.rows * 4); this.to = this.data.length; for (const f of plan.fields) this.spots.set(f.name, new Spot(this, f.at, KINDS[f.type]!.cols)); }
  private door(g: number, ctx: WebGL2RenderingContext, p: Program, find: WebGL2RenderingContext['getUniformLocation']) { const d = this.doors[g]; return d === undefined ? (this.doors[g] = find.call(ctx, p, `uPack[${this.plan.starts[g]}]`)) : d; }
  send(ctx: WebGL2RenderingContext, p: Program, find: WebGL2RenderingContext['getUniformLocation'], put: WebGL2RenderingContext['uniform4fv']) {
    const { starts } = this.plan, { data } = this; let g = 2; while (g && (starts[g]! * 4 > this.from || !this.door(g, ctx, p, find))) g--; const first = starts[g]! * 4;
    put.call(ctx, this.door(g, ctx, p, find), data, first, ((this.to + 3) & ~3) - first); this.from = data.length; this.to = 0;
  }
}
/** Steht für die Stelle eines Festwerts, die sonst WebGL vergibt */
class Spot { constructor(readonly pack: Pack, readonly at: number, readonly cols: number) {} }
const touch = (p: Pack, from: number, to: number) => { if (from < p.from) p.from = from; if (to > p.to) p.to = to; };

type Any = (...a: never[]) => unknown;
/** Einmal je Kontext, bevor das erste Programm entsteht. `failed` nennt Programme, die umgeschrieben nicht zu verbinden waren. Gibt zurück, was es wirkungslos macht */
export function packUniforms(ctx: WebGL2RenderingContext, failed: (name: string) => void = () => {}) {
  const packs = new WeakMap<Program, Pack>(), text = new WeakMap<WebGLShader, string>(), parts = new WeakMap<Program, WebGLShader[]>(), extra = new WeakMap<Program, { name: string; size: number; type: number }[]>(); let program: Program | null = null, now: Pack | null = null; const reset = () => { program = now = null; }, stop = onRestored(ctx, reset);
  const { shaderSource, compileShader, attachShader, linkProgram, useProgram, getProgramParameter, getActiveUniform, getUniformLocation, uniform4fv } = ctx;
  // Erst beim Verbinden stehen beide Texte fest, so lange warten sie
  ctx.shaderSource = (s, src) => { text.set(s, src); }; ctx.compileShader = () => {}; ctx.attachShader = (p, s) => { const l = parts.get(p); if (l) l.push(s); else parts.set(p, [s]); attachShader.call(ctx, p, s); };
  ctx.linkProgram = (p) => {
    const l = parts.get(p) ?? [], [a, b] = l.length !== 2 ? [] : /\bgl_Position\b/.test(text.get(l[0]!) ?? '') ? l : [l[1], l[0]], plan = a && b ? planPack(text.get(a) ?? '', text.get(b) ?? '') : null;
    if (plan) { packs.set(p, new Pack(plan)); trust.set(p, [a!, b!].map((s) => [s, text.get(s)!])); text.set(a!, plan.vertex); text.set(b!, plan.fragment); } for (const s of l) { const src = text.get(s); if (src === undefined) continue; text.delete(s); shaderSource.call(ctx, s, src); compileShader.call(ctx, s); } linkProgram.call(ctx, p);
  };
  /** Ausgangstexte, bis feststeht, dass der umgeschriebene Text taugt */ const trust = new WeakMap<Program, [WebGLShader, string][]>();
  /** Erste Frage an ein fertiges Programm: Ist es nicht zu verbinden, entsteht es noch einmal aus dem ursprünglichen Text und bleibt ohne Sammelliste. Nur dann wartet das Bild darauf */
  const settle = (p: Program) => {
    const old = trust.get(p); if (!old) return; trust.delete(p); if (ctx.isContextLost() || getProgramParameter.call(ctx, p, ctx.LINK_STATUS)) return;
    packs.delete(p); for (const [s, src] of old) { shaderSource.call(ctx, s, src); compileShader.call(ctx, s); } linkProgram.call(ctx, p); const name = /#define SHADER_NAME (\S+)/.exec(old[1]![1])?.[1] ?? 'ohne Namen'; console.error('Sammelliste: zurück auf den ursprünglichen Text', name); failed(name);
  };
  /** eigene Festwerte des Programms (Texturen, ganze Zahlen, Listen), ohne die Sammelliste */
  const others = (p: Program) => { let l = extra.get(p); if (!l) { l = []; for (let i = 0, n = getProgramParameter.call(ctx, p, ctx.ACTIVE_UNIFORMS) as number; i < n; i++) { const u = getActiveUniform.call(ctx, p, i); if (u && !u.name.startsWith('uPack[')) l.push(u); } extra.set(p, l); } return l; };
  ctx.getProgramParameter = (p: Program, k: number) => { if (k === ctx.ACTIVE_UNIFORMS || k === ctx.LINK_STATUS) settle(p); const q = k === ctx.ACTIVE_UNIFORMS && packs.get(p); return q ? others(p).length + q.plan.fields.length : getProgramParameter.call(ctx, p, k); };
  ctx.getActiveUniform = (p, i) => { settle(p); const q = packs.get(p); if (!q) return getActiveUniform.call(ctx, p, i); const l = others(p); if (i < l.length) return l[i] as WebGLActiveInfo; const f = q.plan.fields[i - l.length]; return f ? ({ name: f.name, size: Math.max(1, f.size), type: KINDS[f.type]!.gl } as WebGLActiveInfo) : null; };
  ctx.getUniformLocation = (p, name) => { settle(p); return packs.get(p)?.spots.get(name) ?? getUniformLocation.call(ctx, p, name); };
  ctx.useProgram = (p) => { program = p; now = (p && packs.get(p)) ?? null; useProgram.call(ctx, p); };

  // Setzen: ins Feld statt zur Grafikkarte
  const { uniform1f, uniform2f, uniform3f, uniform4f, uniform1i } = ctx;
  ctx.uniform1f = (l, x) => { if (l instanceof Spot) { const { pack: p, at } = l; p.data[at] = x; touch(p, at, at + 1); } else uniform1f.call(ctx, l, x); };
  ctx.uniform1i = (l, x) => { if (l instanceof Spot) { const { pack: p, at } = l; p.data[at] = +x; touch(p, at, at + 1); } else uniform1i.call(ctx, l, x); };
  ctx.uniform2f = (l, x, y) => { if (l instanceof Spot) { const { pack: p, at } = l, d = p.data; d[at] = x; d[at + 1] = y; touch(p, at, at + 2); } else uniform2f.call(ctx, l, x, y); };
  ctx.uniform3f = (l, x, y, z) => { if (l instanceof Spot) { const { pack: p, at } = l, d = p.data; d[at] = x; d[at + 1] = y; d[at + 2] = z; touch(p, at, at + 3); } else uniform3f.call(ctx, l, x, y, z); };
  ctx.uniform4f = (l, x, y, z, w) => { if (l instanceof Spot) { const { pack: p, at } = l, d = p.data; d[at] = x; d[at + 1] = y; d[at + 2] = z; d[at + 3] = w; touch(p, at, at + 4); } else uniform4f.call(ctx, l, x, y, z, w); };
  const list = (name: 'uniform1fv' | 'uniform2fv' | 'uniform3fv' | 'uniform4fv', set = ctx[name] as Any) => { ctx[name] = ((l: unknown, v: ArrayLike<number>, from?: number, n?: number) => { if (l instanceof Spot) { const { pack: p, at } = l, d = p.data, n = v.length; for (let i = 0; i < n; i++) d[at + i] = v[i]!; touch(p, at, at + n); } else set.call(ctx, l as never, v as never, (from ?? 0) as never, (n ?? 0) as never); }) as never; }; list('uniform1fv'); list('uniform2fv'); list('uniform3fv'); list('uniform4fv');
  /** Matrizen spaltenweise, jede Spalte in einer eigenen Zeile */
  const matrix = (name: 'uniformMatrix3fv' | 'uniformMatrix4fv', set = ctx[name] as Any) => { ctx[name] = ((l: unknown, turned: boolean, v: ArrayLike<number>) => { if (l instanceof Spot) { const { pack: p, at, cols } = l, d = p.data, n = v.length; if (cols === 4) for (let i = 0; i < n; i++) d[at + i] = v[i]!; else for (let i = 0, k = at; i < n; i += 3, k += 4) { d[k] = v[i]!; d[k + 1] = v[i + 1]!; d[k + 2] = v[i + 2]!; } touch(p, at, at + (n / cols) * 4); } else set.call(ctx, l as never, turned as never, v as never); }) as never; }; matrix('uniformMatrix3fv'); matrix('uniformMatrix4fv');

  // Zeichnen: vorher das Gesammelte hinüber
  const flush = () => { if (now && now.to) now.send(ctx, program!, getUniformLocation, uniform4fv); }, before = (o: object, k: string) => ahead(o as Record<string, Any>, k, flush);
  for (const k of DRAWS) before(ctx, k); withMultiDraw(ctx, before);
  return () => { stop(); reset(); };
}
