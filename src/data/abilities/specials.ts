/** Spezialgegenstände (Taste 2). „Ladung“ ist die Abklingzeit. */
import { Abilities, reg } from '../../sim/registry';
import { alliesNear, burst, callSpirit, field, grantShield } from '../../sim/combat/kit';
import type { AbilityPart } from './build';
import { ability, st } from './build';

const special = (p: AbilityPart) => ability({ slot: 'special', energy: 0, windup: 0.2, active: 0.08, recover: 0.2, anim: 'throw', aim: 'point', range: 9, move: 0.4, ...p });

reg(Abilities,
  special({ id: 'sp_firebomb', name: 'Feuerflasche', desc: 'Zerplatzt am Zielpunkt: 220 % Feuerschaden, starke Verbrennung und 4 s brennender Boden.', element: 'fire', cooldown: 16, tags: ['aoe', 'fire'],
    onActive: ({ w, a, def, aimX, aimZ }) => {
      field(w, a, { look: 'firebomb', element: 'fire', x: aimX, z: aimZ, r: 2.9, arm: 0.3, life: 0.1, spec: { amount: 2.2, element: 'fire', heavy: true, knockback: 0.8, tags: def.tags, ability: def.id, status: [st('burn', 5, 3)] } });
      field(w, a, { look: 'burning_ground', element: 'fire', x: aimX, z: aimZ, r: 2.6, arm: 0.35, life: 4, every: 0.5, tags: ['fire'], spec: { amount: 0.2, element: 'fire', poise: 2, tags: ['fire'], ability: def.id } });
    } }),
  special({ id: 'sp_smoke', name: 'Rauchphiole', desc: 'Dichter Rauch für 4 s: Verbündete darin sind unsichtbar, Gegner geschwächt und verlangsamt.', element: 'shadow', cooldown: 22, tags: ['mist'],
    onActive: ({ w, a, aimX, aimZ }) => {
      field(w, a, { look: 'smoke', element: 'shadow', x: aimX, z: aimZ, r: 3.6, arm: 0.2, life: 4, tags: ['mist'],
        allies: (w2, _z, t) => { if (t.kind !== 'summon' && (t.mem.smokeT ?? 0) < w2.state.time) { t.mem.smokeT = w2.state.time + 0.5; w2.status(t, 'invisible', 0.7, { src: a }); } },
        every: 0.5, spec: { amount: 0, element: 'shadow', poise: 0, secondary: true, status: [st('weaken', 1.5), st('slow', 0.8)] } });
    } }),
  special({ id: 'sp_ward', name: 'Schutzamulett', desc: 'Du und Verbündete im Umkreis von 7 m erhalten 6 s lang einen Schild über 20 % des maximalen Lebens.', element: 'arcane', cooldown: 24, aim: 'self', range: 7, anim: 'castUp', tags: ['protect'],
    onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'ward', x: a.x, z: a.z, r: 7, element: 'arcane' }); for (const h of alliesNear(w, a, a.x, a.z, 7)) grantShield(w, a, h, h.stats.maxHp * 0.2, 6); } }),
  special({ id: 'sp_frostflask', name: 'Frostphiole', desc: 'Durchnässt und unterkühlt alle Gegner am Zielpunkt schlagartig (100 % Frostschaden) und hinterlässt 4 s glattes Eis.', element: 'ice', cooldown: 18, tags: ['aoe', 'frost'],
    onActive: ({ w, a, def, aimX, aimZ }) => {
      field(w, a, { look: 'frostflask', element: 'ice', x: aimX, z: aimZ, r: 3.2, arm: 0.3, life: 0.1, spec: { amount: 1, element: 'ice', tags: def.tags, ability: def.id, status: [st('wet', 5), st('chill', 4, 2)] } });
      field(w, a, { look: 'ice_ground', element: 'ice', x: aimX, z: aimZ, r: 3, arm: 0.35, life: 4, every: 0.5, tags: ['frost'], spec: { amount: 0, element: 'ice', poise: 0, secondary: true, status: [st('slow', 0.8)] } });
    } }),
  special({ id: 'sp_soulbell', name: 'Seelenglocke', desc: 'Ihr Klang erschüttert die Haltung naher Gegner, heilt Verbündete um 8 % und ruft für 8 s eine Verlorene Seele.', element: 'spirit', cooldown: 28, aim: 'self', range: 7, anim: 'castUp', tags: ['aoe', 'spirit'],
    onActive: ({ w, a, def }) => {
      burst(w, a, a.x, a.z, 7, { amount: 0.6, element: 'spirit', poise: 70, knockback: 0.8, tags: def.tags, ability: def.id }, 'soulbell');
      for (const h of alliesNear(w, a, a.x, a.z, 7)) w.heal(null, h, h.stats.maxHp * 0.08);
      callSpirit(w, a, 'lost_soul', a.x + Math.sin(a.facing) * 1.5, a.z + Math.cos(a.facing) * 1.5, { life: 8 });
    } }),
);
