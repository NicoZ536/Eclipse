import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { previewCast } from '../src/app/filmPreview';
import type { FilmId } from '../src/contracts/film';
import { makeDeck } from '../src/film/deck';
import { FILM_PARTS } from '../src/film/late';
import { SCRIPTS } from '../src/film/script';
import * as P from '../src/editor/modules/cutscene/pose/model';
import { scanFilm } from '../src/editor/modules/cutscene/game/scan';
import { Motion } from '../src/pack/motion/clips';
import { readMien } from '../src/pack/motion/limbs';
import { FACE } from '../src/pack/shape/poses';
import { Reels } from '../src/pack/motion/reels';
import { partsOf } from '../src/pack/motion/troupe';
import { type Reel, checkFilm, diff, starts } from '../src/pack/shape/cutscenes';
import { finishSteps } from '../src/render/figures/core/tables';
import { FilmScene, filmSets } from '../src/render/film/film';
import { qualityFor } from '../src/render/quality';

/** Je ein Film: Menschen und Boss, Vierbeiner, Bewohner und Kater, Zitadelle */
const FILMS = ['kette', 'b_woods', 'h_kater', 'c_close'] as const;
const S = await filmSets.whole() as unknown as { SET_PARTS: Record<string, { whole(): Promise<unknown> }> }; for (const p of Object.values(S.SET_PARTS)) await p.whole(); for (const f of FILMS) if (f !== 'kette') await FILM_PARTS[f].whole();
const deps = { q: qualityFor('low'), tex: { detail: { texture: new THREE.Texture() } } } as never, cast = previewCast('guardian'), host = { app: {}, render: {}, audio: {} } as never;
let reels = new Reels(new Motion(host, () => {})); afterEach(() => { reels.preview(null); reels.set({ films: {} }); reels = new Reels(new Motion(host, () => {})); });
const scans = new Map<string, P.FilmScan>();
function scan(film: string): { base: Reel; scan: P.FilmScan } { const base = reels.base(film)!; reels.preview(film, base); let have = scans.get(film); if (!have) { have = { cuts: {} }; finishSteps(scanFilm(reels, film, SCRIPTS[film as FilmId]!, base, cast, deps, have, () => {})); scans.set(film, have); } return { base, scan: have }; }
/** Lage aller Knochen aller sichtbaren Figuren und das Licht, alle 0,2 s */
function trace(film: string, reel: Reel, from = 0, to = Infinity): number[][] { /* Lidschlag und Blicke würfeln: für den Vergleich beide Male gleich */ let seed = 7; const dice = vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647); reels.preview(film, reel); const s = new FilmScene(film as FilmId, cast, deps); s.finish(); finishSteps(reels.troupe(s.st, cast).build(reel.roles)); const k = makeDeck(film as FilmId, cast), out: number[][] = []; let i = 0; for (let t = 0; t < Math.min(to, reel.dur); t += 1 / 30) { k.clock.seek(t); s.show(k, 1 / 30, 1.78); if (t < from || i++ % 6) continue; const set = (s as unknown as { sets: Map<string, { inner: never; group: THREE.Group }> }).sets.get(k.script.cuts.filter((c) => c.at <= t + 1e-6).pop()!.set)!; const row: number[] = [t, s.st.sun.intensity, s.st.hemi.intensity]; for (const f of partsOf(set.inner).figures) { if (!f.o.visible) continue; f.o.updateWorldMatrix(true, false); const v = new THREE.Vector3(); for (let b = 0; b < Math.min(23, f.fig!.S.n); b++) { v.copy(f.fig!.S.p[b]!).applyMatrix4(f.o.matrixWorld); row.push(v.x, v.y, v.z); } } out.push(row); } s.dispose(); dice.mockRestore(); return out; }
const far = (a: number[][], b: number[][]) => { let m = 0; expect(b.length).toBe(a.length); a.forEach((r, i) => { expect(b[i]!.length).toBe(r.length); r.forEach((x, c) => { m = Math.max(m, Math.abs(x - b[i]![c]!)); }); }); return m; };

describe('Eingebaute Filme: abgelesene Schlüssel', () => {
  for (const film of FILMS) it(`${film}: wenige Haltungen, und übernommen bleibt jedes Bild gleich`, () => {
    const { base, scan: s } = scan(film); expect(Object.keys(s.cuts).length).toBe(base.cuts.length); const say: string[] = [];
    for (const c of base.cuts) { const x = s.cuts[c.id]!; expect(x.air.length).toBeGreaterThan(0); for (const f of x.figs) { const poses = f.tracks[0]?.keys.length ?? 0; say.push(`${c.id} ${f.figure} Weg ${f.pos.length} Drehung ${f.rot.length} Haltungen ${poses} Mimik ${f.mien.length}`); expect(poses, `${film} ${c.id} ${f.figure}`).toBeLessThanOrEqual(Math.max(5, 4 + c.dur * 1.6)); if (f.face) { expect(f.mien.length, `${c.id} ${f.figure} Mimik`).toBeGreaterThan(0); expect(f.mien.length).toBeLessThanOrEqual(Math.max(3, Math.round(2 + c.dur * 1.3))); expect(f.mien.every((k) => k.v.length === FACE.length && k.v.every((x) => Math.abs(x) <= 2))).toBe(true); } for (const t of f.tracks) expect(t.keys.map((k) => k.t)).toEqual(f.tracks[0]!.keys.map((k) => k.t)); } } if (process.env.SAY) console.log(`${film}\n${say.join('\n')}`);
    const r = structuredClone(base); for (const c of r.cuts) { for (const f of s.cuts[c.id]!.figs) P.adoptFigure(r, film, f, c.id, { way: true, poses: true, mien: true }); P.adoptAir(r, s.cuts[c.id]!.air, c.id); } expect(r.roles.length).toBeGreaterThan(0); checkFilm(JSON.parse(JSON.stringify({ reel: diff(base, r) })), film);
    const to = film === 'kette' ? 24 : 14; expect(far(trace(film, base, 0, to), trace(film, r, 0, to))).toBeLessThan(1e-3);
  }, 120_000);
  it('eine verschobene Haltung ändert nur ihre Einstellung, und nur zwischen ihren Nachbarn', () => {
    const film = 'h_kater', { base, scan: s } = scan(film), hit = base.cuts.flatMap((c, i) => s.cuts[c.id]!.figs.filter((f) => !f.quad && (f.tracks.find((t) => t.bone === 'spine')?.keys.length ?? 0) >= 4).map((f) => ({ c, i, f })))[0]!, { c, f } = hit, at = starts(base.cuts)[hit.i]!, r = structuredClone(base), x = P.adoptFigure(r, film, f, c.id, { poses: true }), d = x.poses![0]!, t = P.poseTimes(d), v = structuredClone(d.tracks.find((q) => q.bone === 'spine')!); P.setPose(d, d.at + t[1]!, [{ bone: 'spine', prop: 'rot', v: [v.keys[1]!.v[0]! + 30, v.keys[1]!.v[1]!, v.keys[1]!.v[2]!] }]);
    const a = trace(film, base, 0, at + c.dur + 0.5), b = trace(film, r, 0, at + c.dur + 0.5), off = a.map((row, k) => ({ t: row[0]!, d: Math.max(...row.map((y, q) => Math.abs(y - b[k]![q]!))) })); expect(Math.max(...off.filter((o) => o.t < at || o.t > at + t[2]! + 0.4).map((o) => o.d))).toBeLessThan(0.02); expect(Math.max(...off.filter((o) => Math.abs(o.t - at - t[1]!) < 0.25).map((o) => o.d))).toBeGreaterThan(0.03);
  }, 120_000);
  it('die Mimik des Films lässt sich ändern: Der neue Ausdruck steht genau da, davor und in anderen Einstellungen bleibt alles', () => {
    const film = 'h_kater', { base, scan: s } = scan(film), hit = base.cuts.flatMap((c, i) => s.cuts[c.id]!.figs.filter((f) => !f.quad && f.face?.mouth && f.mien.length >= 2 && c.dur > 2.5).map((f) => ({ c, i, f })))[0]!; expect(hit, 'eine Figur mit Gesicht').toBeTruthy(); const { c, f } = hit, at = starts(base.cuts)[hit.i]!, r = structuredClone(base), x = P.adoptFigure(r, film, f, c.id, { mien: true }), want = FACE.map((k) => (k === 'smile' ? 0.8 : k === 'brows' ? 0.6 : 0)), t = at + c.dur * 0.6;
    P.setMien(x.mien![0]!, t, want); checkFilm(JSON.parse(JSON.stringify({ reel: diff(base, r) })), film); const faces = (reel: Reel) => { const out: { t: number; v: number[] }[] = []; let seed = 7; const dice = vi.spyOn(Math, 'random').mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647); reels.preview(film, reel); const n = new FilmScene(film as FilmId, cast, deps); n.finish(); finishSteps(reels.troupe(n.st, cast).build(reel.roles)); const k = makeDeck(film as FilmId, cast); for (let u = 0; u < at + c.dur; u += 1 / 30) { k.clock.seek(u); n.show(k, 1 / 30, 1.78); if (u >= at + 1e-3) { const hull = (n as unknown as { sets: Map<string, { inner: never }> }).sets.get(k.script.cuts[hit.i]!.set)!; out.push({ t: u, v: readMien(partsOf(hull.inner).figures[f.nr]!.fig!)! }); } } n.dispose(); dice.mockRestore(); return out; };
    const a = faces(base), b = faces(r), near = b.reduce((m, q) => (Math.abs(q.t - t) < Math.abs(m.t - t) ? q : m)), smile = FACE.indexOf('smile'), brows = FACE.indexOf('brows'); expect(near.v[smile]!).toBeCloseTo(0.8, 1); expect(near.v[brows]!).toBeCloseTo(0.6, 1); const before = Math.max(...x.mien![0]!.keys.filter((k) => at + k.t < t - 0.01).map((k) => at + k.t)); for (const [i, q] of a.entries()) if (q.t <= before) expect(Math.max(...q.v.map((y, n) => Math.abs(y - b[i]!.v[n]!)))).toBeLessThan(1e-3);
  }, 120_000);
});
