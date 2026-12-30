import { Motion, speaker } from '../motion/clips';
import type { Applier, ViewHost } from '../section';
import { type ClipData, shape } from '../shape/clips';

/** Bewegung je Umgebung: Der Editor legt darüber seine Vorschau, das Filmsystem seine Darsteller. */ const known = new WeakMap<object, Motion>();
export function motionOf(host: ViewHost): Motion { const key = host.app as object | undefined ?? host; let m = known.get(key); if (!m) known.set(key, (m = new Motion(host, speaker(host)))); return m; }
export default { shape, mount(host) { return { set: (d) => motionOf(host).set(d), world: () => motionOf(host).world() }; } } satisfies Applier<ClipData>;
