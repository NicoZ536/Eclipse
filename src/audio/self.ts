import { MORNING_STATUS } from './morning';
import { WINTER_STATUS } from './winter';
import type { StatusId } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { Abilities } from '../sim/registry';
import { PRIO, type Cue, type Desk, type Scene } from './desk';
import { MATERIAL } from './hits';

/**
 * Eigene Lage und Lohn (docs/SOUNDDESIGN.md, 2.4). Was ein Zustand ist, wird am Zustand abgelesen und nur an der Flanke gemeldet;
 * so klingt jede Meldung genau einmal, auch beim Koop-Gast, dessen Werte aus Abgleich und Vorhersage stammen.
 */
/** Leben: warnen unter, aufhören über, leiser nach s */ const LOW = 0.3, SAFE = 0.42, WORN = 8;
/** Abklingzeiten ab so vielen s melden ihr Ende */ export const LONG = 6;
/** Zustände am eigenen Helden; nicht genannte bleiben absichtlich stumm */
export const MY_STATUS: Partial<Record<StatusId, string>> = { freeze: 'st_freeze', stun: 'st_stun', root: 'st_root', silence: 'st_silence', curse: 'st_curse', mark: 'st_curse', vulnerable: 'st_curse', empower: 'st_boon', fortify: 'st_boon' };
/** Leises Zeichen beim Einsetzen: nur Beiwerk, damit die Figur auch darin Stoff hat */
export const MY_SOFT: Partial<Record<StatusId, readonly [name: string, db: number, rate: number]>> = { ...WINTER_STATUS, heat: ['imp_fire', -10, 0.8], dazzled: ['imp_arcane', -8, 1.2], ...MORNING_STATUS, chill: ['imp_ice', -7, 0.8], wet: ['step_water', 5, 0.8], shock: ['imp_lightning', -8, 1.2], bleed: ['bd_light', -12, 0.7], burn: ['imp_fire', -6, 1.1], poison: ['imp_poison', -6, 1], invisible: ['dodge', -4, 0.62], soulbind: ['imp_soul', -2, 0.8], haste: ['swing_light', -1, 0.75], enrage: ['st_boon', -2, 0.8] };
/** … und an Gegnern in der Nähe */ const FOE_STATUS: Partial<Record<StatusId, string>> = { freeze: 'st_freeze', stun: 'st_stun', root: 'st_root' };
/** So lange muss ein Zustand weg gewesen sein, um neu zu gelten: Der Abgleich im Koop lässt ihn kurz flackern. Leise Zeichen kehren seltener wieder. */ const GONE = 0.4, SOFT_GONE = 3;

/** Ruf des gefallenen Partners */ const CALL = 4;
const WHIRL = [{ key: 'whirl', every: 0.35 }], HEAL = [{ key: 'heal', every: 1 }], HEALED = [{ key: 'heal:ally', every: 2 }], ABSORB = [{ key: 'absorb', every: 0.25 }], HALF = [{ key: 'deny', every: 0.5 }], READY = [{ key: 'cd_ready', every: 0.4 }], POP = [{ key: 'pop', every: 0.5 }], GAIN = [{ key: 'gain', every: 0.3 }], FLAT: never[] = [], SOFT = [{ key: 'soft:me', every: 0.6 }];

export class Self {
  private id = 0; private low = 0; private beat = 0; private ult = false; private spent = false; private downed = false; private shield = 0; private hit = -9; private evade = false; private perfect = false; private guard = -9; private broken = false; private time = 0;
  private waiting = new Map<string, number>(); private held = new Map<string, number>(); private fallen = new Map<number, { next: number; n: number }>(); private foe: number[] = [];
  reset() { this.id = 0; this.waiting.clear(); this.held.clear(); this.fallen.clear(); this.foe.length = 0; this.evade = this.perfect = this.broken = false; }

  handle(e: SimEvent, me: Actor | undefined, find: (id: number) => Actor | undefined, desk: Desk) {
    const own = (name: string, prio: Cue['prio'], o: Partial<Cue> = {}) => desk.play({ name, bus: 'own', prio, ...o });
    switch (e.type) {
      case 'parry': {
        if (!me) break; const src = find(e.srcId); if (e.dstId !== me.id) { desk.play({ name: 'pr_ally', bus: 'ally', prio: PRIO.normal, at: { x: e.x, z: e.z } }); break; }
        own('pr_hit', PRIO.key, { limits: FLAT }); own('pr_gold', PRIO.key, { when: 0.03, limits: FLAT }); const hard = !!src && (!!src.boss || strong(src)); if (hard) own('pr_heavy', PRIO.key, { limits: FLAT }); desk.duck.trigger(hard ? 'parryHeavy' : 'parry'); break;
      }
      case 'miss': if (me && e.dstId === me.id && e.reason === 'dodge') { this.evade = true; /* der Schlag geht ins Leere, die Luft wirbelt */ own('dodge', PRIO.back, { db: -6, rate: 1.38, limits: WHIRL }); } break;
      case 'fx': if (!me) break; if (e.fx === 'perfect_dodge' && Math.hypot(e.x - me.x, e.z - me.z) < 3) this.perfect = true; else if (e.fx === 'last_stand' || e.fx === 'last_watch') { const mine = Math.hypot(e.x - me.x, e.z - me.z) < 0.6; desk.play({ name: 'revive', bus: mine ? 'own' : 'ally', prio: mine ? PRIO.key : PRIO.normal, at: mine ? undefined : { x: e.x, z: e.z }, rate: 1.12, limits: FLAT }); } /* dem Tod entgangen */ else if (e.fx === 'shot_absorbed') desk.play({ name: 'sh_absorb', bus: 'own', prio: PRIO.normal, at: { x: e.x, z: e.z }, db: -3, limits: ABSORB }); break;
      case 'dodge': { const mine = e.actorId === me?.id, a = find(e.actorId); desk.play({ name: 'dodge', bus: mine ? 'own' : 'ally', prio: mine ? PRIO.own : PRIO.back, at: mine || !a ? undefined : { x: a.x, z: a.z }, db: mine ? 0 : -6 }); break; }
      case 'denied': if (e.playerId === me?.id) { if (e.reason === 'stamina') own('no_stamina', PRIO.own, { limits: HALF }); else if (e.reason === 'cooldown' || e.reason === 'energy') own('no_ready', PRIO.normal, { limits: HALF }); } break;
      case 'stagger': if (me && e.actorId === me.id && this.time - this.guard < 0.3) { own('guard_break', PRIO.key, { limits: FLAT }); this.spent = true; } break;
      case 'revived': own('revive', e.actorId === me?.id ? PRIO.key : PRIO.own); break;
      case 'heal': if (e.amount >= 5) { const mine = e.dstId === me?.id, a = find(e.dstId); desk.play({ name: 'heal', bus: mine ? 'own' : 'ally', prio: PRIO.normal, at: mine || !a ? undefined : { x: a.x, z: a.z }, db: (mine ? 0 : -4) + swell(e.amount, a), limits: mine ? HEAL : HEALED }); } break;
      case 'hit': if (e.dstId === me?.id) this.hit = this.time; break;
      case 'status': {
        const n = e.on ? FOE_STATUS[e.status] : undefined; if (!n || !me) break; const a = find(e.actorId); if (!a || a.team === 'heroes' || Math.hypot(a.x - me.x, a.z - me.z) > 10) break;
        while (this.foe.length && this.time - this.foe[0]! > 0.3) this.foe.shift(); if (this.foe.length >= 2) break; this.foe.push(this.time); desk.play({ name: n, bus: 'foe', prio: PRIO.normal, at: { x: a.x, z: a.z }, db: -2, limits: FLAT }); break;
      }
    }
  }

  private desk: Desk | null = null; private own = (name: string, prio: Cue['prio'], o: Partial<Cue> = {}) => { this.desk?.play({ name, bus: 'own', prio, ...o }); };
  update(s: Scene, desk: Desk) {
    const me = s.me; this.time = s.now; this.partners(s, desk); if (!me) { this.evade = this.perfect = false; return; }
    this.desk = desk; const { own } = this, first = this.id !== me.id;
    if (first) { this.reset(); this.id = me.id; this.low = this.beat = 0; this.ult = me.ult >= 100; this.spent = me.stamina < 1; this.downed = false; this.shield = me.shield; }
    if (this.evade && this.perfect) { own('pd_in', PRIO.key, { limits: FLAT }); own('pd_chime', PRIO.key, { when: 0.06, limits: FLAT }); desk.duck.trigger('dodgePerfect'); } this.evade = this.perfect = false;
    if (me.guarding) this.guard = s.now;

    // am Boden
    if (me.downed && !this.downed) own('down_self', PRIO.key, { limits: FLAT }); this.downed = me.downed; desk.duck.hold('downed', me.downed); if (me.downed) desk.loop('down', { name: 'down_loop', bus: 'own', send: 0, fade: 0.4 });

    // wenig Leben: jedes zweite Viertel der Musik, ohne Musik alle 0,9 s
    const life = me.hp / Math.max(1, me.stats.maxHp); if (me.downed || me.dead || life > SAFE) this.low = 0; else if (life < LOW && !this.low) { this.low = s.now; this.beat = 0; }
    if (this.low && s.now >= this.beat - 0.04) { const b = s.beat?.() ?? null, when = b !== null && b < 0.9 ? b : 0; own('low_hp', PRIO.own, { when, db: s.now - this.low > WORN ? -6 : 0, limits: FLAT }); this.beat = s.now + when + (b === null ? 0.9 : 0.6); }

    if (me.ult >= 100 && !this.ult) { this.ult = true; own('ult_ready', PRIO.key, { limits: FLAT }); } else if (me.ult < 90) this.ult = false;
    if (me.stamina < 1 && !this.spent) { this.spent = true; if (!me.downed) own('no_stamina', PRIO.own, { limits: HALF }); } else if (me.stamina > 20) this.spent = false;
    if (me.shield > this.shield + me.stats.maxHp * 0.01 && !first) own('sh_gain', PRIO.normal, { limits: GAIN }); else if (me.shield <= 0 && this.shield > me.stats.maxHp * 0.02 && s.now - this.hit < 0.2) own('el_shield_pop', PRIO.own, { rate: 1.1, limits: POP }); this.shield = me.shield;
    this.ready(me, first, own); this.states(me, s.now, first, own);
  }
  /** Lange Abklingzeiten: Wer einmal deutlich wartete, meldet sein Ende genau einmal. */
  private ready(me: Actor, first: boolean, own: (n: string, p: Cue['prio'], o?: Partial<Cue>) => void) {
    for (const k in me.cooldowns) { const v = me.cooldowns[k]!; if (v > 1) { if (!this.waiting.has(k) && (Abilities.find(k)?.cooldown ?? 0) >= LONG) this.waiting.set(k, v); } }
    if (this.waiting.size) for (const k of this.waiting.keys()) if ((me.cooldowns[k] ?? 0) <= 0) { this.waiting.delete(k); if (!first && !me.downed) own('cd_ready', PRIO.back, { limits: READY }); }
  }
  private states(me: Actor, now: number, first: boolean, own: (n: string, p: Cue['prio'], o?: Partial<Cue>) => void) {
    for (const x of me.statuses) { const n = MY_STATUS[x.id]; if (!n) { const f = MY_SOFT[x.id]; if (!f) continue; const was = this.held.get(x.id); this.held.set(x.id, now); if (!first && (was === undefined || now - was >= SOFT_GONE)) own(f[0], PRIO.back, { db: f[1], rate: f[2], limits: SOFT }); continue; } const was = this.held.get(n); this.held.set(n, now); if (first || (was !== undefined && now - was < GONE)) continue; own(n, n === 'st_boon' ? PRIO.normal : PRIO.own, { limits: FLAT, db: n === 'st_boon' ? 0 : 2 }); }
  }
  /** Gefallene Mitspieler rufen aus ihrer Richtung, alle 4 s leiser. */
  private partners(s: Scene, desk: Desk) {
    const me = s.g.localId;
    for (const a of s.g.state.actors) {
      if (a.team !== 'heroes' || a.id === me || (a.kind !== 'player' && a.kind !== 'companion')) continue; const f = this.fallen.get(a.id);
      if (!a.downed || a.dead) { if (f) this.fallen.delete(a.id); continue; } if (f && s.now < f.next) continue; const n = f ? f.n + 1 : 0; this.fallen.set(a.id, { next: s.now + CALL, n });
      desk.play({ name: 'down_ally', bus: 'danger', prio: n ? PRIO.normal : PRIO.key, at: { x: a.x, z: a.z }, far: true, db: Math.max(-12, -4 * n), limits: FLAT });
    }
  }
}
/** Tropfen leiser, eine echte Heilung voller: −2 bis +2 dB */ const swell = (n: number, a: Actor | undefined) => (a?.stats?.maxHp ? Math.max(-2, Math.min(2, (n / a.stats.maxHp - 0.12) * 16)) : 0);
/** Schwerer Angriff, nach der laufenden Handlung beurteilt */
const strong = (a: Actor) => { const d = a.action && Abilities.find(a.action.id); return !!d && (!!d.unblockable || !!d.hits?.some((h) => h.heavy)) && a.defId in MATERIAL; };
