/**
 * Meldestelle der KI: Sagt dem Debugging-Modus, was eine Figur erwogen hat und warum. Ohne Zuhörer kostet eine Meldestelle nur einen Vergleich,
 * denn `insight.ear?.…` wertet dann nicht einmal die Angaben aus. Zuhörer dürfen nichts verändern.
 */
import type { Actor } from '../../contracts/sim';

/** Warum eine Fähigkeit nicht infrage kam; `ok` = sie kam infrage */
export type Verdict = 'ok' | 'busy' | 'rest' | 'far' | 'near' | 'cooldown' | 'energy' | 'stamina' | 'disabled' | 'barred' | 'hindered' | 'sight' | 'turn' | 'phase' | 'when';
/** Was eine Figur statt eines Angriffs tut */
export type Doing = 'approach' | 'orbit' | 'retreat' | 'flank' | 'evade' | 'hold' | 'search' | 'home' | 'stroll' | 'sleep' | 'follow' | 'warp' | 'rescue' | 'obey' | 'position' | 'stalk' | 'shade' | 'protect' | 'aim';
export interface Ear {
  /** Eine Fähigkeit wurde geprüft. `have` und `need` belegen das Urteil (Abstand, Sekunden, Energie), `share` ist das Gewicht einer Zufallswahl. */ weigh(a: Actor, ability: string, v: Verdict, have?: number, need?: number, share?: number): void;
  /** Der Wunsch nach einem Angriffsplatz; `false` = andere sind dran */ slot(a: Actor, target: Actor, ok: boolean, used: number, cap: number): void;
  /** Bewertung eines möglichen Ziels */ rate(a: Actor, target: Actor, score: number): void;
  /** gewähltes Ziel oder keines */ target(a: Actor, target: Actor | null, forced: boolean): void;
  /** Bewegung; `about` nennt, worauf sie sich bezieht */ does(a: Actor, what: Doing, about?: Actor | number): void;
  /** Ende der Überlegung in diesem Schritt */ done(a: Actor): void;
}
export const insight: { ear: Ear | null } = { ear: null };
