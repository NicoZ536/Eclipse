/** Umrüsten trifft auf einen neueren Stand des Servers: kein Entweder-oder, kein verlorener Fund. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterSave } from '../src/contracts/meta';
import { EQUIP_SLOTS } from '../src/contracts/ids';
import { Rng } from '../src/core/rng';
import * as A from '../src/meta/actions';
import { contentSum } from '../src/meta/saving/compare';
import { carryGear } from '../src/meta/saving/gear';
import { PASSWORD, cleanup, serve } from './server.kit';
import { device, sleep, stub } from './app.account.kit';
import { hero, item, loot, runState } from './meta.helpers';

beforeEach(stub); afterEach(async () => { await cleanup(); vi.unstubAllGlobals(); });
const uids = (c: CharacterSave) => [...Object.values(c.equipment), ...c.inventory].map((i) => i!.uid).sort(), until = async (ok: () => unknown) => { for (let i = 0; i < 500; i++) { if (await ok()) return; await sleep(10); } throw new Error('Trat nicht ein'); };

describe('Griffe auf einen neueren Stand übertragen', () => {
  const pair = () => { const h = hero({ level: 5 }); h.c.equipment = { helm: item({ slot: 'helm' }), ring1: item({ slot: 'ring' }), ring2: item({ slot: 'ring' }) }; h.c.inventory = [item({ slot: 'chest' }), item({ slot: 'helm', rarity: 'rare' })]; const mine = structuredClone(h.p), theirs = structuredClone(h.p); return { base: h.p, mine, theirs, m: mine.characters[0]!, t: theirs.characters[0]! }; };
  it('legt ab, legt an, tauscht Ringe und behält, was der Server verbuchte', () => {
    const { base, mine, theirs, m, t } = pair(), find = item({ rarity: 'epic' }), [r1, r2] = [m.equipment.ring1!, m.equipment.ring2!]; A.applyRunResult(theirs, t, runState(), loot({ xp: 300, resources: { gold: 200 }, items: [find] }), true);
    A.unequip('helm')(mine, m); A.equip(m.inventory[0]!.uid)(mine, m); A.equip(r1.uid, 'ring2')(mine, m); A.toggleLock(r1.uid)(mine, m); const out = carryGear(base, mine, theirs)!, c = out.characters[0]!; expect(c.equipment.helm).toBeUndefined(); expect(c.equipment.chest!.uid).toBe(m.equipment.chest!.uid); expect([c.equipment.ring1!.uid, c.equipment.ring2!.uid, c.equipment.ring2!.locked]).toEqual([r2.uid, r1.uid, true]);
    expect(uids(c)).toEqual(uids(t)); expect(uids(c)).toContain(find.uid); expect(out.resources).toEqual(theirs.resources); expect(c.level).toBe(t.level); expect(carryGear(base, structuredClone(base), theirs)).toEqual(theirs);
  });
  it('greift nicht, sobald hier mehr geschah als Umrüsten', () => {
    for (const f of [(p: any) => { p.resources.gold += 1; }, (p: any) => { p.characters[0].inventory.pop(); }, (p: any) => { p.characters[0].inventory.push(item()); }, (p: any) => { p.characters[0].inventory[0].upgrade++; }, (p: any) => { p.characters[0].attributes.strength++; }, (p: any) => { p.characters.pop(); }]) { const { base, mine, theirs } = pair(); f(mine); expect(carryGear(base, mine, theirs)).toBeNull(); }
  });
  it('lässt einen Platz in Ruhe, wenn es das gewünschte Stück dort nicht mehr gibt', () => { const { base, mine, theirs, m, t } = pair(), old = t.equipment.helm!.uid, want = m.inventory[1]!.uid; A.equip(want)(mine, m); t.inventory = t.inventory.filter((i) => i.uid !== want); expect(carryGear(base, mine, theirs)!.characters[0]!.equipment.helm!.uid).toBe(old); });
  it('verliert und verdoppelt über viele zufällige Griffe nichts', () => {
    const rng = new Rng(5); for (let n = 0; n < 300; n++) {
      const { base, mine, theirs, m, t } = pair(), act = (p: any, c: CharacterSave) => { const s = rng.pick(EQUIP_SLOTS); if (rng.chance(0.4)) A.unequip(s)(p, c); else if (c.inventory.length) A.equip(rng.pick(c.inventory).uid)(p, c); else A.equip(rng.pick(Object.values(c.equipment))!.uid, 'ring2')(p, c); };
      for (let i = 0; i < 6; i++) act(mine, m); for (let i = 0; i < 3; i++) act(theirs, t); if (rng.chance(0.5)) A.equipFind(item({ slot: rng.pick(['helm', 'ring', 'boots'] as const) }))(theirs, t); const out = carryGear(base, mine, theirs)!, c = out.characters[0]!; expect(uids(c)).toEqual(uids(t)); for (const s of EQUIP_SLOTS) if (c.equipment[s]) expect(A.slotsFor(c.equipment[s]!)).toContain(s);
    }
  });
});

describe('Konto: Hochladen und Abrechnung überschneiden sich', () => {
  const find = item({ slot: 'boots', rarity: 'legendary' }), share = (outcome: 'failed' | 'victory' = 'failed') => ({ run: { time: 9, cleared: [1], secrets: 0 }, loot: loot({ xp: 90, resources: { gold: 100 }, items: [find] }), story: [], outcome });
  const start = async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); a.hero('Held'); const c = a.app.character; c.equipment.helm = item({ slot: 'helm' }); c.inventory.push(item({ slot: 'chest' })); a.app.touch(); a.app.save(); expect((await a.account.ready()).ok).toBe(true);
    await s.helper.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: 1, characterId: c.id }] }); return { s, d, a, helm: c.equipment.helm.uid as string, mine: () => a.app.character as CharacterSave, theirs: async () => (await s.helper.profile(1)).profile };
  };
  it.each([true, false])('Helm abgelegt, Upload kommt nach der Buchung an: beides gilt, ohne Frage (Hauptmenü: %s)', async (idle) => {
    const { s, d, a, helm, mine, theirs } = await start(); d.rule = (m) => (m === 'PUT' ? 'hold' : 'ok'); expect(a.app.act(A.unequip('helm')).ok).toBe(true); const sent = a.account.ready(); await until(() => d.held.length); if (!idle) a.app.awaiting = { left: 60, show: false };
    const r = await s.helper.runBook('l', 1, share()); d.rule = () => 'ok'; d.held.splice(0).forEach((f) => f()); const adopted = a.account.adoptBooked(r); expect((await sent).ok).toBe(true); expect(await adopted).toEqual({ ok: true }); a.app.awaiting = null; await until(() => a.st.sync === 'saved');
    expect(a.st.choice).toBeNull(); expect(mine().equipment.helm).toBeUndefined(); expect(uids(mine())).toEqual(expect.arrayContaining([helm, find.uid])); expect(mine().stats.runs).toBe(1); expect(a.gold).toBeGreaterThan(0); expect(contentSum(await theirs())).toBe(contentSum(a.p));
  });
  it('fragt weiterhin, wenn hier wirklich etwas anderes geschah', async () => {
    const { s, a } = await start(); a.app.saveIn = 0; const r = await s.helper.runBook('l', 1, share()); a.app.profile.resources.gold = 7; a.app.touch(); a.app.save(); expect(await a.account.adoptBooked(r)).toMatchObject({ code: 'save_conflict' }); expect(a.st.choice).toBe('conflict');
  });
  it('ein verspätet angelegter Fund ist nach dem Umrüsten noch da', async () => {
    const { s, a, helm, mine, theirs } = await start(); await s.helper.runWear('l', 1, { item: find, rev: a.account.rev }, share()); a.app.act(A.unequip('helm')); expect((await a.account.ready()).ok).toBe(true); await until(() => a.st.sync === 'saved'); expect(a.st.choice).toBeNull(); expect(mine().equipment.boots!.uid).toBe(find.uid); expect(mine().equipment.helm).toBeUndefined();
    const r = await s.helper.runBook('l', 1, share()); expect(await a.account.adoptBooked(r)).toEqual({ ok: true }); expect(uids(mine()).filter((u) => u === find.uid)).toHaveLength(1); expect(uids(mine())).toContain(helm); expect(contentSum(await theirs())).toBe(contentSum(a.p));
  });
  it('… auch wenn der Spieler danach seinen eigenen, älteren Stand wählt', async () => {
    const { s, a, mine } = await start(); await s.helper.runWear('l', 1, { item: find, rev: a.account.rev }, share()); a.gold_(5); await until(() => a.st.choice === 'conflict'); expect(await a.account.choose('local')).toEqual({ ok: true }); expect(uids(mine())).not.toContain(find.uid);
    const r = await s.helper.runBook('l', 1, { ...share('victory'), loot: { ...share().loot, claimed: [find.uid] } }); expect(await a.account.adoptBooked(r)).toEqual({ ok: true }); expect(uids(mine()).filter((u) => u === find.uid)).toHaveLength(1); expect(r.summary.itemsKept.map((i) => i.uid)).toContain(find.uid);
  });
});
