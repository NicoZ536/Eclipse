import { bars } from '../src/sim/world/shared';
import { MEET } from '../src/sim/world/together';
import { describe, expect, it } from 'vitest';
import { BOSSED, input, run, setupFor, world } from './helpers';
import { BTN } from '../src/contracts/sim';
import type { Actor, Interactable, SimEvent } from '../src/contracts/sim';
import { EXPEDITION_REGIONS, MINI_BOSS_IDS, type MiniBossId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Boons, Enemies, reg } from '../src/sim/registry';
import { compose, fightsOf, startFight, waveBudget } from '../src/sim/world/encounters';
import { nextRoom } from '../src/sim/world/director';
import { offerBoons } from '../src/sim/world/api';
import { AFTERMATH, pendingDialogs, resendDialog } from '../src/sim/world/dialogs';
import { isInside } from '../src/sim/world/rescue';
import { runEffect } from '../src/sim/world/effects';

const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const slay = (w: World) => { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { a.statuses = []; w.damage(w.players[0]!, a, { amount: 1e9, flat: true, element: 'physical', secondary: true }); } };
const hold = (w: World, p: Actor, i: { x: number; z: number }, sec = 1.6) => { put(p, i.x, i.z); input(w, p.id, {}); run(w, 0.05); input(w, p.id, { buttons: BTN.interact }); const ev = run(w, sec); input(w, p.id, {}); return ev; };
const room = (w: World, f: (r: World['map']['rooms'][number]) => boolean) => w.map.rooms.find(f)!;
const solve = (w: World, d: SimEvent[]) => { for (const e of d) if (e.type === 'dialog') { const o = e.dialog.options.find((q) => !q.disabled); if (o) w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: o.id }); } };

/** Beantwortet alle Dialoge, auch nachgereichte und mehrstufige. */
const settleAll = (w: World, first: SimEvent[] = []) => { let ev = first; const seen: SimEvent[] = []; for (let k = 0; k < 80; k++) { solve(w, ev); ev = [...w.drain(), ...run(w, 0.05)]; seen.push(...ev); if (!ev.some((e) => e.type === 'dialog')) { if (!pendingDialogs(w)) break; for (const q of w.players) resendDialog(w, q.id); ev.push(...w.drain()); } } return seen; };

describe('Ablauf eines Laufs', () => {
  it.each(BOSSED)('%s: Siegel -> Bosstor -> Boss -> Truhe und Portal -> Sieg', (region) => {
    const { w, p } = world({ region, seed: 5 }); p.stats.maxHp = p.hp = 1e9; const veil = () => w.state.gates.filter((g) => bars(g, room(w, (r) => r.type === 'boss').id)); const ev: SimEvent[] = [];
    expect(w.state.run.goal).not.toBeNull(); expect(veil().every((g) => g.closed)).toBe(true);
    for (const key of w.map.rooms.filter((r) => r.tags.includes('key'))) {
      put(p, key.x, key.z); ev.push(...run(w, 0.4)); const f = fightsOf(w).find((q) => bars(q, key.id))!; expect(f.locked).toBe(true); expect(w.state.gates.filter((g) => bars(g, key.id)).every((g) => g.closed)).toBe(true); expect(w.state.run.objective).toContain(w.map.sea ? 'Signalfeuer' : 'Welle');
      for (let k = 0; k < 6 && !f.done; k++) { p.hp = 1e9; slay(w); ev.push(...run(w, 0.3)); } expect(f.done).toBe(true); expect(w.state.run.cleared).toContain(key.id); expect(w.state.gates.filter((g) => bars(g, key.id)).some((g) => g.closed)).toBe(false);
      expect(w.state.interactables.some((i) => i.kind === 'chest' && i.roomId === key.id)).toBe(true);
    }
    /* Nebelmeer: Erst die Feuer öffnen Runas Wacht */ for (const i of w.state.interactables.filter((q) => q.kind === 'signal_fire')) { put(p, i.x, i.z + 1.5); const got = hold(w, p, i, 1.6); expect(i.state).toBe(2); settleAll(w, [...got, ...run(w, 0.2)]); }
    expect(veil().some((g) => g.closed)).toBe(false); const arena = w.map.arena!; put(p, arena.x + 5, arena.z); ev.push(...run(w, 0.6)); const boss = w.actor(w.state.run.bossId)!; expect(boss?.boss).toBeTruthy(); expect(veil().every((g) => g.closed)).toBe(true);
    const main = (t: 'bossIntro' | 'bossDown') => ev.filter((e) => e.type === t && !MINI_BOSS_IDS.includes(e.bossId as MiniBossId)); expect(main('bossIntro').length).toBe(1);
    for (let k = 0; k < 40 && !boss.dead; k++) { p.hp = 1e9; slay(w); ev.push(...run(w, 1)); } expect(boss.dead).toBe(true); expect(main('bossDown').length).toBe(1); expect(ev.some((e) => e.type === 'story' && e.flag === `boss_${boss.boss!.id}`)).toBe(true);
    // Das Portal wartet, bis der Boss zerfällt; Sieg und Truhe stehen sofort fest.
    const exit = () => w.state.interactables.filter((i) => i.kind === 'exit_portal').length; expect(w.state.run.bossDown).toBe(true); expect(boss.deadT).toBeLessThan(2); expect(exit()).toBe(0); expect(w.state.run.goal).toBeNull();
    /* Nesrin bleibt sitzen, ihre Uhr steht: also die Zeit selbst zählen */ for (let t = boss.deadT; t < 3.9; t += 0.05) { ev.push(...run(w, 0.05)); expect(exit()).toBe(0); } ev.push(...run(w, 0.5)); expect(exit()).toBe(1); ev.push(...run(w, 6)); expect(exit()).toBe(1);
    expect(veil().some((g) => g.closed)).toBe(false); const portal = w.state.interactables.find((i) => i.kind === 'exit_portal')!; expect(w.state.interactables.some((i) => i.kind === 'chest' && i.data.tier === 4)).toBe(true); expect(w.state.run.goal).toEqual({ x: portal.x, z: portal.z });
    hold(w, p, portal, 1.5); if (region === 'citadel') expect(w.state.run.phase).toBe('active'); settleAll(w, [...ev, ...run(w, 7)]);
    if (region === 'citadel') expect(w.mem.story[p.id].has('story_ending_sunrise')).toBe(true); expect(w.state.run.bossDown).toBe(true); if (w.state.run.phase === 'active') hold(w, p, portal, 1.5); expect(w.state.run.phase).toBe('victory');
  });
  it('führt vom Start Raum für Raum zu jedem Ziel, nie durch Geheimgänge', () => { for (const region of BOSSED.filter((r) => r !== 'mistsea') /* zwischen den Inseln fährt das Boot */) for (let seed = 1; seed < 8; seed++) { const { w } = world({ region, seed }); const boss = room(w, (r) => r.type === 'boss'); let at = room(w, (r) => r.type === 'start').id, n = 0; while (at !== boss.id && n++ < 20) { const r = nextRoom(w, at, [boss.id])!; expect(r.type).not.toBe('secret'); expect(w.map.rooms.find((q) => q.id === at)!.links).toContain(r.id); at = r.id; } expect(at).toBe(boss.id); } }, 30000);
  it('achtet abgeschaltete Räume (Tests anderer Pakete)', () => { const { w, p } = world({ empty: true }); for (const r of w.map.rooms.filter((q) => q.type === 'combat')) { put(p, r.x, r.z); run(w, 0.1); } expect(w.state.actors.some((a) => a.team === 'foes')).toBe(false); });
  it('vergibt Erfahrung genau einmal, auch wenn Ereignisse liegen bleiben', () => { const { w, p } = world({ empty: true }); const e = w.spawnEnemy('lost', p.x + 4, p.z); w.damage(p, e, { amount: 1e6, flat: true, element: 'physical' }); for (let i = 0; i < 20; i++) w.step(); const xp = w.lootOf(p.id).xp; expect(xp).toBe(Math.round(Enemies.get('lost').xp)); });
});

describe('Begegnungen', () => {
  it('kauft gemischte Gruppen im Budget, mit Eliten zu 1–3 Eigenschaften', () => { for (const region of EXPEDITION_REGIONS) { const { w } = world({ region }); let mixed = 0; for (let k = 0; k < 60; k++) { const depth = (k % 10) / 10, b = waveBudget(w, depth), l = compose(w, b, depth, 1), cost = l.reduce((n, s) => n + Math.max(0.5, Enemies.get(s.id).cost), 0); expect(l.length).toBeGreaterThan(1); expect(l.length).toBeLessThanOrEqual(9); expect(cost).toBeLessThanOrEqual(b + 2.5); const el = l.filter((s) => s.elite); expect(el.length).toBe(1); expect(el[0]!.elite!.length).toBeGreaterThan(0); expect(el[0]!.elite!.length).toBeLessThanOrEqual(3); if (new Set(l.map((s) => Enemies.get(s.id).role)).size > 1) mixed++; } expect(mixed).toBeGreaterThan(40); } });
  it('stellt niemanden auf die Helden und jeden auf begehbaren Boden', () => { const { w, p } = world({ seed: 8 }); const r = room(w, (q) => q.type === 'combat'); put(p, r.x, r.z); run(w, 0.05); const foes = w.state.actors.filter((a) => a.team === 'foes'); expect(foes.length).toBeGreaterThan(1); for (const f of foes) expect(w.map.solid[Math.floor(f.z) * w.map.w + Math.floor(f.x)]).toBe(0); });
  it('wartet auf Mitspieler und holt sie nach der Frist in die gesperrte Arena', () => { const { w, p } = world({ seed: 3 }); const q = w.addPlayer(setupFor('shade')); const key = room(w, (r) => r.tags.includes('key')); p.hp = p.stats.maxHp = 1e8; const shut = () => w.state.gates.some((g) => bars(g, key.id) && g.closed); put(p, key.x, key.z); run(w, MEET - 1); expect(shut()).toBe(false); expect(Math.hypot(q.x - key.x, q.z - key.z)).toBeGreaterThan(key.r); run(w, 1.2); expect(Math.hypot(q.x - key.x, q.z - key.z)).toBeLessThan(key.r); expect(w.state.gates.some((g) => bars(g, key.id) && g.closed)).toBe(true); });
  it('holt ausgesperrte Gegner in den verschlossenen Siegelraum', () => {
    for (const [region, seed] of [['woods', 5], ['valtheris', 5], ['ashlands', 3]] as const) {
      const { w, p } = world({ region, seed }), q = w.addPlayer(setupFor('shade')), key = room(w, (r) => r.tags.includes('key')), gate = w.map.gates.find((g) => bars(g, key.id))!; for (const h of [p, q]) h.hp = h.stats.maxHp = 1e8;
      const out = (d: number) => { const a = Math.atan2(gate.x - key.x, gate.z - key.z); return { x: key.x + Math.sin(a) * d, z: key.z + Math.cos(a) * d }; }, edge = out(key.r - 1.5); put(p, edge.x, edge.z); put(q, edge.x, edge.z); run(w, 0.1); const f = fightsOf(w).find((x) => x.roomId === key.id)!; expect(f.locked).toBe(false);
      const far = out(key.r + 8); for (const id of f.ids) { const s = w.freeSpot(far.x, far.z, 0.5); put(w.actor(id)!, s.x, s.z); } put(q, key.x, key.z); run(w, 0.2); expect(f.locked).toBe(true); run(w, 4); for (const id of f.ids) { const e = w.actor(id); if (e && !e.dead) expect(Math.hypot(e.x - key.x, e.z - key.z), `${region} ${e.name}`).toBeLessThan(key.r + 1.5); }
    }
  });
  it('holt Helden herein, die hinter geschlossenen Toren draußen stehen', () => {
    for (const type of ['elite', 'boss'] as const) { const { w, p } = world({ region: 'valtheris', seed: 22 }), r = room(w, (q) => q.type === type), g = w.map.gates.find((x) => bars(x, r.id))!; p.hp = p.stats.maxHp = 1e8; put(p, r.x + (type === 'boss' ? 5 : 0), r.z); run(w, 0.6); expect(w.state.gates.filter((x) => bars(x, r.id)).every((x) => x.closed)).toBe(true);
      const d = Math.hypot(g.x - r.x, g.z - r.z), k = (d + 2) / d; put(p, r.x + (g.x - r.x) * k, r.z + (g.z - r.z) * k); expect(isInside(w, r.id, p)).toBe(false); run(w, 2.5); expect(isInside(w, r.id, p), type).toBe(true); }
  });
  it('befreit Eingeklemmte, lässt alle anderen in Ruhe', () => {
    const { w, p } = world({ empty: true, seed: 3 }), foe = w.spawnEnemy('lost', p.x + 6, p.z), s = { ...w.map.spawn }; foe.stats.moveSpeed = 0; put(p, s.x + 4, s.z); run(w, 3); expect(Math.hypot(p.x - s.x - 4, p.z - s.z)).toBeLessThan(0.8);
    // Ring aus Hindernissen um den Helden, vor der ersten Prüfung gebaut
    const o = world({ empty: true, seed: 3 }), q = o.p; for (let k = 0; k < 10; k++) o.w.map.props.push({ kind: 'rock', x: s.x + 5 + Math.sin(k * 0.6283) * 1.6, z: s.z + Math.cos(k * 0.6283) * 1.6, rot: 0, scale: 1, variant: 0, collide: 0.55 });
    put(q, s.x + 5, s.z); run(o.w, 3.5); expect(Math.hypot(q.x - s.x - 5, q.z - s.z)).toBeGreaterThan(1.6);
  });
  it('löst Räume auch, wenn Gegner sich verstecken', () => { const { w, p } = world({ empty: true, seed: 3 }); const r = room(w, (q) => q.type === 'combat'); p.hp = p.stats.maxHp = 1e8; put(p, r.x, r.z); const f = startFight(w, r.id, { kind: 'arena', waves: [[{ id: 'lost' }]] }); const e = w.actor(f.ids[0]!)!; e.stats.moveSpeed = 0; put(e, w.map.spawn.x, w.map.spawn.z); run(w, 20); expect(Math.hypot(e.x - r.x, e.z - r.z)).toBeLessThan(r.r + 3); });
});

describe('Interaktionen', () => {
  const find = (kind: Interactable['kind'], ok: (i: Interactable) => boolean = () => true) => { for (const region of EXPEDITION_REGIONS) for (let seed = 1; seed < 30; seed++) { const o = world({ region, seed, empty: true }), i = o.w.state.interactables.find((q) => q.kind === kind && ok(q)); if (i) return { ...o, i }; } throw new Error(`nicht gefunden: ${kind}`); };
  it('öffnet Truhen einmal und je Spieler getrennt', () => { const { w, p, i } = find('chest', (c) => !!c.prompt && !c.data.sealed); const q = w.addPlayer(setupFor('arcanist')); hold(w, p, i, 0.9); expect(i.state).toBe(2); for (const a of [p, q]) expect(w.state.pickups.some((o) => o.ownerId === a.id) || Object.keys(w.lootOf(a.id).resources).length + w.lootOf(a.id).items.length > 0).toBe(true); });
  it('lässt nach dem Laufende alles zu, auch wenn die Taste schon gehalten wird', () => {
    for (const end of [(w: World, p: Actor) => { w.endRun(true); void p; }, (w: World, p: Actor) => w.command(p.id, { cmd: 'abandon' })]) for (const kind of ['chest', 'campfire', 'secret_wall'] as const) {
      const { w, p, i } = find(kind, (c) => !!c.prompt && !c.data.sealed), at = kind === 'secret_wall' ? w.freeSpot(i.x + Math.sin(i.rot + Math.PI) * 1.2, i.z + Math.cos(i.rot + Math.PI) * 1.2, 0.45) : i; put(p, at.x, at.z); input(w, p.id, {}); run(w, 0.05); input(w, p.id, { buttons: BTN.interact }); if (i.hold > 0) { run(w, i.hold * 0.5); expect(i.progress, kind).toBeGreaterThan(0); } else input(w, p.id, {});
      end(w, p); const secrets = w.state.run.secrets, loot = JSON.stringify(w.lootOf(p.id)), n = w.state.pickups.length; input(w, p.id, { buttons: BTN.interact }); const ev = run(w, 3); expect(ev.some((e) => e.type === 'interact'), kind).toBe(false); expect([i.state, i.progress, w.state.run.secrets, w.state.pickups.length <= n, JSON.stringify(w.lootOf(p.id))], kind).toEqual([0, 0, secrets, true, loot]);
    }
  });
  it('segnet am Schrein und behält den Segen beim Ausrüsten', () => { const { w, p, i } = find('shrine', (s) => !!s.data.blessing); i.data.blessing = 'might'; const base = p.stats.power; hold(w, p, i); expect(p.stats.power).toBeCloseTo(base * 1.1, 1); w.updateSetup(p.id, setupFor('guardian')); run(w, 0.1); expect(p.stats.power).toBeCloseTo(base * 1.1, 1); });
  it('Segen der Seelen: Lebensregeneration als fester Anteil am Höchstleben, unabhängig von der Reihenfolge', () => {
    const { w, p } = find('shrine'), base = { ...p.stats }; runEffect(w, p, 'w_soul', 0.15); const gain = p.stats.hpRegen - base.hpRegen; expect(gain).toBeCloseTo(base.maxHp * 0.003); expect(p.stats.healPower).toBeCloseTo(base.healPower * 1.15); expect(p.stats.energyRegen).toBeCloseTo(base.energyRegen * 1.225);
    // Der Wert wird bei jeder Neuberechnung frisch gebildet, nicht aufgeschaukelt
    for (let i = 0; i < 5; i++) w.updateSetup(p.id, setupFor('guardian')); run(w, 0.1); expect(p.stats.hpRegen).toBeCloseTo(base.hpRegen + gain);
    p.hp = 10; run(w, 10); expect(p.hp).toBeCloseTo(10 + p.stats.hpRegen * 10, 0); p.downed = true; p.hp = 0; run(w, 1); expect(p.hp).toBe(0); p.downed = false; p.hp = p.stats.maxHp;
    // Höchstleben danach: gleiche Regeneration wie in umgekehrter Reihenfolge
    runEffect(w, p, 'w_vigor', 0.1); expect(p.stats.hpRegen).toBeCloseTo(base.hpRegen + p.stats.maxHp * 0.003); const other = find('shrine'); runEffect(other.w, other.p, 'w_vigor', 0.1); runEffect(other.w, other.p, 'w_soul', 0.15); expect(p.stats).toEqual(other.p.stats);
  });
  it('heilt am Lagerfeuer einmal je Lauf und löst Erschöpfung', () => { const { w, p, i } = find('campfire'); runEffect(w, p, 'w_weary', 0.3); const tired = p.stats.staminaRegen; p.hp = 10; p.potions = 0; hold(w, p, i); expect(p.hp).toBeGreaterThan(p.stats.maxHp * 0.6); expect(p.potions).toBe(2); expect(p.stats.staminaRegen).toBeGreaterThan(tired); expect(i.state).toBe(2); });
  it('öffnet Geheimwände', () => { const { w, p, i } = find('secret_wall'); const g = w.state.gates.find((q) => q.id === i.data.gate)!; expect(g.closed).toBe(true); hold(w, p, w.freeSpot(i.x + Math.sin(i.rot + Math.PI) * 1.2, i.z + Math.cos(i.rot + Math.PI) * 1.2, 0.45)); expect(g.closed).toBe(false); expect(w.state.run.secrets).toBe(1); });
  it('Siegelplatten: allein hilft der Begleiter, zu zweit beide Spieler', () => {
    for (const mode of ['solo', 'duo'] as const) { const { w, p, i } = find('sealed_gate'), plates = w.state.interactables.filter((q) => q.data.group === i.data.group && q.kind === 'rune_plate'), g = w.state.gates.find((q) => q.id === i.data.gate)!; expect(plates.length).toBe(2);
      if (mode === 'solo') w.addCompanion(p.id, 'c_guardian', 1); const q = mode === 'duo' ? w.addPlayer(setupFor('shade')) : null; put(p, plates[0]!.x, plates[0]!.z); if (mode === 'duo') { run(w, 3); expect(g.closed).toBe(true); put(q!, plates[1]!.x, plates[1]!.z); } run(w, 7); expect(g.closed).toBe(false); expect(i.state).toBe(2); }
  });
  it('Runenfolge: falsch weckt Gegner, richtig öffnet die Truhe', () => {
    const { w, p, i } = find('lever', (l) => !!l.data.runes); p.stats.maxHp = p.hp = 1e8; const g = i.data.group, plates = w.state.interactables.filter((q) => q.data.group === g && q.kind === 'rune_plate'), chest = w.state.interactables.find((q) => q.data.sealed === g)!; expect(chest.prompt).toBe('');
    const wake = () => { hold(w, p, i, 0.6); put(p, i.x, i.z); run(w, 0.75 * (i.data.runes + 1) + 0.8); }, step = (k: number) => { const t = plates.find((q) => q.data.rune === k)!; put(p, t.x, t.z); run(w, 0.1); }, order = () => w.mem.runes[g].order as number[];
    wake(); step(order()[1]!); expect(w.mem.runes[g].fails).toBe(1); expect(w.state.actors.some((a) => a.team === 'foes')).toBe(true); for (let k = 0; k < 4; k++) { slay(w); run(w, 0.3); }
    wake(); for (const k of order()) step(k); expect(i.state).toBe(2); expect(chest.prompt).not.toBe(''); hold(w, p, chest); expect(chest.state).toBe(2);
  });
  it('zerbricht Krüge durch Schläge', () => { const { w, p, i } = find('breakable'); put(p, i.x, i.z); const s = w.freeSpot(i.x + 1.1, i.z, 0.45); put(p, s.x, s.z); input(w, p.id, { aimX: i.x, aimZ: i.z, buttons: BTN.attack }); run(w, 1.5); expect(i.state).toBe(2); });
  it('liest Fundstücke je Spieler', () => { const { w, p, i } = find('lore'); const q = w.addPlayer(setupFor('shade')); const a = hold(w, p, i, 0.2); expect(a.some((e) => e.type === 'dialog' && e.playerId === p.id)).toBe(true); expect(i.state).toBe(0); const b = hold(w, q, i, 0.2); expect(b.some((e) => e.type === 'dialog' && e.playerId === q.id)).toBe(true); expect(i.state).toBe(2); });
  it('reicht Segen nacheinander, keiner geht verloren', () => { const { w, p } = world({ empty: true }); offerBoons(w, p.id, { title: 'Eins' }); offerBoons(w, p.id, { title: 'Zwei' }); const ev = w.drain(); expect(ev.filter((e) => e.type === 'dialog').length).toBe(1); expect(pendingDialogs(w)).toBe(true); resendDialog(w, p.id); expect(w.drain().filter((e) => e.type === 'dialog').length).toBe(1); settleAll(w, ev); expect(w.state.run.boons[p.id]!.reduce((n, b) => n + b.rank, 0)).toBe(2); expect(pendingDialogs(w)).toBe(false); });
  it('die Segenswahl wartet, bis der letzte Gegner sichtbar gefallen ist', () => {
    const { w, p } = world({ empty: true }), foe = w.spawnEnemy('shadeling', p.x + 3, p.z, {}); w.drain(); w.damage(p, foe, { amount: 1e9, flat: true, element: 'arcane', secondary: true }); expect(foe.dead).toBe(true);
    offerBoons(w, p.id, { title: 'Lohn' }); const shown = (ev: SimEvent[]) => ev.some((e) => e.type === 'dialog' && e.dialog.title === 'Lohn');
    expect(shown(run(w, AFTERMATH - 0.2))).toBe(false); expect(shown(run(w, 0.4))).toBe(true);
  });
  it('ein vergessener Segendialog wählt nach drei Minuten selbst', () => { const { w, p } = world({ empty: true }); offerBoons(w, p.id, {}); run(w, 181); expect(w.state.run.boons[p.id]!.length).toBe(1); });
  it('richtet Gefallene auf, wenn der Boss stirbt', () => { const { w, p } = world({ seed: 5, empty: true }), q = w.addPlayer(setupFor('shade')), a = w.map.arena!; w.mem.spawned = Object.fromEntries(w.map.rooms.filter((r) => r.type !== 'boss').map((r) => [r.id, true])); p.hp = p.stats.maxHp = 1e8; put(p, a.x + 4, a.z); put(q, a.x + 5, a.z); run(w, 0.5); w.clearStatus(q, 'invulnerable'); w.damage(null, q, { amount: 1e9, flat: true, element: 'physical' }); expect(q.downed).toBe(true); const b = w.actor(w.state.run.bossId)!; for (let k = 0; k < 40 && !b.dead; k++) { p.hp = 1e8; slay(w); run(w, 1); if (!q.downed && !b.dead) { w.clearStatus(q, 'invulnerable'); w.damage(null, q, { amount: 1e9, flat: true, element: 'physical' }); } } expect(b.dead).toBe(true); expect(q.downed).toBe(false); });
  it('bietet nach Siegelkämpfen Segen an', () => { if (!Boons.all().length) reg(Boons, { id: 'test_boon', name: 'Probe', icon: 'x', element: 'fire', rarity: 'common', maxRank: 3, desc: () => 'x', effects: () => [] }); const { w, p } = world({ seed: 5 }); p.stats.maxHp = p.hp = 1e9; const key = room(w, (r) => r.tags.includes('key')); put(p, key.x, key.z); const ev = run(w, 0.4); for (let k = 0; k < 6; k++) { slay(w); ev.push(...run(w, 0.3)); } ev.push(...run(w, AFTERMATH)); const d = ev.find((e) => e.type === 'dialog' && e.dialog.kind === 'boon'); expect(d).toBeTruthy(); solve(w, [d!]); expect(w.state.run.boons[p.id]!.length).toBe(1); });
});
