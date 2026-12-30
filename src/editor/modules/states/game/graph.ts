/**
 * Packt ein beliebiges Geflecht von Objekten als reines JSON und baut es wieder auf: Verweise, Kreise, Map, Set und Zahlenfelder bleiben, wie sie sind.
 * Zwei Dinge lassen sich nicht aufschreiben und werden darum nur benannt: Festes des Spiels (Register, Karte) über `Names`, Funktionen über ihren Platz und Text.
 * Beim Aufbauen werden vorhandene Objekte wiederverwendet. Nur so bleiben Funktionen gültig, die sich Akteure oder Kämpfe der Welt gemerkt haben.
 */
export type Prim = null | boolean | number | string;
/** Einfacher Wert, `[n]` = Knoten n, `['u']` undefined, `['n', …]` besondere Zahl, `['x', Name]` Festes, `['h']` Lücke */
export type Val = Prim | [number] | ['u'] | ['h'] | ['n', string] | ['x', string];
export type Node =
  | { o: Record<string, Val>; /** Klasse, fehlt bei einfachen Objekten */ c?: string } | { a: Val[] } | { m: [Val, Val][] } | { s: Val[] }
  | { /** Zahlenfeld */ t: string; b: string } | { /** Funktion: Prüfsumme ihres Textes */ f: string; name: string };
export interface Packed { root: Val; nodes: Node[] }

/** Benennt, was zum Spiel selbst gehört und in jeder Sitzung wieder da ist. */
export interface Names { of(o: object): string | undefined; find(name: string): unknown }
/** Nichts gilt als fest: für Karten und zum Vergleichen */ export const NO_NAMES: Names = { of: () => undefined, find: () => undefined };
/** Eigene Klassen, die im Zustand vorkommen */
export type Kinds = Record<string, object>;
export interface PackResult { packed: Packed; /** Objekt je Knoten, solange es lebt */ live: object[]; /** Knoten, die Funktionen sind */ loose: number[] }

const ARRAYS = { Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array } as const;
type NumArray = InstanceType<(typeof ARRAYS)[keyof typeof ARRAYS]>;

export function toBase64(b: Uint8Array): string { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
export function fromBase64(s: string): Uint8Array { const t = atob(s), out = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) out[i] = t.charCodeAt(i); return out; }
/** 53 Bit Streuwert, genügt zum Wiedererkennen */
export function digest(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** Auch Werte aus dem äußeren Fenster des Editors sollen gelten; dort heißt `Map` dasselbe, ist aber eine andere Klasse */
const tag = (o: unknown) => Object.prototype.toString.call(o), isMap = (o: unknown): o is Map<unknown, unknown> => tag(o) === '[object Map]', isSet = (o: unknown): o is Set<unknown> => tag(o) === '[object Set]';
const texts = new WeakMap<object, string>();
const textOf = (f: object): string => { let t = texts.get(f); if (t === undefined) texts.set(f, (t = digest(Function.prototype.toString.call(f)))); return t; };
const special = (v: number) => (Number.isFinite(v) && !Object.is(v, -0) ? v : (['n', Object.is(v, -0) ? '-0' : String(v)] as ['n', string]));

export function pack(root: unknown, names: Names, kinds: Kinds): PackResult {
  const nodes: Node[] = [], live: object[] = [], loose: number[] = [], seen = new Map<object, number>(), protos = new Map(Object.entries(kinds).map(([n, p]) => [p, n]));
  const put = (v: unknown): Val => {
    switch (typeof v) { case 'number': return special(v); case 'string': case 'boolean': return v; case 'undefined': return ['u']; case 'object': case 'function': break; default: throw new Error(`Wert der Art ${typeof v} lässt sich nicht sichern.`); }
    if (v === null) return null; const o = v as object, known = seen.get(o); if (known !== undefined) return [known]; const name = names.of(o); if (name !== undefined) return ['x', name];
    const id = nodes.length; seen.set(o, id); live.push(o);
    if (typeof o === 'function') { nodes.push({ f: textOf(o), name: (o as { name: string }).name }); loose.push(id); return [id]; }
    if (Array.isArray(o)) { const a: Val[] = []; nodes.push({ a }); for (let i = 0; i < o.length; i++) a.push(i in o ? put(o[i]) : ['h']); return [id]; }
    if (isMap(o)) { const m: [Val, Val][] = []; nodes.push({ m }); for (const [k, x] of o) m.push([put(k), put(x)]); return [id]; }
    if (isSet(o)) { const s: Val[] = []; nodes.push({ s }); for (const x of o) s.push(put(x)); return [id]; }
    if (ArrayBuffer.isView(o)) { const n = o as NumArray; nodes.push({ t: n.constructor.name, b: toBase64(new Uint8Array(n.buffer, n.byteOffset, n.byteLength)) }); return [id]; }
    const proto = Object.getPrototypeOf(o) as object | null, c = proto === Object.prototype || proto === null ? undefined : protos.get(proto);
    // Aus dem Rahmen betrachtet stammen einfache Objekte des äußeren Fensters von einem anderen `Object`
    if (!c && proto && Object.getPrototypeOf(proto) !== null) throw new Error(`Objekte der Klasse „${proto.constructor?.name ?? '?'}“ lassen sich nicht sichern.`);
    const f: Record<string, Val> = {}; nodes.push(c ? { o: f, c } : { o: f }); for (const k of Object.keys(o)) f[k] = put((o as Record<string, unknown>)[k]); return [id];
  };
  return { packed: { root: put(root), nodes }, live, loose };
}

export interface BuildResult { root: unknown; /** Funktionen, zu denen es hier kein Gegenstück gibt */ missing: string[] }
/** Kennung, an der sich Einträge einer Liste wiederfinden, auch wenn davor welche fehlen */
const idOf = (v: unknown): number | undefined => { const id = v && typeof v === 'object' ? (v as { id?: unknown }).id : undefined; return typeof id === 'number' ? id : undefined; };

/**
 * Baut das Geflecht wieder auf. `live`: die Objekte vom Sichern, wenn sie noch leben; dann gilt alles genau wie damals.
 * Sonst findet `onto` (der heutige Zustand an derselben Stelle) zu jedem Knoten ein Gegenstück am selben Platz; was fehlt, entsteht neu.
 */
export function build(p: Packed, names: Names, kinds: Kinds, o: { live?: readonly object[]; onto?: unknown } = {}): BuildResult {
  const made: (object | undefined)[] = o.live ? [...o.live] : new Array(p.nodes.length), missing: string[] = [], taken = new Set<object>();
  const at = (v: Val): number => (Array.isArray(v) && typeof v[0] === 'number' ? v[0] : -1);
  if (!o.live) {
    const fits = (n: Node, e: object): boolean => {
      if ('f' in n) return typeof e === 'function' && textOf(e) === n.f; if ('a' in n) return Array.isArray(e); if ('m' in n) return isMap(e); if ('s' in n) return isSet(e);
      if ('t' in n) return ArrayBuffer.isView(e) && e.constructor.name === n.t; if (typeof e !== 'object' || Array.isArray(e) || isMap(e) || isSet(e) || ArrayBuffer.isView(e)) return false; const proto = Object.getPrototypeOf(e) as object | null; return n.c ? proto === kinds[n.c] : proto === null || Object.getPrototypeOf(proto) === null;
    };
    const visited = new Set<number>();
    const pair = (v: Val, e: unknown): void => {
      const id = at(v); if (id < 0 || visited.has(id) || !e || (typeof e !== 'object' && typeof e !== 'function') || taken.has(e) || names.of(e) !== undefined) return; const n = p.nodes[id]!; if (!fits(n, e)) return;
      visited.add(id); made[id] = e; taken.add(e);
      if ('o' in n) for (const k of Object.keys(n.o)) pair(n.o[k]!, (e as Record<string, unknown>)[k]);
      else if ('a' in n) { const l = e as unknown[], by = new Map<number, unknown>(); for (const x of l) { const i = idOf(x); if (i !== undefined) by.set(i, x); } n.a.forEach((x, i) => { const c = at(x), node = c < 0 ? undefined : p.nodes[c], own = node && 'o' in node ? node.o.id : undefined; pair(x, typeof own === 'number' && by.size ? by.get(own) : l[i]); }); }
      else if ('m' in n) { const m = e as Map<unknown, unknown>, l = [...m]; n.m.forEach(([k, x], i) => { if (Array.isArray(k)) { pair(k, l[i]?.[0]); pair(x, l[i]?.[1]); } else pair(x, m.get(k)); }); }
      else if ('s' in n) { const l = [...(e as Set<unknown>)]; n.s.forEach((x, i) => pair(x, l[i])); }
    }; pair(p.root, o.onto);
  }
  p.nodes.forEach((n, i) => {
    if (made[i]) return;
    if ('f' in n) { missing.push(n.name || 'Funktion ohne Namen'); made[i] = () => undefined; } else if ('a' in n) made[i] = []; else if ('m' in n) made[i] = new Map(); else if ('s' in n) made[i] = new Set();
    else if ('t' in n) { const b = fromBase64(n.b), T = ARRAYS[n.t as keyof typeof ARRAYS]; if (!T) throw new Error(`Unbekanntes Zahlenfeld „${n.t}“`); made[i] = new T(b.buffer as ArrayBuffer); }
    else { if (n.c && !kinds[n.c]) throw new Error(`Unbekannte Klasse „${n.c}“`); made[i] = n.c ? (Object.create(kinds[n.c]!) as object) : {}; }
  });
  const get = (v: Val): unknown => { if (!Array.isArray(v)) return v; const k = v[0]; if (typeof k === 'number') return made[k]; if (k === 'u' || k === 'h') return undefined; if (k === 'n') return v[1] === '-0' ? -0 : Number(v[1]); const x = names.find(v[1]!); if (x === undefined) throw new Error(`„${v[1]}“ gibt es in dieser Fassung des Spiels nicht mehr.`); return x; };
  p.nodes.forEach((n, i) => {
    const e = made[i]!;
    if ('o' in n) { const t = e as Record<string, unknown>, keys = Object.keys(n.o), have = Object.keys(t); /* Die Reihenfolge der Felder zählt: Manche Schleife läuft darüber */ if (have.length !== keys.length || have.some((k, j) => k !== keys[j])) for (const k of have) delete t[k]; for (const k of keys) { if (k === '__proto__') throw new Error('Unzulässiger Name'); t[k] = get(n.o[k]!); } }
    else if ('a' in n) { const l = e as unknown[]; l.length = 0; n.a.forEach((v, j) => { if (Array.isArray(v) && v[0] === 'h') l.length = j + 1; else l[j] = get(v); }); }
    else if ('m' in n) { const m = e as Map<unknown, unknown>; m.clear(); for (const [k, v] of n.m) m.set(get(k), get(v)); }
    else if ('s' in n) { const s = e as Set<unknown>; s.clear(); for (const v of n.s) s.add(get(v)); }
    else if ('t' in n) { const v = e as NumArray, b = fromBase64(n.b); if (v.byteLength !== b.length) throw new Error('Das Zahlenfeld hat eine andere Länge.'); new Uint8Array(v.buffer, v.byteOffset, v.byteLength).set(b); }
  });
  return { root: get(p.root), missing };
}
/** Prüfsumme eines gepackten Geflechts: gleich genau dann, wenn alles gleich ist */
export const sum = (p: Packed): string => digest(JSON.stringify(p));
/** Lesbares, einfaches Abbild zum Ansehen und Vergleichen. Kreise und Verweise erscheinen als Kennung. */
/** So viele Einträge zeigt das Abbild höchstens. Ein fremder Zustand kann sich so verflechten, dass er ausgerollt keinen Speicher der Welt füllte. */ export const PLAIN_MOST = 3_000_000;
export function plain(p: Packed, depth = 40): unknown {
  let left = PLAIN_MOST; const open = new Set<number>(), go = (v: Val, d: number): unknown => {
    if (--left < 0) throw new Error('Dieser Zustand ist zu verflochten, um ihn lesbar zu zeigen.');
    if (!Array.isArray(v)) return v; const k = v[0]; if (k === 'u' || k === 'h') return undefined; if (k === 'n') return v[1]; if (k === 'x') return `→ ${v[1]}`; const id = k as number, n = p.nodes[id]!;
    if ('f' in n) return `ƒ ${n.name || 'Ablauf'}`; if ('t' in n) return `${n.t} (${n.b.length} Zeichen)`; if (open.has(id) || d > depth) return 'o' in n && typeof n.o.id === 'number' ? `→ #${n.o.id}` : '→ …';
    open.add(id); const out = 'a' in n ? n.a.map((x) => go(x, d + 1)) : 's' in n ? n.s.map((x) => go(x, d + 1)) : 'm' in n ? Object.fromEntries(n.m.map(([a, b]) => [String(go(a, d + 1)), go(b, d + 1)])) : Object.fromEntries(Object.entries(n.o).map(([a, b]) => [a, go(b, d + 1)])); open.delete(id); return out;
  }; return go(p.root, 0);
}
