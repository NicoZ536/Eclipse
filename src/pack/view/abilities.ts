import type { Applier } from '../section';
import { type AbilitiesData, shape } from '../shape/abilities';
import { earsOf } from './scripts';

/** Klänge, Bewegungen und Ansagen, die Abläufe der Werkbank auslösen */
export default { shape, view: true, mount: (host) => ({ set(data) { earsOf(host).use('abilities', Object.keys(data.made).length + Object.keys(data.changed).length > 0); } }) } satisfies Applier<AbilitiesData>;
