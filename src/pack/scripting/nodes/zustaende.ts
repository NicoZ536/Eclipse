/** Zustandsautomaten: Ereignisse und Bausteine rund um den laufenden Zustand. Den Wechsel selbst rechnet ../run (`turnMachines`). */
import { CAUSER, gives, IN, type NodeDef, type NodePack, OUT, type Port, text } from '../kit';

/** `automat/zustand` */ const STATE: Port = text('state', 'Zustand', '', { list: 'states', need: 'Hier fehlt die Angabe, welcher Zustand gemeint ist.' });
const split = (v: string): [string, string] => { const i = v.indexOf('/'); return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + 1)]; };
const now = (v: string, s: { s: string } | undefined) => !!s && s.s === split(v)[1];

const nodes: NodeDef[] = [
  { type: 'state_in', title: 'Zustand beginnt', group: 'event', hint: 'Der Automat wechselt in diesen Zustand, auch gleich zu Beginn', words: 'automat state machine phase', in: [STATE], out: [OUT, CAUSER], when: () => [], say: 'Wenn {state} beginnt', example: 'Wache: Beim Wechsel zu „Alarm“ läutet die Glocke.' },
  { type: 'state_out', title: 'Zustand endet', group: 'event', hint: 'Der Automat verlässt diesen Zustand', words: 'automat state machine phase', in: [STATE], out: [OUT, CAUSER], when: () => [], say: 'Wenn {state} endet' },
  { type: 'state_set', title: 'Zustand wechseln', group: 'flow', hint: 'Bringt den Automaten im nächsten Schritt in diesen Zustand, auch ohne passenden Übergang', words: 'automat state machine phase setzen', in: [IN, STATE], out: [OUT], say: 'Wechsle zu {state}',
    run: (r) => { const [m, s] = split(r.text('state')); r.setState(m, s); return 'out'; } },
  { type: 'state_is', title: 'Ist im Zustand?', group: 'logic', hint: 'Wahr, solange der Automat in diesem Zustand ist', words: 'automat state machine phase', in: [STATE], out: [gives('v', 'ja', 'bool')], say: '{state} gilt gerade', value: (r) => now(r.text('state'), r.stateOf(split(r.text('state'))[0])) },
  { type: 'state_time', title: 'Zeit im Zustand', group: 'value', hint: 'Sekunden, seit der Automat in seinem jetzigen Zustand ist', words: 'automat state machine dauer', in: [text('machine', 'Automat', '', { list: 'machines', need: 'Hier fehlt die Angabe, welcher Automat gemeint ist.' })], out: [gives('v', 'Sekunden', 'number')], value: (r) => { const s = r.stateOf(r.text('machine')); return s ? r.w.state.time - s.t : 0; } },
];
export default { order: 11, nodes } satisfies NodePack;
