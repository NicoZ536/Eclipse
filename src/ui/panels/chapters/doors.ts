/**
 * Gunnars Buch am Portal: die acht vereisten Türen als Seiten. Man sieht, wen man schon befreit hat und was die Person mitgibt, welche Türen gerade zur Wahl stehen
 * und welche noch warten. Die letzte Zeile ist geschwärzt, bis alle anderen Türen offen sind. Erst mit Etappe 2, vorher gibt es diesen Reiter nicht.
 */
import type { DoorId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { CHAPTERS } from '../../../data/chapters';
import type { StagePerk } from '../../../data/chapters';
import { DOORS } from '../../../data/doors';
import { chapterKnown, chapterView, type ChapterView } from '../../../meta/chapters';
import { Regions } from '../../../sim/registry';
import { h, type Child } from '../../core/dom';
import { icon } from '../../icons/icon';
import { portrait } from '../stations/portrait';
import { fold } from '../../core/fold';

export interface DoorPage { id: DoorId; quest: string; name: string; /** Gebiet */ where: string; state: 'open' | 'choice' | 'later' | 'hidden'; /** wer dort wohnt */ who: string; perk?: StagePerk }
/** „Bertil und Svea“ */
const names = (id: DoorId) => DOORS[id].sleepers.map((s) => s.split(',')[0]).join(' und ');
/** Stand des Kapitels, solange man es am Portal sehen soll: ab Linns Laterne, auch nach dem Ende */
export const doorChapter = (p: ProfileSave): ChapterView | null => (chapterKnown(p, 'doors') ? chapterView(p, 'doors') : null);
export function doorPages(p: ProfileSave): DoorPage[] {
  const c = CHAPTERS.doors, v = doorChapter(p); if (!c || !v) return [];
  const free = v.offers.filter((o) => o.spec.step !== 'free').map((o) => o.spec.id), last = v.stage >= v.stages.length;
  return [...c.stages.map((s) => ({ t: s.story, perk: s.perk })), { t: c.boss, perk: undefined }].map(({ t, perk }): DoorPage => {
    const id = t.door!, d = DOORS[id], open = !!p.story.flags[`door_${id}`], secret = t === c.boss && !last && !open;
    return { id, quest: t.id, name: secret ? 'Eine geschwärzte Zeile' : d.name, where: secret ? 'Hier war einmal eine Adresse' : Regions.get(d.region).name, state: open ? 'open' : secret ? 'hidden' : free.includes(t.id) ? 'choice' : 'later', who: names(id), ...(perk ? { perk } : {}) };
  });
}
const NOTE: Record<DoorPage['state'], string> = { open: '', choice: 'Steht zur Wahl', later: 'Noch vereist', hidden: 'Unleserlich' };
/** Liste der acht Seiten; `data-pick` wählt die Tür */
export const doorList = (l: DoorPage[], pick: (d: DoorPage) => void): Child => h('div.dl-book.scroll', { 'data-keep': 'doors' }, h('p.dl-intro', `Gunnars Buch: ${l.filter((d) => d.state === 'open').length} von ${l.length} Türen sind offen.`), h('div.dl-pages', l.map((d) => h('button.dl-page', { type: 'button', 'aria-pressed': 'false', 'data-pick': d.id, 'data-fk': 'door-' + d.id, class: d.state, onclick: () => pick(d), 'aria-label': `${d.name}, ${d.where}. ${d.state === 'open' ? `${d.who} befreit` : NOTE[d.state]}` },
  h('span.dl-face', d.state === 'open' ? portrait(`npc_guest_${d.id}`, '', true) ?? icon('star') : icon(d.state === 'hidden' ? 'lock' : 'ice')), h('span.dl-words', h('b', fold(d.name)), h('small', d.where), d.state === 'open' ? h('small.dl-free', `${d.who} befreit`) : h('em', NOTE[d.state])))))) as Child;
/** Einzelheiten zu einer Tür, über die man gerade nicht aufbricht */
export const doorText = (d: DoorPage): Child => d.state === 'hidden'
  ? h('p', 'Jemand hat diese Zeile mit Tinte überstrichen. Vielleicht weiß einer der anderen Befreiten, wer dort wohnt. Öffnet zuerst die übrigen Türen.')
  : [h('p', DOORS[d.id].text), h('p.rq-how', `Dahinter: ${DOORS[d.id].rule}`), d.perk ? h('span.rq-perk', icon(d.perk.icon), h('span', h('b', d.perk.name), h('span', d.perk.text))) : null, d.state === 'open' ? h('p.rq-have', `${d.who} ${d.who.includes(' und ') ? 'wohnen' : 'wohnt'} jetzt in der Zuflucht.`) : h('p.rq-how', 'Diese Tür steht im Buch. Ihr könnt sie bald wählen.')];
