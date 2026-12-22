import type { ResourceId } from '../../contracts/ids';
import { RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { GameSession } from '../../contracts/app';
import { goalList, keepShare, xpForLevel, MAX_LEVEL } from '../../meta/actions';
import { Boons, Classes, Regions } from '../../sim/registry';
import type { ConfirmSpec, PanelName, Ui, View } from '../core/ctx';
import { h, setText, type Child } from '../core/dom';
import { clock, DIFFICULTY_NAME, num } from '../core/format';
import { bar, btn, frame } from '../core/widgets';
import { ELEMENT_COLOR, engraved, icon } from '../icons/icon';
import { tight } from './dialog';

/** solo · host = Raumleitung · client = Teilnehmer. In Räumen ist die Sitzung für alle `client`; wer führt, sagt die Lobby. */
export type RestRole = GameSession['role'];
/** Rückfrage vor dem Abbruch: nennt den Anteil, der nach den Regeln des Spielstands erhalten bleibt. */
export function abandonText(share: number, role: RestRole): string {
  const keep = `Du behältst alle Erfahrung, rund ${Math.round(share * 100)} % der Vorräte und ebenso viele deiner Funde, die seltensten zuerst.`;
  return `Die Expedition gilt als gescheitert.\n${keep}${role === 'host' ? '\nAuch für deine Mitspieler endet sie hier.' : ''}`;
}
/** Rückfrage vor dem Weg zum Titel. Mitten in einer Expedition ginge der Lauf ohne Abrechnung verloren. */
export function leaveText(role: RestRole, inRun: boolean): ConfirmSpec {
  const lines: string[] = [];
  if (inRun && role === 'solo') lines.push('Diese Expedition wird nicht abgerechnet: Erfahrung, Vorräte und Funde aus ihr gehen verloren.', 'Willst du einen Teil behalten, gib sie stattdessen auf.'); else if (inRun) lines.push('Für dich gilt die Expedition als aufgegeben. Ein Teil der Vorräte und Funde geht verloren.');
  if (role !== 'solo') lines.push('Die anderen ziehen weiter.', role === 'host' ? 'Ein anderer übernimmt die Leitung.' : '');
  if (!lines.length) lines.push('Dein Fortschritt ist gesichert. Das Feuer brennt weiter.');
  return { title: role === 'solo' ? 'Zum Titel zurück?' : 'Den Raum verlassen?', text: lines.filter(Boolean).join('\n'), yes: role === 'solo' ? 'Zum Titel' : 'Verlassen', danger: inRun || role !== 'solo' };
}

export function pausePanel(ui: Ui, _arg?: string): View {
  const { app } = ui, s = app.session; if (!s) return { el: frame(ui, { title: 'Rast', icon: 'campfire' }, '') };
  const run = s.state.run, inRun = run.phase === 'active', loot = () => run.loot[s.localId], region = Regions.find(run.regionId), role: RestRole = s.role === 'solo' ? 'solo' : app.lobby.role ?? 'client', client = role === 'client';
  const go = (label: string, glyph: string, panel: PanelName) => h('button.rest-entry', { type: 'button', 'data-fk': 'rest-' + panel, onclick: () => { ui.click(); ui.open(panel); } }, icon(glyph), h('span', label));

  const abandon = () => void ui.confirm({ title: 'Expedition aufgeben?', text: abandonText(keepShare(app.profile, run), role), yes: 'Aufgeben', no: 'Weiterkämpfen', danger: true }).then((ok) => { if (!ok) return; ui.closeAll(); app.abandonRun(); });
  const leave = (then?: () => void) => void ui.confirm(leaveText(role, inRun)).then((ok) => { if (!ok) return; ui.closeAll(); app.quitToTitle(); then?.(); });

  // ---- Reisetagebuch: laufende Werte ändern nur ihren Text
  const time = h('b.tnum'), kills = h('b.tnum'), xp = h('b.tnum'), items = h('b.tnum'), supplies = h('ul.rest-supplies'), boons = h('div.rest-boons');
  const fact = (label: string, value: HTMLElement) => h('div', value, h('small', label));
  let shownSupplies = '', shownBoons = '';
  const supply = (k: ResourceId, v: number) => h('li', { class: 'res-' + k }, engraved(k), h('b', num(v)), h('small', RESOURCE_NAME[k]));
  const boonRow = (id: string, rank: number): Child => { const d = Boons.find(id); return h('div.rest-boon', { style: `--c:${d ? ELEMENT_COLOR[d.element] : 'var(--gold)'}` }, h('span.boon-coin', engraved(d?.icon ?? 'eclipse', d?.element)), h('div', h('b', d?.name ?? 'Namenloser Segen', rank > 1 ? h('small', ` Rang ${rank}`) : null), h('p', d ? tight(d.desc(rank)) : 'Seine Wirkung bleibt dir verborgen.'))); };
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

  const note = s.role === 'solo' ? null : h('p.rest-note', icon('duo'), h('span', inRun ? 'Die Welt läuft weiter. Sucht euch einen sicheren Ort.' : 'Die Welt läuft weiter, während du hier bist.'));
  const el = frame(ui, { title: 'Rast', icon: 'campfire', cls: 'rest' }, [
    h('nav.rest-menu', btn(ui, 'Weiter', () => ui.closeAll(), { tone: 'primary', icon: 'campfire', fk: 'rest-go' }), note,
      h('div.rest-list', go('Inventar', 'bag', 'inventory'), go('Charakter', 'character', 'character'), go('Karte', 'map', 'map'), go('Einstellungen', 'gear', 'settings'), go('Wegweiser', 'book', 'guide'),
        !inRun && s.role === 'solo' ? h('button.rest-entry', { type: 'button', onclick: () => { ui.click(); leave(() => app.go('lobby')); } }, icon('duo'), h('span', 'Koop')) : null),
      h('div.rest-end', inRun ? h('button.rest-entry.risky', { type: 'button', disabled: client, onclick: () => { ui.click(); abandon(); } }, icon('flag'), h('span', 'Expedition aufgeben', client ? h('small', 'Das entscheidet die Raumleitung.') : null)) : null,
        h('button.rest-entry', { type: 'button', onclick: () => { ui.click(); leave(); } }, icon('door'), h('span', s.role === 'solo' ? 'Zum Titel' : 'Verlassen')))),
    h('section.rest-journal', h('div.scroll', { 'data-keep': 'journal' }, inRun ? journal() : hearth()))]);
  if (ui.input.device !== 'touch') requestAnimationFrame(() => el.querySelector<HTMLElement>('[data-fk="rest-go"]')?.focus({ preventScroll: true }));
  let t = 0; return { el, update: sync, frame: (dt) => { if (s.role !== 'solo' && (t += dt) > 0.5) { t = 0; sync(); } } };
}
