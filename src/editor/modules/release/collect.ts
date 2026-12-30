/** Was aus dem offenen Projekt eine Fassung macht: gefüllte Abschnitte, benutzte Dateien, und wohin ein Befund führt. */
import type { ReleaseFinding } from '../../../contracts/release';
import { inspectFile } from '../../../pack/shape/detect';
import { type AssetDoc, joinAsset, neededFiles } from '../../../pack/shape/assets';
import type { Ctx } from '../../core/module';
import { same } from '../../core/diff';
import { linkSources } from '../../core/search';
import { type BalanceData, splitKey } from '../../../pack/shape/balance';
import type { BalancePart } from '../balance/game';
import { labelOf } from '../balance/labels';
import { type Item, brief, items } from '../settings/changes';
import type { SettingsPart } from '../settings/game';
import { type UploadFile, shaOf } from './client';

/** Abschnitt → Fenster. Fehlt ein Abschnitt hier, gilt ein Fenster gleichen Namens, sonst die Liste aller Änderungen. */
const PANEL: Readonly<Record<string, string>> = { objects: 'workshop', scripts: 'scripting', scene: 'world', terrain: 'world', environment: 'world', clips: 'animation', cutscenes: 'cutscene', entities: 'ai', behaviour: 'ai', sounds: 'audio' };
/** Abschnitte, die nur den Editor angehen */ const OWN = new Set(['settings', 'workshop']);
export function filledSections(ctx: Ctx): Record<string, unknown> { return Object.fromEntries(Object.entries(ctx.project.toJSON().sections).filter(([id, d]) => !OWN.has(id) && !same(ctx.project.emptyOf(id) ?? {}, d))); }
/** Fingerabdruck des Inhalts: Hat sich seit dem Einreichen etwas geändert? */ export const printOf = (ctx: Ctx): string => JSON.stringify(filledSections(ctx));

/** Erste Prüfung im Browser: dieselben Formen und Verweise wie auf dem Server, aber ohne Probekarten und ohne jede Beweiskraft. */
export function quickCheck(ctx: Ctx): ReleaseFinding[] {
  const part = ctx.game.kit?.part<SettingsPart>('settings'), out: ReleaseFinding[] = [], sections = filledSections(ctx); if (!part) return out;
  for (const [id, data] of Object.entries(sections)) out.push(...part.verify(id, data as object).map((f) => ({ level: f.level, text: `${ctx.project.titleOf(id)}: ${f.text}`, section: id }))); out.push(...part.links(sections).map((f) => ({ level: f.level, text: f.text, section: 'scripts' })));
  for (const m of neededFiles(sections).missing) out.push({ level: 'error', section: 'assets', text: `Die Datei „${m.id}“ fehlt, gebraucht von ${m.usedBy.slice(0, 3).join(', ')}.` }); return out;
}
/** Liest alle benutzten Dateien aus der Ablage. Wirft mit verständlichem Text, wenn eine fehlt oder nicht geht. */
export async function collectFiles(ctx: Ctx, sections: Record<string, unknown>): Promise<UploadFile[]> {
  const { files, missing } = neededFiles(sections), out: UploadFile[] = []; if (missing[0]) throw new Error(`Die Datei „${missing[0].id}“ fehlt, gebraucht von ${missing[0].usedBy.slice(0, 3).join(', ')}.`);
  for (const f of files) { const parts = await Promise.all(f.docs.map((d) => ctx.docs.read<AssetDoc>(d))); if (parts.some((p) => !p)) throw new Error(`Der Inhalt von „${f.entry.name}“ fehlt in der Ablage. Führe die Datei noch einmal ein.`); const bytes = joinAsset(parts.map((p) => p!.body)), seen = inspectFile(bytes); if ('why' in seen) throw new Error(`„${f.entry.name}“ ${seen.why}.`); out.push({ id: f.id, name: f.entry.name, sha: await shaOf(bytes), bytes }); } return out;
}
/** Öffnet die Stelle, um die es geht: den genannten Eintrag, sonst das Fenster des Abschnitts. */
export function openFinding(ctx: Ctx, f: ReleaseFinding): void {
  const { section } = f; if (!section) { void ctx.commands.run('project.settings', 'changes'); return; }
  try {
    if (section === 'balance') { const data = ctx.project.raw<{ values: Record<string, number> }>('balance'), key = Object.keys(data.values).find((k) => f.text.includes(k)) ?? Object.keys(data.values).find((k) => f.text.includes(k.split('/').slice(2).join('/')) || f.text.includes(k.split('/')[1]!)); if (key) { void ctx.commands.run('balance.show', key.split('/').slice(0, 2).join('/')); return; } }
    const entry = linkSources.get(section)?.(ctx.project.raw(section) as never).filter((e) => e.open && (f.text.includes(`„${e.name}“`) || f.text.includes(e.id))).sort((a, b) => b.name.length - a.name.length)[0]; if (entry) { entry.open!(); return; }
  } catch (e) { ctx.log('warn', `Die Stelle ließ sich nicht öffnen: ${(e as Error).message}`); }
  const panel = PANEL[section] ?? section; if (ctx.dock.has(panel)) ctx.dock.open(panel); else void ctx.commands.run('project.settings', 'changes');
}
type Plain = Record<string, unknown>; const plain = (v: unknown): v is Plain => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Angaben eines Eintrags beim Namen, soweit die Spielwerte sie nicht schon kennen */
const SAID: Record<string, string> = { name: 'Name', title: 'Titel', desc: 'Beschreibung', text: 'Text', why: 'Anlass', icon: 'Zeichen', steps: 'Schritte', reward: 'Lohn', foes: 'Gegner', boss: 'Boss', figure: 'Gestalt', coat: 'Farbe', look: 'Aussehen', chain: 'Angriffsfolge', heavy: 'schwerer Angriff', nodes: 'Ablauf', wires: 'Ablauf', vars: 'Ablauf', land: 'Karte', rooms: 'Räume', hand: 'Karte', map: 'Platz auf der Reisekarte', needs: 'Bedingungen', gate: 'Bedingungen', spots: 'Standort', talks: 'Gespräche', options: 'Antworten', shop: 'Laden', use: 'Auslöser', shots: 'Einstellungen', layers: 'Ebenen', music: 'Musik', lines: 'Texte', weapon: 'Waffenart', kind: 'Art', anim: 'Bewegung', element: 'Element', behave: 'Verhalten', mind: 'Verhalten', parts: 'Teile', made: 'Eigene Objekte', changed: 'Angepasste Objekte' };
/** Unterschiede so, wie ein Mensch zählt: ein Gegner, ein Auftrag, ein Gespräch, beim Namen genannt. Was keine Tabelle von Einträgen ist, steht Angabe für Angabe da. */
export function entryChanges(a: unknown, b: unknown, nameOf: (id: string) => string | undefined): Item[] {
  if (!plain(a) || !plain(b)) return items(a, b); const out: Item[] = [], table = (v: unknown) => v === undefined || (plain(v) && Object.values(v).every(plain)), name = (id: string, ...c: unknown[]) => { for (const x of c) if (plain(x)) { const n = x.name ?? x.title ?? x.item ?? x.label; if (typeof n === 'string' && n) return n; } return nameOf(id) ?? id; };
  for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[t], y = b[t]; if (same(x, y)) continue;
    if (!table(x) || !table(y)) { out.push(...items(x, y, [t], []).map((i) => ({ ...i, label: i.label === 'Alles' ? wordOf(t) : i.label }))); continue; }
    const p = (x ?? {}) as Record<string, Plain>, q = (y ?? {}) as Record<string, Plain>;
    for (const id of new Set([...Object.keys(p), ...Object.keys(q)])) {
      const was = p[id], now = q[id]; if (same(was, now)) continue; const way = [t, id], label = name(id, now, was); if (!was) { out.push({ way, what: 'neu', label, text: 'kommt dazu' }); continue; } if (!now) { out.push({ way, what: 'fehlt', label, text: 'nicht mehr da' }); continue; }
      const keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter((k) => !same(was[k], now[k])), known = [...new Set(keys.map((k) => SAID[k] ?? (labelOf(k) === k ? '' : labelOf(k))).filter(Boolean))], one = keys.length === 1 && !plain(now[keys[0]!]) && !Array.isArray(now[keys[0]!]) ? ` ${brief(was[keys[0]!])} → ${brief(now[keys[0]!])}` : '', more = keys.filter((k) => !SAID[k] && labelOf(k) === k).length;
      out.push({ way, what: 'geändert', label, text: known.length ? `${known.slice(0, 4).join(', ')}${known.length > 4 || more ? ' und mehr' : ''}${one}` : `${more} ${more === 1 ? 'Angabe' : 'Angaben'}${one}` });
    }
  }
  return out;
}
const wordOf = (k: string) => SAID[k] ?? labelOf(k);
/** Namen aus dem ganzen Projekt: Ein Effekt an „x_hieb“ heißt in der Liste wie die Fähigkeit. */
function entriesOf(ctx: Ctx, a: unknown, b: unknown): Item[] {
  const names = new Map<string, string>(); for (const d of Object.values(ctx.project.toJSON().sections as Record<string, unknown>)) if (plain(d)) for (const t of Object.values(d)) if (plain(t)) for (const [id, e] of Object.entries(t)) if (plain(e) && typeof (e.name ?? e.title) === 'string' && !names.has(id)) names.set(id, String(e.name ?? e.title));
  const k = ctx.game.kit?.catalog; for (const l of k ? [k.regions, k.quests] : []) for (const e of l as readonly { id: string; name: string }[]) if (!names.has(e.id)) names.set(e.id, e.name); return entryChanges(a, b, (id) => names.get(id));
}
/** Unterschiede eines Abschnitts in Worten. Spielwerte nennen Eintrag und Wert beim Namen; wo eine Seite nichts ändert, steht der Wert des gebauten Spiels. */
export function changesOf(ctx: Ctx, id: string, a: unknown, b: unknown): Item[] {
  const part = id === 'balance' ? ctx.game.kit?.part<BalancePart>('balance') : undefined; if (!part) return entriesOf(ctx, a, b); const x = (a as BalanceData).values ?? {}, y = (b as BalanceData).values ?? {}, tables = part.tables();
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].sort().flatMap((key): Item[] => {
    const { table, row, path } = splitKey(key), r = tables.find((t) => t.id === table)?.rows.find((q) => q.id === row), was = x[key] ?? r?.values[path], now = y[key] ?? r?.values[path]; if (was === now) return [];
    return [{ way: ['values', key], what: 'geändert', label: r ? `${r.name}: ${labelOf(path)}` : key, text: `${brief(was)} → ${brief(now)}` }];
  });
}
