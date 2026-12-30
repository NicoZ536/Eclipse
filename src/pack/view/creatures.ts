import type { Applier } from '../section';
import { type CreaturesData, shape } from '../shape/creatures';
import { earsOf } from './scripts';

/** Ansagen aus den Abläufen eigener Gegner */
export default { shape, view: true, mount: (host) => ({ set(data) { earsOf(host).use('creatures', [...Object.values(data.made), ...Object.values(data.changed)].some((c) => c.flow)); } }) } satisfies Applier<CreaturesData>;
