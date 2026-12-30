/** Aus einer Projektdatei des Editors werden die Dateien des eingespielten Inhalts. Reine Rechnung; Lesen und Schreiben übernimmt ../einspielen.mjs. */
import { createHash } from 'node:crypto';
import type { Finding, Shape } from '../../src/pack/section';
import { FILE_LIMITS, FILE_ROOT, type PackFile, checkFiles } from '../../src/pack/shape/files';

export type Side = 'sim' | 'view';
/** Bekannte Abschnitte: Form und die Seiten, die sie anwenden. Ohne Seite gehört ein Abschnitt nur dem Editor. */
export interface Known { shape: Shape; sides: Side[] }
export interface ReadProject { name: string; sections: { id: string; title: string; sides: Side[]; count: number; data: object }[]; files: PackFile[]; findings: Finding[] }
/** Zu schreibende Dateien, Pfade ab der Wurzel des Repos */
export type Plan = Map<string, string | Buffer>;
export const CONTENT = 'src/pack/content/', PUBLIC = `public/${FILE_ROOT}`;

/** Feste Reihenfolge der Schlüssel: Gleicher Inhalt ergibt gleiche Dateien und dieselbe Kennung. */
export function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted); if (typeof v !== 'object' || v === null) return v;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, sorted(x)]));
}

/** Liest und prüft eine Projektdatei. Wirft bei Unlesbarem; einzelne Mängel stehen in `findings`. */
export function readProject(text: string, known: ReadonlyMap<string, Known>): ReadProject {
  let raw: { app?: unknown; name?: unknown; body?: { format?: unknown; sections?: unknown }; files?: unknown }; try { raw = JSON.parse(text); } catch { throw new Error('Das ist keine lesbare Projektdatei.'); }
  if (raw?.app !== 'eclipse-editor') throw new Error('Diese Datei stammt nicht aus dem Editor.');
  if (raw.body?.format !== 1 || typeof raw.body.sections !== 'object' || !raw.body.sections) throw new Error('Diese Projektdatei hat ein unbekanntes Format.');
  const findings: Finding[] = [], sections: ReadProject['sections'] = [], bad = (text: string) => findings.push({ level: 'error', text });
  for (const [id, data] of Object.entries(raw.body.sections as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const k = known.get(id); if (!k) { findings.push({ level: 'warn', text: `Den Abschnitt „${id}“ kennt diese Fassung nicht, er bleibt weg.` }); continue; }
    try { const good = k.shape.check(structuredClone(data)), count = k.shape.count(good); if (count) sections.push({ id, title: k.shape.title, sides: k.sides, count, data: sorted(good) as object }); } catch (e) { bad(`Abschnitt „${k.shape.title}“: ${e instanceof Error ? e.message : e}`); }
  }
  let files: PackFile[] = []; try { files = checkFiles(raw.files); } catch (e) { bad(e instanceof Error ? e.message : String(e)); }
  const rules = sections.filter((s) => s.sides.includes('sim')).reduce((n, s) => n + JSON.stringify(s.data).length, 0); if (rules > FILE_LIMITS.rules) bad(`Die Regeln sind mit ${Math.round(rules / 1000)} kB zu groß, erlaubt sind ${FILE_LIMITS.rules / 1000} kB: Sie laden mit dem Titelbild.`);
  return { name: String(raw.name ?? 'Projekt').slice(0, 80), sections, files, findings };
}

const head = (what: string) => `/** Erzeugt von \`npm run editor:einspielen\`, nicht von Hand ändern (docs/debugging/skripte-projekt.md). ${what} */\n`;
const word = (id: string) => `_${id.replace(/\W/g, '_')}`;
/** Einfuhr der Anwendungen einer Seite samt ihren Daten */
const entries = (side: Side, ids: string[]) => `${ids.map((id) => `import ${word(id)} from '../${side}/${id}';\nimport ${word(id)}Data from './${id}.json';\n`).join('')}`;
const list = (ids: string[]) => `[${ids.map((id) => `[${word(id)} as never, ${word(id)}Data]`).join(', ')}]`;

/** Dateien zu diesem Projekt; `null` = leerer Stand ohne Inhalt */
export function planFiles(p: Pick<ReadProject, 'name' | 'sections' | 'files'> | null): Plan {
  const out: Plan = new Map(), put = (name: string, text: string | Buffer) => void out.set(CONTENT + name, text), all = p?.sections.filter((s) => s.sides.length) ?? [], sim = all.filter((s) => s.sides.includes('sim')).map((s) => s.id), view = all.filter((s) => s.sides.includes('view')).map((s) => s.id), own = p?.sections ?? [];
  for (const s of own) put(`${s.id}.json`, `${JSON.stringify(s.data, null, 1)}\n`);
  for (const f of p?.files ?? []) out.set(PUBLIC + f.name, Buffer.from(f.data, 'base64'));
  const hash = createHash('sha256'); for (const s of all) hash.update(`${s.id}\n${JSON.stringify(s.data)}\n`); for (const f of [...(p?.files ?? [])].sort((a, b) => (a.name < b.name ? -1 : 1))) hash.update(`${f.name}\n${f.data}\n`);
  const sum = all.length || p?.files.length ? hash.digest('hex').slice(0, 12) : '';
  const rules = `${entries('sim', sim)}import { applyRules } from '../live';\n\n`;
  put('rules.ts', head('Spielregeln des eingespielten Inhalts: Browser und Spielserver') + (sim.length ? `import '../../sim/content';\n${rules}applyRules(${list(sim)});\n` : 'export {};\n'));
  // Der Kartenhelfer lädt sonst nur einen Teil der Register. Mit Inhalt braucht er alle, damit jeder Abschnitt dort dasselbe vorfindet wie auf dem Spielserver.
  put('maps.ts', head('Eingespielter Inhalt im Kartenhelfer') + (sim.length ? `import '../../sim/content';\n${rules}applyRules(${list(sim)}, true);\n` : 'export {};\n'));
  put('view.ts', head('Bild, Klang und Oberfläche des eingespielten Inhalts') + `import type { StartView } from '../live';\n${view.length ? "export const startView: StartView | null = async (parts) => (await import('./viewParts')).start(parts);\n" : 'export const startView: StartView | null = null;\n'}`);
  if (view.length) put('viewParts.ts', `${head('Nachgeladener Teil zu ./view')}${entries('view', view)}import type { ViewParts } from '../live';\nimport { applyView } from '../liveView';\n\nexport const start = (parts: ViewParts): void => applyView(parts, ${list(view)}, ${JSON.stringify(Object.fromEntries((p?.files ?? []).filter((f) => f.id).map((f) => [f.id!, FILE_ROOT + f.name])))});\n`);
  put('sum.ts', `${head('Kennung des eingespielten Inhalts; leer = keiner')}export const PACK: string = '${sum}';\n`);
  put('shipped.ts', head('Eingespielte Abschnitte für den Editor: Damit beginnt jedes neue Projekt') + (own.length ? `${own.map((s) => `import ${word(s.id)} from './${s.id}.json';\n`).join('')}\nexport const SHIPPED: Readonly<Record<string, object>> = { ${own.map((s) => `${JSON.stringify(s.id)}: ${word(s.id)}`).join(', ')} };\n` : 'export const SHIPPED: Readonly<Record<string, object>> = {};\n'));
  if (p) put('stand.json', `${JSON.stringify({ name: p.name, sum, sections: Object.fromEntries(own.map((s) => [s.id, s.count])), files: p.files.map((f) => f.name) }, null, 1)}\n`);
  return out;
}

export interface FileChange { path: string; what: 'neu' | 'geändert' | 'entfällt' }
/** Was sich auf der Platte ändert. `have` sind die bisherigen Dateien in den beiden Ordnern. */
export function changesOf(plan: Plan, have: ReadonlyMap<string, Buffer>): FileChange[] {
  const out: FileChange[] = []; for (const [path, text] of plan) { const old = have.get(path); if (!old) out.push({ path, what: 'neu' }); else if (!old.equals(Buffer.from(text))) out.push({ path, what: 'geändert' }); }
  for (const path of have.keys()) if (!plan.has(path)) out.push({ path, what: 'entfällt' }); return out.sort((a, b) => (a.path < b.path ? -1 : 1));
}
