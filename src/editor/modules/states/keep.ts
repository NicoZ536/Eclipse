import type { Ctx } from '../../core/module';
import type { LiveState, StateFile, StatesPart } from './game';

/** Eine Lage im Verlauf. `live` gilt nur, solange die Seite des Spiels offen ist; davor entsteht daraus eine Datei. */
interface Held { live: LiveState | null; file: StateFile | null; part: StatesPart }
const all = new WeakMap<Ctx, Set<WeakRef<Held>>>();
/** So viele Lagen bleiben als lebende Welt im Speicher; ältere werden zu Dateien (rund 0,4 MB statt einer ganzen Welt) */ const LIVE = 12;
const settle = (h: Held) => { if (!h.live) return; try { h.file = structuredClone(h.part.toFile(h.live)); } catch (e) { console.error('Lage für den Verlauf', e); } h.live = null; };

function watched(ctx: Ctx): Set<WeakRef<Held>> {
  let l = all.get(ctx); if (l) return l; all.set(ctx, (l = new Set()));
  ctx.game.bus.on('gone', () => { for (const ref of l) { const h = ref.deref(); if (h) settle(h); } l.clear(); });
  return l;
}
/** Merkt eine Lage für den Verlauf und gibt sie auch dann noch heraus, wenn das Spiel inzwischen neu geladen wurde. */
export function keep(ctx: Ctx, s: LiveState | StateFile): () => LiveState | StateFile {
  if (!('world' in s)) return () => s;
  const h: Held = { live: s, file: null, part: ctx.game.need().part<StatesPart>('states') }; const l = watched(ctx); l.add(new WeakRef(h));
  while (l.size > LIVE) { const old = l.values().next().value!; l.delete(old); const x = old.deref(); if (x) settle(x); }
  return () => { const v = h.live ?? h.file; if (!v) throw new Error('Diese Lage ging beim Neuladen des Spiels verloren'); return v; };
}
/** Merkt die laufende Lage, bevor der Editor sie verlässt. Der Rückgabewert schreibt danach den Schritt, der zu ihr zurückführt. */
export function bookmark(ctx: Ctx): (label: string) => void {
  const part = () => ctx.game.need().part<StatesPart>('states'), take = () => { try { return keep(ctx, part().capture()); } catch { return null; /* keine Szene oder sie lädt noch */ } }, before = ctx.history.quiet ? null : take();
  if (!before) return () => {};
  return (label) => { const start = ctx.game.need().where(), after = take(); ctx.history.record({ label, scope: 'states', kind: 'sandbox', undo: async () => { await part().restore(before()); }, redo: async () => { if (after) await part().restore(after()); else await ctx.game.need().start(start); } }); };
}
