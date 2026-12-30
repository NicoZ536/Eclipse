/**
 * Bausteine des Spielrahmens: Werte (Punkte, Leben, Zeit, Runde, eigene), Aktionen der Steuerung, Fenster und Knöpfe, Gewinnen, Verlieren, Neustart.
 * Sie laufen in Eclipse (src/pack/sim/game.ts) und in jedem eigenen Spiel (src/pack/game) gleich. Beide liefern nur `Rules`; hier steht nichts, was ein bestimmtes Spiel voraussetzt.
 */
import type { World } from '../../../sim/World';
import { type GameData, BUILT_IN } from '../../shape/game';
import { type MenusData, buttonsOf } from '../../shape/menus';
import type { ControlsData } from '../../shape/controls';
import type { ScriptValue } from '../../shape/scripts';
import { CAUSER, type EventCtx, type Hit, IN, type ListDef, type NodeDef, type NodePack, OUT, type Ref, type Run, any, num, pick, text, toNumber, yes } from '../kit';

/** Was ein Spiel den Regelbausteinen anbietet */
export interface Rules {
  /** `by`: Figur, für die gefragt oder gezählt wird; nur eigene Spiele unterscheiden Personen */ get(name: string, by?: number): ScriptValue; set(name: string, v: ScriptValue, by?: number): void; /** zählt dazu und nennt den neuen Stand; fehlt es, rechnet der Baustein selbst */ change?(name: string, n: number, by?: number): number; finish(won: boolean, text: string, by?: number): void; menu(id: string, open: boolean, by?: number): void;
  /** Uhr: 1 zählt hoch, −1 herunter, 0 steht */ clock(way: -1 | 0 | 1): void; /** nächste Runde */ round(): void; restart(how: 'level' | 'game'): void; /** Dürfen Figuren schlagen und schießen? */ fight(on: boolean): void;
}
/** Eclipse trägt hier ein, woher seine Welten ihre Regeln haben; eine eigene Welt bringt sie selbst mit. */
export const RULES: { of(w: World): Rules | null } = { of: () => null };
export function rulesOf(w: World): Rules { const r = (w as { rules?: Rules }).rules ?? RULES.of(w); if (!r) throw new Error('Hier gibt es keine Spielregeln.'); return r; }

interface Told { type: string; what?: string; name?: string; actorId?: number; v?: number; text?: string }
const told = (c: EventCtx, ...what: string[]): Told[] => (c.events as readonly Told[]).filter((e) => e.type === 'script' && what.includes(e.what ?? ''));
const by = (e: Told): Ref => (e.actorId ? `a:${e.actorId}` : ''), owner = (r: Run) => (r.by.startsWith('a:') ? Number(r.by.slice(2)) : 0);
const VALUE = (label = 'Wert', value = 'punkte') => text('name', label, value, { list: 'values', need: 'Hier fehlt der Wert.' });
const OPS = [['ge', 'mindestens'], ['le', 'höchstens'], ['eq', 'genau']] as const;
export const holds = (a: ScriptValue, op: string, b: number): boolean => { const x = toNumber(a); return op === 'le' ? x <= b : op === 'eq' ? x === b : x >= b; };

/** Steht die Blaupause hier, hört sie auf jeden Schritt; diese Ereignisse hören nur auf Meldungen. Ein Exemplar ohne Merker läuft darum nur, wenn es etwas zu melden gibt (src/pack/game/blueprints). */
export const LISTENS: readonly string[] = ['g_action', 'g_button', 'g_round', 'g_ended'];
const SAID: Record<string, readonly [satz: string, beispiel: string]> = {
  g_action: ['Wenn jemand die Aktion {name} auslöst', 'Eine eigene Taste zündet eine Fackel an.'], g_button: ['Wenn jemand den Knopf {name} drückt', 'Der Knopf „Weiter“ öffnet das nächste Tor.'], g_reached: ['Wenn {name} {op} {n} ist', 'Bei 10 Punkten geht das Tor auf.'], g_round: ['Wenn eine Runde beginnt', 'Jede Runde kommen mehr Gegner.'], g_ended: ['Wenn das Spiel zu Ende ist ({how})', 'Nach dem Sieg erscheint die Tafel mit den Punkten.'],
  g_change: ['{name} um {by} ändern', 'Eine Münze gibt einen Punkt.'], g_put: ['{name} auf {v} setzen', 'Zu Beginn stehen drei Leben bereit.'], g_best: ['{name} als Bestwert in {to} merken', 'Die höchste Punktzahl bleibt für das nächste Mal.'], g_clock: ['Uhr {way} ab {from}', 'Es bleiben 60 Sekunden.'], g_next_round: ['Nächste Runde beginnen', 'Sind alle Gegner besiegt, folgt die nächste Welle.'],
  g_win: ['Gewonnen: {text}', 'Wer die Fahne erreicht, hat gewonnen.'], g_lose: ['Verloren: {text}', 'Ohne Leben ist das Spiel aus.'], g_again: ['Neu beginnen: {how}', 'Der Knopf „Noch einmal“ setzt das Spielfeld zurück.'], g_fight: ['Kampf erlauben: {on}', 'Im Rätselraum schlägt niemand zu.'], g_menu: ['Fenster {name} {how}', 'Die Tafel an der Wand öffnet eine Karte.'], g_value: ['Wert {name}', 'Ein Schild zeigt die Punkte an.'],
};
const said = (d: NodeDef): NodeDef => ({ ...d, say: SAID[d.type]![0], example: SAID[d.type]![1] });
export const GAME_NODES: NodeDef[] = ([
  { type: 'g_action', title: 'Aktion gedrückt', group: 'event', hint: 'Ein Spieler löst eine Aktion der Steuerung aus: Taste, Maus, Gamepad oder Fingertaste', words: 'taste knopf eingabe drücken steuerung', in: [text('name', 'Aktion', '', { list: 'actions', need: 'Hier fehlt die Angabe, welche Aktion.' }), pick('when', 'Wann', 'down', [['down', 'beim Drücken'], ['up', 'beim Loslassen']])], out: [OUT, CAUSER], when: (c) => { const n = c.run.text('name'); return told(c, c.run.text('when') === 'up' ? 'los' : 'taste').filter((e) => e.name === n).map(by); } },
  { type: 'g_button', title: 'Knopf im Fenster', group: 'event', hint: 'Ein Spieler drückt einen Knopf eines eigenen Fensters', words: 'menü schaltfläche klick', in: [text('name', 'Knopf', '', { list: 'buttons', need: 'Hier fehlt die Angabe, welcher Knopf.' })], out: [OUT, CAUSER], when: (c) => { const n = c.run.text('name'); return told(c, 'knopf').filter((e) => e.name === n).map(by); } },
  { type: 'g_reached', title: 'Wert erreicht', group: 'event', hint: 'Einmal, sobald ein Wert die Grenze erreicht; wieder, wenn er dazwischen darunter war', words: 'punkte leben zeit ziel grenze', in: [VALUE(), pick('op', '', 'ge', OPS), num('n', 'Grenze', 10)], out: [OUT, CAUSER], when: (c) => { const now = holds(rulesOf(c.w).get(c.run.text('name')), c.run.text('op'), c.run.num('n')), was = c.mem.was; c.mem.was = now; return now && was === false ? [''] : []; } },
  { type: 'g_round', title: 'Runde beginnt', group: 'event', hint: 'Eine neue Runde fängt an', words: 'welle durchgang', in: [], out: [OUT, { id: 'n', label: 'Nummer', type: 'number' }], when: (c) => told(c, 'runde').map((e): Hit => ({ by: '', out: { n: e.v ?? 0 } })) },
  { type: 'g_ended', title: 'Spiel zu Ende', group: 'event', hint: 'Das Spiel ist gewonnen oder verloren', words: 'sieg niederlage schluss', in: [pick('how', 'Wann', '', [['', 'immer'], ['won', 'gewonnen'], ['lost', 'verloren']])], out: [OUT], when: (c) => { const h = c.run.text('how'); return told(c, 'ende').filter((e) => !h || e.name === h).map(() => ''); } },

  { type: 'g_change', title: 'Wert ändern', group: 'game', hint: 'Zählt zu Punkten, Leben, Zeit oder einem eigenen Wert dazu; mit Minus zieht es ab', words: 'punkte leben geld plus minus addieren', in: [IN, VALUE(), num('by', 'um', 1)], out: [OUT, { id: 'v', label: 'neuer Wert', type: 'number' }], run: (r) => { const g = rulesOf(r.w), n = r.text('name'); let v: number; if (g.change) v = g.change(n, r.num('by'), owner(r)); else { v = toNumber(g.get(n)) + r.num('by'); g.set(n, v, owner(r)); } r.out('v', v); return 'out'; } },
  { type: 'g_put', title: 'Wert setzen', group: 'game', hint: 'Schreibt einen Wert des Spiels', words: 'punkte leben zeit eigener speichern', in: [IN, VALUE(), any('v', 'auf', 0)], out: [OUT], run: (r) => { const v = r.raw('v'); rulesOf(r.w).set(r.text('name'), typeof v === 'object' ? toNumber(v) : v, owner(r)); return 'out'; } },
  { type: 'g_best', title: 'Bestwert merken', group: 'game', hint: 'Schreibt den Wert nur, wenn er besser ist als der bisherige', words: 'highscore rekord', in: [IN, VALUE('Neuer Wert'), text('to', 'Bestwert', '', { list: 'values', need: 'Hier fehlt die Angabe, wohin der Rekord kommt.' }), yes('low', 'kleiner ist besser')], out: [{ ...OUT, label: 'Rekord' }, { id: 'no', label: 'kein Rekord', type: 'flow' }], run: (r) => { const g = rulesOf(r.w), v = toNumber(g.get(r.text('name'))), old = toNumber(g.get(r.text('to'))), better = r.bool('low') ? old === 0 || v < old : v > old; if (better) g.set(r.text('to'), v); return better ? 'out' : 'no'; } },
  { type: 'g_clock', title: 'Uhr stellen', group: 'game', hint: 'Startet, stellt oder hält den Wert „Zeit“ an', words: 'zeit countdown stoppuhr', in: [IN, pick('way', '', '-1', [['-1', 'herunter zählen'], ['1', 'hoch zählen'], ['0', 'anhalten']]), num('from', 'ab', 60, { min: -1, max: 36000, step: 1, unit: 's', hint: '−1 = weiter wie sie steht' })], out: [OUT], run: (r) => { const g = rulesOf(r.w), f = r.num('from'); if (f >= 0 && r.text('way') !== '0') g.set('zeit', f); g.clock(Number(r.text('way')) as 0); return 'out'; } },
  { type: 'g_next_round', title: 'Nächste Runde', group: 'game', hint: 'Zählt die Runde weiter und meldet „Runde beginnt“', words: 'welle durchgang', in: [IN], out: [OUT], run: (r) => { rulesOf(r.w).round(); return 'out'; } },
  { type: 'g_win', title: 'Gewonnen', group: 'game', hint: 'Beendet das Spiel mit Erfolg und zeigt das Fenster dafür', words: 'sieg ende ziel', in: [IN, text('text', 'Text', '')], out: [], run: (r) => { rulesOf(r.w).finish(true, r.text('text'), owner(r)); } },
  { type: 'g_lose', title: 'Verloren', group: 'game', hint: 'Beendet das Spiel ohne Erfolg und zeigt das Fenster dafür', words: 'niederlage ende game over', in: [IN, text('text', 'Text', '')], out: [], run: (r) => { rulesOf(r.w).finish(false, r.text('text'), owner(r)); } },
  { type: 'g_again', title: 'Neu beginnen', group: 'game', hint: 'Setzt das Spielfeld oder das ganze Spiel zurück. Gespeicherte Werte bleiben.', words: 'neustart restart', in: [IN, pick('how', '', 'level', [['level', 'dieses Spielfeld'], ['game', 'das ganze Spiel']])], out: [], run: (r) => { rulesOf(r.w).restart(r.text('how') as 'level'); } },
  { type: 'g_fight', title: 'Kampf erlauben', group: 'game', hint: 'Aus: Figuren schlagen und schießen nicht mehr', words: 'angriff frieden waffen', in: [IN, yes('on', 'erlaubt')], out: [OUT], run: (r) => { rulesOf(r.w).fight(r.bool('on')); return 'out'; } },
  { type: 'g_menu', title: 'Eigenes Fenster öffnen oder schließen', group: 'show', hint: 'Zeigt ein eigenes Fenster der Oberfläche', words: 'menü dialog anzeige', in: [IN, text('name', 'Fenster', '', { list: 'menus', need: 'Hier fehlt die Angabe, welches Fenster.' }), pick('how', '', 'open', [['open', 'öffnen'], ['close', 'schließen']])], out: [OUT], run: (r) => { rulesOf(r.w).menu(r.text('name'), r.text('how') !== 'close', owner(r)); return 'out'; } },
  { type: 'g_value', title: 'Wert des Spiels', group: 'value', hint: 'Punkte, Leben, Zeit, Runde oder ein eigener Wert', words: 'punkte leben lesen', in: [VALUE('')], out: [{ id: 'v', label: 'Wert', type: 'any' }], value: (r) => rulesOf(r.w).get(r.text('name'), owner(r)) },
] satisfies NodeDef[]).map(said);
/** Auswahl aus dem Projekt; der Editor bietet sie an, die Prüfung verlangt, dass es den Eintrag gibt */
export const GAME_LISTS: ListDef[] = [
  { id: 'values', foreign: true, items: ({ sections }) => [...Object.entries(BUILT_IN).map(([id, name]) => ({ id, name })), ...((sections.game as GameData | undefined)?.values ?? []).map((v) => ({ id: v.name, name: v.label, group: 'Eigene Werte' }))] },
  { id: 'actions', foreign: true, items: ({ sections }) => ((sections.controls as ControlsData | undefined)?.actions ?? []).map((a) => ({ id: a.id, name: a.name })) },
  { id: 'menus', foreign: true, items: ({ sections }) => ((sections.menus as MenusData | undefined)?.menus ?? []).map((m) => ({ id: m.id, name: m.name })) },
  { id: 'buttons', foreign: true, items: ({ sections }) => { const m = sections.menus as MenusData | undefined; return m ? buttonsOf(m) : []; } },
];
export default { order: 30, groups: { game: 'Spielregeln' }, nodes: GAME_NODES, lists: GAME_LISTS } satisfies NodePack;
