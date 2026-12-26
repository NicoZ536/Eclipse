/** Benannte Gegner der Aufträge. Hat ein Gegner mit dieser Kennung eigene Daten (data/enemies), gelten sie; sonst springt eine vorhandene Elite ein. */
import type { EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { Enemies } from '../../registry';
import { eliteMods } from '../encounters';

interface Named { name: string; /** Elite, die einspringt */ stand: EnemyId; /** Faktor auf Leben und Schaden der Elite */ hp: number; power?: number; scale?: number }
export const NAMED: Record<string, Named> = {
  // Zwischengegner der Kapitel; sie bekommen eigene Daten unter derselben Kennung (ohne Feld `boss`, sonst gälten sie als Gebietsboss)
  raven_hunter: { name: 'Der Rabenjäger', stand: 'shadow_hunter', hp: 4.2, scale: 1.15 }, wall_captain: { name: 'Die Mauerhauptfrau', stand: 'ruin_archer', hp: 4.5, scale: 1.15 },
  high_priest: { name: 'Der Oberpriester', stand: 'tide_priest', hp: 4.5, scale: 1.2 }, chain_smith: { name: 'Der Kettenschmied', stand: 'cursed_knight', hp: 2.4, scale: 1.15 }, chain_master: { name: 'Der Kettenmeister', stand: 'cursed_knight', hp: 2.8, power: 1.1, scale: 1.2 },
  // Ziele freier Jagden
  greymaw: { name: 'Graumähne', stand: 'thorn_beast', hp: 2.8, scale: 1.25 }, fogwife: { name: 'Die Nebelfrau', stand: 'mist_witch', hp: 3.4, scale: 1.15 },
  jailer: { name: 'Der Kerkermeister', stand: 'cursed_knight', hp: 2.1, scale: 1.15 }, glutton: { name: 'Der Nimmersatt', stand: 'soul_eater', hp: 2.1, scale: 1.25 }, stonefoot: { name: 'Der Koloss von Valtheris', stand: 'colossus', hp: 0.8, power: 0.9 },
  stage_star: { name: 'Der Hofschauspieler', stand: 'cursed_knight', hp: 2.1, power: 0.9, scale: 1.12 },
  ferryman: { name: 'Der Fährmann', stand: 'drowned', hp: 4.2, scale: 1.2 }, liar: { name: 'Der falsche Priester', stand: 'tide_priest', hp: 4, scale: 1.15 }, shellback: { name: 'Der Muschelriese', stand: 'colossus', hp: 0.8, power: 0.9 },
  temple_cook: { name: 'Der Tempelkoch', stand: 'drowned', hp: 3.7, scale: 1.28 },
  // Frostkrone
  gatekeeper: { name: 'Der Torwächter', stand: 'crown_archer', hp: 5.6, power: 0.85, scale: 1.2 }, bridge_giant: { name: 'Der Brückenriese', stand: 'glacier', hp: 1, power: 0.72, scale: 1.1 },
  // Vereiste Türen
  wood_taker: { name: 'Der Brennholzeintreiber', stand: 'cursed_knight', hp: 3.6, power: 0.9, scale: 1.2 },
  // Die Kette hinauf
  foreman: { name: 'Der Vorarbeiter', stand: 'sol_hook', hp: 3.4, power: 0.9, scale: 1.25 }, ring_eater: { name: 'Der Ringfresser', stand: 'link_crawler', hp: 5.2, power: 0.85, scale: 1.7 },
  // Jagdbrett: führt das letzte Aufgebot
  last_sergeant: { name: 'Der letzte Feldwebel', stand: 'sol_shield', hp: 2, scale: 1.3 },
  // Unterstadt
  dinner_ringer: { name: 'Der Dauerläuter', stand: 'bell_bearer', hp: 4.2, scale: 1.2 }, beam_thief: { name: 'Der Balkendieb', stand: 'beam_carrier', hp: 1.1, power: 0.9, scale: 1.1 },
  // Land im Morgen
  walking_scarecrow: { name: 'Die laufende Vogelscheuche', stand: 'scarecrow', hp: 1.9, power: 0.7, scale: 1.15 }, head_waiter: { name: 'Der Oberdiener', stand: 'candle_snuffer', hp: 3.4, power: 0.8, scale: 1.3 },
  // Rückwege in frühere Gebiete (data/chapters/back)
  poacher: { name: 'Der Wilderer', stand: 'shadow_hunter', hp: 3.2, scale: 1.12 }, gravedigger: { name: 'Der Totengräber', stand: 'cursed_knight', hp: 2.1, scale: 1.15 },
  netman: { name: 'Der Netzfischer', stand: 'drowned', hp: 4.2, scale: 1.2 }, ash_beast: { name: 'Die Aschebestie', stand: 'thorn_beast', hp: 2.8, scale: 1.3 },
  // Wüste am Leuchtturm
  lamp_eater: { name: 'Der Lampenfresser', stand: 'lamp_moth', hp: 3.4, scale: 1.4 },
  // Nebelmeer
  old_pincer: { name: 'Der alte Zwicker', stand: 'shell_crab', hp: 3.4, scale: 1.5 },
  // Kapitel 4 und 5
  rusttusk: { name: 'Rostzahn', stand: 'thorn_beast', hp: 2.8, scale: 1.3 }, embercaller: { name: 'Der Glutrufer', stand: 'ash_shaman', hp: 3.4, scale: 1.2 }, jester: { name: 'Der Hofnarr', stand: 'shadow_hunter', hp: 3, scale: 1.15 }, slag_giant: { name: 'Der Schlackenriese', stand: 'colossus', hp: 1.1, power: 0.75, scale: 1.1 },
  black_knight: { name: 'Der Schwarze Ritter', stand: 'cursed_knight', hp: 2.1, scale: 1.2 }, night_preacher: { name: 'Der Nachtprediger', stand: 'eclipse_acolyte', hp: 3.2, scale: 1.2 }, prowler: { name: 'Der Schleicher', stand: 'shadow_hunter', hp: 3.2, scale: 1.15 }, puppeteer: { name: 'Der Puppenspieler', stand: 'eclipse_acolyte', hp: 3.2, scale: 1.15 },
};
/** Setzt einen benannten Gegner. `share` = Lebensanteil, mit dem er erscheint, wenn er zuvor geflohen ist. */
export function spawnNamed(w: World, id: string, x: number, z: number, roomId: number, o: { share?: number; look?: 'none' | 'emerge' } = {}): Actor {
  const n = NAMED[id], own = Enemies.find(id as EnemyId), at = { level: w.mem.level as number, look: o.look ?? 'emerge', roomId } as const;
  const a = own ? w.spawnEnemy(id as EnemyId, x, z, at) : w.spawnEnemy(n?.stand ?? 'lost', x, z, { ...at, elite: (w.mem.namedElite ??= eliteMods(w, 0.2)) });
  if (!own && n) { a.name = n.name; a.stats.maxHp = Math.round(a.stats.maxHp * n.hp); a.stats.power *= n.power ?? 1; a.scale *= n.scale ?? 1; }
  a.hp = Math.max(1, a.stats.maxHp * (o.share ?? 1)); a.mem.named = id; return a;
}
