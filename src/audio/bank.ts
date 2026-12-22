import type { ClassId } from '../contracts/ids';
import { MANIFEST } from './manifest';
import { infoOf } from './mix';
import { SoundCache } from './sounds';

/** Deckel für dekodierte Klänge je Posten in MiB (docs/SOUNDDESIGN.md, 9.1). Mit Hall 3, Stimme 3 und Musik 10 bleiben alle zusammen unter 60 MB; darüber beendet Safari den Tab. */
export const CAPS = { core: 13.3, kit: 3.7, party: 3.1, foes: 5, boss: 4.5, world: 2.4, ui: 4.4, loops: 7.4, demand: 7.2, air: 1.6 } as const;
/** Obergrenze für alle Posten zusammen: 57 MiB ohne Hall, Stimme und Musik. Wird es eng, weichen erst die Zufallsklänge der Welt, dann die Gegner. */ export const TOTAL = 41.2;
export type Post = keyof typeof CAPS;
export const MIB = 1024 * 1024;

/** Zufallsklänge der Welt: kommen und gehen, verdrängen darum nur einander */ const AIR = /^(sc_|sig_|wx_|far_)/;
/** Posten eines Klangs nach Paket und Ladeart. Oberfläche: im Lager alles (bis 4,8), im Lauf rund 1,3. */
export function postOf(name: string, own: ClassId | null): Post {
  const s = infoOf(name), [kind, id] = s.pack.split(':');
  if (name.startsWith('ui_')) return 'ui'; if (s.loop) return 'loops'; if (AIR.test(name)) return 'air'; if (s.load === 'demand') return 'demand'; if (kind === 'klasse') return id === own || !own ? 'kit' : 'party';
  return kind === 'fam' ? 'foes' : kind === 'boss' || kind === 'bosskern' ? 'boss' : kind === 'start' || kind === 'basis' ? 'ui' : kind === 'lauf' || kind === 'region' ? 'world' : 'core';
}

/** Dekodierte Klänge, nach Posten getrennt: Ein voller Boss verdrängt nie die eigenen Treffer. */
export class Bank {
  /** eigene Klasse; fremde Klassen zählen zum Posten `party` */ own: ClassId | null = null;
  private posts: Record<Post, SoundCache>; private recent = new Map<string, number[]>();
  constructor(base: string, ctx: BaseAudioContext) { this.posts = Object.fromEntries((Object.keys(CAPS) as Post[]).map((p) => [p, new SoundCache(base, ctx, Infinity, CAPS[p] * MIB)])) as Record<Post, SoundCache>; }
  private cache(name: string) { return this.posts[postOf(name, this.own)]; }
  has(name: string) { const c = this.cache(name); return !!MANIFEST.sfx[name]?.some((f) => c.has(f)); }
  complete(name: string) { const c = this.cache(name); return MANIFEST.sfx[name]?.every((f) => c.has(f)) ?? true; }
  hasFile(name: string, file: string) { return this.cache(name).has(file); }
  /** Dauer der ersten Fassung in s, sobald sie dekodiert ist */
  duration(name: string): number | undefined { const f = MANIFEST.sfx[name]?.[0]; return f ? this.cache(name).get(f)?.duration : undefined; }
  /** Holt eine Fassung; ohne Angabe alle */
  async load(name: string, file?: string): Promise<void> {
    const c = this.cache(name), rate = infoOf(name).rate; await Promise.all((file ? [file] : MANIFEST.sfx[name] ?? []).map((f) => c.load(f, rate)));
    const over = Object.values(this.posts).reduce((s, x) => s + x.bytes, 0) - TOTAL * MIB; if (over > 0) { this.posts.air.shrink(over); const left = Object.values(this.posts).reduce((s, x) => s + x.bytes, 0) - TOTAL * MIB; if (left > 0) this.posts.foes.shrink(left); }
  }
  /** Zufällige geladene Fassung, möglichst keine der beiden letzten; `want` verlangt eine bestimmte. `take` zählt wie im Verzeichnis. */
  pick(name: string, want?: number): { buffer: AudioBuffer; take: number } | null {
    const files = MANIFEST.sfx[name]; if (!files?.length) return null; const c = this.cache(name), last = this.recent.get(name) ?? [];
    if (want !== undefined) { const buffer = files[want] ? c.get(files[want]) : null; if (!buffer) return null; this.recent.set(name, [want, ...last].slice(0, 2)); return { buffer, take: want }; }
    let ready = files.flatMap((f, i) => (c.has(f) ? [i] : [])); if (!ready.length) return null;
    for (const skip of last) if (ready.length > 1) ready = ready.filter((i) => i !== skip);
    const take = ready[Math.floor(Math.random() * ready.length)]!; this.recent.set(name, [take, ...last].slice(0, 2)); return { buffer: c.get(files[take]!)!, take };
  }
  /** Gibt Klänge frei, die in der neuen Lage niemand braucht (Gegner des alten Gebiets, Boss des letzten Laufs). */
  keep(posts: Post[], names: Set<string>) { const files = new Set([...names].flatMap((n) => MANIFEST.sfx[n] ?? [])); for (const p of posts) this.posts[p].keep((f) => files.has(f)); }
  bytes(): Record<Post, number> { return Object.fromEntries(Object.entries(this.posts).map(([p, c]) => [p, c.bytes])) as Record<Post, number>; }
}
