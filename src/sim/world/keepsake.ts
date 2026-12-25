/** Das kleine Holzschild neben Kuschel und Gizmo: Wer es liest, bleibt davor stehen, bis er weitergeht oder eine Taste drückt. Was darauf steht: data/keepsake.ts, Modell: render/environment/objects/keepsakeKinds.ts. */
import { BTN } from '../../contracts/sim';
import { SIGN_SPOT } from '../../data/keepsake';
import { angleTo, hypot } from '../../core/math';
import type { World } from '../World';
import { InteractableHandlers } from '../registry';
import { face, isFree } from '../movement';

/** Blick zur Kamera */ const FACE = Math.PI / 4, /** so weit entfernt endet das Lesen, m */ LEAVE = 2.6, /** halbe Breite und Tiefe, durch die niemand läuft, m */ HALF = 0.69, DEEP = 0.34;
/** Diese Tasten legen das Schild weg; `interact` schaltet selbst um */ const DONE = BTN.attack | BTN.heavy | BTN.dodge | BTN.special | BTN.ult | BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4 | BTN.potion;
const signOf = (w: World) => w.state.interactables.find((i) => i.kind === 'keepsake');
/** Plätze der beiden davor beim Lesen, m: nach vorn und zur Seite, jeder unter seinem eigenen Namen */ export const BELOW = { out: 0.32, side: 0.62 } as const;
/** Liest gerade jemand? */ export const isRead = (w: World) => !!(signOf(w)?.data.read as number[] | undefined)?.length;
/** Ort des Schilds */ export function signAt(w: World): { x: number; z: number } { const c = w.map.rooms[0]!; return { x: c.x + SIGN_SPOT[0], z: c.z + SIGN_SPOT[1] }; }

export function placeKeepsake(w: World) { const p = signAt(w); w.addInteractable({ kind: 'keepsake', x: p.x, z: p.z, rot: FACE, radius: 0.2, state: 0, prompt: 'Lesen', hold: 0, roomId: 0, data: { read: [] } }); }

export function updateKeepsake(w: World, dt: number) {
  const i = signOf(w); if (!i) return; const read = i.data.read as number[];
  if (read.length) { const stay = read.filter((id) => { const h = w.actor(id); return !!h && w.isAlive(h) && hypot(h.x - i.x, h.z - i.z) < LEAVE && hypot(h.intent.mx, h.intent.mz) <= 0.3 && !((w.inputs.get(id)?.buttons ?? 0) & DONE); }); if (stay.length !== read.length) i.data = { ...i.data, read: stay }; for (const id of stay) { const h = w.actor(id)!; face(h, angleTo(h.x, h.z, i.x, i.z), 7, dt); } }
  // Niemand läuft durch das Schild: am flachen Brett entlang gerechnet, geschoben wird quer dazu
  const s = Math.sin(i.rot), c = Math.cos(i.rot); for (const h of w.heroes) { const dx = h.x - i.x, dz = h.z - i.z, along = dx * c - dz * s, out = dx * s + dz * c, over = Math.max(0, Math.abs(along) - HALF), deep = DEEP - hypot(over, out); if (deep > 0) { const nx = over > 0 ? Math.sign(along) * over : 0, a = Math.atan2(nx * c + (out || 0.01) * s, -nx * s + (out || 0.01) * c); const step = Math.min(deep, 0.2), x = h.x + Math.sin(a) * step, z = h.z + Math.cos(a) * step; if (isFree(w, x, z, h.radius)) { h.x = x; h.z = z; } } }
}
InteractableHandlers.add('keepsake', { use(w, i, by) { const read = i.data.read as number[]; i.data = { ...i.data, read: read.includes(by.id) ? read.filter((id) => id !== by.id) : [...read, by.id] }; by.facing = angleTo(by.x, by.z, i.x, i.z); } });
