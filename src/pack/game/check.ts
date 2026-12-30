import { toNumber } from '../scripting/kit';
import { fits } from '../shape/ports';
import type { Script, ScriptsData } from '../shape/scripts';
import type { GameData } from '../shape/game';
import { compileCard, cardDef } from '../shape/game/cards';
import { OWN_LISTS, OWN_NODES } from './nodes';

/** Prüft Blaupausen und Karten eines eigenen Spiels: fehlende Bausteine, falsche Leitungen, Verweise ins Leere. */
export interface OwnFinding { level: 'error' | 'warn'; node?: string; text: string }
type Sections = Readonly<Record<string, unknown>>;
export function checkOwnScript(s: Script, sections: Sections): OwnFinding[] {
  const out: OwnFinding[] = [], say = (level: OwnFinding['level'], node: string, text: string) => out.push({ level, node, text }), fed = new Set(s.wires.map((w) => `${w.b}.${w.bp}`)), data = (sections.scripts as ScriptsData | undefined) ?? { scripts: [s] }, game = sections.game as GameData | undefined, ids = new Map<string, Set<string>>();
  const known = (list: string): Set<string> | null => { if (list === 'vars') return new Set(s.vars.map((v) => v.name)); let l = ids.get(list); if (!l) { const d = OWN_LISTS.get(list); if (!d) return null; ids.set(list, (l = new Set(d.items({ registry: null as never, script: s, data, sections }).map((x) => x.id)))); } return l; };
  for (const n of s.nodes) {
    const d = OWN_NODES.get(n.type); if (!d) { say('error', n.id, `Den Baustein „${n.type}“ gibt es in eigenen Spielen nicht.`); continue; } const p = d.ports ? d.ports(n, { script: s, data }) : d;
    if (d.run && p.in.some((x) => x.type === 'flow') && !p.in.some((x) => x.type === 'flow' && fed.has(`${n.id}.${x.id}`))) say('warn', n.id, `${d.title}: Hier kommt kein Ablauf an.`);
    for (const x of p.in) { if (x.type === 'flow' || fed.has(`${n.id}.${x.id}`)) continue; const v = n.values?.[x.id] ?? x.value ?? ''; if (v === '' && x.need) say('error', n.id, `${d.title}: ${x.need}`); if (typeof v === 'string' && v && x.list && known(x.list)?.has(v) === false) say('error', n.id, `${d.title}, ${x.label || 'Auswahl'}: „${v}“ gibt es nicht.`); const m = /^(kind|item|path):(.+)$/.exec(String(v)); if (m && game && !(m[1] === 'kind' ? game.things : m[1] === 'item' ? game.levels.flatMap((l) => l.items) : game.levels.flatMap((l) => l.paths)).some((q) => q.id === m[2])) say('error', n.id, `${d.title}, ${x.label}: Worauf es zeigt, gibt es nicht mehr.`); if (x.type === 'number' && x.min !== undefined && toNumber(v) < x.min) say('error', n.id, `${d.title}, ${x.label}: Der Wert ist zu klein.`); }
    if (n.type === 'spawn' && !fed.has(`${n.id}.kind`) && !n.values?.kind) say('error', n.id, `${d.title}: Hier fehlt die Angabe, was erscheinen soll.`);
  }
  for (const w of s.wires) { const a = s.nodes.find((n) => n.id === w.a), b = s.nodes.find((n) => n.id === w.b), da = a && OWN_NODES.get(a.type), db = b && OWN_NODES.get(b.type); if (!da || !db || da.ports || db.ports) continue; const pa = da.out.find((p) => p.id === w.ap), pb = db.in.find((p) => p.id === w.bp); if (!pa || !pb) say('error', w.b, 'Eine Leitung führt an einen Anschluss, den es nicht gibt.'); else if (!fits(pa.type, pb.type)) say('error', w.b, `„${pa.label}“ passt nicht an „${pb.label}“.`); }
  return out;
}
/** Alles, was an einem eigenen Spiel nicht stimmt, in Worten für den Benutzer */
export function checkOwnGame(sections: Sections): OwnFinding[] {
  const g = sections.game as GameData, out: OwnFinding[] = [], cards = [...g.cards.map((c) => ({ c, t: undefined })), ...g.things.flatMap((t) => t.cards.map((c) => ({ c, t })))];
  for (const { c, t } of cards) { const at = `${t ? `${t.name}, ` : ''}Karte „${cardDef(c.card)?.title ?? c.card}“`; if (!cardDef(c.card)) { out.push({ level: 'error', text: `${at}: Diese Karte gibt es nicht.` }); continue; } if (!c.on) continue; const s = compileCard(c, t); if (s) for (const f of checkOwnScript(s, sections)) if (f.level === 'error') out.push({ level: 'error', text: `${at}: ${f.text.replace(/^[^:]+: /, '')}` }); }
  for (const s of (sections.scripts as ScriptsData | undefined)?.scripts ?? []) if (s.on) for (const f of checkOwnScript(s, sections)) out.push({ ...f, text: `Blaupause „${s.name}“: ${f.text}` });
  for (const l of g.levels) { const ids = new Set(l.items.map((i) => i.id)); for (const i of l.items) if (i.link && !ids.has(i.link)) out.push({ level: 'warn', text: `„${l.name}“: Eine Verbindung von „${i.name ?? g.things.find((t) => t.id === i.thing)?.name}“ führt ins Leere.` }); for (const i of l.items) { const t = g.things.find((x) => x.id === i.thing); if (t?.move.kind === 'path' && !l.paths.some((p) => p.id === t.move.path)) out.push({ level: 'warn', text: `„${l.name}“: „${t.name}“ soll einem Weg folgen, den es hier nicht gibt.` }); } }
  return [...new Map(out.map((f) => [f.text, f])).values()];
}
