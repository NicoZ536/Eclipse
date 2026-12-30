import { Cues } from '../motion/cues';
import { Reels } from '../motion/reels';
import type { Applier, ViewHost } from '../section';
import { type CutsceneData, shape } from '../shape/cutscenes';
import { motionOf } from './clips';

/** Filme je Umgebung; der Editor legt darüber seine Vorschau. */ const known = new WeakMap<object, { reels: Reels; cues: Cues }>();
export function filmsOf(host: ViewHost): { reels: Reels; cues: Cues } { const key = host.app as object | undefined ?? host; let m = known.get(key); if (!m) known.set(key, (m = { reels: new Reels(motionOf(host)), cues: new Cues(host) })); return m; }
export default { shape, mount(host) { return { set: (d) => { const f = filmsOf(host); f.reels.set(d); f.cues.set(d); }, world: () => filmsOf(host).cues.world() }; } } satisfies Applier<CutsceneData>;
