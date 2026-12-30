/** Kartenhelfer des Editors: wie im Spiel, aber ohne eingespielten Inhalt. Den bringt das Projekt mit. */
import '../../app/chartsWork';
import quests from '../../pack/sim/quests';
import regions from '../../pack/sim/regions';
import { shape as questShape } from '../../pack/shape/quests';
import { shape as regionShape } from '../../pack/shape/regions';

/** Eigene Gebiete und Aufträge des offenen Projekts bestimmen die Karte mit; der Editor schickt sie vor dem ersten Auftrag (./boot). */
const port = self as unknown as { onmessage: ((e: MessageEvent) => void) | null }, work = port.onmessage, land = regions.mount(), tasks = quests.mount();
port.onmessage = (e) => { const d = e.data as { regions?: unknown; quests?: unknown }; if (!d || !('regions' in d)) { work?.(e); return; } land.set(regionShape.check(d.regions), null); tasks.set(questShape.check(d.quests), null); };
