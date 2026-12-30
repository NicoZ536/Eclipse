import { lendBoss } from '../../audio/standIns';
import type { Applier } from '../section';
import { type CreaturesData, shape } from '../shape/creatures';
import { lender, type OwnModel } from './forge/models';
import { cuesOf } from './cue/cues';

/** Ansagen aus den Abläufen eigener Gegner, dazu ihre eigenen Modelle */
export default { shape, view: true, mount(host) { const lend = lender(host, 'figures'); return { set(data) { const all = [...Object.entries(data.made), ...Object.entries(data.changed)]; for (const [id, c] of all) if (c.boss && id.startsWith('x_')) lendBoss(id, c.boss.like ?? 'fallen_guardian'); cuesOf(host).want('creatures', all.some(([, c]) => c.flow)); lend(new Map(all.flatMap(([id, c]): [string, OwnModel][] => (c.model ? [[id, { ref: c.model, frame: c.figure }]] : [])))); } }; } } satisfies Applier<CreaturesData>;
