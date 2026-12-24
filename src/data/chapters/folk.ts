/** Wer in den Käfigen sitzt: Gewerbe der Gefangenen je Auftrag. Bestimmt allein die Kleidung; ohne Eintrag sind es Waldarbeiter. */
export type Trade = 'scout' | 'trader' | 'mason' | 'fisher' | 'pilgrim' | 'painter' | 'courier' | 'smith' | 'minstrel' | /** Leute aus der Unterstadt, die Augen verbunden */ 'cellar';
const TRADES: Record<string, Trade> = {
  woods_wagon: 'trader', woods_scouts: 'scout',
  valtheris_carpenters: 'mason', sanctum_mushrooms: 'pilgrim', ash_friends: 'smith', ash_colliers: 'smith', cit_divers: 'fisher', // Rückwege
  valtheris_masons: 'mason', valtheris_traders: 'trader',
  sanctum_fishers: 'fisher', sanctum_pilgrims: 'pilgrim', sanctum_painters: 'painter',
  ash_couriers: 'courier', ash_glaziers: 'smith', ash_buriers: 'pilgrim',
  cit_heralds: 'courier', frost_heralds: 'courier', cellar_seekers: 'trader', cellar_walk: 'cellar', cellar_family: 'cellar', cit_band: 'minstrel', cit_smiths: 'smith',
};
export const tradeOf = (questId: string): Trade | undefined => TRADES[questId];
