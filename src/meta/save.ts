import type { ProfileSave } from '../contracts/meta';
import { newProfile } from './profile';
/** Schnittstelle des Speichers; ein serverseitiger Speicher kann sie später ebenso erfüllen. */
export interface SaveStore { load(): Promise<ProfileSave>; save(p: ProfileSave): Promise<void>; exportText(p: ProfileSave): string; importText(t: string): ProfileSave }
/** Platzhalter bis zur IndexedDB-Umsetzung im Paket „Fortschritt & Beute“. */
export function createSaveStore(): SaveStore {
  return { async load() { return newProfile(); }, async save() {}, exportText: (p) => JSON.stringify(p), importText: (t) => JSON.parse(t) };
}
