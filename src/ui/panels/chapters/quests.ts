/** Auftragswahl am Portal: Stand des Kapitels, die angebotenen Aufträge mit Grund, Ort und Lohn. Nur im neuen Tempo, siehe data/pace. */
import { EXPEDITION_REGIONS, type RegionId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { giftText, QUEST_KIND } from '../../../data/chapters/kinds';
import { chapterView, type ChapterView, type QuestOffer } from '../../../meta/chapters';
import { h, type Child } from '../../core/dom';
import { icon } from '../../icons/icon';
import { legPoints, type RealmLayout } from '../buildings/realm';
import { judge } from '../buildings/travel';
import { Regions } from '../../../sim/registry';

/** Stand des Kapitels, solange dort Aufträge zur Wahl stehen */
export const openChapter = (p: ProfileSave, r: RegionId): ChapterView | null => { const v = p.story.unlockedRegions.includes(r) ? chapterView(p, r) : null; return v?.offers.length ? v : null; };
/** Der gewählte Auftrag; steht er nicht mehr zur Wahl, der erste */
export const chosen = (v: ChapterView, id: string | undefined): QuestOffer => v.offers.find((o) => o.spec.id === id) ?? v.offers[0]!;
/** Zeile unter dem Gebietsnamen */
export const stageLine = (v: ChapterView): string => (v.stage < v.stages.length ? `Etappe ${v.stage + 1} von ${v.stages.length}: ${v.stages[v.stage]!.name}` : 'Der Weg zum Boss ist frei');
/** Was noch fehlt, bis die Geschichte weitergeht */
export function leftLine(v: ChapterView): string {
  if (!v.step) return ''; if (v.step.due) return v.offers.length > 1 ? 'Die anderen Aufträge sind freiwillig und bringen nur Lohn.' : '';
  const n = v.need - v.free; return `Danach ${n > 1 ? `noch ${n === 2 ? 'ein Auftrag' : `${n - 1} Aufträge`}, dann` : 'geht die Geschichte weiter'}: ${v.step.name}.`;
}
export const stageDots = (v: ChapterView): Child => h('ol.rm-stages', { 'aria-label': `Etappen: ${v.stage} von ${v.stages.length} geschafft` }, v.stages.map((s, i) => h('li', { class: s.done ? 'done' : i === v.stage ? 'now' : '' }, h('span.sr', `${s.name}${s.done ? ', geschafft' : i === v.stage ? ', hier bist du' : ''}`))), h('li', { class: `boss${v.stage >= v.stages.length ? ' now' : ''}` }, icon('crown')));

/** Karten der Aufträge: Die gewählte ist aufgeschlagen und nennt Grund, Ablauf und Lohn. */
export function questList(v: ChapterView, own: number, id: string | undefined, pick: (id: string) => void): Child {
  const on = chosen(v, id);
  const row = (o: QuestOffer) => {
    const k = QUEST_KIND[o.spec.kind], away = o.region !== v.region ? Regions.get(o.region).name : '', open = o === on, j = judge(own, o.spec.level);
    return h('button.rm-quest', { type: 'button', role: 'radio', 'aria-checked': String(open), 'data-fk': 'q-' + o.spec.id, class: o.spec.step === 'free' ? '' : 'story', onclick: () => { if (!open) pick(o.spec.id); } },
      icon(k.icon), h('span.rq-head', h('b', o.name), h('small', `${k.name} · ${away || o.place}`)),
      open ? h('span.rq-more', h('span', o.why), h('span.rq-how', k.how), away ? h('span.rq-have', `Dafür geht es zurück in ein früheres Gebiet. Die Gegner dort sind jetzt so stark wie hier.`) : null, o.spec.have ? h('span.rq-have', `Schon geschafft: ${o.spec.have} von 3. Das bleibt erledigt.`) : null, o.spec.help ? h('span.rq-have', 'Reesa hilft: ein Level leichter, dazu ein Trank und ein Segen.') : null,
        h('span.rq-facts', h('span', h('small', 'Lohn'), ' ', h('b', giftText(o.spec.kind, o.region, o.spec.level))), o.spec.long ? h('span', h('small', 'Weg'), ' ', h('b', 'weit')) : null, h('span', h('small', `Level ${o.spec.level}`), ' ', h('b', { class: 'j-' + j.tone }, j.text)))) : null);
  };
  return h('div.rm-quests', { role: 'radiogroup', 'aria-label': 'Auftrag wählen' }, v.offers.map(row));
}

/** Wegmarken der Etappen auf der Reisekarte: geschafft gefüllt, die laufende größer, der Rest leer. Sie stehen auf dem Stück vor dem Ortsnamen, der verdeckte sie sonst. */
export function milestones(p: ProfileSave, l: RealmLayout): Child {
  let out = ''; for (const r of EXPEDITION_REGIONS) {
    const v = openChapter(p, r), leg = v && legPoints(l, r); if (!v || !leg?.length) continue;
    v.stages.forEach((_, i) => { const [x, y] = leg[Math.round((0.1 + (0.38 * i) / Math.max(1, v.stages.length - 1)) * (leg.length - 1))]!, now = i === v.stage; out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${now ? 9 : 6.5}" class="mile${i < v.stage ? ' done' : now ? ' now' : ''}"/>`; });
  }
  return out ? h('div.rm-miles', { html: `<svg viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true">${out}</svg>` }) : null;
}
