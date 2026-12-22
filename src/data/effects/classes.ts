/** Angeborene Klassenmerkmale (automatisch aktiv, siehe effectsOf). */
import { alliesNear, giveEnergy } from '../../sim/combat/kit';
import { isBehind } from '../../sim/combat/damage';
import { effect } from './build';

effect(
  // Standhaft: Leichte Treffer geben Ausdauer zurück, Paraden heilen.
  { id: 'cls_guardian', onHit: ({ a, tags }) => { if (tags.includes('light')) a.stamina = Math.min(a.stats.maxStamina, a.stamina + 1.5); }, onParry: ({ w, a }) => { w.heal(null, a, a.stats.maxHp * 0.04); } },
  // Ohne Echo: Treffer in den Rücken richten 20 % mehr Schaden an, kritische Treffer geben Energie.
  { id: 'cls_shade', outgoing: ({ a, target }) => (isBehind(a, target) ? 1.2 : 1), onHit: ({ a, crit }) => { if (crit) giveEnergy(a, 2); } },
  // Resonanz: Ein Elementwechsel verstärkt den Treffer um 12 % und gibt etwas Energie.
  { id: 'cls_arcanist',
    outgoing: ({ a, element }) => (a.mem.lastElement && a.mem.lastElement !== element ? 1.12 : 1),
    onHit: ({ a, element }) => { if (a.mem.lastElement && a.mem.lastElement !== element) giveEnergy(a, 2); a.mem.lastElement = element; } },
  // Geleit: Jeder besiegte Gegner heilt nahe Verbündete.
  { id: 'cls_soulcaller', onKill: ({ w, a }) => { for (const h of alliesNear(w, a, a.x, a.z, 12)) w.heal(null, h, h.stats.maxHp * 0.025); } },
);
