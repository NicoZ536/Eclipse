import { FIGHT } from '../rules';
import { BTN } from '../../contracts/sim';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { playAnim, refundCast } from './actions';
import { fv } from './effects';
import { REVIVE_SPEED, isGroup } from '../party';

export const REVIVE_TIME = 3, BLEEDOUT = 45, REVIVE_RANGE = 2.2;
/** So lange liegt ein Begleiter ohne Hilfe, bevor er sich selbst aufrafft. */
const COMPANION_RISE = 20;
/** Sind alle Verbundenen verblutet und steht nur noch ein Getrennter, warten sie so lange auf ihn. */
export const FORSAKEN = 15;

export function knockDown(w: World, a: Actor) {
  if (w.state.run.phase === 'hub') { a.hp = a.stats.maxHp; return; }
  refundCast(a); for (const s of [...a.statuses]) w.clearStatus(a, s.id);
  a.hp = 0; a.downed = true; a.revive = 0; a.bleedout = FIGHT.bleedout; a.action = null; a.guarding = false; a.shield = 0; a.vx = a.vz = a.kx = a.kz = 0; a.y = 0; a.mem.dash = a.mem.sure = undefined;
  playAnim(a, 'downed'); if (a.kind === 'player') w.lootOf(a.id).downs++; w.emit({ type: 'downed', actorId: a.id });
}
export function reviveActor(w: World, a: Actor, byId: number, frac = FIGHT.reviveHp) {
  if (!a.downed || a.dead) return;
  a.downed = false; a.revive = 0; a.hp = a.stats.maxHp * Math.min(1, frac + fv(w.actor(byId), 'revive_hp') / 100); a.poise = a.maxPoise; a.stamina = Math.max(a.stamina, a.stats.maxStamina * 0.5);
  playAnim(a, 'revive', 0.8); w.status(a, 'invulnerable', 1.5); w.emit({ type: 'revived', actorId: a.id, byId });
}
/** Wer verblutet ist, kehrt zurück, sobald ein Siegel fällt, der Boss oder ein Wärter liegt oder das Feuer brennt: Niemand sieht den Rest der Mission nur zu. */
export function raiseFallen(w: World, at: { x: number; z: number }, frac = 0.4) {
  if (!w.players.some((p) => p.dead)) return; const up = w.heroes.filter((h) => w.isAlive(h)); if (!up.length) return;
  w.players.filter((p) => p.dead).forEach((a, k) => {
    const by = up.reduce((b, h) => (dist(h.x, h.z, at.x, at.z) < dist(b.x, b.z, at.x, at.z) ? h : b)), an = k * 2.1, p = w.freeSpot(by.x + Math.sin(an) * 1.4, by.z + Math.cos(an) * 1.4, a.radius, by);
    a.x = a.px = p.x; a.z = a.pz = p.z; a.dead = false; a.deadT = 0; a.downed = true; w.emit({ type: 'fx', fx: 'portal_pull', x: p.x, z: p.z, r: 1.5, element: 'spirit' }); reviveActor(w, a, 0, frac);
  });
}
function bleedOut(w: World, a: Actor) {
  a.dead = true; a.deadT = 0; w.emit({ type: 'death', actorId: a.id, killerId: 0, kind: a.kind, defId: a.defId, x: a.x, z: a.z, elite: false, boss: false });
}
/** Wer gerade zuschlägt, zaubert, ausweicht oder betäubt ist, hilft in diesem Moment nicht. */
const isReviving = (w: World, h: Actor, a: Actor) => h !== a && w.isAlive(h) && dist(h.x, h.z, a.x, a.z) < REVIVE_RANGE
  && (h.kind === 'player' ? !h.action && !w.has(h, 'stun') && !w.has(h, 'freeze') && !!((w.inputs.get(h.id)?.buttons ?? 0) & BTN.interact) && (!isGroup(w) || closestFallen(w, h) === a) : h.mem.reviving === a.id);
/** Liegen in der Gruppe zwei nebeneinander, gilt die Hilfe dem näheren, den auch die Anzeige nennt: Zwei Hände richten nicht zwei auf einmal auf. */
function closestFallen(w: World, h: Actor): Actor | null {
  let best: Actor | null = null, bd = Infinity; for (const a of w.heroes) { if (!a.downed || a.dead) continue; const d = dist(h.x, h.z, a.x, a.z); if (d < bd) { bd = d; best = a; } } return best;
}

/** Alle stehen und sind verbunden: der Regelfall, ohne weitere Fragen */
function allWell(players: Actor[]) { for (const p of players) if (p.dead || p.downed || p.mem.absent) return false; return true; }
/** Was Gefallene sofort aufrichtet, bevor der Lauf als verloren gilt. Trägt sich selbst ein (sea/perks), sonst lüde der Kampf die Regie im Kreis. */
export const LAST_CHANCES: ((w: World) => void)[] = [];
/** Wiederbelebung: Spieler halten Interagieren, Begleiter setzen `mem.reviving = zielId`. Die Blutungszeit ruht währenddessen. */
export function updateDowned(w: World, dt: number) {
  if (w.state.run.phase !== 'active') return; for (const f of LAST_CHANCES) f(w);
  const heroes = w.heroes;
  for (const a of heroes) {
    if (!a.downed || a.dead) continue;
    const helpers = heroes.filter((h) => isReviving(w, h, a)), hand = (h: Actor) => fv(h, 'revive_hp'), by = helpers.reduce<Actor | undefined>((b, h) => (b && hand(b) >= hand(h) ? b : h), undefined); // die geschickteste Hand gibt das Leben
    if (by) { a.revive += (dt / FIGHT.revive) * (1 + Math.max(...helpers.map((h) => fv(h, 'revive_speed'))) / 100) * REVIVE_SPEED[Math.min(3, helpers.length) as 1 | 2 | 3]; if (a.revive >= 1) reviveActor(w, a, by.id); continue; }
    a.revive = Math.max(0, a.revive - dt * 0.5); a.bleedout -= dt;
    if (a.kind === 'player') { if (a.bleedout <= 0) bleedOut(w, a); } else if (a.bleedout < FIGHT.bleedout - COMPANION_RISE) reviveActor(w, a, 0, 0.5);
  }
}
/** Steht niemand mehr? Erst nach der Regie gefragt: Fällt der letzte Held im selben Schritt wie der Boss, richtet der Sieg ihn noch auf. */
export function updateDefeat(w: World, dt: number) {
  const players = w.players, heroes = w.heroes;
  if (w.state.run.phase !== 'active' || !players.length || w.map.scene === 'prolog') return; // die erste Mission kennt keine Niederlage, siehe world/prolog
  if (allWell(players)) { w.mem.forsaken = 0; return; }
  const helper = heroes.some((h) => h.kind === 'companion' && w.isAlive(h));
  if (players.every((p) => p.dead) || (players.every((p) => p.dead || p.downed) && !helper)) return w.endRun(false);
  const here = players.filter((p) => !p.mem.absent); w.mem.forsaken = here.length && here.every((p) => p.dead) && !helper ? ((w.mem.forsaken as number | undefined) ?? 0) + dt : 0; if (w.mem.forsaken > FORSAKEN) w.endRun(false);
}
