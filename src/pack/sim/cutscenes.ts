import type { Applier, SimHost } from '../section';
import { type CutsceneData, shape } from '../shape/cutscenes';
import { setCues } from './story/cues';
import { hook } from './story/hook';

/** Auslöser eigener Filme, soweit die Regeln sie kennen. Das Bild dazu macht view/cutscenes. */
export default { shape, mount: () => ({ set(data, w) { setCues(data); if (w) hook(w); }, world: hook }) } satisfies Applier<CutsceneData, SimHost>;
