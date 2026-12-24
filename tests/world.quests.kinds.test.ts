/** Eigenheiten der Auftragsarten Geleit, Bergen, Dunkle Stunde und Jagd. Ganze Läufe je Art: world.quests.<art>.test.ts */
import { describe, expect, it } from 'vitest';
import { BTN, type Interactable } from '../src/contracts/sim';
import { QuestKinds, markThing } from '../src/sim/world/quests';
import { QUEST_USE } from '../src/sim/world/quests/use';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import { questScale } from '../src/data/pace';
import { aid, alike } from '../src/sim/party';
import { World } from '../src/sim/World';
import { waveBudget } from '../src/sim/world/api';
import { run, setupFor, spec } from './helpers';
import { kindSpec } from './quests.kinds';
import { questText } from '../src/data/chapters';
import { me, rig } from './net.rig';
import { calm, play, start } from './quests.suite';
import { playRun } from './world.bot';

describe('Eigenheiten', () => {
  it('Geleit: geht nur mit, ruft, steht zweimal wieder auf, beim dritten Sturz ist der Auftrag verloren', () => {
    const { w, ps, q } = start('escort'), p = ps[0]!, ward = () => w.state.actors.find((a) => a.defId === 'ward_guest' && !a.dead); expect(ward()).toBeTruthy(); expect(q.guard).toMatchObject({ share: 1, spare: 2 }); const at = { x: ward()!.x, z: ward()!.z }; p.x = p.px = at.x + 30; run(w, 3); expect(Math.hypot(ward()!.x - at.x, ward()!.z - at.z)).toBeLessThan(1); expect(w.state.run.objective).toContain('wartet auf euch');
    for (const spare of [1, 0]) { calm(w); w.damage(null, ward()!, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.3); expect(q.guard!.spare).toBe(spare); const i = w.state.interactables.find((o) => o.data.help)!; p.x = p.px = i.x + 1; p.z = p.pz = i.z; for (let t = 0; t < 130; t++) { w.inputs.get(p.id)!.buttons = BTN.interact; w.step(); w.drain(); if (ward()) break; } w.inputs.get(p.id)!.buttons = 0; run(w, 0.2); expect(ward()!.hp / ward()!.stats.maxHp).toBeGreaterThan(0.45); }
    w.damage(null, ward()!, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.3); expect(w.state.run.phase).toBe('failed');
  });
  it('Geleit: Bleibt er zurück, zeigt der Pfeil sofort zu ihm', () => {
    const { w, ps } = start('escort'), p = ps[0]!, ward = w.state.actors.find((a) => a.defId === 'ward_guest')!, away = (d: number, s: number) => { for (let t = 0; t < s * 60; t++) { p.x = p.px = ward.x + d; p.z = p.pz = ward.z; w.step(); w.drain(); } };
    away(30, 1); away(3, 0.1); expect(w.state.run.objective).not.toContain('wartet auf euch'); const at = { x: ward.x, z: ward.z }; away(11.5, 1); expect(Math.hypot(ward.x - at.x, ward.z - at.z)).toBeLessThan(0.8);
    expect(w.state.run.objective).toContain('wartet auf euch'); expect(Math.hypot(w.state.run.goal!.x - ward.x, w.state.run.goal!.z - ward.z)).toBeLessThan(0.5);
  });
  it('Bergen: tragen macht langsam, zuschlagen legt ab, wer verschwindet, lässt die Last liegen', () => {
    const { w, ps, q } = start('salvage', 0, 2), [a, b] = ps as [typeof ps[0], typeof ps[0]], i = markThing(w, 0)!, use = QuestKinds.get('salvage'); expect(use).toBeTruthy(); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const lift = (p: typeof a) => { calm(w); w.mem.fights = []; p.x = p.px = i.x + 0.8; p.z = p.pz = i.z; for (let t = 0; t < 90 && i.state !== 1; t++) { w.inputs.get(p.id)!.buttons = BTN.interact; w.step(); w.drain(); } w.inputs.get(p.id)!.buttons = 0; run(w, 0.1); expect(i.state).toBe(1); expect(q.carrier).toBe(p.id); };
    lift(a); expect(w.has(a, 'slow')).toBe(true); run(w, 0.4); w.inputs.get(a.id)!.buttons = BTN.attack; run(w, 0.3); w.inputs.get(a.id)!.buttons = 0; expect(i.state).toBe(0); expect(q.carrier).toBe(0); expect(i.prompt).not.toBe('');
    run(w, 1); lift(b); b.mem.absent = true; run(w, 0.2); expect(i.state).toBe(0); b.mem.absent = false; run(w, 0.5); lift(b); w.playerLeft(b.id); run(w, 0.2); expect(i.state).toBe(0);
  });
  it('Feuer halten: Ist das Feuer aus, bietet nur noch das Entzünden Hilfe an', () => {
    const { w, ps, q } = start('hold'), p = ps[0]!, use = (i: Interactable) => QUEST_USE.hold!.use(w, i, p); for (const n of [0, 1]) use(markThing(w, n)!); expect(q.done).toBe(2); const bowl = markThing(w, 2)!; p.x = p.px = bowl.x + 1.5; p.z = p.pz = bowl.z; use(bowl); run(w, 0.1); const pile = w.state.interactables.find((i) => i.data.pile)!, fire = () => w.state.actors.find((a) => a.defId === 'ward_fire' && !a.dead); expect(pile.prompt).toContain('Holz nachlegen'); expect(bowl.state).toBe(2); expect(QUEST_USE.hold!.canUse!(w, bowl, p)).toBe(false);
    w.damage(null, fire()!, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.1); expect(pile.prompt).toBe(''); expect(QUEST_USE.hold!.canUse!(w, pile, p)).toBe(false); expect(bowl.state).toBe(0); use(w.state.interactables.find((i) => i.data.help)!); run(w, 0.1); expect(fire()).toBeTruthy(); expect(pile.prompt).toContain('Holz nachlegen'); expect(bowl.state).toBe(2);
  });
  it('Dunkle Stunde: Die Gefahr steigt mit der Zeit, das Portal steht von Anfang an offen, nach einem Riss zählt der Auftrag', () => {
    const { w, q } = start('dark'); expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true); expect(q.danger).toBe(1); for (let t = 0; t < 80; t++) { run(w, 1); for (const p of w.players) p.hp = p.stats.maxHp; } expect(q.danger).toBe(2); expect(q.complete).toBe(false);
    const r = play('dark', 0, { cls: 'arcanist', bot: { home: true } }), f = play('dark', 0, { cls: 'arcanist' }); expect(r.phase).toBe('victory'); expect(r.w.state.run.quest).toMatchObject({ complete: true, done: 1 }); expect(f.w.state.run.quest!.done).toBe(3); expect(f.xp).toBeGreaterThan(r.xp); expect(f.minutes).toBeGreaterThan(r.minutes);
  }, 60000);
  it('Jagd: Fallen und Helfer eines Zwischengegners verschwinden mit ihm, im letzten Raum kämpft er allein', () => {
    const r = playRun({ region: 'woods', seed: 77, cls: 'arcanist', maxMin: 12, quest: { ...kindSpec('hunt', 'woods', 'w_hoefe'), foe: 'raven_hunter' }, watch: (w) => { if (!w.state.run.bossId) expect(w.state.zones.filter((z) => z.look === 'iron_snare' && !w.actor(z.ownerId))).toEqual([]); } }); expect(r.phase, r.stuck).toBe('victory');
  });
  it('Mitspieler am Server sehen Schützling, Leben, Träger und Gefahr', () => {
    const at = (kind: 'escort' | 'hold' | 'salvage' | 'dark') => { const r = rig({ latency: 0.05, jitter: 0, loss: 0 }, 'arcanist', kindSpec(kind, 'woods', 'w_hoefe')); r.run(1.2); return { r, w: r.host.world, q: () => r.client.state.run.quest! }; };
    const e = at('escort'), ward = e.r.client.state.actors.find((a) => a.defId === 'ward_guest')!; expect(ward).toMatchObject({ npc: 'woodcutter', name: 'Der Holzfäller' }); const host = e.w.state.actors.find((a) => a.defId === 'ward_guest')!; e.w.damage(null, host, { amount: host.stats.maxHp / 2, flat: true, element: 'physical' }); e.r.run(1); expect(e.q().guard!.share).toBeLessThan(0.6); expect(e.r.client.state.run.objective).toMatch(/Der Holzfäller 5\d %/);
    const s = at('salvage'), i = markThing(s.w, 0)!, p = s.r.link.player; p.x = p.px = i.x + 0.8; p.z = p.pz = i.z; s.r.run(0.3); s.r.run(1.6, () => ({ buttons: BTN.interact })); s.r.run(0.3); expect(s.q().carrier).toBe(me(s.r.client).id); expect(s.r.client.state.interactables.find((o) => o.id === i.id)).toMatchObject({ state: 1, data: { by: p.id } });
    expect(at('dark').q().danger).toBe(1); const h = at('hold'); for (const n of [0, 1, 2]) QUEST_USE.hold!.use(h.w, markThing(h.w, n)!, h.w.players[0]!); h.r.run(0.6); expect(h.r.client.state.actors.some((a) => a.defId === 'ward_fire')).toBe(true); expect(h.q().guard!.name).toBe('Das Feuer');
  });
  // Früher Sackgassen: Haltepunkt zwischen Requisiten eingeschlossen, zwei Lasten nebeneinander
  it.each([['escort', 'ashlands', 'a_zoll', 606, 'arcanist'], ['escort', 'sanctum', 's_ufer', 606, 'guardian'], ['escort', 'ashlands', 'a_rand', 303, 'arcanist'], ['salvage', 'woods', 'w_moor', 606, 'shade'], ['salvage', 'valtheris', 'v_west', 303, 'soulcaller']] as const)('%s in %s auf %s bleibt nirgends stecken', (kind, region, site, seed, cls) => {
    const r = playRun({ region, seed, cls, maxMin: 15, quest: kindSpec(kind, region, site) }); expect(r.stuck).toBe(''); expect(r.phase).not.toBe('active');
  }, 60000);
  it.each(['escort', 'hold', 'salvage', 'dark'] as const)('%s: Teile aus einem früheren Versuch zählen weiter, der Rest ist zu schaffen', (kind) => {
    const spec = { ...kindSpec(kind, 'woods', 'w_hoefe'), have: 2 }; let first = -1; const r = playRun({ region: 'woods', seed: 101, cls: 'arcanist', maxMin: 15, quest: spec, watch: (w) => { if (first < 0) first = w.state.run.quest!.done; const pile = w.state.interactables.find((i) => i.data.pile); if (pile && (w.mem.hold.wave ?? 0) === 1 && !w.mem.checked) { w.mem.checked = true; expect(pile.prompt).toMatch(/\(5\)/); } } });
    expect(first).toBe(2); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.w.state.run.quest!.done).toBe(3);
  }, 60000);
  it('Feuer halten: Der Auftragstext kann ein Portal statt des Feuers verteidigen lassen', () => {
    const text = questText('valtheris_market')!; text.keep = { look: 'rune_stone', stock: 'crystal_blue', name: 'Das Portal', short: 'Portal', bring: 'Bringt die Steine zum Marktplatz', start: 'Öffnet das Portal', prompt: 'Portal öffnen', seen: 'Sie haben das Portal gesehen!', feed: 'Stein einsetzen', fell: 'Das Portal ist zu. Öffnet es wieder!', again: 'Öffnet das Portal wieder', retry: 'Portal wieder öffnen', lost: 'Das Portal ist zerstört.', boon: 'Das Portal gibt euch Kraft' };
    try {
      const seen = new Set<string>(), r = playRun({ region: 'valtheris', seed: 303, cls: 'soulcaller', maxMin: 15, quest: { ...kindSpec('hold', 'valtheris', 'v_terrasse'), id: text.id }, watch: (w) => { seen.add(w.state.run.objective); if (w.mem.hold?.lit && w.state.run.phase === 'active') expect(w.state.actors.some((a) => a.defId === 'ward_fire')).toBe(false); } });
      expect(r.phase).toBe('victory'); const all = [...seen].join('|'); expect(all).toContain('Bringt die Steine zum Marktplatz'); expect(all).toMatch(/Welle 6 von 6 · Portal \d+ %/); expect(all).not.toMatch(/Feuer|Holz/); expect(markThing(r.w, 2)!.data.look).toBe('rune_stone');
    } finally { delete text.keep; }
  }, 60000);
  it('Bergen: Lasten liegen sichtbar auf dem Karren; für Linns Kisten steht dort ein Schlitten', () => {
    const { w, ps, q } = start('salvage'), p = ps[0]!, i = markThing(w, 0)!, cart = w.state.interactables.find((o) => o.data.goal)!; expect(cart.data.look).toBe('cart'); calm(w); w.mem.fights = []; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
    QUEST_USE.salvage!.use(w, i, p); run(w, 0.1); expect(cart.data.call).toBe(true); p.x = p.px = cart.x + 1; p.z = p.pz = cart.z + 1; run(w, 0.2); expect(q.done).toBe(1); expect(cart.data.call).toBe(false); expect(i.data.y).toBeGreaterThan(0.3); expect(Math.hypot(i.x - cart.x, i.z - cart.z)).toBeLessThan(1); expect(i.prompt).toBe('');
    const sled = new World({ ...spec('ashlands', 5), quest: { id: 'ash_sled', kind: 'salvage', step: 'free', stage: 0, level: 17, site: 'a_haus' } }); sled.addPlayer(setupFor('guardian')); run(sled, 0.2); expect(sled.state.interactables.find((o) => o.data.goal)!.data.look).toBe('sled'); QUEST_USE.salvage!.use(sled, markThing(sled, 0)!, sled.players[0]!); sled.mem.fights = []; run(sled, 1); expect(sled.state.run.objective).toMatch(/Zum Schlitten damit|Überlebt/);
  });
  it('Siegel: auch mitten im Kampf steht da, das wievielte gerade bewacht wird', () => {
    let seen = false; playRun({ region: 'valtheris', seed: 101, cls: 'arcanist', maxMin: 6, quest: { ...kindSpec('seals', 'valtheris', 'v_koenig'), id: 'valtheris_seals' }, watch: (w) => { if (/^Wächter des (ersten|zweiten|dritten) Torsiegels: Welle \d von \d$/.test(w.state.run.objective)) seen = true; } }); expect(seen).toBe(true);
  });
  it('Gruppen treffen in Aufträgen auf kleinere Trupps, mit gleichen Klassen auf noch kleinere; freie Läufe und Einzelne nie', () => {
    const make = (list: ClassId[], region: RegionId, quest = true) => { const w = new World({ ...spec(region, 5), ...(quest ? { quest: kindSpec('traces', region, region === 'woods' ? 'w_hoefe' : 'a_haus') } : {}) }); for (const c of list) w.addPlayer(setupFor(c)); return w; }, all = [...CLASS_IDS], same: ClassId[] = ['shade', 'shade', 'shade', 'shade'];
    expect(aid(make(['shade'], 'ashlands'))).toBe(1); expect(aid(make(same, 'ashlands', false))).toBe(1); const mixed = aid(make(all, 'ashlands')), alone = aid(make(same, 'ashlands')); expect(mixed).toBeLessThan(1); expect(mixed).toBeGreaterThan(0.8); expect(alone).toBeLessThan(mixed); expect(alone).toBeGreaterThan(0.5); expect(aid(make(all, 'woods'))).toBeGreaterThan(0.95);
    expect(alike(make(all, 'ashlands'))).toBe(1); expect(alike(make(same, 'ashlands'))).toBeLessThan(0.75); expect(waveBudget(make(same, 'ashlands'), 1)).toBeCloseTo(waveBudget(make(same, 'ashlands', false), 1) * alone * questScale('foes', make(same, 'ashlands').state.spec.quest, 4));
  });
  it('Türen und Jagden: Gruppen treffen auch dort auf kleinere Trupps; in den neuen Gebieten der Etappen brauchen sie das nicht', () => {
    const make = (list: ClassId[], region: RegionId, more: object = {}) => { const w = new World({ ...spec(region, 5), ...more }); for (const c of list) w.addPlayer(setupFor(c)); return w; }, two: ClassId[] = ['shade', 'guardian'], same: ClassId[] = ['shade', 'shade'], door = { door: { id: 'boathouse' } };
    expect(aid(make(two, 'ashlands'))).toBe(1); expect(aid(make(['shade'], 'ashlands', door))).toBe(1); expect(aid(make(two, 'ashlands', door))).toBeLessThan(0.75); expect(aid(make(same, 'ashlands', door))).toBeLessThan(aid(make(two, 'ashlands', door)));
    const hunt = make(two, 'ashlands'); hunt.mem.hunt = {}; expect(aid(hunt)).toBeLessThan(0.75); for (const more of [{}, door, { quest: { id: 'frost_bells', kind: 'seals', step: 'free', stage: 0, level: 27, site: 'a_haus' } }]) { const w = make(same, 'frostcrown'); Object.assign(w.state.spec, more); expect(aid(w)).toBe(1); expect(alike(w)).toBe(1); }
  });
  it('Dunkle Stunde: Während des Kampfs am Riss steht dort kein Knopf mehr', () => {
    const { w, ps } = start('dark'), i = markThing(w, 0)!; expect(i.prompt).toBe('Riss schließen'); QUEST_USE.dark!.use(w, i, ps[0]!); run(w, 0.5); expect(i.state).toBe(1); expect(i.prompt).toBe('');
  });
});
