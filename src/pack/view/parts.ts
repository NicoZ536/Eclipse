import type { Applier } from '../section';
import { type PartsData, shape } from '../shape/parts';
import { motionOf } from './clips';

/** Dauerhaft veränderte Teile der Figuren: verschoben, ausgeblendet, ausgetauscht, angehängt */
export default { shape, mount(host) { return { set: (d) => motionOf(host).outfit(d.figures) }; } } satisfies Applier<PartsData>;
