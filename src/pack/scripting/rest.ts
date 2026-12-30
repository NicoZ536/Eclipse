/**
 * Ein Film aus einem Skript in der Gruppe: Die Welt auf dem Spielserver ruht, bis alle ihn gesehen haben. Gemeinsam beginnen, überspringen und enden regelt schon der Filmspieler
 * (docs/ZUSAMMENSPIEL.md); der Server merkt sich je Figur, welchen Film ihr Gerät gerade meldet (`mem.film`). Allein hält das Spiel selbst an, dann geschieht hier nichts.
 */
import type { World } from '../../sim/World';

/** `seen`: jemand hat ihn schon gemeldet; `left`: seit wann der Erste fertig ist */
export interface Rest { film: string; t: number; seen: number[]; left?: number }
/** So lange wartet die Welt auf die erste Meldung, auf Nachzügler und höchstens insgesamt; so lange sind danach alle geschützt (s) */ export const FIRST = 3, TAIL = 10, LONGEST = 240, SHIELD = 1.5;
/** Rechnet diese Welt für andere Geräte? Nur dort kennt eine Figur „abwesend“ (src/net/HostLink). */ const served = (w: World) => w.players.some((p) => p.mem.absent !== undefined);

export function beginRest(w: World, home: { rest?: Rest }, film: string): void { if (!home.rest && served(w)) home.rest = { film, t: 0, seen: [] }; }
/** Ein Schritt Ruhe. Die Uhr der Welt geht weiter, weil die Geräte sich nach ihr richten; sonst bewegt sich nichts. false = die Welt läuft (wieder). */
export function resting(w: World, home: { rest?: Rest }, dt: number): boolean {
  const r = home.rest; if (!r) return false; r.t += dt;
  const here = w.players.filter((p) => !p.mem.absent), sees = here.filter((p) => p.mem.film === r.film); for (const p of sees) if (!r.seen.includes(p.id)) r.seen.push(p.id);
  if (r.left === undefined && here.some((p) => r.seen.includes(p.id) && p.mem.film !== r.film)) r.left = r.t;
  if (r.t > LONGEST || (sees.length ? r.left !== undefined && r.t - r.left > TAIL : r.seen.length > 0 || r.t > FIRST)) { delete home.rest; for (const p of w.players) if (w.isAlive(p)) w.status(p, 'invulnerable', SHIELD); return false; }
  const s = w.state; s.tick++; s.time += dt; for (const a of s.actors) { a.px = a.x; a.pz = a.z; a.pf = a.facing; } for (const p of s.projectiles) { p.px = p.x; p.pz = p.z; } return true;
}
