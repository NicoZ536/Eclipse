import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { addressOf } from '../src/audio/address';
import { DUCKS } from '../src/audio/ducking';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { swayOf } from '../src/audio/mix';
import { ROOMS } from '../src/audio/reverb';
import { swaps } from '../src/core/swap';
import { packFiles } from '../src/pack/files';
import type { ViewHost } from '../src/pack/section';
import { LIMITS, type SoundsData, shape } from '../src/pack/shape/sounds';
import type { ScoreState } from '../src/audio/score';
import { lead } from '../src/pack/view/sound/engine';
import applier from '../src/pack/view/sounds';

const data = (d: Partial<SoundsData>): SoundsData => ({ ...shape.empty(), ...d });

describe('Abschnitt Klang: Prüfung', () => {
  it('begrenzt Regler und lässt Leeres weg', () => {
    const d = shape.check({ sounds: { slam: { db: 99, pitch: -99, repeat: 3 }, bow: {} }, buses: { music: -6, own: 0 } });
    expect(d.sounds).toEqual({ slam: { db: LIMITS.db[1], pitch: LIMITS.pitch[0], repeat: 3 } }); expect(d.buses).toEqual({ music: -6 }); expect(shape.count(d)).toBe(2); expect(shape.check(shape.empty())).toEqual(shape.empty());
  });
  it('weist Unbrauchbares mit verständlicher Meldung ab', () => {
    const bad = (o: unknown) => () => shape.check(o);
    expect(bad({ sounds: { slam: { files: [{ ref: '../../geheim.mp3' }] } } })).toThrow(/unzulässig/); expect(bad({ sounds: { slam: { files: [{ ref: 'https://fremd.example/x.mp3' }] } } })).toThrow(/unzulässig/); expect(bad({ sounds: { slam: { bus: 'quer' } } })).toThrow(/Bus/); expect(bad({ sounds: { slam: { from: 2, to: 1 } } })).toThrow(/Schleife/);
    expect(bad({ sounds: { '__pro to__': {} } })).toThrow(/gibt es nicht/); expect(bad({ buses: { quer: 1 } })).toThrow(/gibt es nicht/); expect(bad({ sounds: { slam: { db: 'laut' } } })).toThrow(/Zahl/); expect(bad([])).toThrow(/unlesbar/);
  });
  it('tauscht die Aufnahmen der Kater nie aus, Lautstärke geht', () => {
    const cat = Object.keys(SOUNDS).find((k) => k.startsWith('cat_'))!; expect(shape.check({ sounds: { [cat]: { db: -3, files: [{ ref: 'sfx/slam_1.mp3' }] } } }).sounds[cat]).toEqual({ db: -3 });
  });
});

describe('Abschnitt Klang: Anwendung', () => {
  const engine = { open() {}, film() {}, parts: [], tape: null }, set = applier.mount({ audio: engine, on: () => () => {} } as unknown as ViewHost).set; afterEach(() => { set(shape.empty(), null); });
  it('ändert Klang, Streuung und Dateien und stellt den Stand des Spiels wieder her', () => {
    const level = SOUNDS.slam!.level, files = MANIFEST.sfx.slam, sway = swayOf('slam');
    set(data({ sounds: { slam: { db: -6, sway: { pitch: 0, db: 0 }, files: [{ ref: 'sfx/chest_creak_1.mp3' }] } } }), null); expect(SOUNDS.slam!.level).toBeCloseTo(level - 6); expect(MANIFEST.sfx.slam).toEqual(['sfx/chest_creak_1.mp3']); expect(SOUNDS.slam!.lufs).toHaveLength(1); expect(swayOf('slam')).toEqual([0, 0]);
    set(shape.empty(), null); expect(SOUNDS.slam!.level).toBe(level); expect(MANIFEST.sfx.slam).toBe(files); expect(swayOf('slam')).toEqual(sway);
  });
  it('setzt eine eingeführte Datei ein, sobald ihre Adresse bekannt ist', () => {
    const d = data({ sounds: { slam: { files: [{ ref: 'asset:mein-gong', lufs: -12, dur: 1.2 }] } } }), files = MANIFEST.sfx.slam; set(d, null); expect(MANIFEST.sfx.slam).toBe(files); packFiles.set('mein-gong', 'blob:probe'); expect(MANIFEST.sfx.slam).toEqual(['eigen/mein-gong']); expect(addressOf('./', 'eigen/mein-gong')).toBe('blob:probe'); expect(SOUNDS.slam!.lufs).toEqual([-12]);
  });
  it('ändert Musikstück, Hallraum und Absenkung und nimmt alles zurück', () => {
    const before = JSON.stringify([PIECES.woods, ROOMS.halle, DUCKS.parry]); set(data({ sounds: { 'musik/woods': { db: 3 } }, rooms: { halle: { length: 2 } }, ducks: { parry: { hold: 1, db: { music: -20 } } } }), null);
    expect(ROOMS.halle.rt[0]).toBeCloseTo(JSON.parse(before)[1].rt[0] * 2); expect(DUCKS.parry.hold).toBe(1); expect(DUCKS.parry.db.music).toBe(-20); set(shape.empty(), null); expect(JSON.stringify([PIECES.woods, ROOMS.halle, DUCKS.parry])).toBe(before);
  });
  it('ohne Änderung bleibt das Umleiten leer', () => { expect(swaps.has('audio/sfx/slam_1.mp3')).toBe(false); expect(addressOf('./audio/', 'sfx/slam_1.mp3')).toMatch(/audio\/sfx\/slam_1\.mp3$/); });
});

describe('Musikregie', () => {
  const state = (s: Partial<ScoreState>): ScoreState => ({ piece: 'woods', section: 0, level: 0, cut: false, state: 'roam', bed: 0, at: 0, start: 0, jump: 0, dip: false, ...s }), at = { region: 'woods', screen: 'game' } as const;
  it('prüft Pläne, alte Projekte bleiben unverändert', () => { expect(shape.check(shape.empty())).toEqual(shape.empty()); const d = shape.check({ music: { woods: { fight: { piece: 'ashlands', db: 99 }, calm: { piece: '' }, fade: 900 }, hub: {} } }); expect(d.music).toEqual({ woods: { fight: { piece: 'ashlands', db: LIMITS.db[1] }, calm: { piece: '' }, fade: LIMITS.fade[1] } }); expect(shape.count(d)).toBe(1); for (const bad of [{ woods: { calm: { piece: '../x' } } }, { woods: { calm: 'x' } }, [], { woods: { fade: 'lang' } }]) expect(() => shape.check({ music: bad })).toThrow(); });
  it('tauscht das Stück nach Gebiet und Lage und lässt alles andere stehen', () => {
    const plans = { woods: { fight: { piece: 'ashlands', db: -3 }, boss: { piece: '' }, fade: 4 }, title: { calm: { piece: 'hub' } } };
    expect(lead(plans, state({ state: 'high', level: 2 }), at)).toMatchObject({ piece: 'ashlands', level: 2, db: -3, fade: 4 }); expect(lead(plans, state({}), at)).toMatchObject({ piece: 'woods', fade: 4 }); expect(lead(plans, state({ state: 'boss', piece: 'boss_ash_tyrant' }), at).piece).toBe(''); expect(lead(plans, state({ piece: '' }), at).piece).toBe('');
    const other = state({}); expect(lead(plans, other, { region: 'ashlands', screen: 'game' })).toBe(other); expect(lead(plans, state({ piece: 'title', state: 'menu' }), { region: null, screen: 'title' }).piece).toBe('hub'); expect(lead({ woods: { calm: { piece: 'gibtesnicht' } } }, state({}), at).piece).toBe('woods'); expect(lead(plans, state({ piece: 'victory', state: 'end' }), at).piece).toBe('victory');
  });
});

/** engine.ts greift auf private Teile zu. Wird einer umbenannt, fällt es hier auf und nicht erst im Editor. */
describe('Private Teile der Klangausgabe', () => {
  const has = (file: string, names: string[]) => { const text = readFileSync(new URL(`../src/audio/${file}.ts`, import.meta.url), 'utf8'); for (const n of names) expect(new RegExp(`\\b${n}\\b`).test(text), `${file}.ts: ${n}`).toBe(true); };
  it('heißen noch so', () => {
    has('player', ['voices', 'again', 'play', 'ear', 'crowded', 'stop']); has('reverb', ['halls', 'done', 'now', 'map', 'free', 'fit', 'enter', 'load', 'mono']); has('mix', ['Sway']); has('loops', ['all', 'live', 'base', 'want', 'start', 'stop']);
    const dir = new URL('../src/audio/', import.meta.url), all = readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n'); for (const n of ['hallReturn', 'sliders', 'inputs', 'bed', 'want', 'pick', 'handle', 'stir']) expect(new RegExp(`\\b${n}\\b`).test(all), n).toBe(true);
  });
});
