/**
 * Weg nach vorn: Etwas versperrt ihn. Löst die Sperre und haltet durch, bis sie nachgibt: Brücke fällt, Mauer bricht, Gitter öffnet sich.
 * Aussehen der Sperre über `look` des Gebiets oder `mode` (Bauart des Tors, z. B. 'bridge', 'wall', 'trunk').
 */
import type { PropKind } from '../../../contracts/ids';
import type { Gate } from '../../../contracts/sim';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, openWay, thingsOf } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { battle, running, say, troops } from './kit';

/** So lange knarrt es, bis es nachgibt, s */ const CREAK = 24;
const WORD: Partial<Record<Gate['look'], [prompt: string, line: string, done: string]>> = { bridge: ['Seil lösen', 'Haltet durch, bis die Brücke fällt', 'Die Brücke ist unten. Weiter!'], wall: ['Mauer lockern', 'Haltet durch, bis die Mauer bricht', 'Die Mauer ist eingestürzt. Weiter!'], trunk: ['Stamm lösen', 'Haltet durch, bis der Stamm nachgibt', 'Der Weg ist frei. Weiter!'], fire: ['Feuer eindämmen', 'Haltet durch, bis das Feuer erlischt', 'Das Feuer ist aus. Weiter!'], veil: ['Schleier brechen', 'Haltet durch, bis der Schleier reißt', 'Der Schleier ist gerissen. Weiter!'] };
const ELSE: [string, string, string] = ['Sperre lösen', 'Haltet durch, bis der Weg aufgeht', 'Der Weg ist frei. Weiter!'];
/** Was man dafür anfasst, passend zum Knopf: das Seil am Poller, lose Steine, den Kristall, der den Schleier hält. Gitter hängen an der Kette */ const THING: Partial<Record<Gate['look'], PropKind>> = { bridge: 'mooring', trunk: 'mooring', wall: 'blocks', veil: 'crystal_violet' };
const words = (b: { opts: { mode?: string }; looks: { way: Gate['look'] } }) => WORD[(b.opts.mode as Gate['look']) ?? b.looks.way] ?? ELSE;
addBeat('bridge', {
  way: (p) => (p.opts.mode as Gate['look']) ?? p.looks.way, call: 'Der Weg ist versperrt. Löst die Sperre!',
  place(p) { if (p.hunt) return; const [at] = spots(p, 1, { from: 0.45, to: 0.7, mark: 3.5 }); beatThing(p, 'rope', at ?? p.s.w(3.5, 3), { look: p.opts.look ?? THING[(p.opts.mode as Gate['look']) ?? p.looks.way] ?? 'chain_pillar', prompt: p.opts.prompt ?? words(p)[0], hold: 1.6, body: true, radius: 1.2, ...(p.opts.look === 'gearwork' ? { like: 'barrel' as const, data: { hand: true } } /* gekurbelt wird an einer Handkurbel, nicht am ganzen Räderwerk */ : { scale: 0.8 }) }); },
  start(w, b) { if (b.quarry) for (const i of thingsOf(w, b, 'way')) { openWay(w, i); fx(w, i, 'wall_crumble', 'physical', 3); } },
  update(w, b) {
    if (b.quarry) return; if (!thingsOf(w, b, 'rope').length) { endBeat(w, b); return; } if (b.mem.at === undefined) return; const left = b.mem.at + CREAK - b.t, way = thingsOf(w, b, 'way')[0] ?? thingsOf(w, b, 'rope')[0]!;
    if (left > 0) { if (Math.floor(left / 6) !== b.mem.beat) { b.mem.beat = Math.floor(left / 6); w.emit({ type: 'shake', x: way.x, z: way.z, power: 0.25 }); fx(w, way, 'chain_strain', 'physical', 2); } return; }
    if (!b.mem.fell) { b.mem.fell = true; if (way.data.gate !== undefined) openWay(w, way); w.emit({ type: 'shake', x: way.x, z: way.z, power: 0.9 }); fx(w, way, 'wall_crumble', 'physical', 4); say(w, words(b)[2], 'good'); } if (!running(w, b)) endBeat(w, b);
  },
  can: (_w, b) => b.mem.at === undefined,
  use(w, b, i) { b.mem.at = b.t; i.prompt = ''; i.state = 1; fx(w, i, 'crank_turn', 'physical', 1.6); battle(w, b, troops(w, b, 0.8, 0.7)); },
  aim(w, b) { if (b.quarry) return null; const way = thingsOf(w, b, 'way')[0]; return b.mem.at === undefined ? { text: b.opts.line ?? 'Löst die Sperre', at: thingsOf(w, b, 'rope')[0] } : b.mem.fell ? { text: 'Besiegt die Übrigen', at: b.room } : { text: `${words(b)[1]} · ${Math.max(0, Math.ceil(b.mem.at + CREAK - b.t))} s`, at: way ?? b.room }; },
});
