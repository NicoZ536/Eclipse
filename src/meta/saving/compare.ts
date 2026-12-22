/** Kurzfassung und Vergleich von Spielständen. Genutzt vom Browser und vom Spielserver. */
import type { ProfileSave } from '../../contracts/meta';
import type { SaveBrief } from '../../contracts/net';
import { checksum } from './envelope';

/**
 * Steht als `writer` in jeder Hülle zwischen Gerät und Server: für welches Konto sie gilt. Alle Fenster teilen sich die Anmeldung; meldet sich
 * in einem jemand anders an, dürfen die übrigen dessen Stand weder überschreiben noch übernehmen.
 */
export const ownerMark = (id: string): string => `konto:${id}`;
/** false = für ein anderes Konto bestimmt; Hüllen ohne Vermerk gelten für jedes */
export const meantFor = (writer: string, id: string): boolean => !writer.startsWith('konto:') || writer === ownerMark(id);

/** Für Auswahl und Listen; verträgt auch ungeprüfte Daten. */
export function briefOf(p: ProfileSave, o: { rev: number | null; savedAt: number; device: string | null }): SaveBrief {
  return { ...o, characters: p.characters.slice(0, 24).map((c) => ({ name: c.name, classId: c.classId, level: c.level })), playTime: Math.round(p.characters.reduce((s, c) => s + c.playTime, 0)), regions: p.story.unlockedRegions.length };
}
/**
 * Kennung des erspielten Inhalts. Ohne Zeitstempel, laufende Expedition (zählt erst abgerechnet), Einstellungen (gehören zum Gerät), Spielzeit (läuft ständig mit) und gewählten Charakter:
 * Ein Unterschied nur darin ist kein Grund, den Spieler zwischen zwei Ständen wählen zu lassen.
 */
export function contentSum(raw: unknown): string {
  const p = raw as ProfileSave; if (!p || typeof p !== 'object') return ''; const { updatedAt: _u, settings: _s, activeCharacter: _a, openRun: _r, ...rest } = p;
  return checksum(JSON.stringify(sorted({ ...rest, characters: Array.isArray(p.characters) ? p.characters.map((c) => (c && typeof c === 'object' ? { ...c, playTime: 0 } : c)) : [] })));
}
/** Feste Feldreihenfolge: Nach dem Prüfen durch `repairProfile` stehen Felder mitunter anders. */
function sorted(v: unknown): unknown { if (Array.isArray(v)) return v.map(sorted); if (!v || typeof v !== 'object') return v; const o: Record<string, unknown> = {}; for (const k of Object.keys(v).sort()) { const x = (v as Record<string, unknown>)[k]; if (x !== undefined) o[k] = sorted(x); } return o; }
/** Was nie rückwärts laufen sollte (docs/befunde/speicherabgleich.md, E): nur Warnzeichen, nie Grund zum Ablehnen. */
export function setbacks(before: ProfileSave, after: ProfileSave): number {
  let n = 0; const less = (a: number | undefined, b: number | undefined) => { if ((b ?? 0) < (a ?? 0)) n++; };
  // Nachschlagen statt suchen: Der Server vergleicht fremde Stände, in denen tausende Einträge stehen können
  const now = new Map(after.characters.map((c) => [c.id, c])); for (const c of before.characters) { const d = now.get(c.id); if (!d) continue; less(c.level, d.level); for (const k in c.stats) less(c.stats[k as 'kills'], d.stats[k as 'kills']); }
  for (const b in before.hub.buildings) less(before.hub.buildings[b as 'smithy'], after.hub.buildings[b as 'smithy']);
  for (const [a, b] of [[Object.keys(before.story.bosses), Object.keys(after.story.bosses)], [before.story.unlockedRegions, after.story.unlockedRegions], [before.story.unlockedDifficulties, after.story.unlockedDifficulties], [before.story.goals, after.story.goals], [before.story.lore, after.story.lore]] as string[][][]) { const have = new Set(b); if (a!.some((x) => !have.has(x))) n++; }
  return n;
}
