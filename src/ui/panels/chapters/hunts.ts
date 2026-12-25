/** Stand des Kapitels „Das Jagdbrett“: drei Reihen Zeichnungen, dann der letzte Zettel. Steht am Brett und im Ergebnis einer Jagd. */
import { CAPTAIN_IDS, type HuntPick } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { linksOf } from '../../../data/hunts/captains';
import { HUNT_PERKS } from '../../../data/hunts/perks';
import { LAST_FLAG } from '../../../data/hunts/quests';
import { HUNT } from '../../../data/stages';
import { huntNext } from '../../../meta/board';
import { h } from '../../core/dom';
import { nbsp } from '../../core/format';
import { icon } from '../../icons/icon';

/** `won`: Diese Jagd ist gerade geschafft; dazu steht, was Brannoc aus dem Glied macht */
export function huntStand(p: ProfileSave, cls = 'hb-stand', won?: HuntPick): HTMLElement {
  const has = (f: string) => !!p.story.flags[f], n = linksOf(has), done = has(LAST_FLAG), perk = won && won !== 'last_camp' ? HUNT_PERKS[won] : null, marks = [...HUNT.tiers.slice(1), CAPTAIN_IDS.length];
  return h('div', { class: cls }, h('ol.rm-stages', { 'aria-label': `${n} von ${CAPTAIN_IDS.length} Kettengliedern` }, marks.map((m, i) => h('li', { class: n >= m ? 'done' : n >= (marks[i - 1] ?? 0) ? 'now' : '' })), h('li', { class: `boss${done ? ' done' : n >= CAPTAIN_IDS.length ? ' now' : ''}` }, icon('flag'))),
    h('p', nbsp(done ? 'Alle Zettel sind erledigt. Jagen könnt ihr weiterhin.' : `${n ? `${n} von ${CAPTAIN_IDS.length} Gliedern. ` : ''}${huntNext(p)}`)), perk ? h('p.hb-perk', icon(perk.icon), h('span', h('b', perk.name), ' ', nbsp(perk.text))) : null);
}
