import type { ClassId } from '../../../contracts/ids';
import { RESOURCE_NAME } from '../../../contracts/ids';
import { SAVE_VERSION, type ProfileSave } from '../../../contracts/meta';
import { newCharacter, newProfile } from '../../../meta/profile';
import { browserBackends } from '../../../meta/saving/backends';
import { NewerSaveError, exportText, open, restoreRaw } from '../../../meta/saving/envelope';
import { saveFormat, stampFormat } from '../../../meta/saving/format';
import { activate, startWorld } from '../../../meta/worlds';
import { Classes, Regions } from '../../../sim/registry';
import { type Change, diff } from '../../core/diff';
import type { Kit } from '../../game/kit';

/** Eigene Ablage des Sandkastens, wie in game/boot.ts */ const OWNER = 'editor-sandkasten';
const KEYS: Record<string, string> = { main: 'Zuletzt gespeichert', backup1: 'Sicherung, Minuten alt', backup2: 'Sicherung, Stunden alt', backup3: 'Sicherung, Tage alt', beforeImport: 'Vor dem letzten Laden', broken: 'Unlesbarer Stand' };

export interface Summary { heroes: { id: string; name: string; className: string; level: number; active: boolean }[]; gold: number; resources: string; regions: string[]; bosses: number; goals: number; items: number; playTime: number; version: number; openRun: string | null; updatedAt: number }
/** Ergebnis der Prüfung mit den Regeln des Spiels */
export interface Inspection { /** lädt das Spiel ihn überhaupt? */ ok: boolean; error: string; /** Fassung in der Datei und die des Spiels */ version: number; current: number; /** niedrigste Fassung, mit der nichts verloren geht */ needs: number; issues: string[]; /** was das Spiel beim Laden ändert */ changes: Change[]; /** Stand, wie er nach dem Laden aussieht */ fixed: ProfileSave | null; /** Prüfsumme der Hülle: null = ohne Hülle */ sealed: boolean | null }
export interface SavesPart {
  /** laufender Stand des Sandkastens, als Kopie */ running(): ProfileSave; stored(): Promise<{ key: string; name: string; savedAt: number; profile: ProfileSave | null }[]>;
  /** Text mit Hülle, zum Mitnehmen oder rohes JSON */ read(text: string): { raw: unknown; version: number; sealed: boolean | null; savedAt: number };
  inspect(raw: unknown, version?: number, sealed?: boolean | null): Inspection; summary(p: ProfileSave): Summary; fresh(name: string, cls: ClassId): ProfileSave; text(p: ProfileSave): string;
  /** Setzt den Sandkasten auf diesen Stand; das Spiel steht danach im Titel. */ use(p: ProfileSave): void; patch(l: Change[]): void;
}
export default (kit: Kit): SavesPart => {
  const app = () => kit.app as unknown as { profile: ProfileSave; snapshot(): ProfileSave };
  const part: SavesPart = {
    running: () => structuredClone(app().snapshot()),
    async stored() { const out: { key: string; name: string; savedAt: number; profile: ProfileSave | null }[] = [], seen = new Set<string>(); for (const b of browserBackends(OWNER)) for (const [k, t] of Object.entries(await b.read().catch(() => ({}) as Record<string, string>))) { const h = open(t); if (!KEYS[k] || h.state === 'broken' || seen.has(h.env.checksum)) continue; seen.add(h.env.checksum); let profile: ProfileSave | null = null; try { profile = restoreRaw(h.raw, h.env.version).profile; } catch { /* zeigt die Liste als unlesbar */ } out.push({ key: k, name: KEYS[k]!, savedAt: h.env.savedAt, profile }); } return out.sort((a, b) => b.savedAt - a.savedAt); },
    read(text) {
      let t = text.trim(); if (!t) throw new Error('Die Datei ist leer.'); if (t.startsWith('ECLIPSE1:')) { try { t = new TextDecoder().decode(Uint8Array.from(atob(t.slice(9).replace(/\s+/g, '')), (c) => c.charCodeAt(0))); } catch { throw new Error('Der Spielstand ist unvollständig.'); } } let raw: { version?: unknown; format?: unknown; characters?: unknown }; try { raw = JSON.parse(t); } catch { throw new Error('Das ist kein lesbarer Spielstand.'); }
      const h = open(t); if (h.state !== 'broken') return { raw: h.raw, version: h.env.version, sealed: h.state === 'ok', savedAt: h.env.savedAt }; if (!raw || typeof raw !== 'object' || !Array.isArray(raw.characters)) throw new Error('In dieser Datei steckt kein Spielstand von Rogue Duo: Eclipse.'); return { raw, version: typeof raw.version === 'number' ? raw.version : 0, sealed: null, savedAt: 0 };
    },
    inspect(raw, version = (raw as { version?: number } | null)?.version ?? 0, sealed = null) {
      const base = { version, current: SAVE_VERSION, needs: version, issues: [] as string[], changes: [] as Change[], fixed: null, sealed }; try { const { profile, issues } = restoreRaw(structuredClone(raw), version), strip = (p: object) => JSON.parse(JSON.stringify({ ...p, version: 0, updatedAt: 0 })) as object, fixed = structuredClone(profile); stampFormat(fixed); return { ...base, ok: true, error: '', needs: saveFormat(profile), issues, changes: diff(strip(raw as object), strip(profile)), fixed }; } catch (e) { return { ...base, ok: false, error: e instanceof NewerSaveError ? 'Dieser Spielstand stammt aus einer neueren Fassung des Spiels.' : e instanceof Error ? e.message : String(e) }; }
    },
    summary(p) { const name = (id: string) => Regions.find(id)?.name ?? id; return { heroes: p.characters.map((c) => ({ id: c.id, name: c.name, className: Classes.find(c.classId)?.name ?? c.classId, level: c.level, active: c.id === p.activeCharacter })), gold: p.resources.gold, resources: Object.entries(p.resources).filter(([k, v]) => v && k !== 'gold').map(([k, v]) => `${v} ${RESOURCE_NAME[k as keyof typeof RESOURCE_NAME] ?? k}`).join(', '), regions: p.story.unlockedRegions.map(name), bosses: Object.keys(p.story.bosses).length, goals: p.story.goals.length, items: p.characters.reduce((n, c) => n + c.inventory.length + Object.keys(c.equipment).length, 0), playTime: p.characters.reduce((n, c) => n + c.playTime, 0), version: p.version, openRun: p.openRun ? name(p.openRun.regionId) : null, updatedAt: p.updatedAt }; },
    fresh(name, cls) { const p = newProfile(), c = newCharacter(name.trim().slice(0, 16) || 'Wanderer', cls); startWorld(p, c); activate(p, c.id); stampFormat(p); return p; }, text: exportText,
    // Eine offene Expedition gehörte zu einer Welt, die es hier nicht gibt; Bild und Ton bleiben, wie sie im Sandkasten eingestellt sind
    use(p) { const own = structuredClone(p); delete own.openRun; own.settings = { ...structuredClone(app().profile.settings), companion: own.settings.companion }; kit.useProfile(own); }, patch(l) { kit.part<{ patch(l: Change[]): void }>('gameplay').patch(l); },
  }; return part;
};
