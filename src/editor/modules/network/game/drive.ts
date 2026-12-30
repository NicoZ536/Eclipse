import { BTN, type PlayerInput, type WorldState } from '../../../../contracts/sim';

/** Was eine Figur im Prüfstand von selbst tut */
export const DRIVES = { still: 'steht', walk: 'läuft und rollt', fight: 'kämpft', mixed: 'alles im Wechsel', hand: 'von Hand' } as const;
export type DriveId = keyof typeof DRIVES;
/** Eingabe des Schritts `n`. Nur aus Zustand und Schrittzahl, damit ein Lauf mit demselben Startwert genau gleich verläuft. */
export function drive(id: DriveId, s: WorldState, me: number, n: number, seat: number, hand: Partial<PlayerInput> | null): Partial<PlayerInput> {
  if (id === 'hand') return hand ?? {}; if (id === 'still') return {}; const t = n / 60 + seat * 2.1; if (id === 'mixed') id = Math.floor(n / 360 + seat) % 3 === 0 ? 'walk' : 'fight'; const roam = { mx: Math.sin(t * 1.3), mz: Math.cos(t * 1.3), buttons: Math.floor(t * 10) % 15 === 0 ? BTN.dodge : Math.floor(t) % 5 === 0 ? BTN.sprint : 0 }; if (id === 'walk') return roam;
  const a = s.actors.find((x) => x.id === me); if (!a) return {}; let foe: { x: number; z: number; id: number } | null = null, far = 22; for (const x of s.actors) { if (x.team !== 'foes' || x.dead) continue; const d = Math.hypot(x.x - a.x, x.z - a.z); if (d < far) { far = d; foe = x; } } if (!foe) return roam;
  const go = far > 1.8 ? 1 / far : 0, k = n + seat * 17, skill = k % 41 < 4 ? BTN.a1 << (Math.floor(k / 41) % 4) : 0; return { aimX: foe.x, aimZ: foe.z, targetId: foe.id, mx: (foe.x - a.x) * go, mz: (foe.z - a.z) * go, buttons: (far < 2.2 && k % 8 < 4 ? BTN.attack : 0) | (k % 90 < 4 ? BTN.dodge : 0) | skill };
}
