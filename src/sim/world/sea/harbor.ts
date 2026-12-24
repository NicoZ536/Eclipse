/** Swantje und Onno: erst auf Heringsholm, nach dem Sieg über Runa im Hafen der Zuflucht. Dazu, was der Hafen im Lauf bewirkt: Ausbau des Boots und Mahlzeit. */
import { boatLevel, harborOpen, mealOf } from '../../../data/harbor';
import { questText } from '../../../data/chapters';
import { npcById } from '../../../data/npcs/book';
import { SEA_READY } from '../../../data/stages';
import { angleTo } from '../../../core/math';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import { runEffect, storyOf } from '../api';
import { keelOf } from './perks';

/** Plätze am Alten Steg, Versatz zur Mitte des Hofs */ const PIER = { harbor: [0.4, 27.4], swantje: [2.4, 23.4], onno: [-2.2, 22.2] } as const;
function seat(w: World, id: string, x: number, z: number, toX: number, toZ: number) {
  if (w.state.interactables.some((i) => i.data.npc === id)) return; const p = w.freeSpot(x, z, 0.6);
  w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: angleTo(p.x, p.z, toX, toZ), radius: 0.7, state: 0, prompt: `Mit ${npcById(id)!.name} sprechen`, hold: 0, roomId: w.room(p.x, p.z), data: { npc: id } });
}
/** Hof: Sobald einer der Anwesenden Runa besiegt hat, liegt am Alten Steg der Hafen. */
export function openHarbor(w: World) {
  if (!SEA_READY) return; const flags = w.players.map((p) => storyOf(w, p.id)).filter((s) => harborOpen((f) => s.has(f))); if (!flags.length) return;
  const c = w.map.rooms[0]!, level = Math.max(...flags.map((s) => boatLevel((f) => s.has(f)))), old = w.state.interactables.find((i) => i.kind === 'harbor');
  if (old) { if (old.data.level !== level) old.data = { ...old.data, level }; } else { const p = w.freeSpot(c.x + PIER.harbor[0], c.z + PIER.harbor[1], 0.8); w.addInteractable({ kind: 'harbor', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 1.2, state: 0, prompt: 'Zum Hafen', hold: 0, roomId: w.room(p.x, p.z), data: { level } }); }
  for (const id of ['swantje', 'onno'] as const) seat(w, id, c.x + PIER[id][0], c.z + PIER[id][1], c.x, c.z + 16);
}
/** Nebelmeer: Wer Runa noch nicht besiegt hat, trifft die beiden am Steg von Heringsholm. */
export function seatIslanders(w: World) {
  if (!w.players.some((p) => !storyOf(w, p.id).has('boss_fleet_captain'))) return; const s = w.map.spawn, l = w.map.sea ? w.map.sea.landings.find((q) => q.isle === 'holm')! : { x: s.x + Math.sin(s.facing) * 4, z: s.z + Math.cos(s.facing) * 4 }, r = !w.map.sea ? { x: s.x, z: s.z } : w.map.rooms.reduce((m, q) => (Math.hypot(q.x - l.x, q.z - l.z) < Math.hypot(m.x - l.x, m.z - l.z) ? q : m)), a = angleTo(l.x, l.z, r.x, r.z);
  /* Auf der eigenen Inselkarte endet hier mancher Auftrag: Die Mitte bleibt dem Portal */ const k = w.map.sea ? 1 : 2.1; seat(w, 'swantje', r.x + Math.sin(a + 1.9) * 3 * k, r.z + Math.cos(a + 1.9) * 3 * k, l.x, l.z);
  if (questText(w.state.spec.quest?.id ?? '')?.mark?.npc !== 'onno') /* sonst ist er schon unterwegs */ seat(w, 'onno', r.x + Math.sin(a - 1.7) * 3.2 * k, r.z + Math.cos(a - 1.7) * 3.2 * k, l.x, l.z);
}
/** Einmal je Spieler zu Beginn einer Expedition; auch für den, der später dazukommt. */
export function serveMeals(w: World) {
  if (!SEA_READY) return; for (const p of w.players) {
    if (p.mem.fed || !p.setup) continue; p.mem.fed = true; const s = storyOf(w, p.id), m = mealOf((f) => s.has(f)); if (!m) continue;
    if (m.id === 'soup') { runEffect(w, p, 'w_vigor', 0.08); p.hp = p.stats.maxHp; } else if (m.id === 'herring') runEffect(w, p, 'w_might', 0.06); else p.potions += 2; w.toast(p.id, `${m.name} von Onno: ${m.desc.replace(' auf der nächsten Expedition', '')}`, 'good');
  }
}
/** Ausbau des Boots: Es gilt der beste Stand der Mitreisenden. */
export function fitOut(w: World) {
  const n = Math.max(0, ...w.players.map((p) => { const s = storyOf(w, p.id); return boatLevel((f) => s.has(f)); })); const keel = keelOf(w); w.mem.seaSwift = (n > 0 ? 1.1 : 1) * keel.swift; w.mem.seaTough = (n > 1 ? 0.7 : 1) * keel.tough; w.mem.seaHold = n > 2 ? 2 : 1;
  const b = w.state.interactables.find((i) => i.kind === 'boat'); if (b && b.data.level !== n) b.data = { ...b.data, level: n };
}
InteractableHandlers.add('harbor', { use(w, _i, by) { w.emit({ type: 'panel', playerId: by.id, panel: 'harbor' }); } });
