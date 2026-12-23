/** Block B: Gefahr, Treffer, Bögen, eigene Lage, Zonen und Bossuhr an der echten Simulation (docs/SOUNDDESIGN.md, 11). */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Combat } from '../src/audio/combat';
import { BOSS_CUES, GEFAHR, goOf } from '../src/audio/danger';
import type { Cue, Desk, LoopCue, Scene } from '../src/audio/desk';
import { LAYERS, weightOf, type Weight } from '../src/audio/hits';
import { KITS, kitOf } from '../src/audio/kits';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { WorldMood } from '../src/audio/mood';
import { ZONE_LOOP, nearest } from '../src/audio/zones';
import { BOSS_IDS, MIDBOSS_IDS, CLASS_WEAPONS, MINI_BOSS_IDS, type ClassId, type EnemyId } from '../src/contracts/ids';
import type { Actor, SimEvent, Zone } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { tryCast } from '../src/sim/combat/actions';
import { stagger } from '../src/sim/combat/damage';
import { Abilities, Classes, Enemies } from '../src/sim/registry';
import { arena, buddy, foe } from './combat.kit';

const DT = 1 / 60; interface Heard { t: number; cue: Cue }
/** Klangregie neben der echten Welt: je Simulationsschritt ein Bild */
class Stage {
  heard: Heard[] = []; stops: { t: number; id: string }[] = []; bends: { t: number; id: string; end: number }[] = []; loops: { t: number; id: string; c: LoopCue }[] = []; ducks: { t: number; name: string; on?: boolean }[] = []; events: { t: number; e: SimEvent }[] = [];
  readonly combat = new Combat(); private held = new Map<string, boolean>(); beat: Scene['beat']; phone = false;
  readonly desk = { play: (cue: Cue) => this.heard.push({ t: this.now, cue }), stop: (id: string) => this.stops.push({ t: this.now, id }), retime: (id: string, end: number) => this.bends.push({ t: this.now, id, end }), loop: (id: string, c: LoopCue) => this.loops.push({ t: this.now, id, c: { ...c, at: c.at && { ...c.at } } }), duck: { trigger: (name: string) => this.ducks.push({ t: this.now, name }), hold: (name: string, on: boolean) => { if (!!this.held.get(name) !== on) { this.held.set(name, on); this.ducks.push({ t: this.now, name, on }); } }, release() {} } } as unknown as Desk;
  constructor(readonly w: World, readonly me: Actor, /** Koop-Gast: Ereignisse eigener Zustände fehlen */ readonly guest = false) { this.frame([]); this.heard.length = 0; }
  get now() { return this.w.state.time; }
  get g() { return { localId: this.me.id, state: this.w.state, map: this.w.map } as unknown as Scene['g']; }
  frame(events: SimEvent[]) {
    for (const e of events) { this.events.push({ t: this.now, e }); if (!this.guest || e.type !== 'status') this.combat.handle(e, this.g, this.desk); }
    this.combat.update({ g: this.g, screen: 'game', me: this.me, boss: this.w.state.actors.find((a) => a.boss && !a.dead) ?? null, danger: 1, eclipse: 0, now: this.now, dt: DT, room: 'platz', roomIndex: 0, mood: new WorldMood(), phone: this.phone, speaker: this.phone, beat: this.beat }, this.desk);
  }
  run(sec: number, each?: (i: number) => void) { for (let i = 0; i < Math.round(sec * 60); i++) { each?.(i); this.w.step(); this.frame(this.w.drain()); } return this; }
  names(ok: (c: Cue) => boolean = () => true) { return this.heard.filter((h) => ok(h.cue)).map((h) => h.cue.name); }
  at(name: string) { return this.heard.filter((h) => h.cue.name === name).map((h) => h.t + (h.cue.when ?? 0)); }
  clear() { this.heard.length = this.stops.length = this.bends.length = this.loops.length = this.ducks.length = this.events.length = 0; }
}
/** Ein Gegner, der nur tut, was der Test verlangt */
const puppet = (w: World, p: Actor, id: EnemyId, dx = 2.2): Actor => { const e = foe(w, p, dx); if ([...BOSS_IDS, ...MINI_BOSS_IDS].includes(id as any)) e.boss = { id: id as any, phase: 1, transition: 0 } as any; /* sein eigener Kopf spielte sonst mit */ else if (MIDBOSS_IDS.includes(id as any)) e.midboss = { id: id as any, phase: 1, phases: 2, transition: 0 }; else e.defId = id; return e; };
const FOES = Enemies.all().filter((e) => e.abilities.length && (e.id as string) !== 'test_foe');

describe('Angehaltene Welt', () => {
  it('Warnungen enden mit der Pause und melden sich danach mit der Restzeit neu', () => {
    const { w, p } = arena('guardian', { level: 20 }), e = puppet(w, p, 'colossus'), s = new Stage(w, p); p.hp = p.stats.maxHp = 1e6; e.facing = Math.atan2(p.x - e.x, p.z - e.z); expect(tryCast(w, e, 'co_slam', p.x, p.z, p.id)).toBe(true);
    s.run(Abilities.get('co_slam').windup - 0.3); const before = s.names((c) => c.bus === 'danger'); expect(before).toContain('dg_red'); s.clear(); s.combat.rest(s.desk); expect(s.stops.map((x) => x.id)).toEqual(expect.arrayContaining([`dg:${e.id}`, `dg:${e.id}:go`])); expect(s.ducks).toContainEqual(expect.objectContaining({ name: 'danger', on: false }));
    s.clear(); s.run(0.6); const go = s.heard.find((h) => h.cue.name === 'dg_red_go')!, hit = s.events.find((x) => x.e.type === 'cast' && x.e.phase === 'active')!; expect(Math.abs(go.t + go.cue.end! - hit.t)).toBeLessThanOrEqual(0.0201); expect(s.names().filter((n) => n === 'dg_red')).toHaveLength(1);
  });
});
describe('B1 Gefahr', () => {
  it('jede Fähigkeit jedes Gegners hat ein Zeichen oder ist als still vermerkt', () => { const all = new Set(FOES.filter((e) => e.family !== ('companion' as any)).flatMap((e) => e.abilities)); expect(all.size).toBeGreaterThan(60); expect([...all].filter((id) => !(id in GEFAHR))).toEqual([]); for (const b of BOSS_IDS) for (const id of Enemies.get(b).abilities) expect(BOSS_CUES[id], id).toBeDefined(); });
  it.each([false, true])('das „Jetzt“ endet höchstens 20 ms neben dem Wirken (unterkühlt: %s)', (chill) => {
    let n = 0, worst = 0; for (const def of FOES) for (const id of def.abilities) {
      const d = Abilities.find(id); if (!d || !goOf(d) || d.windup < 0.3) continue; const { w, p } = arena('guardian', { level: 20 }), e = puppet(w, p, def.id, Math.min(2.2, d.range || 2.2)), s = new Stage(w, p); p.hp = p.stats.maxHp = 1e6; e.facing = Math.atan2(p.x - e.x, p.z - e.z); if (!tryCast(w, e, id, p.x, p.z, p.id)) continue;
      let landed = 0; s.run(d.windup + 1.6, (i) => { if (!landed && e.action?.id === id && e.action.phase === 'recover') landed = s.now; if (chill && i === Math.floor(d.windup * 30)) w.status(e, 'chill', 4, { src: p }); }); const go = s.heard.find((h) => h.cue.name === goOf(d)), hit = s.events.find((x) => x.e.type === 'cast' && x.e.ability === id && x.e.phase === 'active'); if (!hit) continue; if (!go) { if (id === 'at_leap') continue; throw new Error(`${id}: kein Jetzt`); }
      const last = s.bends.filter((b) => b.id === go.cue.id).at(-1), end = last ? last.t + last.end : go.t + go.cue.end!, off = Math.abs(end - (id === 'at_leap' ? landed : hit.t)); worst = Math.max(worst, off); n++; expect(off, id).toBeLessThanOrEqual(0.0201);
    } console.info(`${n} Angriffe, „Jetzt“ höchstens ${(worst * 1000).toFixed(0)} ms neben dem Wirken`); expect(n).toBeGreaterThan(25);
  });
  it('bricht der Angriff ab, verstummt auch Geplantes', () => { const { w, p } = arena('guardian'), e = puppet(w, p, 'colossus'), s = new Stage(w, p); tryCast(w, e, 'co_slam', p.x, p.z, p.id); const d = Abilities.get('co_slam'); s.run(d.windup - 0.15); expect(s.names()).toContain('dg_red'); expect(s.names()).toContain('dg_red_go'); s.clear(); e.action = null; s.run(0.1); expect(s.stops.map((x) => x.id)).toEqual([`dg:${e.id}`, `dg:${e.id}:go`]); expect(s.names((c) => c.name.startsWith('dg_red'))).toEqual([]); });
});

describe('B2 Treffer', () => {
  /** Lautheit der Schichten zusammen, aus den Zielpegeln, dB über dem leichten Treffer */
  const sum = (l: Heard[]) => 10 * Math.log10(l.reduce((a, h) => a + 10 ** ((SOUNDS[h.cue.name]!.level + (h.cue.db ?? 0)) / 10), 0));
  const strike = (stop: number, n = 1, kill = false) => { const { w, p } = arena('guardian', { weapon: 'greatsword' }), foes = Array.from({ length: n }, (_, i) => puppet(w, p, 'lost', 1.6 + i * 0.3)), s = new Stage(w, p); s.phone = true; s.frame(foes.map((f) => ({ type: 'hit', srcId: p.id, dstId: f.id, x: f.x, z: f.z, amount: 5, element: 'physical', heavy: stop > 0.05, crit: false, blocked: false, shielded: false, dot: false, kill, stop }) as unknown as SimEvent)); return s; };
  it('Gewicht folgt dem Trefferstopp, die Schichten ergeben 0, +4 und +5 dB', () => {
    expect([0, 0.03, 0.05, 0.07, 0.09, 0.11].map(weightOf)).toEqual(['light', 'light', 'light', 'heavy', 'kill', 'heavy']); const layers = (s: Stage) => s.heard.filter((h) => h.cue.bus === 'own' && /^(tx_|bd_|mt_|cs_)/.test(h.cue.name));
    const light = sum(layers(strike(0.03))), heavy = sum(layers(strike(0.07))), kill = sum(layers(strike(0.09))); console.info(`Treffer leicht ${light.toFixed(1)}, schwer ${heavy.toFixed(1)}, Todesschlag ${kill.toFixed(1)} dB`); /* Obergrenze: als träfen alle Spitzen zusammen; am Ausgang misst es e2e/audio.mjs */ expect(light).toBeLessThanOrEqual(2); expect(Math.abs(heavy - light - 4)).toBeLessThanOrEqual(1); expect(Math.abs(kill - light - 5)).toBeLessThanOrEqual(1);
    for (const w of ['light', 'heavy', 'kill'] as Weight[]) expect(LAYERS.touch[w]).toBeDefined();
  });
  it('drei Ziele auf einmal sind ein Schlag', () => { const s = strike(0.07, 3); expect(s.names((c) => c.name.startsWith('bd_'))).toEqual(['bd_heavy']); expect(s.names((c) => c.name.startsWith('tx_'))).toHaveLength(1); });
  it('jeder eigene Treffer klingt im selben Bild', () => { const s = strike(0.03); for (const h of s.heard.filter((x) => /^(tx_|bd_)/.test(x.cue.name))) expect(h.cue.when ?? 0).toBe(0); });
});

describe('B3 eigene Lage', () => {
  it.each([false, true])('jede Meldung genau einmal je Flanke (Koop-Gast: %s)', (guest) => {
    const { w, p } = arena('guardian'); buddy(w); const s = new Stage(w, p, guest), once = (n: string, act: () => void, sec = 0.5, count = 1) => { s.clear(); act(); s.run(sec); expect(s.at(n), n).toHaveLength(count); };
    p.stats.hpRegen = p.stats.energyRegen = p.stats.staminaRegen = 0; once('ult_ready', () => (p.ult = 100)); once('ult_ready', () => (p.ult = 95), 0.5, 0); p.ult = 0; once('no_stamina', () => (p.stamina = 0)); once('no_stamina', () => (p.stamina = 10), 0.5, 0); p.stamina = 100;
    once('st_freeze', () => w.status(p, 'freeze', 1)); s.run(1.5); once('st_curse', () => w.status(p, 'curse', 2)); once('sh_gain', () => (p.shield = 40)); once('down_self', () => { p.hp = 1; w.damage(foe(w, p, 3), p, { amount: 1e6, flat: true, element: 'physical' }); }); expect(p.downed).toBe(true); expect(s.loops.some((l) => l.c.name === 'down_loop')).toBe(true); expect(s.ducks.filter((d) => d.name === 'downed' && d.on)).toHaveLength(1);
  });
  it('wenig Leben schlägt erst unter 30 %, hört erst über 42 % auf und sitzt auf dem Schlag der Musik', () => {
    const { w, p } = arena('guardian'), s = new Stage(w, p); p.stats.hpRegen = 0; s.beat = () => { const b = 0.5 - (s.now % 0.5); return b > 0.499 ? 0 : b; }; p.hp = p.stats.maxHp * 0.35; s.run(2); expect(s.at('low_hp')).toEqual([]); p.hp = p.stats.maxHp * 0.28; s.run(3); p.hp = p.stats.maxHp * 0.38; const n = s.at('low_hp').length; expect(n).toBeGreaterThan(1); s.run(2); expect(s.at('low_hp').length).toBeGreaterThan(n); for (const t of s.at('low_hp')) expect(Math.abs(t / 0.5 - Math.round(t / 0.5)) * 0.5).toBeLessThan(0.021); p.hp = p.stats.maxHp * 0.5; s.clear(); s.run(2); expect(s.at('low_hp')).toEqual([]);
  });
});

describe('B4 Fähigkeiten', () => {
  const heavies = Object.values(CLASS_WEAPONS).flat().map((w) => `${w}_h`), skills = (Object.keys(CLASS_WEAPONS) as ClassId[]).flatMap((c) => Classes.get(c).abilities.map((a) => a.id)), ults = (Object.keys(CLASS_WEAPONS) as ClassId[]).flatMap((c) => Classes.get(c).ultimates.map((a) => a.id));
  it('32 Fähigkeiten, 8 Ultimates, 12 schwere Angriffe: alle verzeichnet, alle Dateien da', () => { expect([skills.length, ults.length, heavies.length]).toEqual([32, 8, 12]); for (const id of [...skills, ...ults, ...heavies]) { expect(KITS[id], id).toBeDefined(); for (const n of kitOf(id)) expect(MANIFEST.sfx[n]?.length, `${id}: ${n}`).toBeGreaterThan(0); } });
  it('jede erklingt beim Wirken in der Simulation mit Ansage und Zeichen', () => {
    const missing: string[] = []; for (const [c, weapons] of Object.entries(CLASS_WEAPONS) as [ClassId, string[]][]) for (const id of [...Classes.get(c).abilities, ...Classes.get(c).ultimates].map((a) => a.id).concat(weapons.map((x) => `${x}_h`))) {
      const weapon = id.endsWith('_h') ? id.slice(0, -2) : weapons[0]!, { w, p } = arena(c, { weapon: weapon as any, level: 20 }), e = foe(w, p, 2), s = new Stage(w, p); buddy(w, c === 'arcanist' ? 'guardian' : 'arcanist'); w.status(e, 'mark', 5, { src: p }); p.energy = p.stats.maxEnergy; p.stamina = p.stats.maxStamina; p.ult = 100; if (!tryCast(w, p, id, e.x, e.z, e.id)) { missing.push(`${id}: nicht gewirkt`); continue; } s.run(2.5);
      const own = new Set(s.names((x) => x.bus === 'own')), kit = kitOf(id), say = kit.filter((n) => /^cs_|^swing_big$|^ar_nova_in$/.test(n)), sign = kit.filter((n) => !say.includes(n)); if (!say.some((n) => own.has(n))) missing.push(`${id}: ohne Ansage`); if (!sign.some((n) => own.has(n))) missing.push(`${id}: ohne Zeichen (${sign})`);
    } expect(missing).toEqual([]);
  });
});

describe('B5 Zonen und Geschosse', () => {
  const zone = (id: number, look: string, x: number, o: any = {}): Zone => ({ id, look, x, z: 0, rot: 0, t: 1, arm: 0.5, life: 5, team: 'foes', ownerId: 99, shape: { k: 'circle', r: 2 }, tags: [], ...o }) as unknown as Zone;
  it('der nächste Punkt liegt am Rand, innen beim Helden', () => { const at = (z: Zone) => nearest(z, { x: 0, z: 0 }); expect(at(zone(1, 'fire_pool', 5)).gap).toBeCloseTo(3); expect(at(zone(1, 'fire_pool', 1)).gap).toBe(0); expect(at(zone(1, 'void_beam', 5, { rot: 0, z: -4, shape: { k: 'rect', l: 8, w: 2 } })).gap).toBeCloseTo(4); });
  it('höchstens vier Zonenschleifen, auf dem Handy drei; keine überlebt ihre Zone', () => {
    const looks = Object.keys(ZONE_LOOP).filter((l) => ZONE_LOOP[l] !== 'zl_roll'); for (const phone of [false, true]) { const { w, p } = arena('guardian'), s = new Stage(w, p); s.phone = phone; const zones = looks.map((l, i) => zone(1000 + i, l, p.x + i * 0.4, { z: p.z, rot: 0 })); w.state.zones.push(...zones); s.clear(); s.frame([]); const names = s.loops.filter((l) => l.id.startsWith('zone:')); expect(names.length).toBeLessThanOrEqual(phone ? 3 : 4); expect(names.length).toBeGreaterThan(2); expect(Math.max(...names.map((l) => l.c.fade!))).toBeLessThanOrEqual(0.4); w.state.zones.length = 0; s.clear(); s.frame([]); expect(s.loops).toEqual([]); }
  });
  it('höchstens drei Geschosse summen; schnelle zischen nur vorbei, wenn sie nah waren', () => {
    const { w, p } = arena('guardian'), s = new Stage(w, p), shot = (id: number, x: number, z: number, speed: number, element = 'arcane'): any => ({ id, x, z, dir: 0, speed, team: 'foes', ownerId: 99, element, look: 'bolt' }); const slow = [1, 2, 3, 4, 5].map((i) => shot(i, p.x + i, p.z, 5)), list = w.state.projectiles; list.push(...slow); s.frame([]); expect(s.loops.filter((l) => l.id.startsWith('shot:')).map((l) => l.id)).toEqual(['shot:1', 'shot:2', 'shot:3']); list.length = 0;
    const near = shot(10, p.x + 1, p.z - 5, 14, 'physical'), far = shot(11, p.x + 6, p.z - 5, 14); list.push(near, far); s.clear(); for (let i = 0; i < 60; i++) { for (const q of [near, far]) q.z += 14 / 60; s.frame([]); } list.length = 0; expect(s.names((c) => c.name.startsWith('by_'))).toEqual(['by_sharp']);
  });
});

describe('B6 Bossuhr', () => {
  const stage = (id: (typeof BOSS_IDS)[number]) => { const { w, p } = arena('guardian', { level: 20 }), b = puppet(w, p, id, 3), s = new Stage(w, p); p.hp = p.stats.maxHp = 1e6; return { w, p, b, s }; };
  it.each(BOSS_IDS)('%s: Auftritt, Wandlung, Schadensfenster und Tod zur rechten Zeit', (id) => {
    const { w, b, s } = stage(id), near = (n: string, t: number) => { const l = s.at(n); expect(l, n).toHaveLength(1); expect(Math.abs(l[0]! - t), n).toBeLessThanOrEqual(0.05); };
    let t = s.now; s.frame([{ type: 'bossIntro', bossId: id } as SimEvent]); near(`boss_${id}_roar`, t + 0.5); t = s.now; s.frame([{ type: 'bossPhase', bossId: id, phase: 2 } as unknown as SimEvent]); near(`boss_${id}_phase`, t);
    s.clear(); t = s.now; stagger(w, b); s.run(6); const start = s.events.find((x) => x.e.type === 'stagger')!.t; expect(s.at('stag_boss')).toHaveLength(1); expect(s.at('stag_boss')[0]! - start).toBeLessThanOrEqual(0.23); const own = s.at('expose_in'); expect(own).toHaveLength(1); expect(s.ducks.some((d) => d.name === 'expose')).toBe(true);
    s.clear(); t = s.now; s.frame([{ type: 'bossDown', bossId: id } as SimEvent, { type: 'death', actorId: b.id, kind: 'enemy', defId: id, boss: true, x: b.x, z: b.z } as unknown as SimEvent]); near('bd_kill', t); near(`boss_${id}_death`, t + 0.35); expect(s.names((c) => c.bus === 'boss')).toHaveLength(1);
  });
  it('das Einatmen endet mit dem Schadensfenster', () => { const { w, b, s } = stage('ash_tyrant'); stagger(w, b); let end = 0; s.run(8, () => { if (!end && s.heard.some((h) => h.cue.name === 'stag_boss') && b.action?.id !== 'stagger') end = s.now; }); expect(end).toBeGreaterThan(1); expect(Math.abs(s.at('expose_in')[0]! + 0.7 - end)).toBeLessThanOrEqual(0.05); });
  it('Gericht: Der Kanal steigt mit der Zeit, wird je Siegel leiser und warnt dreimal vor dem Schlag', () => {
    const { w, p, b, s } = stage('fallen_guardian'); b.action = { id: 'fg_judgement', phase: 'windup', t: 0, windup: 12.5, active: 0.3, recover: 1, targetId: 0 } as any; const seal = { id: 900, look: 'seal', x: p.x, z: p.z, rot: 0, t: 0, arm: 0, life: 99, team: 'foes', ownerId: b.id, shape: { k: 'circle', r: 2 }, tags: [], progress: 0 } as any; w.state.zones.push(seal); s.clear();
    const tick = (t: number) => { b.action!.t = t; s.loops.length = 0; s.frame([]); return s.loops; }; const early = tick(1).find((l) => l.c.name === 'fg_judge_loop')!, late = tick(9).find((l) => l.c.name === 'fg_judge_loop')!; expect(late.c.rate!).toBeGreaterThan(early.c.rate! + 0.2); seal.progress = 0.4; expect(tick(9).some((l) => l.c.name === 'fg_seal_on')).toBe(true); seal.progress = 1; const after = tick(9).find((l) => l.c.name === 'fg_judge_loop')!; expect(after.c.db!).toBeLessThan(late.c.db! - 3); s.clear(); for (let t = 9; t < 12.5; t += DT) tick(t); expect(s.names((c) => c.name === 'fg_ring')).toHaveLength(3);
  });
  it('Ertränken: dumpf ab 2 s, in der Luftblase sofort klar', () => {
    const { w, p, b, s } = stage('drowned_oracle'); b.action = { id: 'do_drown', phase: 'windup', t: 0, windup: 3.6, active: 0.3, recover: 1, targetId: 0 } as any; s.clear(); const at = (t: number) => { b.action!.t = t; s.frame([]); return s.ducks.filter((d) => d.name === 'drown').at(-1)?.on ?? false; }; expect(at(1)).toBe(false); expect(at(2.1)).toBe(true); w.state.zones.push({ id: 901, look: 'safe_bubble', x: p.x, z: p.z, rot: 0, t: 1, arm: 0, life: 9, team: 'foes', ownerId: b.id, shape: { k: 'circle', r: 2 }, tags: [] } as any); expect(at(2.2)).toBe(false);
  });
  it('das Herz schlägt auf der Eins und schweigt im Schadensfenster', () => {
    const { b, s } = stage('eclipse_heart'), bar = 2; s.beat = () => bar - (s.now % bar); s.run(10); const beats = s.at('eh_beat'); expect(beats.length).toBeGreaterThanOrEqual(4); for (const t of beats) expect(Math.abs(t / bar - Math.round(t / bar)) * bar).toBeLessThan(0.05); s.clear(); b.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 60, targetId: 0 } as any; for (let i = 0; i < 300; i++) { b.action!.t = 1; s.frame([]); } expect(s.at('eh_beat')).toEqual([]);
  });
});
