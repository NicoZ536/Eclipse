/** Verhalten der Interaktionsobjekte. Objekte mit `data.event` gehören einem Ereignis (data/events). */
import { goHome } from './together';
import type { Actor, Interactable, InteractableKind } from '../../contracts/sim';
import type { World } from '../World';
import { angleDiff, angleTo, dist } from '../../core/math';
import { Abilities, InteractableHandlers, type InteractableHandler } from '../registry';
import { raiseFallen, reviveActor } from '../combat/downed';
import { isGroup, presentPlayers } from '../party';
import { calm, dropForAll, giveXp, healOrb, openChest, runEffect, type RunEffectId } from './api';
import { clearLore } from './lore';
import { takenBy } from './taken';
import { pendingDialogs } from './dialogs';
import { easeRunEffects } from './effects';
import { eventDef } from './events/registry';
import { visited } from './hub';
import { openGate } from './puzzles';
import { QUEST_USE } from './quests/use';
import { beatCan, beatUse, targetGate, touchTarget } from './quests/beats';
import { hasNews, openTalk, openVision, readLore } from './talk';
import './beam';
import './cold';
import './doors';
import './puzzles';

/** Registriert eine Art und leitet Objekte mit `data.event` an deren Ereignis weiter. */
function on(kind: InteractableKind, h: Partial<InteractableHandler>) {
  InteractableHandlers.add(kind, {
    canUse(w, i, by) { const ev = i.data.event && eventDef(i.data.event); return ev ? calm(w, i.roomId) && (ev.canUse?.(w, i, by) ?? true) : h.canUse?.(w, i, by) ?? !!h.use; },
    use(w, i, by) { const ev = i.data.event && eventDef(i.data.event); if (ev) ev.use(w, i, by); else h.use?.(w, i, by); },
    tick(w, i, dt) { const ev = i.data.event && eventDef(i.data.event); if (ev) ev.tick?.(w, i, dt); else h.tick?.(w, i, dt); },
  });
}
for (const k of ['merchant', 'cursed_shrine', 'lost_soul', 'blood_altar', 'event'] as const) on(k, {});

/** Reesa steht dicht am Portal. Schickt der Wegweiser zu ihr, erwischt man leicht das Portal: Dann spricht sie zuerst, einmal je Besuch. */
on('building', { use(w, i, by) {
  if (i.data.building === 'portal' && !isGroup(w) && !w.mem.gateTalk && hasNews(w, by.id, 'veyra')) { w.mem.gateTalk = true; openTalk(w, by.id, 'veyra'); return; }
  if (w.state.run.phase === 'hub') visited(w, by, i.data.building);
  w.emit({ type: 'panel', playerId: by.id, panel: i.data.building });
} });
on('npc', { use(w, i, by) { openTalk(w, by.id, i.data.npc, i); } });
// Das Portal wartet, bis Ende und Belohnungen gelesen sind (die Pflichtdialoge laufen selbst nach einiger Zeit ab).
on('exit_portal', { canUse: (w, i) => !(w.mem.endingT > 0) && !pendingDialogs(w), use(w, i) { goHome(w, String(i.id), i, () => w.endRun(true)); } });
on('quest', {
  canUse: (w, i, by) => { if (i.data.touch) return targetGate(w, i) === true; const k = w.state.spec.quest?.kind, h = k && QUEST_USE[k]; return !!h && i.state === 0 && (targetGate(w, i) ?? calm(w, i.roomId)) && (h.canUse?.(w, i, by) ?? true); },
  use(w, i, by) { if (i.data.touch) return touchTarget(w, i); QUEST_USE[w.state.spec.quest!.kind]?.use(w, i, by); },
});
on('beat', { canUse: beatCan, use: beatUse });
on('chest', { canUse: (w, i) => i.state === 0 && !i.data.sealed && calm(w, i.roomId), use(w, i) { i.state = 2; openChest(w, i.data.tier ?? 1, i.x, i.z); } });

const BLESSING: Record<string, { id: RunEffectId; value: number; text: string }> = {
  might: { id: 'w_might', value: 0.1, text: 'Segen der Wucht: +10 % Schaden bis Laufende.' }, swift: { id: 'w_swift', value: 0.1, text: 'Segen der Eile: +6 % Lauftempo und +10 % Angriffstempo bis Laufende.' },
  ward: { id: 'w_ward', value: 0.12, text: 'Segen der Wehr: +24 % Rüstung und +6 % Widerstand bis Laufende.' }, soul: { id: 'w_soul', value: 0.15, text: 'Segen der Seelen: +15 % Heilkraft und +22 % Energieregeneration bis Laufende.' },
};
on('shrine', {
  canUse: (w, i) => i.state === 0 && calm(w, i.roomId),
  use(w, i) { i.state = 2; const b = BLESSING[i.data.blessing] ?? BLESSING.might!; for (const p of w.players) { runEffect(w, p, b.id, b.value); w.heal(null, p, p.stats.maxHp * 0.25); w.toast(p.id, b.text, 'good'); } w.emit({ type: 'fx', fx: 'shrine_bless', x: i.x, z: i.z, r: 4, element: 'spirit' }); },
});
on('campfire', {
  canUse: (w, i) => !!i.data.hub || (i.state === 0 && calm(w, i.roomId)),
  use(w, i, by) {
    if (i.data.hub) return openVision(w, by.id);
    i.state = 2; raiseFallen(w, i); // Rast: einmal je Lauf
    for (const h of w.heroes) { if (h.dead) continue; if (h.downed) reviveActor(w, h, by.id, 0.6); w.heal(null, h, h.stats.maxHp * 0.7); if (h.kind !== 'player') continue; h.energy = h.stats.maxEnergy; h.stamina = h.stats.maxStamina; const max = h.setup?.potions ?? 3; if (h.potions < max && !i.data.dry) h.potions = Math.min(max, h.potions + 2); const eased = easeRunEffects(w, h, ['w_weary', 'w_brittle']); w.toast(h.id, eased ? 'Du hast dich ausgeruht: Leben, Energie und Tränke sind aufgefüllt, Nachteile wirken nur noch halb so stark.' : 'Du hast dich ausgeruht: Leben, Energie und Tränke sind aufgefüllt.', 'good'); }
    w.emit({ type: 'fx', fx: 'rest', x: i.x, z: i.z, r: 5, element: 'fire' });
  },
});

on('lore', {
  canUse: (_w, i, by) => !takenBy(i, by.id),
  use(w, i, by) { (((w.mem.loreRead ??= {})[i.id] ??= []) as number[]).push(by.id); if (readLore(w, by.id, i.data.region)) giveXp(w, by.id, 15); clearLore(w); },
  tick(w, i) { if ((!i.data.gone || w.state.tick % 30 === 0) && w.state.interactables.find((o) => o.kind === 'lore') === i) clearLore(w); },
});
on('resource', { canUse: (w, i) => i.state === 0 && calm(w, i.roomId), use(w, i) { i.state = 2; dropForAll(w, i.data.resource, i.data.amount, i.x, i.z); w.emit({ type: 'fx', fx: 'harvest', x: i.x, z: i.z, r: 1, element: 'arcane' }); } });
on('secret_wall', {
  use(w, i, by) { i.state = 2; openGate(w, i.data.gate); w.state.run.secrets++; w.emit({ type: 'fx', fx: 'wall_crumble', x: i.x, z: i.z, r: 2.5, element: 'physical' }); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); for (const p of w.players) { giveXp(w, p.id, 30); w.toast(p.id, p.id === by.id ? 'Du hast einen geheimen Raum gefunden!' : `${by.name} hat einen geheimen Raum gefunden!`, 'good'); } },
});

/** Zerbrechliches: Schläge, Ausweichrollen und Geschosse der Helden. */
function smashed(w: World, i: Interactable): boolean {
  for (const a of w.state.actors) {
    if (a.team !== 'heroes' || a.kind === 'companion' || a.dead || a.action?.phase !== 'active') continue; const d = dist(a.x, a.z, i.x, i.z); if (d > 4.5) continue;
    if (a.action.id === 'dodge') { if (d < 1) return true; continue; }
    if (strikes(a, i, d)) return true;
  }
  for (const p of w.state.projectiles) if (p.team === 'heroes' && dist(p.x, p.z, i.x, i.z) < 0.4 + p.radius) return true;
  return false;
}
function strikes(a: Actor, i: Interactable, d: number): boolean {
  const s = Abilities.find(a.action!.id)?.hits?.[0]; if (!s || s.origin === 'aim') return false; const dir = Math.abs(angleDiff(a.action!.aim, angleTo(a.x, a.z, i.x, i.z)));
  if (s.shape.k === 'cone') return d < s.shape.r + 0.3 && dir < s.shape.arc / 2 + 0.25; if (s.shape.k === 'rect') return d < s.shape.l + 0.3 && dir < 0.5; return d < s.shape.r + (s.shape.k === 'circle' ? s.shape.offset ?? 0 : 0);
}
on('breakable', {
  canUse: () => false,
  tick(w, i) { if (i.state !== 0 || !smashed(w, i)) return; i.state = 2; w.emit({ type: 'fx', fx: `break_${i.data.look}`, x: i.x, z: i.z, r: 0.8, element: 'physical' }); if (w.rng.chance(0.45)) dropForAll(w, 'gold', w.rng.int(2, 5), i.x, i.z); else if (w.rng.chance(0.12)) healOrb(w, i.x, i.z, 0.1); },
});
