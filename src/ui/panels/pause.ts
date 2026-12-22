import type { ResourceId } from '../../contracts/ids';
import { RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { GameSession, LobbyState } from '../../contracts/app';
import { goalList, keepShare, xpForLevel, MAX_LEVEL } from '../../meta/actions';
import { Boons, Classes, Regions } from '../../sim/registry';
import type { ConfirmSpec, PanelName, Ui, View } from '../core/ctx';
import { h, redraw, setText, type Child } from '../core/dom';
import { clock, DIFFICULTY_NAME, nbsp, num } from '../core/format';
import { bar, btn, frame } from '../core/widgets';
import { roomOpen } from '../screens/lobby/seats';
import { ELEMENT_COLOR, engraved, icon } from '../icons/icon';

/** Wer hängt an dieser Welt? Entscheidend ist der Mitspieler, nicht die Rolle: Ein Gastgeber ohne Gast spielt allein. */
export type RestRole = 'solo' | /** allein, der eigene Raum steht offen */ 'open' | /** Gast wartet in der Lobby auf das Ende des Laufs */ 'joining' | 'host' | 'client';
export function restRole(session: Pick<GameSession, 'role' | 'state'> | null, lobby: Pick<LobbyState, 'role' | 'status' | 'players'>): RestRole {
  if (session?.role === 'client') return 'client'; if (session && session.state.actors.filter((a) => a.kind === 'player').length > 1) return 'host';
  return lobby.players.some((p) => !p.local) ? 'joining' : lobby.role === 'host' && lobby.status === 'waiting' ? 'open' : 'solo';
}
/** Andere Menschen, die es betrifft: in dieser Welt oder wartend im Raum */
export const crewSize = (session: Pick<GameSession, 'state'> | null, lobby: Pick<LobbyState, 'players'>) => Math.max((session?.state.actors.filter((a) => a.kind === 'player').length ?? 1) - 1, lobby.players.filter((p) => !p.local).length);
const TOGETHER = ['', 'Zu zweit', 'Zu dritt', 'Zu viert'];
/** Abrechnung eines abgebrochenen Laufs nach den Regeln des Spielstands; `share` null = noch nichts errungen, der Lauf zählt nicht. */
const settled = (share: number | null) => (share === null ? ['Noch ist nichts errungen, der Abbruch zählt nicht als Niederlage.'] : ['Die Expedition gilt als gescheitert.', `Du behältst alle Erfahrung, rund ${Math.round(share * 100)}\u00a0% der Vorräte und ebenso viele deiner Funde, die seltensten zuerst.`]);
export const abandonText = (share: number | null, role: RestRole, crew = 1) => [...settled(share), ...(role === 'host' ? [`Auch für ${crew > 1 ? 'deine' : 'deinen'} Mitspieler endet sie hier.`] : [])].join('\n');
/** Rückfrage vor dem Weg zum Titel. Auch dieser Weg rechnet einen laufenden Lauf ab, genau wie das Aufgeben. */
export function leaveText(role: RestRole, inRun: boolean, share: number | null = null, crew = 1): ConfirmSpec {
  const lines = inRun ? settled(share) : [], duo = role === 'host' || role === 'client' || role === 'joining', many = crew > 1;
  if (role === 'host') lines.push(many ? (inRun ? 'Auch für deine Mitspieler endet die Reise. Sie behalten alles, was sie gefunden haben.' : 'Deine Mitspieler verlieren mit dir die Welt und kehren zum Titel zurück.') : inRun ? 'Auch für deinen Mitspieler endet die Reise. Er behält alles, was er gefunden hat.' : 'Dein Mitspieler verliert mit dir die Welt und kehrt zum Titel zurück.');
  else if (role === 'client') lines.push(many ? 'Die anderen ziehen ohne dich weiter.' : 'Der Gastgeber zieht mit einem Begleiter weiter.'); else if (role === 'joining') lines.push(many ? 'Deine Mitspieler warten noch auf dich. Auch sie kehren zum Titel zurück.' : 'Dein Mitspieler wartet noch auf dich. Auch er kehrt zum Titel zurück.');
  else if (!inRun) lines.push('Dein Fortschritt ist gesichert. Das Feuer brennt weiter.');
  if (role === 'open') lines.push('Dein offener Raum schließt sich.');
  return { title: duo ? (many ? 'Die Gruppe verlassen?' : 'Das Duo verlassen?') : 'Zum Titel zurück?', text: lines.join('\n'), yes: duo ? 'Verlassen' : 'Zum Titel', danger: inRun || duo };
}

export function pausePanel(ui: Ui, _arg?: string): View {
  const { app } = ui, s = app.session; if (!s) return { el: frame(ui, { title: 'Rast', icon: 'campfire' }, '') };
  const run = s.state.run, inRun = run.phase === 'active', loot = () => run.loot[s.localId], region = Regions.find(run.regionId), client = s.role === 'client', role = () => restRole(s, app.lobby), crew = () => crewSize(s, app.lobby);
  const go = (label: string, glyph: string, panel: PanelName) => h('button.rest-entry', { type: 'button', 'data-fk': 'rest-' + panel, onclick: () => { ui.click(); ui.open(panel); } }, icon(glyph), h('span', label));

  /** Anteil, der beim Abbruch bleibt. Ohne jeden Fortschritt zählt der Lauf nicht (vgl. meta/run). */
  const share = () => { const l = loot(); return !run.cleared.length && !l?.xp && !l?.items.length && !RESOURCE_IDS.some((k) => l?.resources[k]) ? null : keepShare(app.profile, run); };
  const abandon = () => void ui.confirm({ title: 'Expedition aufgeben?', text: abandonText(share(), role(), crew()), yes: 'Aufgeben', no: 'Weiterkämpfen', danger: true }).then((ok) => { if (!ok) return; ui.closeAll(); app.abandonRun(); });
  const quit = () => { ui.closeAll(); app.quitToTitle(); }, leave = () => void ui.confirm(leaveText(role(), inRun, share(), crew())).then((ok) => { if (ok) quit(); });

  // ---- Reisetagebuch: laufende Werte ändern nur ihren Text
  const time = h('b.tnum'), kills = h('b.tnum'), xp = h('b.tnum'), items = h('b.tnum'), supplies = h('ul.rest-supplies'), boons = h('div.rest-boons');
  const fact = (label: string, value: HTMLElement) => h('div', value, h('small', label));
  let shownSupplies = '', shownBoons = '';
  const supply = (k: ResourceId, v: number) => h('li', { class: 'res-' + k }, engraved(k), h('b', num(v)), h('small', RESOURCE_NAME[k]));
  const boonRow = (id: string, rank: number): Child => { const d = Boons.find(id); return h('div.rest-boon', { style: `--c:${d ? ELEMENT_COLOR[d.element] : 'var(--gold)'}` }, h('span.boon-coin', engraved(d?.icon ?? 'eclipse', d?.element)), h('div', h('b', d?.name ?? 'Namenloser Segen', rank > 1 ? h('small', ` Rang ${rank}`) : null), h('p', d ? nbsp(d.desc(rank)) : 'Seine Wirkung bleibt dir verborgen.'))); };
  const sync = () => {
    const l = loot(); if (!inRun) return; setText(time, clock(run.time)); setText(kills, num(l?.kills ?? 0)); setText(xp, num(l?.xp ?? 0)); setText(items, num(l?.items.length ?? 0));
    const res = RESOURCE_IDS.filter((k) => (l?.resources[k] ?? 0) >= 1), sk = res.map((k) => `${k}${Math.floor(l!.resources[k]!)}`).join();
    if (sk !== shownSupplies || !supplies.firstChild) { shownSupplies = sk; supplies.replaceChildren(...(res.length ? res.map((k) => supply(k, l!.resources[k]!)) : [h('li.dim', 'Noch nichts gesammelt.')])); }
    const own = run.boons[s.localId] ?? [], bk = own.map((b) => b.id + b.rank).join();
    if (bk !== shownBoons || !boons.firstChild) { shownBoons = bk; boons.replaceChildren(...(own.length ? own.map((b) => boonRow(b.id, b.rank) as Node) : [h('p.dim', 'Noch kein Segen. Geräumte Orte und Schreine bieten sie an.')])); }
  };
  const journal = (): Child => [
    h('header', h('h3', region?.name ?? 'Expedition'), h('p.dim', `${DIFFICULTY_NAME[run.difficulty]}${run.objective ? ` · ${run.objective}` : ''}`)),
    h('div.rest-facts', fact('Zeit', time), fact('Besiegt', kills), fact('Erfahrung', xp), fact('Funde', items)), h('h4', 'Vorräte aus diesem Lauf'), supplies, h('h4', 'Segen'), boons];
  /** In der Zuflucht: der Wanderer, sein Vorrat und die nächsten Ziele. */
  const hearth = (): Child => {
    const c = app.character; if (!c) return null; const cls = Classes.find(c.classId), need = xpForLevel(c.level), max = c.level >= MAX_LEVEL, goals = goalList(app.profile, c).filter((g) => !g.done).sort((a, b) => b.progress / b.target - a.progress / a.target).slice(0, 3), stock = RESOURCE_IDS.filter((k) => app.profile.resources[k] > 0);
    return [h('header', h('h3', c.name), h('p.dim', `${cls?.name ?? ''} · Level ${c.level}`), max ? null : h('div.rest-xp', bar(c.xp / need), h('small', `${num(c.xp)} von ${num(need)} Erfahrung`))),
      h('h4', 'Vorräte'), stock.length ? h('ul.rest-supplies', stock.map((k) => supply(k, app.profile.resources[k]))) : h('p.dim', 'Das Lager ist leer. Expeditionen füllen es.'), goals.length ? [h('h4', 'Nächste Ziele'), h('ul.rest-goals', goals.map((g) => h('li', engraved(g.icon), h('div', h('b', g.name), h('small', g.desc), bar(g.progress / g.target)), h('span.tnum', `${num(g.progress)}/${num(g.target)}`))))] : null];
  };
  sync();

  const entry = (label: string, glyph: string, fn: () => void, o: { risky?: boolean; off?: string; sub?: string } = {}) => h('button.rest-entry', { type: 'button', class: o.risky ? 'risky' : '', disabled: !!o.off, onclick: () => { ui.click(); fn(); } }, icon(glyph), h('span', label, o.off || o.sub ? h('small', o.off || o.sub) : null));
  const noteFor = (r: RestRole, n: number) => (r === 'host' || r === 'client' ? `${TOGETHER[n] ?? 'Zu mehreren'} steht die Welt nicht still${inRun ? '. Sucht euch einen sicheren Ort.' : ', während du hier bist.'}` : r === 'joining' ? (n > 1 ? 'Deine Mitspieler sind da und stoßen nach dieser Expedition zu dir.' : 'Dein Mitspieler ist da und stößt nach dieser Expedition zu dir.') : null);
  const menu = h('nav.rest-menu'); let drawn = '';
  const drawMenu = () => {
    const r = role(), l = app.lobby, n = crew(), code = r === 'open' || (l.role === 'host' && roomOpen(l)) ? l.code : '', key = [r, n, code].join(); if (key === drawn) return; drawn = key; const note = r === 'open' && code ? `Dein Raum steht offen. Code: ${code}` : noteFor(r, n);
    redraw(menu, [btn(ui, 'Weiter', () => ui.closeAll(), { tone: 'primary', icon: 'campfire', fk: 'rest-go' }), note ? h('p.rest-note', icon('duo'), h('span', note)) : null,
      h('div.rest-list', go('Inventar', 'bag', 'inventory'), go('Charakter', 'character', 'character'), go('Karte', 'map', 'map'), go('Einstellungen', 'gear', 'settings'), go('Wegweiser', 'book', 'guide'),
        // In der Zuflucht ist alles gesichert: Der Weg in die Lobby braucht keine Rückfrage. Solange im eigenen Raum ein Platz frei ist, lässt sich hier weiter einladen.
        code ? entry('Einladung', 'link', () => void ui.copy(l.link || code, 'Einladung kopiert.'), { sub: r === 'open' ? undefined : `Code ${code}` }) : !inRun && (r === 'solo' || r === 'open') ? entry('Koop', 'duo', () => { quit(); app.go('lobby'); }) : null),
      h('div.rest-end', inRun ? entry('Expedition aufgeben', 'flag', abandon, { risky: true, off: client ? 'Das entscheidet der Gastgeber.' : undefined }) : null, entry(r === 'solo' || r === 'open' ? 'Zum Titel' : 'Verlassen', 'door', leave))]);
  };
  drawMenu();
  const el = frame(ui, { title: 'Rast', icon: 'campfire', cls: 'rest' }, [menu, h('section.rest-journal', h('div.scroll', { 'data-keep': 'journal' }, inRun ? journal() : hearth()))]);
  if (ui.input.device !== 'touch') requestAnimationFrame(() => el.querySelector<HTMLElement>('[data-fk="rest-go"]')?.focus({ preventScroll: true }));
  let t = 0; return { el, update: () => { sync(); drawMenu(); }, frame: (dt) => { if (s.role !== 'solo' && (t += dt) > 0.5) { t = 0; sync(); } } };
}
