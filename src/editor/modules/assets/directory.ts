import type { DirFile, Directory } from '../../../../tools/editor/verzeichnis';

/** Fundstelle eines Namens. `pattern`: Der Name entsteht dort aus Teilen (`boss_${id}_roar`) */ export interface Ref { file: string; line: number; pattern: boolean }
export const stemOf = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.\w+$/, '');
/** Name eines Klangs zu seiner Datei: `sfx/slam_2.mp3` → `slam` */ export const soundName = (path: string) => stemOf(path).replace(/_\d+$/, '');

/** Alles, was beim Bau über die Dateien des Spiels festgehalten wurde (tools/editor/verzeichnis.ts). */
export class Dir {
  readonly byPath = new Map<string, DirFile>(); private back: Map<number, Set<string>> | null = null; private twins_: Map<string, string[]> | null = null;
  constructor(readonly raw: Directory) { for (const f of raw.files) this.byPath.set(f.p, f); }
  refs(name: string): Ref[] { const read = (l: number[] | undefined, pattern: boolean): Ref[] => Array.from({ length: (l?.length ?? 0) / 2 }, (_, i) => ({ file: this.raw.sources[l![i * 2]!]!, line: l![i * 2 + 1]!, pattern })); return [...read(this.raw.words[name], false), ...read(this.raw.patterns[name], true)]; }
  /** Umgekehrt: welche Namen ein Quelltext nennt */
  uses(source: string): string[] { if (!this.back) { this.back = new Map(); for (const from of [this.raw.words, this.raw.patterns]) for (const [w, l] of Object.entries(from)) for (let i = 0; i < l.length; i += 2) { let s = this.back.get(l[i]!); if (!s) this.back.set(l[i]!, (s = new Set())); s.add(w); } } return [...(this.back.get(this.raw.sources.indexOf(source)) ?? [])].sort(); }
  /** Dateien mit genau demselben Inhalt */
  twins(path: string): string[] { if (!this.twins_) { this.twins_ = new Map(); for (const f of this.raw.files) this.twins_.set(f.h, [...(this.twins_.get(f.h) ?? []), f.p]); } const f = this.byPath.get(path); return f ? this.twins_.get(f.h)!.filter((p) => p !== path) : []; }
  text(id: string): [what: string, trigger: string] | undefined { return this.raw.texts[id]; }
}
let dir: Promise<Dir> | null = null;
export function directory(): Promise<Dir> { dir ??= import('virtual:editor-verzeichnis').then((m) => new Dir(m.default)); dir.catch(() => { dir = null; }); return dir; }

const nf = (d: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const fmt = {
  bytes: (n: number) => (n < 1000 ? `${n} B` : n < 1e6 ? `${nf(n < 1e4 ? 1 : 0).format(n / 1000)} kB` : `${nf(1).format(n / 1e6)} MB`), seconds: (s: number) => (s < 10 ? `${nf(2).format(s)} s` : s < 60 ? `${nf(1).format(s)} s` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} min`),
  db: (v: number) => `${v > 0 ? '+' : ''}${nf(1).format(v)} dB`, lufs: (v: number) => `${nf(1).format(v)} LUFS`, int: (v: number) => nf(0).format(v), num: (v: number, d = 2) => nf(d).format(v),
};
