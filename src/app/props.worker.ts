/** Helfer von `props.ts`: baut die Requisiten einer Karte und übergibt ihre Felder ohne Kopie. */
import { buildPropsOf } from '../render/environment/propsOf';
import { packProps } from '../render/props/pack';
import type { PropsJob } from './props';

const port = self as unknown as { onmessage: ((e: MessageEvent<PropsJob>) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
port.onmessage = ({ data: { map, q } }) => { buildPropsOf(map, q); const { props, buffers } = packProps(); port.postMessage(props, buffers); };
