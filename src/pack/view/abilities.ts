import type { Applier } from '../section';
import { type AbilitiesData, shape } from '../shape/abilities';
import { pictures } from '../../ui/icons/icon';
import { packFiles } from '../files';
import { earsOf } from './scripts';

pictures.url = (id) => packFiles.get(id);

/** Klänge, Bewegungen und Ansagen, die Abläufe der Werkbank auslösen */
export default { shape, view: true, mount: (host) => ({ set(data) { earsOf(host).use('abilities', Object.keys(data.made).length + Object.keys(data.changed).length > 0); } }) } satisfies Applier<AbilitiesData>;
