import type { CompanionId, StatusId } from '../../../../contracts/ids';
import type { Actor, StatBlock } from '../../../../contracts/sim';
import { hypot } from '../../../../core/math';
import { RANGE } from '../../../../sim/bounds';
import { reviveActor } from '../../../../sim/combat/downed';
import { grantBoon, recomputeStats } from '../../../../sim/combat/effects';
import { synPower } from '../../../../sim/combat/synergies';
import { Boons, Brains, Companions, Enemies, Regions, Synergies } from '../../../../sim/registry';
import { isFree } from '../../../../sim/movement';
import type { World } from '../../../../sim/World';
import { fightIn, fightsOf, inRoom, roomById, setRoomGates } from '../../../../sim/world/encounters';
import { finishQuest, markDone, markRooms, markThing, questOf } from '../../../../sim/world/quests';
import { iconSvg } from '../../../../ui/icons/icon';

/** Dauerhafte Eingriffe, solange sie eingeschaltet sind */
export const CHEATS = {
  god: { name: 'Unverwundbar', hint: 'Kein Schaden, kein Sturz' }, energy: { name: 'Volle Energie', hint: 'Energie und Ausdauer bleiben voll' }, cooldowns: { name: 'Ohne Abklingzeit', hint: 'Jede Fähigkeit ist sofort wieder bereit' }, ultimate: { name: 'Ultimative bereit', hint: 'Die Ladung bleibt bei 100 %' },
  potions: { name: 'Volle Tränke', hint: 'Tränke gehen nie aus' }, mighty: { name: 'Ein Treffer reicht', hint: 'Jeder deiner Treffer besiegt' }, unseen: { name: 'Unbemerkt', hint: 'Gegner sehen dich nicht' }, ghost: { name: 'Durch Wände', hint: 'Nichts hält dich auf, auch Wasser und Abgrund nicht' }, frozen: { name: 'Gegner still', hint: 'Gegner stehen still und greifen nicht an' },
} as const;
export type Cheat = keyof typeof CHEATS;
export type StatKey = Exclude<keyof StatBlock, 'elem'>;
/** Hirn für eingefrorene Gegner: Es tut nichts. */ const STILL = 'editor_still';
if (!Brains.find(STILL)) Brains.add(STILL, () => undefined);

const COPY: StatusId[] = ['invulnerable', 'invisible'];
/** Was gerade dauerhaft eingeschaltet ist, als reine Daten */ export interface Mode { on: Cheat[]; held: [StatKey, number][]; muted: string[] }
/** Eingriffe in die laufende Welt. `me` ist der eigene Wanderer. */
export class Live {
  readonly on = new Set<Cheat>(); /** festgehaltene Werte, sonst rechnete das Spiel sie beim nächsten Gegenstand neu */ readonly held = new Map<StatKey, number>(); /** abgeschaltete Synergien */ readonly muted = new Set<string>();
  constructor(readonly world: () => World, readonly id: () => number) {}
  get me(): Actor { const a = this.world().actor(this.id()); if (!a) throw new Error('Dein Wanderer ist gerade nicht in der Welt.'); return a; }

  /** Festgehaltene Werte wieder eintragen */ hold(a: Actor) { for (const [k, v] of this.held) if (a.stats[k] !== v) a.stats[k] = v; if (this.held.has('maxHp')) a.hp = Math.min(a.hp, a.stats.maxHp); }
  /** Vor jedem Schritt; tut nichts, solange nichts eingeschaltet ist */
  before(w: World) {
    if (!this.on.size && !this.held.size && !this.muted.size) return; const a = w.actor(this.id()); if (!a) return;
    if (this.muted.size) for (const e of w.state.actors) if (e.team === 'foes' && !e.dead) for (const id of this.muted) (e.mem.syn ??= {})[id] = Infinity;
    this.hold(a);
    if (this.on.has('god')) this.keep(a, 'invulnerable'); if (this.on.has('unseen')) this.keep(a, 'invisible');
    if (this.on.has('energy')) { a.energy = a.stats.maxEnergy; a.stamina = a.stats.maxStamina; } if (this.on.has('cooldowns')) for (const k in a.cooldowns) delete a.cooldowns[k]; if (this.on.has('ultimate')) a.ult = 100; if (this.on.has('potions') && a.potions < 3) a.potions = 3; if (this.on.has('mighty') && a.stats.power !== 1e6) a.stats.power = 1e6;
    if (this.on.has('frozen')) for (const e of w.state.actors) if (e.kind === 'enemy' && !e.dead && e.mem.brain !== STILL) { e.mem.brainBefore = e.mem.brain ?? null; e.mem.brain = STILL; e.action = null; e.vx = e.vz = 0; }
  }
  /** Status, der von selbst endet, sobald ihn niemand mehr erneuert */
  private keep(a: Actor, id: StatusId) { const s = a.statuses.find((x) => x.id === id); if (s) s.t = Math.max(s.t, 0.5); else a.statuses.push({ id, t: 0.5, dur: 0.5, stacks: 1, srcId: a.id, value: 0 }); }
  after(w: World, dt: number) { if (!this.on.has('ghost')) return; const a = w.actor(this.id()); if (!a || a.dead) return; a.x = Math.max(1, Math.min(w.map.w - 1, a.px + (a.vx + a.kx) * dt)); a.z = Math.max(1, Math.min(w.map.h - 1, a.pz + (a.vz + a.kz) * dt)); }

  cheat(id: Cheat, on: boolean) {
    if (on === this.on.has(id)) return; if (on) this.on.add(id); else this.on.delete(id); let w: World; try { w = this.world(); } catch { return; } const a = w.actor(this.id());
    if (on) { this.before(w); return; }
    if (id === 'god' || id === 'unseen') { if (a) a.statuses = a.statuses.filter((s) => s.id !== COPY[id === 'god' ? 0 : 1]); }
    else if (id === 'mighty') this.settle(); else if (id === 'ghost' && a) { const at = this.landing(a.x, a.z, a.radius); this.place(a, at.x, at.z); }
    else if (id === 'frozen') for (const e of w.state.actors) if (e.mem.brain === STILL) { if (e.mem.brainBefore) e.mem.brain = e.mem.brainBefore; else delete e.mem.brain; delete e.mem.brainBefore; }
  }
  /** Werte aus Ausrüstung, Talenten und Segen neu rechnen; was festgehalten ist, gilt weiter */
  settle() { const w = this.world(), a = this.me, share = a.hp / a.stats.maxHp; recomputeStats(w, a); if (a.hp > 0) a.hp = Math.min(a.stats.maxHp, Math.max(1, a.stats.maxHp * share)); for (const [k, v] of this.held) a.stats[k] = v; if (this.held.has('maxHp')) a.hp = Math.min(a.stats.maxHp, a.stats.maxHp * share); }
  stat(k: StatKey, v: number | null) { const r = RANGE[k]; if (!r) throw new Error(`Den Wert „${k}“ gibt es nicht.`); if (v === null) { this.held.delete(k); this.settle(); return; } if (!Number.isFinite(v)) throw new Error('Das ist keine Zahl.'); this.held.set(k, Math.max(r[0], Math.min(r[1], v))); const share = this.me.hp / this.me.stats.maxHp; this.me.stats[k] = this.held.get(k)!; if (k === 'maxHp') this.me.hp = this.me.stats.maxHp * share; }
  get mode(): Mode { return { on: [...this.on].sort(), held: [...this.held].sort((a, b) => a[0].localeCompare(b[0])), muted: [...this.muted].sort() }; }
  /** Übernimmt die Schalter, ohne die Welt anzufassen: Beim Nachspielen kommt deren Stand aus der Aufnahme. */
  dress(m: Mode) { this.on.clear(); this.held.clear(); this.muted.clear(); for (const c of m.on) if (Object.hasOwn(CHEATS, c)) this.on.add(c); for (const [k, v] of m.held) if (Object.hasOwn(RANGE, k) && Number.isFinite(v)) this.held.set(k, v); for (const id of m.muted) if (Synergies.find(id)) this.muted.add(id); }
  /** Dasselbe samt Wirkung auf die laufende Welt */
  wear(m: Mode) { this.normal(); for (const [k, v] of m.held) this.stat(k, v); for (const c of m.on) this.cheat(c, true); for (const id of m.muted) this.mute(id, true); }
  normal() { for (const c of [...this.on]) this.cheat(c, false); this.held.clear(); for (const id of [...this.muted]) this.mute(id, false); try { this.settle(); } catch { /* keine Szene */ } }

  // ---- Ort
  /** Nächster freie Platz; weit draußen im Fels der nächste Raum */
  private landing(x: number, z: number, r: number) { const w = this.world(), at = w.freeSpot(x, z, r); if (isFree(w, at.x, at.z, r)) return at; const room = w.map.rooms.reduce((a, b) => (hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a)); return w.freeSpot(room.x, room.z, r); }
  place(a: Actor, x: number, z: number) { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; a.action = null; }
  /** Setzt den Wanderer samt Begleitern auf den nächsten freien Platz. Gibt den wirklichen Ort zurück. */
  teleport(x: number, z: number, exact = false): { x: number; z: number } {
    const w = this.world(), a = this.me; if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error('Der Ort braucht zwei Zahlen.'); const cx = Math.max(1, Math.min(w.map.w - 1, x)), cz = Math.max(1, Math.min(w.map.h - 1, z)), at = exact || this.on.has('ghost') ? { x: cx, z: cz } : this.landing(cx, cz, a.radius);
    this.place(a, at.x, at.z); w.grid.rebuild(w.state.actors); for (const m of w.state.actors) if (m !== a && !m.dead && (m.kind === 'companion' || m.kind === 'summon') && m.ownerId === a.id) { const s = w.freeSpot(at.x + 1.4, at.z + 1, m.radius, at); this.place(m, s.x, s.z); } return at;
  }
  where(): Map<number, { x: number; z: number }> { return new Map(this.world().state.actors.filter((a) => a.id === this.id() || a.ownerId === this.id()).map((a) => [a.id, { x: a.x, z: a.z }])); }
  putBack(at: Map<number, { x: number; z: number }>) { const w = this.world(); for (const [id, p] of at) { const a = w.actor(id); if (a) this.place(a, p.x, p.z); } }
  targets(): { id: string; group: string; name: string; x: number; z: number; far: number }[] {
    const w = this.world(), a = this.me, out: { id: string; group: string; name: string; x: number; z: number; far: number }[] = [], add = (id: string, group: string, name: string, x: number, z: number) => void out.push({ id, group, name, x, z, far: hypot(x - a.x, z - a.z) }), { goal, quest } = w.state.run;
    if (goal) add('goal', 'Wichtig', 'Nächstes Ziel', goal.x, goal.z); add('start', 'Wichtig', 'Anfang', w.map.spawn.x, w.map.spawn.z); const boss = w.actor(w.state.run.bossId), room = w.map.rooms.find((r) => r.type === 'boss'); if (boss && !boss.dead) add('boss', 'Wichtig', boss.name, boss.x, boss.z + boss.radius + 5); else if (room) add('boss', 'Wichtig', `Boss: ${room.name}`, room.x, room.z + room.r + 1.5);
    const kinds: Record<string, [string, string]> = { chest: ['Truhen', 'Truhe'], shrine: ['Schreine', 'Schrein'], cursed_shrine: ['Schreine', 'Verfluchter Schrein'], merchant: ['Leute', 'Händler'], campfire: ['Wichtig', 'Lagerfeuer'], exit_portal: ['Wichtig', 'Ausgang'], tunnel: ['Wichtig', 'Gang'], npc: ['Leute', 'Bewohner'], building: ['Gebäude', 'Gebäude'], hunt_board: ['Gebäude', 'Jagdbrett'], path_altar: ['Gebäude', 'Altar der vier Wege'], harbor: ['Gebäude', 'Hafen'], lost_soul: ['Leute', 'Verlorene Seele'], blood_altar: ['Schreine', 'Blutaltar'], lore: ['Fundstücke', 'Aufzeichnung'], event: ['Ereignisse', 'Ereignis'], ice_door: ['Wichtig', 'Vereiste Tür'], boat: ['Wichtig', 'Boot'] };
    quest?.marks.forEach((m, n) => add(`mark:${n}`, 'Auftrag', `${quest.what || 'Ziel'} ${n + 1}${m.done ? ' (erledigt)' : ''}`, m.x, m.z)); const count = new Map<string, number>();
    for (const i of w.state.interactables) { const k = kinds[i.kind]; if (!k || i.state === 2) continue; const n = (count.get(i.kind) ?? 0) + 1; count.set(i.kind, n); const text = i.prompt.trim(); add(`thing:${i.id}`, k[0], text && i.kind !== 'chest' ? text : `${k[1]} ${n}`, i.x, i.z + 1.2); }
    for (const r of w.map.rooms) add(`room:${r.id}`, 'Räume', `${r.name || 'Raum'}${w.state.run.cleared.includes(r.id) ? ' (geräumt)' : ''}`, r.x, r.z); return out;
  }

  // ---- Gegner und Räume
  defeat(list?: Actor[]): number { const w = this.world(), a = this.me, l = (list ?? w.state.actors).filter((e) => e.team === 'foes' && !e.dead); for (const e of l) { e.statuses = e.statuses.filter((s) => s.id !== 'invulnerable'); e.mem.taken = undefined; w.damage(a, e, { amount: 1e9, flat: true, element: 'arcane', secondary: true, unblockable: true, raw: true }); if (!e.dead) { e.hp = 0; w.damage(null, e, { amount: 1e9, flat: true, element: 'physical', dot: true }); } } return l.length; }
  /** Schließt den Raum ab, in dem der Wanderer steht: alle Wellen fallen, Tore auf, Lohn wie nach dem Kampf. */
  clearRoom(): string {
    const w = this.world(), a = this.me, id = w.room(a.x, a.z), r = roomById(w, id); if (!r) throw new Error('Du stehst gerade in keinem Raum, sondern auf einem Weg.'); const run = w.state.run; if (run.cleared.includes(id) && !fightIn(w, id)) throw new Error(`„${r.name}“ ist schon geräumt.`);
    if (r.type === 'boss' && !run.bossDown) { const b = w.actor(run.bossId); if (!b) throw new Error('Der Boss ist noch nicht erschienen. Geh in die Mitte des Raums.'); this.defeat([b]); return r.name; }
    const f = fightIn(w, id); if (f) { f.waiting = []; f.wave = f.waves.length; f.active = true; this.defeat(f.ids.map((x) => w.actor(x)).filter((x): x is Actor => !!x)); return r.name; }
    (w.mem.spawned ??= {})[id] = true; this.defeat(w.state.actors.filter((e) => inRoom(r, e, 2))); setRoomGates(w, id, false); if (!run.cleared.includes(id)) run.cleared.push(id); w.emit({ type: 'room', roomId: id, what: 'cleared' }); return r.name;
  }
  openGates() { const w = this.world(); for (const f of fightsOf(w)) f.locked = false; for (const g of w.state.gates) if (g.closed) { g.closed = false; w.emit({ type: 'gate', gateId: g.id, closed: false }); } }
  revive() { const w = this.world(), a = this.me; if (a.dead) { a.dead = false; a.deadT = 0; a.downed = true; } if (a.downed) reviveActor(w, a, a.id, 1); this.heal(); }
  heal() { const a = this.me; a.hp = a.stats.maxHp; a.energy = a.stats.maxEnergy; a.stamina = a.stats.maxStamina; a.poise = a.maxPoise; }
  resetCooldowns() { const a = this.me; for (const k in a.cooldowns) delete a.cooldowns[k]; }

  // ---- Auftrag
  questState() { const w = this.world(), q = w.state.run.quest; return q ? { id: q.id, done: q.done, need: q.need, complete: q.complete, what: q.what, objective: w.state.run.objective } : null; }
  private quest() { const w = this.world(); if (w.state.run.phase !== 'active') throw new Error('Dafür muss eine Expedition laufen.'); if (!w.state.run.quest) throw new Error('Diese Expedition hat keinen Auftrag.'); return questOf(w); }
  /** Erledigt das nächste offene Ziel; das letzte schließt den Auftrag ab. */
  questStep() { const w = this.world(), q = this.quest(); if (q.complete) throw new Error('Der Auftrag ist schon erfüllt.'); const n = q.marks.findIndex((m) => !m.done); if (n < 0 || q.done + 1 >= q.need) return this.questDone(); const r = markRooms(w)[n], f = r && fightIn(w, r.id); if (f) { f.waiting = []; f.wave = f.waves.length; this.defeat(f.ids.map((x) => w.actor(x)).filter((x): x is Actor => !!x)); } markDone(w, n); }
  questDone() { const w = this.world(), q = this.quest(), a = this.me; if (q.complete) throw new Error('Der Auftrag ist schon erfüllt.'); if (q.kind === 'boss' && w.state.run.bossId) { const b = w.actor(w.state.run.bossId); if (b && !b.dead) { this.defeat([b]); return; } } const last = q.marks.length - 1, t = markThing(w, last), room = w.room(a.x, a.z); if (t) t.state = 2; finishQuest(w, { x: a.x, z: a.z }, room < 0 ? w.map.rooms[0]!.id : room, { here: true }); if (q.kind === 'boss') w.state.run.bossDown = true; }
  finishRun(victory: boolean) { const w = this.world(); if (w.state.run.phase !== 'active') throw new Error('Dafür muss eine Expedition laufen.'); if (victory) { const q = w.state.run.quest; if (q) { q.complete = true; q.done = q.need; } if (!q || q.kind === 'boss') w.state.run.bossDown = true; } w.endRun(victory); }

  // ---- Segen, Synergien, Begleiter
  boons() { let have: { id: string; rank: number }[] = [], cls = ''; try { have = this.world().state.run.boons[this.id()] ?? []; cls = this.me.defId; } catch { /* keine Szene */ } return Boons.all().map((b) => { const rank = have.find((x) => x.id === b.id)?.rank ?? 0; return { id: b.id, name: b.name, icon: iconSvg(b.icon, b.element), element: b.element, rarity: b.rarity, rank, max: b.maxRank, desc: b.desc(Math.max(1, rank)), fits: !b.classId || b.classId === cls, classId: b.classId ?? null }; }); }
  boon(id: string, rank: number) { const w = this.world(), d = Boons.find(id); if (!d) throw new Error(`Den Segen „${id}“ gibt es nicht.`); const l = (w.state.run.boons[this.id()] ??= []), n = Math.max(0, Math.min(d.maxRank, Math.round(rank))), cur = l.find((b) => b.id === id); if ((cur?.rank ?? 0) === n) return; if (n > (cur?.rank ?? 0)) { while ((l.find((b) => b.id === id)?.rank ?? 0) < n) grantBoon(w, this.id(), id); } else if (n) cur!.rank = n; else l.splice(l.indexOf(cur!), 1); this.settle(); }
  clearBoons() { const w = this.world(); w.state.run.boons[this.id()] = []; this.settle(); }
  mute(id: string, on: boolean) { if (!Synergies.find(id)) throw new Error(`Die Synergie „${id}“ gibt es nicht.`); if (on) { this.muted.add(id); return; } this.muted.delete(id); try { for (const e of this.world().state.actors) if (e.mem.syn?.[id] === Infinity) delete e.mem.syn[id]; } catch { /* keine Szene */ } }
  synergies() { return Synergies.all().map((s) => ({ off: this.muted.has(s.id), id: s.id, name: s.name, desc: s.desc, icon: iconSvg(s.icon, s.element), coop: s.coop })); }
  /** Löst eine Synergie am nächsten Gegner aus, mit derselben Wirkung wie im Kampf. */
  synergy(id: string) {
    const w = this.world(), a = this.me, d = Synergies.find(id); w.grid.rebuild(w.state.actors); if (!d) throw new Error(`Die Synergie „${id}“ gibt es nicht.`); const t = w.nearest(a.x, a.z, 40, (b) => b.team === 'foes'); if (!t) throw new Error('Kein Gegner in der Nähe, an dem sie wirken könnte.'); const mate = w.state.actors.find((b) => b.kind === 'companion' && !b.dead), zone = d.setup.zoneTag ? w.spawnZone({ look: 'rune', element: d.element, team: 'heroes', ownerId: mate?.id ?? a.id, x: t.x, z: t.z, shape: { k: 'circle', r: 3 }, life: 0.5, tags: [d.setup.zoneTag] }) : undefined;
    if (d.setup.status) w.status(t, d.setup.status[0]!, 3, { src: mate ?? a }); w.mem.synPower = Math.max(1, synPower(w)); w.emit({ type: 'synergy', id: d.id, name: d.name, x: t.x, z: t.z, byId: a.id, withId: mate?.id ?? 0 }); d.apply({ w, by: a, withId: mate?.id ?? 0, target: t, amount: a.stats.power, ...(zone ? { zone } : {}) }); return t.name;
  }
  companion(id: CompanionId | null) { const w = this.world(), a = this.me; if (id && !Companions.find(id)) throw new Error('Diesen Begleiter gibt es nicht.'); const old = w.state.actors.filter((b) => b.kind === 'companion' && b.ownerId === a.id); for (const o of old) w.removeActor(o.id); if (id) { const c = w.addCompanion(a.id, id, a.level); c.facing = a.facing; } }

  /** Zahlen für die Anzeige; null ohne Szene */
  read() {
    let w: World, a: Actor; try { w = this.world(); a = this.me; } catch { return null; } const r = w.state.run, room = roomById(w, w.room(a.x, a.z));
    return { x: a.x, z: a.z, hp: a.hp, shield: a.shield, energy: a.energy, stamina: a.stamina, ult: a.ult, potions: a.potions, poise: a.poise, downed: a.downed, dead: a.dead, stats: { ...a.stats, elem: undefined } as unknown as Record<StatKey, number>, held: [...this.held.keys()], cheats: [...this.on], level: a.level, room: room?.name ?? '', roomCleared: !!room && r.cleared.includes(room.id), roomFight: !!room && !!fightIn(w, room.id), foes: w.state.actors.filter((e) => e.team === 'foes' && !e.dead && e.defId !== 'training_dummy').length, phase: r.phase, time: r.time, region: Regions.find(w.state.spec.regionId)?.name ?? 'Zuflucht', companion: w.state.actors.find((b) => b.kind === 'companion' && b.ownerId === a.id && !b.dead)?.defId as CompanionId | undefined, cooldowns: Object.values(a.cooldowns).filter((v) => v > 0).length, boss: Enemies.find(w.actor(r.bossId)?.defId ?? '')?.name ?? '' };
  }
}
export type LiveView = NonNullable<ReturnType<Live['read']>>;
export const LIMITS = RANGE;
