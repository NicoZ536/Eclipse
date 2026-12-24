/** Kurzfassung und Vergleich von Spielständen. Genutzt vom Browser und vom Spielserver. */
import type { ProfileSave, WorldSave } from '../../contracts/meta';
import type { SaveBrief } from '../../contracts/net';
import { worldOf } from '../common';
import { allWorlds } from '../worlds';
import { checksum } from './envelope';
import { KNOWN_42 } from './shelf';

/**
 * Steht als `writer` in jeder Hülle zwischen Gerät und Server: für welches Konto sie gilt. Alle Fenster teilen sich die Anmeldung; meldet sich
 * in einem jemand anders an, dürfen die übrigen dessen Stand weder überschreiben noch übernehmen.
 */
export const ownerMark = (id: string): string => `konto:${id}`;
/** false = für ein anderes Konto bestimmt; Hüllen ohne Vermerk gelten für jedes */
export const meantFor = (writer: string, id: string): boolean => !writer.startsWith('konto:') || writer === ownerMark(id);

/** Für Auswahl und Listen; verträgt auch ungeprüfte Daten. */
export function briefOf(p: ProfileSave, o: { rev: number | null; savedAt: number; device: string | null }): SaveBrief {
  return { ...o, characters: p.characters.slice(0, 24).map((c) => ({ name: c.name, classId: c.classId, level: c.level })), playTime: Math.round(p.characters.reduce((s, c) => s + c.playTime, 0)), regions: Math.max(...allWorlds(p).map((w) => w.story.unlockedRegions.length)) };
}
/**
 * Kennung des erspielten Inhalts. Ohne Zeitstempel, laufende Expedition (zählt erst abgerechnet), Einstellungen (gehören zum Gerät), Spielzeit (läuft ständig mit) und gewählten Charakter samt der Stelle, an der seine Welt liegt:
 * Ein Unterschied nur darin ist kein Grund, den Spieler zwischen zwei Ständen wählen zu lassen.
 * Mit einer Welt muss dasselbe herauskommen wie vor Einführung der Welten: Diese Summen stehen in den Merkzetteln aller Geräte (tests/meta.worlds.test.ts).
 */
export function contentSum(raw: unknown): string {
  const p = raw as ProfileSave; if (!p || typeof p !== 'object') return ''; const { updatedAt: _u, settings: _s, activeCharacter: _a, openRun: _r, ...rest } = p;
  const body: Record<string, unknown> = { ...rest, resources: stocked(p.resources) }; if (p.worlds && typeof p.worlds === 'object') { const { resources, hub, story } = p; for (const k of ['resources', 'hub', 'story', 'world']) delete body[k]; body.worlds = Object.fromEntries(Object.entries({ ...p.worlds, [worldOf(p)]: { resources, hub, story } }).map(([id, w]) => [id, w && typeof w === 'object' ? { ...w, resources: stocked(w.resources) } : w])); }
  return checksum(JSON.stringify(sorted({ ...body, characters: Array.isArray(p.characters) ? p.characters.map((c) => (c && typeof c === 'object' ? { ...c, playTime: 0, playedAt: undefined } : c)) : [] })));
}
/** Rohstoffe, die es erst nach Fassung 42 gibt, zählen erst, wenn man welche hat. Sonst wäre nach dem Update jeder Stand „geändert“, und wer an zwei Geräten spielt, müsste zwischen gleichen Ständen wählen. */
const stocked = (r: unknown): unknown => (r && typeof r === 'object' ? Object.fromEntries(Object.entries(r).filter(([k, n]) => n || (KNOWN_42.resources as readonly string[]).includes(k))) : r);
/** Feste Feldreihenfolge: Nach dem Prüfen durch `repairProfile` stehen Felder mitunter anders. Die Ablage für ältere Fassungen (shelf.ts) wiederholt nur, was schon dasteht, und zählt nicht. */
function sorted(v: unknown): unknown { if (Array.isArray(v)) return v.map(sorted); if (!v || typeof v !== 'object') return v; const o: Record<string, unknown> = {}; for (const k of Object.keys(v).sort()) { const x = (v as Record<string, unknown>)[k]; if (x !== undefined && k !== 'later') o[k] = sorted(x); } return o; }
/** Was nie rückwärts laufen sollte (docs/befunde/speicherabgleich.md, E): nur Warnzeichen, nie Grund zum Ablehnen. */
export function setbacks(before: ProfileSave, after: ProfileSave): number {
  let n = 0; const less = (a: number | undefined, b: number | undefined) => { if ((b ?? 0) < (a ?? 0)) n++; };
  // Nachschlagen statt suchen: Der Server vergleicht fremde Stände, in denen tausende Einträge stehen können
  const now = new Map(after.characters.map((c) => [c.id, c])); for (const c of before.characters) { const d = now.get(c.id); if (!d) continue; less(c.level, d.level); for (const k in c.stats) less(c.stats[k as 'kills'], d.stats[k as 'kills']); }
  const byId = (p: ProfileSave): Record<string, WorldSave> => ({ ...p.worlds, [worldOf(p)]: p }), later = byId(after);
  for (const [id, was] of Object.entries(byId(before))) if (later[id]) n += worldSetbacks(was, later[id]);
  return n;
}
function worldSetbacks(before: WorldSave, after: WorldSave): number {
  let n = 0; for (const b in before.hub.buildings) if ((after.hub.buildings[b as 'smithy'] ?? 0) < (before.hub.buildings[b as 'smithy'] ?? 0)) n++;
  for (const [a, b] of [[Object.keys(before.story.bosses), Object.keys(after.story.bosses)], [before.story.unlockedRegions, after.story.unlockedRegions], [before.story.unlockedDifficulties, after.story.unlockedDifficulties], [before.story.goals, after.story.goals], [before.story.lore, after.story.lore]] as string[][][]) { const have = new Set(b); if (a!.some((x) => !have.has(x))) n++; }
  return n;
}
