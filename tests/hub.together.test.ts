import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { isFree } from '../src/sim/movement';
import { Regions } from '../src/sim/registry';
import './app.kit';
import { mission, real } from './app.real';

/** So viele Kapitel sind abgeschlossen; fünf heißt: das Herz der Eclipse ist besiegt */
const story = (a: any, n: number) => { a.profile.story.unlockedRegions = [...EXPEDITION_REGIONS]; a.profile.story.unlockedDifficulties = ['wanderer', 'veteran', 'nightmare', 'eclipse']; EXPEDITION_REGIONS.slice(0, n).forEach((r) => { a.profile.story.bosses[Regions.get(r).boss!] = 'wanderer'; }); };
/** im Lauftempo an einen anderen Ort: Sprünge verwirft der Server */
const walk = async (run: any, me: any, at: { x: number; z: number }) => { const from = { x: me.x, z: me.z }, d = Math.hypot(at.x - from.x, at.z - from.z); let k = 0; await run(d / 9 + 1, () => { k = Math.min(1, k + 9 / 60 / (d || 1)); me.x = me.px = from.x + (at.x - from.x) * k; me.z = me.pz = from.z + (at.z - from.z) * k; }); };
const view = (a: any) => ({ dawn: !!a.session.map.dawn, life: a.session.map.life, folk: a.session.map.folk?.length ?? 0 }), feast = (a: any) => a.session.map.props.filter((p: any) => p.kind === 'feast' && !p.hidden).length;

describe('Gemeinsame Zuflucht, jeder in seiner eigenen', () => {
  it('Tageslicht, Gebäude und Eingezogenes richten sich nach dem eigenen Fortschritt, gesehen wird trotzdem jeder', async () => {
    const { w, run, l: [a, b, c] } = await real('Mira', 'Tarn', 'Runa'); story(a, 5); story(b, 2); for (const k in a.profile.hub.buildings) a.profile.hub.buildings[k] = 3; for (const x of [a, b, c]) x.enterHub(); await run(2);
    expect([a, b, c].map((x) => x.social.visitors.length)).toEqual([2, 2, 2]); expect(new Set([a, b, c].map((x) => x.social.instance)).size).toBe(1);
    const [va, vb, vc] = [a, b, c].map(view); expect(va).toMatchObject({ dawn: true, life: 5 }); expect(vb).toMatchObject({ dawn: false, life: 2 }); expect(vc).toMatchObject({ dawn: false, life: 0, folk: 0 }); expect(va!.folk).toBeGreaterThan(vb!.folk); expect(vb!.folk).toBeGreaterThan(0); expect([feast(a) > 0, feast(b), feast(c)]).toEqual([true, 0, 0]); expect([a.session.state.spec.buildings.smithy, c.session.state.spec.buildings.smithy]).toEqual([3, c.profile.hub.buildings.smithy]);
    // Die Neue läuft dorthin, wo nur Mira etwas stehen sieht: Sie steht bei allen am selben freien Fleck und in keinem Ding
    const [wa, wb, wc] = [a, b, c].map((x) => x.session.world), only = a.session.map.props.filter((p: any) => !p.hidden && /^(feast|woodpile|sacks|blocks|easel|nets|tent)$/.test(p.kind) && !c.session.map.props.some((q: any) => !q.hidden && q.kind === p.kind && Math.hypot(q.x - p.x, q.z - p.z) < 0.1)); expect(only.length).toBeGreaterThan(5);
    const me = wc.actor(c.session.localId); let seen = 0; for (const p of only) {
      const at = wc.freeSpot(p.x, p.z, 0.45); if (Math.hypot(at.x - p.x, at.z - p.z) > 4) continue; await walk(run, me, at); seen++;
      for (const [x, own] of [[a, wa], [b, wb]] as const) { const v = x.session.visitors.find((q: any) => q.name === 'WRuna'); expect(Math.hypot(v.x - at.x, v.z - at.z), `${p.kind} bei ${x.acc.name}`).toBeLessThan(0.15); expect(isFree(own, v.x, v.z, 0.4), `${p.kind} bei ${x.acc.name}`).toBe(true); }
    } expect(seen).toBeGreaterThan(5); expect(w.errors).toEqual([]);
  }, 60_000);
  it('nach dem Sieg über das Herz kommt die Gruppe zusammen bei Tageslicht an; wer noch nicht so weit war, auch nicht im Dunkeln', async () => {
    const { w, run, l: [a, b] } = await mission('Mira', 'Tarn'); for (const x of [a, b]) { story(x, 4); x.profile.story.chapters = { citadel: { stage: 5, free: 0, have: 0, fails: 0, n: 20, log: [] } }; } /* mit Kapiteln: beide stehen vor dem Bosskampf */ a.enterHub(); b.enterHub(); await run(1); expect([view(a).dawn, view(b).dawn]).toEqual([false, false]); a.social.invite(b.acc.id); await run(0.5); b.social.answerInvite(b.social.invites[0].id, true); await run(0.5); expect(a.startExpedition('citadel', 'wanderer')).toEqual({ ok: true }); await run(0.5); b.social.answerEmbark(true); for (let i = 0; i < 20 && (a.session?.role !== 'client' || b.session?.role !== 'client'); i++) await run(0.5); expect([a.session.role, b.session.role]).toEqual(['client', 'client']);
    const world = (w.rooms.expeditions as any).worlds()[0]; for (const p of world.players) world.lootOf(p.id).xp = 50; Object.assign(world.state.run, { bossId: 'eclipse_heart', bossDown: true }); if (world.state.run.quest) { expect(world.state.run.quest.step).toBe('boss'); world.state.run.quest.complete = true; } world.endRun(true); for (let i = 0; i < 40 && (a.screen !== 'result' || b.screen !== 'result'); i++) await run(0.5);
    for (const x of [a, b]) { expect([x.screen, x.summary.victory, x.profile.story.bosses.eclipse_heart]).toEqual(['result', true, 'wanderer']); expect((await x.stored()).profile.story.bosses.eclipse_heart).toBe('wanderer'); x.returnToHub(); } await run(2);
    expect([a, b].map(view).map((v) => [v.dawn, v.life])).toEqual([[true, 5], [true, 5]]); expect([a.social.visitors.map((v: any) => v.name), b.social.visitors.map((v: any) => v.name), a.social.party.members.length]).toEqual([['Tarn'], ['Mira'], 2]); expect(w.errors).toEqual([]);
  }, 60_000);
  it('wer allein ein neues Gebiet öffnet, kann gleich danach mit der Gruppe dorthin', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'); a.enterHub(); b.enterHub(); await run(1); a.startExpedition('woods', 'wanderer'); await run(1); expect(a.session.state.run.phase).toBe('active'); story(a, 1); a.enterHub(); await run(1.5); expect(a.social.instance).toBe(1);
    a.social.invite(b.acc.id); await run(0.5); b.social.answerInvite(b.social.invites[0].id, true); await run(0.5); expect(a.startExpedition('valtheris', 'wanderer')).toEqual({ ok: true }); await run(0.5); expect(a.sorries).toEqual([]); expect(b.social.embark).toMatchObject({ name: 'Mira', region: 'valtheris' }); expect(w.errors).toEqual([]);
  });
  it('kommt die Abrechnung erst am Feuer an, geht dort die Sonne auf, und niemand verliert seinen Platz', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'); story(a, 4); a.enterHub(); b.enterHub(); await run(1.5); const me = a.session.world.actor(a.session.localId), at = a.session.world.freeSpot(me.x + 3, me.z + 2, 0.45); Object.assign(me, { x: at.x, z: at.z, px: at.x, pz: at.z }); await run(1); const old = a.session, p = structuredClone(a.profile); a.useProfile(p, true); await run(0.5); expect(a.session, 'gleicher Stand, gleiche Welt').toBe(old);
    const q = structuredClone(p); q.story.bosses.eclipse_heart = 'wanderer'; a.useProfile(q, true); await run(2); const now = a.session.world.actor(a.session.localId); expect(view(a)).toMatchObject({ dawn: true, life: 5 }); expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(0.3); expect([a.social.visitors.length, b.social.visitors.length, view(b).dawn]).toEqual([1, 1, false]); expect(w.errors).toEqual([]);
  });
});
