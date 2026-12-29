import type { Actor } from '../contracts/sim';
import type { World } from './World';
import { dist2 } from '../core/math';
import { pace } from '../data/pace';
import { Regions } from './registry';

/** Skalierung nach Gruppengröße: einzige Quelle für alles, was von der Zahl der Spieler abhängt. Regeln in docs/SERVER.md, Abschnitt 3. */
export type PartySize = 1 | 2 | 3 | 4;
export interface PartyScale {
  /** Leben jedes Gegners */ foeHp: number; foeDamage: number; foePoise: number;
  /** zusätzlich zu foeHp, beim Auftritt des Bosses */ bossHp: number; bossPoise: number; /** zusätzlich zu foeDamage: Seine Schläge verteilen sich auf mehr Köpfe */ bossDamage: number; /** Atempause nach Angriffen */ bossRest: number;
  /** Punkte je Welle */ waveBudget: number; /** Köpfe je Welle; was darüber hinausginge, wird zu Eliten */ maxWave: number; /** Eliten in der letzten Welle eines Schlüsselkampfs */ keyElites: number;
  /** Fundchance je gewöhnlichem Gegner, je Kopf (Erfahrung: `partyXp`). Truhen, Bosse und Ereignisse bleiben voll. */ reward: number;
  /** Fundchance je Elite, je Kopf: Größere Gruppen treffen gut doppelt so viele, und Eliten tragen den größten Teil der Beute. */ eliteReward: number;
  /** Abklingzeit der Synergien je Ziel */ synergyCooldown: number;
  /**
   * Obergrenze gleichzeitig lebender Gegner je Welt; weitere warten, bis Platz ist. Auf dem iPhone sind 40 Figuren einschließlich Helden und
   * Beschworener vorgesehen: Vier Helden bringen mehr davon mit als zwei, also bleibt weniger für Gegner. Zu zweit kamen gemessen bis 21.
   */ maxFoes: number;
  /** Abstand gezielter Würfe, die jeden Helden einzeln treffen (Ascheregen, Schmiedeglut) */ salvo: number;
}
/** 1 und 2 sind die Werte vor dem Umbau und bleiben unverändert; 3 und 4 sind mit Bots eingestellt: Bosskämpfe etwa so lang wie zu zweit, Stürze je Kopf ähnlich, Ertrag je Kopf und Lauf leicht darüber. */
export const PARTY: Readonly<Record<PartySize, PartyScale>> = {
  1: { foeHp: 1.25, foeDamage: 1, foePoise: 1, bossHp: 1, bossPoise: 1, bossDamage: 1, bossRest: 1, waveBudget: 1, maxWave: 9, keyElites: 1, reward: 1, eliteReward: 1, synergyCooldown: 1, maxFoes: 24, salvo: 1 },
  2: { foeHp: 1.6, foeDamage: 1, foePoise: 1, bossHp: 1.28, bossPoise: 1, bossDamage: 1, bossRest: 1, waveBudget: 1.3, maxWave: 9, keyElites: 2, reward: 1, eliteReward: 1, synergyCooldown: 1, maxFoes: 24, salvo: 1 },
  3: { foeHp: 1.85, foeDamage: 1.05, foePoise: 1.25, bossHp: 1.85, bossPoise: 1.4, bossDamage: 1.15, bossRest: 0.75, waveBudget: 1.65, maxWave: 10, keyElites: 2, reward: 0.82, eliteReward: 0.6, synergyCooldown: 1.25, maxFoes: 18, salvo: 1.25 },
  4: { foeHp: 2.1, foeDamage: 1.1, foePoise: 1.5, bossHp: 2.25, bossPoise: 1.8, bossDamage: 1.35, bossRest: 0.55, waveBudget: 2, maxWave: 12, keyElites: 3, reward: 0.72, eliteReward: 0.45, synergyCooldown: 1.5, maxFoes: 18, salvo: 1.5 },
};
/** Tempo des Aufrichtens nach Zahl der Helfer */ export const REVIVE_SPEED: Readonly<Record<1 | 2 | 3, number>> = { 1: 1, 2: 1.5, 3: 1.8 };
/** Erfahrung je Gegner und Kopf. Im neuen Tempo so gemessen, dass Gruppen nur wenig schneller aufsteigen als ein einzelner Held (docs/FORTSCHRITT.md). Bosse bleiben voll. */
export const partyXp = (players: number): number => pace().partyXp[Math.max(1, Math.min(4, Math.round(players) || 1)) - 1]!;
export const partyScale = (players: number): PartyScale => PARTY[Math.max(1, Math.min(4, Math.round(players) || 1)) as PartySize];

/** Werte für diese Welt. Es zählt jeder, dessen Platz im Lauf nicht endgültig frei wurde, auch Getrennte und Gefallene. */
export const partyOf = (w: World): PartyScale => partyScale(w.players.length);
/** Nachlass in Aufträgen zu zweit, zu dritt, zu viert ab Gebietslevel 16, davor anteilig: Ein einzelner Held mit der Heilerin wird geheilt, eine Gruppe nicht. Gemessen mit tests/quests.groups.ts. */
const EASE = [0, 0.36, 0.28, 0.14]; /** Weiterer Nachlass, wenn sich Klassen wiederholen: Dann fehlen Schutz, Heilung oder Reichweite. */ const ALIKE = 0.46;
/** Faktor auf die Truppenstärke aller Kämpfe eines Auftrags; freie Expeditionen kennen keinen. */
export function aid(w: World): number {
  const n = Math.max(1, Math.min(4, w.players.length)); if (n < 2 || !w.state.spec.quest) return 1; return (1 - EASE[n - 1]! * lateness(w)) * alike(w);
}
/**
 * Um so viel schwächer schlagen Gegner in Aufträgen zu, wenn allein ein Begleiter mitkommt, der niemanden heilt: Aldric zieht sie wenigstens auf sich, Ilvara und Renn halten Abstand.
 * Zahl und Leben der Gegner bleiben, also auch Dauer und Lohn. Vorher siegte der Schattenläufer in `ash_links` mit dem Ritter 7-, mit der Heilerin 30-mal von 40 (docs/befunde/fehler-regeln.md, Nachprüfung).
 */
const UNTENDED: Partial<Record<string, number>> = { c_guardian: 0.3, c_arcanist: 0.45, c_hunter: 0.45 };
const mateOf = (w: World): string | undefined => w.state.actors.find((a) => a.kind === 'companion')?.defId;
export const untended = (w: World): number => (w.players.length > 1 || !w.state.spec.quest ? 1 : 1 - (UNTENDED[mateOf(w) ?? ''] ?? 0) * lateness(w));
/** Kommt die Heilerin mit? Von den vier Begleitern heilt nur sie. */ export const tended = (w: World): boolean => mateOf(w) === 'c_healer';
/** Rückwege führen in frühe Gebiete, spielen aber auf dem Level der laufenden Etappe */ const lateness = (w: World) => Math.min(1, Math.max(Regions.get(w.state.spec.regionId).level, w.state.spec.quest?.level ?? 0) / 16);
/** Anteil des Nachlasses, den wiederholte Klassen ausmachen. Um ihn steigt die Erfahrung je Gegner: Wer dieselbe Klasse spielt, steigt nicht langsamer auf. */
export function alike(w: World): number { const ps = w.players; return ps.length < 2 || !w.state.spec.quest ? 1 : 1 - (1 - new Set(ps.map((p) => p.defId)).size / ps.length) * ALIKE * (0.4 + 0.6 * lateness(w)); }
/** Ab drei Spielern gelten eigene Regeln für die Zielwahl der Bosse, Platz und Tempo. Rückkehr der Gefallenen, Getrennte und Wartende sind schon zu zweit gleich geregelt. */
export const isGroup = (w: World) => w.players.length > 2;
/** Spieler, auf die Gespräche und Aufgaben warten: nur, wer verbunden und nicht endgültig gefallen ist. */
export function presentPlayers(w: World): Actor[] {
  const all = w.players; if (all.length < 2) return all; const here = all.filter((p) => !p.mem.absent && !p.dead); return here.length ? here : all;
}
/** Lebender Spieler, der einem der Punkte am nächsten steht. Zu zweit der erste lebende. */
export function leadPlayer(w: World, points: { x: number; z: number }[]): Actor | undefined {
  const up = w.players.filter((p) => w.isAlive(p)); if (up.length < 2 || !points.length || !isGroup(w)) return up[0];
  const near = (p: Actor) => points.reduce((m, q) => Math.min(m, dist2(p.x, p.z, q.x, q.z)), Infinity); return up.reduce((b, p) => (near(p) < near(b) ? p : b));
}
/** Reihum: die `n`, die am längsten nicht an der Reihe waren. Merkt sich die Wahl je Schlüssel im Akteur. */
export function inTurn(a: Actor, key: string, list: Actor[], n: number): Actor[] {
  const all = (a.mem.turns ??= {}) as Record<string, Record<string, number>>, last = (all[key] ??= {}), now = (a.mem.turnSeq = (a.mem.turnSeq ?? 0) + 1) as number;
  const out = [...list].sort((p, q) => (last[p.id] ?? 0) - (last[q.id] ?? 0) || p.id - q.id).slice(0, n); for (const h of out) last[h.id] = now; return out;
}
export const livingFoes = (w: World) => w.state.actors.reduce((n, a) => n + (a.team === 'foes' && !a.dead ? 1 : 0), 0);
/** So viele Gegner haben noch Platz. */ export const foeRoom = (w: World) => Math.max(0, partyOf(w).maxFoes - livingFoes(w));
