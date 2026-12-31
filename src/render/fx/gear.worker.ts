/** Helfer von `gear.ts`: baut die Bodenstücke eines Gebiets samt Detailstufen. Die Modelldateien holt er selbst, meist aus dem Zwischenspeicher des Browsers. */
import { buffersOf, pack } from '../geo/packed';
import { stagedGeometry, stagePlan } from '../geo/stages';
import { whenImported } from '../imported';
import type { GearJob, GearNote } from './gear';
import { filesOf, pieceOf, seedOf } from './lootPieces';

const port = self as unknown as { onmessage: ((e: MessageEvent<GearJob>) => void) | null; postMessage(m: GearNote, hand?: ArrayBuffer[]): void };
port.onmessage = ({ data: { pieces, tier } }) => whenImported(pieces.flatMap((e) => filesOf(e.id)), () => {
  pieces.forEach((e, i) => { const g = pack(stagedGeometry(pieceOf(e, seedOf(i)), stagePlan(tier))); port.postMessage({ id: e.id, g }, buffersOf(g)); }); port.postMessage(null);
});
