import { describe, expect, it } from 'vitest';
import { setupFor, spec } from './helpers';
import { LocalSession } from '../src/app/LocalSession';
import { HostLink } from '../src/net/HostLink';
import { ClientSession } from '../src/net/ClientSession';
import { LoopbackTransport } from '../src/net/transport';
import { emptyInput } from '../src/sim/World';
import { Abilities, Classes } from '../src/sim/registry';
import type { Actor } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { abilityIn, kitOf, type CastSlot } from '../src/input/kit';
import { autoAim, dragAim, isSupport, type TargetQuery } from '../src/input/targeting';

const actor = (id: number, x: number, z: number, o: Partial<Actor> = {}): Actor => ({ id, x, z, facing: 0, radius: 0.45, team: 'foes', kind: 'enemy', hp: 100, stats: { maxHp: 100 }, statuses: [], elite: [], boss: null, dead: false, downed: false, ...o }) as unknown as Actor;
const SLOTS: CastSlot[] = ['a1', 'a2', 'a3', 'a4', 'ult', 'special'];
const IDS: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'];

describe('Belegung der eigenen Figur', () => {
  it('Mitspieler: der übertragene Akteur nutzt die gemeldete Belegung, solange ihm `setup` fehlt', () => {
    const setup = { ...setupFor('arcanist', { name: 'Zwei' }), special: 'sp_ward' }, sp = spec('woods', 42), host = new LocalSession(sp, setupFor('guardian'), null, 'host'), link = new HostLink(host, 1, setup);
    const [ht, ct] = LoopbackTransport.pair({ latency: 0.02, jitter: 0, loss: 0, random: () => 0.5 }), client = new ClientSession(1, sp, link.player.id, setup, ct);
    ht.onReliable = (t) => { if (JSON.parse(t).t === 'entered') link.entered = true; }; ht.onFast = (b) => link.receive(b); ct.onReliable = (t) => client.onHost(JSON.parse(t)); ct.onFast = (b) => client.onFast(b); link.attach(ht); client.enter();
    for (let i = 0; i < 40; i++) { host.update(1 / 60, emptyInput()); host.drain(); client.update(1 / 60, emptyInput()); client.drain(); ht.advance(1 / 60); ct.advance(1 / 60); }
    const me = client.state.actors.find((a) => a.id === client.localId)!; expect(me).toBeTruthy();
    const bare = { ...me, setup: null } as unknown as Actor; expect(kitOf(bare, null)).toBeNull(); for (const s of SLOTS) expect(abilityIn(null, s)).toBeUndefined();
    const kit = kitOf(bare, setup); expect(SLOTS.map((s) => abilityIn(kit, s)?.id)).toEqual([...setup.abilities, setup.ultimate, 'sp_ward']);
    expect(kitOf(me, setup)!.abilities).toEqual(setup.abilities);
  });
  it('eine vorhandene `setup` geht vor; leerer Platz bleibt leer', () => { const own = { ...setupFor('shade'), special: null }, kit = kitOf({ setup: own }, setupFor('guardian')); expect(kit).toBe(own); expect(abilityIn(kit, 'special')).toBeUndefined(); });
});

describe('Autoziel mit den echten Fähigkeiten', () => {
  const me = actor(1, 20, 20, { team: 'heroes', kind: 'player', hp: 60 }), ally = actor(2, 17, 20, { team: 'heroes', kind: 'player', hp: 20 }), foe = actor(3, 22, 20);
  const q: TargetQuery = { actors: [me, ally, foe], me, mode: 'smart', map: null, dirX: 0, dirZ: 0, current: 0 };
  const all = [...IDS.flatMap((c) => { const d = Classes.get(c); return [...d.abilities, ...d.ultimates].map((x) => Abilities.get(x.id)); }), ...Abilities.all().filter((d) => d.slot === 'special')];
  it('Angriffe suchen den Gegner, Heilung und Schutzflächen den Verletzten', () => {
    expect(all.length).toBeGreaterThanOrEqual(45); const support = all.filter(isSupport).map((d) => d.id).sort(); expect(support).toEqual(['life_return', 'soul_well', 'warding_banner']);
    for (const d of all) expect(autoAim(d, me, foe, false, q).targetId, d.id).toBe(isSupport(d) ? 2 : 3);
  });
  it('Ziehen: Heilung nimmt den Verbündeten in Zugrichtung, sonst einen selbst', () => {
    const heal = Abilities.get('life_return'); expect(dragAim(heal, me, -1, 0, 1, q).targetId).toBe(2); expect(dragAim(heal, me, 1, 0, 1, q).targetId).toBe(1);
    const well = Abilities.get('soul_well'); expect(dragAim(well, me, 0, 1, 1, q)).toEqual({ x: 20, z: 20 + well.range, targetId: 0 });
  });
});
