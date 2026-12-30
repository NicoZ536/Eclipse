/**
 * Stellschrauben der Physik. Voreingestellt neutral: So rechnet das Spiel bitgleich wie ohne sie. Gesetzt werden sie nur vom Inhaltspaket (src/pack/sim/physics)
 * und vom Debugging-Modus. Je Figur gilt zuerst `mem.body`, dann die Regel ihrer Art.
 */
import type { Actor } from '../contracts/sim';
import type { World } from './World';

export interface BodyRule {
  /** Halbmesser in m, nur je Art */ radius?: number;
  /** Masse, siehe `mass` in movement: Held 1000, Begleiter 2, Verlorener etwa 6 */ mass?: number;
  /** Reibung: wie rasch Stöße abklingen, 1 = wie im Spiel */ friction?: number;
  /** Bodenhaftung: wie rasch jemand anläuft und bremst, 1 = wie im Spiel, klein = Eis */ grip?: number;
  /** true = lässt sich nicht schieben, false = auch sonst Unverrückbares gibt nach */ solid?: boolean;
  /** stößt mit keiner Figur zusammen */ ghost?: boolean;
  /** geht durch Wände, Requisiten und Tore */ through?: boolean;
  /** steht still, wo es ist */ frozen?: boolean;
}
/** Stoff und Haar, Faktoren auf den Schnitt */ export interface ClothRule { stiff: number; damping: number; gravity: number; /** Fahrtwind und Brise */ wind: number }
export const PLAIN: Readonly<ClothRule> = { stiff: 1, damping: 1, gravity: 1, wind: 1 };

export const RULES: {
  /** Der Debugging-Modus läuft: Auch einzelne Figuren können Regeln tragen. Im Spiel immer falsch, dann kostet jede Abfrage nur zwei Vergleiche. */ live: boolean;
  /** Schwerkraft: Sprünge, Stoff, Haar, Partikel, Trümmer */ gravity: number; friction: number; grip: number; /** Stärke aller Stöße */ push: number;
  bodies: Record<string, BodyRule> | null; /** Stoff je Figurenmodell */ cloth: Record<string, ClothRule> | null; /** … und für alle Übrigen */ allCloth: ClothRule | null;
} = { live: false, gravity: 1, friction: 1, grip: 1, push: 1, bodies: null, cloth: null, allCloth: null };

export function bodyRule<K extends keyof BodyRule>(a: Actor, key: K): BodyRule[K] {
  if (RULES.bodies === null && !RULES.live) return undefined; const own = (a.mem.body as BodyRule | undefined)?.[key]; return own !== undefined ? own : RULES.bodies === null ? undefined : RULES.bodies[a.defId]?.[key];
}
export const frictionOf = (a: Actor) => (RULES.bodies === null && !RULES.live ? RULES.friction : RULES.friction * (bodyRule(a, 'friction') ?? 1));
export const gripOf = (a: Actor) => RULES.grip * (bodyRule(a, 'grip') ?? 1);
/** Halbmesser dieser Art, falls eine Regel ihn ändert */ export const radiusOf = (defId: string, usual: number) => RULES.bodies?.[defId]?.radius ?? usual;
export const clothOf = (model: string): ClothRule | null => RULES.cloth?.[model] ?? RULES.allCloth;
/** Hält der Debugging-Modus die Physik an? Entscheidungen, Aktionen und Uhren laufen weiter, nur bewegt sich nichts. */
export const stilled = (w: World): boolean => w.mem.stilled === true;

/** Regeln des Kampfes, die sonst als feste Zahlen im Programm stünden. Voreingestellt wie im Spiel; gesetzt nur vom Inhaltspaket (src/pack/sim/forge/classes). */
export const FIGHT = {
  /** Heilung eines Tranks, Anteil des Lebens */ potion: 0.4, /** s bis zum nächsten */ potionRest: 1,
  /** Rolle: Weite in m, Dauer und Unverwundbarkeit in s, Ausdauer; je Klasse kommen Abweichungen dazu */ dodgeDist: 1, dodgeTime: 1, dodgeSafe: 1, dodgeStamina: 1,
  /** s nach Beginn der Rolle, in denen ein vermiedener Treffer als perfekt gilt */ perfectDodge: 0.18, /** Streuung jedes Treffers */ spread: 0.06,
  /** s zum Aufhelfen, s bis zum Verbluten */ revive: 3, bleedout: 45, /** Leben nach dem Aufhelfen */ reviveHp: 0.4,
  /** Sprint: Ausdauer je s und Tempo */ sprintCost: 9, sprintSpeed: 1.4, /** höchste kritische Trefferchance, höchstes Angriffstempo, höchste Verkürzung */ maxCrit: 0.75, maxHaste: 2, maxCdr: 0.5,
};
