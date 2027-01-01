import type { ClassId, DifficultyId, RegionId, ResourceId } from '../../contracts/ids';
import { RARITY_COLOR, RARITY_NAME, RESOURCE_IDS, RESOURCE_NAME } from '../../contracts/ids';
import type { ItemInstance, RunSummary } from '../../contracts/meta';
import { chapterOf } from '../../data/chapters';
import { chapterView } from '../../meta/chapters';
import { GOALS } from '../../data/goals';
import { Classes, Regions } from '../../sim/registry';
import { pace } from '../../data/pace';
import { MAX_LEVEL, costText, nextSteps, onward as stageAhead, xpForLevel } from '../../meta/actions';
import type { Ui, View } from '../core/ctx';
import { append, h, setText, type Child } from '../core/dom';
import { clock, DIFFICULTY_NAME, itemIcon, nbsp, num } from '../core/format';
import { attachTip } from '../core/tip';
import { loadLine } from '../core/ring';
import { bar, btn } from '../core/widgets';
import { engraved, icon } from '../icons/icon';
import { rarityMark } from '../panels/hero/raritymark';
import { someOf } from '../panels/buildings/goods';
import { itemTip } from '../panels/itemview';
import { KEEP, markTip, saveCopy, storageOf, tipSeen } from '../panels/settings/keep';
import { MATE_COLORS } from '../../data/mates';
import { tintOf } from '../../data/tints';
import { names } from '../core/party';
import { worldNames } from '../core/room';
import { ascentLine } from '../panels/chapters/ascent';
import { huntStand } from '../panels/chapters/hunts';
import { pickOf } from '../../data/hunts/quests';
import { chapterCard, movesOn, questHeading, questTitle, questWord } from '../panels/chapters/run';
import { eclipseEmblem } from './title';

/** Freischaltungen ohne das, was der Bildschirm bereits groß zeigt (Level, Ziele, zerlegte Funde). */
export const unlockLines = (r: Pick<RunSummary, 'unlocked' | 'levelsGained' | 'goals' | 'autoSalvaged'>) => r.unlocked.filter((t) => !(r.levelsGained && /^Level \d+ erreicht/.test(t)) && !(r.goals?.length && t.startsWith('Ziel erreicht:')) && !(r.autoSalvaged && t.startsWith('Gepäck voll')));
const newsSign = (t: string) => (/^Neue Region|^Neues Gebiet/.test(t) ? 'map' : /^Neue Schwierigkeit/.test(t) ? 'skull' : /^Im Archiv/.test(t) ? 'archive' : /^Etappe geschafft/.test(t) ? 'flag' : /^Erster Sieg/.test(t) ? 'crown' : /^Nachglut/.test(t) ? 'fire' : 'unlock');
/** Wie die Reise endete. Eine abgerissene Verbindung ist keine Niederlage: Alles Gefundene bleibt. */
export type Ending = 'won' | 'lost' | 'cut';
export const endingOf = (r: Pick<RunSummary, 'victory' | 'disconnected'>): Ending => (r.victory ? 'won' : r.disconnected ? 'cut' : 'lost');
const HEADING: Record<Ending, string> = { won: 'Geschafft!', lost: 'Diesmal nicht geschafft', cut: 'Verbindung abgerissen' };
/** Zählt weich auf den Endwert; t = 0..1. */
export const countUp = (to: number, t: number) => (t >= 1 ? to : Math.floor(to * (1 - (1 - Math.max(0, t)) ** 3)));

/** Mehrspielerläufe rechnet der Server ab. So lange steht „wird geschrieben“ da, bevor es ohne sie weitergehen darf (Sekunden). */
export const BOOKING_PATIENCE = 10;
/** none: Es kommt keine (kein Mehrspielerlauf) · writing: unterwegs · late: Sie lässt auf sich warten, Weiter ist frei */
export type Booking = 'none' | 'writing' | 'late';
export const bookingOf = (shared: boolean, seconds: number): Booking => (!shared ? 'none' : seconds < BOOKING_PATIENCE ? 'writing' : 'late');
/** Zeile über dem Knopf: offene Abrechnungen */
export const footText = (left: number) => (left > 0 ? (left > 1 ? `Noch ${left} Auswertungen warten.` : 'Noch eine Auswertung wartet.') : '');
export interface Deed { name: string; classId: ClassId; color: string; damage: number; revives: number; own: boolean }
/** Die Gruppe nach Platz. Gold bin ich, die anderen tragen dieselben Farben wie im Spiel. Wer allein unterwegs war, braucht keine Liste. */
export function deedsOf(party: RunSummary['party']): Deed[] {
  if (!party || party.length < 2) return []; let ally = 0;
  return [...party].sort((a, b) => a.slot - b.slot).map(({ name, classId, damage, revives, own, tint }) => { const place = own ? 'var(--gold)' : MATE_COLORS[ally++ % MATE_COLORS.length]!; return { name, classId, damage, revives, own, color: own ? place : tintOf(classId, tint)?.badge ?? place }; });
}

/** Die eigene Zeile steht oben, wie in der Anzeige unterwegs: Auf flachen Telefonen passen nur zwei, die Dritten und Vierten sahen ihre Taten sonst erst nach dem Blättern */
export const ownFirst = (l: readonly Deed[]): Deed[] => [...l.filter((d) => d.own), ...l.filter((d) => !d.own)];

/** Abstand der Einträge; viele Funde rücken enger zusammen */
const STEP = 0.16, LONGEST = 2.8, COUNT = 0.75, TAP_GUARD = 500;
interface Stage { el: HTMLElement; count?: { el: HTMLElement; to: number; show(v: number): string } }
/** Eine Abrechnung oder das Warten darauf. */
interface Sheet { head: Child; body: HTMLElement; look: string; stages: Stage[]; /** Hinweis zum Sichern steht darauf */ risky: boolean }

const headOf = (title: string, regionId?: RegionId, difficulty?: DifficultyId | string, ...more: Child[]): Child => [eclipseEmblem(), h('h1', title), regionId ? h('p.dim.result-place', [Regions.find(regionId)?.name, difficulty && (DIFFICULTY_NAME[difficulty as DifficultyId] ?? difficulty)].filter(Boolean).join(' · ')) : null, more];

/** Noch ohne Abrechnung: Was die Welt schon verrät, und ob sie unterwegs ist. */
function pendingSheet(ui: Ui, booking: Booking): Sheet {
  const run = ui.app.session?.state.run, ended = run?.phase === 'victory' ? 'won' : run?.phase === 'failed' ? 'lost' : null, known = ui.app.account.state.status;
  const text = booking === 'writing' ? [h('p', loadLine('Deine Beute wird verrechnet …'))] : booking === 'none' ? [h('p', 'Zu dieser Expedition gibt es keine Auswertung.')] : [h('p', 'Die Auswertung dauert noch etwas.'), known === 'active' || known === 'expired' ? h('p.dim', 'Sie ist in deinem Konto gesichert.') : null];
  return { head: headOf(ended ? HEADING[ended] : 'Expedition beendet', run?.regionId, run?.difficulty), body: h('div.result-pending', { role: 'status' }, engraved('scroll'), text), look: ended ?? 'cut', stages: [], risky: false };
}

function summarySheet(ui: Ui, r: RunSummary): Sheet {
  const { app } = ui, stages: Stage[] = [];
  const later = <T extends HTMLElement>(node: T, count?: Stage['count']): T => { node.classList.add('rs-stage'); stages.push({ el: node, count }); return node; };
  const counted = (to: number, show: (v: number) => string = num) => { const b = h('b.tnum', show(0)); return { b, count: { el: b, to, show } }; };
  const fact = (label: string, to: number, show?: (v: number) => string) => { const c = counted(to, show); return later(h('div', c.b, h('small', label)), c.count); };

  // Nachgereichte Abrechnungen können zu einem anderen Wanderer gehören: Dann stehen Level und Erfahrung des aktiven hier falsch.
  const ending = endingOf(r), c = app.moreReceipts ? null : app.character, next = !c ? [] : pace().chapters ? nextSteps(app.profile, c) : [stageAhead(app.profile, c)].filter((s) => s !== null), resources = RESOURCE_IDS.filter((k) => r.kept[k] || r.lost[k]), lines = unlockLines(r), goals = (r.goals ?? []).map((id) => GOALS.find((g) => g.id === id)).filter((g) => !!g);
  const supply = (k: ResourceId) => { const v = counted(r.kept[k] ?? 0); return later(h('li', { class: 'res-' + k }, icon(k), v.b, h('span', RESOURCE_NAME[k], r.lost[k] ? h('small.bad', `${num(r.lost[k]!)} verloren`) : null)), v.count); };
  const find = (it: ItemInstance) => { const cell = h('button.cell', { type: 'button', style: `--r:${RARITY_COLOR[it.rarity]}`, 'aria-label': `${it.name}, ${RARITY_NAME[it.rarity]}` }, icon(itemIcon(it)), rarityMark(it.rarity)); attachTip(ui, cell, () => itemTip(ui, it)); return later(cell); };
  /** Wer dabei war: aus der Abrechnung mit Taten, dort steht auch der eigene Schaden. */ const deeds = deedsOf(r.party);
  const pile = (list: ItemInstance[], cls = '') => h('div.slot-grid', { class: cls }, list.map(find)), names_ = (l: ItemInstance[] | undefined) => someOf((l ?? []).map((i) => i.name), 3), worn = r.itemsWorn ?? [], found = r.itemsKept.length + worn.length;
  const facts = h('div.result-facts', r.climb ? fact(r.climb.height === 1 ? 'Glied' : 'Glieder', r.climb.height) : null, fact('Zeit', r.time, clock), fact('Besiegt', r.kills), deeds.length ? null : fact('Schaden', r.damage), r.secrets ? fact('Geheimnisse', r.secrets) : null, fact('Erfahrung', r.xpGained, (v) => '+' + num(v)));
  const rises = r.levelsGained > 1 ? `${r.levelsGained} Aufstiege` : 'Ein Aufstieg';
  const level = c ? later(h('div.result-level', { class: r.levelsGained ? 'up' : '' }, h('b', r.levelsGained > 1 ? `Level ${c.level} erreicht, ${rises}` : r.levelsGained ? `Level ${c.level} erreicht` : `Level ${c.level}`), c.level < MAX_LEVEL ? [bar(c.xp / xpForLevel(c.level)), h('small', `noch ${num(xpForLevel(c.level) - c.xp)} Erfahrung`)] : null))
    : r.levelsGained ? later(h('div.result-level.up', h('b', rises))) : null;
  const chapter = c && r.quest ? (pickOf(r.quest.id) ? huntStand(app.profile, 'result-chapter', r.victory ? pickOf(r.quest.id) : undefined) : chapterCard(app.profile, r.quest.chapter ?? chapterOf(r.quest.id) ?? r.regionId)) : null;
  /** Ohne Taten nennt die Welt wenigstens die Namen; zu zweit weiß man es. */
  const s = app.session, crew = !deeds.length && s && !app.moreReceipts ? worldNames(s, app.social.party) : [];
  const deed = (d: Deed) => { const v = counted(d.damage); return later(h('tr', { class: d.own ? 'own' : '', style: `--c:${d.color}` }, h('th', { scope: 'row' }, h('span', engraved(d.classId), h('b', d.name), h('span.sr', `, ${Classes.find(d.classId)?.name ?? ''}${d.own ? ', du' : ''}`))), h('td', v.b), h('td.tnum', num(d.revives))), v.count); };
  const group = deeds.length ? h('table.result-party', h('thead', h('tr', h('th', { scope: 'col' }, 'Eure Taten'), h('th', { scope: 'col' }, 'Schaden'), h('th', { scope: 'col' }, 'Aufgerichtet'))), h('tbody', ownFirst(deeds).map(deed))) : null;
  /** Einmal, nach dem ersten beendeten Lauf: Jetzt gibt es etwas zu verlieren. */
  const risky = !!storageOf(app)?.mayExpire && !tipSeen(app, 'tip_keep'), keep = risky ? later(h('div.result-keep', icon('save'), h('p', KEEP.afterRun), btn(ui, 'Spielstand sichern', () => void saveCopy(ui), { cls: 'quiet', fk: 'keep' }))) : null;
  const body = h('div.result-body.scroll', facts, chapter ? later(chapter) : null, level, group, keep,
    lines.length || goals.length ? h('section.result-news', h('h3', 'Erreicht'), h('ul', lines.map((t) => later(h('li', engraved(newsSign(t)), h('div', h('b', t))))),
      goals.map((g) => later(h('li', engraved(g.icon), h('div', h('b', g.name), h('small', g.desc), ' ', h('small.prize', nbsp(costText(g.reward))))))))) : null,
    h('div.result-cols',
      h('section', h('h3', ending === 'lost' ? 'Gerettet' : 'Heimgebracht'), resources.length ? h('ul.res-list', resources.map(supply)) : h('p.dim', 'Keine Vorräte mitgebracht.')),
      h('section', h('h3', found ? `Funde (${found})` : 'Funde'), r.itemsKept.length ? pile(r.itemsKept) : found ? null : h('p.dim', 'Keine Ausrüstung gefunden.'), worn.length ? [later(h('p.dim', 'Schon unterwegs angelegt:')), pile(worn)] : null,
        r.itemsLost ? later(h('p.bad', r.itemsGone?.length ? `Verloren: ${names_(r.itemsGone)}.` : `${r.itemsLost} ${r.itemsLost === 1 ? 'Fund blieb' : 'Funde blieben'} unterwegs zurück.`)) : null,
        r.autoSalvaged ? later(h('p.dim', `Gepäck übervoll, zerlegt: ${r.salvagedItems?.length ? names_(r.salvagedItems) : `${r.autoSalvaged} ${r.autoSalvaged === 1 ? 'Fund' : 'Funde'}`}.${r.salvageGain ? ` Dafür erhältst du ${nbsp(costText(r.salvageGain))}.` : ''}`)) : null)),
    next.length ? h('section.result-news', h('h3', 'Als Nächstes'), h('ul', next.map((s) => later(h('li', engraved(s.icon), h('div', h('b', s.title), h('small', s.text))))))) : null);
  const title = r.quest ? questHeading(r.quest, ending) : r.hunted ? 'Die Jagd ist geschafft!' : HEADING[ending], word = questWord(r.quest); /* beim Boss steht der Satz schon in der Überschrift */
  return { head: headOf(title, r.regionId, r.quest ? questTitle(r.quest.id) : r.climb?.day ? 'Kette des Tages' : r.difficulty, r.climb ? h('p.result-word', ascentLine(r.climb)) : null, crew.length > 1 ? h('p.dim', `mit ${names(crew)}`) : null, ending === 'won' && word && word !== title ? h('p.result-word', word) : null, ending === 'cut' ? h('p.result-word', 'Du behältst alles, was du gefunden hast.') : null), body, look: ending, stages, risky };
}

/**
 * Abrechnung nach einer Expedition. Zahlen erscheinen nacheinander; jede Berührung oder Taste zeigt sofort alles.
 * Bei Mehrspielerläufen kommt sie vom Server: Der Bildschirm zeigt sie, sobald sie da ist, auch wenn die Frist schon verstrich.
 * Nachgereichte (app.moreReceipts) folgen einander auf demselben Bildschirm.
 */
export function resultScreen(ui: Ui): View {
  const { app } = ui, el = h('div.screen.result'), since = performance.now(); let shown: RunSummary | null = null, booking: Booking | null = null, sheet!: Sheet, born = since, clockAt = 0, done = false, warned = false;
  const status = h('p.result-wait', { role: 'status' }), label = h('span'), box = h('div.result-box.dlg-slab');
  const home = h<HTMLButtonElement>('button.btn.primary', { type: 'button', 'data-fk': 'onward', onclick: () => { ui.click(); onward(); } }, icon('campfire'), label);

  const foot = () => {
    const more = app.moreReceipts; setText(status, footText(more?.left ?? 0)); status.hidden = !status.textContent; setText(label, more || !shown ? 'Weiter' : 'Zurück ans Feuer'); home.firstElementChild!.toggleAttribute('hidden', !!more || !shown); home.hidden = booking === 'writing';
  };
  /** Nach der Mission steht jeder in seiner eigenen Zuflucht, die Gruppe bleibt: Niemand wartet hier auf einen anderen. */ let left = false;
  const onward = () => { if (left || performance.now() - born < TAP_GUARD || booking === 'writing') return; finish(); if (app.moreReceipts) return app.moreReceipts.next(); left = true; setTimeout(() => { left = false; }, 4000); app.returnToHub(); };
  const mount = () => {
    shown = app.summary; booking = shown ? null : bookingOf(app.session?.role === 'client', (performance.now() - since) / 1000);
    sheet = shown ? summarySheet(ui, shown) : pendingSheet(ui, booking!); warned ||= sheet.risky; clockAt = 0; done = false; born = performance.now();
    for (const k of ['won', 'lost', 'cut', 'done']) el.classList.toggle(k, k === sheet.look); box.replaceChildren(); append(box, [h('header.result-head', sheet.head), sheet.body, h('footer.actions', status, home)]); foot();
    if (shown) ui.audio.ui(shown.levelsGained > 0 ? 'levelup' : shown.victory ? 'success' : 'open'); if (movesOn(shown?.quest, !!shown && chapterView(app.profile, shown.quest?.chapter ?? shown.regionId)?.done)) ui.audio.ui('ui_chapter'); if (app.settings.reducedMotion || !sheet.stages.length) finish();
  };

  const show = (s: Stage) => { s.el.classList.add('rs-shown'); };
  const finish = () => { if (done) return; done = true; el.classList.add('done'); for (const s of sheet.stages) { show(s); if (s.count) setText(s.count.el, s.count.show(s.count.to)); } if (ui.input.device !== 'touch') home.focus({ preventScroll: true }); };
  const skip = (e: Event) => { if (done || performance.now() - born < 250) return; if (e.type === 'keydown' && (e as KeyboardEvent).repeat) return; if (e.type === 'keydown') e.preventDefault(); finish(); };
  el.addEventListener('pointerdown', skip); addEventListener('keydown', skip, true);
  const frame = (dt: number) => {
    if ((app.summary && app.summary !== shown) || (booking === 'writing' && (performance.now() - since) / 1000 >= BOOKING_PATIENCE)) mount();
    if (done) return; clockAt += dt; let open = false; const { stages } = sheet;
    for (let i = 0; i < stages.length; i++) { const s = stages[i]!, t = clockAt - 0.35 - i * Math.min(STEP, LONGEST / stages.length); if (t < 0) { open = true; continue; } show(s); if (s.count) { setText(s.count.el, s.count.show(countUp(s.count.to, t / COUNT))); if (t < COUNT) open = true; } }
    if (!open) finish();
  };
  el.append(box); mount();
  return { el, frame, update: foot, dispose: () => { removeEventListener('keydown', skip, true); if (warned) markTip(app, 'tip_keep'); }, back: () => { if (done) onward(); else finish(); return true; } };
}
