/** Vorlagen für Skripte: reine Daten, auf die Stelle zugeschnitten, an der der Spieler gerade steht. */
import type { Script, ScriptNode, ScriptPlace, ScriptValue } from '../../../pack/shape/scripts';

/** Umgebung, in die eine Vorlage gesetzt wird */
export interface Around { x: number; z: number; region: string; seed: number; quest?: string; start: { x: number; z: number }; arena?: { x: number; z: number } | null }
/** So nah am Startplatz oder an der Bossarena richtet sich ein Ort nach ihr und passt damit auf jede Karte */ const REACH = 22;
/** Woran eine Stelle hängt. Karten werden bei jedem Aufbruch neu gewürfelt: Eine feste Stelle (`map`) gibt es im normalen Spiel nur in der Zuflucht wieder. */
export function baseAt(a: Around, x: number, z: number): ScriptPlace['base'] { if (a.region === 'hub') return 'map'; const near = (p: { x: number; z: number } | null | undefined) => !!p && Math.hypot(x - p.x, z - p.z) <= REACH; return near(a.start) ? 'start' : near(a.arena) ? 'boss' : 'map'; }
export const originOf = (a: Around, b: ScriptPlace['base']): { x: number; z: number } => (b === 'start' ? a.start : b === 'boss' && a.arena ? a.arena : { x: 0, z: 0 });
/** Geltungsbereich zu festen Stellen: nur diese Karte. Die Zuflucht ist immer dieselbe. */
export const onlyHere = (a: Around): Script['scope'] => (a.region === 'hub' ? { region: 'hub' } : { region: a.region, seed: a.seed, ...(a.quest ? { quest: a.quest } : {}) });
export interface Template { id: string; title: string; text: string; icon: string; make(a: Around | null): Script }
let nr = 0;
/** Kennung, die in einem Skript und im Projekt nicht noch einmal vorkommt */
export const newId = (kind: string) => `${kind}${Date.now().toString(36)}${(nr++ % 1296).toString(36).padStart(2, '0')}`;
type Row = [type: string, values?: Record<string, ScriptValue>, at?: [number, number]];
/** Spaltenabstand: Der breiteste Baustein misst 328, dazu Platz für die Leitungen. Angegeben sind Stellen im Raster von 260. */ const COLUMN = 360;
const build = (name: string, a: Around | null, exact: boolean, rows: Row[], wires: string[], more: Partial<Script> = {}): Script => {
  const ids = rows.map(() => newId('n')); return {
    id: newId('s'), name, on: true, scope: !a ? {} : exact && baseAt(a, a.x, a.z) === 'map' ? onlyHere(a) : { region: a.region }, vars: [], places: [], frames: [], ...more,
    nodes: rows.map(([type, values, at], i): ScriptNode => ({ id: ids[i]!, type, x: at ? Math.round(40 + ((at[0] - 40) / 260) * COLUMN) : 40 + i * COLUMN, y: at?.[1] ?? 60, ...(values ? { values } : {}) })), wires: wires.map((w) => { const [x, y] = w.split('>'), [n, ap] = x!.split('.'), [m, bp] = y!.split('.'); return { a: ids[Number(n)]!, ap: ap!, b: ids[Number(m)]!, bp: bp! }; }),
  };
};
/** Stelle der Welt, bezogen auf `base` */ export const at = (a: Around, x: number, z: number, base = baseAt(a, x, z)): Pick<ScriptPlace, 'base' | 'x' | 'z'> => { const o = originOf(a, base); return { base, x: Math.round((x - o.x) * 100) / 100, z: Math.round((z - o.z) * 100) / 100 }; };
const place = (id: string, kind: ScriptPlace['kind'], name: string, a: Around | null, dx: number, dz: number, more: Partial<ScriptPlace> = {}): ScriptPlace => (a ? { id, name, kind, ...at(a, a.x + dx, a.z + dz, baseAt(a, a.x, a.z)), ...more } : { id, name, kind, base: 'start', x: dx, z: dz, ...more });

export const TEMPLATES: readonly Template[] = [
  { id: 'empty', title: 'Leeres Skript', text: 'Beginnt mit „Spielstart“', icon: 'plus', make: (a) => build('Neues Skript', a, false, [['start']], []) },
  { id: 'door', title: 'Trigger öffnet Tür', text: 'Trigger betreten → Animation → Klang → Tür öffnen', icon: 'trigger', make: (a) => build('Trigger öffnet Tür', a, true, [['enter', { zone: 'place:zone', once: true }], ['anim', { who: 'trigger', clip: 'interact', s: 0.8 }], ['sound', { name: 'lever', at: 'place:tor' }], ['gate', { gate: 'place:tor', how: 'open' }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in'], { places: [place('zone', 'zone', 'Trigger', a, 3, 0, { r: 1.8 }), place('tor', 'gate', 'Tür', a, 7, 0, { len: 4, rot: 90, look: 'portcullis' })] }) },
  { id: 'ambush', title: 'Hinterhalt mit Belohnung', text: 'Zone betreten, Gegner erscheinen, danach eine Truhe', icon: 'enemy', make: (a) => build('Hinterhalt', a, true, [['enter', { zone: 'place:zone', once: true }], ['hint', { text: 'Hinterhalt!', tone: 'bad' }], ['spawn', { foe: 'lost', n: 3, at: 'place:zone', spread: 4 }], ['alive', undefined, [820, 240]], ['not', undefined, [1050, 240]], ['wait', { max: 300 }], ['chest', { at: 'place:zone', tier: '2' }]], ['0.out>1.in', '1.out>2.in', '2.out>5.in', '2.made>3.who', '3.v>4.a', '4.v>5.cond', '5.out>6.in'], { places: [place('zone', 'zone', 'Hinterhalt', a, 4, 0, { r: 3 })] }) },
  { id: 'lever', title: 'Schalter mit Frage', text: 'Schrein benutzen, Antwort wählen, Segen oder Gegner', icon: 'gameplay', make: (a) => build('Schalter mit Frage', a, true, [['used', { thing: 'place:schalter' }], ['say', { title: 'Der alte Schrein', text: 'Willst du dein Glück versuchen?', a: 'Ja', b: 'Lieber nicht' }], ['chance', { p: 60 }, [560, 40]], ['boon', undefined, [820, 0]], ['spawn', { foe: 'lost', n: 2, at: 'place:schalter', spread: 3 }, [820, 180]], ['thing', { thing: 'place:schalter', state: '2' }, [560, 260]]], ['0.out>1.in', '1.a>2.in', '1.a>5.in', '2.yes>3.in', '2.no>4.in'], { places: [place('schalter', 'switch', 'Schrein', a, 3, 0, { r: 1, look: 'shrine', prompt: 'Den Schrein berühren' })] }) },
  { id: 'waves', title: 'Wellen mit Zähler', text: 'Alle paar Sekunden mehr Gegner, mitgezählt in einer Variable', icon: 'reload', make: (a) => build('Wellen', a, false, [['timer', { after: 15, repeat: true }], ['addvar', { name: 'welle', by: 1 }], ['compare', { op: 'le', b: 5 }, [560, 260]], ['if'], ['spawn', { foe: 'lost', at: 'players', spread: 7 }], ['join', { a: 'Welle ' }, [820, 280]], ['hint', { tone: 'epic' }]], ['0.out>1.in', '1.out>3.in', '1.v>2.a', '2.v>3.cond', '3.yes>4.in', '1.v>4.n', '4.out>6.in', '1.v>5.b', '5.v>6.text'], { vars: [{ name: 'welle', type: 'number', value: 0 }] }) },
  { id: 'rescue', title: 'Notfallheilung', text: 'Fällt das Leben unter 30 %, hilft ein Heilzauber, höchstens einmal je Minute', icon: 'effect', make: (a) => build('Notfallheilung', a, false, [['low', { who: 'players', share: 30 }], ['cooldown', { s: 60 }], ['fx', { fx: 'shrine_bless', element: 'spirit' }], ['heal', { amount: 40, share: true }]], ['0.out>1.in', '1.out>2.in', '2.out>3.in']) },
  { id: 'boss', title: 'Bosskampf inszenieren', text: 'Auftritt mit Kameraschwenk und Beben, zur zweiten Phase Verstärkung', icon: 'camera', make: (a) => build('Bosskampf', a, false, [['boss', { what: 'intro' }], ['camera', { at: 'boss', s: 3 }], ['shake', { at: 'boss', power: 0.8 }], ['boss', { what: 'phase' }, [40, 280]], ['spawn', { foe: 'lost', n: 3, at: 'boss', spread: 6 }, [300, 280]], ['bark', { who: 'boss', text: 'Zu mir!' }, [560, 280]]], ['0.out>1.in', '1.out>2.in', '3.out>4.in', '4.out>5.in']) },
];
