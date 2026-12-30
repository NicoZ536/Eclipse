import type { Applier } from '../section';
import { type GearData, shape } from '../shape/gear';
import { lender, type OwnModel } from './forge/models';

/** Eigene Modelle für Gegenstände, in der Hand, am Körper und am Boden */
export default { shape, view: true, mount(host) { const lend = lender(host, 'items'); return { set(d) { const want = new Map<string, OwnModel>(); for (const [id, c] of Object.entries(d.items)) if (c.model) want.set(id, { ref: c.model }); lend(want); } }; } } satisfies Applier<GearData>;
