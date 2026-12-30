/**
 * Bausteine des Spielrahmens: Werte (Punkte, Leben, Zeit, Runde, eigene), Aktionen der Steuerung, Fenster und Knöpfe, Gewinnen, Verlieren, Neustart.
 * Sie laufen in Eclipse (src/pack/sim/game.ts) und in jedem eigenen Spiel (src/pack/game) gleich. Beide liefern nur `Rules`; hier steht nichts, was ein bestimmtes Spiel voraussetzt.
 */
import type { World } from '../../../sim/World';
import type { ScriptValue } from '../../shape/scripts';
import type { Ref } from '../refs';
import { CAUSER, type EventCtx, type Hit, IN, type NodeDef, OUT, type Run, any, num, pick, text, toNumber, yes } from './base';

/** Was ein Spiel den Regelbausteinen anbietet */
export interface Rules {
  get(name: string): ScriptValue; set(name: string, v: ScriptValue, by?: number): void; finish(won: boolean, text: string): void; menu(id: string, open: boolean, by?: number): void;
  /** Uhr: 1 zählt hoch, −1 herunter, 0 steht */ clock(way: -1 | 0 | 1): void; /** nächste Runde */ round(): void; restart(how: 'level' | 'game'): void; /** Dürfen Figuren schlagen und schießen? */ fight(on: boolean): void;
}
/** Eclipse trägt hier ein, woher seine Welten ihre Regeln haben; eine eigene Welt bringt sie selbst mit. */
export const RULES: { of(w: World): Rules | null } = { of: () => null };
export function rulesOf(w: World): Rules { const r = (w as { rules?: Rules }).rules ?? RULES.of(w); if (!r) throw new Error('Hier gibt es keine Spielregeln.'); return r; }

interface Told { type: string; what?: string; name?: string; actorId?: number; v?: number; text?: string }
const told = (c: EventCtx, ...what: string[]): Told[] => (c.events as readonly Told[]).filter((e) => e.type === 'script' && what.includes(e.what ?? ''));
const by = (e: Told): Ref => (e.actorId ? `a:${e.actorId}` : ''), owner = (r: Run) => (r.by.startsWith('a:') ? Number(r.by.slice(2)) : 0);
const VALUE = (label = 'Wert', value = 'punkte') => text('name', label, value, { list: 'values' });
const OPS = [['ge', '≥ erreicht'], ['le', '≤ gefallen auf'], ['eq', '= genau']] as const;
export const holds = (a: ScriptValue, op: string, b: number): boolean => { const x = toNumber(a); return op === 'le' ? x <= b : op === 'eq' ? x === b : x >= b; };

export const GAME_NODES: NodeDef[] = [
  { type: 'action', title: 'Aktion gedrückt', group: 'event', quiet: true, hint: 'Ein Spieler löst eine Aktion der Steuerung aus: Taste, Maus, Gamepad oder Fingertaste', words: 'taste knopf eingabe drücken steuerung', in: [text('name', 'Aktion', '', { list: 'actions' }), pick('when', 'Wann', 'down', [['down', 'beim Drücken'], ['up', 'beim Loslassen']])], out: [OUT, CAUSER], when: (c) => { const n = c.run.text('name'); return told(c, c.run.text('when') === 'up' ? 'los' : 'taste').filter((e) => e.name === n).map(by); } },
  { type: 'button', title: 'Knopf im Fenster', group: 'event', quiet: true, hint: 'Ein Spieler drückt einen Knopf eines eigenen Fensters', words: 'menü schaltfläche klick', in: [text('name', 'Knopf', '', { list: 'buttons' })], out: [OUT, CAUSER], when: (c) => { const n = c.run.text('name'); return told(c, 'knopf').filter((e) => e.name === n).map(by); } },
  { type: 'reached', title: 'Wert erreicht', group: 'event', hint: 'Einmal, sobald ein Wert die Grenze erreicht; wieder, wenn er dazwischen darunter war', words: 'punkte leben zeit ziel grenze', in: [VALUE(), pick('op', '', 'ge', OPS), num('n', 'Grenze', 10)], out: [OUT, CAUSER], when: (c) => { const now = holds(rulesOf(c.w).get(c.run.text('name')), c.run.text('op'), c.run.num('n')), was = c.mem.was; c.mem.was = now; return now && was === false ? [''] : []; } },
  { type: 'round', title: 'Runde beginnt', group: 'event', quiet: true, hint: 'Eine neue Runde fängt an', words: 'welle durchgang', in: [], out: [OUT, { id: 'n', label: 'Nummer', type: 'number' }], when: (c) => told(c, 'runde').map((e): Hit => ({ by: '', out: { n: e.v ?? 0 } })) },
  { type: 'ended', title: 'Spiel zu Ende', group: 'event', quiet: true, hint: 'Das Spiel ist gewonnen oder verloren', words: 'sieg niederlage schluss', in: [pick('how', 'Wann', '', [['', 'immer'], ['won', 'gewonnen'], ['lost', 'verloren']])], out: [OUT], when: (c) => { const h = c.run.text('how'); return told(c, 'ende').filter((e) => !h || e.name === h).map(() => ''); } },

  { type: 'change', title: 'Wert ändern', group: 'game', hint: 'Zählt zu Punkten, Leben, Zeit oder einem eigenen Wert dazu; mit Minus zieht es ab', words: 'punkte leben geld plus minus addieren', in: [IN, VALUE(), num('by', 'um', 1)], out: [OUT, { id: 'v', label: 'neuer Wert', type: 'number' }], run: (r) => { const g = rulesOf(r.w), n = r.text('name'), v = toNumber(g.get(n)) + r.num('by'); g.set(n, v, owner(r)); r.out('v', v); return 'out'; } },
  { type: 'put', title: 'Wert setzen', group: 'game', hint: 'Schreibt einen Wert des Spiels', words: 'punkte leben zeit eigener speichern', in: [IN, VALUE(), any('v', 'auf', 0)], out: [OUT], run: (r) => { const v = r.raw('v'); rulesOf(r.w).set(r.text('name'), Array.isArray(v) ? v.length : v, owner(r)); return 'out'; } },
  { type: 'best', title: 'Bestwert merken', group: 'game', hint: 'Schreibt den Wert nur, wenn er besser ist als der bisherige', words: 'highscore rekord', in: [IN, VALUE('Neuer Wert'), text('to', 'Bestwert', '', { list: 'values' }), yes('low', 'kleiner ist besser')], out: [{ ...OUT, label: 'Rekord' }, { id: 'no', label: 'kein Rekord', type: 'flow' }], run: (r) => { const g = rulesOf(r.w), v = toNumber(g.get(r.text('name'))), old = toNumber(g.get(r.text('to'))), better = r.bool('low') ? old === 0 || v < old : v > old; if (better) g.set(r.text('to'), v); return better ? 'out' : 'no'; } },
  { type: 'clock', title: 'Uhr stellen', group: 'game', hint: 'Startet, stellt oder hält den Wert „Zeit“ an', words: 'zeit countdown stoppuhr', in: [IN, pick('way', '', '-1', [['-1', 'herunter zählen'], ['1', 'hoch zählen'], ['0', 'anhalten']]), num('from', 'ab', 60, { min: -1, max: 36000, step: 1, unit: 's', hint: '−1 = weiter wie sie steht' })], out: [OUT], run: (r) => { const g = rulesOf(r.w), f = r.num('from'); if (f >= 0 && r.text('way') !== '0') g.set('zeit', f); g.clock(Number(r.text('way')) as 0); return 'out'; } },
  { type: 'next_round', title: 'Nächste Runde', group: 'game', hint: 'Zählt die Runde weiter und meldet „Runde beginnt“', words: 'welle durchgang', in: [IN], out: [OUT], run: (r) => { rulesOf(r.w).round(); return 'out'; } },
  { type: 'win', title: 'Gewonnen', group: 'game', hint: 'Beendet das Spiel mit Erfolg und zeigt das Fenster dafür', words: 'sieg ende ziel', in: [IN, text('text', 'Text', '')], out: [], run: (r) => { rulesOf(r.w).finish(true, r.text('text')); } },
  { type: 'lose', title: 'Verloren', group: 'game', hint: 'Beendet das Spiel ohne Erfolg und zeigt das Fenster dafür', words: 'niederlage ende game over', in: [IN, text('text', 'Text', '')], out: [], run: (r) => { rulesOf(r.w).finish(false, r.text('text')); } },
  { type: 'again', title: 'Neu beginnen', group: 'game', hint: 'Setzt das Spielfeld oder das ganze Spiel zurück. Gespeicherte Werte bleiben.', words: 'neustart restart', in: [IN, pick('how', '', 'level', [['level', 'dieses Spielfeld'], ['game', 'das ganze Spiel']])], out: [], run: (r) => { rulesOf(r.w).restart(r.text('how') as 'level'); } },
  { type: 'fight', title: 'Kampf erlauben', group: 'game', hint: 'Aus: Figuren schlagen und schießen nicht mehr', words: 'angriff frieden waffen', in: [IN, yes('on', 'erlaubt')], out: [OUT], run: (r) => { rulesOf(r.w).fight(r.bool('on')); return 'out'; } },
  { type: 'menu', title: 'Fenster öffnen oder schließen', group: 'show', hint: 'Zeigt ein eigenes Fenster der Oberfläche', words: 'menü dialog anzeige', in: [IN, text('name', 'Fenster', '', { list: 'menus' }), pick('how', '', 'open', [['open', 'öffnen'], ['close', 'schließen']])], out: [OUT], run: (r) => { rulesOf(r.w).menu(r.text('name'), r.text('how') !== 'close', owner(r)); return 'out'; } },
  { type: 'value', title: 'Wert des Spiels', group: 'value', hint: 'Punkte, Leben, Zeit, Runde oder ein eigener Wert', words: 'punkte leben lesen', in: [VALUE('')], out: [{ id: 'v', label: 'Wert', type: 'any' }], value: (r) => rulesOf(r.w).get(r.text('name')) },
];
