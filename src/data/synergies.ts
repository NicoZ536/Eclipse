/** Kombinationen zweier Fähigkeiten, je eine von zwei verschiedenen Helden. `coop: false` lösen auch allein aus, gemeinsam aber gut doppelt so stark. */
import type { SynergyDef } from '../contracts/defs';
import type { Actor } from '../contracts/sim';
import { Synergies, reg } from '../sim/registry';
import { synPower } from '../sim/combat/synergies';
import { alliesNear, burst, giveEnergy, grantShield, perHead } from '../sim/combat/kit';
import { stacksOf } from '../sim/combat/status';
import type { World } from '../sim/World';
import type { DamageSpec } from '../sim/combat/damage';

const S = (d: Omit<SynergyDef, 'icon'> & { icon?: string }): SynergyDef => ({ icon: `syn_${d.id}`, ...d });
/** Synergieschaden rund um das Ziel; Folgetreffer lösen selbst nichts weiter aus. */
const blast = (w: World, by: Actor, t: Actor, r: number, spec: DamageSpec, fx: string) => burst(w, by, t.x, t.z, r, { ...spec, amount: spec.amount * synPower(w), secondary: true }, fx);
const MAGIC = ['fire', 'ice', 'lightning', 'arcane', 'shadow', 'spirit'] as const;

reg(Synergies,
  S({ id: 'shatter', name: 'Zerschmettern', desc: 'Schwere Treffer lassen eingefrorene Gegner in Eissplitter zerspringen.', element: 'ice', setup: { status: ['freeze'] }, trigger: { heavy: true }, coop: false, cooldown: 3,
    apply: ({ w, by, target }) => { w.clearStatus(target, 'freeze'); blast(w, by, target, 3.2, { amount: 1.7, element: 'ice', heavy: true, knockback: 1, status: [{ id: 'chill', dur: 3 }] }, 'syn_shatter'); } }),
  S({ id: 'shadowburn', name: 'Schattenbrand', desc: 'Feuer auf Gegner, die ein Gefährte markiert oder geschwächt hat, entfacht schwarze Flammen.', element: 'shadow', setup: { status: ['mark', 'weaken'] }, trigger: { element: ['fire'] }, coop: true, cooldown: 5,
    apply: ({ w, by, target }) => { blast(w, by, target, 2.8, { amount: 1.1, element: 'shadow', status: [{ id: 'burn', dur: 4, stacks: 2 }] }, 'syn_shadowburn'); } }),
  S({ id: 'charged_bulwark', name: 'Bollwerk-Aufladung', desc: 'Magische Treffer in oder aus dem Schutzfeld eines Gefährten lösen eine Entladung aus und geben allen Helden in der Nähe einen Schild. Sind es mehr als zwei, erhält jeder ein Drittel weniger.', element: 'arcane', setup: { zoneTag: 'protect' }, trigger: { element: [...MAGIC] }, coop: true, cooldown: 4,
    apply: ({ w, by, target }) => { blast(w, by, target, 2.6, { amount: 1.4, element: 'arcane', poise: 25 }, 'syn_charged_bulwark'); const all = alliesNear(w, by, by.x, by.z, 12); for (const h of all) grantShield(w, by, h, h.stats.maxHp * 0.04 * synPower(w) * perHead(all), 5); } }),
  S({ id: 'collapse', name: 'Kollaps', desc: 'Flächenangriffe und schwere Angriffe in einem Sog lassen ihn einstürzen.', element: 'arcane', setup: { zoneTag: 'pull' }, trigger: { tags: ['aoe', 'heavy'] }, coop: false, cooldown: 4,
    apply: ({ w, by, target, zone }) => { const at = zone ?? target; burst(w, by, at.x, at.z, 3.6, { amount: synPower(w), element: 'arcane', heavy: true, knockback: -1.2, secondary: true }, 'syn_collapse'); } }),
  S({ id: 'soulstorm', name: 'Seelengewitter', desc: 'Blitz auf einen Gegner in der Seelenbindung eines Gefährten trifft beide Enden.', element: 'lightning', setup: { status: ['soulbind'] }, trigger: { element: ['lightning'] }, coop: true, cooldown: 3,
    apply: ({ w, by, target }) => {
      const link = target.statuses.find((s) => s.id === 'soulbind')?.linkId, o = link ? w.actor(link) : undefined;
      blast(w, by, target, 2, { amount: 1.2, element: 'lightning', status: [{ id: 'shock', dur: 5 }] }, 'syn_soulstorm');
      if (o && w.isAlive(o)) { w.emit({ type: 'fx', fx: 'chain_lightning', x: target.x, z: target.z, x2: o.x, z2: o.z, r: 1, element: 'lightning' }); blast(w, by, o, 2, { amount: 1.2, element: 'lightning', status: [{ id: 'shock', dur: 5 }] }, 'syn_soulstorm'); }
    } }),
  S({ id: 'thunderstorm', name: 'Gewitterregen', desc: 'Blitz auf durchnässte Gegner löst einen Donnerschlag aus.', element: 'lightning', setup: { status: ['wet'] }, trigger: { element: ['lightning'] }, coop: false, cooldown: 4,
    apply: ({ w, by, target }) => { blast(w, by, target, 3.6, { amount: 1.2, element: 'lightning', poise: 20, status: [{ id: 'shock', dur: 5, stacks: 1 }] }, 'syn_thunderstorm'); } }),
  S({ id: 'toxic_blast', name: 'Toxische Explosion', desc: 'Feuer lässt das Gift in vergifteten Gegnern explodieren. Je mehr Stapel, desto stärker.', element: 'poison', setup: { status: ['poison'] }, trigger: { element: ['fire'] }, coop: false, cooldown: 4,
    apply: ({ w, by, target }) => { const n = stacksOf(target, 'poison'); w.clearStatus(target, 'poison'); blast(w, by, target, 3, { amount: 0.5 + 0.22 * n, element: 'poison' }, 'syn_toxic_blast'); } }),
  S({ id: 'steam_burst', name: 'Dampfstoß', desc: 'Feuer auf unterkühlte oder eingefrorene Gegner erzeugt Dampf, der sie 3 s lang verwundbar macht.', element: 'fire', setup: { status: ['chill', 'freeze'] }, trigger: { element: ['fire'] }, coop: false, cooldown: 5,
    apply: ({ w, by, target }) => { w.clearStatus(target, 'freeze'); blast(w, by, target, 2.6, { amount: 0.8, element: 'fire', status: [{ id: 'vulnerable', dur: 3 }] }, 'syn_steam_burst'); } }),
  S({ id: 'overload', name: 'Überladung', desc: 'Arkane Treffer überladen Gegner, die ein Gefährte elektrisiert hat.', element: 'lightning', setup: { status: ['shock'] }, trigger: { element: ['arcane'] }, coop: true, cooldown: 4,
    apply: ({ w, by, target }) => { blast(w, by, target, 2.8, { amount: 1.3, element: 'lightning', poise: 30 }, 'syn_overload'); } }),
  S({ id: 'blood_rite', name: 'Blutritus', desc: 'Geist- und Schattenmagie auf Gegner, die durch einen Gefährten bluten, heilt alle Helden in der Nähe. Sind es mehr als zwei, heilt sie jeden um ein Drittel weniger.', element: 'spirit', setup: { status: ['bleed'] }, trigger: { element: ['spirit', 'shadow'] }, coop: true, cooldown: 5,
    apply: ({ w, by, target }) => { blast(w, by, target, 1, { amount: 1.9, element: 'spirit' }, 'syn_blood_rite'); const all = alliesNear(w, by, by.x, by.z, 14); for (const h of all) w.heal(null, h, h.stats.maxHp * 0.03 * synPower(w) * perHead(all)); } }),
  S({ id: 'soul_harvest', name: 'Seelenernte', desc: 'Geistmagie auf Gegner, die ein Gefährte verflucht oder geschwächt hat, gibt jedem Helden in der Nähe 10 Energie. Sind es mehr als zwei, erhält jeder ein Drittel weniger.', element: 'spirit', setup: { status: ['curse', 'weaken'] }, trigger: { element: ['spirit'] }, coop: true, cooldown: 5,
    apply: ({ w, by, target }) => { blast(w, by, target, 1.5, { amount: 1.7, element: 'spirit' }, 'syn_soul_harvest'); const all = alliesNear(w, by, by.x, by.z, 14); for (const h of all) giveEnergy(h, 10 * perHead(all)); } }),
  S({ id: 'landslide', name: 'Erdrutsch', desc: 'Schwere Treffer auf Gegner, die ein Gefährte festgesetzt oder betäubt hat, lösen einen Erdrutsch aus.', element: 'physical', setup: { status: ['root', 'stun'] }, trigger: { heavy: true }, coop: true, cooldown: 5,
    apply: ({ w, by, target }) => { blast(w, by, target, 3.4, { amount: 1.8, element: 'physical', heavy: true, knockback: 1.4, poise: 45 }, 'syn_landslide'); } }),
  S({ id: 'pincer', name: 'Zangengriff', desc: 'Leichte und schwere Angriffe und Meucheltreffer machen einen Gegner 2 s lang verwundbar, wenn ihn ein Gefährte herausgefordert hat.', element: 'physical', setup: { status: ['taunt'] }, trigger: { tags: ['light', 'heavy', 'assassin'] }, coop: true, cooldown: 2.5,
    apply: ({ w, by, target }) => { blast(w, by, target, 0.6, { amount: 2.4, element: 'physical', status: [{ id: 'vulnerable', dur: 2 }] }, 'syn_pincer'); } }),
  S({ id: 'firestorm', name: 'Feuerwalze', desc: 'Schwere Treffer in den Flammen eines Gefährten lösen eine Feuerwelle aus.', element: 'fire', setup: { zoneTag: 'fire' }, trigger: { heavy: true }, coop: true, cooldown: 4,
    apply: ({ w, by, target }) => { blast(w, by, target, 4.2, { amount: 0.8, element: 'fire', knockback: 1, status: [{ id: 'burn', dur: 4, stacks: 2 }] }, 'syn_firestorm'); } }),
  S({ id: 'mist_reaping', name: 'Nebelernte', desc: 'Schwere Treffer in oder aus dem Nebel eines Gefährten verursachen Schattenschaden und schwächen das Ziel.', element: 'shadow', setup: { zoneTag: 'mist' }, trigger: { heavy: true }, coop: true, cooldown: 4,
    apply: ({ w, by, target }) => { blast(w, by, target, 1.6, { amount: 2.5, element: 'shadow', status: [{ id: 'weaken', dur: 4 }] }, 'syn_mist_reaping'); } }),
);
