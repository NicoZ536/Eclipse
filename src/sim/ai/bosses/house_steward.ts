/**
 * Albrecht, der Haushofmeister. Acht Plätze entscheiden seinen Kampf: Die Helden öffnen, er schließt.
 * Jeder helle Platz macht ihn schwächer. Sind alle acht hell, kniet er; danach schließt er vier davon wieder, außer in Phase 3: Da sieht er nichts mehr.
 * Es gibt keine Pflicht: Auch im Dunkeln ist er zu besiegen, nur dauert es länger und tut mehr weh.
 */
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { clearOrder } from '../orders';
import { brightOf, helpOpen, openAll, placesOf } from './daylight';
import { defineBoss, expose, force, type Boss } from './core';

/** So lange kniet er (s) */ export const KNEEL = 6;
/** Bleibt in Phase 3 alles hell, sinkt er nach dieser Zeit erneut auf die Knie */ export const AGAIN = 24;
/** Wenn alles hell ist: mehr erlittener und weniger verursachter Schaden, zusätzlich zur Regel des Ortes */ export const DAZZLED = { taken: 0.2, dealt: 0.2 };

/** Sein Leuchter zeigt für alle sichtbar, wie dunkel der Raum noch ist: `progress` 1 = alles dunkel, 0 = alles hell. */
function candles(b: Boss, dark: number) {
  const { w, a, m } = b; let z = w.state.zones.find((q) => q.id === m.candles);
  if (!z) { z = w.spawnZone({ look: 'black_candles', element: 'shadow', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 2 }, arm: 0, life: 1e6, tags: ['mark'] }); m.candles = z.id; }
  if (z.progress !== dark) z.progress = dark;
}
function reset(w: World, a: Actor) { clearOrder(w); a.mem.closing = []; a.mem.mustClose = false; }

defineBoss({
  id: 'house_steward',
  keep: 1.6, rest: [[0.9, 1.5], [0.7, 1.2], [0.6, 1]], speed: [0.95, 1.15, 1.2], arena: [0, 1, 2], eclipse: [0, 0, 0],
  moves: [
    { id: 'al_sweep', w: 4, phases: [1, 2] }, { id: 'al_sweep', w: 1.5, phases: [3] }, { id: 'al_thrust', w: 3.5, phases: [1, 2] }, { id: 'al_slam', w: 3 }, { id: 'al_wax', w: 2.5 }, { id: 'al_rows', w: 3, phases: [1, 2], max: 99 },
    { id: 'al_close', w: 7, phases: [1, 2], max: 99, when: (b) => brightOf(b.w, b.a).length > 0 }, { id: 'al_staff', w: 3.5, phases: [1, 2], max: 99 },
    { id: 'al_keys', w: 3.5, phases: [2, 3] }, { id: 'al_curtain', w: 4, phases: [2], then: ['al_sweep'] }, { id: 'al_blind', w: 6, phases: [3] }, { id: 'al_grief', w: 4, phases: [3] },
  ],
  onPhase(b) { reset(b.w, b.a); b.m.kneelAt = 0; },
  onLeave: reset,
  onEnd(w, a) { reset(w, a); openAll(w, a); }, // „Lasst die Fenster offen“
  tick(b) {
    const { w, a, m, now } = b, all = placesOf(w, a), lit = all.length ? all.filter((i) => i.state === 1).length / all.length : 0; candles(b, 1 - lit);
    m.power0 ??= a.stats.power; a.stats.power = m.power0 * (1 - DAZZLED.dealt * lit); m.taken *= 1 + DAZZLED.taken * lit;
    if (lit === 1 && now >= (m.kneelAt ?? 0) && !m.mustClose) {
      m.kneelAt = now + KNEEL + (b.phase > 2 ? AGAIN : 1); m.mustClose = b.phase < 3; clearOrder(w); w.emit({ type: 'fx', fx: 'steward_kneels', x: a.x, z: a.z, r: 9, element: 'fire' }); expose(w, a, KNEEL, b.phase > 2 ? 'So hell … Ich sehe den Schlitten vor mir.' : 'Es ist überall hell … Ich will das nicht sehen!'); m.next = now + KNEEL + 0.6; return true;
    }
    if (!m.told && now - m.introAt > 2.5) { m.told = true; for (const p of w.players) w.toast(p.id, 'Reißt die Tücher herunter und öffnet die Läden: Je heller es ist, desto schwächer wird Albrecht!', 'info'); }
    if (m.exposed > now) return; helpOpen(b, 5);
    if (!m.mustClose || a.action || a.intent.cast) return; if (lit < 0.5) { m.mustClose = false; return; } force(b, 'al_curfew', a); return true;
  },
});
