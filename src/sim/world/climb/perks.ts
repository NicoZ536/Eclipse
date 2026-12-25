/** Was die Abschnitte des Kapitels einbringen (data/chapters/skychain, `perk`). Gilt nur auf der Kette, in Aufträgen wie im freien Aufstieg, und nur für den, der es hat. */
import type { Actor } from '../../../contracts/sim';
import { doneFlag } from '../../../data/chapters/flags';
import type { World } from '../../World';
import { offerBoons } from '../api';

/** Handschuhe, Karabiner, Pfeife, Zeichen, Brot */
const PERK = { gloves: 'chain_tracks', hook: 'chain_frauke', whistle: 'chain_foreman', sign: 'chain_letters', bread: 'chain_home' } as const;
/** Schild fürs Festhalten, Anteil am Leben */ export const HOOK = 0.1;
/** Merker stehen im Aufbau des Helden; sie ändern sich im Lauf nicht. */
export const hasPerk = (a: Actor, k: keyof typeof PERK): boolean => a.kind === 'player' && !!a.setup?.story?.includes(doneFlag(PERK[k]));
/** Beim Aufbruch: Trank und Segen. Nach einem Umzug ist beides schon verteilt (`chainKit`). */
export function packForChain(w: World) {
  for (const p of w.players) { if (p.mem.chainKit) continue; p.mem.chainKit = true; if (hasPerk(p, 'bread')) p.potions++; if (hasPerk(p, 'sign')) offerBoons(w, p.id, { title: 'Das Zeichen der Familie', text: 'Hammer und Sonne auf deiner Ausrüstung: Wähle einen Segen für diesen Lauf.' }); }
}
