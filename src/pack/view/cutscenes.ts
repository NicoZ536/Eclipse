import { Cues } from '../motion/cues';
import { Reels } from '../motion/reels';
import { FilmSounds } from '../motion/sounds';
import type { Applier, ViewHost } from '../section';
import { type CutsceneData, shape } from '../shape/cutscenes';
import { motionOf } from './clips';
import { cuesOf } from './cue/cues';

/** Filme je Umgebung; der Editor legt darüber seine Vorschau. */ const known = new WeakMap<object, { reels: Reels; cues: Cues; sounds: FilmSounds }>();
export function filmsOf(host: ViewHost): { reels: Reels; cues: Cues; sounds: FilmSounds } { const key = host.app as object | undefined ?? host; let m = known.get(key); if (!m) known.set(key, (m = { reels: new Reels(motionOf(host)), cues: new Cues(host), sounds: new FilmSounds() })); return m; }
export default { shape, view: true, mount(host) { return { set: (d) => { const f = filmsOf(host); f.sounds.set(d); f.reels.set(d); f.cues.set(d); /* Was die Regeln auslösen (sim/story/cues) */ cuesOf(host).want('cutscenes', Object.values(d.films).some((x) => x.own && !!x.use && ['near', 'win', 'after'].includes(x.use.on))); }, world: () => filmsOf(host).cues.world() }; } } satisfies Applier<CutsceneData>;
