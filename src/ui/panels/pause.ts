/** Rast: Lagerfeuer mit der eigenen Gruppe, die Wege als große Tafeln, „Weiter“ am Daumen; Vorrat, Segen und Ziele im Tagebuch. */
import type { ResourceId } from '../../contracts/ids';
import { RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { GameSession, LobbyState } from '../../contracts/app';
import { goalList, keepShare, xpForLevel, MAX_LEVEL } from '../../meta/actions';
import { Boons, Classes, Regions } from '../../sim/registry';
import type { ConfirmSpec, PanelName, Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { clock, DIFFICULTY_NAME, nbsp, num } from '../core/format';
import { mates, names } from '../core/party';
import { accompanied, follows, roomCrew, worldNames, worldRests, type Crew } from '../core/room';
import { news } from '../core/finds';
import { bar, btn, frame, tabs } from '../core/widgets';
import { roomOpen } from '../screens/lobby/seats';
import { ELEMENT_COLOR, engraved, icon } from '../icons/icon';
import { fellows } from './buildings/partner';
import { campBack, campFront } from './stations/art/camp';
import { plateImg } from './stations/art/etch';
import { portrait } from './stations/portrait';

/**
 * Wer hängt an dieser Welt? open: allein, der eigene Raum steht offen · joining: Mitspieler sitzen im Raum, aber nicht in dieser Welt ·
 * lead: Ich führe die Gruppe · follow: Eine andere führt.
 */
export type RestRole = 'solo' | 'open' | 'joining' | 'lead' | 'follow';
export function restRole(session: Pick<GameSession, 'role' | 'state'> | null, lobby: Pick<LobbyState, 'role' | 'status' | 'players'>): RestRole {
  if (session?.role !== 'solo' && follows(session, lobby)) return 'follow'; if (accompanied(session)) return 'lead';
  return mates(lobby).length ? 'joining' : lobby.role === 'host' && (lobby.status === 'waiting' || lobby.status === 'connected') ? 'open' : 'solo';
}
const NOBODY: Crew = { names: [], stays: false };
/** Abrechnung eines abgebrochenen Laufs nach den Regeln des Spielstands; `share` null = noch nichts errungen, der Lauf zählt nicht. */
const settled = (share: number | null) => (share === null ? ['Du hast noch nichts erreicht, deshalb zählt der Abbruch nicht als Niederlage.'] : ['Die Expedition gilt als gescheitert.', `Du behältst die ganze Erfahrung, rund ${Math.round(share * 100)}\u00a0% der Vorräte und alle deine Funde.`]);
/** `who`: nur die Figuren dieser Welt. Wer im Raum wartet, verliert durch den Abbruch nichts. */
export const abandonText = (share: number | null, role: RestRole, who: readonly string[] = []) => [...settled(share), ...(role === 'lead' ? [`Auch für ${names(who) || 'die anderen'} endet sie hier.`] : [])].join('\n');
/**
 * Was mein Weggang für die anderen heißt. Die Leitung übernimmt nur, wer verbunden ist; unter mehreren entscheidet der Server.
 * Ist niemand verbunden, steht die Welt still und die Leitung wartet auf den ersten Rückkehrer: Dann verspricht der Text nur den Platz.
 */
function partingText(role: RestRole, inRun: boolean, { names: who, present = who, stays }: Crew): string {
  const many = who.length > 1, one = who[0] ?? 'Dein Mitspieler', only = present.length === 1 ? present[0]! : null;
  if ((stays || role === 'follow') && who.length && !present.length) return `${names(who)} ${many ? 'sind' : 'ist'} gerade getrennt.${stays ? (many ? ' Ihre Plätze bleiben eine Weile frei.' : ' Der Platz bleibt eine Weile frei.') : ''}`;
  if (role === 'follow') return !many ? `${one} zieht mit einem Begleiter weiter.` : only ? `${only} zieht ohne dich weiter.` : 'Die anderen ziehen ohne dich weiter.';
  if (stays && role === 'joining') return many && !only ? 'Die anderen bleiben im Raum. Einer von ihnen übernimmt die Leitung.' : `${only ?? one} bleibt im Raum und übernimmt die Leitung.`;
  if (stays) return !many ? `${one} übernimmt die Leitung und zieht mit einem Begleiter weiter.` : only ? `${only} übernimmt die Leitung.` : 'Die anderen ziehen weiter. Einer von ihnen übernimmt die Leitung.';
  const all = names(who) || one;
  if (role === 'joining') return `Wenn du gehst, schließt sich der Raum. Auch ${all} ${many ? 'kehren' : 'kehrt'} zum Titel zurück.`;
  return inRun ? `Auch für ${all} endet die Expedition. Alle Funde bleiben ${many ? 'ihnen' : one} erhalten.` : `Wenn du gehst, schließt sich der Raum. Auch ${all} ${many ? 'kehren' : 'kehrt'} zum Titel zurück.`;
}
/** Rückfrage vor dem Weg zum Titel. Auch dieser Weg rechnet einen laufenden Lauf ab, genau wie das Aufgeben. */
export function leaveText(role: RestRole, inRun: boolean, share: number | null = null, crew: Crew = NOBODY): ConfirmSpec {
  const lines = inRun ? settled(share) : [], group = role === 'lead' || role === 'follow' || role === 'joining';
  if (group) lines.push(partingText(role, inRun, crew)); else if (!inRun) lines.push('Dein Fortschritt ist gesichert.');
  if (role === 'open') lines.push('Dein offener Raum wird geschlossen.');
  return { title: group ? (crew.names.length > 1 ? 'Die Gruppe verlassen?' : 'Das Duo verlassen?') : 'Zum Titel zurück?', text: lines.join('\n'), yes: group ? 'Verlassen' : 'Zum Titel', danger: inRun || group };
}
/** Zeile unter „Weiter“: ob die Welt weiterläuft und was im Raum gerade ansteht. */
export function restNote(role: RestRole, inRun: boolean, rests: boolean, who: readonly string[], code = ''): string {
  const out = rests ? [] : ['Die Welt läuft weiter.'], many = who.length > 1;
  if (role === 'joining') out.push(inRun ? `${names(who)} ${many ? 'kommen' : 'kommt'} nach dieser Expedition zu dir.` : `${names(who)} ${many ? 'sitzen' : 'sitzt'} noch im Raum.`);
  if (role === 'open' && code) out.push(`Dein Raum ist offen. Code: ${code}`);
  return out.join(' ');
}

export function pausePanel(ui: Ui, _arg?: string): View {
  const { app } = ui, s = app.session; if (!s) return { el: frame(ui, { title: 'Rast', icon: 'campfire' }, '') };
  const run = s.state.run, inRun = run.phase === 'active', loot = () => run.loot[s.localId], region = Regions.find(run.regionId), role = () => restRole(s, app.lobby), crew = () => roomCrew(s, app.lobby);
  const go = (label: string, glyph: string, panel: PanelName, badge?: number) => h('button.rest-entry', { type: 'button', 'data-fk': 'rest-' + panel, onclick: () => { ui.click(); ui.open(panel); } }, icon(glyph), h('span', label), badge ? h('b.badge', badge) : null);

  /** Anteil, der beim Abbruch bleibt. Ohne jeden Fortschritt zählt der Lauf nicht (vgl. meta/run). */
  const share = () => { const l = loot(); return !run.cleared.length && !l?.xp && !l?.items.length && !RESOURCE_IDS.some((k) => l?.resources[k]) ? null : keepShare(app.profile, run); };
  const abandon = () => void ui.confirm({ title: 'Expedition aufgeben?', text: abandonText(share(), role(), worldNames(s)), yes: 'Aufgeben', no: 'Weiterkämpfen', danger: true }).then((ok) => { if (!ok) return; ui.closeAll(); app.abandonRun(); });
  /** Die erste Mission: Sie lässt sich nicht verlieren, nur überspringen oder später fortsetzen. */
  const first = () => !!app.prolog?.active;
  const skip = () => void ui.confirm({ title: 'Mission überspringen?', text: 'Du wachst gleich am Feuer auf und bekommst alles, was du hier gefunden hättest.', yes: 'Überspringen', no: 'Weiterspielen' }).then((ok) => { if (!ok) return; ui.closeAll(); app.prolog?.skip(); });
  const pack = () => void ui.confirm({ title: 'Zum Titel zurück?', text: 'Beim nächsten Mal geht es am letzten Rastplatz weiter.', yes: 'Zum Titel', no: 'Weiterspielen' }).then((ok) => { if (ok) quit(); });
  const quit = () => { ui.closeAll(); app.quitToTitle(); }, leave = () => void ui.confirm(leaveText(role(), inRun, share(), crew())).then((ok) => { if (ok) quit(); });

  // ---- Tagebuch: laufende Werte ändern nur ihren Text
  const time = h('b.tnum'), kills = h('b.tnum'), xp = h('b.tnum'), items = h('b.tnum'), supplies = h('ul.rest-supplies'), boons = h('div.rest-boons');
  const fact = (glyph: string, label: string, value: HTMLElement) => h('li', icon(glyph), value, h('small', label));
  let shownSupplies = '', shownBoons = '';
  const supply = (k: ResourceId, v: number) => h('li', { class: 'res-' + k }, engraved(k), h('b', num(v)), h('small', RESOURCE_NAME[k]));
  const boonRow = (id: string, rank: number): Child => { const d = Boons.find(id); return h('div.rest-boon', { style: `--c:${d ? ELEMENT_COLOR[d.element] : 'var(--gold)'}` }, h('span.boon-coin', engraved(d?.icon ?? 'eclipse', d?.element)), h('div', h('b', d?.name ?? 'Namenloser Segen', rank > 1 ? h('small', ` Rang ${rank}`) : null), h('p', d ? nbsp(d.desc(rank)) : 'Seine Wirkung ist unbekannt.'))); };
  const sync = () => {
    const l = loot(); if (!inRun) return; setText(time, clock(run.time)); setText(kills, num(l?.kills ?? 0)); setText(xp, num(l?.xp ?? 0)); setText(items, num(l?.items.length ?? 0));
    const res = RESOURCE_IDS.filter((k) => (l?.resources[k] ?? 0) >= 1), sk = res.map((k) => `${k}${Math.floor(l!.resources[k]!)}`).join();
    if (sk !== shownSupplies || !supplies.firstChild) { shownSupplies = sk; supplies.replaceChildren(...(res.length ? res.map((k) => supply(k, l!.resources[k]!)) : [h('li.dim', 'Noch nichts gesammelt.')])); }
    const own = run.boons[s.localId] ?? [], bk = own.map((b) => b.id + b.rank).join();
    if (bk !== shownBoons || !boons.firstChild) { shownBoons = bk; boons.replaceChildren(...(own.length ? own.map((b) => boonRow(b.id, b.rank) as Node) : [h('p.dim', 'Noch kein Segen. Du bekommst sie an Schreinen und in geräumten Orten.')])); }
  };
  const journal = (): Child => [h('h4', 'Vorräte aus diesem Lauf'), supplies, h('h4', 'Segen'), boons];
  /** In der Zuflucht: Vorrat und die nächsten Ziele. */
  const hearth = (): Child => {
    const c = app.character; if (!c) return null; const goals = goalList(app.profile, c).filter((g) => !g.done).sort((a, b) => b.progress / b.target - a.progress / a.target).slice(0, 4), stock = RESOURCE_IDS.filter((k) => app.profile.resources[k] > 0);
    return [h('h4', 'Vorräte'), stock.length ? h('ul.rest-supplies', stock.map((k) => supply(k, app.profile.resources[k]))) : h('p.dim', 'Dein Lager ist leer. Vorräte bringst du von Expeditionen mit.'), goals.length ? [h('h4', 'Nächste Ziele'), h('ul.rest-goals', goals.map((g) => h('li', engraved(g.icon), h('div', h('b', g.name), h('small', g.desc), bar(g.progress / g.target)), h('span.tnum', `${num(g.progress)}/${num(g.target)}`))))] : null];
  };

  // ---- Am Feuer: wer rastet, wo, und wie es steht
  /** Links die eigene Figur, rechts, wer dabei ist: Mitspieler, sonst der Begleiter */
  const camp = (): Child => {
    const c = app.character, cls = c && Classes.find(c.classId), need = c ? xpForLevel(c.level) : 1, others = fellows(app).filter((f) => !f.missing).slice(0, 3), around = others.length ? others.map((f) => 'hero_' + f.classId) : first() ? [] : [app.settings.companion as string];
    return [h('div.camp', plateImg('camp-back', campBack), h('div.camp-crew.own', c ? portrait('hero_' + c.classId) : null), h('div.camp-crew', { class: around.length > 1 ? 'many' : '', style: `--lap:${around.length > 2 ? -13 : -6}%` }, around.map((id) => portrait(id))), plateImg('camp-front', campFront, 'front')),
      h('div.camp-sign', h('h3', inRun ? (first() ? 'Die alte Straße' : region?.name ?? 'Expedition') : c?.name ?? ''), h('p', inRun ? (first() ? run.objective : `${DIFFICULTY_NAME[run.difficulty]}${run.objective ? ` · ${run.objective}` : ''}`) : `${cls?.name ?? ''}, Level ${c?.level ?? 1}`),
        inRun || !c || c.level >= MAX_LEVEL ? null : h('div.rest-xp', bar(c.xp / need), h('small', `${num(c.xp)} von ${num(need)} Erfahrung`)))];
  };
  sync();

  const entry = (label: string, glyph: string, fn: () => void, o: { risky?: boolean; sub?: string; fk?: string } = {}) => h('button.rest-entry', { type: 'button', class: o.risky ? 'risky' : '', 'data-fk': o.fk, onclick: () => { ui.click(); fn(); } }, icon(glyph), h('span', label, o.sub ? h('small', o.sub) : null));
  const menu = h('nav.rest-menu'), scene = h('section.rest-scene', camp()), book = h('section.rest-journal'); let drawn = '', leaf: 'camp' | 'book' = 'camp', tabbed = '';
  const drawMenu = () => {
    const r = role(), l = app.lobby, who = crew().names, code = r === 'open' || (l.role === 'host' && roomOpen(l)) ? l.code : '', note = restNote(r, inRun, worldRests(s), who, code), fresh = news(app).count, points = (app.character?.attributePoints ?? 0) + (app.character?.talentPoints ?? 0), key = [r, note, code, fresh, points].join('|'); if (key === drawn) return; drawn = key;
    redraw(menu, [h('div.rest-list.scroll', { 'data-keep': 'menu' }, go('Gepäck', 'bag', 'inventory', fresh), go('Charakter', 'character', 'character', points), go('Karte', 'map', 'map'), go('Wegweiser', 'book', 'guide'), go('Einstellungen', 'gear', 'settings'),
        // In der Zuflucht ist alles gesichert: Der Weg in die Lobby braucht keine Rückfrage. Solange im eigenen Raum ein Platz frei ist, lässt sich hier weiter einladen.
        code ? entry('Einladung', 'link', () => void ui.copy(l.link || code, 'Einladung kopiert.'), { sub: r === 'open' ? undefined : `Code ${code}` }) : !inRun && (r === 'solo' || r === 'open') ? entry('Gemeinsam', 'duo', () => { quit(); app.go('lobby'); }, { fk: 'rest-together' }) : null),
      note ? h('p.rest-note', icon('duo'), h('span', note)) : null,
      h('div.rest-go', btn(ui, 'Weiter', () => ui.closeAll(), { tone: 'primary', icon: 'campfire', fk: 'rest-go' })),
      // Abbrechen kann nur, wer führt oder allein ist; alle anderen können immer gehen.
      h('div.rest-end', first() ? entry('Mission überspringen', 'flag', skip, { fk: 'rest-skip' }) : inRun && r !== 'follow' ? entry('Expedition aufgeben', 'flag', abandon, { risky: true, fk: 'rest-abandon' }) : null, entry(r === 'solo' || r === 'open' ? 'Zum Titel' : 'Verlassen', 'door', first() ? pack : leave, { fk: 'rest-leave' }))]);
  };
  /** Auf dem Telefon liegt das Tagebuch auf einem eigenen Blatt, am Rechner steht es daneben. */
  const nav = h('div.st-tabs'), turn = (v: 'camp' | 'book') => { leaf = v; drawTabs(true); };
  const drawTabs = (force = false) => { const key = String(ui.phone); if (key === tabbed && !force) return; tabbed = key; el.classList.toggle('at-book', ui.phone && leaf === 'book'); redraw(nav, [ui.phone ? tabs(ui, [{ id: 'camp' as const, label: 'Am Feuer', icon: 'campfire' }, { id: 'book' as const, label: inRun ? 'Dieser Lauf' : 'Vorrat und Ziele', icon: inRun ? 'scroll' : 'trophy' }], leaf, turn) : null]); };
  drawMenu(); redraw(book, [h('div.scroll', { 'data-keep': 'journal' }, inRun ? journal() : hearth())]); if (inRun) scene.append(h('ul.rest-facts', fact('refresh', 'Zeit', time), fact('physical', 'Besiegt', kills), fact('star', 'Erfahrung', xp), fact('bag', 'Funde', items)));
  const el = frame(ui, { title: 'Rast', icon: 'campfire', cls: 'rest', tabs: nav }, [scene, menu, book]); drawTabs(true);
  if (ui.input.device !== 'touch') requestAnimationFrame(() => el.querySelector<HTMLElement>('[data-fk="rest-go"]')?.focus({ preventScroll: true }));
  let t = 0; return { el, update: () => { sync(); drawMenu(); drawTabs(); }, back: () => { if (!ui.phone || leaf === 'camp') return false; turn('camp'); return true; }, frame: (dt) => { if (!worldRests(s) && (t += dt) > 0.5) { t = 0; sync(); } } };
}
