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
/** Unterschiede eines Abschnitts in Worten. Spielwerte nennen Eintrag und Wert beim Namen; wo eine Seite nichts ändert, steht der Wert des gebauten Spiels. */
export function changesOf(ctx: Ctx, id: string, a: unknown, b: unknown): Item[] {
  const part = id === 'balance' ? ctx.game.kit?.part<BalancePart>('balance') : undefined; if (!part) return items(a, b); const x = (a as BalanceData).values ?? {}, y = (b as BalanceData).values ?? {}, tables = part.tables();
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].sort().flatMap((key): Item[] => {
    const { table, row, path } = splitKey(key), r = tables.find((t) => t.id === table)?.rows.find((q) => q.id === row), was = x[key] ?? r?.values[path], now = y[key] ?? r?.values[path]; if (was === now) return [];
    return [{ way: ['values', key], what: 'geändert', label: r ? `${r.name}: ${labelOf(path)}` : key, text: `${brief(was)} → ${brief(now)}` }];
  });
}
