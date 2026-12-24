/** Helfer von `props.ts`: erzeugt die Karte, baut ihre Requisiten und verschickt sie in Paketen. */
import '../data/events'; // wie im Kartenhelfer: sonst fehlen die Modelle der Ereignisse und entstehen erst beim Betreten
import '../data/quests'; // Aufträge setzen ihre Ziele beim Bau der Karte
import '../sim/world/prolog/things'; // der Prolog und die Gänge melden ebenfalls Ereignisse an
import '../sim/world/tunnel';
import { buildPropsOf } from '../render/environment/propsOf';
import { PropsPacker } from '../render/props/pack';
import { generateLevel } from '../sim/world/generator';
import type { PropsJob, PropsNote } from './props';

/** Modelle je Paket */ const PARCEL = 24;
const port = self as unknown as { onmessage: ((e: MessageEvent<PropsJob>) => void) | null; postMessage(m: unknown, hand?: ArrayBuffer[]): void };
port.onmessage = ({ data: { spec, q } }) => {
  const packer = new PropsPacker(), send = (note: PropsNote) => { const { props, buffers } = packer.next(); port.postMessage(note); port.postMessage(props, buffers); };
  let n = 0; buildPropsOf(generateLevel(spec), q, () => { if (++n % PARCEL === 0) send('teil'); }); send('schluss');
};
