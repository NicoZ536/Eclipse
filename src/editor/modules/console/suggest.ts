import type { ArgDef, Command } from '../../core/commands';
import type { Ctx } from '../../core/module';
import { keyOf, sourceOf } from '../../core/scene';
import { match, optionsOf, quote, spotAt } from './lines';
import type { Memory } from './memory';

export interface Offer { /** ersetzt `from` bis `to` */ insert: string; /** Schreibmarke so viele Zeichen vor dem Ende */ back: number; label: string; note: string; icon: string; more: boolean }
export interface Help { command: Command; index: number }
export interface Suggestion { from: number; to: number; offers: Offer[]; help: Help | null }

/** Verweis auf ein Objekt der Szene? Daran erkennbar, wie die Angabe heißt. */
const refs = (a: ArgDef) => a.type === 'string' && /^(ref|objekt|object|target|ziel)$/i.test(a.name), ids = (a: ArgDef) => (a.type === 'integer' || a.type === 'number') && /^(id|kennung|actor|figur|wesen)$/i.test(a.name);

function values(ctx: Ctx, a: ArgDef): { value: string; label: string; note: string; icon: string }[] {
  const own = optionsOf(a);
  if (own.length) return own.slice(0, 2000).map((v) => { const n = v.includes(':') ? ctx.scene.get(v) : null; return { value: a.type === 'string' ? quote(v) : v, label: n?.name ?? v, note: n ? v : '', icon: n?.icon ?? 'tag' }; });
  if (a.type === 'boolean') return [{ value: 'true', label: 'true', note: 'ja', icon: 'check' }, { value: 'false', label: 'false', note: 'nein', icon: 'close' }];
  if (!refs(a) && !ids(a)) return [];
  const main = ctx.selection.main, l = ctx.scene.list().filter((n) => !ids(a) || sourceOf(n.ref) === 'actor').slice(0, 1500).map((n) => ({ value: ids(a) ? keyOf(n.ref) : quote(n.ref), label: n.name, note: n.ref, icon: n.icon ?? 'cube' }));
  const sel = main ? ctx.scene.get(main) : null;
  return sel ? [{ value: '@', label: `@ · ${sel.name}`, note: 'gewähltes Objekt', icon: 'select' }, ...l] : l;
}

/** Vorschläge an der Schreibmarke: Befehle, Kurzbefehle, erlaubte Werte, Objekte der Szene. */
export function suggest(ctx: Ctx, memory: Memory, text: string, cursor: number, most = 60): Suggestion | null {
  const s = spotAt(text, cursor); if (!s) return null;
  if (s.kind === 'command') {
    if (!s.word) return null;
    // Gleich gute Treffer: erst, was schon benutzt wurde, dann der Spieler, dann nach dem Namen.
    const used = new Set(memory.past.flatMap((l) => l.match(/[a-z][\w-]*(?:\.[a-zA-Z][\w-]*)+/g) ?? [])), lean = (id: string) => (used.has(id) ? 3 : 0) + (id.startsWith('player.') ? 1 : 0);
    const rest = text[s.to] === '(', scored = [
      ...memory.shortcuts.map((c) => ({ w: match(c.name, s.word) * 1.2, o: { insert: `${c.name} `, back: 0, label: c.name, note: c.text.replace(/\s*\n\s*/g, '; '), icon: 'pin', more: false } })),
      ...ctx.commands.all.filter((c) => !c.id.startsWith('kurz.')).map((c) => ({ w: Math.max(match(c.id, s.word), match(c.title, s.word) * 0.6), o: { insert: rest ? c.id : c.args?.length ? `${c.id}()` : `${c.id}()`, back: !rest && c.args?.length ? 1 : 0, label: c.id, note: c.title, icon: 'console', more: !!c.args?.length } })),
    ], found = scored.filter((x) => x.w > 0), clearHit = found.some((x) => x.w >= 18);
    // Verstreute Buchstaben zählen nur, wenn nichts Besseres passt.
    const all = found.filter((x) => !clearHit || x.w >= 18)
      .map((x) => ({ ...x, w: Math.floor(x.w) + lean(x.o.label) })).sort((a, b) => b.w - a.w || a.o.label.localeCompare(b.o.label)).slice(0, most).map((x) => x.o);
    const exact = ctx.commands.get(s.word); return { from: s.from, to: s.to, offers: all, help: exact ? { command: exact, index: -1 } : null };
  }
  const c = ctx.commands.get(s.id); if (!c) return null;
  const a = c.args?.[s.index], help: Help = { command: c, index: s.index }; if (!a) return { from: s.from, to: s.to, offers: [], help };
  const last = s.index >= (c.args?.length ?? 0) - 1, offers = values(ctx, a).map((v) => ({ v, w: Math.max(match(v.value.replace(/^"/, ''), s.word), match(v.label, s.word)) })).filter((x) => x.w > 0).sort((x, y) => (s.word ? y.w - x.w : 0)).slice(0, most).map(({ v }) => ({ insert: v.value, back: 0, label: v.label, note: v.note, icon: v.icon, more: !last }));
  return { from: s.from, to: s.to, offers, help };
}
