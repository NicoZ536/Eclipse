import './standIns';
import type { ClassId } from '../contracts/ids';
import { MANIFEST } from './manifest';
import { infoOf } from './mix';
import { Larder, SoundCache } from './sounds';

/** Deckel für dekodierte Klänge je Posten in MiB (docs/SOUNDDESIGN.md, 9.1). Mit Hall 2,2, Stimme 3 und Musik 10 bleiben alle zusammen unter 56 MB; ab 60 beendet Safari den Tab. */
export const CAPS = { core: 13.3, kit: 3.7, party: 3.1, foes: 5, boss: 5.6, world: 2.9, ui: 4.4, fight: 6.4, loops: 4.8, demand: 5.6, air: 1.6 } as const;
/** Obergrenze für alle Posten und den Vorrat zusammen: 55,8 MB samt Hall, Stimme und Musik. Was die Lage verlangt, passt immer hinein (tests/audio.bank.test.ts); den Rest teilen sich Vorrat, Zufallsklänge und Orte. */ export const TOTAL = 38;
export type Post = keyof typeof CAPS;
export const MIB = 1024 * 1024;

/** Zufallsklänge der Welt: kommen und gehen, verdrängen darum nur einander */ const AIR = /^(sc_|sig_|wx_|far_)/;
/** Schleifen von Orten: liegen nur in der Nähe bereit. Alle übrigen Schleifen verlangt die Lage, sie dürfen im Kampf nie fehlen. */ const PLACE = /^(em_|wx_|loot_)/;
/** Posten eines Klangs nach Paket und Ladeart. Oberfläche: im Lager alles (bis 4,8), im Lauf rund 1,3. */
export function postOf(name: string, own: ClassId | null): Post {
  const s = infoOf(name), [kind, id] = s.pack.split(':');
  if (name.startsWith('ui_')) return 'ui'; if (s.loop) return PLACE.test(name) ? 'loops' : 'fight'; if (AIR.test(name)) return 'air'; if (s.load === 'demand') return 'demand'; if (kind === 'klasse') return id === own || !own ? 'kit' : 'party';
  return kind === 'fam' ? 'foes' : kind === 'boss' || kind === 'bosskern' ? 'boss' : kind === 'start' || kind === 'basis' ? 'ui' : kind === 'lauf' || kind === 'region' ? 'world' : 'core';
}
/** Gehört zu einer Lage und geht mit ihr; die übrigen Posten behalten, was Platz hat, das spart erneutes Dekodieren. */ const LEAVES: Post[] = ['kit', 'party', 'foes', 'boss', 'world', 'ui'];
/** Wird es eng, weicht zuerst Beiwerk; was die Lage verlangt, nie. */ const YIELDS: Post[] = ['air', 'loops', 'demand', 'fight', 'core', 'ui', 'world', 'party', 'boss', 'foes', 'kit'];

/** Dekodierte Klänge, nach Posten getrennt: Ein voller Boss verdrängt nie die eigenen Treffer. */
export class Bank {
  /** eigene Klasse; fremde Klassen zählen zum Posten `party` */ own: ClassId | null = null; /** Kampf läuft: Geholtes bleibt undekodiert im Vorrat, bis der Preloader es einzeln freigibt. */ held = false; readonly larder: Larder;
  private posts: Record<Post, SoundCache>; private recent = new Map<string, number[]>(); private wanted = new Set<string>(); private near = new Set<string>();
  constructor(base: string, ctx: BaseAudioContext) {
    this.larder = new Larder(base); this.posts = Object.fromEntries((Object.keys(CAPS) as Post[]).map((p) => [p, new SoundCache(base, ctx, Infinity, CAPS[p] * MIB, this.larder)])) as Record<Post, SoundCache>;
    for (const [p, c] of Object.entries(this.posts)) { c.held = () => this.held; c.wanted = p === 'loops' ? (f) => this.near.has(f) : (f) => this.wanted.has(f); }
  }
  /** Posten je Klang, gemerkt je eigener Klasse: Beim Vorladen fragt jedes Bild hundertfach danach */ private known = new Map<string, Post>(); private knownFor: ClassId | null = null;
  private cache(name: string) { if (this.knownFor !== this.own) { this.knownFor = this.own; this.known.clear(); } let p = this.known.get(name); if (!p) this.known.set(name, (p = postOf(name, this.own))); return this.posts[p]; }
  has(name: string) { const c = this.cache(name), files = MANIFEST.sfx[name]; if (files) for (const f of files) if (c.has(f)) return true; return false; }
  complete(name: string) { const c = this.cache(name); return MANIFEST.sfx[name]?.every((f) => c.has(f)) ?? true; }
  hasFile(name: string, file: string) { return this.cache(name).has(file); }
  /** Dauer der ersten Fassung in s, sobald sie dekodiert ist */
  duration(name: string): number | undefined { const f = MANIFEST.sfx[name]?.[0]; return f ? this.cache(name).get(f)?.duration : undefined; }
  /** Holt eine Datei, ohne sie zu dekodieren */ async stock(file: string) { const ok = await this.larder.stock(file); this.trim(); return ok; }
  /** Größe im Vorrat in Byte, 0 = liegt nicht dort */ weight(file: string) { return this.larder.size(file); }
  /** Zurzeit nicht zu bekommen */ failed(file: string) { return this.larder.blocked(file); } /** Endgültig nicht */ gone(file: string) { return this.larder.gone(file); }
  /** Liegt im Vorrat oder ist nicht zu bekommen */ stocked(file: string) { return this.larder.has(file) || this.larder.blocked(file); }
  /** Holt eine Fassung; ohne Angabe alle, von einer Schleife genau eine. `now` dekodiert auch im Kampf; das bestimmt allein der Preloader. */
  async load(name: string, file?: string, now = false): Promise<void> {
    const c = this.cache(name), { rate } = infoOf(name), files = file ? [file] : this.takes(name); if (c === this.posts.loops && !this.fits(name)) return; await Promise.all(files.map((f) => c.load(f, rate, now))); this.trim();
  }
  /** Hält die Obergrenze ein. */
  private trim() {
    let over = this.used() - TOTAL * MIB; for (const p of YIELDS) if (over > 0) over = this.posts[p].shrink(over); if (over > 0) this.posts.loops.shrink(over, true); // Orte weichen dem Kampf
  }
  /** Dateien, die ein Klang braucht: alle Fassungen; eine Schleife kommt mit einer aus. */
  takes(name: string): string[] { const files = MANIFEST.sfx[name] ?? []; if (files.length < 2 || !infoOf(name).loop) return files; const c = this.cache(name), i = files.findIndex((f) => c.has(f)); return [files[i < 0 ? Math.floor(Math.random() * files.length) : i]!]; }
  /** Hat neben allem, was nicht weicht, noch eine Schleife dieses Orts Platz? Sonst schweigt er, statt ein ständiges Laden auszulösen. */
  private fits(name: string) { if (this.has(name)) return true; const s = infoOf(name), size = (s.loop?.[0]?.[1] ?? 8) * s.rate * 4; let fixed = 0; for (const c of Object.values(this.posts)) fixed += c.fixed; return this.posts.loops.fixed + size <= CAPS.loops * MIB && fixed + size <= TOTAL * MIB; }
  private used() { let s = this.larder.bytes; for (const p in this.posts) s += this.posts[p as Post].bytes; return s; }
  /** Zufällige geladene Fassung, möglichst keine der beiden letzten; `want` verlangt eine bestimmte. `take` zählt wie im Verzeichnis. */
  pick(name: string, want?: number): { buffer: AudioBuffer; take: number } | null {
    const files = MANIFEST.sfx[name]; if (!files?.length) return null; const c = this.cache(name), last = this.recent.get(name) ?? [];
    if (want !== undefined) { const buffer = files[want] ? c.get(files[want]) : null; if (!buffer) return null; this.recent.set(name, [want, ...last].slice(0, 2)); return { buffer, take: want }; }
    let ready = files.flatMap((f, i) => (c.has(f) ? [i] : [])); if (!ready.length) return null;
    for (const skip of last) if (ready.length > 1) ready = ready.filter((i) => i !== skip);
    const take = ready[Math.floor(Math.random() * ready.length)]!; this.recent.set(name, [take, ...last].slice(0, 2)); return { buffer: c.get(files[take]!)!, take };
  }
  /** Neue Lage: `names` darf nicht mehr weichen, der Rest des alten Gebiets geht. `stock`: liegt nur im Vorrat. */
  want(names: Iterable<string>, stock: Iterable<string> = []) {
    this.wanted = new Set([...names].flatMap((n) => MANIFEST.sfx[n] ?? [])); for (const p of LEAVES) this.posts[p].keep((f) => this.wanted.has(f));
    const later = new Set([...stock].flatMap((n) => MANIFEST.sfx[n] ?? [])); this.larder.keep((f) => this.wanted.has(f) || later.has(f));
  }
  /** Orte, die gerade klingen: Ihre Schleifen bleiben. */
  hold(names: ReadonlySet<string>) { this.near.clear(); for (const n of names) for (const f of MANIFEST.sfx[n] ?? []) this.near.add(f); }
  bytes(): Record<Post | 'larder', number> { return { ...(Object.fromEntries(Object.entries(this.posts).map(([p, c]) => [p, c.bytes])) as Record<Post, number>), larder: this.larder.bytes }; }
}
