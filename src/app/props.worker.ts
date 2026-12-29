/** Helfer von `props.ts`: baut die Requisiten einer fertigen Karte und verschickt sie in Paketen. Die Karte kommt vom Kartenhelfer, der Kartenbau selbst ist hier nicht dabei. */
import { buildPropsOf } from '../render/environment/propsOf';
import { PropsPacker } from '../render/props/pack';
import { plansFor, wholePlans } from '../render/props/plans';
import '../sim/world/gen/outlineData'; // Die Ränder weichen den Umrissen der Modelle aus
import { unpackMap } from './mapPack';
import type { PropsJob, PropsNote } from './props';

/** Modelle je Paket */ const PARCEL = 24;
const port = self as unknown as { onmessage: ((e: MessageEvent<PropsJob>) => void) | null; postMessage(m: unknown, hand?: ArrayBuffer[]): void };
async function build({ map: pack, q }: PropsJob): Promise<void> {
  const map = unpackMap(pack), packer = new PropsPacker(), send = (note: PropsNote) => { const { props, buffers } = packer.next(); port.postMessage(note); port.postMessage(props, buffers); };
  let n = 0; if (await wholePlans(plansFor(map))) buildPropsOf(map, q, () => { if (++n % PARCEL === 0) send('teil'); }); send('schluss'); // Kommt ein Bauplan nicht, baut die Seite selbst
}
port.onmessage = ({ data }) => void build(data).catch((e: unknown) => { setTimeout(() => { throw e; }); }); // als Fehler des Helfers melden, ein bloß abgelehntes Versprechen käme dort nie an
