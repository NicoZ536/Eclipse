/** Auftragswahl am Portal: Stand des Kapitels, der Hauptauftrag, die angebotenen Aufträge mit Grund, Ort und Lohn. Nur im neuen Tempo, siehe data/pace. */
import { EXPEDITION_REGIONS, type RegionId } from '../../../contracts/ids';
import type { ProfileSave } from '../../../contracts/meta';
import { questText } from '../../../data/chapters';
import { giftText, howOf, signOf } from '../../../data/chapters/kinds';
import type { QuestSpec } from '../../../contracts/sim';
import { HUNT_PERKS } from '../../../data/hunts/perks';
import { pickName, pickOf, pickRegion } from '../../../data/hunts/quests';
import { siteOf } from '../../../sim/world/gen/sites';
import { FREE, chapterView, type ChapterView, type QuestOffer } from '../../../meta/chapters';
import { h, type Child } from '../../core/dom';
import { icon } from '../../icons/icon';
import type { Miles } from '../buildings/realm';
import { judge } from '../buildings/travel';
import { Regions } from '../../../sim/registry';
import { face } from '../stations/portrait';

/** Stand des Kapitels, solange dort Aufträge zur Wahl stehen */
export const openChapter = (p: ProfileSave, r: RegionId): ChapterView | null => { const v = p.story.unlockedRegions.includes(r) ? chapterView(p, r) : null; return v?.offers.length ? v : null; };
/** Der gewählte Auftrag; steht er nicht mehr zur Wahl, der erste */
export const chosen = (v: ChapterView, id: string | undefined): QuestOffer => v.offers.find((o) => o.spec.id === id) ?? v.offers[0]!;
/** Zeile unter dem Gebietsnamen */
export const stageLine = (v: ChapterView): string => (v.done && !v.stages.length ? 'Hier warten Aufträge' : v.region === 'doors' ? (v.stage < v.stages.length ? `${v.stage} von 8 Türen sind offen` : v.done ? 'Alle Türen sind offen' : 'Nur eine Zeile im Buch ist noch übrig') : v.stage < v.stages.length ? `Etappe ${v.stage + 1} von ${v.stages.length}: ${v.stages[v.stage]!.name}` : 'Der Weg zum Boss ist frei');
export const stageDots = (v: ChapterView): Child => h('ol.rm-stages', { 'aria-label': `Etappen: ${v.stage} von ${v.stages.length} geschafft` }, v.stages.map((s, i) => h('li', { class: s.done ? 'done' : i === v.stage ? 'now' : '' }, h('span.sr', `${s.name}${s.done ? ', geschafft' : i === v.stage ? ', hier bist du' : ''}`))), h('li', { class: `boss${v.stage >= v.stages.length ? ' now' : ''}` }, icon('crown')));

/** Der Hauptauftrag, solange er noch auf freie Aufträge wartet: Name und wie viele fehlen. Steht er an, führt er die Liste selbst an. */
export function leadCard(v: ChapterView): Child {
  if (!v.step || v.step.due) return null; const n = v.need - v.free;
  return h('div.rq-lead', icon('flag'), h('div', h('small', 'Hauptauftrag'), h('b', v.step.name), h('span', `Öffnet sich nach ${n === 1 ? 'einem weiteren Auftrag' : `${n} weiteren Aufträgen`}.`)),
    h('span.rq-pips', { role: 'img', 'aria-label': `${v.free} von ${v.need} Aufträgen erledigt` }, Array.from({ length: v.need }, (_, i) => h('i', { class: i < v.free ? 'on' : '' }))));
}
/** Was der Held von geschafften Abschnitten hier dabeihat; gilt auch nach dem Boss */
export function perkCard(p: ProfileSave, r: RegionId): Child {
  const got = (chapterView(p, r)?.stages ?? []).flatMap((s) => (s.done && s.perk ? [s.perk] : [])); if (!got.length) return null;
  return h('div.rm-perks', h('small', 'Das hast du hier dabei'), h('ul', got.map((k) => h('li', icon(k.icon), h('span', h('b', k.name), h('span', k.text))))));
}
const rank = (o: QuestOffer, v: ChapterView): string => (o.spec.step !== 'free' ? (v.choice ? 'Eine Tür zur Wahl' : 'Hauptauftrag') : o.wish ? 'Ein Wunsch' : o.extra ? 'Freiwillig' : '');
/** Karten der Aufträge mit dem Bild dessen, der darum bittet. Die gewählte ist aufgeschlagen und nennt Grund, Ablauf und Lohn. */
export function questList(v: ChapterView, own: number, id: string | undefined, pick: (id: string) => void): Child {
  const on = id === FREE ? null : chosen(v, id), roam = id === FREE;
  const row = (o: QuestOffer) => {
    const text = questText(o.spec.id), k = signOf(o.spec.kind, text), away = o.region !== v.region ? Regions.get(o.region).name : '', open = o === on, /** Vorfreude: was es für den Schritt gibt */ perk = o.perk, j = judge(own, o.spec.level), tag = rank(o, v), /** nicht jeder Auftrag nennt, wer ihn gibt */ who = o.by ? face('npc_' + o.by) : null;
    return h('button.rm-quest', { type: 'button', role: 'radio', 'aria-checked': String(open), 'data-fk': 'q-' + o.spec.id, class: o.spec.step === 'free' ? '' : 'story', onclick: () => { if (!open) pick(o.spec.id); } },
      h('span.rq-who', { class: who ? '' : 'alone' }, who, icon(k.icon)), h('span.rq-head', tag ? h('em', tag) : null, h('b', o.name), h('small', [k.name, v.region === 'doors' ? `${away}, ${o.place.replace(/^(\p{Lu})/u, (x) => x.toLowerCase())}` : away || o.place].filter(Boolean).join(' · '))),
      open ? h('span.rq-more', h('span.rq-why', o.why), h('span.rq-how', howOf(o.spec.kind, text)), away && v.region !== 'doors' ? h('span.rq-have', 'Dafür geht es zurück in ein früheres Gebiet. Die Gegner dort sind jetzt so stark wie hier.') : null, o.spec.have ? h('span.rq-have', `Schon geschafft: ${o.spec.have} von 3. Das bleibt erledigt.`) : null, o.spec.help ? h('span.rq-have', 'Reesa hilft: ein Level leichter, dazu ein Trank und ein Segen.') : null,
        perk ? h('span.rq-perk', icon(perk.icon), h('span', h('b', perk.name), h('span', perk.text))) : null,
        h('span.rq-facts', text?.pay === '' ? null : h('span', h('small', 'Zusatzlohn'), ' ', h('b', text?.pay ?? giftText(o.spec.kind, o.region, o.spec.level))), o.spec.long ? h('span', h('small', 'Weg'), ' ', h('b', 'weit')) : null, h('span', h('small', `Level ${o.spec.level}`), ' ', h('b', { class: 'j-' + j.tone }, j.text)))) : null);
  };
  return h('div.rm-quests', { role: 'radiogroup', 'aria-label': 'Auftrag wählen' }, v.offers.map(row), !v.done || v.region === 'doors' ? null : h('button.rm-quest', { type: 'button', role: 'radio', 'aria-checked': String(roam), 'data-fk': 'q-free', onclick: () => { if (!roam) pick(FREE); } }, h('span.rq-who.alone', icon('map')), h('span.rq-head', h('b', 'Freie Expedition'), h('small', 'Durch das ganze Gebiet')), roam ? h('span.rq-more', h('span.rq-how', 'Ohne Auftrag, so lange ihr wollt.')) : null));
}
/** Vom Jagdbrett führt eine Jagd hierher: Sie ist vorgewählt, daneben steht die Reise durch das ganze Gebiet. */
export function huntList(q: QuestSpec, own: number, roam: boolean, pick: (roam: boolean) => void): Child {
  const t = questText(q.id)!, id = pickOf(q.id)!, k = signOf(q.kind, t), perk = id === 'last_camp' ? null : HUNT_PERKS[id], card = (on: boolean, fk: string, go: () => void, who: Child, head: Child, more: Child) => h('button.rm-quest', { type: 'button', role: 'radio', 'aria-checked': String(on), 'data-fk': fk, class: fk === 'q-hunt' ? 'story' : '', onclick: () => { if (!on) go(); } }, who, head, on ? more : null);
  return h('div.rm-quests', { role: 'radiogroup', 'aria-label': 'Jagd oder freie Expedition' },
    card(!roam, 'q-hunt', () => pick(false), h('span.rq-who', face('npc_guest_lodge'), icon(k.icon)), h('span.rq-head', h('em', 'Eure Jagd'), h('b', t.name), h('small', `${pickName(id)} · ${siteOf(q.site)?.place ?? ''}`)),
      h('span.rq-more', h('span.rq-why', t.why), h('span.rq-how', howOf(q.kind, t)), perk ? h('span.rq-perk', icon(perk.icon), h('span', h('b', perk.name), h('span', perk.text))) : null, h('span.rq-facts', h('span', h('small', 'Lohn'), ' ', h('b', id === 'last_camp' ? 'Jorids Dank' : 'Ein Kettenglied')), h('span', h('small', 'Gegner'), ' ', h('b', { class: 'j-easy' }, `so stark wie ihr, Level ${Math.max(own, Regions.get(pickRegion(id)).level)}`))))),
    card(roam, 'q-free', () => pick(true), h('span.rq-who.alone', icon('map')), h('span.rq-head', h('b', 'Freie Expedition'), h('small', 'Durch das ganze Gebiet bis zum Boss')), h('span.rq-more', h('span.rq-how', 'Die Jagd bleibt am Brett hängen, bis ihr sie macht.'))));
}
/** Etappen offener Kapitel als Wegmarken der Reisekarte */
export const milestones = (p: ProfileSave): Miles[] => EXPEDITION_REGIONS.flatMap((region) => { const v = openChapter(p, region); return v ? [{ region, count: v.stages.length, at: v.stage }] : []; });
