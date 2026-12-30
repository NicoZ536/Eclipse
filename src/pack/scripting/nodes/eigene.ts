/** Eigene Funktionen, Lebenslauf eines Exemplars und Ereignisse zwischen Blaupausen. Wie Aufrufe laufen, regelt ../run; hier stehen nur ihre Anschlüsse. */
import type { FnPort } from '../../shape/scripts';
import { any, CAUSER, flow, gives, IN, type NodeDef, type NodePack, OUT, type Port, text, who } from '../kit';

/** Vorgabe für einen Eingang ohne eigene */
const BLANK: Partial<Record<FnPort['type'], Port['value']>> = { number: 0, bool: false, color: '#f2c766', object: 'trigger', place: 'trigger' };
const input = (p: FnPort): Port => (p.type === 'flow' ? flow(p.id, p.name) : { id: p.id, label: p.name, type: p.type, value: p.value ?? BLANK[p.type] ?? '' });
const output = (p: FnPort): Port => gives(p.id, p.name, p.type);

const nodes: NodeDef[] = [
  { type: 'call', title: 'Eigene Funktion', group: 'own', hint: 'Ruft eine eigene Funktion auf', words: 'funktion baustein aufrufen makro', in: [IN], out: [OUT],
    ports: (n, { script, data }) => { const id = n.values?.fn, f = script.functions?.find((x) => x.id === id) ?? data.library?.find((x) => x.id === id); return f ? { in: [...(f.pure ? [] : [IN]), ...f.in.map(input)], out: [...(f.pure || f.out.some((p) => p.type === 'flow') ? [] : [OUT]), ...f.out.map(output)], title: f.name, ...(f.hint ? { hint: f.hint } : {}) } : { in: [IN], out: [OUT], title: 'Fehlende Funktion' }; }, run: () => undefined },
  { type: 'fn_in', title: 'Eingang der Funktion', group: 'own', hint: 'Hier beginnt die Funktion; rechts liegen ihre Eingänge an', in: [], out: [OUT], ports: (_n, { fn }) => ({ in: [], out: [...(fn?.pure ? [] : [OUT]), ...(fn?.in ?? []).map(output)] }), when: () => [] },
  { type: 'fn_out', title: 'Ergebnis der Funktion', group: 'own', hint: 'Hier endet die Funktion und gibt ihre Ergebnisse ab. Es darf mehrere davon geben.', in: [IN], out: [], ports: (_n, { fn }) => ({ in: [...(fn?.pure || fn?.out.some((p) => p.type === 'flow') ? [] : [IN]), ...(fn?.out ?? []).map(input)], out: [] }), run: () => undefined },

  { type: 'begin', title: 'Beginn', group: 'event', signal: true, hint: 'Einmal, wenn dieses Exemplar entsteht: beim Erscheinen des Gegners, beim Einsatz der Fähigkeit, beim Aufbruch', words: 'anfang entsteht erscheint begin play start', in: [], out: [OUT, CAUSER], say: 'Sobald es losgeht', example: 'Ein eigener Gegner ruft beim Erscheinen „Wer wagt es?“.' },
  { type: 'finish', title: 'Ende', group: 'event', signal: true, hint: 'Einmal, bevor dieses Exemplar verschwindet: Gegner gefallen, Objekt entfernt. Was danach noch wartet, entfällt.', words: 'zerstört stirbt entfernt aufräumen end play', in: [], out: [OUT, CAUSER], say: 'Bevor es verschwindet', example: 'Eine Laterne löscht beim Verschwinden ihr Licht.' },
  { type: 'custom', title: 'Eigenes Ereignis', group: 'event', hint: 'Läuft, wenn irgendeine Blaupause dieses Ereignis auslöst', words: 'signal nachricht empfangen', in: [text('name', 'Name', 'signal')], out: [OUT, CAUSER, gives('v', 'Wert', 'any')], when: () => [], say: 'Wenn das Ereignis {name} eintrifft', example: 'Der Schalter löst „licht_an“ aus, jede Laterne hört darauf.' },
  { type: 'raise', title: 'Ereignis auslösen', group: 'flow', hint: 'Startet alle „Eigenes Ereignis“ mit diesem Namen, auch in anderen Blaupausen', words: 'signal nachricht senden', in: [IN, text('name', 'Name', 'signal'), any('v', 'Wert', '')], out: [OUT], run: (r) => { r.raise(r.text('name'), { out: { v: r.raw('v') } }); return 'out'; }, say: 'Löse das Ereignis {name} aus' },
  { type: 'tell', title: 'Ereignis senden an', group: 'flow', hint: 'Löst ein eigenes Ereignis nur bei bestimmten Figuren, Dingen oder Exemplaren aus', words: 'signal nachricht senden schnittstelle interface', in: [IN, who('who', 'An wen', 'near_enemy'), text('name', 'Name', 'signal'), any('v', 'Wert', '')], out: [OUT], run: (r) => { r.raise(r.text('name'), { to: r.objects('who'), out: { v: r.raw('v') } }); return 'out'; }, say: 'Sende {name} an {who}' },
];
export default { order: 10, nodes } satisfies NodePack;
