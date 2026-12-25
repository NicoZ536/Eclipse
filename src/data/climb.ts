/** Der freie Aufstieg: Strecken mit ihren Aufgaben und ihrem Lohn, Höhenmarken und was man von oben sieht. Regeln: docs/KETTE.md, Ablauf: sim/world/climb. */
import type { BurdenId } from '../contracts/sim';
import { Rng, hash2 } from '../core/rng';
import type { BeatOpts } from './chapters/types';
import { BURDENS } from './chain';

// ------------------------------------------------------------ Aufgaben
/** Eigene Aufgaben der Kette (sim/world/climb/tasks), alle anderen sind Abläufe der Aufträge (data/quests/beats) */
export type Task = 'fight' | 'bolts' | 'heat' | 'watch' | 'nest' | 'levers' | 'winch' | 'lure' | 'cart' | 'glow' | 'duel' | 'quench' | 'thief' | 'friend';
export interface TaskDef { /** so steht sie in der Wahl am Rastplatz */ name: string; /** Auftragszeile */ text: string; /** Ablauf und seine Angaben */ beat?: string; opts?: BeatOpts }
export const TASKS: Record<Task, TaskDef> = {
  fight: { name: 'Kampf', text: 'Besiegt alle Gegner' },
  bolts: { name: 'Bolzen lösen', text: 'Löst die Bolzen' },
  heat: { name: 'glühende Platten', text: 'Besiegt alle Gegner und meidet die glühenden Platten' },
  watch: { name: 'Wachführer', text: 'Besiegt den Wachführer' },
  nest: { name: 'Wurmnester', text: 'Zerschlagt die Wurmnester', beat: 'nest', opts: { look: 'cold_forge', foe: 'link_crawler', call: 'In den alten Öfen nisten Kettenwürmer. Zerschlagt die Öfen, sonst kommen immer mehr!', line: 'Zerschlagt die Öfen' } },
  levers: { name: 'Sperren öffnen', text: 'Öffnet die Sperren', beat: 'levers', opts: { prompt: 'Sperre öffnen', line: 'Öffnet die leuchtende Sperre', call: 'Drei Sperren halten dieses Glied. Öffnet immer die, die gerade leuchtet!' } },
  winch: { name: 'Kurbel bewachen', text: 'Dreht die Kurbel', beat: 'winch', opts: { line: 'Beschützt die Kurbel', call: 'Mit der Kurbel lasst ihr das Glied hinunter. Dreht sie und haltet die Gegner von ihr fern!' } },
  lure: { name: 'Pulverfässer', text: 'Lockt die Gegner an die Fässer', beat: 'lure', opts: { line: 'Lockt die Gegner an die Fässer', call: 'Hier stehen noch Pulverfässer. Lockt die Gegner daran vorbei, dann gehen sie hoch!' } },
  cart: { name: 'volle Karren', text: 'Stoßt einen Karren an', beat: 'ore_cart', opts: { prompt: 'Karren anstoßen', line: 'Schickt die Karren in die Gegner', call: 'Auf den Gleisen stehen volle Karren. Stoßt sie an, wenn Gegner im Weg stehen!' } },
  glow: { name: 'Glutregen', text: 'Weicht der Glut aus', beat: 'falling', opts: { line: 'Weicht der Glut aus, bis es aufhört', call: 'Über euch wird geschmiedet, und die Glut fällt bis hierher. Bleibt in Bewegung!' } },
  duel: { name: 'Zweikampf', text: 'Besiegt den Aufseher', beat: 'duel' },
  quench: { name: 'glühendes Glied löschen', text: 'Löscht das Glied', beat: 'quench', opts: { line: 'Löscht das glühende Glied', call: 'Dieses Glied ist noch ganz heiß. Löscht es mit Wasser aus den Fässern!' } },
  thief: { name: 'Dieb', text: 'Holt den Dieb ein', beat: 'runner', opts: { name: 'Der Vorratsdieb', look: 'sacks', foe: 'link_mender', line: 'Holt euren Vorratssack zurück', call: 'Ein Geselle rennt mit einem eurer Vorratssäcke davon. Holt ihn ein, bevor er Hilfe ruft!' } },
  friend: { name: 'Geselle in Not', text: 'Helft dem Gesellen', beat: 'ally', opts: { npc: 'woodcutter', name: 'Der Geselle', line: 'Helft dem Gesellen', call: 'Ein Geselle will nach Hause, und die Wachen lassen ihn nicht gehen. Helft ihm!', done: 'Der Geselle: „Danke! Bis zum Rastplatz komme ich mit euch.“' } },
};
/** Aufseher im Zweikampf, der Reihe nach */
export const WARDENS: BeatOpts[] = [
  { mode: 'guard', foe: 'sol_shield', name: 'Der Aufseher mit dem Schild' },
  { mode: 'fury', foe: 'sol_hook', name: 'Der Aufseher mit dem Hammer' },
  { mode: 'charge', foe: 'sol_pike', name: 'Der eilige Aufseher' },
];

// ------------------------------------------------------------ Strecken
/** Lohn am Amboss, wenn die Strecke geschafft ist */
export type PrizeId = 'potions' | 'might' | 'chest' | 'lull' | 'vigor' | 'boon';
export const PRIZES: Record<PrizeId, string> = {
  potions: '2 Tränke für jeden', might: '+6 % Schaden bis Laufende', chest: 'eine zweite, bessere Truhe', lull: 'auf der nächsten Strecke zieht die Kette nur halb so oft', vigor: '+7 % Höchstleben bis Laufende', boon: 'ein zusätzlicher Segen für jeden',
};
export interface RouteDef { id: string; name: string; text: string; tasks: readonly [Task, Task, Task, Task]; prize: PrizeId; /** steht ab dieser Höhe zur Wahl */ from: number }
export const ROUTES: readonly RouteDef[] = [
  { id: 'stairs', name: 'Die Gesellentreppe', text: 'Hier wohnen die Gesellen. Viele von ihnen wollen nach Hause.', tasks: ['friend', 'bolts', 'fight', 'watch'], prize: 'potions', from: 0 },
  { id: 'furnace', name: 'Die heißen Glieder', text: 'Diese Glieder sind frisch geschmiedet und noch nicht kalt.', tasks: ['quench', 'fight', 'heat', 'glow'], prize: 'might', from: 0 },
  { id: 'yard', name: 'Das Lager im Wind', text: 'Hier lagern Nieten, Pulver und Vorräte. Manche bedienen sich daran.', tasks: ['cart', 'thief', 'lure', 'fight'], prize: 'chest', from: 0 },
  { id: 'cranks', name: 'Die Windenhäuser', text: 'Von hier aus wird die Kette straff gezogen. Zerlegt ihr die Winden, hat sie Pause.', tasks: ['levers', 'fight', 'winch', 'bolts'], prize: 'lull', from: 0 },
  { id: 'burrow', name: 'Die hohlen Glieder', text: 'Würmer haben die Glieder leer gefressen. Innen ist es warm und sehr laut.', tasks: ['nest', 'lure', 'fight', 'nest'], prize: 'vigor', from: 5 },
  { id: 'patrol', name: 'Die Wachstrecke', text: 'Hier stehen die Aufseher, die Karhaz selbst ausgesucht hat.', tasks: ['duel', 'watch', 'fight', 'duel'], prize: 'boon', from: 5 },
  { id: 'thin', name: 'Die dünnen Glieder', text: 'Hier war das Eisen knapp. Alles wackelt, und jeder arbeitet unter Zeitdruck.', tasks: ['winch', 'glow', 'thief', 'levers'], prize: 'boon', from: 10 },
  { id: 'clouds', name: 'Über dem Nebel', text: 'So weit oben war lange niemand mehr. Von hier seht ihr bis zum Meer.', tasks: ['duel', 'cart', 'quench', 'friend'], prize: 'chest', from: 15 },
];
export const routeOf = (id: string | undefined): RouteDef => ROUTES.find((r) => r.id === id) ?? ROUTES[0]!;
/** Erste Strecke eines Aufstiegs; sie steht fest */
export const firstRoute = (seed: number): RouteDef => new Rng(hash2(seed, 0x7a51)).pick(ROUTES.filter((r) => !r.from));
/** Eine Wahl am Rastplatz: Strecke, wahlweise mit einer Last */
export interface Offer { route: RouteDef; burden?: BurdenId }
/** Was am `rest`-ten Rastplatz (ab 1) zur Wahl steht. Eben erst erreichbare Strecken sind sicher dabei, die gerade gestiegene nie. `wide` = eine Strecke mehr (Fernrohr). */
export function offersAt(seed: number, rest: number, height: number, prev: string | undefined, burdens: readonly BurdenId[], wide = false): Offer[] {
  const rng = new Rng(hash2(seed, 0xb4d + rest)), pool = rng.shuffle(ROUTES.filter((r) => r.from <= height && r.id !== prev)), fresh = pool.filter((r) => r.from > 0 && r.from === height), l = [...fresh, ...pool.filter((r) => !fresh.includes(r))], open = BURDENS.filter((b) => !burdens.includes(b.id));
  const heavy = open.length ? rng.pick(open).id : undefined, n = wide ? 3 : 2; return [...l.slice(0, n).map((route) => ({ route })), ...(heavy && l[n] ? [{ route: l[n]!, burden: heavy }] : [])];
}
/** Kette des Tages: Alle steigen dieselben Strecken, eine Wahl gibt es nicht. */
export function dayRoute(seed: number, rest: number): RouteDef { let r = firstRoute(seed); for (let k = 1; k <= rest; k++) r = offersAt(seed, k, k * 5, r.id, [])[0]!.route; return r; }

// ------------------------------------------------------------ Höhenmarken
/** Bleibende Kleinigkeiten für die eigene beste Höhe. Sie gelten auf der Kette, im freien Aufstieg wie am festen Tag, und folgen allein aus der Bestmarke. */
export type MarkId = 'rope' | 'spyglass' | 'coat' | 'crew' | 'sun' | 'summit';
export interface MarkDef { id: MarkId; at: number; name: string; text: string }
export const MARKS: readonly MarkDef[] = [
  { id: 'rope', at: 10, name: 'Langes Seil', text: 'Ihr beginnt jeden Aufstieg mit 1 Trank mehr.' },
  { id: 'spyglass', at: 15, name: 'Arnulfs Fernrohr', text: 'Am Rastplatz steht eine Strecke mehr zur Wahl.' },
  { id: 'coat', at: 20, name: 'Warmer Mantel', text: 'Auf der Kette hast du 6 % mehr Höchstleben.' },
  { id: 'crew', at: 25, name: 'Freund der Gesellen', text: 'An jedem Rastplatz schenken dir die Gesellen 1 Trank.' },
  { id: 'sun', at: 30, name: 'Kleine Sonne', text: 'Auf der Kette verursachst du 6 % mehr Schaden.' },
  { id: 'summit', at: 40, name: 'Eigener Haltering', text: 'Du beginnst jeden Aufstieg mit einem Segen mehr.' },
];
export const markFlag = (id: MarkId) => `high_${id}`;
/** Merker für den Aufbau des Helden */ export const markFlags = (best: number): string[] => MARKS.filter((m) => best >= m.at).map((m) => markFlag(m.id));
export const nextMark = (best: number): MarkDef | undefined => MARKS.find((m) => m.at > best);
/** Was man vom Rastplatz aus sieht, je Höhe einmal */
export const VIEWS: Record<number, string> = {
  5: 'Unter euch liegt die Zitadelle, klein wie ein Spielzeug.', 10: 'Ihr seid über den Wolken. Zum ersten Mal hört ihr die Hämmer von ganz oben.', 15: 'Von hier seht ihr über den Nebel. Weit draußen brennen Lichter!',
  20: 'Die Lichter draußen stehen in einer Reihe, und eines davon bewegt sich.', 25: 'Die Zuflucht ist nur noch ein heller Punkt. Dort schwenkt jemand eine Laterne für euch.', 30: 'Über euch glänzt der große Nagel. Bis dorthin sind es noch sehr viele Glieder.',
};
