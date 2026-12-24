/** Spezialgegenstände (Taste 2). „Ladung“ ist die Abklingzeit. */
import type { StatusId } from '../../contracts/ids';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities, reg } from '../../sim/registry';
import { inside } from '../../sim/combat/zones';
import { stagger } from '../../sim/combat/damage';
import { dazzle } from '../../sim/world/beam';
import { alliesNear, burst, callSpirit, field, grantShield } from '../../sim/combat/kit';
import type { AbilityPart } from './build';
import { ability, st } from './build';

/** Lichtbahn des Handspiegels: Länge, Breite, Dauer */ export const MIRROR = { l: 12, w: 2, life: 4 } as const;
/** Die Bahn geht dahin, wohin der Träger blickt. Gewöhnliche Gegner blendet jedes Licht von selbst (sim/world/beam), Große erst dieses; Verlorene bis Eliten taumeln einmal. */
function shine(w: World, z: Zone) {
  const a = w.actor(z.ownerId); if (!w.isAlive(a)) { z.mem.done = true; return; } const f = Math.round(a.facing * 50) / 50; if (z.rot !== f) z.rot = f;
  for (const e of inside(w, z, false)) { if (e.boss || e.midboss) { if (!w.has(e, 'invulnerable')) dazzle(w, e, 0.5); continue; } if (z.mem.hit[e.id]) continue; z.mem.hit[e.id] = true; w.emit({ type: 'fx', fx: 'mirror_strike', x: e.x, z: e.z, r: 1, element: 'fire', dir: z.rot }); stagger(w, e); }
}
const special = (p: AbilityPart) => ability({ slot: 'special', energy: 0, windup: 0.2, active: 0.08, recover: 0.2, anim: 'throw', aim: 'point', range: 9, move: 0.4, ...p });

/** Bodenwirkung ohne Schaden: legt alle 0,5 s Status auf Gegner in der Zone. */
const mire = (a: Actor, list: [StatusId, number][]) => (w: World, z: Zone) => {
  if (z.t < (z.mem.next ?? 0)) return;
  z.mem.next = z.t + 0.5; for (const e of inside(w, z, false)) for (const [id, dur] of list) w.status(e, id, dur, { src: a });
};
/** Rauch verbirgt Verbündete. Wer aus ihm heraus zuschlägt, bleibt 1,5 s sichtbar – kein Hinterhalt in Serie. */
function veil(w: World, a: Actor, t: Actor) {
  if (t.kind === 'summon') return;
  const now = w.state.time, m = (t.mem.smoke ??= { last: -9, wait: 0, hid: false }) as { last: number; wait: number; hid: boolean }, revealed = m.hid && now - m.last < 0.1 && !w.has(t, 'invisible');
  m.last = now; if (revealed) { m.hid = false; m.wait = now + 1.5; }
  if (now < m.wait) return;
  m.hid = true; if ((t.statuses.find((s) => s.id === 'invisible')?.t ?? 0) < 0.3) w.status(t, 'invisible', 0.7, { src: a });
}

reg(Abilities,
  special({ id: 'sp_firebomb', name: 'Feuerflasche', desc: 'Zerplatzt am Zielpunkt und verursacht 220 % Feuerschaden und 3 Stapel Verbrennung für 5 s. Danach brennt der Boden 4 s lang und verursacht alle 0,5 s 20 %.', element: 'fire', cooldown: 16, tags: ['aoe', 'fire'],
    onActive: ({ w, a, def, aimX, aimZ }) => {
      field(w, a, { look: 'firebomb', element: 'fire', x: aimX, z: aimZ, r: 2.9, arm: 0.3, life: 0.1, spec: { amount: 2.2, element: 'fire', heavy: true, knockback: 0.8, tags: def.tags, ability: def.id, status: [st('burn', 5, 3)] } });
      field(w, a, { look: 'burning_ground', element: 'fire', x: aimX, z: aimZ, r: 2.6, arm: 0.35, life: 4, every: 0.5, tags: ['fire'], spec: { amount: 0.2, element: 'fire', poise: 2, tags: ['fire'], ability: def.id } });
    } }),
  special({ id: 'sp_smoke', name: 'Rauchphiole', desc: 'Erzeugt 4 s lang dichten Rauch. Verbündete darin sind unsichtbar, nach einem eigenen Treffer aber 1,5 s lang zu sehen. Gegner sind geschwächt und verlangsamt.', element: 'shadow', cooldown: 22, tags: ['mist'],
    onActive: ({ w, a, aimX, aimZ }) => {
      field(w, a, { look: 'smoke', element: 'shadow', x: aimX, z: aimZ, r: 3.6, arm: 0.2, life: 4, tags: ['mist'],
        allies: (w2, _z, t) => veil(w2, a, t), onTick: mire(a, [['weaken', 1.5], ['slow', 0.8]]) });
    } }),
  special({ id: 'sp_ward', name: 'Schutzamulett', desc: 'Gibt dir und Verbündeten im Umkreis von 7 m 6 s lang einen Schild in Höhe von 20 % des maximalen Lebens.', element: 'arcane', cooldown: 24, aim: 'self', range: 7, anim: 'castUp', tags: ['protect'],
    onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'ward', x: a.x, z: a.z, r: 7, element: 'arcane' }); for (const h of alliesNear(w, a, a.x, a.z, 7)) grantShield(w, a, h, h.stats.maxHp * 0.2, 6); } }),
  special({ id: 'sp_frostflask', name: 'Frostphiole', desc: 'Durchnässt und unterkühlt alle Gegner am Zielpunkt und verursacht 100 % Frostschaden. Danach liegt dort 4 s lang glattes Eis, das sie verlangsamt.', element: 'ice', cooldown: 18, tags: ['aoe', 'frost'],
    onActive: ({ w, a, def, aimX, aimZ }) => {
      field(w, a, { look: 'frostflask', element: 'ice', x: aimX, z: aimZ, r: 3.2, arm: 0.3, life: 0.1, spec: { amount: 1, element: 'ice', tags: def.tags, ability: def.id, status: [st('wet', 5), st('chill', 4, 2)] } });
      field(w, a, { look: 'ice_ground', element: 'ice', x: aimX, z: aimZ, r: 3, arm: 0.35, life: 4, tags: ['frost'], onTick: mire(a, [['slow', 0.8]]) });
    } }),
  special({ id: 'sp_soulbell', name: 'Seelenglocke', desc: 'Gegner im Umkreis von 7 m erleiden 60 % Geistschaden und schweren Haltungsschaden. Du und Verbündete erhaltet 8 % Leben. Danach kämpft 8 s lang eine Verlorene Seele für dich.', element: 'spirit', cooldown: 28, aim: 'self', range: 7, anim: 'castUp', tags: ['aoe', 'spirit'],
    onActive: ({ w, a, def }) => {
      burst(w, a, a.x, a.z, 7, { amount: 0.6, element: 'spirit', poise: 70, knockback: 0.8, tags: def.tags, ability: def.id }, 'soulbell');
      for (const h of alliesNear(w, a, a.x, a.z, 7)) w.heal(null, h, h.stats.maxHp * 0.08);
      callSpirit(w, a, 'lost_soul', a.x + Math.sin(a.facing) * 1.5, a.z + Math.cos(a.facing) * 1.5, { life: 8 });
    } }),
  special({ id: 'sp_lantern', name: 'Linns Laterne', desc: 'Stellt am Zielpunkt 12 s lang eine Laterne auf. Du und Verbündete im Umkreis von 5 m erhaltet pro Sekunde 1,5 % Leben und verursacht 12 % mehr Schaden. Unterkühlung, Nässe und Verlangsamung enden. In der Frostkrone wärmt sie wie eine Feuerschale.', element: 'fire', cooldown: 28, range: 6, anim: 'interact', tags: ['protect'],
    onActive: ({ w, a, aimX, aimZ }) => {
      field(w, a, { look: 'linn_lantern', element: 'fire', x: aimX, z: aimZ, r: 5, arm: 0.3, life: 12, every: 0.5, tags: ['warmth'], allies: (w2, z, t) => { if (z.mem.lit?.[t.id] > z.t) return; (z.mem.lit ??= {})[t.id] = z.t + 0.5; w2.heal(a, t, t.stats.maxHp * 0.0075); w2.status(t, 'warm', 1, { src: a }); for (const id of ['chill', 'wet', 'slow'] as const) w2.clearStatus(t, id); } });
    } }),
  special({ id: 'sp_mirror', name: 'Handspiegel', desc: 'Wirft 4 s lang ein Licht nach vorn, 12 m weit und 2 m breit. Gegner darin sind geblendet: Sie erleiden 30 % mehr Schaden und bewegen sich 25 % langsamer. Alle außer Bossen und Zwischengegnern taumeln dabei einmal. Das Licht folgt deinem Blick.', element: 'fire', cooldown: 24, aim: 'direction', range: 12, anim: 'castUp', tags: ['light'],
    onActive: ({ w, a, aim }) => {
      w.emit({ type: 'fx', fx: 'mirror_raise', x: a.x, z: a.z, r: 1, element: 'fire', dir: aim });
      w.spawnZone({ look: 'hand_mirror', element: 'fire', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, rot: aim, shape: { k: 'rect', l: MIRROR.l, w: MIRROR.w }, life: MIRROR.life, tags: ['light'], mem: { hit: {}, onTick: shine } });
    } }),
);
