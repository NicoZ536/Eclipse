import type { ResourceId } from '../../contracts/ids';
import { RARITY_COLOR, RARITY_NAME, RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { ItemInstance, RunSummary } from '../../contracts/meta';
import { GOALS } from '../../data/goals';
import { MAX_LEVEL, costText, xpForLevel } from '../../meta/actions';
import { Regions } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, setText } from '../core/dom';
import { clock, DIFFICULTY_NAME, itemIcon, num } from '../core/format';
import { attachTip } from '../core/tip';
import { bar, btn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { rarityMark } from '../panels/hero/raritymark';
import { itemTip } from '../panels/itemview';
import { KEEP, markTip, saveCopy, storageOf, tipSeen } from '../panels/settings/keep';
import { names } from '../core/party';
import { eclipseEmblem } from './title';

/** Freischaltungen ohne das, was der Bildschirm bereits groß zeigt (Level, Ziele, zerlegte Funde). */
export const unlockLines = (r: Pick<RunSummary, 'unlocked' | 'levelsGained' | 'goals' | 'autoSalvaged'>) => r.unlocked.filter((t) => !(r.levelsGained && /^Level \d+ erreicht/.test(t)) && !(r.goals?.length && t.startsWith('Ziel erreicht:')) && !(r.autoSalvaged && t.startsWith('Gepäck voll')));
const newsSign = (t: string) => (/^Neue Region/.test(t) ? 'map' : /^Neue Schwierigkeit/.test(t) ? 'skull' : /^Im Archiv/.test(t) ? 'archive' : /^Erster Sieg/.test(t) ? 'crown' : /^Nachglut/.test(t) ? 'fire' : 'unlock');
/** Wie die Reise endete. Eine abgerissene Verbindung ist keine Niederlage: Alles Gefundene bleibt. */
export type Ending = 'won' | 'lost' | 'cut';
export const endingOf = (r: Pick<RunSummary, 'victory' | 'disconnected'>): Ending => (r.victory ? 'won' : r.disconnected ? 'cut' : 'lost');
const HEADING: Record<Ending, string> = { won: 'Die Finsternis weicht', lost: 'Die Finsternis nahm dich', cut: 'Die Verbindung riss ab' };
/** Zählt weich auf den Endwert; t = 0..1. */
export const countUp = (to: number, t: number) => (t >= 1 ? to : Math.floor(to * (1 - (1 - Math.max(0, t)) ** 3)));

/** Abstand der Einträge; viele Funde rücken enger zusammen */
const STEP = 0.16, LONGEST = 2.8, COUNT = 0.75, TAP_GUARD = 500;
interface Stage { el: HTMLElement; count?: { el: HTMLElement; to: number; show(v: number): string } }

/** Abrechnung nach einer Expedition. Zahlen erscheinen nacheinander; jede Berührung oder Taste zeigt sofort alles. */
export function resultScreen(ui: Ui): View {
  const { app } = ui, r = app.summary, el = h('div.screen.result'); if (!r) return { el };
  const stages: Stage[] = [], born = performance.now(); let clockAt = 0, done = false;
  const later = <T extends HTMLElement>(node: T, count?: Stage['count']): T => { node.classList.add('rs-stage'); stages.push({ el: node, count }); return node; };
  const counted = (to: number, show: (v: number) => string = num) => { const b = h('b.tnum', show(0)); return { b, count: { el: b, to, show } }; };
  const fact = (label: string, to: number, show?: (v: number) => string) => { const c = counted(to, show); return later(h('div', c.b, h('small', label)), c.count); };

  const ending = endingOf(r), c = app.character, guest = () => app.lobby.role === 'client', resources = RESOURCE_IDS.filter((k) => r.kept[k] || r.lost[k]), lines = unlockLines(r), goals = (r.goals ?? []).map((id) => GOALS.find((g) => g.id === id)).filter((g) => !!g);
  const supply = (k: ResourceId) => { const v = counted(r.kept[k] ?? 0); return later(h('li', { class: 'res-' + k }, icon(k), v.b, h('span', RESOURCE_NAME[k], r.lost[k] ? h('small.bad', `${num(r.lost[k]!)} verloren`) : null)), v.count); };
  const find = (it: ItemInstance) => { const cell = h('button.cell', { type: 'button', style: `--r:${RARITY_COLOR[it.rarity]}`, 'aria-label': `${it.name}, ${RARITY_NAME[it.rarity]}` }, icon(itemIcon(it)), rarityMark(it.rarity)); attachTip(ui, cell, () => itemTip(ui, it)); return later(cell); };
  const facts = h('div.result-facts', fact('Zeit', r.time, clock), fact('Besiegt', r.kills), fact('Schaden', r.damage), r.secrets ? fact('Geheimnisse', r.secrets) : null, fact('Erfahrung', r.xpGained, (v) => '+' + num(v)));
  const level = c ? later(h('div.result-level', { class: r.levelsGained ? 'up' : '' }, h('b', r.levelsGained > 1 ? `Level ${c.level} erreicht, ${r.levelsGained} Aufstiege` : r.levelsGained ? `Level ${c.level} erreicht` : `Level ${c.level}`), c.level < MAX_LEVEL ? [bar(c.xp / xpForLevel(c.level)), h('small', `noch ${num(xpForLevel(c.level) - c.xp)} Erfahrung`)] : null)) : null;

  /** Gast: wartet auf die nächste Welt des Gastgebers */ let waiting = false;
  const home = btn(ui, 'Ans Feuer zurück', () => { if (performance.now() - born < TAP_GUARD) return; finish(); if (guest()) wait(true); app.returnToHub(); }, { tone: 'primary', icon: 'campfire' });
  const wait = (on: boolean) => { waiting = on; home.disabled = on; home.lastElementChild!.textContent = on ? 'Warte …' : 'Ans Feuer zurück'; waits.hidden = !on; };
  const waits = h('p.result-wait', { role: 'status', hidden: true }, 'Der Gastgeber wählt das nächste Ziel.');
  /** Ab drei Wanderern steht dabei, wer dabei war; zu zweit weiß man es. */
  const s = app.session, crew = s ? s.state.actors.filter((a) => a.kind === 'player' && a.id !== s.localId).map((a) => a.name) : [];
  /** Einmal, nach dem ersten beendeten Lauf: Jetzt gibt es etwas zu verlieren. */
  const risky = !!storageOf(app)?.mayExpire && !tipSeen(app, 'tip_keep'), keep = risky ? later(h('div.result-keep', icon('save'), h('p', KEEP.afterRun), btn(ui, 'Spielstand sichern', () => void saveCopy(ui), { cls: 'quiet', fk: 'keep' }))) : null;
  el.classList.add(ending);
  el.append(h('div.result-box.dlg-slab',
    h('header.result-head', eclipseEmblem(), h('h1', HEADING[ending]), h('p.dim', `${Regions.find(r.regionId)?.name ?? ''} · ${DIFFICULTY_NAME[r.difficulty]}`), crew.length > 1 ? h('p.dim', `mit ${names(crew)}`) : null, ending === 'cut' ? h('p.result-word', 'Alles, was du gefunden hast, bleibt dir.') : null),
    h('div.result-body.scroll', facts, level, keep,
      lines.length || goals.length ? h('section.result-news', h('h3', 'Erreicht'), h('ul', lines.map((t) => later(h('li', engraved(newsSign(t)), h('div', h('b', t))))),
        goals.map((g) => later(h('li', engraved(g.icon), h('div', h('b', g.name), h('small', g.desc), ' ', h('small.prize', costText(g.reward)))))))) : null,
      h('div.result-cols',
        h('section', h('h3', ending === 'lost' ? 'Gerettet' : 'Heimgebracht'), resources.length ? h('ul.res-list', resources.map(supply)) : h('p.dim', 'Nichts als Asche an den Händen.')),
        h('section', h('h3', r.itemsKept.length ? `Funde (${r.itemsKept.length})` : 'Funde'), r.itemsKept.length ? h('div.slot-grid', r.itemsKept.map(find)) : h('p.dim', 'Keine Ausrüstung gefunden.'), r.itemsLost ? later(h('p.bad', `${r.itemsLost} ${r.itemsLost === 1 ? 'Fund blieb' : 'Funde blieben'} in der Finsternis zurück.`)) : null, r.autoSalvaged ? later(h('p.dim', `Gepäck voll: ${r.autoSalvaged} ${r.autoSalvaged === 1 ? 'Fund wurde' : 'Funde wurden'} zerlegt.`)) : null))),
    h('footer.actions', waits, home)));

  const show = (s: Stage) => { s.el.classList.add('rs-shown'); };
  const finish = () => { if (done) return; done = true; el.classList.add('done'); for (const s of stages) { show(s); if (s.count) setText(s.count.el, s.count.show(s.count.to)); } if (ui.input.device !== 'touch') home.focus({ preventScroll: true }); };
  const skip = (e: Event) => { if (done || performance.now() - born < 250) return; if (e.type === 'keydown' && (e as KeyboardEvent).repeat) return; if (e.type === 'keydown') e.preventDefault(); finish(); };
  el.addEventListener('pointerdown', skip); addEventListener('keydown', skip, true);
  const frame = (dt: number) => {
    if (done) return; clockAt += dt; let open = false;
    for (let i = 0; i < stages.length; i++) { const s = stages[i]!, t = clockAt - 0.35 - i * Math.min(STEP, LONGEST / stages.length); if (t < 0) { open = true; continue; } show(s); if (s.count) { setText(s.count.el, s.count.show(countUp(s.count.to, t / COUNT))); if (t < COUNT) open = true; } }
    if (!open) finish();
  };
  ui.audio.ui(r.levelsGained > 0 ? 'levelup' : r.victory ? 'success' : 'open'); if (app.settings.reducedMotion) finish();
  return { el, frame, update: () => { if (waiting && !guest()) wait(false); }, dispose: () => { removeEventListener('keydown', skip, true); if (risky) markTip(app, 'tip_keep'); }, back: () => { if (done) app.returnToHub(); else finish(); return true; } };
}
