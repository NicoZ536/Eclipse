/**
 * Verzeichnis aller Dateien des Spiels für den Asset Browser: Größe, Prüfsumme, Maße, gemessene Werte und die Stellen im Quelltext, an denen ihr Name vorkommt.
 * Es entsteht beim Bau des Editors als eigene Datei (`virtual:editor-verzeichnis`) und kommt nie in das Spiel. Beim Entwickeln rechnet es der erste Aufruf.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import type { Plugin } from 'vite';
import { SOUNDS, MANIFEST } from '../../src/audio/manifest';

export interface DirFile {
  /** Pfad im Projekt */ p: string; /** Größe in Byte */ n: number; /** Größe auf dem Weg zum Spieler, wenn gepackt */ z?: number; /** Prüfsumme des Inhalts */ h: string;
  /** Bild: Maße */ i?: [w: number, h: number]; /** Klang: Dauer s, Lautheit LUFS, Spitze dBTP, Hauptton Hz; null = nicht gemessen */ s?: [dur: number, lufs: number | null, peak: number | null, tone: number | null];
  /** Modell: Dreiecke nah, Spielansicht, fern; Punkte, Knochen, Farbflächen, Höhe in m */ m?: { t: [number, number, number]; v: number; b: number; l: number; y: number; k: string };
}
export interface Directory { files: DirFile[]; /** Quelltexte */ sources: string[]; /** Name → Fundstellen als Paare aus Nummer des Quelltexts und Zeile; `*` vorn: aus einem zusammengesetzten Namen */ words: Record<string, number[]>; patterns: Record<string, number[]>; /** Klang → wozu er da ist und was ihn auslöst, aus tools/audio */ texts: Record<string, [what: string, trigger: string]>; /** Namen von Effekten, die Regeln und Daten auslösen, mit Fundstelle */ effects: Record<string, number[]> }
export const VIRTUAL = 'virtual:editor-verzeichnis';

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const FILE = /\.(png|webp|jpe?g|svg|woff2|mp3|bin|webmanifest)$/;
/** Bilder in Punkten, gelesen aus den Kopfdaten */
export function sizeOf(b: Buffer, ext: string): [number, number] | undefined {
  if (ext === 'png' && b.length > 24) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (ext === 'svg') { const m = /viewBox="([^"]+)"/.exec(b.toString('utf8'))?.[1]?.split(/[\s,]+/).map(Number); return m?.length === 4 ? [m[2]!, m[3]!] : undefined; }
  if (ext === 'webp' && b.toString('latin1', 0, 4) === 'RIFF') { const kind = b.toString('latin1', 12, 16); if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (kind === 'VP8L') { const x = b.readUInt32LE(21); return [(x & 0x3fff) + 1, ((x >> 14) & 0x3fff) + 1]; } }
  return undefined;
}
/** Dauer einer MP3 in s, Rahmen für Rahmen gezählt */
export function lengthOf(b: Buffer): number {
  const RATES = [[11025, 12000, 8000], [], [22050, 24000, 16000], [44100, 48000, 32000]], V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]; let s = 0;
  for (let i = 0; i + 4 < b.length; ) { const v = (b[i + 1]! >> 3) & 3, rate = RATES[v]![(b[i + 2]! >> 2) & 3], kbps = (v === 3 ? V1 : V2)[b[i + 2]! >> 4]; if (b[i] !== 0xff || (b[i + 1]! & 0xe6) !== 0xe2 || !rate || !kbps) { i++; continue; } i += Math.floor(((v === 3 ? 144 : 72) * kbps * 1000) / rate) + ((b[i + 2]! >> 1) & 1); s += (v === 3 ? 1152 : 576) / rate; } return Math.round(s * 1000) / 1000;
}
/** Kopfdaten eines Modells (src/render/imported/format.ts) und die Zahl der Dreiecke je Liste */
export function modelOf(b: Buffer): DirFile['m'] {
  if (b.length < 8 || b.readUInt32LE(0) !== 0x314d4452) return undefined; const size = b.readUInt32LE(4), head = JSON.parse(b.toString('utf8', 8, 8 + size)) as { kind: string; n: number; places: number; origin: number[]; step: number; looks: unknown[]; bones?: string[] };
  let at = 8 + size; const field: Buffer[] = []; for (let i = 0; i < 9; i++) { const n = b.readUInt32LE(at); field.push(b.subarray(at + 4, at + 4 + n)); at += 4 + n; }
  const first = (f: Buffer) => { let v = 0, s = 1, i = 0; for (;;) { const x = f[i++]!; v += (x & 127) * s; if (x < 128) return v; s *= 128; } };
  // Höhe: die Lagen stehen je Achse als Unterschiede hintereinander, die zweite Achse ist oben
  const pos = field[1]!; let i = 0, lo = Infinity, hi = -Infinity; for (let axis = 0; axis < 2; axis++) { let value = 0; for (let k = 0; k < head.places; k++) { let v = 0, s = 1; for (;;) { const x = pos[i++]!; v += (x & 127) * s; if (x < 128) break; s *= 128; } value += v % 2 ? -(v + 1) / 2 : v / 2; if (axis) { lo = Math.min(lo, value); hi = Math.max(hi, value); } } }
  return { t: [first(field[8]!), first(field[7]!), first(field[6]!)], v: head.n, b: head.bones?.length ?? 0, l: head.looks.length, y: Math.round((hi - lo) * head.step * 100) / 100, k: head.kind };
}

/** Texte in Anführungszeichen und Schlüssel von Objekten mit ihrer Zeile; Kommentare zählen nicht */
export function wordsIn(code: string): { words: [string, number][]; templates: [string, number][] } {
  const words: [string, number][] = [], templates: [string, number][] = []; let line = 1, last = 0; const at = (i: number) => { for (; last < i; last++) if (code.charCodeAt(last) === 10) line++; return line; };
  const RE = /\/\*[^]*?\*\/|\/\/[^\n]*|'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`|([A-Za-z_]\w*)(?=\??\s*:(?!:))/g;
  for (let m = RE.exec(code); m; m = RE.exec(code)) { const text = m[1] ?? m[2] ?? m[3] ?? m[4]; if (text === undefined) continue; const l = at(m.index); if (m[3] !== undefined && text.includes('${')) templates.push([text, l]); let k = l; for (const row of text.split('\n')) { for (const w of row.match(/[A-Za-z][\w-]*/g) ?? []) if (w.length > 2) words.push([w, k]); k++; } }
  return { words, templates };
}
/** Muster eines zusammengesetzten Namens (`boss_${id}_roar`); null, wenn zu wenig Festes darin steht */
export function patternOf(t: string): RegExp | null { if (!/^[\w${}().?:|&!=<>'"\s[\]+,/-]+$/.test(t)) return null; const parts = t.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/); if (parts.length < 2 || parts.some((p) => !/^\w*$/.test(p)) || !parts.some((p) => p.replace(/_/g, '').length >= 2 && p.includes('_'))) return null; return new RegExp(`^${parts.join('[a-z0-9_]+')}$`); }

/** Quelltexte ohne eigene Aussage: Verzeichnisse nennen jede Datei, der Editor benutzt sie nicht im Spiel */ const SILENT = /^src\/(editor|pack)\/|^src\/audio\/manifest\.ts$|^src\/render\/imported\/table\.ts$/;
const MOST = 80;
export function buildDirectory(root: string): Directory {
  const path = (f: string) => relative(root, f).split(sep).join('/'), read = (f: string) => JSON.parse(readFileSync(join(root, f), 'utf8')) as Record<string, [number, number, number, number | null]>, heard = read('tools/audio/messwerte.json'), uttered = read('tools/audio/laute.messwerte.json');
  const files = ['public', 'src/ui', 'src/render/imported'].flatMap((d) => walk(join(root, d))).filter((f) => FILE.test(f)).sort().map((f): DirFile => {
    const p = path(f), b = readFileSync(f), ext = p.slice(p.lastIndexOf('.') + 1), out: DirFile = { p, n: b.length, h: createHash('sha256').update(b).digest('hex').slice(0, 12) }; if (ext === 'bin' || ext === 'svg') out.z = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }).length;
    const i = sizeOf(b, ext); if (i) out.i = i; if (ext === 'bin') out.m = modelOf(b); if (ext === 'mp3') { const key = p.slice('public/audio/'.length), s = heard[key] ?? uttered[key.slice('voice/'.length, -4)]; out.s = s ? [s[0], s[1], s[2], key.startsWith('voice/') ? null : s[3]] : [lengthOf(b), null, null, null]; } return out;
  });
  const stem = (p: string) => p.slice(p.lastIndexOf('/') + 1).replace(/\.\w+$/, ''), names = new Set<string>([...Object.keys(SOUNDS), ...Object.keys(MANIFEST.music), ...Object.keys(MANIFEST.voice), ...files.map((f) => stem(f.p)).filter((s) => s.length > 2)]);
  for (const f of ['src/contracts/ids.ts', 'src/render/figures/packs.ts', 'src/render/figures/models/index.ts']) for (const [w] of wordsIn(readFileSync(join(root, f), 'utf8')).words) if (/^[a-z][a-z0-9_]+$/.test(w)) names.add(w);
  const sources: string[] = [], effects: Record<string, number[]> = Object.create(null), words: Record<string, number[]> = Object.create(null), patterns: Record<string, number[]> = Object.create(null), sounds = Object.keys(SOUNDS);
  const note = (to: Record<string, number[]>, w: string, s: number, l: number) => { const at = (to[w] ??= []); if (at.length < MOST * 2 && !(at[at.length - 2] === s && at[at.length - 1] === l)) at.push(s, l); };
  const stems = files.filter((f) => /\.(png|webp|jpe?g|svg|woff2)$/.test(f.p)).map((f) => stem(f.p)), pages = readdirSync(root).filter((x) => /\.(html|webmanifest)$/.test(x)).map((x) => join(root, x));
  for (const f of [...pages, join(root, 'public/manifest.webmanifest'), ...walk(join(root, 'src'))].filter((x) => /\.(ts|css|html|webmanifest)$/.test(x)).sort()) {
    const p = path(f); if (SILENT.test(p)) continue; const s = sources.length, code = readFileSync(f, 'utf8'), found = wordsIn(code); let any = false; if (/^src\/(sim|data)\//.test(p)) for (const m of code.matchAll(/\bfx: '([a-z][a-z0-9_]+)'/g)) { note(effects, m[1]!, s, code.slice(0, m.index).split('\n').length); any = true; }
    for (const [w, l] of found.words) if (names.has(w)) { note(words, w, s, l); any = true; }
    // Dateinamen aus Teilen: `andenken/bild_${id}.webp`
    for (const [t, l] of found.templates) if (/\.(png|webp|jpe?g|svg|woff2)$/.test(t)) { const re = patternOf(t.slice(t.lastIndexOf('/') + 1).replace(/\.\w+$/, '')); if (re) for (const n of stems) if (re.test(n)) { note(patterns, n, s, l); any = true; } }
    if (p.startsWith('src/audio/') || p.startsWith('src/film/')) for (const [t, l] of found.templates) { const re = patternOf(t); if (re) for (const n of sounds) if (re.test(n)) { note(patterns, n, s, l); any = true; } } if (any) sources.push(p); else for (const o of [words, patterns]) for (const k in o) if (o[k]![o[k]!.length - 2] === s) delete o[k];
  }
  const texts: Record<string, [string, string]> = {}; for (const f of readdirSync(join(root, 'tools/audio/listen')).sort()) for (const [n, v] of Object.entries(JSON.parse(readFileSync(join(root, 'tools/audio/listen', f), 'utf8')) as Record<string, { zweck?: string; ausloeser?: string }>)) if (v?.zweck) texts[n] = [v.zweck, v.ausloeser ?? ''];
  const film = JSON.parse(readFileSync(join(root, 'tools/audio/film.json'), 'utf8')) as { takes: { speaker: string; segments: [string, number, string][] }[] }; for (const t of film.takes) for (const [file, , text] of t.segments) texts[file] = [text.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(), `Film, gesprochen von ${t.speaker}`];
  return { files, sources, words, patterns, texts, effects };
}

export function assetDirectory(): Plugin {
  let root = process.cwd(), text: string | null = null; const id = `\0${VIRTUAL}`;
  return { name: 'editor-verzeichnis', configResolved(c) { root = c.root; }, resolveId: (s) => (s === VIRTUAL ? id : null), load: (s) => (s === id ? (text ??= `export default JSON.parse(${JSON.stringify(JSON.stringify(buildDirectory(root)))});`) : null) };
}
