/** Helfer von `charts.ts`: erzeugt eine Karte samt Wegenetz abseits des Hauptfadens. Kein Zugriff auf Seite oder Grafik. */
import type { MapSpec } from '../contracts/sim';
import { chart } from './chart';

const port = self as unknown as { onmessage: ((e: MessageEvent<MapSpec>) => void) | null; postMessage(m: unknown): void };
port.onmessage = (e) => port.postMessage(chart(e.data));
