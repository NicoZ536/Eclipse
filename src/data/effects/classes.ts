/** Angeborene Klassenmerkmale (automatisch aktiv, siehe effectsOf). */
import { alliesNear, giveEnergy } from '../../sim/combat/kit';
import { isBehind } from '../../sim/combat/damage';
import type { Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { effect } from './build';

/** Der Wechsel gilt für alle Ziele desselben Schlags, nicht nur für das zuerst getroffene. */
const resonates = (w: World, a: Actor, el: Element) => (a.mem.lastElement === el ? a.mem.resonance === w.state.tick : !!a.mem.lastElement);

effect(
  // Standhaft: Leichte Treffer geben Ausdauer zurück, Paraden heilen.
  { id: 'cls_guardian', onHit: ({ a, tags }) => { if (tags.includes('light')) a.stamina = Math.min(a.stats.maxStamina, a.stamina + 1.5); }, onParry: ({ w, a }) => { w.heal(null, a, a.stats.maxHp * 0.04); } },
  // Ohne Echo: Treffer in den Rücken richten 20 % mehr Schaden an, kritische Treffer geben Energie.
  { id: 'cls_shade', outgoing: ({ a, target }) => (isBehind(a, target) ? 1.2 : 1), onHit: ({ a, crit }) => { if (crit) giveEnergy(a, 2); } },
  // Resonanz: Ein Elementwechsel verstärkt den Treffer um 12 % und gibt etwas Energie.
  { id: 'cls_arcanist',
    outgoing: ({ w, a, element }) => (resonates(w, a, element) ? 1.12 : 1),
    onHit: ({ w, a, element }) => {
      const m = a.mem; if (m.lastElement === element) return;
      if (m.lastElement) { giveEnergy(a, 2); m.resonance = w.state.tick; }
      m.lastElement = element;
    } },
  // Geleit: Jeder besiegte Gegner heilt nahe Verbündete.
  { id: 'cls_soulcaller', onKill: ({ w, a }) => { for (const h of alliesNear(w, a, a.x, a.z, 12)) w.heal(null, h, h.stats.maxHp * 0.025); } },
);
