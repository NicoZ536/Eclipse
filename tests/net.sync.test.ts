import { describe, expect, it } from 'vitest';
import { me, rig } from './net.rig';
import { world } from './helpers';
import { BTN, type DialogSpec } from '../src/contracts/sim';
import { DialogHandlers } from '../src/sim/registry';
import { setAction, tryCast } from '../src/sim/combat/actions';
import { reviveActor } from '../src/sim/combat/downed';
import { pay, story } from '../src/sim/world/api';

type Rig = ReturnType<typeof rig>;
const LINE = { latency: 0.06, jitter: 0, loss: 0 };
const line = (latency = 0.06, cls?: Parameters<typeof rig>[1]) => rig({ ...LINE, latency }, cls);
const item = (uid: string): any => ({ uid, rarity: 'legendary', itemLevel: 1 });
const give = (r: Rig, p: object) => r.host.world.spawnPickup({ x: r.link.player.x, z: r.link.player.z, amount: 1, ownerId: r.link.player.id, t: 1, kind: 'item', ...p });
const loot = (r: Rig) => ({ host: r.host.world.lootOf(r.link.player.id), client: r.client.state.run.loot[r.client.localId]! });
const mine = (list: any[], id: number, type: string) => list.filter((e) => e.type === type && (e.actorId === id || e.playerId === id));
const answers: string[] = []; DialogHandlers.add('netztest', (_w, _p, option) => { answers.push(option); });
const dialog = (id: string): DialogSpec => ({ id, title: 'Segen', text: '', kind: 'boon', options: [{ id: 'a', label: 'A' }] });

describe('Beute des Mitspielers', () => {
  it.each([0, 1, 2, 4])('zählt Funde %i Ticks vor Laufende genau einmal', (gap) => {
    const r = line(); r.run(0.7); give(r, { item: item('X1') }); give(r, { kind: 'resource', resource: 'gold', amount: 100 }); r.host.world.lootOf(r.link.player.id); r.run((1 + gap) / 60);
    r.host.world.endRun(true); r.run(0.7); const l = loot(r);
    expect(l.host.items.length).toBe(1); expect(l.client.items.map((i) => i.uid)).toEqual(['X1']); expect(l.client.resources).toEqual({ gold: 100 }); expect(l.client).toEqual(l.host); expect(r.client.state.run.phase).toBe('victory');
  });
  it('übernimmt auch, was erst nach dem Sieg aufgelesen wird', () => {
    const r = line(); r.run(0.7); r.host.world.endRun(true); r.run(0.2); give(r, { item: item('X2') }); r.run(0.6); expect(loot(r).client.items.map((i) => i.uid)).toEqual(['X2']);
  });
  it('erfährt Ausgaben und Funde ohne Ereignis', () => {
    const r = line(); r.run(0.7); const p = r.link.player.id; give(r, { kind: 'resource', resource: 'gold', amount: 100 }); r.run(0.4); expect(loot(r).client.resources.gold).toBe(100);
    pay(r.host.world, p, 'gold', 60); give(r, { item: item('A') }); r.run(0.4); give(r, { item: item('B') }); r.run(0.4); expect(loot(r).client.resources.gold).toBe(40); expect(loot(r).client.items.map((i) => i.uid)).toEqual(['A', 'B']);
    expect(r.client.state.run.loot[r.host.localId]).toBeUndefined();
  });
});

describe('Laufende und Verbindungsabbruch', () => {
  it('stellt einen unterwegs verlorenen Abschluss erneut zu', () => {
    const r = line(); r.run(0.7); r.host.world.lootOf(r.link.player.id).xp = 900; r.host.world.endRun(true); r.run(1 / 60); r.drop(); r.run(0.3); r.reconnect(); r.run(0.8);
    expect(r.client.state.run.phase).toBe('victory'); expect(loot(r).client.xp).toBe(900);
  });
  it('schließt ab, wenn der Lauf während der Trennung endete', () => {
    const r = line(); r.run(0.7); r.drop(); const w = r.host.world; w.lootOf(r.link.player.id).xp = 900; give(r, { item: item('X3') }); story(w, r.link.player.id, 'sieg'); w.state.run.secrets = 2; r.run(0.1); w.endRun(true); r.run(0.4);
    expect(r.client.state.run.phase).toBe('active'); r.reconnect(); r.run(0.6);
    expect(r.client.state.run).toMatchObject({ phase: 'victory', secrets: 2 }); expect(loot(r).client).toEqual(loot(r).host); expect(mine(r.events, r.client.localId, 'story').map((e) => e.flag)).toEqual(['sieg']);
  });
  it('schließt auch ohne einen einzigen Schnappschuss ab', () => {
    const r = rig({ latency: 0.06, jitter: 0, loss: 1 }); r.host.world.endRun(false); r.run(0.6); expect(r.client.state.run.phase).toBe('failed'); expect(loot(r).client).toEqual(loot(r).host);
  });
  it('summary() und finish() rechnen einen Lauf ohne Verbindung endgültig ab', () => {
    const r = line(); r.run(0.7); expect(r.link.summary()).toBeNull(); give(r, { item: item('X4') }); r.run(2 / 60); r.host.world.state.run.cleared.push(3); r.host.world.endRun(false); r.run(1 / 60);
    const m = JSON.parse(JSON.stringify(r.link.summary())); expect(m).toMatchObject({ t: 'end', session: 1, phase: 'failed', run: { regionId: 'woods', difficulty: 'wanderer', seed: 42, cleared: [3], secrets: 0 } }); expect(m.run.time).toBeGreaterThan(0.5);
    r.client.finish({ ...m, session: 9 }); expect(r.client.state.run.phase).toBe('active');
    r.client.finish(m); const s = r.client.state.run; expect(s.phase).toBe('failed'); expect(s.cleared).toEqual([3]); expect(s.loot[r.client.localId]!.items.length).toBe(1);
    // Ältere Ticks sind noch unterwegs und dürfen nichts mehr zurückdrehen.
    r.run(0.6, undefined, () => { expect(s.phase).toBe('failed'); expect(s.loot[r.client.localId]!.items.length).toBe(1); });
    r.client.onServer({ t: 'tick', session: 1, tick: 0, patch: { run: { phase: 'active' }, loot: { id: r.client.localId, set: { xp: 5 }, items: { at: 0, add: [] } } }, ev: [{ type: 'reward', playerId: r.client.localId, xp: 5 }] }); r.run(1 / 60);
    expect(s.phase).toBe('failed'); expect(s.loot[r.client.localId]).toMatchObject({ xp: 0, items: [{ uid: 'X4' }] });
  });
});

describe('Nachlieferung nach Wiederverbindung', () => {
  it('holt Dialog, Geschichts-Flag und Beute aus der Trennung nach, jeweils einmal', () => {
    const r = line(), id = r.client.localId; r.run(0.7); r.drop(); const w = r.host.world; w.openDialog(id, dialog('boon_1'), 'netztest'); w.openDialog(r.host.localId, dialog('boon_2'), 'netztest'); story(w, id, 'lore_x'); w.lootOf(id).xp = 500; r.run(0.3);
    r.reconnect(); r.run(0.8); expect(mine(r.events, id, 'story').length).toBe(1); expect(r.events.filter((e) => e.type === 'dialog').map((e) => e.dialog.id)).toEqual(['boon_1']); expect(loot(r).client.xp).toBe(500);
    answers.length = 0; r.client.command({ cmd: 'dialog', dialogId: 'boon_1', option: 'a' }); r.run(0.5); expect(answers).toEqual(['a']); expect(mine(r.events, id, 'dialogClose').length).toBe(1);
  });
  it('wiederholt unterwegs Verlorenes, aber nichts bereits Zugestelltes', () => {
    const r = line(), id = r.client.localId, w = r.host.world; r.run(0.7); w.openDialog(id, dialog('d1'), 'netztest'); story(w, id, 's1'); r.run(0.5); w.openDialog(id, dialog('d2'), 'netztest'); story(w, id, 's2'); r.run(2 / 60); r.drop(); r.run(0.2); r.reconnect(); r.run(0.8);
    expect(r.events.filter((e) => e.type === 'dialog').map((e) => e.dialog.id)).toEqual(['d1', 'd2']); expect(mine(r.events, id, 'story').map((e) => e.flag)).toEqual(['s1', 's2']);
  });
  it('fragt erneut, wenn die Antwort verloren ging', () => {
    const r = line(), id = r.client.localId, w = r.host.world; r.run(0.7); w.openDialog(id, dialog('d3'), 'netztest'); r.run(0.5); r.client.command({ cmd: 'dialog', dialogId: 'd3', option: 'a' }); r.drop(); r.run(0.2); r.reconnect(); r.run(0.8); expect(r.events.filter((e) => e.type === 'dialog').length).toBe(2);
  });
  it.each([4, 6, 8])('schließt einen beantworteten Dialog, auch wenn die Leitung %i Frames nach der Antwort abreißt', (frames) => {
    const r = line(), id = r.client.localId, w = r.host.world; r.run(0.7); w.openDialog(id, dialog('d4'), 'netztest'); r.run(0.5); r.client.command({ cmd: 'dialog', dialogId: 'd4', option: 'a' }); r.run(frames / 60); expect(w.mem.dialogs).toEqual({}); r.drop(); r.run(0.2); r.reconnect(); r.run(0.8);
    expect(r.events.filter((e) => e.type === 'dialog').length).toBe(1); expect(mine(r.events, id, 'dialogClose').length).toBe(1);
  });
  it('World.reopenDialogs meldet nur offene Dialoge des Spielers', () => {
    const { w, p } = world({ empty: true }); w.openDialog(p.id, dialog('x'), 'netztest'); w.openDialog(p.id, dialog('y'), 'netztest'); w.command(p.id, { cmd: 'dialog', dialogId: 'x', option: 'a' }); w.drain();
    w.reopenDialogs(p.id + 99); expect(w.drain()).toEqual([]); w.reopenDialogs(p.id); expect(w.drain()).toEqual([{ type: 'dialog', playerId: p.id, dialog: dialog('y') }]);
  });
  it('begrenzt Pings auf gültige Werte, Karte und Häufigkeit', () => {
    const { w, p } = world({ empty: true }), ping = (x: any, z: any) => { w.command(p.id, { cmd: 'ping', x, z }); return w.drain(); }; w.drain();
    expect(ping(null, 'a')).toEqual([]); expect(ping(NaN, 3)).toEqual([]); expect(ping(-5, 1e9)).toEqual([{ type: 'ping', playerId: p.id, x: 0, z: w.map.h }]); expect(ping(1, 1)).toEqual([]); w.state.time += 0.31; expect(ping(1, 2)).toEqual([{ type: 'ping', playerId: p.id, x: 1, z: 2 }]);
  });
});

describe('Vorhersage der eigenen Figur', () => {
  it('zeigt Niederschlag und Wiederbelebung statt der alten Aktion und rutscht dabei nicht', () => {
    const r = line(0.08), p = r.link.player, w = r.host.world; r.run(0.7); const go = (t: number) => ({ mx: 1, buttons: t > 0.4 && t < 0.5 ? BTN.attack : 0, aimX: p.x + 9, aimZ: p.z }); r.run(0.5, go); expect(me(r.client).action).not.toBeNull();
    w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' } as any); expect(p.downed).toBe(true); let slip = 0; r.run(0.8, () => ({ mx: 1 }), () => { const a = me(r.client); if (a.downed) slip = Math.max(slip, Math.hypot(a.x - p.x, a.z - p.z)); });
    expect(me(r.client)).toMatchObject({ downed: true, action: null }); expect(me(r.client).anim.clip).toBe('downed'); expect(slip).toBeLessThan(0.06);
    let revive = 0; reviveActor(w, p, 0); r.run(0.8, undefined, () => { if (me(r.client).anim.clip === 'revive') revive++; }); expect(revive).toBeGreaterThan(5); expect(me(r.client)).toMatchObject({ downed: false }); expect(Math.hypot(me(r.client).x - p.x, me(r.client).z - p.z)).toBeLessThan(0.06);
    p.dead = true; r.run(0.4); expect(me(r.client).anim.clip).toBe('death');
  });
  it('gibt vom Server ausgeführte, nicht vorhergesagte Einsätze samt Aktion weiter', () => {
    const r = line(), p = r.link.player, id = p.setup!.abilities[0]; r.run(0.7); expect(tryCast(r.host.world, p, id, p.x + 3, p.z, 0)).toBe(true); let frames = 0; r.run(0.7, undefined, () => { if (me(r.client).action?.id === id) frames++; });
    expect(mine(r.events, p.id, 'cast').filter((e) => e.phase === 'windup').map((e) => e.ability)).toEqual([id]); expect(frames).toBeGreaterThan(0); expect(me(r.client).cooldowns[id]).toBeGreaterThan(0.5);
  });
  it('meldet vorhergesagte Einsätze im Kampf nicht doppelt', () => {
    const r = rig(), p = r.link.player, id = p.id; r.run(0.7); r.events.length = r.hostEvents.length = 0;
    r.run(6, (t) => ({ mx: Math.sin(t), aimX: p.x + 5, aimZ: p.z, buttons: (t % 2 < 1 ? BTN.attack : 0) | (t % 1.5 < 0.1 ? BTN.dodge : 0) | (t % 3 > 2.8 ? BTN.a1 : 0) })); r.run(0.5);
    for (const type of ['cast', 'dodge']) { const h = mine(r.hostEvents, id, type).length, c = mine(r.events, id, type).length; expect(h).toBeGreaterThan(2); expect(Math.abs(c - h)).toBeLessThanOrEqual(1); }
  });
  it.each([0.03, 0.1])('wirkt am Ende der Abklingzeit auf beiden Seiten (%f s Latenz)', (latency) => {
    const r = line(latency), p = r.link.player, id = p.setup!.abilities[0]; r.run(0.8); r.host.world.actor(p.id)!.cooldowns[id] = 1; r.run(0.4); expect(me(r.client).cooldowns[id]).toBeGreaterThan(0); r.events.length = r.hostEvents.length = 0;
    let n = 0; r.run(1.2, () => { const left = me(r.client).cooldowns[id] ?? 0; return { aimX: p.x + 4, aimZ: p.z, buttons: left < 0.05 && ++n < 4 ? BTN.a1 : 0 }; }); const wind = (l: any[]) => mine(l, p.id, 'cast').filter((e) => e.phase === 'windup').length;
    expect(wind(r.hostEvents)).toBe(1); expect(wind(r.events)).toBe(1); expect(mine(r.events, p.id, 'denied')).toEqual([]);
  });
  it.each([0.03, 0.1])('lässt eine frische Abklingzeit nicht verschwinden (%f s Latenz)', (latency) => {
    const r = line(latency), p = r.link.player, id = p.setup!.abilities[0]; for (let i = 0; i < 5; i++) { const e = r.host.world.spawnEnemy('lost', p.x + 6 + i, p.z); e.stats.power = e.stats.moveSpeed = 0; } r.run(0.8);
    for (let k = 0; k < 6; k++) { p.energy = p.stats.maxEnergy; delete p.cooldowns[id]; p.hp = p.stats.maxHp; r.run(0.6); let seen = false; r.run(0.5, (t) => ({ aimX: p.x + 4, aimZ: p.z, buttons: t < 0.05 ? BTN.a1 : 0 }), () => { const c = me(r.client).cooldowns[id] ?? 0; if (c > 0.5) seen = true; else if (seen) throw new Error('Abklingzeit verschwunden'); }); expect(seen).toBe(true); }
  });
  it.each([0.03, 0.1])('taumelt nicht länger als der Server (%f s Latenz)', (latency) => {
    const r = line(latency), p = r.link.player; r.run(0.8); setAction(p, 'stagger', 0, 0, 0.8, 'stagger'); let hostEnd = 0, clientEnd = 0, seen = 0;
    r.run(1.3, undefined, (i) => { if (p.action?.id === 'stagger') hostEnd = i; if (me(r.client).action?.id === 'stagger') { clientEnd = i; seen++; } }); expect(seen).toBeGreaterThan(5); expect(clientEnd).toBeLessThanOrEqual(hostEnd + 1);
  });
  it('zeigt die Ultimate erst bereit, wenn der Server sie zulässt, und meldet Ablehnungen einmal', () => {
    const r = line(), p = r.link.player; r.run(0.7); p.ult = 99.9; r.run(0.3); expect(me(r.client).ult).toBeLessThan(100); const ult = (t: number) => ({ buttons: t < 0.1 ? BTN.ult : 0 });
    r.run(0.8, ult); expect(mine(r.events, p.id, 'cast')).toEqual([]); expect(mine(r.events, p.id, 'denied').map((e) => e.reason)).toEqual(['energy']);
    r.host.world.emit({ type: 'denied', playerId: p.id, reason: 'energy' }); r.run(0.5); expect(mine(r.events, p.id, 'denied').length).toBe(2); // ohne eigene Vorhersage bleibt die Meldung des Servers
    p.ult = 100; r.run(0.3); expect(me(r.client).ult).toBe(100);
  });
});

it('gibt dem eigenen Akteur des Gastes seine Belegung', () => { const r = line(); r.run(0.7); const a = me(r.client); expect(a.setup?.abilities).toEqual(r.link.player.setup!.abilities); r.client.command({ cmd: 'setup', setup: { ...a.setup!, level: 3 } }); r.run(0.3); expect(me(r.client).setup!.level).toBe(3); });
it('meldet der Simulation, ob der Mitspieler gerade fehlt', () => { const r = line(), a = r.link.player; r.run(0.7); expect(a.mem.absent).toBe(false); r.drop(); r.run(0.1); expect(a.mem.absent).toBe(true); r.reconnect(); r.client.enter(); r.run(0.5); expect(a.mem.absent).toBe(false); });
it('Getrennte sind auf den Geräten der anderen als solche erkennbar', () => {
  const r = line(), a = r.link.player; r.run(0.7); expect(!!a.away).toBe(false); r.drop(); r.run(0.1); expect(a.away).toBe(true); r.reconnect(); r.client.enter(); r.run(0.5); expect(a.away).toBe(false);
  const other = r.host.world.actor(r.host.localId)!, seen = () => r.client.state.actors.find((x) => x.id === other.id)!.away; for (const v of [true, false]) { other.away = v; r.run(0.5); expect(seen()).toBe(v); }
});
it('Zustände und Aktionen Fremder laufen weiter, ohne je Bild neue Objekte anzulegen', () => {
  const r = line(), w = r.host.world, foe = w.spawnEnemy('lost', r.link.player.x + 4, r.link.player.z); foe.stats.maxHp = foe.hp = 1e5; r.run(0.3); w.status(foe, 'burn', 5); setAction(foe, 'probe', 1, 1, 1, 'attack1', 0); r.run(0.4);
  const a = r.client.state.actors.find((x) => x.id === foe.id)!, st = a.statuses.find((x) => x.id === 'burn')!, act = a.action!, t = st.t, at = act.t; expect(act.phase).toBe('windup'); r.run(0.1);
  expect(a.statuses.find((x) => x.id === 'burn')).toBe(st); expect(st.t).toBeCloseTo(t - 0.1, 1); expect(a.action).toBe(act); expect(act.t).toBeGreaterThan(at);
  r.run(1); expect(a.action?.phase).toBe('active'); r.run(5.5); expect(a.statuses.some((x) => x.id === 'burn')).toBe(false); expect(a.action?.id).not.toBe('probe');
});
