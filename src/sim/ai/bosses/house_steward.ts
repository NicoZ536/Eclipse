/** Gerüst, siehe docs/MORGENLAND.md */
import { defineBoss } from './core';
defineBoss({ id: 'house_steward', keep: 1.5, rest: [[1.1, 1.8], [0.9, 1.5], [0.7, 1.2]], speed: [1, 1.1, 1.2], arena: [0, 0, 0], eclipse: [0, 0, 0], moves: [{ id: 'hv_sweep', w: 4 }, { id: 'hv_push', w: 3 }, { id: 'hv_slam', w: 3 }] });
