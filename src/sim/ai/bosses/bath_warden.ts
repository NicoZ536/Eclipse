/** Wiebke: Kelle und Eimer, dazu vereist sie Podeste. Ab der Hälfte dreht sie selbst die Pumpe auf. */
import { glazeable } from '../../../data/bosses/bath_warden';
import { defineBoss, type Boss } from './core';
const has = (b: Boss, look: string) => b.w.state.zones.some((z) => z.look === look);
defineBoss({
  id: 'bath_warden', intro: 'Ich bin Wiebke. Karhaz braucht das Eisen vom Badeofen, und die Kranken bleiben hier, damit niemand davon erzählt!', lines: ['Dann eben die Pumpe auf! Wollen doch sehen, wer hier kalte Füße kriegt!'], death: 'Sie haben nur gefroren, und ich habe ihnen den Ofen weggenommen. … Macht ihnen bitte ein Feuer.',
  keep: 1.4, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'bw_ladle', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['bw_smash'] : []) }, { id: 'bw_smash', w: 3 }, { id: 'bw_bucket', w: 4, when: (b) => !has(b, 'bath_ice') },
    // Auf glattem Boden wirft sie nicht, sondern läuft den Helden nach, und genau das geht schief.
    { id: 'bw_slide', w: 4, min: 3 }, { id: 'bw_slide', w: 5, min: 3, when: (b) => has(b, 'bath_ice') },
    { id: 'bw_glaze', w: 4, when: (b) => !has(b, 'ice_flood') && !has(b, 'bath_ice') && glazeable(b.w, b.a).length > 0 }, { id: 'bw_pump', w: 12, phases: [2], max: 99, when: (b) => !has(b, 'ice_flood') && !has(b, 'bath_ice') },
  ],
});
