/** Helfer von `charts.ts`: erzeugt eine Karte samt Wegenetz abseits des Hauptfadens. Kein Zugriff auf Seite oder Grafik. */
import type { MapSpec } from '../contracts/sim';
import '../data/events'; // Ereignisse und Händler verteilt der Bau der Karte: Fehlen sie hier, unterscheidet sie sich von der des Servers
import '../data/quests'; // Aufträge setzen ihre Ziele beim Bau der Karte
import '../sim/world/prolog/things'; // der Prolog und die Gänge melden ebenfalls Ereignisse an
import '../sim/world/tunnel';
import { chart } from './chart';

const port = self as unknown as { onmessage: ((e: MessageEvent<MapSpec>) => void) | null; postMessage(m: unknown): void };
port.onmessage = (e) => port.postMessage(chart(e.data));
