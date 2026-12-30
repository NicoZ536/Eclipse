import type { Ctx } from '../core/module';
import { chordText } from '../core/keys';
import { searchSources } from '../core/search';
import { commandForm } from '../modules/console/form';
import { WORDS } from './words';
import { clear, h } from '../ui/dom';
import { icon } from '../ui/icons';

interface Item { label: string; note: string; icon: string; key?: string; words?: string; /** Fachwörter, zählen wie der Name */ also?: string; /** Vorsprung: Fenster und Befehle vor Inhalten, die zufällig ähnlich heißen */ lead?: number; run(): void }
/** Bewertet eine Suche: alle Wörter müssen vorkommen, Treffer am Wortanfang und ganze Wörter zählen mehr. 0 = kein Treffer */
export function score(text: string, query: string): number { const t = text.toLowerCase(); let s = 1; for (const w of query.toLowerCase().split(/\s+/).filter(Boolean)) { const i = t.indexOf(w); if (i < 0) return 0; s += (i === 0 ? 6 : /[\s./(]/.test(t[i - 1]!) ? 4 : 1) + (/[\p{L}\p{N}]/u.test(t[i + w.length] ?? ' ') ? 0 : 2) + w.length / t.length; } return s; }
/** Suche über alles: Befehle, Fenster, Objekte der Szene und was Module anmelden (core/search.ts). */
export function openPalette(ctx: Ctx, only?: 'objects'): void {
  const all: Item[] = [], { commands, dock, scene, selection, keys } = ctx;
  if (!only) { for (const p of dock.panels) all.push({ label: p.title, note: `Fenster${WORDS[p.id] ? ` · ${WORDS[p.id]!.what}` : ''}`, icon: p.icon, also: WORDS[p.id]?.term, lead: 4, words: WORDS[p.id]?.also, run: () => dock.open(p.id) }); for (const c of commands.all) if (!c.when || c.when()) { const ask = c.args?.some((a) => !a.optional), failed = (e: Error) => ctx.log('error', e.message); all.push({ label: ask ? `${c.title} …` : c.title, note: c.id, icon: 'console', key: keys.of(c), lead: ask ? 2.5 : 3, run: () => void (ask ? commandForm(ctx, c).then((line) => (line ? commands.line(line) : null)) : commands.run(c.id)).catch(failed) }); } }
  for (const n of scene.list()) all.push({ label: n.name, note: `${n.note ? `${n.note} · ` : ''}${n.ref}`, icon: n.icon ?? 'cube', run: () => { selection.set(n.ref); void commands.run('view.focus').catch(() => {}); } });
  const input = h<HTMLInputElement>('input.ed-in.big', { type: 'text', placeholder: only ? 'Objekt suchen …' : 'Alles suchen: Befehl, Gegner, Gegenstand, Auftrag, Dokument …', 'aria-label': 'Suche', autofocus: true }), list = h('div.ed-pal-list', { role: 'listbox' }), d = h<HTMLDialogElement>('dialog.ed-dialog.ed-pal', input, list); let hits: Item[] = [], at = 0; const more: Item[] = []; const close = () => { d.close(); d.remove(); }, go = (i: Item | undefined) => { if (!i) return; close(); i.run(); };
  /** Der Name zählt mehr als Angaben daneben */ const rate = (it: Item, q: string) => { const n = Math.max(score(it.label, q), it.also ? score(it.also, q) : 0); return n ? n + 5 + (it.lead ?? 0) : score(`${it.label} ${it.note} ${it.words ?? ''}`, q); };
  const draw = () => { clear(list, hits.length ? hits.map((it, i) => h('button', { type: 'button', role: 'option', 'aria-selected': String(i === at), onclick: () => go(it) }, icon(it.icon), h('span', it.label), h('small', it.note), it.key ? h('kbd', chordText(it.key)) : null)) : h('p.ed-empty', 'Nichts gefunden.')); list.children[at]?.scrollIntoView({ block: 'nearest' }); }, find = () => { const q = input.value.trim(); hits = (q ? [...all, ...more].map((it) => ({ it, s: rate(it, q) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.it) : all).slice(0, 80); at = 0; draw(); };
  input.addEventListener('input', find); d.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') at = Math.min(hits.length - 1, at + 1); else if (e.key === 'ArrowUp') at = Math.max(0, at - 1); else if (e.key === 'Enter') { e.preventDefault(); go(hits[at]); return; } else return; e.preventDefault(); draw(); }); d.addEventListener('close', () => d.remove()); d.addEventListener('pointerdown', (e) => { if (e.target === d) close(); }); document.body.append(d); d.showModal(); find(); input.focus();
  if (!only) for (const [id, source] of searchSources) void (async () => { try { more.push(...(await source(ctx))); if (d.open && input.value.trim()) { const was = hits[at]; find(); if (was) at = Math.max(0, hits.indexOf(was)); draw(); } } catch (e) { console.warn(`Suchquelle ${id}`, e); } })();
}
