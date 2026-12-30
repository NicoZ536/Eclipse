import type { Shape } from '../section';

/** Farbe mit Stärke: `k` über 1 leuchtet stärker, als ein Farbwert allein es kann */
export interface Tone { c: string; k: number }
export type ParamValue = number | number[] | Tone;
/** Textur: eigenes Bild des Projekts oder eine, die ein anderes Material des Spiels trägt */
export type TexRef = { img: string } | { mat: string; uni: string };
/** Farbabgleich, der auf jedes Material passt, gleich welcher Shader es zeichnet */
export interface Look { /** Einfärbung, weiß = keine */ tint?: string; /** 1 = wie im Spiel */ bright?: number; sat?: number; contrast?: number; /** Grad */ hue?: number; opacity?: number; /** Dichte der Schraffur, 1 = wie im Spiel */ hatch?: number }
export interface Overlay { tex: TexRef; /** Kantenlänge einer Kachel in Metern */ size: number; /** 0..1 */ k: number; mode: 'multiply' | 'replace' }
export const SIDES = ['front', 'back', 'double'] as const;
export const BLENDS = ['normal', 'additive', 'multiply', 'none'] as const;
export interface MatProps { side?: (typeof SIDES)[number]; blending?: (typeof BLENDS)[number]; wireframe?: boolean; depthWrite?: boolean; depthTest?: boolean; hidden?: boolean; color?: Tone; emissive?: Tone }
export interface ShaderText { vertex: string; fragment: string }
/** Abweichungen eines Materials vom Spiel. Geführt wird es unter seinem stabilen Namen (pack/view/materials/names.ts) */
export interface MatEdit { look?: Look; props?: MatProps; uniforms?: Record<string, ParamValue>; textures?: Record<string, TexRef>; overlay?: Overlay; /** je Fassung des Shaders, Schlüssel = Prüfsumme des ursprünglichen Textes */ shaders?: Record<string, ShaderText> }
/** Eigenes Material: Kopie eines vorhandenen (`of`) oder schlichte Fläche im Stil des Spiels (`of` leer) */
export interface OwnMaterial { name: string; of: string }
export interface ImageEntry { name: string; url: string; w: number; h: number }
export interface MaterialsData {
  /** Stil des ganzen Bildes je Gebiet, `*` = überall */ style: Record<string, Record<string, ParamValue>>;
  edits: Record<string, MatEdit>; own: Record<string, OwnMaterial>; /** Material → Ersatz (`eigen.<id>` oder ein anderes Material) */ swaps: Record<string, string>; images: Record<string, ImageEntry>;
}

/** Stellgröße des Bildstils. `set` ersetzt den Wert des Spiels, `mul` vervielfacht ihn, weil das Spiel ihn je Bildgröße selbst bestimmt. */
export interface StyleParam { id: string; label: string; group: string; hint: string; kind: 'number' | 'color'; mode: 'set' | 'mul'; min: number; max: number; step: number; /** Farbe im Anzeigefarbraum statt linear */ shown?: boolean }
const num = (group: string, id: string, label: string, min: number, max: number, hint: string, mode: 'set' | 'mul' = 'set'): StyleParam => ({ id, label, group, hint, kind: 'number', mode, min, max, step: 0.01 }), col = (group: string, id: string, label: string, hint: string, shown = false): StyleParam => ({ id, label, group, hint, kind: 'color', mode: 'set', min: 0, max: 8, step: 0.01, shown });
const INK = 'Kupferstich', EDGE = 'Umrisse', TONE = 'Farbstimmung', PAPER = 'Papier und Bild', AIR = 'Licht und Luft';
export const STYLE: readonly StyleParam[] = [
  num(INK, 'hatch', 'Schraffur', 0, 1.6, 'Deckkraft der Stichlinien auf Figuren und Kulissen; 0 = flächig koloriert'), num(INK, 'linePx', 'Linienabstand', 0.4, 4, 'Vielfaches des üblichen Abstands: kleiner = feiner gestochen', 'mul'), col(INK, 'ink', 'Tusche', 'Farbe von Umriss und Schraffur, im Stil des Spiels ein Violettschwarz'), col(INK, 'paper', 'Papierton', 'Tönung beleuchteter Flächen'),
  num(EDGE, 'edge', 'Umrisslinie', 0, 1, 'Deckkraft der Tuschekontur um alle Formen'), num(EDGE, 'edgePx', 'Strichstärke', 0.5, 5, 'Vielfaches der üblichen Breite der Kontur', 'mul'), num(EDGE, 'hullPx', 'Umriss der Figuren', 0, 5, 'Vielfaches der üblichen Breite des Rands um Figuren', 'mul'), col(EDGE, 'rim', 'Koronakante', 'Heller Rand auf der Seite der schwarzen Sonne', true),
  num(TONE, 'sat', 'Sättigung', 0, 2, '1 = unverändert, 0 = Schwarzweiß'), col(TONE, 'shade', 'Tönung der Tiefen', 'Wird den dunklen Stellen zugegeben', true), col(TONE, 'light', 'Tönung der Lichter', 'Färbt die hellen Stellen', true), num(TONE, 'exposure', 'Belichtung', 0.2, 3, 'Vielfaches der Belichtung dieses Gebiets', 'mul'),
  num(PAPER, 'grain', 'Papierkorn', 0, 5, 'Stärke des Korns; 1 = wie im Spiel, 0 = glatt'), num(PAPER, 'bloom', 'Leuchthof', 0, 2, 'Schein um helle Stellen (nicht auf Stufe Niedrig)'), num(PAPER, 'vignette', 'Dunkler Bildrand', 0, 1, 'Abdunklung zum Rand hin'),
  col(AIR, 'fog', 'Nebel', 'Farbe der Ferne'), col(AIR, 'fogDeep', 'Nebel in der Tiefe', 'Farbe des Dunsts am Boden und im Abgrund'), num(AIR, 'fogNear', 'Nebel beginnt', 0, 120, 'Abstand in Metern'), num(AIR, 'fogFar', 'Nebel deckt', 1, 200, 'Abstand in Metern, ab dem nichts mehr zu sehen ist'), col(AIR, 'moon', 'Himmelslicht', 'Farbe und Stärke des gerichteten Lichts auf der Umgebung'), col(AIR, 'accent', 'Akzentfarbe', 'Leuchtfarbe des Gebiets'), num(AIR, 'wet', 'Nässe', 0, 1, 'Glanz auf Böden und Steinen'), num(AIR, 'wind', 'Wind', 0, 4, 'Bewegung von Gras, Laub und Tuch'),
];
/** Fertige Farbsätze; jeder setzt nur, was er braucht */
export const PALETTES: readonly { id: string; label: string; values: Record<string, ParamValue> }[] = [
  { id: 'sepia', label: 'Alter Druck', values: { sat: 0.35, light: { c: '#ffe9bd', k: 1.05 }, shade: { c: '#3a2413', k: 1 }, ink: { c: '#2a1a10', k: 1 }, paper: { c: '#f6e3b8', k: 1 }, grain: 2 } },
  { id: 'night', label: 'Mondnacht', values: { sat: 0.75, light: { c: '#c4d6ff', k: 1 }, shade: { c: '#0e1b45', k: 1 }, exposure: 0.8, vignette: 0.5 } },
  { id: 'blood', label: 'Blutmond', values: { sat: 0.9, light: { c: '#ffc9b0', k: 1 }, shade: { c: '#4a0d18', k: 1 }, rim: { c: '#ff7a5a', k: 1 }, vignette: 0.55 } },
  { id: 'frost', label: 'Frost', values: { sat: 0.6, light: { c: '#e4f3ff', k: 1.05 }, shade: { c: '#16344a', k: 1 }, rim: { c: '#bfe4ff', k: 1 } } },
  { id: 'plate', label: 'Reiner Stich', values: { sat: 0, hatch: 1.4, edge: 1, edgePx: 1.5, light: { c: '#fff6e0', k: 1.1 }, paper: { c: '#ffffff', k: 1 }, bloom: 0.15 } },
  { id: 'vivid', label: 'Kräftig koloriert', values: { sat: 1.35, exposure: 1.1, hatch: 0.8 } },
  { id: 'flat', label: 'Ohne Schraffur', values: { hatch: 0, grain: 0 } },
];

export const isTone = (v: unknown): v is Tone => !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Tone).c === 'string';
const HEX = /^#[0-9a-f]{6}$/i, NAME = /^[\p{L}\p{N}._:*\- ]{1,120}$/u, IMAGE = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i, TEXT_MAX = 200_000, IMAGE_MAX = 3_000_000;
const fail = (t: string): never => { throw new Error(t); };
type Raw = Record<string, unknown>;
const obj = (v: unknown, what: string): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : fail(`${what} fehlt oder ist unlesbar.`));
const real = (v: unknown, what: string, min = -1e6, max = 1e6): number => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : fail(`${what}: ${String(v)} ist kein zulässiger Wert.`));
const tone = (v: unknown, what: string): Tone => { const t = obj(v, what); if (typeof t.c !== 'string' || !HEX.test(t.c)) fail(`${what}: Die Farbe ist unlesbar.`); return { c: t.c as string, k: real(t.k ?? 1, what, 0, 100) }; };
const param = (v: unknown, what: string): ParamValue => (typeof v === 'number' ? real(v, what) : Array.isArray(v) ? (v.length && v.length <= 16 ? v.map((x) => real(x, what)) : fail(`${what}: falsche Länge.`)) : tone(v, what));
const label = (v: unknown, what: string): string => (typeof v === 'string' && NAME.test(v) ? v : fail(`${what}: „${String(v).slice(0, 40)}“ ist kein zulässiger Name.`));
const mapped = <T>(v: unknown, what: string, fn: (v: unknown, key: string) => T): Record<string, T> => Object.fromEntries(Object.entries(obj(v ?? {}, what)).map(([k, x]) => [label(k, what), fn(x, k)]));
const texture = (v: unknown, what: string): TexRef => { const t = obj(v, what); return typeof t.img === 'string' ? { img: label(t.img, what) } : { mat: label(t.mat, what), uni: label(t.uni, what) }; };
const LOOK: Record<Exclude<keyof Look, 'tint'>, [number, number]> = { bright: [0, 8], sat: [0, 4], contrast: [0, 4], hue: [-180, 180], opacity: [0, 1], hatch: [0, 4] };

function checkEdit(raw: unknown, key: string): MatEdit {
  const r = obj(raw, `Material „${key}“`), out: MatEdit = {}, what = `Material „${key}“`;
  if (r.look) { const l = obj(r.look, what), o: Look = {}; if (l.tint !== undefined) o.tint = typeof l.tint === 'string' && HEX.test(l.tint) ? l.tint : fail(`${what}: Die Einfärbung ist unlesbar.`); for (const [k, [min, max]] of Object.entries(LOOK) as [keyof typeof LOOK, [number, number]][]) if (l[k] !== undefined) o[k] = real(l[k], what, min, max); if (Object.keys(o).length) out.look = o; }
  if (r.props) {
    const p = obj(r.props, what), o: MatProps = {}; if (p.side !== undefined) o.side = SIDES.find((s) => s === p.side) ?? fail(`${what}: unbekannte Seite.`); if (p.blending !== undefined) o.blending = BLENDS.find((s) => s === p.blending) ?? fail(`${what}: unbekannte Mischung.`);
    for (const k of ['wireframe', 'depthWrite', 'depthTest', 'hidden'] as const) if (p[k] !== undefined) o[k] = !!p[k]; for (const k of ['color', 'emissive'] as const) if (p[k] !== undefined) o[k] = tone(p[k], what); if (Object.keys(o).length) out.props = o;
  }
  if (r.uniforms) { const u = mapped(r.uniforms, what, (v) => param(v, what)); if (Object.keys(u).length) out.uniforms = u; }
  if (r.textures) { const t = mapped(r.textures, what, (v) => texture(v, what)); if (Object.keys(t).length) out.textures = t; }
  if (r.overlay) { const o = obj(r.overlay, what); out.overlay = { tex: texture(o.tex, what), size: real(o.size, what, 0.01, 1000), k: real(o.k, what, 0, 1), mode: o.mode === 'replace' ? 'replace' : 'multiply' }; }
  if (r.shaders) { const s = mapped(r.shaders, what, (v) => { const t = obj(v, what); if (typeof t.vertex !== 'string' || typeof t.fragment !== 'string' || t.vertex.length > TEXT_MAX || t.fragment.length > TEXT_MAX) fail(`${what}: Der Shadertext fehlt oder ist zu lang.`); return { vertex: t.vertex as string, fragment: t.fragment as string }; }); if (Object.keys(s).length) out.shaders = s; }
  return out;
}
export const shape: Shape<MaterialsData> = {
  id: 'materials', title: 'Materialien und Bildstil', empty: () => ({ style: {}, edits: {}, own: {}, swaps: {}, images: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt Materialien'), known = new Set(STYLE.map((p) => p.id)), out: MaterialsData = { style: {}, edits: {}, own: {}, swaps: {}, images: {} };
    for (const [place, values] of Object.entries(mapped(r.style, 'Bildstil', (v) => mapped(v, 'Bildstil', (x) => param(x, 'Bildstil'))))) { const l = Object.entries(values).filter(([id]) => known.has(id)); if (l.length) out.style[place] = Object.fromEntries(l); }
    for (const [key, e] of Object.entries(mapped(r.edits, 'Materialien', checkEdit))) if (Object.keys(e).length) out.edits[key] = e;
    out.own = mapped(r.own, 'Eigene Materialien', (v) => { const o = obj(v, 'Eigenes Material'); return { name: String(o.name ?? 'Material').slice(0, 80), of: o.of ? label(o.of, 'Eigenes Material') : '' }; });
    out.edits = spared(out.edits); out.swaps = spared(mapped(r.swaps, 'Austausch', (v) => label(v, 'Austausch')));
    out.images = mapped(r.images, 'Bilder', (v) => { const o = obj(v, 'Bild'); if (typeof o.url !== 'string' || !IMAGE.test(o.url) || o.url.length > IMAGE_MAX) fail('Ein Bild ist unlesbar oder zu groß.'); return { name: String(o.name ?? 'Bild').slice(0, 80), url: o.url as string, w: real(o.w, 'Bild', 1, 8192), h: real(o.h, 'Bild', 1, 8192) }; });
    return out;
  },
  count: (d) => Object.values(d.style).reduce((n, v) => n + Object.keys(v).length, 0) + Object.keys(d.edits).length + Object.keys(d.own).length + Object.keys(d.swaps).length,
};

/** Stil, der in einem Gebiet gilt: überall Gesetztes, darüber das des Gebiets */
export const styleAt = (d: Readonly<MaterialsData>, place: string): Record<string, ParamValue> => ({ ...d.style['*'], ...d.style[place] });
/** Kuschel und Gizmo behalten Fell und Farbe: Sie werden nicht umgefärbt, nicht durchsichtig, nicht ausgeblendet und tragen kein fremdes Material. Eine Änderung an allen Figuren lässt sie aus. */
export const isCatMaterial = (key: string): boolean => /^figur\.(npc_)?cat_|kuschel|gizmo/i.test(key);
export const CAT_MATERIAL = 'Den Katern stößt nichts zu: Kuschel und Gizmo behalten Fell und Farbe.';
const spared = <T,>(l: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(l).filter(([k]) => k.startsWith('eigen.') || !isCatMaterial(k)));
/** Abweichungen eines Materials: erst alle seiner Art (`figur.*`), darüber seine eigenen */
export function editFor(d: Readonly<MaterialsData>, key: string): MatEdit | null {
  if (!key.startsWith('eigen.') && isCatMaterial(key)) return null;
  const wide = d.edits[`${key.slice(0, key.indexOf('.'))}.*`], own = d.edits[key]; if (!wide || !own) return own ?? wide ?? null;
  return { ...wide, ...own, look: { ...wide.look, ...own.look }, props: { ...wide.props, ...own.props }, uniforms: { ...wide.uniforms, ...own.uniforms }, textures: { ...wide.textures, ...own.textures }, shaders: { ...wide.shaders, ...own.shaders } };
}
/** Prüfsumme eines Textes, kurz und auf jedem Gerät gleich */
export function sum(s: string): string { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return (x >>> 0).toString(36); }
