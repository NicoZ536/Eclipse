import { bodyOf } from './wardens';
import type { BossId } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { BossBody } from './bossBody';
import { BOSS_CUES, BOSS_HOW } from './danger';
import { PRIO, type Cue, type Desk, type Scene } from './desk';

/**
 * Uhr der Bosskämpfe (docs/SOUNDDESIGN.md, 4): Auftritt, Wandlung, Schadensfenster, lange Kanäle, Tod.
 * Musik und Akzente laufen im selben Takt über score.ts. Kanäle werden am Zustand abgelesen, damit Abbruch und Koop-Gast von selbst stimmen.
 */
/** Zeiten nach dem Ereignis in s */ export const CLOCK = { /** Stille vor dem Ruf */ roar: 0.5, /** Bis die Musik einsetzt, gehört der Raum ihm */ hush: 2.4, /** Stille nach dem Todesschlag */ death: 0.35, /** Er kniet, nachdem man hört, warum */ kneel: 0.18, /** Einatmen vor dem Ende des Schadensfensters */ inhale: 0.7, /** Nach dem Schrei der Wandlung zieht die Finsternis auf */ shift: 1.25 };
/** Lange Kanäle: Schleife, Rate von bis, Pegel von bis */
const CHANNEL: Record<string, { name: string; rate: [number, number]; db: [number, number] }> = {
  fg_judgement: { name: 'fg_judge_loop', rate: [0.8, 1.35], db: [-4, 3] }, at_forge: { name: 'at_bellows', rate: [0.85, 1.3], db: [-3, 3] }, eh_sealed: { name: 'eh_sealed_loop', rate: [0.8, 1.4], db: [-4, 3] }, do_drown: { name: '', rate: [1, 1], db: [0, 0] },
};
/** Warum er fällt: Klang je Ursache */
const FALL: Record<string, string> = { wall_crash: 'hs_wall', thorn_snare: 'hs_snared', shield_break: 'at_ward_break', fg_judgement: 'fg_kneel', eh_sealed: 'eh_open' };
const DEFAULT_FALL: Partial<Record<BossId, string>> = { drowned_oracle: 'do_gasp', eclipse_heart: 'eh_open' };
/** Verfehlte Rituale: Effekt -> Klang */ const DOOM: Record<string, string> = { eclipse_nova: 'fg_doom', white_heat_nova: 'at_white', heart_collapse: 'heart_collapse' };
const RUSH = new Set(['hs_charge', 'hs_mistrun', 'hs_stampede']);
/** Je vollem Siegel verliert der Kanal so viele dB */ const SEALED = 5;
/** Herzschläge je Minute ohne Takt, je Phase */ const PULSE = [46, 60, 76];
/** So kurz vorher wird ein Herzschlag bestellt, so spät darf er höchstens kommen, s */ const AHEAD = 0.1, LAG = 0.15;
/** Ab hier dringt das Wasser ins Ohr */ const FLOODED = 2;
/** Der Hirsch bleibt so lange nach dem letzten Lauf im Nebel */ const MIST = 1.3;
const FLAT: never[] = [], /** Raserei und Stärkung kommen auch zusammen */ GROWN = [{ key: 'boss_empower', every: 1 }], /** Abprallen */ WARD: Partial<Cue> = { prio: PRIO.normal, limits: [{ key: 'ward:boss', every: 0.15 }] };
/** Er ist plötzlich woanders: Klang am neuen Ort, je Effekt */
const ARRIVE: Record<string, string> = { mist_step: 'hs_mist_out', shadowstep: 'fg_fade_in', tide_step: 'do_fade_in', heart_fold: 'eh_fold_in' };
/** Der Effekt gehört dem Boss, wenn er so nah dabei steht, m */ const SELF = 2;
/** Nach dem Einschlag des Rituals, nach dem ersten Hammerschlag, nach der Ansage, je weiteres Siegel und Spiegelbild, in s */ const POWER = 0.6, PLATE = 0.5, FIRST_SEAL = 0.25, NEXT_SEAL = 0.14, NEXT_IMAGE = 0.06;
/** Gleiten: ab diesem Tempo hörbar, volle Lautstärke bei diesem, m/s */ const GLIDE = [0.4, 3] as const;

export class BossClock {
  private id: BossId | null = null; private last = ''; private cause = { name: '', at: -9 }; private warned = false; private now = 0; private down = false; private open = false; private strokes = 0; private toll = 0; private mist = -9; private gap = 0; private bar = -9; private beat = 0; /** offene Herzschläge dieses Takts, Kontextzeit; negativ: leiser Nachschlag */ private beats: number[] = []; private seals = new Map<number, number>(); /** wann sich ein neues Siegel meldet */ private due = new Map<number, number>(); private images = new Set<number>(); private body = new BossBody(); private boss: Actor | null = null; private step = ''; /** wird wieder verwundbar */ private freed = false; private shield = 0; private mirrors = 0; private pace = 0; private hero: Actor | undefined; /** gefallener Zwischenboss: Sein Ende meldet kein `bossDown` */ private fell: { id: BossId; x: number; z: number } | null = null;
  reset() { this.body.reset(); this.fell = null; this.hero = undefined; this.id = null; this.last = ''; this.cause = { name: '', at: -9 }; this.warned = this.down = this.open = false; this.strokes = this.toll = this.beat = 0; this.mist = this.bar = -9; this.gap = 0; this.beats.length = 0; this.seals.clear(); this.due.clear(); this.images.clear(); this.boss = null; this.step = ''; this.freed = false; this.shield = this.mirrors = this.pace = 0; }
  /** Er liegt offen da: eigene Treffer klingen voller. */ get exposed() { return this.open; }

  /** true, wenn das Ereignis damit erledigt ist */
  handle(e: SimEvent, find: (id: number) => Actor | undefined, desk: Desk): boolean {
    const say = (name: string, at?: { x: number; z: number }, o: Partial<Cue> = {}) => desk.play({ name, bus: 'boss', prio: PRIO.own, at: at && { x: at.x, z: at.z }, far: true, limits: FLAT, ...o });
    switch (e.type) {
      case 'bossIntro': say(`boss_${e.bossId}_roar`, undefined, { prio: PRIO.key, when: CLOCK.roar }); desk.duck.trigger('bossCall', CLOCK.hush); return true;
      case 'bossPhase': desk.stop('heart', 0.05); desk.stop('fall', 0.1); say(`boss_${e.bossId}_phase`, undefined, { prio: PRIO.key }); say('eclipse_shift', undefined, { when: CLOCK.shift, db: 5 }); desk.duck.trigger('bossPhase'); this.cause.name = ''; return true;
      case 'bossDown': this.fell = null; this.down = true; desk.stop('heart', 0.05); say(`boss_${e.bossId}_death`, undefined, { prio: PRIO.key, when: CLOCK.death }); return true;
      case 'death': if (e.boss && !this.down) this.fell = { id: e.defId as BossId, x: e.x, z: e.z }; if (e.defId !== 'mirror_image') return e.boss; say('do_mirror_off', e, { prio: PRIO.normal, limits: [{ key: 'mirror', every: 0.15 }] }); return true;
      case 'cast': {
        const a = find(e.actorId); if (!a?.boss) return a?.defId === 'mirror_image'; if (e.phase !== 'active') return true; const n = BOSS_CUES[e.ability]?.[1]; const how = BOSS_HOW[e.ability]; if (n) say(n, a, { limits: [{ key: n, every: 0.1 }], follow: RUSH.has(e.ability) ? a.id : undefined, ...how?.hit }); if (how?.more) for (const m of how.more) say(m.name, a, m); if (e.ability === 'hs_vanish') this.mist = this.now + MIST; return true;
      }
      case 'bark': { if (find(e.actorId)?.boss) this.body.speak(this.now, desk); return false; }
      case 'stagger': { const a = find(e.actorId); if (!a?.boss) return false; this.fall(a, desk, say); return true; }
      // Treffer auf Unverwundbare prallen ab, damit man es merkt
      case 'miss': { const a = e.reason === 'invulnerable' ? find(e.dstId) : undefined; if (a?.boss && !a.dead) say('ward_deflect', a, WARD); return false; }
      // Stärker geworden, wieder schwach, wieder verwundbar
      case 'status': { const a = find(e.actorId); if (!a?.boss || a.dead) return false; if (e.status === 'invulnerable') { if (!e.on) this.freed = true; } else if (e.status === 'empower' || e.status === 'enrage') { if (e.on) say('boss_empower', a, { when: POWER, limits: GROWN }); else say('boss_open', a, { rate: 0.85, db: -6 }); } else return false; return true; }
      case 'fx': {
        const boss = this.id; if (!boss) return false; if (e.fx === 'mirror_ward') { say('ward_deflect', e, { ...WARD, rate: 1.2 }); return true; } if (e.fx === 'shot_absorbed' && !this.open) { say('ward_deflect', e, { ...WARD, rate: 1.35, db: -4 }); return true; }
        const come = ARRIVE[e.fx]; if (come && e.x2 !== undefined && e.z2 !== undefined) { const b = this.boss, to = { x: e.x2, z: e.z2 }; if (!b || Math.min(Math.hypot(b.x - to.x, b.z - to.z), Math.hypot(b.x - e.x, b.z - e.z)) > SELF) return false; say(come, to); return true; }
        /* gleich verlischt das Licht, das vor der Finsternis schützt */ if (e.fx === 'light_fades') { say('eh_light_fade', e, { prio: PRIO.key }); return true; }
        if (e.fx === 'mirror_rise') { say('do_fade_in', e, { prio: PRIO.normal, rate: 1.25, db: -5, when: NEXT_IMAGE * (1 + this.mirrors++) }); return true; }
        if (e.fx === 'dark_bite') { const me = this.hero; if (me && Math.hypot(e.x - me.x, e.z - me.z) < 0.3) desk.play({ name: 'imp_dark', bus: 'own', prio: PRIO.normal, db: 2, rate: 0.85, limits: [{ key: 'bite', every: 0.4 }] }); return true; }
        if (e.fx === 'flood_burst' && boss === 'drowned_oracle') { say('flood_burst', undefined, { prio: PRIO.key, limits: [{ key: 'flood_burst', every: 0.3 }] }); return true; } if (FALL[e.fx]) { this.cause = { name: e.fx, at: this.now }; return true; }
        if (e.fx === 'eclipse_nova' && this.last !== 'fg_judgement') return false; const doom = DOOM[e.fx]; if (doom) { say(doom, e, { prio: PRIO.key }); return true; }
        if (e.fx === 'forge_strike') { say('at_blow', e, { rate: 1 + 0.03 * this.strokes++, db: -3 }); return true; } if (e.fx === 'seal_complete') { say('fg_seal_done', e); return true; }
        return e.fx === 'forge_slam' || /* sonst ist es der Wasserstoß eines Fundstücks (gifts.ts) */ (e.fx === 'water_burst' && this.boss?.action?.id === 'do_undertow' && Math.hypot(this.boss.x - e.x, this.boss.z - e.z) < 1) || e.fx === 'eclipse_burst' || e.fx === 'slam'; // das trägt schon der Schlag selbst
      }
    }
    return false;
  }
  /** Schadensfenster: erst die Ursache, dann das Knie. */
  private fall(a: Actor, desk: Desk, say: (n: string, at?: Actor, o?: Partial<Cue>) => void) {
    const c = this.cause, id = a.boss!.id, why = (this.now - c.at < 0.3 ? FALL[c.name] : undefined) ?? FALL[this.last] ?? DEFAULT_FALL[bodyOf(id)]; c.name = ''; c.at = -9; this.open = true; this.warned = false; desk.stop('heart', 0.05);
    if (why) say(why, a, { id: 'fall', prio: PRIO.key }); say('stag_boss', a, { id: 'fall', when: why ? CLOCK.kneel : 0, db: why ? -2 : 0 }); desk.duck.trigger('expose');
  }

  /** Schwerer Treffer auf den Boss */ struck(a: Actor, desk: Desk) { this.body.hurt(a, this.now, desk); }

  update(s: Scene, landed: boolean, desk: Desk) {
    this.now = s.now; this.hero = s.me; if (this.down) { this.down = false; if (!landed) desk.play({ name: 'bd_kill', bus: 'own', prio: PRIO.key, limits: FLAT }); }
    if (this.fell) { const { id, x, z } = this.fell; this.fell = null; desk.stop('heart', 0.05); desk.play({ name: `boss_${id}_death`, bus: 'boss', prio: PRIO.key, at: { x, z }, far: true, when: CLOCK.death, limits: FLAT }); }
    const b = s.boss, { duck } = desk; this.id = b?.boss?.id ?? null; this.boss = b; this.mirrors = 0; if (!b || !this.id) { this.freed = false; this.step = ''; this.open = false; duck.hold('mist', false); duck.hold('drown', false); duck.hold('bossChannel', false); return; }
    const act = b.action, at = { x: b.x, z: b.z }, id = act?.id ?? '', channel = act?.phase === 'windup' ? CHANNEL[id] : undefined;
    this.turn(b, id, desk);
    // Schadensfenster
    this.open = id === 'stagger'; if (this.open) { const left = act!.windup + act!.active + act!.recover - act!.t; if (!this.warned && left <= CLOCK.inhale + 0.02 && left > 0.3) { this.warned = true; desk.play({ name: 'expose_in', bus: 'boss', prio: PRIO.own, at, far: true, limits: FLAT }); } }
    this.body.update(b, s, this.open, desk);
    // Kanäle
    duck.hold('bossChannel', !!channel); const full = this.sealsOf(s, desk);
    if (channel?.name) { const k = Math.min(1, act!.t / act!.windup), mix = ([x, y]: [number, number]) => x + (y - x) * k; desk.loop('channel', { name: channel.name, bus: 'boss', at, range: 40, rate: mix(channel.rate), db: mix(channel.db) - full * SEALED, fade: 0.12, send: 0.4 }); }
    if (id === 'fg_judgement' && channel) { const left = Math.ceil(act!.windup - act!.t); if (left <= 3 && left >= 1 && this.toll !== left) { this.toll = left; desk.play({ name: 'fg_ring', bus: 'boss', prio: PRIO.own, at, far: true, rate: 0.8, db: -5, limits: FLAT }); } } else this.toll = 0;
    if (id !== 'at_forge') this.strokes = 0; this.last = id && id !== 'stagger' ? id : this.last;
    this.stag(b, s, id, desk); this.oracle(b, s, act?.t ?? 0, id === 'do_drown' && !!channel, desk); if (this.id === 'eclipse_heart') this.heart(b, s, desk);
  }
  /** Was am Wechsel seines Zustands hängt: Landung, Rutschen, Panzer, Ende des Schutzes. */
  private turn(b: Actor, id: string, desk: Desk) {
    const at = { x: b.x, z: b.z }, step = id ? `${id}:${b.action!.phase}` : '', was = this.step; this.step = step; const say = (name: string, o: Partial<Cue> = {}) => desk.play({ name, bus: 'boss', prio: PRIO.own, at, far: true, limits: FLAT, ...o });
    if (step !== was && was.endsWith(':active') && id !== 'stagger' && b.boss!.transition <= 0) { const old = was.slice(0, -7); if (old === 'hs_bound') say('hs_land'); /* ein Lauf, der ins Leere geht */ else if (RUSH.has(old) && this.now - this.cause.at > 0.3) say('hs_skid', { prio: PRIO.normal }); }
    if (b.shield > 0 && this.shield <= 0 && this.id === 'ash_tyrant') say('at_ward_on', { when: PLATE, id: 'plate' }); else if (b.shield <= 0 && this.shield > 0) desk.stop('plate', 0.05); this.shield = b.shield;
    // Reißt ihn ein Schadensfenster auf, sagt das schon der Sturz; aus dem Nebel tritt er mit eigenem Klang.
    if (this.freed) { this.freed = false; if (id !== 'stagger' && id !== 'hs_mistrun') say('boss_open'); }
  }
  /** Siegel laden: je Kreis eine Schleife, die mit der Ladung steigt. Liefert, wie viele voll sind. */
  private sealsOf(s: Scene, desk: Desk): number {
    let full = 0, any = false; for (const z of s.g.state.zones) { if (z.look !== 'seal') continue; if (!this.seals.has(z.id)) this.due.set(z.id, s.now + FIRST_SEAL + NEXT_SEAL * this.seals.size); any = true; const due = this.due.get(z.id); if (due !== undefined && s.now >= due) { const n = this.seals.size - this.due.size; this.due.delete(z.id); desk.play({ name: 'seal_appear', bus: 'boss', prio: n ? PRIO.own : PRIO.key, at: { x: z.x, z: z.z }, far: true, rate: 1 + 0.06 * n, limits: FLAT }); } const p = z.progress ?? 0, was = this.seals.get(z.id) ?? 0; this.seals.set(z.id, p); if (p >= 1) full++; else if (p > was) desk.loop(`seal:${z.id}`, { name: 'fg_seal_on', bus: 'boss', at: { x: z.x, z: z.z }, range: 24, rate: 0.85 + 0.4 * p, fade: 0.2, send: 0.2 }); }
    if (!any) { this.seals.clear(); this.due.clear(); } return full;
  }
  /** Im Nebel spielt man nach Gehör: Hufe, die beim Näherkommen schneller klingen, sonst fast nichts. */
  private stag(b: Actor, s: Scene, id: string, desk: Desk) {
    if (id === 'hs_mistrun' || id === 'hs_vanish') this.mist = s.now + MIST; desk.duck.hold('mist', s.now < this.mist && id !== 'stagger');
    const me = s.me, gap = me ? Math.hypot(b.x - me.x, b.z - me.z) : 0, near = s.dt > 0 ? (this.gap - gap) / s.dt : 0; this.gap = gap;
    if (RUSH.has(id) && b.action!.phase === 'active') desk.loop('hooves', { name: 'hs_hooves', bus: 'boss', at: { x: b.x, z: b.z }, range: 60, rate: Math.max(0.8, Math.min(1.45, 1 + 0.02 * near)), fade: 0.15, send: 0.3 });
  }
  /** Nur das echte Bild weint; unter Wasser wird alles dumpf, in der Luftblase sofort klar. */
  private oracle(b: Actor, s: Scene, t: number, drowning: boolean, desk: Desk) {
    if (this.id === 'drowned_oracle') { const v = b.action || b.boss!.transition > 0 ? 0 : Math.hypot(b.vx, b.vz); this.pace += (v - this.pace) * Math.min(1, s.dt * 6); if (this.pace > GLIDE[0]) desk.loop('glide', { name: 'do_glide', bus: 'boss', at: { x: b.x, z: b.z }, range: 34, db: 20 * Math.log10(Math.min(1, this.pace / GLIDE[1])), rate: 0.9 + 0.15 * Math.min(1, this.pace / GLIDE[1]), fade: 0.4, send: 0.3 }); }
    const { actors, zones } = s.g.state, me = s.me; if (this.id === 'drowned_oracle' && this.shadows(actors, me, desk)) desk.loop('weep', { name: 'do_weep', bus: 'boss', at: { x: b.x, z: b.z }, range: 34, fade: 0.3, send: 0.3 });
    const safe = !me || zones.some((z) => z.look === 'safe_bubble' && z.shape.k === 'circle' && Math.hypot(z.x - me.x, z.z - me.z) <= z.shape.r + 0.25); desk.duck.hold('drown', drowning && t >= FLOODED && !safe);
  }
  /** Spiegelbilder klirren trocken, die beiden nächsten hört man; so bleibt das weinende Echte herauszuhören. Liefert, ob es welche gibt. */
  private shadows(actors: readonly Actor[], me: Actor | undefined, desk: Desk): boolean {
    let a: Actor | null = null, b: Actor | null = null, da = Infinity, db = Infinity; for (const x of actors) { if (x.defId !== 'mirror_image' || x.dead) continue; const d = me ? Math.hypot(x.x - me.x, x.z - me.z) : 0; if (d < da) { b = a; db = da; a = x; da = d; } else if (d < db) { b = x; db = d; } }
    for (const x of [a, b]) if (x) desk.loop(`image:${x.id}`, { name: 'do_image_loop', bus: 'boss', at: { x: x.x, z: x.z }, range: 22, rate: 0.94 + (x.id % 5) * 0.03, fade: 0.25, send: 0.3 }); return !!a;
  }
  /** Das Herz schwebt: leise im Stand, lauter und heller in Bewegung */
  private hover(b: Actor, s: Scene, desk: Desk) {
    this.pace += ((b.action ? 0 : Math.hypot(b.vx, b.vz)) - this.pace) * Math.min(1, s.dt * 5); const k = Math.min(1, this.pace / GLIDE[1]); desk.loop('hover', { name: 'eh_hover_loop', bus: 'boss', at: { x: b.x, z: b.z }, range: 34, db: -4 + 4 * k, rate: 0.92 + 0.2 * k, fade: 0.6, send: 0.3 });
  }
  /** Der Puls folgt dem Takt der Musik und setzt aus, solange das Herz offen liegt. */
  private heart(b: Actor, s: Scene, desk: Desk) {
    const phase = b.boss!.phase, me = s.me; if (me && s.g.state.zones.some((z) => z.look === 'eclipse_dark' && z.t >= z.arm) && !lit(s, me)) desk.loop('dark', { name: 'eh_dark_loop', bus: 'boss', fade: 0.3, send: 0 });
    if (this.open || b.boss!.transition > 0) { this.beats.length = 0; return; } this.hover(b, s, desk); const wait = s.beat?.(true) ?? null, { beats } = this; let when = 0, len = (60 / PULSE[phase - 1]!) * (phase > 1 ? 2 : 1), fresh = false;
    if (wait === null) { if (s.now >= this.beat) { fresh = true; this.beat = s.now + len; } } else { const one = s.now + wait; if (wait <= 0.1 && one - this.bar >= 0.5) { fresh = true; const since = one - this.bar; if (since > 1 && since < 6) len = since; this.bar = one; this.beat = one + len; when = wait; } }
    if (fresh) { const at = s.now + when; beats.length = 0; beats.push(at); if (phase > 1) beats.push(at + len / 2); if (phase > 2) beats.push(-at - len / 8, -at - (len * 5) / 8); }
    // Jeden Schlag erst kurz vorher bestellen: Weit Vorgeplantes belegt Plätze und müsste jedem Angriff weichen. Nach einem Hänger lieber etwas zu spät als gar nicht.
    for (let i = beats.length - 1; i >= 0; i--) { const soft = beats[i]! < 0, left = Math.abs(beats[i]!) - s.now; if (left > AHEAD) continue; beats.splice(i, 1); if (left > (soft ? -0.03 : -LAG)) desk.play({ name: 'eh_beat', bus: 'boss', prio: soft ? PRIO.back : PRIO.own, slot: soft ? undefined : 'pulse', at: { x: b.x, z: b.z }, far: true, id: 'heart', when: Math.max(0, left), db: soft ? -8 : 0, limits: FLAT }); }
  }
}
/** Steht der Held im Licht? Das geteilte trägt, solange der Partner nah genug ist (progress über 0). */
const lit = (s: Scene, me: Actor) => s.g.state.zones.some((z) => (z.look === 'shared_light' ? z.followId === me.id && (z.progress ?? 0) > 0 : /^(lone|fallen)_light$/.test(z.look)) && z.shape.k === 'circle' && Math.hypot(z.x - me.x, z.z - me.z) <= z.shape.r + 0.2);
