import type { Applier } from '../section';
import { type ClassesData, shape } from '../shape/classes';
import { earsOf } from './scripts';

/** Ansagen aus den Abläufen eigener Wirkungen, Synergien und Zustände */
export default { shape, view: true, mount: (host) => ({ set(d) { earsOf(host).use('classes', [d.effects, d.synergies, d.statuses].some((t) => Object.values(t).some((c) => (c as { flow?: object }).flow))); } }) } satisfies Applier<ClassesData>;
