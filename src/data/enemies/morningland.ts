/** Gegner im Land im Morgen (docs/MORGENLAND.md). Gerüst: Werte und Angriffe folgen. */
import type { EnemyDef } from '../../contracts/defs';
import type { EnemyId } from '../../contracts/ids';
import { Enemies, reg } from '../../sim/registry';
const e = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], cost: number, o: Partial<EnemyDef> = {}): EnemyDef => ({ id, name, desc, family, role, brain: 'lost', scale: 1, armor: 8, keep: 1.4, hp: 262, power: 27, speed: 3, radius: 0.5, poise: 40, xp: 15, abilities: ['lost_claw', 'lost_lunge'], sense: 13, cost, ...o });
reg(Enemies,
  e('veil_walker', 'Tuchgänger', 'Hat sich ein Leintuch übergezogen, um durch das Licht zu kommen. Reiß es ihm mit einem schweren Treffer herunter.', 'lost', 'swarm', 1.5),
  e('shutter_guard', 'Ladenträger', 'Trägt einen Fensterladen als Schild. Greif ihn von hinten an oder locke ihn ins Licht, dann lässt er ihn sinken.', 'knight', 'tank', 4),
  e('night_moth', 'Nachtfalter', 'Fliegt im Schwarm und sticht von oben zu. Ins Licht folgt er dir nicht.', 'beast', 'skirmisher', 1),
  e('candle_snuffer', 'Kerzenlöscher', 'Stößt mit einer langen Stange zu und hängt helle Plätze wieder zu. Besiege ihn, bevor es dunkel wird.', 'caster', 'ranged', 3),
  e('bell_footman', 'Glockendiener', 'Läutet, und die anderen greifen schneller an. Besiege ihn zuerst.', 'caster', 'support', 3),
  e('scarecrow', 'Vogelscheuche', 'Steht still im Feld, bis du nah genug bist. Dann schlägt sie mit beiden Armen zu.', 'giant', 'bruiser', 8, { hp: 1980, power: 57, radius: 1.1, scale: 1.7, poise: 320, xp: 64 }),
);
