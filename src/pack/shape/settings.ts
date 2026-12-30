import type { Shape } from '../section';

/** Einstellungen des Projekts. Sie gehören nur dem Editor; das Spiel wendet nichts davon an. */
export interface SettingsData { /** Szene, mit der das Projekt aufgeht; leeres Gebiet = keine, `hub` = Zuflucht */ start: { region: string; difficulty: string; quest?: string; seed?: number } | null }
const word = (v: unknown) => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
export const shape: Shape<SettingsData> = {
  id: 'settings', title: 'Projekteinstellungen', own: true, empty: () => ({ start: null }),
  check(raw) {
    const s = (raw as Partial<SettingsData> | null)?.start; if (!s) return { start: null }; if (!word(s.region) || !word(s.difficulty) || (s.quest !== undefined && !word(s.quest)) || (s.seed !== undefined && !(Number.isInteger(s.seed) && s.seed >= 0 && s.seed < 2 ** 32))) throw new Error('Die Startszene ist unlesbar.');
    return { start: { region: s.region, difficulty: s.difficulty, ...(s.quest ? { quest: s.quest } : {}), ...(s.seed !== undefined ? { seed: s.seed } : {}) } };
  },
  count: (d) => (d.start ? 1 : 0),
};
