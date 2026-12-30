import { FIGHT as RULE } from '../rules';
import { BTN, TIRED, WINDED } from '../../contracts/sim';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Abilities, Classes } from '../registry';
import { canCast, canDodge, ownTime } from './actions';
import { takeInput } from '../intake';
import { fv } from './effects';
import { angleTo, dist, hypot } from '../../core/math';
import { handsAt, wouldHit } from '../world/peace';

/** So lange merkt sich die Steuerung einen zu frühen Tastendruck. */
const BUFFER = 0.28, /** … und so lange, wenn nur der eigene laufende Waffenschlag im Weg steht */ BUFFER_SWING = 0.75;

const SLOTS: [number, (a: Actor) => string | null][] = [
  [BTN.dodge, () => 'dodge'], [BTN.ult, (a) => a.setup!.ultimate],
  [BTN.a1, (a) => a.setup!.abilities[0]], [BTN.a2, (a) => a.setup!.abilities[1]], [BTN.a3, (a) => a.setup!.abilities[2]], [BTN.a4, (a) => a.setup!.abilities[3]],
  [BTN.special, (a) => a.setup!.special], [BTN.heavy, () => 'heavy'], [BTN.attack, () => 'light'],
];

/** Alles, was zum Kampf gehört */ const FIGHT = SLOTS.reduce<number>((all, [bit]) => all | bit, BTN.guard | BTN.potion), /** In der Zuflucht bleibt davon übrig: bei Kuschel und Gizmo nur das Ausweichen, sonst auch die Waffe; auf dem Trainingsplatz gilt nichts davon */ HOME = { dodge: BTN.dodge, weapon: BTN.dodge | BTN.attack | BTN.heavy } as const, /** s bis zum nächsten gleichen Hinweis */ NOTE = 12, /** … und bis eine gehaltene Taste wieder abgelehnt klingt */ AGAIN = 0.6;
const HINT = { dodge: 'Bei Kuschel und Gizmo ruhen die Waffen.', weapon: 'Fähigkeiten könnt ihr auf dem Trainingsplatz üben.', line: 'Dort sind Kuschel und Gizmo. In ihre Richtung schießt du nicht.' } as const;
function hint(w: World, a: Actor, k: keyof typeof HINT) { const m = (a.mem.hints ??= {}) as Record<string, number>; if (w.state.time < (m[k] ?? 0)) return; m[k] = w.state.time + NOTE; w.toast(a.id, HINT[k], 'info'); }

/** Fähigkeiten, Rollen und schwere Schläge überdauern einen langen Kettenschlag; leichte Klicks verfallen schnell. */
function patience(a: Actor): number {
  const slot = a.mem.buf !== 'light' && a.action ? Abilities.find(a.action.id)?.slot : undefined;
  return slot === 'light' || slot === 'heavy' ? BUFFER_SWING : BUFFER;
}

/** Übersetzt Spielereingaben in Absichten: Flankenerkennung, Eingabepuffer, Angriffsketten. */
export function controlPlayers(w: World, dt: number, list: readonly Actor[] = w.state.actors) {
  for (const a of list) {
    if (a.kind !== 'player' || w.held.has(a.id)) continue; a.mem.clock = ((a.mem.clock as number | undefined) ?? 0) + dt; const now = ownTime(w, a);
    const raw = w.inputs.get(a.id), inp = raw && takeInput(raw, a), i = a.intent; if (inp && inp !== raw) w.inputs.set(a.id, inp); i.cast = null; i.dodge = false;
    if (!inp || a.dead || a.downed) { i.mx = i.mz = 0; i.guard = i.sprint = false; a.mem.prev = inp?.buttons ?? 0; a.mem.buf = null; continue; }
    // An Bord wird gerudert: Die Bewegung gehört dem Boot, Angriffe und Rollen ruhen (world/sea)
    if (w.has(a, 'aboard')) { a.mem.row = { x: inp.mx, z: inp.mz }; i.mx = i.mz = 0; i.guard = i.sprint = false; a.mem.prev = inp.buttons; a.mem.buf = null; if (inp.buttons & BTN.potion & ~(a.mem.sip ?? 0)) drinkPotion(w, a); a.mem.sip = inp.buttons; continue; }
    let b: number = inp.buttons, down = b & ~(a.mem.prev ?? 0); a.mem.prev = b;
    const l = hypot(inp.mx, inp.mz), n = l > 1 ? 1 / l : 1;
    i.mx = inp.mx * n; i.mz = inp.mz * n; i.speed = 1; i.face = null; i.aimX = inp.aimX; i.aimZ = inp.aimZ; i.targetId = inp.targetId;
    i.sprint = !!(b & BTN.sprint) && !(b & WINDED); i.guard = !!(b & BTN.guard);

    // In der Zuflucht wird nicht gekämpft: Übrig bleiben Waffe und Ausweichen, bei Kuschel und Gizmo nur das Ausweichen
    const home = handsAt(w.state, a.x, a.z);
    if (home) {
      const may = HOME[home]; if (down & FIGHT & ~may) { w.emit({ type: 'denied', playerId: a.id, reason: 'none' }); hint(w, a, home); }
      i.guard = false; b &= ~FIGHT | may; down &= ~FIGHT | may; if (a.mem.buf && a.mem.buf !== 'dodge' && !(home === 'weapon' && (a.mem.buf === 'light' || a.mem.buf === 'heavy'))) a.mem.buf = null;
    }

    let want: string | null = null;
    for (const [bit, get] of SLOTS) if (down & bit) { want = get(a); if (!want) w.emit({ type: 'denied', playerId: a.id, reason: 'none' }); break; }
    // Schnelles Klicken auf Angriff verdrängt keine bereits gepufferte Fähigkeit oder Rolle.
    const kept = want === 'light' && a.mem.buf && a.mem.buf !== 'light' && now - a.mem.bufT <= patience(a);
    if (want && !kept) { a.mem.buf = want; a.mem.bufT = now; }
    if (down & BTN.potion) drinkPotion(w, a);
    // Gehaltene Angriffstaste führt die Kette von selbst fort.
    if (!a.mem.buf && b & BTN.attack && !i.guard && (!a.action || a.action.phase === 'recover')) { a.mem.buf = 'light'; a.mem.bufT = now; }
    if (a.mem.buf && now - a.mem.bufT > patience(a)) a.mem.buf = null;
    if (a.mem.buf) consume(w, a);
  }
}

function drinkPotion(w: World, a: Actor) {
  if (w.mem.noPotions) { w.toast(a.id, 'In diesem Auftrag trinkt ihr keine Tränke.', 'info'); return; } /* siehe world/hunts/jobs */
  if (a.potions <= 0 || a.hp >= a.stats.maxHp || a.cooldowns.potion) { w.emit({ type: 'denied', playerId: a.id, reason: a.cooldowns.potion ? 'cooldown' : 'none' }); return; }
  a.potions--; a.cooldowns.potion = RULE.potionRest; w.heal(a, a, a.stats.maxHp * RULE.potion * (1 + fv(a, 'potion_power') / 100)); w.emit({ type: 'fx', fx: 'potion', x: a.x, z: a.z, r: 1, element: 'spirit' });
}

/** Löst den gepufferten Befehl aus, sobald die laufende Aktion es zulässt. */
function consume(w: World, a: Actor) {
  const now = ownTime(w, a), i = a.intent, act = a.action, def = act ? Abilities.find(act.id) : undefined;
  if (w.has(a, 'stun') || w.has(a, 'freeze')) return; // der Druck kurz vor Ende der Betäubung zählt noch
  if (a.mem.buf === 'dodge') {
    if (act?.id === 'stagger' || act?.id === 'dodge') return;
    if (act?.phase === 'active' && !def?.dodgeCancel) return;
    const can = canDodge(w, a), why = can === 'ok' && (w.inputs.get(a.id)?.buttons ?? 0) & TIRED ? 'stamina' : can; a.mem.buf = null;
    if (why === 'ok') i.dodge = true; else w.emit({ type: 'denied', playerId: a.id, reason: why });
    return;
  }
  if (act) {
    if (act.phase !== 'recover' || act.id === 'stagger' || act.id === 'hit') return;
    if (def?.commit && act.t - act.windup - act.active < def.commit / (def.hasted ? a.stats.attackSpeed : 1)) return;
  }
  const id = resolve(w, a, def?.slot === 'light' ? def.id : null), d = Abilities.get(id), why = canCast(w, a, d);
  // Niemand schießt auf Kuschel und Gizmo; Nahkämpfer kommen mit ihrer Reichweite ohnehin nicht bis zu ihnen
  if (w.state.run.phase === 'hub' && wouldHit(w.state, a.x, a.z, d, dist(a.x, a.z, i.aimX, i.aimZ) > 0.05 ? angleTo(a.x, a.z, i.aimX, i.aimZ) : a.facing, dist(a.x, a.z, i.aimX, i.aimZ))) {
    a.mem.buf = null; if (w.state.time >= (a.mem.lineT ?? 0)) { a.mem.lineT = w.state.time + AGAIN; w.emit({ type: 'denied', playerId: a.id, reason: 'none' }); hint(w, a, 'line'); } return;
  }
  // Kurz vor Ablauf der Abklingzeit wartet der Puffer, statt abzulehnen.
  if (why === 'cooldown' && a.cooldowns[id]! < BUFFER - (now - a.mem.bufT)) return;
  const silent = a.mem.buf === 'light'; a.mem.buf = null;
  if (why !== 'ok') { if (!silent) w.emit({ type: 'denied', playerId: a.id, reason: why }); return; }
  if (d.slot === 'light') { a.mem.lastLight = id; a.mem.lastLightT = now + d.windup + d.active + d.recover; }
  i.cast = id;
}

/** Setzt 'light'/'heavy' in die Fähigkeit der Waffe um; leichte Ketten laufen auch nach kurzer Pause oder Rolle weiter. */
function resolve(w: World, a: Actor, running: string | null): string {
  const su = a.setup!, weapons = Classes.get(su.classId).weapons, wp = weapons.find((x) => x.type === su.weapon) ?? weapons[0]!;
  if (a.mem.buf === 'heavy') return wp.heavy;
  if (a.mem.buf !== 'light') return a.mem.buf;
  const last = running ?? (a.mem.lastLight && ownTime(w, a) - a.mem.lastLightT < 0.45 ? a.mem.lastLight : null), cur = last ? Abilities.find(last) : undefined;
  return cur?.slot === 'light' && cur.next ? cur.next : wp.light;
}
