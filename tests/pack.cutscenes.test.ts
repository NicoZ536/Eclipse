import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { previewCast } from '../src/app/filmPreview';
import type { FilmId } from '../src/contracts/film';
import { makeDeck } from '../src/film/deck';
import { FILM_PARTS } from '../src/film/late';
import { camOf, captionAt, cutAt, SCRIPTS } from '../src/film/script';
import { plan } from '../src/audio/film';
import { due } from '../src/pack/motion/cues';
import { MANIFEST } from '../src/audio/manifest';
import { swaps } from '../src/core/swap';
import { packFiles } from '../src/pack/files';
import { FilmSounds } from '../src/pack/motion/sounds';
import { neededFiles } from '../src/pack/shape/assets';
import { Motion } from '../src/pack/motion/clips';
import { Reels, reelOf } from '../src/pack/motion/reels';
import { checkClip } from '../src/pack/shape/clips';
import { DRIFTS, blend, moodOf, moods } from '../src/pack/motion/troupe';
import { type CutsceneData, type FilmDoc, type Reel, type RoleDoc, GROUNDS, checkFilm, compile, diff, emptyReel, forbiddenRole, levelAt, merge, shape, starts, weightAt } from '../src/pack/shape/cutscenes';
import { FilmScene, filmSets } from '../src/render/film/film';
import type { Puppet } from '../src/render/film/puppet';
import { qualityFor } from '../src/render/quality';

await filmSets.whole(); await FILM_PARTS.h_kater.whole(); { const { SET_PARTS } = await filmSets.whole(); await SET_PARTS.h_kater.whole(); }
const deps = { q: qualityFor('low'), tex: { detail: { texture: new THREE.Texture() } } } as never, cast = previewCast('guardian'), host = { app: {}, render: {}, audio: {} } as never;
const orig = SCRIPTS.kette, base = reelOf(orig), snap = JSON.stringify([SCRIPTS.kette, camOf(orig.cuts[0]!)]);
let reels = new Reels(new Motion(host, () => {})); afterEach(() => { reels.preview(null); reels.set(shape.empty()); reels = new Reels(new Motion(host, () => {})); });
const set = (films: CutsceneData['films']) => reels.set(shape.check(JSON.parse(JSON.stringify({ films }))));
const role = (r: Partial<RoleDoc>): RoleDoc => ({ id: 'r1', kind: 'figure', ref: 'lost', name: 'Wache', at: 0, to: 99, tracks: [], acts: [], ...r });
const own = (more: Partial<Reel> = {}): FilmDoc => ({ own: true, name: 'Probe', reel: { ...emptyReel(), dur: 4, hold: 3.4, handover: 3.8, cuts: [{ id: 'x_p_1', dur: 4, set: 'stage', film: 'stage', cut: 'meadow', shot: 1 }], cams: { x_p_1: { wide: [{ t: 0, p: [0, 1.5, 6], l: [0, 1, 0], fov: 35 }], tall: [{ t: 0, p: [0, 1.5, 9], l: [0, 1, 0], fov: 45 }] } }, ...more } });
/** Spielt einen Film ohne Grafikkarte bis `to` */
function roll(id: string, to: number, each?: (s: FilmScene, t: number) => void) { const s = new FilmScene(id as FilmId, cast, deps); s.finish(); const k = makeDeck(id as FilmId, cast); for (let t = 0; t <= to + 1e-6; t += 1 / 30) { k.clock.seek(t); s.show(k, 1 / 30, 1.78); each?.(s, t); } return { s, k, st: s.st }; }

describe('Filme als Daten', () => {
  it('Original → Stand → Drehbuch ergibt wieder das Original', () => { const s = compile('kette', base); for (const k of ['cuts', 'voice', 'captions', 'cues', 'score', 'beds', 'veils', 'dur', 'hold', 'handover', 'bars'] as const) expect(k === 'cues' ? [...s.cues].sort((a, b) => a.at - b.at || a.snd.localeCompare(b.snd)) : s[k], k).toEqual(k === 'cues' ? [...orig.cues].sort((a, b) => a.at - b.at || a.snd.localeCompare(b.snd)) : orig[k]); });
  it('gespeichert wird nur, was abweicht', () => {
    expect(diff(base, structuredClone(base))).toEqual({}); const r = structuredClone(base); r.captions[0]!.text = 'Neu'; r.cams['1a']!.wide[0]!.p[0] += 1; r.veils.gold = []; const d = diff(base, r); expect(Object.keys(d).sort()).toEqual(['cams', 'captions', 'veils']); expect(Object.keys(d.cams!)).toEqual(['1a']); expect(d.veils).toEqual({ gold: [] }); expect(merge(base, { reel: d })).toEqual(r);
  });
  it('lehnt Unbrauchbares mit verständlichem Grund ab', () => {
    expect(() => checkFilm({ reel: {} }, 'x_a')).toThrow(/Kennung/); expect(() => checkFilm({ own: true, reel: {} }, 'x_a')).toThrow(/nicht vollständig/); expect(() => checkFilm({ reel: { cuts: [] } }, 'kette')).toThrow(/mindestens eine/); expect(() => checkFilm({ reel: { voice: [{ name: 'a', at: 'x', dur: 1 }] } }, 'kette')).toThrow(/Zahl/); expect(() => shape.check({ films: { ['__proto__x y']: { reel: {} } } })).toThrow();
    expect(checkFilm(own(), 'x_p').reel.cuts).toHaveLength(1);
  });
  it('Gerade Spuren und weiche Ränder', () => { expect(levelAt([[1, 0], [3, 1]], 2, 5)).toBe(0.5); expect(levelAt([], 2, 5)).toBe(5); expect(levelAt([[1, 0.3]], 0, 5)).toBe(0.3); expect(weightAt({ at: 1, to: 3, fade: 1 }, 1.5)).toBe(0.5); expect(weightAt({ at: 1, to: 3 }, 3)).toBe(0); });
});
describe('Kuschel und Gizmo', () => {
  it('ihnen stößt in keinem Film etwas zu', () => {
    const cat = { ref: 'npc_cat_gizmo' }; for (const bad of [{ acts: [{ at: 0, dur: 1, move: 'clip:death' }] }, { acts: [{ at: 0, dur: 1, move: 'clip:hit' }] }, ...(['color', 'opacity', 'visible'] as const).map((prop) => ({ tracks: [{ bone: '', prop, keys: [{ t: 0, v: prop === 'color' ? [1, 0, 0, 1] : [0] }] }] })), { tracks: [{ bone: '', prop: 'pos' as const, keys: [{ t: 0, v: [0, 6, 0] }] }] }, { tracks: [{ bone: '', prop: 'scale' as const, keys: [{ t: 0, v: [0.1] }] }] }]) { expect(forbiddenRole(role({ ...cat, ...bad })), JSON.stringify(bad)).toMatch(/Katern/); expect(() => set({ x_p: own({ roles: [role({ ...cat, ...bad })] }) })).toThrow(/Katern/); }
    expect(forbiddenRole(role({ ...cat, acts: [{ at: 0, dur: 1, move: 'stir:calm' }], tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [0, 0, 0] }, { t: 1, v: [1, 0, 0] }] }] }))).toBeNull(); expect(forbiddenRole(role({ acts: [{ at: 0, dur: 1, move: 'clip:death' }] }))).toBeNull();
  });
  it('auch nicht den Katern, die ein Schauplatz selbst zeigt, unter welchem Namen auch immer', () => {
    const plain = new FilmScene('h_kater', cast, deps); plain.finish(); const k = makeDeck('h_kater', cast), list = (s: FilmScene) => { const x = (s as unknown as { sets: Map<string, { inner?: { cast: Puppet[] }; cast: Puppet[] }> }).sets.get('h_kater')!; return (x.inner ?? x).cast; }; k.clock.seek(1); plain.show(k, 0.03, 1.78); const nr = list(plain).findIndex((p) => /cat|kuschel|gizmo/i.test(p.fig.model.key)); expect(nr).toBeGreaterThanOrEqual(0); const was = list(plain)[nr]!.root.position.clone(), vis = list(plain)[nr]!.root.visible; plain.dispose();
    set({ h_kater: { reel: { roles: [role({ kind: 'part', ref: `h_kater|p${nr}`, name: 'Irgendwer', tracks: [{ bone: '', prop: 'visible', keys: [{ t: 0, v: [0] }] }, { bone: '', prop: 'pos', keys: [{ t: 0, v: [0, 9, 0] }] }] })] } } }); const s = new FilmScene('h_kater', cast, deps); s.finish(); s.show(k, 0.03, 1.78); expect(list(s)[nr]!.root.visible).toBe(vis); expect(list(s)[nr]!.root.position.y).toBeCloseTo(was.y, 3); s.dispose();
  });
});
describe('Im Filmsystem', () => {
  it('ein veränderter Film gilt überall, und zurückgenommen ist alles wie zuvor', () => {
    const r = structuredClone(base); r.captions[0]!.text = 'Neu'; r.captions[0]!.who = 'Reesa'; r.cams['1a']!.wide[0]!.p = [9, 9, 9]; r.cues.push({ at: 1, snd: 'slam' }); const pieces = plan(orig).length; set({ kette: { reel: diff(base, r) } }); expect(captionAt(SCRIPTS.kette, 4)).toBe('Reesa: Neu'); expect(camOf(SCRIPTS.kette.cuts[0]!).wide[0]!.p).toEqual([9, 9, 9]); expect(plan(SCRIPTS.kette).length).toBe(pieces + 1); expect(reels.base('kette')).toEqual(base);
    set({}); expect(SCRIPTS.kette).toBe(orig); expect(JSON.stringify([SCRIPTS.kette, camOf(orig.cuts[0]!)])).toBe(snap); expect(Object.getOwnPropertyDescriptor(SCRIPTS, 'kette')!.value).toBe(orig);
  });
  it('ein nachgeladener Film nimmt seine Änderung an, sobald er da ist', () => { set({ b_woods: { reel: { captions: [{ from: 0, to: 2, text: 'Später' }] } } }); expect(SCRIPTS.b_woods).toBeUndefined(); return FILM_PARTS.b_woods.whole().then(() => { expect(captionAt(SCRIPTS.b_woods, 1)).toBe('Später'); set({}); expect(captionAt(SCRIPTS.b_woods, 1)).not.toBe('Später'); }); });
  it('Schnitte leihen sich Einstellungen anderer Filme samt Tempo und Versatz', () => {
    set({ x_p: own({ cuts: [{ id: 'x_p_1', dur: 1, set: 'tower', film: 'kette', cut: '3d', shot: 1, skip: 1, speed: 0.5 }, { id: 'x_p_2', dur: 1, set: 'court', film: 'k_woods', cut: 'g1', shot: 2 }], dur: 2, hold: 1.6, handover: 1.8, cams: { x_p_1: base.cams['3d']!, x_p_2: base.cams['3d']! } }) }); const s = SCRIPTS['x_p' as FilmId]!; expect(s.cuts.map((c) => c.set)).toEqual(['tower@kette', 'court@k_woods']); expect(cutAt(s, 1.2).id).toBe('x_p_2'); const { s: scene, st } = roll('x_p', 1.9); expect(scene.has('court@k_woods' as never)).toBe(true); expect(Number.isFinite(st.camera.position.x)).toBe(true); scene.dispose();
  }, 60_000);
  it('eigene Figuren, Kulissen und Lampen stehen, wo ihre Spuren es sagen, und gehen wieder mit', () => {
    set({ x_p: own({ roles: [role({ at: 0.5, to: 3, tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0.5, v: [0, 0, 0], e: 'linear' }, { t: 2.5, v: [3, 0, 0] }] }, { bone: '', prop: 'rot', keys: [{ t: 0, v: [0, 90, 0] }] }], acts: [{ at: 2.5, dur: 0.5, move: 'clip:attack1' }] }), role({ id: 'r2', kind: 'prop', ref: 'crate', name: 'Kiste', tracks: [{ bone: '', prop: 'pos', keys: [{ t: 0, v: [1, 0, 1] }] }] }), role({ id: 'r3', kind: 'lamp', ref: '', name: 'Licht' })] }) });
    let walked = 0; const { s, st } = roll('x_p', 2.8, (x, t) => { const c = reels.troupeOf(x.st)!, f = c.figureOf('r1')!; if (Math.abs(t - 0.5) > 0.01) expect(f.root.visible, String(t)).toBe(t > 0.5); if (Math.abs(t - 1.5) < 0.01) { expect(f.root.position.x).toBeCloseTo(1.5, 1); walked = (f as unknown as { pacing: { x: number } }).pacing.x; } for (let i = 0; i < f.S.n; i++) expect(Number.isFinite(f.S.p[i]!.y)).toBe(true); }); /* ab 0,12 rechnet das Spiel Schritte */ expect(walked).toBeGreaterThan(0.12); expect(reels.troupeOf(st)!.rootOf('r2')!.position.toArray()).toEqual([1, 0, 1]); const f = reels.troupeOf(st)!.figureOf('r1')!; expect((f as unknown as { clipName: string }).clipName).toBe('attack1'); s.dispose(); expect(f.root.parent).toBeNull();
  }, 60_000);
  it('ein eigener Clip bewegt eine Figur des Films nur, solange sein Block läuft', () => {
    const clip = checkClip({ name: 'Winken', target: { kind: 'figure', figure: 'lost' }, mode: 'layer', clock: 'sec', dur: 1, fps: 30, loop: true, fadeIn: 0, fadeOut: 0, pin: [], events: [], tracks: [{ bone: 'armR', prop: 'rot', keys: [{ t: 0, v: [0, 0, 120] }] }] }), motion = new Motion(host, () => {}); motion.set({ clips: { wink: clip }, names: {} }); motion.hook(true, 'test'); reels = new Reels(motion); set({ x_p: own({ roles: [role({ acts: [{ at: 1, dur: 1, clip: 'wink' }] })] }) }); const at: Record<string, number> = {}; const { s } = roll('x_p', 2.6, (x, t) => { const f = reels.troupeOf(x.st)!.figureOf('r1')!; at[t.toFixed(1)] = f.S.p[f.S.rig.index.get('handR')!]!.distanceTo(f.S.p[f.S.rig.index.get('head')!]!); }); motion.hook(false, 'test'); expect(Math.abs(at['1.5']! - at['0.8']!)).toBeGreaterThan(0.15); expect(Math.abs(at['2.5']! - at['0.8']!)).toBeLessThan(0.08); s.dispose();
  }, 60_000);
  it('Licht, Stimmung und Treiben wirken nur in ihrem Zeitraum und schaukeln sich nicht auf', () => {
    set({ x_p: own({ light: { sun: [[1, 0.5], [2, 0.5], [2.01, 1]], amb: [], lamps: [], exposure: [] }, moods: [{ at: 3, to: 4, mood: 'FROST_NIGHT', fade: 0 }], drifts: [{ at: 0, to: 1, kind: 'snow', k: 1, speed: 1 }] }) }); const seen: Record<string, number[]> = {}, { s } = roll('x_p', 3.5, (x, t) => { (seen[t < 0.9 ? 'a' : t < 1.05 ? 'x' : t < 1.99 ? 'b' : t < 2.05 ? 'x' : t < 2.95 ? 'c' : t > 3.05 ? 'd' : 'x'] ??= []).push(x.st.sun.intensity); if (t < 0.9) expect(x.st.flakes.mesh.visible).toBe(true); }); const mid = (l: number[]) => l[Math.floor(l.length / 2)]!; expect(Math.max(...seen.b!) - Math.min(...seen.b!)).toBeLessThan(1e-6); expect(mid(seen.b!)).toBeCloseTo(mid(seen.c!) * 0.5, 5); expect(mid(seen.d!)).toBeCloseTo(moodOf('FROST_NIGHT')!.keyI, 5); s.dispose();
  }, 60_000);
  it('ein eigener Film kann einen vorhandenen ersetzen', () => { set({ x_p: { ...own({ captions: [{ from: 0, to: 2, text: 'Anders' }] }), use: { on: 'replace', film: 'laterne' } } }); const was = SCRIPTS.laterne; expect(was.id).toBe('laterne'); expect(captionAt(was, 1)).toBe('Anders'); set({}); expect(captionAt(SCRIPTS.laterne, 1)).toBe(''); });
  it('jede leere Bühne und jede Stimmung hat einen Namen', () => { expect(moods().filter((m) => m.name === m.id)).toEqual([]); expect(Object.keys(DRIFTS).length).toBeGreaterThan(4); for (const g of Object.keys(GROUNDS)) { set({ x_p: own({ cuts: [{ id: 'x_p_1', dur: 4, set: 'stage', film: 'stage', cut: g, shot: 1 }] }) }); const { s } = roll('x_p', 0.1); expect(s.has(`stage@${g}` as never)).toBe(true); s.dispose(); } const a = moodOf('DAWN')!, b = moodOf('FROST_NIGHT')!; expect(blend(a, b, 0.5).keyI).toBeCloseTo((a.keyI + b.keyI) / 2); });
});
describe('Auslöser', () => {
  const at = { region: 'woods', won: false, x: 0, z: 0, ended: null }; it('trifft nur zu, wenn alles passt', () => { expect(due({ on: 'enter', region: 'woods', once: true }, at)).toBe(true); expect(due({ on: 'win', region: 'woods', once: true }, at)).toBe(false); expect(due({ on: 'near', region: 'woods', x: 3, z: 4, r: 5, once: true }, at)).toBe(true); expect(due({ on: 'near', region: 'woods', x: 3, z: 4, r: 4, once: true }, at)).toBe(false); expect(due({ on: 'after', film: 'kette' }, { ...at, ended: 'kette' })).toBe(true); expect(due({ on: 'call' }, at)).toBe(false); expect(starts(base.cuts)[1]).toBe(6.7); });
});
describe('Eigene Aufnahmen im Film', () => {
  const reel = (o: Partial<Reel>): Reel => ({ ...emptyReel(), dur: 5, hold: 4, handover: 4.8, cuts: [{ id: 'x_c', dur: 5, set: 'stage', film: 'stage', cut: 'meadow', shot: 1 }], cams: { x_c: { wide: [{ t: 0, p: [0, 1, 5], l: [0, 1, 0] }], tall: [{ t: 0, p: [0, 1, 5], l: [0, 1, 0] }] } }, ...o });
  const ref = 'asset:asset-probe1', film = reel({ voice: [{ name: ref, at: 0.5, dur: 1, lufs: -30.5 }, { name: 'laterne_1', at: 2, dur: 1 }], cues: [{ at: 1, snd: ref, gain: 1, lufs: -30.5 }], beds: [{ at: 0, to: 4, snd: ref, gain: 0.5, lufs: -30.5 }], score: [{ at: 0, to: 5, track: ref, gain: 0.8, fade: 1, lufs: -30 }] });
  it('stehen im Drehbuch des Filmsystems, auf die Lautstärke des Spiels gebracht; fremde bleiben unverändert', () => {
    const s = compile('x_a', film); expect(s.voice[0]!.gain).toBeCloseTo(10 ** (12 / 20)); expect(s.voice[1]).toEqual({ name: 'laterne_1', at: 2, dur: 1 }); expect(s.score[0]!.gain).toBeCloseTo(0.8 * 10 ** (6 / 20)); expect(checkFilm({ own: true, name: 'A', reel: film }, 'x_a').reel).toEqual(film);
  });
  it('findet das Filmsystem unter ihrer Kennung, niemand sonst sieht sie, und mit dem Film verschwinden sie', () => {
    const sounds = new FilmSounds(), names = Object.keys(MANIFEST.sfx).length; sounds.set({ films: { x_a: { own: true, reel: film } } }); expect(MANIFEST.sfx[ref]).toBeUndefined(); packFiles.set('asset-probe1', 'blob:probe');
    expect(swaps.get(`audio/film/${ref}.mp3`)).toBe('blob:probe'); expect(Object.keys(MANIFEST.sfx)).toHaveLength(names); expect(Object.keys(MANIFEST.music)).not.toContain(ref); const p = plan(compile('x_a', film) as never); expect(p.filter((x) => x.file === `film/${ref}.mp3`)).toHaveLength(3); expect(p.find((x) => x.loop)!.loop).toEqual([0, 0]);
    sounds.set({ films: {} }); expect(swaps.has(`audio/film/${ref}.mp3`)).toBe(false); expect(MANIFEST.sfx[ref]).toBeUndefined(); packFiles.set('asset-probe1', null);
  });
  it('kommen beim Einspielen mit', () => { const { files, missing } = neededFiles({ assets: { files: { 'asset-probe1': { name: 'Satz', kind: 'sound', mime: 'audio/wav', ext: 'wav', bytes: 9, parts: ['asset-probe1'], info: {} } }, swaps: {} }, cutscenes: { films: { x_a: { own: true, reel: film } } } }); expect(files.map((f) => f.id)).toEqual(['asset-probe1']); expect(missing).toEqual([]); });
});
