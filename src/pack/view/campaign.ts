import type { Applier } from '../section';
import { type CampaignData, shape } from '../shape/campaign';
import { cuesOf } from './cue/cues';

/** Filme, Musik, Klänge und Kamera, die dieser Abschnitt im Spiel auslöst */
export default { shape, view: true, mount(host) { const cues = cuesOf(host); return { set(data) { cues.want('campaign', shape.count(data) > 0); } }; } } satisfies Applier<CampaignData>;
