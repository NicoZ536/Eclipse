import './story.css';
import type { CampaignData } from '../../../pack/shape/campaign';
import type { DialogueData, Talk } from '../../../pack/shape/dialogue';
import type { Cond, Effect } from '../../../pack/shape/kit/story';
import type { QuestsData } from '../../../pack/shape/quests';
import type { RegionsData } from '../../../pack/shape/regions';
import type { Command } from '../../core/commands';
import type { EditorModule } from '../../core/module';
import { type Link, type Linked, linkSources, searchSources } from '../../core/search';
import { clear, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { whenFree } from '../../ui/press';
import { campaignTab } from './campaign';
import { Desk, type Tab } from './desk';
import { homeTab } from './home';
import type { Piece } from './parts';
import { papersTab, peopleTab, shopsTab } from './people';
import { questsTab } from './quests';
import { regionsTab } from './regions';
import { talksTab } from './talks';

/** Geschichte und Gebiete: Übersicht des ganzen Spiels, Gebiete, Aufträge, Gespräche, Bewohner, Läden, Schriften, Zuflucht */
const TABS: readonly [Tab, string, string, string][] = [['map', 'world', 'Übersicht', 'Das ganze Spiel als Karte, Kapitel und Spieldauer'], ['regions', 'scene', 'Gebiete', 'Karten zeichnen oder würfeln, Gegner, Freischaltung'], ['quests', 'check', 'Aufträge', 'Schritte, Verzweigungen, Lohn'], ['talks', 'console', 'Gespräche', 'Sätze, Antworten, Mimik'], ['people', 'person', 'Bewohner', 'Aussehen, Platz, Tagesablauf'], ['shops', 'chest', 'Läden', 'Waren und Preise'], ['papers', 'edit', 'Schriften', 'Aufzeichnungen zum Finden'], ['home', 'light', 'Zuflucht', 'Stationen, Stufen und Preise']];
type Full = Piece & { open?(id: string): void; resize?(): void; /** legt Neues an; bei Aufträgen im Gebiet, bei Gesprächen für eine Person */ add?(about?: string): unknown };

export default { id: 'story', title: 'Geschichte und Gebiete', setup(ctx) {
  const desk = new Desk(ctx); let open: ((tab: Tab, id?: string) => Full) | null = null, wish: { tab: Tab; id?: string } | null = null;
  /** In schmalen Anordnungen bekommt das Fenster beim Öffnen die ganze Fläche; wer es verkleinert, behält es klein */ let grown = false, declined = false; const roomy = () => { const w = document.querySelector('[data-panel=story]')?.clientWidth ?? 0; if (declined || !w || w >= 1040 || ctx.dock.big === 'story') return; grown = true; ctx.dock.maximize('story'); };
  desk.go = (tab, id) => { wish = { tab, id }; ctx.dock.open('story'); roomy(); if (open) { open(tab, id); wish = null; } };
  const need = (tab: Tab) => { desk.go(tab); return open!(tab); }, text = (name: string, options: () => string[]) => ({ name, type: 'string' as const, options, optional: true });
  const commands: Command[] = [
    { id: 'story.open', title: 'Geschichte und Gebiete öffnen', group: 'Geschichte', args: [text('reiter', () => TABS.map((t) => t[0])), text('eintrag', () => [])], run: (tab?: string, id?: string) => desk.go((TABS.find((t) => t[0] === tab)?.[0] ?? 'map'), id) },
    ...([['regions', 'region', 'Neues Gebiet'], ['quests', 'quest', 'Neuer Auftrag'], ['talks', 'talk', 'Neues Gespräch'], ['people', 'person', 'Neuer Bewohner'], ['shops', 'shop', 'Neuer Laden'], ['papers', 'paper', 'Neue Schrift'], ['map', 'chapter', 'Neues Kapitel']] as const).map(([tab, id, title]): Command => ({ id: `story.new.${id}`, title, group: 'Geschichte', when: () => !!ctx.game.kit, run: () => { void need(tab).add?.(); } })),
    { id: 'story.check', title: 'Geschichte prüfen', group: 'Geschichte', when: () => !!ctx.game.kit, run: () => { const l = desk.part.faults({ regions: desk.regions.data, quests: desk.quests.data, dialogue: desk.dialogue.data, campaign: desk.campaign.data, entities: ctx.project.raw('entities'), cutscenes: ctx.project.raw('cutscenes') }); for (const f of l) ctx.log(f.level === 'error' ? 'error' : 'warn', f.text); ctx.dialogs.toast(l.length ? `${l.length} ${l.length === 1 ? 'Befund' : 'Befunde'}, sie stehen in der Konsole.` : 'Alles passt zusammen.', l.some((f) => f.level === 'error') ? 'bad' : 'good'); return l.map((f) => f.text); } },
  ];
  searchSources.set('story', () => { const own = <T>(o: Record<string, T>, tab: Tab, note: string, name: (t: T) => string) => Object.entries(o).map(([id, t]) => ({ label: name(t), note, icon: TABS.find((x) => x[0] === tab)![1], run: () => desk.go(tab, id) })), d = desk.dialogue.data; const mine = [...own(desk.regions.data.own, 'regions', 'Eigenes Gebiet', (r) => r.name), ...own(desk.quests.data.own, 'quests', 'Eigener Auftrag', (q) => q.name), ...own(d.talks, 'talks', 'Eigenes Gespräch', (t) => t.title ?? ''), ...own(d.people, 'people', 'Eigener Bewohner', (p) => p.name), ...own(d.shops, 'shops', 'Eigener Laden', (s) => s.name), ...own(d.papers, 'papers', 'Eigene Schrift', (p) => p.title)]; if (!desk.ready) return mine; const p = desk.part; return [...mine, ...p.regions().filter((r) => !r.own).map((r) => ({ label: r.name, note: 'Gebiet: öffnen und ändern', icon: 'scene', run: () => desk.go('regions', r.id) })), ...p.quests().filter((q) => !q.own).map((q) => ({ label: q.name, note: `Auftrag: ${q.kindName}`, icon: 'check', words: q.why, run: () => desk.go('quests', q.id) })), ...p.folk().filter((n) => !n.own && !n.guarded).map((n) => ({ label: n.name, note: `Bewohner: ${n.role}`, icon: 'person', run: () => desk.go('people', n.id) }))]; });
  links(desk);

  return { commands, panels: [{ id: 'story', title: 'Geschichte und Gebiete', icon: 'world', group: 'create', home: 'center', tall: true, min: { w: 640, h: 360 }, mount(host, view) {
    host.classList.add('wg'); view.onResize(() => { if (grown && view.visible && ctx.dock.big !== 'story' && ctx.dock.isOpen('story')) { grown = false; declined = true; } }); const nav = h('nav.wg-nav', { role: 'tablist', 'aria-label': 'Bereiche' }), box = h('div.wg-main'), made = new Map<Tab, Full>(); let at: Tab = 'map';
    const make = (tab: Tab): Full => { switch (tab) {
      case 'map': { const c = campaignTab(desk); c.link(() => get('regions').add?.(), async (r) => ((await get('quests').add?.(r)) as string | null | undefined) ?? null); return c; } case 'regions': return regionsTab(desk); case 'quests': return questsTab(desk); case 'talks': return talksTab(desk);
      case 'people': { const p = peopleTab(desk); p.onTalk((who) => void get('talks').add?.(who)); return p; } case 'shops': return shopsTab(desk); case 'papers': return papersTab(desk); case 'home': return homeTab(desk); } }, get = (tab: Tab): Full => { let p = made.get(tab); if (!p) made.set(tab, (p = make(tab))); return p; };
    const show = (tab: Tab, id?: string): Full => { at = tab; clear(nav, ...TABS.map(([t, glyph, name, note]) => h('button', { type: 'button', role: 'tab', 'data-tab': t, 'aria-selected': String(t === at), title: note, onclick: () => show(t) }, icon(glyph), h('span', name)))); const p = get(tab); if (box.firstElementChild !== p.el) clear(box, p.el); if (id) p.open?.(id); p.refresh(); p.resize?.(); return p; };
    host.append(nav, box); open = show; view.tidy.add(() => { open = null; }); show(wish?.tab ?? 'map', wish?.id); wish = null;
    let stale = false; const again = () => { if (!view.visible) { stale = true; return; } stale = false; whenFree(box, () => get(at).refresh()); }; desk.ears.add(again); view.tidy.add(() => desk.ears.delete(again)); view.onVisible((on) => { if (on) { if (stale) again(); get(at).resize?.(); } });
    // Wo der laufende Auftrag steht, ändert sich im Spiel
    let step = ''; const t = setInterval(() => { if (!view.visible || at !== 'quests' || !desk.ready) return; const now = desk.part.quest()?.step ?? ''; if (now !== step) { step = now; again(); } }, 500); view.tidy.add(() => clearInterval(t));
  } }] };
} } satisfies EditorModule;

/** Verweise für „Abhängigkeiten“: wer wen braucht */
function links(desk: Desk): void {
  const cond = (l: readonly Cond[] | undefined): Link[] => (l ?? []).flatMap((c): Link[] => (c.k === 'quest' ? [{ to: `quests/${c.quest}`, what: 'Bedingung' }] : c.k === 'boss' ? [{ to: `Enemies/${c.boss}`, what: 'Bedingung' }] : c.k === 'region' ? [{ to: `regions/${c.region}`, what: 'Bedingung' }] : [])), act = (l: readonly Effect[] | undefined): Link[] => (l ?? []).flatMap((e): Link[] => (e.k === 'talk' ? [{ to: `dialogue/${e.talk}`, what: 'Gespräch' }] : e.k === 'shop' ? [{ to: `dialogue/${e.shop}`, what: 'Laden' }] : e.k === 'film' ? [{ to: `cutscenes/${e.film}`, what: 'Film' }] : e.k === 'foes' ? [{ to: `Enemies/${e.enemy}`, what: 'Gegner' }] : e.k === 'sound' ? [{ to: `Sounds/${e.name}`, what: 'Klang' }] : [])), region = (id: string): Link => ({ to: id.startsWith('x_') ? `regions/${id}` : `Regions/${id}`, what: 'Gebiet' }), foe = (id: string): Link[] => (id ? [{ to: `Enemies/${id}`, what: 'Gegner' }] : []), some = (to: string, id: string | undefined, what: string): Link[] => (id ? [{ to: `${to}/${id}`, what }] : []);
  const talk = (t: Talk): Link[] => [...cond(t.if), ...Object.values(t.steps).flatMap((s) => [...act(s.do), ...s.options.flatMap((o) => [...cond(o.if), ...act(o.do)])])];
  linkSources.set('regions', ((d: RegionsData): Linked[] => [...Object.entries(d.own).map(([id, r]) => ({ id, name: r.name, open: () => desk.go('regions', id), links: [region(r.base), ...foe(r.boss), ...r.foes.flatMap((f) => foe(f.id)), ...cond(r.gate.needs), ...(r.picture.startsWith('asset:') ? [{ to: `assets/${r.picture.slice(6)}`, what: 'Bild' }] : [])] })), ...Object.entries(d.changed).map(([id, p]) => ({ id, name: desk.ready ? desk.nameOf('places', id) : id, open: () => desk.go('regions', id), links: [region(id), ...(p.foes ?? []).flatMap((f) => foe(f.id)), ...cond(p.gate?.needs)] }))]) as never);
  linkSources.set('quests', ((d: QuestsData): Linked[] => Object.entries(d.own).map(([id, q]) => ({ id, name: q.name, open: () => desk.go('quests', id), links: [region(q.region), ...cond(q.needs), ...act(q.reward), ...some('dialogue', q.by.startsWith('x_') ? q.by : '', 'Auftraggeber'), ...q.steps.flatMap((s) => [...foe(s.foe), ...some('dialogue', s.talk.startsWith('x_') ? s.talk : '', 'Gespräch'), ...some('dialogue', s.npc.startsWith('x_') ? s.npc : '', 'Bewohner'), ...cond(s.if), ...act(s.do), ...s.options.flatMap((o) => act(o.do))])] }))) as never);
  linkSources.set('dialogue', ((d: DialogueData): Linked[] => [...Object.entries(d.talks).map(([id, t]) => ({ id, name: t.title || id, open: () => desk.go('talks', id), links: talk(t) })), ...Object.entries(d.people).map(([id, p]) => ({ id, name: p.name, open: () => desk.go('people', id), links: [...p.talks.flatMap((t) => some('dialogue', t, 'Gespräch')), ...some('dialogue', p.shop, 'Laden'), ...p.spots.map((s) => region(s.region)), ...cond(p.needs)] })), ...Object.entries(d.shops).map(([id, s]) => ({ id, name: s.name, open: () => desk.go('shops', id), links: s.wares.flatMap((w) => cond(w.if)) })), ...Object.entries(d.papers).map(([id, p]) => ({ id, name: p.title, open: () => desk.go('papers', id), links: [region(p.region)] }))]) as never);
  linkSources.set('campaign', ((d: CampaignData): Linked[] => [...Object.entries(d.chapters).map(([id, c]) => ({ id, name: `Kapitel ${desk.regions.data.own[id]?.name ?? id}`, open: () => desk.go('map', id), links: [region(id), ...c.stages.flatMap((s) => some('quests', s.story, 'Etappe')), ...c.pool.flatMap((q) => some('quests', q, 'Vorrat')), ...some('quests', c.boss, 'Abschluss')] })), ...Object.entries(d.films).map(([id, f]) => ({ id: `film_${id}`, name: `Filme zu ${id}`, open: () => desk.go('map', id), links: Object.values(f).flatMap((x) => some('cutscenes', x, 'Film')) }))]) as never);
}
