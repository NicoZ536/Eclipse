/**
 * Arbeit des Kartenhelfers (`charts.worker.ts` im Spiel, `editor/game/maps.worker.ts` im Editor): erzeugt eine Karte samt Wegenetz abseits des Hauptfadens. Kein Zugriff auf Seite oder Grafik.
 * Geladen ist zunächst nur der Kern des Kartenbaus; vor jeder Karte holt er, was sie braucht (./maps). Sind alle Teile da, antwortet er sofort.
 */
import type { MapSpec } from '../contracts/sim';
import '../data/events'; // Ereignisse und Händler verteilt der Bau der Karte: Fehlen sie hier, unterscheidet sie sich von der des Servers
import '../data/quests'; // Aufträge setzen ihre Ziele beim Bau der Karte
import type { ChartsAhead } from './charts';
import { chart } from './chart';
import { packMap } from './mapPack';
import { fetchParts, wholeParts } from './maps';

const port = self as unknown as { onmessage: ((e: MessageEvent<MapSpec | ChartsAhead>) => void) | null; postMessage(m: unknown, hand?: ArrayBuffer[]): void };
/** Zuerst die Karte als Speicherstück für den Requisitenhelfer, dann alles für den Hauptfaden: Das zweite bleibt dort bis zum Betreten verpackt. */
const answer = (spec: MapSpec) => { const c = chart(spec), pack = packMap(c.map); port.postMessage(pack, [pack]); port.postMessage(c); };
port.onmessage = ({ data }) => {
  if ('ahead' in data) { void Promise.allSettled(data.ahead.map(wholeParts)).then(() => port.postMessage('voraus')); return; }
  if (fetchParts(data)) return answer(data);
  wholeParts(data).then(() => answer(data)).catch((e: unknown) => { setTimeout(() => { throw e; }); }); // als Fehler des Helfers melden, ein bloß abgelehntes Versprechen käme dort nie an
};
