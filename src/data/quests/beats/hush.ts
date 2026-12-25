/**
 * Stillhalten (Unterstadt): Die Decke hält nur, solange es ruhig ist. Alle paar Sekunden knirscht sie, und dann stürzt sie dort herunter, wo es am lautesten ist. Bleiben die Helden stehen,
 * trifft es die Verlorenen; läutet eine Glocke, trifft es alle, die dorthin laufen. Dieselbe Regel gilt bei Osric, wenn er „Ruhe im Saal!“ ruft (sim/ai/bosses/councilman).
 */
import type { Actor } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { dist } from '../../../core/math';
import { inRoom } from '../../../sim/world/encounters';
import { DIN, chimes } from '../../../sim/world/noise';
import { addBeat, endBeat, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, foesHere, here, running, say, strike, troops } from './kit';

/** Ruhe zwischen zwei Malen, Vorwarnung, so lange muss man still sein, s */ const PAUSE = 9, CREAK = 1.3, LISTEN = 1.7; /** Vorwarnung eines Steins, Umkreis, Anteil am Leben der Helden und der Gegner */ const ARM = 0.75, R = 2.2, HURT = 0.09, CRUSH = 0.34;
/** Mindestens so oft knirscht es: Sonst wäre der Kampf manchmal vorbei, bevor jemand die Regel gesehen hat */ const LEAST = 2;
const rock = (w: World, at: { x: number; z: number }, foes = CRUSH) => strike(w, { x: at.x, z: at.z }, { look: 'rockfall', element: 'physical', r: R, arm: ARM, hurt: HURT, foes });
const loud = (h: Actor) => ((h.mem.din as number | undefined) ?? 0) > DIN.sneak + 0.1;
/** Knirscht es gerade, oder lauscht die Decke schon? */
export const holdStill = (b: Beat): boolean => b.phase === 'run' && b.mem.until !== undefined;

addBeat('hush', {
  near: -2, call: 'Die Decke ist morsch. Knirscht es, dann bleibt stehen! Sie stürzt dort ein, wo es am lautesten ist.',
  start(w, b) { b.mem.next = 5; b.mem.n = 0; b.mem.hit = {}; battle(w, b, troops(w, b, 0.75, 0.6, 0.5)); },
  update(w, b) {
    if (b.quarry) return; const m = b.mem; if (m.until === undefined) {
      if (!running(w, b) && m.n >= LEAST) { say(w, 'Die Decke hält. Atmet ruhig weiter, aber leise.', 'good'); endBeat(w, b); return; } if (b.t < m.next || !here(w, b, 2).length) return;
      m.until = b.t + CREAK + LISTEN; m.from = b.t + CREAK; m.calm = true; m.fell = 0; m.n++; w.emit({ type: 'shake', x: b.room.x, z: b.room.z, power: 0.35 }); for (let k = 0; k < 3; k++) fx(w, { x: b.room.x + exact.sin(k * 2.1 + b.t) * b.room.r * 0.5, z: b.room.z + exact.cos(k * 2.1 + b.t) * b.room.r * 0.5 }, 'wall_crumble', 'physical', 2);
      if (m.n <= 3) say(w, 'Es knirscht! Bleibt stehen!', 'bad'); return;
    }
    if (b.t < m.from) return;
    if (b.t >= m.until) { m.until = undefined; m.next = b.t + (running(w, b) ? PAUSE : 2.5); if (m.calm) { const l = /* auch wer die stillen Helden gerade aus dem Ohr verloren hat */ w.state.actors.filter((e) => e.team === 'foes' && !e.dead && inRoom(b.room, e, 4)).sort((p, q) => q.hp - p.hp).slice(0, 2 + w.players.length); if (l.length) { l.forEach((e) => { rock(w, e); w.status(e, 'stun', ARM + 0.15); /* sie horchen nach oben, sonst liefen sie darunter weg */ }); if (!m.told) { m.told = true; say(w, 'Ihr wart still, die Verlorenen nicht. Die Decke fällt auf sie!', 'good'); } } } return; }
    // Eine läutende Glocke ist immer das Lauteste im Raum
    const bell = chimes(w).find((i) => i.state === 1 && dist(i.x, i.z, b.room.x, b.room.z) < b.room.r + 2); if (bell) { if (b.t >= (m.bell ?? 0)) { m.bell = b.t + 0.8; m.calm = false; rock(w, { x: bell.x + exact.sin(b.t * 3) * 1.4, z: bell.z + exact.cos(b.t * 3) * 1.4 }, CRUSH * 1.2); if (!m.rung) { m.rung = true; say(w, 'Die Glocke ist lauter als ihr. Jetzt stürzt die Decke dort ein!', 'good'); } } return; }
    for (const h of here(w, b, 2)) if (loud(h) && b.t >= (m.hit[h.id] ?? 0)) { m.hit[h.id] = b.t + 0.8; m.calm = false; rock(w, { x: h.x + h.vx * 0.25, z: h.z + h.vz * 0.25 }); }
  },
  /** Der Begleiter bleibt mit stehen */
  help: (_w, b, a) => (holdStill(b) ? { x: a.x, z: a.z } : null),
  aim: (w, b) => (b.quarry ? null : { text: holdStill(b) ? 'Es knirscht! Bleibt stehen' : b.opts.line ?? 'Bleibt stehen, wenn es knirscht', at: foesHere(w, b)[0] ?? b.room }),
});
