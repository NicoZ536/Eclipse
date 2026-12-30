/** Welt und Objekte: Türen, Dinge, Auslöser, Ende des Laufs. */
import { fireSpawn, fireTrigger, setLock } from '../../sim/scene/play';
import { stageOf } from '../../sim/scene/place';
import { refOfUse } from '../../sim/scene/things';
import { IN, type NodeDef, type NodePack, OUT, pick, type Run, text } from '../kit';
import { gateOf, sceneThing, thingOf } from '../refs';

/** Öffnet oder schließt. Hängt ein Schloss aus dem Szenen-Editor daran, bewegt es sich über dieses: So gehen auch Truhen, Schalter und Geheimwände auf. */
const setGate = (r: Run, how: string) => { for (const x of r.objects('gate')) { const t = thingOf(r.w, x), own = t && refOfUse(r.w, t.id); if (t) { if (own) setLock(r.w, own, how === 'toggle' ? !t.data.sealed : how === 'close'); continue; } const g = gateOf(r.w, x); if (!g) continue; const closed = how === 'toggle' ? !g.closed : how === 'close'; if (g.closed === closed) continue; const n = r.w.state.gates.indexOf(g), named = [...stageOf(r.w.map).gates].find(([, i]) => i === n)?.[0]; if (named) setLock(r.w, named, closed); else { g.closed = closed; r.w.emit({ type: 'gate', gateId: g.id, closed }); } } };
const nodes: NodeDef[] = [
  { type: 'gate', title: 'Tür öffnen oder schließen', group: 'world', hint: 'Bewegt ein Tor. Schließt auch Truhen und Schalter auf, die der Szenen-Editor verriegelt hat.', words: 'tor tür öffnen aufmachen schließen schloss truhe', in: [IN, { id: 'gate', label: 'Tor', type: 'object', value: 'near_gate' }, pick('how', '', 'open', [['open', 'öffnen'], ['close', 'schließen'], ['toggle', 'umschalten']])], out: [OUT], run: (r) => { setGate(r, r.text('how')); return 'out'; } },
  { type: 'thing', title: 'Objekt ändern', group: 'world', hint: 'Schaltet ein Ding frei, verbraucht es oder gibt ihm einen neuen Text', words: 'schalter truhe sperren freigeben', in: [IN, { id: 'thing', label: 'Objekt', type: 'object', value: 'near_thing' }, pick('state', 'Zustand', '0', [['0', 'bereit'], ['1', 'aktiv'], ['2', 'verbraucht']]), text('prompt', 'Text', '', { hint: 'leer = unverändert' })], out: [OUT], run: (r) => { for (const x of r.objects('thing')) { const t = thingOf(r.w, x); if (!t) continue; t.state = Number(r.text('state')); if (r.text('prompt')) t.prompt = r.text('prompt'); } return 'out'; } },
  { type: 'scene', title: 'Auslöser oder Spawnpunkt starten', group: 'world', hint: 'Startet etwas aus dem Szenen-Editor, als wäre seine Bedingung erfüllt', words: 'trigger welle gegner szene', in: [IN, text('what', 'Was', '', { list: 'scenes' })], out: [OUT], run: (r) => { const t = sceneThing(r.w, r.text('what')); if (t?.kind === 'spawn') fireSpawn(r.w, t.id); else if (t?.kind === 'trigger') fireTrigger(r.w, t.id); return 'out'; } },
  { type: 'end', title: 'Lauf beenden', group: 'world', hint: 'Beendet die Expedition mit Sieg oder Niederlage', words: 'gewinnen verlieren sieg', in: [IN, pick('how', '', 'won', [['won', 'Sieg'], ['lost', 'Niederlage']])], out: [], run: (r) => { r.w.endRun(r.text('how') === 'won'); } },
];
export default { order: 6, nodes } satisfies NodePack;
