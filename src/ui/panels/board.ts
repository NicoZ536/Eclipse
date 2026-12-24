/** Jagdbrett auf der gemeinsamen Bühne: Jorid neben ihren Steckbriefen, im zweiten Reiter die Aufträge der Bewohner. Eine Jagd und ein Auftrag können zugleich hängen. */
import { RULE_TEXT, jobPrice } from '../../data/hunts/jobs';
import { npcById } from '../../data/npcs';
import { HUNT } from '../../data/stages';
import { boardList, pickHunt, pickJob, type Cost } from '../../meta/actions';
import { Regions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { nbsp } from '../core/format';
import { icon } from '../icons/icon';
import { boardWord } from './buildings/jorid';
import { fellows } from './buildings/partner';
import { posterSvg } from './buildings/posters';
import { actBar, pips, yields } from './buildings/shared';
import { boardBack } from './stations/art/board';
import { plateImg } from './stations/art/etch';
import { listRow, sheetHead, stationView, type Sheet, type StageView } from './stations/stage';

const share = (c: Cost, done: boolean): Cost => (done ? Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v! * HUNT.again)])) : c);
const place = (r: string | null) => (r ? Regions.get(r as 'woods').name : 'In jedem Gebiet');
/** Zeichen je Regel */
const RUNE = { parcel: 'bag', gather: 'shards', dry: 'potion', swift: 'haste', elites: 'skull', patrol: 'daggers', standing: 'shield', pages: 'scroll' } as const;
export function boardPanel(ui: Ui, arg?: string): View {
  const { app } = ui, all = () => boardList(app.profile);
  const round = <T>(l: readonly T[], id: (x: T) => string) => (by: 1 | -1) => { const i = l.findIndex((x) => id(x) === view.picked); view.pick(id(l[(i + by + l.length) % l.length]!)); };

  // ---- Hauptleute
  const wall = () => ({ cls: 'hunts', list: h('div.hb-wall.scroll', { 'data-keep': 'hunts' }, all().hunts.map((x) => h('button.hb-bill', { type: 'button', 'aria-pressed': 'false', 'data-pick': x.def.id, 'data-fk': x.def.id, class: [x.open ? '' : 'blank', x.done ? 'done' : '', x.picked ? 'mine' : ''].join(' '), 'aria-label': x.open ? `${x.def.name}${x.done ? ', besiegt' : ''}${x.picked ? ', angenommen' : ''}` : 'Noch nicht gezeichnet', onclick: () => { ui.click(); view.pick(x.def.id); } },
    h('span.hb-face', x.open ? { html: posterSvg(x.def.id) } : {}, x.open ? null : '?'), h('b', x.open ? x.def.name.split(',')[0]! : 'Noch leer'), x.done ? h('i.hb-seal', { 'aria-hidden': 'true' }, icon('check')) : x.picked ? h('i.hb-pin', { 'aria-hidden': 'true' }) : null))) });
  const hunt = (id: string | null): Sheet | null => {
    const l = all(), cur = l.hunts.find((x) => x.def.id === id); if (!cur) return null; const d = cur.def, next = HUNT.tiers.find((n) => n > l.links), step = round(l.hunts, (x) => x.def.id);
    if (!cur.open) return { key: 'hunt-' + d.id, step, head: sheetHead(h('span.hb-face.big.blank', '?'), 'Hier hängt noch niemand'), brief: h('p', nbsp(app.profile.story.unlockedRegions.includes(d.region) ? `Jorid zeichnet weiter. ${next ? `Bringt Brannoc ${next === l.links + 1 ? 'noch ein Kettenglied' : `noch ${next - l.links} Kettenglieder`}, dann hängen neue Gesichter hier.` : ''}` : 'In dieses Gebiet könnt ihr noch nicht reisen.')) };
    return { key: 'hunt-' + d.id, step, head: sheetHead(h('span.hb-face.big', { html: posterSvg(d.id) }), d.name, place(d.region), cur.done ? h('small.good', 'Das Kettenglied ist eingeschmolzen.') : null),
      brief: h('section.hb-tip', h('h4', 'Jorids Rat'), h('p', nbsp(d.habit))),
      more: [h('p', nbsp(`„${d.about}“`)), h('section.hb-tip', h('h4', cur.done ? 'Lohn beim nächsten Mal' : 'Lohn'), yields(share(HUNT.link, cur.done)), h('p.dim', nbsp('Dazu eine prächtige Truhe und ein Segen für alle.')))],
      foot: actBar(ui, cur.picked ? { label: 'Jagd absagen', icon: 'close', note: `Reist nach: ${place(d.region)}. Dort findet ihr die Spuren.`, run: () => ui.act(pickHunt(null)) } : { label: cur.done ? 'Noch einmal jagen' : 'Jagd annehmen', icon: 'mark', note: fellows(app).length > 1 ? 'In der Gruppe gilt die Jagd dessen, der ganz oben in der Liste steht.' : l.hunts.some((x) => x.picked) ? 'Ersetzt die Jagd, die gerade hängt.' : null, run: () => ui.act(pickHunt(d.id)) }) };
  };

  // ---- Aufträge
  const notes = () => {
    const l = all(); if (!l.jobs.length) return { cls: 'jobs', list: h('div.empty', icon('scroll'), h('h3', 'Gerade braucht niemand Hilfe'), h('p', 'Neue Aufträge kommen, wenn ihr mehr Leute rettet.')) };
    return { cls: 'jobs', list: h('div.st-entries.scroll', { 'data-keep': 'jobs' }, l.jobs.map((x) => listRow(ui, { id: x.def.id, icon: RUNE[x.def.rule], title: x.def.title, sub: `${npcById(x.def.who)!.name} · ${place(x.def.region)}`, cls: x.done ? 'far' : '', mark: x.picked ? h('em', 'Angenommen') : x.done ? icon('check') : null, pick: (id) => view.pick(id) })),
      l.later ? h('p.dim', nbsp(`${l.later} weitere Aufträge kommen, wenn ihr mehr Leute rettet und Kettenglieder bringt.`)) : null) };
  };
  const job = (id: string | null): Sheet | null => {
    const l = all(), cur = l.jobs.find((x) => x.def.id === id); if (!cur) return null; const d = cur.def, who = npcById(d.who)!;
    return { key: 'job-' + d.id, step: round(l.jobs, (x) => x.def.id), head: sheetHead(h('span.rune.big', icon(RUNE[d.rule])), d.title, `${who.name}, ${who.role} · ${place(d.region)}`),
      brief: h('section.hb-tip', h('h4', 'Was zu tun ist'), h('p', nbsp(RULE_TEXT[d.rule](d.n)))),
      more: [h('p', nbsp(`„${d.text}“`)), h('section.hb-tip', h('h4', cur.done ? 'Lohn beim nächsten Mal' : 'Lohn'), yields(share(jobPrice(d), cur.done)))],
      foot: actBar(ui, cur.picked ? { label: 'Zurückgeben', icon: 'close', note: d.region ? `Gilt, wenn ihr hierhin reist: ${place(d.region)}.` : 'Gilt auf eurer nächsten Expedition.', run: () => ui.act(pickJob(null)) } : { label: cur.done ? 'Noch einmal machen' : 'Auftrag annehmen', icon: 'scroll', note: fellows(app).length > 1 ? 'Die Regel gilt für alle, den Lohn bekommst du.' : l.jobs.some((x) => x.picked) ? 'Ersetzt den Auftrag, der gerade hängt.' : null, run: () => ui.act(pickJob(d.id)) }) };
  };

  const first = <T extends { picked: boolean; done: boolean; open?: boolean }>(l: readonly T[]) => l.find((x) => x.picked) ?? l.find((x) => x.open !== false && !x.done) ?? l[0];
  const view: StageView = stationView(ui, { id: 'board', title: 'Jagdbrett', icon: 'mark', name: 'Jorid', role: 'Jägerin', said: boardWord(all()), face: 'npc_guest_lodge',
    purse: () => { const n = all().links; return h('div.hb-links', { title: 'Eingeschmolzene Kettenglieder' }, icon('chain'), pips(n, 11), h('b.tnum', `${n}/11`)); } },
  [{ id: 'hunts', label: 'Hauptleute', icon: 'mark', draw: wall, sheet: hunt, first: () => first(all().hunts)!.def.id }, { id: 'jobs', label: 'Aufträge', icon: 'scroll', draw: notes, sheet: job, first: () => first(all().jobs)?.def.id ?? null }],
  { start: arg === 'jobs' ? 'jobs' : 'hunts', back: () => plateImg('board-back', boardBack) });
  return view;
}
