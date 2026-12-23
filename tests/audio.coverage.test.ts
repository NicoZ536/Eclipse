import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { listener, stirsFor } from '../src/render/figures/anim/stir';
import { OF_STYLE, OF_WHO, beatsOf, gestureCues } from '../src/audio/gestures';
import { GIFTS, giftSounds } from '../src/audio/gifts';
import { MANIFEST } from '../src/audio/manifest';
import { LAID } from '../src/audio/zones';
import { MODELS, HERO_MODELS } from '../src/render/figures/models';
import { figureModel } from '../src/render/figures';
import { Effects } from '../src/sim/registry';
import { Bench, QUIET, audit } from '../tools/audio/vokabular';
import { wearSound } from '../src/ui/core/gearSound';

/** Keine stummen Stellen: Was in der Simulation geschehen kann, klingt oder steht mit Grund als still vermerkt (tools/audio/abgleich.mjs). */
const root = new URL('../', import.meta.url).pathname, read = (...dirs: string[]) => Object.fromEntries(dirs.flatMap((d) => readdirSync(root + d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => [`${d}/${f}`, readFileSync(`${root}${d}/${f}`, 'utf8')])));
const rows = audit(read('src/sim', 'src/data'), read('src/render/fx')), known = (n: string) => !!MANIFEST.sfx[n]?.length;

describe('Abgleich', () => {
  it('jeder Effekt, jede Fläche, jedes Geschoss, jede Fähigkeit und jeder Zustand klingt oder ist mit Grund still', () => {
    expect(rows.filter((r) => !r.heard.length && !r.quiet).map((r) => `${r.kind}:${r.name}`)).toEqual([]); const n = (k: string) => rows.filter((r) => r.kind === k).length; expect([n('Effekt') > 140, n('Fläche') > 85, n('Geschoss') > 20, n('Fähigkeit') > 200]).toEqual([true, true, true, true]);
  });
  it('kein Vermerk ist überholt: Was als still gilt, gibt es und es ist still', () => { const mute = new Set(rows.filter((r) => !r.heard.length).flatMap((r) => [`${r.kind}:${r.name}`, r.name])); expect(Object.keys(QUIET).filter((k) => !mute.has(k))).toEqual([]); });
  it('alles, was klingen soll, hat eine Datei oder ein Rezept', () => { expect([...new Set(rows.flatMap((r) => r.heard))].filter((n) => !known(n) && !MANIFEST.music[n] && !MANIFEST.ambience[n.replace(/^bed_/, '')])).toEqual([]); });
});

describe('Talente und Fundstücke', () => {
  it('jede genannte Wirkung gibt es, jeder Klang samt Ersatz auch', () => { for (const [fx, g] of Object.entries(GIFTS)) { for (const id of g.of) if (id && !id.startsWith('c_') && id !== 'set_last_oath') expect(Effects.find(id), `${fx}: ${id}`).toBeTruthy(); for (const n of [g.instead, ...g.coats.map((c) => c.name)]) expect(known(n), `${fx}: ${n}`).toBe(true); } });
  it('geladen wird nur, was die Figur trägt und ihr Begleiter kann', () => {
    const me: any = { kind: 'player', setup: { effects: [{ id: 'lg_void_heart', value: 1 }] } }; expect(giftSounds(me, [])).toEqual(['wk_pull_loop', 'ar_rift_shut']); expect(giftSounds(undefined, [{ kind: 'companion', defId: 'c_hunter' } as any])).toEqual(expect.arrayContaining(['co_mark', 'co_trap_set', 'co_trap_snap'])); expect(giftSounds(undefined, [])).toEqual([]);
  });
});

describe('Flächen und Schilde', () => {
  const hero: any = { id: 1, kind: 'player', team: 'heroes', defId: 'guardian', x: 0, y: 0, z: 0, vx: 0, vz: 0, radius: 0.5, hp: 100, shield: 0, stamina: 100, ult: 0, statuses: [], cooldowns: {}, elite: [], action: null, boss: null, look: { armorTier: 1 }, stats: { maxHp: 100, maxStamina: 100 } }, foe = (o: object = {}): any => ({ ...hero, id: 9, kind: 'enemy', team: 'foes', defId: 'tide_priest', x: 3, ...o });
  it('die Lücke in der Flut meldet sich einmal und ruft, solange sie offen ist; sie weicht nicht mit den Partnern', () => {
    const x = new Bench(structuredClone(hero)), z: any = { id: 3, look: 'tide_gap', x: 0, z: -8, rot: 0, t: 0, arm: 0, life: 3, team: 'heroes', ownerId: 9, shape: { k: 'rect', l: 20, w: 4 }, tags: [] }; x.state.zones = [z]; for (let i = 0; i < 60; i++) { z.t += 1 / 60; x.frame(); }
    expect(x.cues.filter((c) => c.name === LAID.tide_gap!.name)).toMatchObject([{ bus: 'own', at: { x: 0, z: 0 } }]); /* nicht am fernen Anfang der Gasse */ expect([...x.loops]).toContain('do_gap_loop'); x.clear(); x.state.zones = []; x.frame(5); expect([...x.loops]).not.toContain('do_gap_loop');
  });
  it('ein Strahl reißt bei seinem Ursprung ab, nicht am fernen Ende', () => {
    const b = foe({ defId: 'drowned_oracle', boss: { id: 'drowned_oracle', phase: 1, transition: 0 } }), x = new Bench(structuredClone(hero), [b]), z: any = { id: 3, look: 'gaze_beam', x: 3, z: 0, rot: 0, t: 1, arm: 0.5, life: 3, team: 'foes', ownerId: 9, shape: { k: 'rect', l: 18, w: 1.5 }, tags: [] };
    x.state.zones = [z]; x.frame(3); x.state.zones = []; x.clear(); x.frame(3); expect(x.cues.filter((c) => c.name === 'beam_out')).toMatchObject([{ at: { x: 3, z: 0 } }]);
  });
  it('ein Schild entsteht hörbar, aber nicht schon beim ersten Anblick', () => {
    const f = foe({ shield: 20 }), x = new Bench(structuredClone(hero), [f]); expect(x.heard).not.toContain('foe_shield_on'); f.shield = 0; x.frame(); f.shield = 30; x.clear(); x.frame(); expect(x.cues.filter((c) => c.name === 'foe_shield_on')).toMatchObject([{ bus: 'foe', at: { x: 3, z: 0 } }]); x.clear(); f.shield = 25; x.frame(30); expect(x.heard).not.toContain('foe_shield_on');
  });
  it('das Portal baut sich einmal auf, wo es steht; wer später kommt, findet es fertig', () => {
    const portal = { id: 4, kind: 'exit_portal', x: 6, z: 2, state: 0, progress: 0, data: {} }, x = new Bench(structuredClone(hero)); x.state.run.bossDown = true; x.frame(3); expect(x.heard).not.toContain('portal_build'); x.state.interactables = [portal]; x.frame(9); expect(x.cues.filter((c) => c.name === 'portal_build')).toMatchObject([{ at: { x: 6, z: 2 } }]);
    const late = new Bench(structuredClone(hero)); late.reset(); late.clear(); late.state.run.bossDown = true; late.state.interactables = [portal]; late.frame(9); expect(late.heard).not.toContain('portal_build');
  });
  it('das Herz schwebt hörbar und verstummt, solange es offen liegt', () => {
    const b = foe({ defId: 'eclipse_heart', boss: { id: 'eclipse_heart', phase: 1, transition: 0 }, vx: 2 }), x = new Bench(structuredClone(hero), [b]); x.state.run.bossId = 9; x.frame(5); expect([...x.loops]).toContain('eh_hover_loop'); b.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 5 }; x.clear(); x.frame(5); expect([...x.loops]).not.toContain('eh_hover_loop');
  });
});

describe('Gesten', () => {
  const model = (id: string) => figureModel(id, null, 0.5), note = (who: string, style: string, kind: any, nr: number, own = false, o: object = {}): any => ({ who, style, kind, nr, own, x: 3, z: 0, dur: 2, ...o });
  it('die Nummern passen zu den Listen der Figuren', { timeout: 60_000 }, () => {
    expect(listener.tell).toBeNull(); for (const [who, book] of Object.entries(OF_WHO)) { expect(who in HERO_MODELS || who in MODELS, who).toBe(true); const s = stirsFor(model(who)); for (const k of ['calm', 'alert', 'talk'] as const) for (const nr of Object.keys(book[k] ?? {})) expect(s[k].length - s.shared[k], `${who} ${k} ${nr}`).toBeGreaterThan(+nr); }
    // So lang waren die Listen, als die Klänge zugeordnet wurden. Ändert sich eine, gehört OF_STYLE oder OF_WHO nachgesehen.
    const count = (id: string) => { const s = stirsFor(model(id)); return [s.shared.calm, s.shared.alert, s.calm.length - s.shared.calm, s.alert.length - s.shared.alert].join(); };
    expect(Object.fromEntries(['lost', 'cursed_knight', 'thorn_beast', 'ash_tyrant', 'fallen_guardian', 'c_guardian', 'c_hunter', 'npc_brannoc', 'npc_ysolde'].map((id) => [id, count(id)]))).toMatchInlineSnapshot(`
      {
        "ash_tyrant": "0,0,0,3",
        "c_guardian": "5,4,2,0",
        "c_hunter": "4,3,1,0",
        "cursed_knight": "5,4,0,1",
        "fallen_guardian": "0,0,0,3",
        "lost": "4,4,1,1",
        "npc_brannoc": "0,0,3,0",
        "npc_ysolde": "0,0,2,0",
        "thorn_beast": "4,3,0,0",
      }
    `);
  });
  it('jede Berührung hat eine Datei; Helden rascheln wenigstens, Ferne und Feinde ohne Eintrag schweigen', () => {
    for (const b of [...Object.values(OF_STYLE), ...Object.values(OF_WHO)]) for (const k of Object.values(b)) for (const l of Object.values(k)) for (const [n, at] of l) { expect(n === 'being' || known(n), n).toBe(true); expect(at).toBeLessThan(2); }
    expect(beatsOf(note('shade', 'dual', 'calm', 2))[0]![0]).toBe('gear_shade'); expect(beatsOf(note('mist_witch', 'float', 'calm', 0))).toEqual([]); const ear = { x: 0, z: 0 };
    expect(gestureCues(note('cursed_knight', 'shield', 'alert', 0, true), ear, 'fw_knight')).toMatchObject([{ name: 'ge_scrape', bus: 'foe', at: { x: 3, z: 0 } }]); expect(gestureCues(note('cursed_knight', 'shield', 'alert', 0, true, { x: 30 }), ear, 'fw_knight')).toEqual([]); expect(gestureCues(note('drowned', 'claw', 'alert', 0, true), ear, 'fw_drowned').map((c) => c.name)).toEqual(['fw_drowned', 'fw_drowned']);
  });
});

it('Gepäck: Der Klang folgt dem Stoff', () => {
  const of = (slot: string, baseId = '', weapon?: string) => wearSound({ slot, baseId, weapon } as any); expect([of('weapon', '', 'daggers'), of('weapon', '', 'staff'), of('offhand', 'o_tome_1'), of('ring'), of('chest', 'a_chest_heavy_1'), of('chest', 'a_chest_cloth_1')]).toEqual(['ui_wear_blade', 'ui_wear_shaft', 'ui_wear_soft', 'ui_wear_trinket', 'ui_wear_plate', 'ui_wear_soft']);
});
