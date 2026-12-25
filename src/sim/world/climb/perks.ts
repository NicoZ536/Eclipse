/** Was die Abschnitte des Kapitels einbringen (data/chapters/skychain, `perk`). Gilt nur auf der Kette, in Aufträgen wie im freien Aufstieg, und nur für den, der es hat. */
import type { Actor } from '../../../contracts/sim';
import { doneFlag } from '../../../data/chapters/flags';
import type { World } from '../../World';
import { MARKS, markFlag, type MarkId } from '../../../data/climb';
import { offerBoons, runEffect } from '../api';

/** Handschuhe, Karabiner, Pfeife, Zeichen, Brot */
const PERK = { gloves: 'chain_tracks', hook: 'chain_frauke', whistle: 'chain_foreman', sign: 'chain_letters', bread: 'chain_home' } as const;
/** Schild fürs Festhalten, Anteil am Leben */ export const HOOK = 0.1;
/** Merker stehen im Aufbau des Helden; sie ändern sich im Lauf nicht. */
export const hasPerk = (a: Actor, k: keyof typeof PERK): boolean => a.kind === 'player' && !!a.setup?.story?.includes(doneFlag(PERK[k]));
/** Hat dieser Held die Höhenmarke? Sie steht wie die Abschnitte als Merker im Aufbau. */
export const hasMark = (a: Actor, id: MarkId): boolean => a.kind === 'player' && !!a.setup?.story?.includes(markFlag(id));
/** Höhe der höchsten Marke, die er schon hat */
export const highest = (a: Actor): number => MARKS.reduce((v, m) => (hasMark(a, m.id) ? m.at : v), 0);
/** Beim Aufbruch: Tränke, Segen und die Höhenmarken. Nach einem Umzug ist alles schon verteilt (`chainKit`). */
export function packForChain(w: World) {
  for (const p of w.players) {
    if (p.mem.chainKit) continue; p.mem.chainKit = true; if (hasPerk(p, 'bread')) p.potions++; if (hasMark(p, 'rope')) p.potions++; if (hasMark(p, 'coat')) runEffect(w, p, 'w_vigor', 0.06); if (hasMark(p, 'sun')) runEffect(w, p, 'w_might', 0.06);
    if (hasPerk(p, 'sign')) offerBoons(w, p.id, { title: 'Das Zeichen der Familie', text: 'Hammer und Sonne auf deiner Ausrüstung: Wähle einen Segen für diesen Lauf.' }); if (hasMark(p, 'summit')) offerBoons(w, p.id, { title: 'Dein eigener Haltering', text: 'Die Gesellen haben deinen Namen hineingeschlagen: Wähle einen Segen für diesen Lauf.' });
  }
}
