import { describe, expect, it, vi } from 'vitest';
import { usePace } from '../src/data/pace';
import { newProfile } from '../src/meta/profile';
import { DialogHandlers } from '../src/sim/registry';
import { SOCIAL } from '../src/contracts/social';
import { BAG_FULL } from '../src/meta/actions';
import { camp, depart, events, group, guest, invite, make, page, play, settle, type Group } from './app.kit';
import { lineServer } from './line.rig';
import { item } from './meta.helpers';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

// Solo läuft die App allein; gemeinsam spielen vollständige Apps über die eine Leitung gegen tests/line.rig.ts, die Missionen darin sind echte Welten des Spielservers.

const solo = () => { const a = make(); a.startExpedition('woods', 'wanderer'); a.frame(0.016); const w = a.session.world; w.lootOf(a.session.localId).resources.gold = 300; w.lootOf(a.session.localId).xp = 10; return { a, w }; };
const booked = (a: any) => [a.character.stats.runs, a.profile.resources.gold > 0];
const buddies = (a: any) => a.session.state.actors.filter((x: any) => x.kind === 'companion').length;

describe('Laufabrechnung solo', () => {
  it('gibt die Belohnung auch beim Verlassen in den Sekunden nach dem Sieg', () => { const { a, w } = solo(); w.endRun(true); a.frame(0.016); a.quitToTitle(); expect(booked(a)).toEqual([1, true]); expect(a.profile.story.bosses).not.toEqual({}); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); });
  it('durch den Gang geht es ohne Auswertung gleich weiter, der erste Lauf ist verbucht', () => {
    const { a, w } = solo(); a.profile.story.unlockedRegions = ['woods', 'valtheris']; const p = w.players[0]!; p.potions = 6; w.state.run.onward = 'valtheris'; w.endRun(true); for (let i = 0; i < 400 && a.session?.state.spec.regionId !== 'valtheris'; i++) a.frame(1 / 60);
    expect(a.screen).toBe('game'); expect(a.session.state.spec).toMatchObject({ regionId: 'valtheris', tunnel: { from: 'woods' } }); expect(a.session.state.run.phase).toBe('active'); expect(a.session.world.players[0].potions).toBe(6); expect(a.character.stats.runs).toBe(1); expect(a.character.stats.victories).toBe(1);
    a.session.world.endRun(true); for (let i = 0; i < 400 && a.screen !== 'result'; i++) a.frame(1 / 60); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(2);
  });
  it('neues Tempo: Ein Auftrag zählt fürs Kapitel, nicht als Bosssieg', () => { usePace(true); try { const { a, w } = solo(); w.state.run.quest!.complete = true; w.endRun(true); a.frame(0.016); a.quitToTitle(); expect(booked(a)).toEqual([1, true]); expect(a.profile.story.chapters.woods.free).toBe(1); expect(a.profile.story.bosses).toEqual({}); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); } finally { usePace(false); } });
  it('wertet das Verlassen mitten im Lauf als Abbruch', () => { const { a } = solo(); a.quitToTitle(); expect(a.summary.victory).toBe(false); expect(a.character.stats.runs).toBe(1); expect(a.profile.resources.gold).toBeGreaterThan(0); expect(a.profile.resources.gold).toBeLessThan(300); });
  it.each(['pagehide', 'visibilitychange'])('sichert einen beendeten Lauf bei %s, ohne ihn danach doppelt zu zählen', (type) => {
    const { a, w } = solo(); w.endRun(true); a.frame(0.016); page.hidden = true; events[type]!(); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); expect(a.saves.at(-1).resources.gold).toBeGreaterThan(0); expect(a.character.stats.runs).toBe(0);
    page.hidden = false; a.setPaused(false); w.lootOf(a.session.localId).resources.gold = 340; for (let i = 0; i < 200; i++) a.frame(1 / 60); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(1); expect(a.summary.kept.gold).toBeGreaterThanOrEqual(340); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1);
  });
});

describe('Ankunft und Klänge des ersten Kampfs', () => {
  const tune = (a: any, settling: () => boolean, aims: string[] = []) => { a.audio.settling = settling; a.audio.prepare = (r: string) => aims.push(r); return aims; };
  it('allein hält die Welt still, bis der Kern da ist, und nie länger als 3 s; das Ziel wird sofort gemeldet', () => {
    let now = 1000, open = true; const clock = vi.spyOn(performance, 'now').mockImplementation(() => now); try {
      const a = make(), aims = tune(a, () => open), time = () => a.session.state.time; expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); expect(a.screen).toBe('game'); expect(aims).toEqual(['woods']); const t = time(); a.frame(0.05); now += 1000; a.frame(0.05); expect(time()).toBe(t); open = false; a.frame(0.05); expect(time()).toBeGreaterThan(t); open = true; const u = time(); a.frame(0.05); expect(time()).toBeGreaterThan(u);
      a.startExpedition('woods', 'wanderer'); a.frame(0.05); expect(time()).toBe(0); now += 3001; a.frame(0.05); expect(time()).toBeGreaterThan(0);
      a.enterHub(); a.frame(0.05); expect(time()).toBeGreaterThan(0); a.enterHub(); const b = make(); b.startExpedition('woods', 'wanderer'); b.frame(0.05); expect(b.session.state.time).toBeGreaterThan(0); // ohne Ton, ohne Antwort: kein Warten
    } finally { clock.mockRestore(); }
  });
  it('nach dem Warten beginnt die Welt mit einem gewöhnlichen Schritt, statt die Wartezeit nachzuholen', () => {
    const a = make(); let open = true; tune(a, () => open); a.startExpedition('woods', 'wanderer'); a.frame(0.05); expect(a.session.state.tick).toBe(0); open = false; a.frame(0.12); expect(a.session.state.tick).toBe(1); a.frame(0.05); expect(a.session.state.tick).toBeGreaterThanOrEqual(3);
  });
  it('die Probe hinter dem Ladebild lässt die echte Welt unberührt', () => {
    const run = (probe: boolean) => { const a = make(); a.startExpedition('woods', 'wanderer', 4711); const s = a.session, w = s.world, first = structuredClone(w.map); if (probe) { for (const _ of s.rehearse()); expect(w.state.tick).toBe(0); expect(w.map).toEqual(first); } for (let i = 0; i < 90; i++) w.step(); return JSON.stringify([w.state.actors.map((x: any) => [x.id, x.defId, x.x, x.z, x.hp, x.facing]), w.state.interactables, w.state.run]); };
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.42); try { expect(run(true)).toBe(run(false)); } finally { spy.mockRestore(); }
  });
  it('die Probe der Zuflucht sagt genau vorher, was der erste Schritt hinstellt, und lässt sie unberührt', () => {
    const a = make(); for (const f of ['prolog_done', 'door_mill', 'door_kiln', 'boss_light_keeper', 'boss_fleet_captain', 'boss_frost_nurse', 'boss_heart', 'talk_brannoc_links_12']) a.profile.story.flags[f] = true; a.enterHub(); const s = a.session, w = s.world; if (w.state.tick) throw new Error('die Zuflucht läuft schon'); const first = structuredClone(w.map); s.soon = undefined;
    const look = (i: any) => [i.id, i.kind, i.x, i.z, i.rot, i.data.npc ?? i.data.look ?? '']; for (const _ of s.foresee()); expect(w.state.tick).toBe(0); expect(w.map).toEqual(first); const before = new Set(w.state.interactables.map((i: any) => i.id)); w.step();
    const now = w.state.interactables.filter((i: any) => !before.has(i.id)); expect(now.length).toBeGreaterThan(5); expect(s.soon.map(look)).toEqual(now.map(look));
  });
  it('in der Gruppe laden alle das Ziel schon, während sie noch gefragt werden; bloßes Blättern am Portal erfährt niemand', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, own = tune(a, () => false), theirs = tune(b, () => false); b.aim('woods'); await g.sim(0.1); expect(own).toEqual([]); expect(theirs).toEqual(['woods']); theirs.length = 0; a.aim('woods'); await g.sim(0.1); expect(own).toEqual(['woods']); expect(theirs).toEqual([]);
    expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); await g.sim(0.5); expect(theirs).toEqual(['woods']); expect(b.goal).toBe('woods'); expect(b.session.state.spec.regionId).toBe('hub'); b.social.answerEmbark(true); await g.sim(1); expect(b.session.state.spec.regionId).toBe('woods'); expect(g.s.errors).toEqual([]);
  });
  it('ein abgelehnter Aufbruch lädt nichts vor; gemeinsam wartet niemand auf den Klang', async () => {
    const a = make(), aims = tune(a, () => true); expect(a.startExpedition('citadel', 'wanderer').ok).toBe(false); expect(aims).toEqual([]);
    const g = await group('guardian', 'shade'); for (const x of g.l) tune(x, () => true); await depart(g); const t = g.l.map((x) => x.session.state.time); await g.sim(0.5); for (const [i, x] of g.l.entries()) expect(x.session.state.time).toBeGreaterThan(t[i]!);
  });
});

describe('Charakterwechsel', () => {
  it('sperrt den Charakterwechsel im Lauf', () => { const a = make(), b = a.createCharacter('Zwei', 'shade'); a.startExpedition('woods', 'wanderer'); const other = a.profile.characters[0].id; a.selectCharacter(other); expect(a.character.id).toBe(b.id); a.deleteCharacter(b.id); expect(a.character.id).toBe(b.id); a.createCharacter('Drei', 'guardian'); expect(a.character.id).toBe(b.id); a.quitToTitle(); a.selectCharacter(other); expect(a.character.id).toBe(other); });
});

describe('In der Gruppe', () => {
  const saved = (g: Group, a: any): any => g.s.backend.profile(a.acc.id), mate = (a: any, i: number) => a.social.party.members[i];
  it('Gang: Alle ziehen gemeinsam weiter, niemand sieht dazwischen eine Auswertung', async () => {
    const g = await group('guardian', 'shade'), w = await depart(g), seen = new Set<string>(); w.state.run.onward = 'valtheris'; for (const p of w.players) p.potions = 6; w.endRun(true); for (let i = 0; i < 24; i++) { await g.sim(0.5); for (const x of g.l) seen.add(x.screen); }
    expect([...seen].filter((x) => x === 'result')).toEqual([]); for (const x of g.l) { expect(x.session.state.spec.tunnel).toEqual({ from: w.state.spec.regionId }); expect(x.session.state.run.phase).toBe('active'); expect(x.character.stats.runs).toBe(1); expect(x.social.party.members.every((m: any) => m.inRun)).toBe(true); }
  });
  it('Gang: Kann der Server nicht weiter, kommt für alle die Auswertung', async () => {
    const g = await group('guardian', 'shade'), w = await depart(g); w.state.run.onward = 'valtheris'; g.s.cfg.draining = true; w.endRun(true); await g.sim(8); expect(g.l.map((x) => x.screen)).toEqual(['result', 'result']); expect(g.l[0].summary.victory).toBe(true);
  });
  it('führt vier Apps durch Einladung, Aufbruch, Mission und Abrechnung; danach ist jeder in seiner Zuflucht und die Gruppe besteht', async () => {
    const g = await group('guardian', 'shade', 'arcanist', 'soulcaller'), [a, b] = g.l; expect(a.social.party.lead).toBe(a.acc.id); expect(b.social.party.you).toBe(b.acc.id); for (const x of g.l) x.profile.hub.buildings.forge = x === b ? 2 : 0;
    const w = await depart(g); expect(g.l.map((x) => x.session.state.spec.seed)).toEqual(Array(4).fill(w.state.spec.seed)); expect(b.session.state.actors.filter((x: any) => x.kind === 'player').length).toBe(4); expect(a.social.party.members.every((m: any) => m.inRun)).toBe(true); w.endRun(true); await g.sim(4.5);
    for (const x of g.l) { expect(x.screen).toBe('result'); expect(x.summary).toMatchObject({ victory: true, kept: { gold: 345 } }); expect(x.character.stats.runs).toBe(1); expect(x.profile.resources.gold).toBe(saved(g, x).resources.gold); expect(x.saves.at(-1).characters[0].stats.runs).toBe(1); }
    b.returnToHub(); await g.sim(0.6); expect([b.screen, b.session.role, b.session.state.run.phase]).toEqual(['game', 'solo', 'hub']); expect(b.session.world.players[0].level).toBe(b.character.level); expect(b.social.party.members).toHaveLength(4); expect(b.social.instance).toBe(1); expect(g.s.errors).toEqual([]);
  });
  it('jeder darf aufbrechen, nicht nur die Leitung; wer nicht mag, bleibt', async () => {
    const g = await group('guardian', 'shade', 'arcanist'), [a, b, c] = g.l; expect(b.startExpedition('woods', 'wanderer').ok).toBe(true); await g.sim(0.5); expect(a.social.embark).toMatchObject({ by: b.acc.id, region: 'woods' }); expect(b.departing).toMatchObject({ region: 'woods' }); expect(b.startExpedition('woods', 'wanderer').ok).toBe(false);
    a.social.answerEmbark(true); c.social.answerEmbark(false); await g.sim(0.8); expect([a, b, c].map((x) => x.session.state.run.phase)).toEqual(['active', 'active', 'hub']); expect(b.departing).toBeNull(); c.social.joinRun(true); expect(c.social.waiting).toEqual({ kind: 'you', names: expect.arrayContaining(['guardian0', 'shade1']) }); await g.sim(0.8); expect(c.session.state.run.phase).toBe('active'); expect(g.s.world().players).toHaveLength(3);
  });
  it('bricht allein auf wie immer, wenn keiner mitkommt', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; a.startExpedition('woods', 'wanderer'); await g.sim(0.4); b.social.answerEmbark(false); await g.sim(0.4); expect([a.session.role, a.session.state.run.phase, b.session.state.run.phase, g.s.missions.length]).toEqual(['solo', 'active', 'hub', 0]); expect(b.social.party.run).toMatchObject({ solo: true, region: 'woods', owner: a.acc.id });
  });
  it('sperrt den Spielstand, bis die Abrechnung da ist, und hält Einstellungen des Geräts', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g); b.updateSettings((x: any) => { x.shake = 0.3; }); w.endRun(true); await g.sim(1); expect(a.act(() => ({ ok: true })).ok).toBe(false); expect(a.importSave(a.exportSave()).ok).toBe(false); await g.sim(3.5); expect(a.act(() => ({ ok: true })).ok).toBe(true); expect(b.settings.shake).toBe(0.3);
  });
  it('lädt Änderungen gebündelt hoch und zeigt sie den anderen', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, n = b.cloud.pushes; for (let i = 0; i < 5; i++) b.act((_p: any, c: any) => { c.level = 2 + i; return { ok: true }; }); await g.sim(1.6); expect(b.cloud.pushes).toBe(n + 1); expect(mate(a, 1).hero.level).toBe(6); expect(a.social.visitors[0].hero.level).toBe(6);
    await depart(g); expect(g.s.world().players[1]!.level).toBe(6); expect(b.p.heard('hero')).toHaveLength(1);
  });
  it('lässt denselben Wanderer mehrfach zu und unterscheidet ihn über den Farbsatz; in der Mission bleibt der Wanderer', async () => {
    const g = await group('guardian', 'guardian'), [a, b] = g.l, own = b.character.id; expect(a.social.party.members.map((m: any) => m.tint)).toEqual([0, 1]); expect([a.session.world.actor(a.session.localId).tint, b.session.world.actor(b.session.localId).tint]).toEqual([0, 1]); expect(a.social.visitors[0].tint).toBe(1); expect(a.session.visitors[0].tint).toBe(1);
    b.createCharacter('Mag', 'arcanist'); await g.sim(1.6); expect(mate(a, 1).hero.classId).toBe('arcanist'); b.selectCharacter(own); await g.sim(1.6); await depart(g); expect(b.session.state.actors.filter((x: any) => x.kind === 'player').map((x: any) => x.tint ?? 0).sort()).toEqual([0, 1]);
    b.createCharacter('Zwei', 'shade'); expect(b.character.id).toBe(own); b.selectCharacter(b.profile.characters.at(-1).id); expect(b.character.id).toBe(own); expect(b.toasts.at(-1)).toContain('nicht wechseln'); a.social.removeMember(b.acc.id); await g.sim(0.3); expect(a.sorries).toEqual(['busy']); expect(a.social.party.members).toHaveLength(2);
  });
  it('sagt, warum ein Wunsch scheitert, und lässt danach alles andere zu', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; b.social.removeMember(a.acc.id); await g.sim(0.2); expect(b.sorries).toEqual(['not_allowed']); a.social.removeMember(b.acc.id); await g.sim(0.2); expect([a.social.party, b.social.party]).toEqual([null, null]); b.social.useLink('ZZZZZZ'); await g.sim(0.3); expect(b.sorries).toEqual(['not_allowed', 'expired']);
    const link = b.social.inviteLink(); await settle(); expect(await link).toMatch(/\?mit=CODE\d+$/); b.social.useLink((await link)!); a.social.useLink((await link)!); await g.sim(0.4); expect(a.social.party.members.map((m: any) => m.name)).toEqual(['shade1', 'guardian0']);
  });
  it('kehrt nach Abbruch der Leitung von selbst in dieselbe Welt zurück', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l; await depart(g); const w = b.session; b.env.down = true; b.wire.close(); await g.sim(2); expect(b.social.status).toBe('connecting'); expect(b.session).toBe(w); b.env.down = false; await g.sim(3); expect(b.social.status).toBe('online'); expect(b.session).toBe(w); expect(g.s.mission().seats[1]!.link.entered).toBe(true);
  });
  it('übernimmt den verbuchten Stand auch auf dem Ergebnisbild, wenn das Konto erst später wieder antwortet', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), pull = a.cloud.pull, seen = a.cloud.seen; a.cloud.pull = async () => { throw new Error('fort'); }; a.cloud.seen = async () => {}; w.endRun(true); await g.sim(4.5); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(0); a.cloud.pull = pull; a.cloud.seen = seen; await g.sim(6); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(1); expect(await a.cloud.unseen()).toEqual([]);
  });
  it('bricht ohne Verbindung allein auf, statt den Aufbruch zu verlieren', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; a.env.down = true; a.wire.close(); await g.sim(0.5); expect(a.social.status).toBe('connecting'); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); expect([a.session.role, a.session.state.run.phase]).toEqual(['solo', 'active']);
    // … und auch, wenn die Leitung erst während der Frage abreißt
    b.startExpedition('woods', 'wanderer'); await g.sim(0.2); expect(b.session.state.run.phase).toBe('active'); const h = await group('guardian', 'shade'), [c] = h.l; c.startExpedition('woods', 'wanderer'); await h.sim(0.4); expect(c.departing).not.toBeNull(); c.env.down = true; c.wire.close(); await h.sim(27); expect([c.departing, c.session.role, c.session.state.run.phase]).toEqual([null, 'solo', 'active']);
  }, 30_000);
  it('findet nach dem Neuladen der Seite Platz und Lauf wieder', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g), id = b.session.localId; b.asleep = true; b.line.stop(); await g.sim(0.5); const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); g.l[1] = n; await g.sim(0.8); expect([n.screen, n.session.localId, n.social.party.members.length]).toEqual(['game', id, 2]);
    w.endRun(true); await g.sim(4.5); expect([a.screen, n.screen]).toEqual(['result', 'result']); expect(n.character.stats.runs).toBe(1);
  });
  it('holt eine Abrechnung nach, die während langer Abwesenheit entstand', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g); b.asleep = true; b.line.stop(); w.endRun(true); await g.sim(4.5); await g.s.skip(135); expect(g.s.missions).toHaveLength(0);
    const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); g.l[1] = n; await g.sim(1); expect(n.screen).toBe('result'); expect(n.summary.victory).toBe(true); expect(n.character.stats.runs).toBe(1); expect(n.social.status).toBe('online'); n.returnToHub(); expect([n.screen, n.session.state.run.phase]).toEqual(['game', 'hub']);
  });
  it('erkennt nach dem Aufwachen eine tote Leitung und verbindet neu', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; await depart(g); const dead = b.wire; b.asleep = true; dead.peer.onReliable = dead.peer.onFast = null; await g.sim(12); b.asleep = false; page.hidden = false; b.line.wake(); await g.sim(3); expect(b.wire, 'binnen drei Sekunden').not.toBe(dead); await g.sim(1); expect(b.social.status).toBe('online'); expect(mate(a, 1).online).toBe(true);
  });
  it('sucht die Leitung in der Zuflucht unbegrenzt weiter und findet die Gruppe wieder', async () => {
    const g = await group('guardian', 'shade'), id = g.l[0].social.party.id; for (const x of g.l) { x.env.down = true; x.wire.close(); } await g.sim(300); expect(g.l.map((x) => [x.social.status, x.screen, x.session.state.run.phase])).toEqual(Array(2).fill(['offline', 'game', 'hub'])); for (const x of g.l) x.env.down = false; await g.sim(31); expect(g.l.map((x) => [x.social.status, x.social.party.id, x.social.visitors.length])).toEqual(Array(2).fill(['online', id, 1])); expect(g.l[1].toasts).toEqual([]);
  }, 60_000);
  it('gibt eine Mission nach ihrer Frist auf; angehaltene Zeit zählt nicht', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l; await depart(g); b.env.down = true; b.wire.close(); await g.sim(100); b.asleep = true; await g.s.skip(60); b.asleep = false; await g.sim(1); expect(b.line.seated).toBe(true); expect(b.screen).toBe('game'); await g.sim(125); expect(b.line.seated).toBe(false); expect(b.toasts.join()).toContain('nicht erreichbar'); expect(b.session).toBeNull();
    b.env.down = false; await g.sim(40); expect(b.social.status).toBe('online'); expect(b.character.stats.runs, 'der Server hat ihn als getrennt verbucht').toBe(1);
  }, 60_000);
  it('sagt nach einem Absturz des Servers, was geschah, statt dem Spieler die Schuld zu geben', async () => {
    const g = await group('guardian', 'shade'); await depart(g); g.s.missions.splice(0); for (const p of g.s.people.values()) p.mission = null; for (const x of g.l) x.wire.close(); await g.sim(3); for (const x of g.l) { expect(x.toasts.join()).toContain('Deine Funde sind'); expect(x.toasts.join()).not.toContain('zu lange'); expect([x.session, x.line.seated, x.social.status]).toEqual([null, false, 'online']); }
  });
  it('rechnet beim Verlassen als Abbruch ab; die anderen spielen weiter, die Gruppe bleibt', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; await depart(g); b.abandonRun(); await g.sim(0.5); expect(b.screen).toBe('result'); expect(b.summary.victory).toBe(false); expect(b.character.stats.runs).toBe(1); expect(b.social.party.members).toHaveLength(2); expect(a.screen).toBe('game'); expect(buddies(a)).toBe(1); b.returnToHub(); expect(b.session.role).toBe('solo');
    a.quitToTitle(); await g.sim(0.5); expect(a.screen).toBe('title'); expect(a.character.stats.runs).toBe(1); expect(g.s.missions).toHaveLength(0); expect(a.inMenu).toBe(true);
  });
  it('verlässt mit der Gruppe auch die gemeinsame Mission', async () => { const g = await group('guardian', 'shade', 'arcanist'), [a, b] = g.l; await depart(g); b.social.leaveParty(); expect(b.social.party).toBeNull(); await g.sim(0.6); expect(b.screen).toBe('result'); expect(b.character.stats.runs).toBe(1); expect(a.social.party.members).toHaveLength(2); expect(g.s.world().players).toHaveLength(2); });
  it('die Leitung geht weiter, wenn der Bisherige die Gruppe verlässt', async () => { const g = await group('guardian', 'shade', 'arcanist'), [a, b, c] = g.l; a.social.leaveParty(); await g.sim(0.3); expect(a.social.party).toBeNull(); expect(b.social.party.lead).toBe(b.acc.id); b.social.removeMember(c.acc.id); await g.sim(0.3); expect([b.social.party, c.social.party, b.sorries]).toEqual([null, null, []]); });
  it('wartet nicht ewig auf eine Abrechnung und holt sie später', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g); const book = g.s.backend.bookRun.bind(g.s.backend); g.s.backend.bookRun = async () => null; w.endRun(true); await g.sim(14.5); expect(b.toasts.join()).toContain('in deinem Konto'); expect(b.screen).toBe('game'); expect(b.session.state.run.phase).toBe('hub'); expect(b.character.stats.runs).toBe(0);
    await book([...g.s.backend.runs.keys()][0]!, b.acc.id, { phase: 'victory', run: { regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 9, cleared: [1], secrets: 0 }, loot: { xp: 5, resources: { gold: 10 }, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }, story: [] }); b.quitToTitle(); await g.sim(5.5); expect(b.character.stats.runs).toBe(1);
  });
  it('merkt sich keinen Zwischenstand: Den Lauf verbucht der Server', async () => { const g = await group('guardian', 'shade'); await depart(g); await g.sim(16); for (const a of g.l) { a.touch(); a.flush(); await settle(); expect(a.saves.at(-1).openRun).toBeUndefined(); } });
  it('hält die gemeinsame Welt ohne Bild nicht an', async () => { const g = await group('guardian', 'shade'), w = await depart(g); g.l[0].lose(true); expect(g.l[0].system.lost).toBe(true); expect(g.l[0].paused).toBe(false); const t = w.state.time; await g.sim(0.5); expect(w.state.time).toBeGreaterThan(t); });
  it('ersetzt keinen Stand, mit dem hier weitergespielt wurde', async () => { const g = await group('guardian', 'shade'), [, b] = g.l; await depart(g); b.line.stop(); b.asleep = true; await g.s.skip(200); const p = structuredClone(b.profile); p.resources.gold = 5000; const n = guest(g.s, 'shade', { account: b.acc, profile: p }); n.cloud.changed = () => true; g.l[1] = n; await g.sim(0.5); expect(n.profile.resources.gold).toBe(5000); });
  it('lädt bei veralteter Fassung im Hauptmenü neu, höchstens einmal je Minute; mitten im Spiel stört es niemanden', async () => {
    const s = lineServer(), reload = vi.fn(); vi.stubGlobal('location', { ...location, reload }); vi.stubGlobal('sessionStorage', localStorage); s.cfg.build = 'neu'; const c = guest(s, 'shade', { login: false }), d = guest(s, 'guardian', { login: false }); for (const x of [c, d]) x.line.h.build = 'alt'; d.enterHub(); c.login(); d.login(); await play(s, [c, d], 1); expect(reload).toHaveBeenCalledOnce();
    await play(s, [c, d], 62); expect(reload).toHaveBeenCalledOnce(); expect(d.session.state.run.phase).toBe('hub'); expect([c.social.status, d.social.status]).toEqual(['offline', 'offline']); expect(d.startExpedition('woods', 'wanderer').ok).toBe(true);
  });
  it('bleibt nicht im Ergebnis hängen, wenn alles auf einmal eintrifft', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g), pull = b.cloud.pull; let go = () => {}; b.cloud.pull = async () => { await new Promise<void>((ok) => { go = ok; }); return pull(); }; // Der Reiter schlief: Laufende und Abrechnung kommen auf einmal an
    b.asleep = true; const near = b.wire, hear = near.onReliable!, kept: string[] = []; near.onReliable = (x: string) => kept.push(x); w.endRun(true); await g.sim(4.2); near.onReliable = hear; for (const x of kept) hear(x); await settle(); go(); await settle(); b.asleep = false; await g.sim(0.3);
    expect(b.screen).toBe('result'); expect(b.character.stats.runs).toBe(1); b.returnToHub(); await g.sim(0.6); expect(b.screen).toBe('game'); expect(b.session.state.run.phase).toBe('hub'); expect(b.social.instance).toBe(1);
  });
  it('bleibt beim Ergebnis, wenn schon die nächste Mission der Gruppe beginnt, und tritt danach ein', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g); w.endRun(true); await g.sim(4.5); a.returnToHub(); await g.sim(0.5); a.startExpedition('woods', 'wanderer'); await g.sim(0.4); expect(b.social.embark).not.toBeNull(); b.returnToHub(); expect(b.summary).toBeNull(); b.social.answerEmbark(true); await g.sim(0.8); expect([b.screen, b.session.state.run.phase]).toEqual(['game', 'active']);
  });
  it('ein zweites Fenster desselben Kontos übernimmt; das erste ruht, bis der Spieler zu ihm zurückkehrt', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; await depart(g); const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); g.l.push(n); await g.sim(0.8); expect(n.session.state.run.phase).toBe('active'); expect(b.session).toBeNull(); expect(b.social.status).toBe('offline'); expect(b.toasts.join()).toContain('anderen Fenster'); expect(a.social.party.members).toHaveLength(2); const w = n.wire; await g.sim(12); expect(n.wire, 'niemand nimmt sie sich zurück').toBe(w);
    b.line.wake(); await g.sim(0.8); expect(b.session.state.run.phase).toBe('active'); expect(n.social.status).toBe('offline'); expect(g.s.world().players).toHaveLength(2);
  });
  it('fragt die Gruppe erst, wenn ein laufendes Hochladen beim Server ist', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, push = a.cloud.push; let go = () => {}; a.cloud.push = async (p: any) => { await new Promise<void>((ok) => { go = ok; }); return push(p); }; a.act((_p: any, c: any) => { c.level = 5; return { ok: true }; }); await g.sim(1.6); expect(a.pushIn).toBeLessThanOrEqual(0);
    a.startExpedition('woods', 'wanderer'); await settle(); expect(a.p.heard('embark')).toEqual([]); go(); await settle(); go(); await settle(); await settle(); expect(a.p.heard('embark')).toHaveLength(1); await g.sim(0.3); b.social.answerEmbark(true); await g.sim(0.7); expect(g.s.world().players[0]!.level).toBe(5);
  });
  it('sucht weiter, wenn der Dienst fehlt, und fragt nach, wenn die Anmeldung fehlt; allein spielt es sich ungestört', async () => {
    const s = lineServer(), a = guest(s, 'guardian', { login: false }); a.env.down = true; expect(a.social.status).toBe('guest'); a.login(); await play(s, [a], 2); expect(a.social.status).toBe('connecting'); await play(s, [a], 24); expect(a.social.status).toBe('offline'); expect(a.toasts).toEqual([]); a.social.say('near', 'hallo'); expect(a.sorries).toEqual(['offline']); a.enterHub(); expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); a.env.down = false; await play(s, [a], 31); expect(a.social.status).toBe('online');
    const b = guest(s, 'shade', { login: false }); b.env.down = true; const check = vi.fn(async () => 'unauthorized'); b.cloud.check = check as any; b.login(); await play(s, [b], 3); expect(check).toHaveBeenCalled(); expect(b.social.status).toBe('offline'); const n = b.line.tries; await play(s, [b], 20); expect(b.line.tries, 'ruht eine Minute').toBe(n); b.logout(); expect(b.social.status).toBe('guest'); expect(b.line.running).toBe(false);
  });
});

describe('Einladungslink und Import', () => {
  const at = (search: string) => vi.stubGlobal('location', { search, origin: 'https://spiel.example', pathname: '/Eclipse/' });
  it('löst ?mit= erst ein, wenn jemand angemeldet ist und einen Wanderer hat; bis dahin bleibt er in der Adresse', async () => {
    const s = lineServer(), a = guest(s, 'guardian'); await play(s, [a], 0.5); const link = a.social.inviteLink(); await settle(); const code = (await link)!.split('=')[1]!; at(`?mit=${code}`); const b = guest(s, null, { name: 'neu', login: false }); at(''); await play(s, [a, b], 1); expect([b.invite, b.p.heard('invite.use').length]).toEqual([code, 0]); b.login(); await play(s, [a, b], 1); expect([b.invite, b.p.heard('invite.use').length]).toEqual([code, 0]); expect(history.replaceState).not.toHaveBeenCalled();
    b.createCharacter('Nyx', 'shade'); await play(s, [a, b], 0.5); expect(b.invite).toBeNull(); const first = (f: (m: any) => boolean) => b.p.said.findIndex(f), hero = first((m) => m.t === 'presence' && m.characterId === b.character.id); /* erst kennt der Server den Wanderer, dann gilt der Link */ expect(hero).toBeGreaterThanOrEqual(0); expect(first((m) => m.t === 'invite.use')).toBeGreaterThan(hero); expect(history.replaceState).toHaveBeenCalledOnce(); expect(a.social.party.members).toHaveLength(2); expect(b.social.party.id).toBe(a.social.party.id);
  });
  it('erklärt alte Links mit ?koop= freundlich und spielt weiter', async () => { at('?koop=ABCDEF'); const a = make(); a.frame(0.016); a.frame(0.016); expect(a.toasts).toEqual([expect.stringContaining('Dieser alte Link gilt nicht mehr')]); expect(history.replaceState).toHaveBeenCalledOnce(); expect(a.invite).toBeNull(); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); });
  it.each(['focus', 'pointerdown', 'keydown'])('holt die Leitung bei %s zurück, wenn zuletzt ein anderes Gerät spielte, sonst nicht', (type) => { const w = {}, self = { target: w, currentTarget: w }; const a = make(), wake = vi.spyOn(a.line, 'wake').mockImplementation(() => {}); let status = 'online'; Object.defineProperty(a.line, 'status', { get: () => status }); events[type]!(self); expect(wake).not.toHaveBeenCalled(); status = 'resting'; events[type]!(self); expect(wake).toHaveBeenCalledOnce(); });
  it('nicht aber, wenn nur das Menü einen Knopf fokussiert: Sonst nähme ein liegen gelassenes Gerät dem, das gerade spielt, die Leitung weg', () => { const a = make(), wake = vi.spyOn(a.line, 'wake').mockImplementation(() => {}); Object.defineProperty(a.line, 'status', { get: () => 'resting' }); events.focus!({ target: {}, currentTarget: {} }); expect(wake).not.toHaveBeenCalled(); });
  it('meldet sich beim Zurückkehren auf die Seite sofort wieder an', () => { const a = make(), wake = vi.spyOn(a.line, 'wake'); page.hidden = true; events.visibilitychange!(); expect(wake).not.toHaveBeenCalled(); page.hidden = false; events.visibilitychange!(); expect(wake).toHaveBeenCalledOnce(); });
  it('ohne Konto scheitert Gemeinsames mit Grund und blockiert den Solo-Start nicht', () => { const a = make(), said: string[] = []; a.social.on('sorry', (e: any) => said.push(e.message)); a.social.invite('x'); a.social.addFriend({ name: 'Wer' }); expect(said).toEqual(Array(2).fill('Melde dich an, um mit anderen zu spielen.')); expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); expect([a.screen, a.session.role, a.social.party]).toEqual(['game', 'solo', null]); });
  it('ohne Wanderer führt eine Zusage zuerst zur Erschaffung, die Einladung bleibt', async () => {
    const g = await camp('guardian'), [a] = g.l, b = guest(g.s, null, { name: 'neu' }); g.l.push(b); await g.sim(0.4); a.startExpedition('woods', 'wanderer'); await g.sim(0.4); a.social.invite(b.acc.id); await g.sim(0.3); const id = b.social.invites[0].id; b.social.answerInvite(id, true); expect(b.screen).toBe('create'); expect(b.social.invites.map((i: any) => i.id)).toEqual([id]); await g.sim(0.3); expect(b.p.heard('invite.answer')).toEqual([]);
  });
  it('lässt den Spielstand bei unbrauchbarem Import unberührt', () => {
    const a = make(), old = a.profile; for (const t of ['{}', 'null', 'kein json']) expect(a.importSave(t).ok).toBe(false); expect(a.profile).toBe(old);
    for (const p of [{}, null, { ...newProfile(), settings: undefined }]) { a.store.importText = () => p; expect(a.importSave('x').ok).toBe(false); expect(a.profile).toBe(old); } a.saveT = 20; a.frame(0.016); expect(a.saves.at(-1).characters.length).toBe(1);
  });
  it('beendet beim Import die Welt, verlässt die gemeinsame Mission und behält die Gruppe', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; await depart(g); expect(a.importSave(a.exportSave())).toMatchObject({ ok: false, message: expect.stringContaining('gemeinsame Expedition') }); a.abandonRun(); await g.sim(0.6); a.returnToHub(); await g.sim(0.4); expect(a.session.state.run.phase).toBe('hub');
    expect(a.importSave(a.exportSave()).ok).toBe(true); expect([a.session, a.screen]).toEqual([null, 'title']); await g.sim(0.4); expect(a.social.party.members).toHaveLength(2); expect(g.s.world().players).toHaveLength(1); expect(b.screen).toBe('game');
  });
});

describe('Speichern und Basis', () => {
  it('speichert Änderungen gebündelt nach kurzer Zeit, neue Charaktere sofort', () => {
    const a = make(), n = a.saves.length; expect(n).toBeGreaterThan(0); for (let i = 0; i < 5; i++) a.act((p: any) => { p.resources.gold = i + 1; return { ok: true }; }); expect(a.saves.length).toBe(n);
    for (let i = 0; i < 60; i++) a.frame(1 / 60); expect(a.saves.length).toBe(n + 1); expect(a.saves.at(-1).resources.gold).toBe(5);
  });
  it('speichert Einstellungen ebenso zeitnah', () => { const a = make(), n = a.saves.length; for (let i = 0; i < 5; i++) a.updateSettings((x: any) => { x.shake = i / 10; }); expect(a.saves.length).toBe(n); for (let i = 0; i < 60; i++) a.frame(1 / 60); expect(a.saves.length).toBe(n + 1); expect(a.saves.at(-1).settings.shake).toBe(0.4); });
  it('erlaubt das Laden einer neuen Fassung nur im Hauptmenü und nur mit gesichertem Stand', async () => {
    const a = make(); expect(a.inMenu).toBe(true); a.uiBusy = () => true; expect(a.inMenu).toBe(false); a.uiBusy = () => false; a.enterHub(); expect(a.inMenu).toBe(false); a.startExpedition('woods', 'wanderer'); expect(a.inMenu).toBe(false); a.quitToTitle(); expect(a.inMenu).toBe(a.screen === 'title');
    const n = a.saves.length; a.touch(); expect(await a.flush()).toBe(true); expect(a.saves.length).toBe(n + 1); const log = vi.spyOn(console, 'error').mockImplementation(() => {}); a.store.save = async () => { throw new Error('voll'); }; a.touch(); expect(await a.flush()).toBe(false); log.mockRestore();
    const g = await group('guardian', 'shade'), [b] = g.l; expect(b.inMenu).toBe(false); await depart(g); expect(b.inMenu).toBe(false); b.quitToTitle(); expect(b.inMenu, 'die Abrechnung steht noch aus').toBe(false); await g.sim(0.6); b.go('title'); expect(b.inMenu).toBe(true);
  });
  it('meldet einen Speicherfehler einmal je Störung', async () => {
    const a = make(), log = vi.spyOn(console, 'error').mockImplementation(() => {}); let broken = true; a.store.save = async () => { if (broken) throw new Error('voll'); };
    const save = async () => { a.touch(); a.save(); await Promise.resolve(); await Promise.resolve(); }, count = () => a.toasts.filter((t: string) => t.startsWith('Speichern fehlgeschlagen')).length;
    await save(); await save(); expect(count()).toBe(1); broken = false; await save(); broken = true; await save(); expect(count()).toBe(2); log.mockRestore();
  });
  it('zeigt einen Ausbau sofort und lässt den Spieler an seinem Platz', () => {
    const a = make(); a.enterHub(); a.frame(0.016); const old = a.session, me = old.world.actor(old.localId), at = old.world.freeSpot(me.x + 3, me.z + 2, me.radius); me.x = at.x; me.z = at.z;
    a.act((p: any) => { p.hub.buildings.forge = 1; return { ok: true }; }); const w = a.session.world, now = w.actor(a.session.localId); expect(a.session).not.toBe(old); expect(w.state.spec.buildings.forge).toBe(1); expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(1.5);
    const same = a.session; a.act((p: any) => { p.resources.gold = 9; return { ok: true }; }); expect(a.session).toBe(same);
  });
  it('stellt eine Sicherung wieder her und bleibt bei Fehlern beim alten Stand', async () => {
    const a = make(), other = newProfile(); other.resources.gold = 77; a.store.restore = async (id: string) => { if (id !== 'x') throw new Error('fehlt'); return other; }; const log = vi.spyOn(console, 'error').mockImplementation(() => {}), old = a.profile;
    expect((await a.restoreBackup('y')).ok).toBe(false); expect(a.profile).toBe(old); a.enterHub(); expect(await a.restoreBackup('x')).toEqual({ ok: true }); expect(a.profile.resources.gold).toBe(77); expect([a.session, a.screen]).toEqual([null, 'title']); log.mockRestore();
  });
});

describe('Laufende', () => {
  it('nimmt offene Dialoge bei Laufende zurück, ohne die Wahl auszuführen', () => {
    const { a, w } = solo(), id = a.session.localId; let picked = 0; DialogHandlers.add('test_end', () => { picked++; });
    const open = (n: string) => w.openDialog(id, { id: n, title: '', text: '', kind: 'choice', options: [{ id: 'a', label: 'A' }] }, 'test_end'); open('eins'); w.command(id, { cmd: 'dialog', dialogId: 'eins', option: 'a' }); expect(picked).toBe(1);
    w.drain(); open('zwei'); w.endRun(false); const ev = w.drain(); expect(ev.filter((e: any) => e.type === 'dialogClose').map((e: any) => e.id)).toEqual(['zwei']); expect(ev.at(-1).type).toBe('runEnd');
    w.command(id, { cmd: 'dialog', dialogId: 'zwei', option: 'a' }); open('drei'); w.command(id, { cmd: 'dialog', dialogId: 'drei', option: 'a' }); expect(picked).toBe(1);
  });
});

describe('Funde der Reise anlegen', () => {
  const carried = (a: any) => [...Object.values(a.character.equipment), ...a.character.inventory].map((i: any) => i.uid), once = (a: any, uid: string) => expect(carried(a).filter((u) => u === uid)).toHaveLength(1);
  it('allein: gilt sofort in der Welt, wird mit dem Zwischenstand gesichert und bleibt nach der Niederlage', async () => {
    const { a, w } = solo(), l = w.lootOf(a.session.localId), helm = item({ slot: 'helm', rarity: 'common' }), rest = Array.from({ length: 6 }, () => item({ rarity: 'epic' })), me = w.actor(a.session.localId); l.items.push(helm, ...rest); const armor = me.stats.armor, old = a.character.equipment.helm?.uid;
    expect((await a.wearFind('fremd')).ok).toBe(false); expect(await a.wearFind(helm.uid)).toMatchObject({ ok: true }); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(me.stats.armor).toBeGreaterThan(armor); if (old) once(a, old); expect((await a.wearFind(helm.uid)).ok).toBe(false);
    for (let i = 0; i < 60; i++) a.frame(1 / 60); const saved = a.saves.at(-1); expect(saved.openRun.loot.claimed).toEqual([helm.uid]); expect(saved.characters[0].equipment.helm.uid).toBe(helm.uid); // beides in einem Speichervorgang
    const b = make(null, JSON.parse(JSON.stringify(saved))); once(b, helm.uid); expect(b.character.equipment.helm.uid).toBe(helm.uid); expect(b.system.recovered.summary).toMatchObject({ itemsLost: 0 }); for (const r of rest) once(b, r.uid); expect(b.profile.openRun).toBeUndefined();
    w.endRun(false); a.quitToTitle(); once(a, helm.uid); expect(a.summary.itemsWorn).toHaveLength(1); expect(new Set(carried(a)).size).toBe(carried(a).length); expect((await a.wearFind(rest[0]!.uid)).ok).toBe(false);
  });
  const finds = async (g: Group, w: any, i: number, ...items: any[]) => { w.lootOf(w.players[i].id).items.push(...items); await g.sim(0.4); };
  /** Anlegen, während die Welt weiterläuft */ const wear = async (g: Group, a: any, uid: string) => { let r: any = null; void a.wearFind(uid).then((x: any) => { r = x; }); for (let i = 0; i < 60 && !r; i++) { await g.sim(0.1); await settle(); } return r; };
  it('gemeinsam: der Server legt an, Browser und Konto stimmen danach überein', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm, item({ slot: 'boots' })); expect(a.session.state.run.loot[a.session.localId].items).toHaveLength(2);
    expect((await b.wearFind(helm.uid)).ok).toBe(false); expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true }); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(g.s.backend.profile(a.acc.id)!.characters[0]!.equipment.helm!.uid).toBe(helm.uid); await g.sim(0.4); expect(w.players[0]!.stats.armor).toBeCloseTo(a.session.state.actors.find((x: any) => x.id === a.session.localId).stats.armor);
    expect(a.act(() => ({ ok: true })).ok).toBe(true); await g.sim(1.5); expect(a.toasts.join()).not.toContain('Widerspruch'); w.endRun(false); await g.sim(4.5); once(a, helm.uid); expect(a.summary.itemsWorn).toHaveLength(1); expect(a.summary.itemsKept).toHaveLength(1); expect(g.s.errors).toEqual([]);
  });
  it('gemeinsam: eine offene Änderung geht vorher hinüber, ein Verlassen gleich danach führt zu keiner Wahl zwischen Ständen', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); a.act((_p: any, c: any) => { c.inventory.push(item({ slot: 'ring' })); return { ok: true }; }); expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true });
    const spare = a.character.inventory.at(-1).uid; a.act((_p: any, c: any) => { c.inventory.reverse(); return { ok: true }; }); let choice = false; const adopt = a.account.adoptBooked; a.account.adoptBooked = async (r: any) => { const q = await adopt.call(a.account, r); choice ||= !q.ok; return q; };
    a.abandonRun(); for (let i = 0; i < 20; i++) { await settle(); await g.sim(0.1); } expect(choice).toBe(false); once(a, helm.uid); once(a, spare); expect(a.character.stats.runs).toBe(1);
  });
  it('gemeinsam: verlässt erst, wenn auch ein schon laufendes Hochladen angekommen ist', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), ready = a.account.ready; void w; let free = () => {}; const held = new Promise<void>((ok) => { free = ok; }), push = a.cloud.push; a.cloud.push = async (p: any) => { const q = structuredClone(p); await held; return push(q); }; let lane: Promise<unknown> = Promise.resolve(); a.account.ready = () => { const r = lane.then(() => ready.call(a.account)); lane = r.catch(() => {}); return r; };
    a.act((_p: any, c: any) => { c.inventory.push(item({ slot: 'ring' })); return { ok: true }; }); await g.sim(1.2); expect(a.pushIn).toBe(0); expect(a.syncing).toBeTruthy(); const spare = a.character.inventory.at(-1).uid; a.abandonRun(); for (let i = 0; i < 5; i++) { await settle(); await g.sim(0.1); } expect(g.s.backend.unseen(a.acc.id)).toEqual([]); // der Server wartet noch
    free(); for (let i = 0; i < 20; i++) { await settle(); await g.sim(0.1); } expect(a.screen).toBe('result'); once(a, spare); expect(a.character.stats.runs).toBe(1); expect(g.s.backend.profile(a.acc.id)!.characters[0]!.inventory.map((i) => i.uid)).toContain(spare);
  });
  it('gemeinsam: eine Zusage nach Ablauf der Frist gilt doch noch', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); a.line.wear = async (uid: string, slot: any, rev: number) => { delete a.line.wear; late = () => a.line.send({ t: 'wear', uid, slot, rev }); return null; }; let late = () => {};
    expect(await wear(g, a, helm.uid)).toEqual({ ok: false, message: 'Der Server antwortet nicht. Der Fund liegt weiter bei deiner Beute.' }); expect(carried(a)).not.toContain(helm.uid); late(); await g.sim(1); once(a, helm.uid); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(a.act(() => ({ ok: true })).ok).toBe(true); w.endRun(false); await g.sim(4.5); once(a, helm.uid);
  });
  it('bricht mit randvollem Gepäck nicht auf, allein nicht und nicht in der Gruppe', async () => {
    const full = (a: any) => { a.character.inventory = Array.from({ length: BAG_FULL }, () => item()); a.touch(); }, s = make(); full(s); expect(s.startExpedition('woods', 'wanderer')).toMatchObject({ ok: false, message: expect.stringContaining('randvoll') }); s.character.inventory.pop(); expect(s.startExpedition('woods', 'wanderer').ok).toBe(true);
    const g = await group('guardian', 'shade'), [a, b] = g.l; full(a); full(b); await g.sim(1.6); expect(a.startExpedition('woods', 'wanderer')).toMatchObject({ ok: false, message: expect.stringContaining('randvoll') }); expect(a.departing).toBeNull(); a.character.inventory.pop(); a.touch(); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); await g.sim(0.5);
    b.social.answerEmbark(true); await g.sim(0.5); expect(b.toasts.join()).toContain('randvoll'); expect([b.session.state.run.phase, g.s.missions.length]).toEqual(['hub', 0]); await g.sim(SOCIAL.embarkTtl + 1); expect(a.session.role, 'niemand kommt mit').toBe('solo'); expect(a.session.state.run.phase).toBe('active');
  }, 30_000);
  it('gemeinsam: reißt die Leitung ab, bleibt der Fund genau einmal da', async () => {
    for (const lost of ['Anfrage', 'Antwort']) {
      const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); const t = a.line.t, send = t.sendReliable.bind(t), hear = t.onReliable;
      if (lost === 'Anfrage') t.sendReliable = (x: string) => { if (JSON.parse(x).t === 'wear') t.close(); else send(x); }; else t.onReliable = (x: string) => { if (JSON.parse(x).t === 'worn') t.close(); else hear(x); };
      const r = await wear(g, a, helm.uid); expect(r.ok).toBe(lost === 'Antwort'); await g.sim(3); expect(a.social.status).toBe('online'); expect(a.act(() => ({ ok: true })).ok).toBe(true); expect(carried(a).filter((u) => u === helm.uid)).toHaveLength(lost === 'Antwort' ? 1 : 0);
      if (lost === 'Anfrage') expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true }); w.endRun(false); await g.sim(4.5); once(a, helm.uid); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(g.s.errors).toEqual([]);
    }
  }, 30_000);
  it('gemeinsam: was der Browser erfindet, trägt die Figur in der Expedition nicht', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm' }), fake = item({ slot: 'chest', rarity: 'mythic', itemLevel: 50 }); await finds(g, w, 0, helm); const power = w.players[0]!.stats.maxHp;
    a.act((_p: any, c: any) => { c.equipment.chest = fake; return { ok: true }; }); await g.sim(2); expect(w.players[0]!.stats.maxHp).toBe(power); expect(w.players[0]!.setup!.look.armorTier).toBeLessThan(5);
  });
});

describe('Laden hinter dem Ladebild', () => {
  /** Ladebild von Hand: `paint` meldet, dass es auf dem Schirm steht */
  const veil = (a: any, auto = false) => { const c: any = { up: false, views: [], lowered: 0, waits: [], raise: (v: any) => { c.up = true; c.views.push(v); return auto ? Promise.resolve() : new Promise<void>((ok) => c.waits.push(ok)); }, lower: () => { if (c.up) c.lowered++; c.up = false; }, paint: async () => { for (const w of c.waits.splice(0)) w(); await rest(); } }; a.curtain = c; return c; };
  const rest = async () => { for (let i = 0; i < 6; i++) await new Promise((ok) => setTimeout(ok, 0)); }, look = (a: any, n = 2) => { for (let i = 0; i < n; i++) a.frame(1 / 60); };
  const built = (a: any) => { const log: string[] = []; a.render.setLevel = (m: any) => void log.push(m?.regionId ?? '-'); return log; };

  it('zeigt es, bevor gebaut wird, und räumt es erst nach den ersten fertigen Bildern weg', async () => {
    const a = make(), c = veil(a), log = built(a), drawn = vi.fn(); a.render.frame = drawn; a.enterHub(); await rest(); look(a);
    expect([a.screen, a.session, log, c.up, drawn.mock.calls.length]).toEqual(['loading', null, [], true, 0]); expect(c.views).toEqual([{ place: 'hub', why: undefined }]);
    await c.paint(); expect([a.screen, a.session.map.regionId, log, c.up]).toEqual(['game', 'hub', ['hub'], true]); look(a, 1); expect(c.up).toBe(true); look(a, 1); expect([c.up, c.lowered, drawn.mock.calls.length]).toEqual([false, 1, 2]);
  });
  it('rechnet schon, während es aufblendet, fasst die bisherige Welt aber erst an, wenn es ganz deckt; Menüs warten ganz ab', async () => {
    const a = make(); a.enterHub(); const c = veil(a), log = built(a), early: string[] = [], back = vi.fn(); a.render.expect = (r: string) => void early.push(r); a.render.setBackdrop = back; vi.stubGlobal('requestAnimationFrame', (f: () => void) => setTimeout(f, 0));
    try {
      a.startExpedition('woods', 'wanderer'); await vi.waitFor(() => expect(early).toEqual(['woods'])); await rest(); expect([log, a.session.map.regionId, a.screen]).toEqual([[], 'hub', 'loading']); await c.paint(); await vi.waitFor(() => expect(log).toEqual(['woods'])); await vi.waitFor(() => expect(a.session.map.regionId).toBe('woods')); look(a);
      a.quitToTitle(); await rest(); await rest(); expect(back.mock.calls.filter((x) => x[0]?.kind === 'title')).toEqual([]); await c.paint(); expect(back.mock.calls.filter((x) => x[0]?.kind === 'title')).toHaveLength(1);
    } finally { vi.unstubAllGlobals(); }
  });
  it('hält die Welt an, solange man sie nicht sieht', async () => { const a = make(), c = veil(a); built(a); a.startExpedition('woods', 'wanderer'); await c.paint(); const at = a.session.state.time; look(a, 2); expect(a.session.state.time).toBe(at); look(a, 2); expect(a.session.state.time).toBeGreaterThan(at); });
  it('endet die Mission, während ihr Ladebild steht, sieht der Spieler trotzdem sein Ergebnis', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, c = veil(b); a.startExpedition('woods', 'wanderer'); await g.sim(0.3); b.social.answerEmbark(true); for (let i = 0; i < 4 && b.screen !== 'loading'; i++) await g.sim(0.2); expect([b.screen, c.up]).toEqual(['loading', true]);
    await g.sim(1); g.s.world().endRun(true); await g.sim(5); await c.paint(); await g.sim(1); expect([b.screen, b.summary?.victory, b.character.stats.runs, b.loader.busy]).toEqual(['result', true, 1, false]); expect(c.up).toBe(false); b.returnToHub(); for (let i = 0; i < 4; i++) { await c.paint(); await g.sim(0.2); } expect([b.screen, b.session.state.run.phase]).toEqual(['game', 'hub']); expect(g.s.errors).toEqual([]);
  });
  it('startet kein zweites Mal', async () => {
    const a = make(), c = veil(a), log = built(a); a.profile.story.unlockedRegions = ['woods', 'valtheris']; expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); expect(a.startExpedition('valtheris', 'wanderer').ok).toBe(false); a.enterHub(); a.returnToHub();
    await c.paint(); look(a); expect([log, c.views.length, a.session.map.regionId, a.character.stats.runs]).toEqual([['woods'], 1, 'woods', 0]);
  });
  it('gibt bei einem Fehler im Aufbau den Titel frei, und danach geht es wieder', async () => {
    const a = make(), c = veil(a), say = vi.spyOn(console, 'error').mockImplementation(() => {}); a.render.setLevel = (m: any) => { if (m) throw new Error('kein Speicher'); };
    a.enterHub(); await c.paint(); expect([a.screen, a.session, c.up]).toEqual(['title', null, false]); expect(a.toasts.at(-1)).toMatch(/ließ sich nicht aufbauen/); expect(say).toHaveBeenCalled();
    built(a); a.enterHub(); await c.paint(); look(a); expect([a.screen, c.up]).toEqual(['game', false]); say.mockRestore();
  });
  it('bleibt auch dann nicht stehen, wenn nach dem Aufbau kein Bild mehr gelingt', async () => {
    const a = make(), c = veil(a); built(a); a.enterHub(); await c.paint(); a.render.frame = () => { throw new Error('Bild'); }; const late = performance.now() + 6100, clock = vi.spyOn(performance, 'now');
    expect(() => look(a, 1)).toThrow(); expect(c.up).toBe(true); clock.mockReturnValue(late); expect(() => look(a, 1)).toThrow(); expect(c.up).toBe(false); clock.mockRestore();
  });
  it('baut in Schritten und räumt Halbfertiges ab, wenn es anders kommt', async () => {
    const a = make(), c = veil(a); let steps = 0, tidy = 0; built(a); a.render.raiseLevel = function* () { try { for (;;) { steps++; const until = performance.now() + 30; while (performance.now() < until); yield; } } finally { tidy++; } };
    a.enterHub(); await c.paint(); expect(steps).toBeGreaterThan(1); expect(a.screen).toBe('loading'); a.quitToTitle(); await rest(); const n = steps; await rest(); expect([steps - n, tidy, a.screen, a.session, c.up]).toEqual([0, 1, 'title', null, false]);
  });
  it('gilt auch für den Weg zurück zum Titel', async () => {
    const a = make(); a.enterHub(); const c = veil(a), back = vi.fn(); a.render.setBackdrop = back; a.quitToTitle(); expect([c.up, a.screen, a.session, back.mock.calls.length]).toEqual([true, 'loading', null, 0]); await c.paint(); look(a); expect([a.screen, c.up, back.mock.calls.length]).toEqual(['title', false, 1]);
  });
  it('deckt in den Menüs nur zu, was wirklich dauert', async () => {
    const a = make(), c = veil(a), slow = (ms: number) => { a.render.setBackdrop = () => { const until = performance.now() + ms; while (performance.now() < until); }; }; a.go('create'); expect(a.screen).toBe('loading'); await c.paint(); look(a); expect([a.screen, c.up]).toEqual(['create', false]);
    a.go('title'); a.go('create'); a.go('select'); expect([a.screen, c.views.length]).toEqual(['select', 1]); slow(230); a.go('title'); expect(c.views.length).toBe(1); a.go('select'); a.go('title'); expect([a.screen, c.views.at(-1)]).toEqual(['loading', { place: 'title' }]); await c.paint(); look(a); expect(a.screen).toBe('title');
  });
  it('die Heldenwahl entsteht in Schritten hinter dem Ladebild, und erst dann wechselt die Seite', async () => {
    const a = make(), c = veil(a), said: string[] = [], asked: any[] = []; a.render.setBackdrop = () => said.push('Bühne'); a.render.raiseBackdrop = function* (b: any) { asked.push(b); for (let i = 0; i < 3; i++) { said.push(`Schritt ${i} ${a.screen}`); yield; } };
    a.go('create'); expect(said).toEqual([]); await c.paint(); look(a); expect(said.slice(0, 3)).toEqual(['Schritt 0 loading', 'Schritt 1 loading', 'Schritt 2 loading']); expect(a.screen).toBe('create'); expect(asked).toMatchObject([{ kind: 'select', classId: 'guardian' }]); expect(asked[0].look.weapon).toBeTruthy();
  });
  it('baut die Zuflucht unter dem offenen Fenster um, der Held bleibt an seinem Platz', async () => {
    const a = make(); a.enterHub(); const p = a.session.world.players.find((x: any) => x.id === a.session.localId); p.x += 1.5; const at = [p.x, p.z], old = a.session, c = veil(a); a.rebuildHub(); expect(c.views).toEqual([{ place: 'hub', why: 'build' }]); expect(a.session).toBe(old);
    await c.paint(); const q = a.session.world.players.find((x: any) => x.id === a.session.localId); expect(a.session).not.toBe(old); expect(Math.hypot(q.x - at[0]!, q.z - at[1]!)).toBeLessThan(0.6);
  });

  it('hält gemeinsam niemanden auf: Wer noch lädt, kommt nach', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); await g.sim(0.5); b.social.answerEmbark(true); await settle(); await g.sim(0.7);
    expect([a.screen, a.session.map.regionId]).toEqual(['game', 'woods']); expect([b.screen, c.up, c.views.at(-1).place]).toEqual(['loading', true, 'woods']); const w = g.s.world(), t = w.state.time; await g.sim(1); expect(w.state.time).toBeGreaterThan(t);
    await c.paint(); await c.paint(); await settle(); await g.sim(0.5); expect([b.screen, b.session.map.regionId, c.up]).toEqual(['game', 'woods', false]); expect(b.session.state.actors.some((x: any) => x.id === b.session.localId)).toBe(true);
  });
  it('gibt gemeinsam wieder frei, wenn die Leitung beim Laden abreißt, und kommt danach doch an', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); a.startExpedition('woods', 'wanderer'); await g.sim(0.5); b.social.answerEmbark(true); await settle(); await g.sim(0.5); expect(c.up).toBe(true);
    b.line.t.close(); await settle(); expect([c.up, b.screen]).toEqual([false, 'game']); await g.sim(3); await settle(); expect(c.up).toBe(true); await c.paint(); await c.paint(); await settle(); await g.sim(0.5); expect([b.screen, b.session.map.regionId, c.up]).toEqual(['game', 'woods', false]);
  });
  it('schließt es, wenn der Platz beim Laden verloren geht', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); a.startExpedition('woods', 'wanderer'); await g.sim(0.5); b.social.answerEmbark(true); await settle(); await g.sim(0.5); expect(b.screen).toBe('loading'); b.social.leaveParty(); await c.paint(); await settle(); look(b); expect(c.up).toBe(false); expect(b.screen).not.toBe('loading'); expect(b.session?.map.regionId ?? 'hub').toBe('hub'); await g.sim(0.5); expect(g.s.world().players).toHaveLength(1); expect(b.social.party).toBeNull();
  });
});
