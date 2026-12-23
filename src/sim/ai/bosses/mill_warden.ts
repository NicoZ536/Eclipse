/** Gunnar: hält alle in Reichweite seiner Kette. Seinem Stein weicht er aus, solange der Boden läuft und er nicht gerade zuschlägt. */
import { orbit, rolling, sidestep, stoneOf } from '../../../data/bosses/mill_warden';
import { braked } from '../../world/doors/mill';
import { defineBoss } from './core';

defineBoss({
  id: 'mill_warden', intro: 'Ich bin Gunnar, Eintreiber des Fürsten Karhaz. Aus dieser Mühle darf niemand heraus, so lautet mein Befehl!', lines: ['Der Boden dreht sich, und ich stehe noch! Versucht das mal!'], death: 'Der Fürst ist gar nicht mehr da? … Dann hätte ich längst aufschließen können.',
  keep: 1.5, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'gu_swing', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['gu_slam'] : []) }, { id: 'gu_slam', w: 3 }, { id: 'gu_chain', w: 4, min: 3, then: (b) => (b.w.rng.chance(0.4) ? ['gu_swing'] : []) },
    { id: 'gu_whirl', w: 5, phases: [2] }, { id: 'gu_throw', w: 7, max: 99, when: (b) => !stoneOf(b.w, b.a) },
  ],
  // Steht der Boden, verschätzt er sich: Dann rollt der Stein weiter, und Gunnar bleibt in der Bahn.
  tick(b) {
    const { w, a } = b, z = stoneOf(w, a); if (!z || a.action || braked(w)) return; const ahead = rolling(w, a, z, a.x, a.z, a.radius); if (ahead === null || ahead > Math.abs(orbit(w, a, z).speed) * 1.3 + 1.5) return;
    const d = sidestep(w, a, z); a.intent.mx = Math.sin(d); a.intent.mz = Math.cos(d); a.intent.speed = 1.25; a.intent.face = b.dir; return true;
  },
});
