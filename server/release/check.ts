/**
 * Vollständige Prüfung einer Fassung. Läuft in einem eigenen Faden mit Zeit- und Speichergrenze (./prueffaden), nie im Dienst selbst: Der Inhalt kommt vom Browser und ist bis hierher nicht vertrauenswürdig.
 * Übernommen wird ausschließlich, was die Formen der Abschnitte selbst wieder herausgeben. Programmcode kommt in keiner davon vor.
 */
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { type ContentFile, RELEASE_LIMITS, type ReleaseDraft, type ReleaseFile, type ReleaseFinding, type ReleaseType, SHA } from '../../src/contracts/release';
import { newCharacter, newProfile } from '../../src/meta/profile';
import { repairProfile } from '../../src/meta/saving/repair';
import { FITS, inspectFile } from '../../src/pack/shape/detect';
import { probeSections } from '../../src/pack/release/probe';
import { shapes, simAppliers, useRules } from '../../src/pack/release/rules';
import { FILE_LIMITS } from '../../src/pack/shape/files';
import { neededFiles } from '../../src/pack/shape/assets';
import * as registry from '../../src/sim/registry';
import { tooComplex } from '../worker/complex';

export interface StoredFile { type: ReleaseType; bytes: number }
export interface CheckResult {
  sum: string; /** Inhalt der Datei `fassung/<sum>.json`, leer bei Fehlern */ text: string; findings: ReleaseFinding[]; /** Abschnitt → Zahl der Änderungen */ counts: Record<string, number>; files: ReleaseFile[]; bytes: number; maps: string[];
}
/** Feste Reihenfolge der Schlüssel: Gleicher Inhalt ergibt dieselbe Kennung, egal in welcher Folge er entstand. */
export function sorted(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sorted); if (typeof v !== 'object' || v === null) return v;
  return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, sorted(x)]));
}
const say = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 400);
/** Liest den eingereichten Rumpf. Wirft bei allem, was gar nicht erst eine Fassung ist. */
export function readDraft(packed: Uint8Array): ReleaseDraft {
  let text: string; try { text = gunzipSync(packed, { maxOutputLength: RELEASE_LIMITS.sections }).toString('utf8'); } catch (e) { throw new Error((e as { code?: string }).code === 'ERR_BUFFER_TOO_LARGE' ? `Der Inhalt ist größer als ${RELEASE_LIMITS.sections / 1e6} MB.` : 'Der Inhalt ist beschädigt.'); }
  if (tooComplex(text, { values: RELEASE_LIMITS.values, keys: 5000 })) throw new Error('Der Inhalt hat zu viele Einträge.'); let d: Partial<ReleaseDraft>; try { d = JSON.parse(text) as ReleaseDraft; } catch { throw new Error('Der Inhalt ist unlesbar.'); }
  if (!d || typeof d !== 'object' || typeof d.sections !== 'object' || !d.sections || Array.isArray(d.sections) || !Array.isArray(d.files)) throw new Error('Der Inhalt hat ein unbekanntes Format.');
  if (d.files.length > RELEASE_LIMITS.fileCount) throw new Error(`Mehr als ${RELEASE_LIMITS.fileCount} Dateien gehen nicht.`);
  const files = d.files.map((f): ReleaseFile => { if (!f || !/^[a-z0-9][a-z0-9_-]{2,47}$/.test(String(f.id)) || !SHA.test(String(f.sha))) throw new Error('Die Liste der Dateien ist unlesbar.'); return { id: f.id, sha: f.sha, name: String(f.name ?? f.id).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').slice(0, 80) }; }); if (new Set(files.map((f) => f.id)).size !== files.length) throw new Error('Eine Datei kommt doppelt vor.');
  return { name: '', lines: [], sections: d.sections as Record<string, unknown>, files };
}
export interface CheckOptions { play?: number; tick?(done: number, of: number): void; now?(): number }
/** `stored`: Prüfsumme → was der Server beim Annehmen am Inhalt der Datei erkannt hat */
export function checkDraft(d: ReleaseDraft, stored: ReadonlyMap<string, StoredFile>, o: CheckOptions = {}): CheckResult {
  const findings: ReleaseFinding[] = [], sections: Record<string, object> = {}, counts: Record<string, number> = {}, bad = (text: string, section?: string) => { findings.push({ level: 'error', text, ...(section ? { section } : {}) }); };
  for (const [id, raw] of Object.entries(d.sections).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const shape = shapes.get(id); if (!shape) { findings.push({ level: 'warn', text: `Den Abschnitt „${id.slice(0, 40)}“ kennt dieses Programm nicht, er bleibt weg.` }); continue; } if (shape.own) continue;
    try { const good = shape.check(raw), n = shape.count(good); if (n) { sections[id] = sorted(JSON.parse(JSON.stringify(good))) as object; counts[id] = n; } } catch (e) { bad(`${shape.title}: ${say(e)}`, id); }
  }
  // Bilder, die als Text in Materialien und Oberfläche stecken: dieselbe Prüfung am Inhalt wie bei Dateien
  for (const [id, data] of Object.entries(sections)) for (const why of badPictures(data)) bad(`${shapes.get(id)!.title}: Ein Bild ${why}.`, id);
  // Dateien: Was gebraucht wird, muss da sein und wirklich das sein, wofür es steht. Unbenutztes bleibt draußen.
  let need: ReturnType<typeof neededFiles> = { files: [], missing: [] }; try { need = neededFiles(sections); } catch (e) { bad(`Dateien: ${say(e)}`, 'assets'); } const given = new Map(d.files.map((f) => [f.id, f])), files: ReleaseFile[] = []; let bytes = 0;
  for (const m of need.missing) bad(`Die Datei „${m.id}“ fehlt, gebraucht von ${m.usedBy.slice(0, 3).join(', ')}.`, 'assets');
  for (const f of need.files) {
    const g = given.get(f.id), s = g && stored.get(g.sha), name = f.entry.name; if (!g || !s) { bad(`Der Inhalt von „${name}“ ist nicht auf dem Server angekommen.`, 'assets'); continue; }
    if (!(FITS[f.entry.kind] ?? []).includes(s.type)) { bad(`„${name}“ ist in Wahrheit eine Datei der Art ${s.type} und passt nicht an diese Stelle.`, 'assets'); continue; } bytes += s.bytes; files.push(g);
  }
  if (bytes > RELEASE_LIMITS.files) bad(`Die Dateien sind mit ${Math.round(bytes / 1e6)} MB zu groß, erlaubt sind ${RELEASE_LIMITS.files / 1e6} MB.`, 'assets');
  const rules = Object.keys(sections).filter((id) => simAppliers.has(id)).reduce((n, id) => n + JSON.stringify(sections[id]).length, 0); if (rules > FILE_LIMITS.rules) bad(`Die Regeln sind mit ${Math.round(rules / 1000)} kB zu groß, erlaubt sind ${FILE_LIMITS.rules / 1000} kB: Sie laden mit dem Titel.`);
  if (shaders(sections.materials)) findings.push({ level: 'warn', section: 'materials', text: 'Materialien: Enthält eigene Grafiktexte (Shader). Sie laufen auf der Grafikkarte jedes Spielers. Spiele die Testfassung auch auf einem Telefon.' });
  if (!Object.keys(sections).length && !findings.some((f) => f.level === 'error')) bad('Die Fassung enthält keine Änderungen. Um den bisherigen Inhalt zu entfernen, nimm die laufende Fassung zurück.');
  let maps: string[] = []; if (!findings.some((f) => f.level === 'error')) {
    const p = probeSections(Object.entries(sections).map(([id, data]) => ({ id, title: shapes.get(id)!.title, data })), { play: o.play ?? 600, tick: o.tick, now: o.now }); findings.push(...p.findings.map((f) => ({ level: f.level, text: f.text.slice(0, 600), ...(f.section ? { section: f.section } : {}) }))); maps = p.maps;
    // Ein frischer Spielstand jeder Klasse muss unter diesen Regeln heil bleiben, sonst nähme der Server niemandem mehr einen ab.
    try { useRules(sections); const s = newProfile(); for (const c of registry.Classes.all()) s.characters.push(newCharacter('Probe', c.id)); s.activeCharacter = s.characters[0]!.id; const r = repairProfile(JSON.parse(JSON.stringify(s))); if (r.profile.characters.length !== s.characters.length || r.issues.length) bad(`Neue Spielstände gelten unter diesen Regeln als beschädigt: ${r.issues[0] ?? 'Ein Wanderer fehlt.'}`); } catch (e) { bad(`Spielstände lassen sich unter diesen Regeln nicht laden: ${say(e)}`); } finally { useRules(null); }
  }
  const hash = createHash('sha256'); for (const [id, data] of Object.entries(sections)) hash.update(`${id}\n${JSON.stringify(data)}\n`); for (const f of [...files].sort((a, b) => (a.id < b.id ? -1 : 1))) hash.update(`${f.id}\n${f.sha}\n`); const sum = hash.digest('hex').slice(0, 16), good = !findings.some((f) => f.level === 'error');
  const file: ContentFile = { format: 1, sum, sections, files: Object.fromEntries(files.map((f) => [f.id, `${f.sha}.${stored.get(f.sha)!.type}`])) };
  return { sum, text: good ? JSON.stringify(file) : '', findings: findings.slice(0, 200), counts, files, bytes, maps };
}
const shaders = (m: object | undefined): boolean => Object.values((m as { edits?: Record<string, { shaders?: object }> } | undefined)?.edits ?? {}).some((e) => Object.keys(e?.shaders ?? {}).length > 0);
/** Was an eingebetteten Bildern (`data:…`) nicht stimmt */
function badPictures(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'object' && v !== null) { for (const x of Object.values(v)) if (out.length < 5) badPictures(x, out); return out; } if (typeof v !== 'string' || !/^\s*data:/i.test(v)) return out;
  const m = /^data:image\/(png|jpeg|webp);base64,([a-z0-9+/=]+)$/i.exec(v); if (!m) { out.push('ist von einer Art, die das Spiel nicht annimmt'); return out; }
  const r = inspectFile(new Uint8Array(Buffer.from(m[2]!, 'base64'))); if ('why' in r) out.push(r.why); else if (r.type !== (m[1]!.toLowerCase() === 'jpeg' ? 'jpg' : m[1]!.toLowerCase())) out.push(`ist in Wahrheit eine Datei der Art ${r.type}`); return out;
}
