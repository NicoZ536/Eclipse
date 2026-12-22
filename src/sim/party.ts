/** Skalierung nach Gruppengröße: einzige Quelle für alles, was von der Zahl der Spieler abhängt. Regeln in docs/SERVER.md, Abschnitt 3. */
export type PartySize = 1 | 2 | 3 | 4;
export interface PartyScale {
  /** Leben jedes Gegners */ foeHp: number; foeDamage: number; foePoise: number;
  /** zusätzlich zu foeHp, beim Auftritt des Bosses */ bossHp: number; bossPoise: number;
  /** Punkte je Welle */ waveBudget: number; /** Köpfe je Welle; was darüber hinausginge, wird zu Eliten */ maxWave: number; /** Eliten in der letzten Welle eines Schlüsselkampfs */ keyElites: number;
  /** Erfahrung und Fundchance je gewöhnlichem Gegner, je Kopf. Truhen, Bosse und Ereignisse bleiben voll. */ reward: number;
  /** Abklingzeit der Synergien je Ziel */ synergyCooldown: number;
}
/** 1 und 2 sind die Werte vor dem Umbau und bleiben unverändert; 3 und 4 sind Startwerte für die Balance. */
export const PARTY: Readonly<Record<PartySize, PartyScale>> = {
  1: { foeHp: 1.25, foeDamage: 1, foePoise: 1, bossHp: 1, bossPoise: 1, waveBudget: 1, maxWave: 9, keyElites: 1, reward: 1, synergyCooldown: 1 },
  2: { foeHp: 1.6, foeDamage: 1, foePoise: 1, bossHp: 1.28, bossPoise: 1, waveBudget: 1.3, maxWave: 9, keyElites: 2, reward: 1, synergyCooldown: 1 },
  3: { foeHp: 1.85, foeDamage: 1.05, foePoise: 1.25, bossHp: 1.66, bossPoise: 1.4, waveBudget: 1.65, maxWave: 10, keyElites: 2, reward: 0.82, synergyCooldown: 1.25 },
  4: { foeHp: 2.1, foeDamage: 1.1, foePoise: 1.5, bossHp: 1.95, bossPoise: 1.8, waveBudget: 2, maxWave: 12, keyElites: 3, reward: 0.72, synergyCooldown: 1.5 },
};
/** Obergrenze gleichzeitig lebender Gegner je Welt (iPhone: 40 Figuren einschließlich Helden und Beschworener). Weitere warten, bis Platz ist. */
export const MAX_FOES = 18;
/** Tempo des Aufrichtens nach Zahl der Helfer */ export const REVIVE_SPEED: Readonly<Record<1 | 2 | 3, number>> = { 1: 1, 2: 1.5, 3: 1.8 };
export const partyScale = (players: number): PartyScale => PARTY[Math.max(1, Math.min(4, Math.round(players) || 1)) as PartySize];
