import type { Applier } from '../section';
import { type QuestsData, shape } from '../shape/quests';
import { cuesOf } from './cue/cues';

/** Filme, Musik, Klänge und Kamera, die dieser Abschnitt im Spiel auslöst */
export default { shape, view: true, mount(host) { const cues = cuesOf(host); return { set(data) { cues.want('quests', shape.count(data) > 0); } }; } } satisfies Applier<QuestsData>;
