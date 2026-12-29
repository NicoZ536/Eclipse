import { describe, expect, it } from 'vitest';
import { depart, group, guest, invite, camp, settle, type Group } from './app.kit';
import { item } from './meta.helpers';

// Eine allein begonnene Mission zieht zum Server um, sobald jemand dazukommt: nie doppelt, nie verloren, ohne Ladebild.

/** `a` spielt allein in einem Wald ohne Gegner und hat schon etwas gefunden; `b` wartet in seiner Zuflucht. */
async function alone(calm = true): Promise<{ g: Group; a: any; b: any; w: any; find: any }> {
  const g = await group('guardian', 'shade'), [a, b] = g.l; a.startExpedition('woods', 'wanderer'); await g.sim(0.4); b.social.answerEmbark(false); await g.sim(0.4); const w = a.session.world; if (calm) w.mem.spawned = Object.fromEntries(w.map.rooms.map((r: any) => [r.id, true]));
  const find = item({ slot: 'helm', rarity: 'rare' }), l = w.lootOf(a.session.localId); l.items.push(find); l.xp = 500; l.resources.gold = 300; await g.sim(1); expect(a.session.role).toBe('solo'); return { g, a, b, w, find };
}
const owned = (a: any, uid: string) => [...Object.values(a.character.equipment), ...a.character.inventory].filter((i: any) => i.uid === uid).length;
/** Nach dem Ende der Mission: genau einmal verbucht, im Browser wie im Konto */
const once = (g: Group, a: any, uid: string) => { expect([a.character.stats.runs, owned(a, uid)]).toEqual([1, 1]); const p: any = g.s.backend.profile(a.acc.id); expect(p.characters[0].stats.runs).toBe(1); expect(p.characters[0].inventory.filter((i: any) => i.uid === uid)).toHaveLength(1); expect(a.profile.resources.gold).toBe(p.resources.gold); expect(g.s.errors).toEqual([]); };
const foe = (w: any, a: any, d = 8) => { const me = w.actor(a.session.localId), at = w.freeSpot(me.x + d, me.z, 0.6), e = w.spawnEnemy('lost', at.x, at.z, { level: 1 }); return e; };

describe('Jemand kommt in die eigene Mission', () => {
  it('zieht ohne Ladebild und ohne Neuaufbau um: dieselbe Karte, derselbe Ort, dieselbe Beute', async () => {
    const { g, a, b, w, find } = await alone(), me = w.actor(a.session.localId), at = w.freeSpot(me.x - 3, me.z + 3, 0.6) /* abseits des Wagens, der hier losfährt und Leute im Weg zur Seite schiebt */; me.x = me.px = at.x; me.z = me.pz = at.z; me.hp = Math.round(me.stats.maxHp * 0.6); const map = a.session.map, built = a.levels.length, screens: string[] = []; a.on('screen', (x: string) => screens.push(x)); const seen: any[] = []; a.on('session', (x: any) => seen.push(x.role));
    b.social.joinRun(true); await g.sim(0.1); await g.sim(1); expect([a.session.role, seen, screens, a.levels.length - built]).toEqual(['client', ['client'], [], 0]); expect(a.session.map).toBe(map); const now = a.session.state.actors.find((x: any) => x.id === a.session.localId); expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(0.6); expect(now.hp).toBeGreaterThan(now.stats.maxHp * 0.5); expect(now.hp).toBeLessThan(now.stats.maxHp);
    expect(a.session.state.run.loot[a.session.localId].items.map((i: any) => i.uid)).toEqual([find.uid]); expect(a.paused).toBe(false); await g.sim(0.5); expect(b.session.state.run.phase).toBe('active'); expect(b.session.state.spec.seed).toBe(w.state.spec.seed); const both = g.s.world().players; expect(both).toHaveLength(2); expect(Math.hypot(both[0]!.x - both[1]!.x, both[0]!.z - both[1]!.z)).toBeLessThan(4);
    a.touch(); await a.flush(); expect(a.saves.at(-1).openRun).toBeUndefined(); g.s.world().endRun(true); await g.sim(4.6); expect([a.screen, b.screen]).toEqual(['result', 'result']); once(g, a, find.uid); expect(b.character.stats.runs).toBe(1);
  });
  it('trägt den Vermerk im Spielstand, bevor der Server etwas erfährt, und lädt vorher hoch', async () => {
    const { g, a, b } = await alone(); a.act((_p: any, c: any) => { c.level = 4; return { ok: true }; }); const real = a.cloud.handOver; let saved: any, rev = 0; a.cloud.handOver = async (h: any) => { saved = a.saves.at(-1); rev = h.rev; return real(h); }; b.social.joinRun(true); await g.sim(1.5);
    expect(saved.openRun).toMatchObject({ handed: g.s.adoptions[0]!.ticket, id: g.s.adoptions[0]!.openRun }); expect(rev).toBe(a.acc.rev); expect(g.s.adoptions[0]).toMatchObject({ v: 1, characterId: a.character.id, spec: { regionId: 'woods', difficulty: 'wanderer' }, loot: { xp: 500 } }); expect(g.s.world().players[0]!.level).toBe(4);
  });
  it('wartet, bis alle Gegner in der Nähe besiegt sind, und sagt beiden, worauf', async () => {
    const { g, a, b, w } = await alone(), e = foe(w, a); b.social.joinRun(true); await g.sim(1.5); expect([a.session.role, g.s.adoptions.length]).toEqual(['solo', 0]); expect(a.social.waiting).toEqual({ kind: 'others', names: ['shade1'] }); expect(b.social.waiting).toEqual({ kind: 'you', names: ['guardian0'] }); const t = w.state.time; await g.sim(0.5); expect(w.state.time, 'gespielt wird derweil weiter').toBeGreaterThan(t);
    w.damage(w.actor(a.session.localId), e, { amount: 1e7, flat: true, element: 'physical' }); w.state.mood.danger = 0; await g.sim(4); expect(a.session.role).toBe('client'); expect(b.session.state.run.phase).toBe('active'); expect(a.social.waiting).toBeNull();
  });
  it('nimmt der andere den Wunsch zurück, bleibt alles, wie es war', async () => { const { g, a, b, w } = await alone(); foe(w, a); b.social.joinRun(true); await g.sim(0.6); b.social.joinRun(false); await g.sim(0.3); expect([a.social.waiting, b.social.waiting, a.hand]).toEqual([null, null, null]); expect(a.session.world).toBe(w); });
  it('lehnt der Server ab, spielt man ungestört weiter; der nächste Versuch folgt erst nach einer Pause', async () => {
    const { g, a, b, w, find } = await alone(); g.s.cfg.refuse = 'busy'; b.social.joinRun(true); await g.sim(0.6); expect(g.s.adoptions).toHaveLength(1); expect(a.session.world).toBe(w); expect(a.toasts).toEqual([]); const t = w.state.time; await g.sim(5); expect(w.state.time - t).toBeGreaterThan(4.5); expect(g.s.adoptions).toHaveLength(1); await a.flush(); expect(a.saves.at(-1).openRun.handed).toBeUndefined();
    g.s.cfg.refuse = null; await g.sim(6.5); expect(g.s.adoptions).toHaveLength(2); expect(g.s.adoptions[1]!.ticket).not.toBe(g.s.adoptions[0]!.ticket); expect(a.session.role).toBe('client'); g.s.world().endRun(false); await g.sim(4.6); once(g, a, find.uid);
  }, 20_000);
  it.each(['speichern', 'hochladen', 'gedrosselt', 'belegt', 'keine Antwort'])('scheitert der Versuch, bevor der Server das Ticket einlöst (%s), folgt ein neuer: Der andere wartet nicht für immer', async (how) => {
    const { g, a, b, w, find } = await alone(), real = a.cloud.handOver, upload = a.upload.bind(a); let n = 0;
    if (how === 'speichern') a.store.save = ((save) => async (p: any) => { a.dirty = true; /* eben noch etwas gefunden */ return save(p); })(a.store.save.bind(a.store)); else if (how === 'hochladen') a.upload = async () => (!n++ ? { error: 'gerade nicht' } : upload()); else a.cloud.handOver = async (h: any) => (!n++ ? { ok: false, code: how === 'gedrosselt' ? 'too_many_requests' : how === 'belegt' ? 'busy' : 'offline', message: '' } : real(h));
    b.social.joinRun(true); await g.sim(0.6); const t = w.state.time; await g.sim(34); if (how !== 'speichern') expect(w.state.time, 'bis dahin geht es weiter').toBeGreaterThan(t); expect([a.session.role, b.session.role]).toEqual(['client', 'client']); expect(b.session.state.run.phase).toBe('active'); g.s.world().endRun(true); await g.sim(4.6); once(g, a, find.uid);
  }, 20_000);
  it('geht die Antwort verloren, übernimmt trotzdem die Welt des Servers', async () => { const { g, a, b, find } = await alone(); g.s.cfg.mute = true; b.social.joinRun(true); await g.sim(1.5); expect(a.session.role).toBe('client'); a.abandonRun(); await g.sim(1); once(g, a, find.uid); });
  it('kommt die Frage nie an, läuft die Welt im Browser weiter', async () => {
    const { g, a, b, w, find } = await alone(); a.cloud.handOver = async () => ({ ok: false, code: 'offline', message: '' }); b.social.joinRun(true); await g.sim(0.6); expect(a.held).toBe(true); await g.sim(3); expect(a.held, 'der Server weiß von nichts').toBe(false); expect(a.session.world).toBe(w); const t = w.state.time; await g.sim(1); expect(w.state.time).toBeGreaterThan(t); b.social.joinRun(false); await g.sim(0.3); a.quitToTitle(); await a.account.ready(); await g.sim(0.5); once(g, a, find.uid);
  });
  it('scheitert der erste Versuch, bevor der Server etwas weiß, folgt nach der Pause der nächste: Der andere wartet nicht ewig', async () => {
    for (const how of ['Hochladen', 'Frage'] as const) {
      const { g, a, b, find } = await alone(), up = a.upload.bind(a), real = a.cloud.handOver; let failed = 0;
      if (how === 'Hochladen') a.upload = async () => (failed++ ? up() : { error: 'gerade nicht' }); else a.cloud.handOver = async (h: any) => (failed++ ? real(h) : { ok: false, code: 'offline', message: '' });
      b.social.joinRun(true); await g.sim(4); expect([how, a.session.role, a.held, g.s.adoptions.length]).toEqual([how, 'solo', false, 0]); expect(a.social.waiting, 'der Wunsch gilt weiter').toEqual({ kind: 'others', names: ['shade1'] });
      await g.sim(12); expect([how, a.session.role, b.session.state.run.phase]).toEqual([how, 'client', 'active']); g.s.world().endRun(true); await g.sim(4.6); once(g, a, find.uid);
    }
  }, 40_000);
  it('ist gar nichts zu erfahren, geht es nach einer Frist allein weiter, und verbucht wird genau einmal', async () => {
    const { g, a, b, w, find } = await alone(); a.cloud.handOver = async () => { a.env.down = true; a.cloud.online = false; a.wire.close(); return { ok: false, code: 'offline', message: '' }; }; b.social.joinRun(true); await g.sim(10); expect(a.held).toBe(true); await g.sim(10); expect([a.held, a.session.world === w]).toEqual([false, true]); await a.flush(); expect(a.saves.at(-1).openRun.handed).toBeTruthy(); w.endRun(false); await g.sim(3.5); expect(a.character.stats.runs, 'erst fragen, dann verbuchen').toBe(0); await g.sim(8.5); expect([a.screen, a.session.state.run.phase]).toEqual(['game', 'hub']); expect(a.toasts.join()).toContain('Auswertung');
    // Bis dahin geht alles weiter, auch die nächste Mission; ihr Zwischenstand trägt den offenen Lauf mit
    expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); a.session.world.lootOf(a.session.localId).xp = 7; await g.sim(1); a.touch(); await a.flush(); expect(a.saves.at(-1).openRun.earlier.loot.items.map((i: any) => i.uid)).toEqual([find.uid]); expect(a.character.stats.runs).toBe(0);
    a.env.down = false; a.cloud.online = true; await g.sim(25); expect(a.session.state.run.phase).toBe('active'); await a.account.ready(); once(g, a, find.uid); expect(a.saves.at(-1).openRun.earlier).toBeUndefined();
  }, 40_000);
  it('hält der Server die Mission, kommt sie aber nicht an, geht es dort weiter, sobald die Leitung steht', async () => {
    const { g, a, b, find } = await alone(), real = a.cloud.handOver; a.cloud.handOver = async (h: any) => { a.env.down = true; a.wire.close(); return real(h); }; b.social.joinRun(true); await g.sim(24); expect([a.screen, a.session]).toEqual(['title', null]); expect(a.toasts.join()).toContain('läuft jetzt auf dem Server'); expect(a.character.stats.runs).toBe(0); a.env.down = false; await g.sim(12); expect([a.screen, a.session?.role]).toEqual(['game', 'client']); g.s.world().endRun(true); await g.sim(4.6); once(g, a, find.uid);
  }, 40_000);
  it('ist der Boss gefallen, kommt niemand mehr dazu', async () => { const { g, a, b, w } = await alone(); w.state.run.bossDown = true; b.social.joinRun(true); await g.sim(1); expect([g.s.adoptions.length, a.session.role, a.hand]).toEqual([0, 'solo', null]); });
  it('gilt auch für das Ende mitten im Umzug: abgebrochen wird genau einmal', async () => {
    for (const how of ['abandonRun', 'quitToTitle'] as const) for (const when of ['unterwegs', 'angenommen'] as const) {
      const { g, a, b, find } = await alone(); let go = () => {}; const real = a.cloud.handOver; a.cloud.handOver = async (h: any) => { const r = when === 'angenommen' ? await real(h) : null; await new Promise<void>((ok) => { go = ok; }); return r ?? real(h); }; if (when === 'angenommen') { a.line.t.onReliable = ((hear) => (x: string) => { if (!x.startsWith('{"t":"start"')) hear(x); })(a.line.t.onReliable); }
      b.social.joinRun(true); await g.sim(0.5); expect(a.held).toBe(true); a[how](); await g.sim(0.2); go(); await g.sim(0.5); if (when === 'angenommen') a.wire.close(); await g.sim(9); expect(a.held).toBe(false); await a.account.ready(); expect([how, when, a.character.stats.runs, owned(a, find.uid)]).toEqual([how, when, 1, 1]); expect(g.s.errors).toEqual([]); expect(g.s.missions.flatMap((m) => m.seats).some((s) => s.p.id === a.acc.id)).toBe(false);
    }
  }, 60_000);
});

describe('Neu geladen mitten im Umzug', () => {
  /** Die Seite stirbt, während die Übergabe läuft; `keep`: Der Server hatte sie schon. */
  async function crash(keep: boolean) {
    const t = await alone(), { g, a, b } = t; const real = a.cloud.handOver; let profile: any; a.cloud.handOver = async (h: any) => { profile = structuredClone(a.saves.at(-1)); if (keep) { a.wire.close(); await real(h); } return new Promise(() => {}); }; b.social.joinRun(true); await g.sim(0.5); expect(profile.openRun.handed).toBeTruthy(); a.asleep = true; a.line.stop(); await settle(); return { ...t, profile, again: (o: any = {}) => { const n = guest(g.s, 'guardian', { account: a.acc, profile, ...o }); g.l[0] = n; return n; } };
  }
  it('hat der Server die Mission, geht sie dort weiter und zählt nur dort', async () => { const { g, find, again } = await crash(true), n = again(); expect(n.character.stats.runs).toBe(0); await g.sim(1.5); expect([n.screen, n.session?.role]).toEqual(['game', 'client']); expect(n.saves.at(-1).openRun).toBeUndefined(); g.s.world().endRun(true); await g.sim(4.6); once(g, n, find.uid); });
  it('hat er sie nie bekommen, wird der Zwischenstand verbucht', async () => { const { g, find, again } = await crash(false), n = again(); expect(n.character.stats.runs).toBe(0); await g.sim(1); expect(n.system.recovered.summary.itemsKept).toHaveLength(1); expect(n.saves.at(-1).openRun).toBeUndefined(); await n.account.ready(); once(g, n, find.uid); });
  it('ist der Server nicht erreichbar, bleibt der Zwischenstand liegen, auch über weiteres Neuladen und neue Missionen, bis er antwortet', async () => {
    const { g, find, again } = await crash(false), n = again(); n.cloud.online = false; await g.sim(4); expect(n.character.stats.runs).toBe(0); expect(n.inMenu).toBe(false); n.updateSettings((x: any) => { x.shake = 0.2; }); await n.flush(); expect(n.saves.at(-1).openRun.handed).toBeTruthy(); n.asleep = true; n.line.stop(); const m = again({ profile: structuredClone(n.saves.at(-1)) }); m.cloud.online = false; await g.sim(1); expect(m.character.stats.runs).toBe(0);
    expect(m.startExpedition('woods', 'wanderer').ok, 'spielen geht trotzdem').toBe(true); await g.sim(0.5); expect(m.character.stats.runs).toBe(0); m.cloud.online = true; await g.sim(4); expect([m.character.stats.runs, owned(m, find.uid), m.session.state.run.phase]).toEqual([1, 1, 'active']);
  });
  it('ohne Anmeldung gilt der Zwischenstand sofort: Einen Server gibt es dann nicht', async () => { const { g, find, again } = await crash(false), n = again({ login: false, known: false }); await g.sim(0.3); expect([n.character.stats.runs, owned(n, find.uid)]).toEqual([1, 1]); });
});

describe('Mitgehen', () => {
  it('eine Einladung in eine laufende Mission beendet die eigene wie beim Abbrechen und führt über die Zuflucht hinein', async () => {
    const g = await camp('guardian', 'shade'), [a, b] = g.l, keep = item({ slot: 'boots', rarity: 'rare' }); for (const x of [a, b]) { x.startExpedition('woods', 'wanderer'); x.session.world.mem.spawned = Object.fromEntries(x.session.world.map.rooms.map((r: any) => [r.id, true])); } await g.sim(0.5); const l = b.session.world.lootOf(b.session.localId); l.items.push(keep); l.resources.gold = 200; l.xp = 50; l.kills = 3; const e = foe(a.session.world, a);
    a.social.invite(b.acc.id); await g.sim(0.3); expect(b.social.invites[0]).toMatchObject({ region: 'woods', difficulty: 'wanderer' }); b.social.answerInvite(b.social.invites[0].id, true); await g.sim(0.7); expect([b.session.role, b.session.state.run.phase, b.character.stats.runs, owned(b, keep.uid)]).toEqual(['solo', 'hub', 1, 1]); expect(b.social.waiting).toEqual({ kind: 'you', names: ['guardian0'] });
    const w = a.session.world; w.damage(w.actor(a.session.localId), e, { amount: 1e7, flat: true, element: 'physical' }); w.state.mood.danger = 0; await g.sim(4); expect([a.session.role, b.session.role, b.session.state.run.phase]).toEqual(['client', 'client', 'active']); expect(g.s.errors).toEqual([]);
  });
  it('eine Einladung ohne Mission stört die eigene nicht', async () => { const g = await camp('guardian', 'shade'), [a, b] = g.l; b.startExpedition('woods', 'wanderer'); await g.sim(0.4); const w = b.session.world; a.social.invite(b.acc.id); await g.sim(0.3); b.social.answerInvite(b.social.invites[0].id, true); await g.sim(0.4); expect(b.session.world).toBe(w); expect(a.social.party.run).toMatchObject({ solo: true, owner: b.acc.id }); });
  it('wechselt aus einer gemeinsamen Mission in eine andere, die erste wird verbucht', async () => {
    const g = await camp('guardian', 'shade', 'arcanist'), [a, b, c] = g.l; await invite(g, a, b); const d: Group = { s: g.s, l: [a, b], sim: g.sim }; await depart(d); c.startExpedition('woods', 'wanderer'); c.session.world.mem.spawned = Object.fromEntries(c.session.world.map.rooms.map((r: any) => [r.id, true])); await g.sim(0.5); c.social.invite(b.acc.id); await g.sim(0.3); b.social.answerInvite(b.social.invites[0].id, true); for (let i = 0; i < 12; i++) { await new Promise((ok) => setTimeout(ok, 60)); await g.sim(0.3); }
    expect([b.character.stats.runs, b.session.role, b.session.state.run.phase]).toEqual([1, 'client', 'active']); expect(c.social.party.members).toHaveLength(2); expect(a.social.party).toBeNull(); expect(g.s.errors).toEqual([]);
  }, 20_000);
  it('verwirft nichts, wenn die Leitung genau beim Zusagen fehlt', async () => { const g = await camp('guardian', 'shade'), [a, b] = g.l; a.startExpedition('woods', 'wanderer'); await g.sim(0.3); a.social.invite(b.acc.id); await g.sim(0.3); const i = b.social.invites[0]; b.env.down = true; b.wire.close(); await g.sim(0.3); b.social.answerInvite(i.id, true); expect(b.sorries).toEqual(['offline']); expect(b.social.invites).toEqual([i]); expect(b.session.state.run.phase).toBe('hub'); });
});
