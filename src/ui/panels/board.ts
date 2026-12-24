/** Jagdbrett: Steckbriefe der Hauptleute und Aufträge der Bewohner. Eine Jagd und ein Auftrag können zugleich hängen. */
import type { CaptainId } from '../../contracts/ids';
import { RULE_TEXT, jobPrice } from '../../data/hunts/jobs';
import { npcById } from '../../data/npcs';
import { HUNT } from '../../data/stages';
import { boardList, pickHunt, pickJob, type Cost } from '../../meta/actions';
import { Regions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { nbsp } from '../core/format';
import { frame, tabs } from '../core/widgets';
import { icon } from '../icons/icon';
import { posterSvg } from './buildings/posters';
import { fellows } from './buildings/partner';
import { actBar, detail, pips, split, yields } from './buildings/shared';

const share = (c: Cost, done: boolean): Cost => (done ? Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v! * HUNT.again)])) : c);
export function boardPanel(ui: Ui, arg?: string): View {
  const { app } = ui, first = boardList(app.profile); let tab: 'hunts' | 'jobs' = arg === 'jobs' ? 'jobs' : 'hunts', hunt: CaptainId = (first.hunts.find((x) => x.picked) ?? first.hunts.find((x) => x.open && !x.done) ?? first.hunts[0]!).def.id, job = (first.jobs.find((x) => x.picked) ?? first.jobs.find((x) => !x.done) ?? first.jobs[0])?.def.id ?? '';
  const place = (r: string | null) => (r ? Regions.get(r as 'woods').name : 'In jedem Gebiet');
  const hunts = () => {
    const l = boardList(app.profile), cur = l.hunts.find((x) => x.def.id === hunt)!, d = cur.def, next = HUNT.tiers.find((n) => n > l.links);
    const list = h('div.hb-wall.scroll', { 'data-keep': 'hunts' }, l.hunts.map((x) => h('button.hb-bill', { type: 'button', 'aria-pressed': String(x.def.id === hunt), 'data-fk': x.def.id, class: [x.open ? '' : 'blank', x.done ? 'done' : '', x.picked ? 'mine' : ''].join(' '), 'aria-label': x.open ? `${x.def.name}${x.done ? ', besiegt' : ''}${x.picked ? ', angenommen' : ''}` : 'Noch nicht gezeichnet', onclick: () => { ui.click(); hunt = x.def.id; draw(); } },
      h('span.hb-face', x.open ? { html: posterSvg(x.def.id) } : {}, x.open ? null : '?'), h('b', x.open ? x.def.name.split(',')[0]! : 'Noch leer'), x.done ? h('i.hb-seal', { 'aria-hidden': 'true' }, icon('check')) : x.picked ? h('i.hb-pin', { 'aria-hidden': 'true' }) : null)));
    if (!cur.open) return split(list, detail('hunt-' + hunt, [h('h3', 'Hier hängt noch niemand'), h('p', nbsp(app.profile.story.unlockedRegions.includes(d.region) ? `Jorid zeichnet weiter. ${next ? `Bringt Brannoc ${next === l.links + 1 ? 'noch ein Kettenglied' : `noch ${next - l.links} Kettenglieder`}, dann hängen neue Gesichter hier.` : ''}` : 'In dieses Gebiet könnt ihr noch nicht reisen.'))]));
    return split(list, detail('hunt-' + hunt, [h('div.hb-head', h('span.hb-face.big', { html: posterSvg(d.id) }), h('div', h('h3', d.name), h('p.dim', place(d.region)), cur.done ? h('p.good', 'Das Kettenglied ist eingeschmolzen.') : null)), h('p', nbsp(`„${d.about}“`)), h('h4', 'Jorids Rat'), h('p', nbsp(d.habit)), h('h4', cur.done ? 'Lohn beim nächsten Mal' : 'Lohn'), yields(share(HUNT.link, cur.done)), h('p.dim', nbsp(`Dazu eine prächtige Truhe und ein Segen für alle.`))],
      actBar(ui, cur.picked ? { label: 'Jagd absagen', icon: 'close', note: `Reist nach: ${place(d.region)}. Dort findet ihr die Spuren.`, run: () => ui.act(pickHunt(null)) } : { label: cur.done ? 'Noch einmal jagen' : 'Jagd annehmen', icon: 'mark', note: fellows(ui.app).length > 1 ? 'In der Gruppe gilt die Jagd dessen, der ganz oben in der Liste steht.' : l.hunts.some((x) => x.picked) ? 'Ersetzt die Jagd, die gerade hängt.' : null, run: () => ui.act(pickHunt(d.id)) })));
  };
  const jobs = () => {
    const l = boardList(app.profile), cur = l.jobs.find((x) => x.def.id === job) ?? l.jobs[0]; if (!cur) return h('p', 'Gerade braucht niemand Hilfe.');
    const d = cur.def, who = npcById(d.who)!;
    const list = h('div.hb-jobs.scroll', { 'data-keep': 'jobs' }, h('div.hb-rows', l.jobs.map((x) => h('button.hb-job', { type: 'button', 'aria-pressed': String(x === cur), 'data-fk': x.def.id, class: x.done ? 'done' : '', onclick: () => { ui.click(); job = x.def.id; draw(); } }, h('span.hb-rune', icon(RUNE[x.def.rule])), h('span.hb-what', h('b', x.def.title), h('small', `${npcById(x.def.who)!.name} · ${place(x.def.region)}`)), x.picked ? h('span.hb-mine', icon('mark')) : x.done ? h('span.hb-mine.kept', icon('check')) : null))), l.later ? h('p.dim.hb-later', nbsp(`${l.later} weitere Aufträge kommen, wenn ihr mehr Leute rettet und Kettenglieder bringt.`)) : null);
    return split(list, detail('job-' + d.id, [h('h3', d.title), h('p.dim', `${who.name}, ${who.role} · ${place(d.region)}`), h('p', nbsp(`„${d.text}“`)), h('h4', 'Was zu tun ist'), h('p', nbsp(RULE_TEXT[d.rule](d.n))), h('h4', cur.done ? 'Lohn beim nächsten Mal' : 'Lohn'), yields(share(jobPrice(d), cur.done))],
      actBar(ui, cur.picked ? { label: 'Zurückgeben', icon: 'close', note: d.region ? `Gilt, wenn ihr hierhin reist: ${place(d.region)}.` : 'Gilt auf eurer nächsten Expedition.', run: () => ui.act(pickJob(null)) } : { label: cur.done ? 'Noch einmal machen' : 'Auftrag annehmen', icon: 'scroll', note: fellows(ui.app).length > 1 ? 'Die Regel gilt für alle, den Lohn bekommst du.' : l.jobs.some((x) => x.picked) ? 'Ersetzt den Auftrag, der gerade hängt.' : null, run: () => ui.act(pickJob(d.id)) })));
  };
  const head = h('div.bl-tabs'), tools = h('div.bl-tools'), main = h('div.bl-main'), el = frame(ui, { title: 'Jagdbrett', icon: 'mark', cls: 'building b-board solo-keeper', tabs: head, tools }, [main]);
  const draw = () => { const l = boardList(app.profile); redraw(head, [tabs(ui, [{ id: 'hunts', label: 'Hauptleute', icon: 'mark' }, { id: 'jobs', label: 'Aufträge', icon: 'scroll' }], tab, (t) => { tab = t; draw(); })]); redraw(tools, [h('div.hb-links', { title: 'Eingeschmolzene Kettenglieder' }, icon('chain'), pips(l.links, 11), h('b.tnum', `${l.links}/11`))]); redraw(main, [tab === 'hunts' ? hunts() : jobs()]); };
  draw(); return { el, update: draw };
}
/** Zeichen je Regel */
const RUNE = { parcel: 'bag', gather: 'shards', dry: 'potion', swift: 'haste', elites: 'skull', patrol: 'daggers', standing: 'shield', pages: 'scroll' } as const;
