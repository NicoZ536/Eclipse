/** Swantje und Onno: erst auf Heringsholm, nach dem Sieg über Runa im Hafen der Zuflucht. Dazu, was der Hafen im Lauf bewirkt: Ausbau des Boots und Mahlzeit. */
import { exact } from '../../../core/exact';
import { boatLevel, harborOpen, mealOf } from '../../../data/harbor';
import { npcById } from '../../../data/npcs/book';
import { SEA_READY } from '../../../data/stages';
import { angleTo } from '../../../core/math';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import { runEffect, storyAll, storyOf } from '../api';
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
  if (!w.players.some((p) => !storyOf(w, p.id).has('boss_fleet_captain'))) return; if (w.map.sea!.quest) { welcome(w); return; } const l = w.map.sea!.landings.find((q) => q.isle === 'holm')!, r = w.map.rooms.reduce((m, q) => (exact.hypot(q.x - l.x, q.z - l.z) < exact.hypot(m.x - l.x, m.z - l.z) ? q : m)), a = angleTo(l.x, l.z, r.x, r.z);
  seat(w, 'swantje', r.x + exact.sin(a + 1.9) * 3, r.z + exact.cos(a + 1.9) * 3, l.x, l.z); seat(w, 'onno', r.x + exact.sin(a - 1.7) * 3.2, r.z + exact.cos(a - 1.7) * 3.2, l.x, l.z);
}
/** Im Hafen von Heringsholm (erster Auftrag des Kapitels) stehen beide schon am Ufer; reden kann man mit ihnen, sobald die Boote in Sicherheit sind. */
function welcome(w: World) {
  const q = w.state.run.quest; if (q?.id !== 'sea_pilot') return; const r = w.map.rooms.find((o) => o.tags.includes('end'))!, l = w.map.sea!.landings.at(-1)!, a = angleTo(r.x, r.z, l.x, l.z);
  seat(w, 'swantje', r.x + exact.sin(a + 2.3) * 8, r.z + exact.cos(a + 2.3) * 8, l.x, l.z); seat(w, 'onno', r.x + exact.sin(a - 2.3) * 8, r.z + exact.cos(a - 2.3) * 8, l.x, l.z);
  for (const i of w.state.interactables) if (i.data.npc === 'swantje' || i.data.npc === 'onno') { const want = q.complete ? `Mit ${npcById(i.data.npc)!.name} sprechen` : ''; if (i.prompt !== want) i.prompt = want; } if (q.complete) storyAll(w, 'isle_holm');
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
