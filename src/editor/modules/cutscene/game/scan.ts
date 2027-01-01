/**
 * Liest einen Film des Spiels ab: Weg, Drehung und Haltung jeder Figur und das Licht jeder Einstellung, als wenige Schlüssel.
 * Der Film läuft dafür auf einer eigenen, nie gezeichneten Bühne im Leerlauf durch; Bild und Abspielkopf merken nichts davon.
 */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../../contracts/film';
import { makeDeck } from '../../../../film/deck';
import type { Script } from '../../../../film/script';
import { readAir } from '../../../../pack/motion/air';
import { faceOf, readMien } from '../../../../pack/motion/limbs';
import { fitting } from '../../../../pack/motion/keyfit';
import type { Reels } from '../../../../pack/motion/reels';
import { Local } from '../../../../pack/motion/skeleton';
import { partsOf } from '../../../../pack/motion/troupe';
import { type Track, isCat } from '../../../../pack/shape/clips';
import type { CutDoc, Reel } from '../../../../pack/shape/cutscenes';
import { type Key, valueAt, valuesAt } from '../../../../pack/shape/keys';
import { AIR } from '../../../../pack/shape/poses';
import type { RiggedFigure } from '../../../../render/figures/figure';
import type { Steps } from '../../../../render/figures/core/tables';
import { FilmScene } from '../../../../render/film/film';
import type { Deps } from '../../../../render/film/stage';
import { angles } from '../../animation/game';
import type { AirScan, FigScan, FilmScan } from '../pose/model';

const STEP = 1 / 30, /** jedes zweite Bild genügt */ FPS = 15, r3 = (x: number) => Math.round(x * 1000) / 1000, r2 = (x: number) => Math.round(x * 100) / 100, v = new THREE.Vector3();
/** Körper ohne Kleinteile, Tuch und Haar */ export const bodyBones = (f: RiggedFigure): number => (f.S.rig.kind === 'quad' ? 19 : 23);
/** woran zu erkennen ist, dass ein abgelesener Stand noch gilt */ export const cutSig = (c: CutDoc) => JSON.stringify([c.film, c.cut, c.set, c.skip ?? 0, c.speed ?? 1, c.dur, !!c.bare]);
interface Raw { nr: number; fig: RiggedFigure; L: Local; pos: Key[]; yaw: Key[]; rot: Key[][]; hip: Key[]; mien: Key[]; seen: number; far: number }

/** Weniger Schlüssel, je kürzer die Einstellung ist */ const most = (dur: number) => Math.max(3, Math.min(14, Math.round(2 + dur * 1.3)));
function* fit(tracks: Track[], dur: number, deg: number, m: number, max = most(dur)): Generator<void, Track[]> { return (yield* fitting({ dur, tracks }, { fps: FPS, deg, m, max })).tracks; }
const flat = (k: Key[], by: number) => k.every((x) => x.v.every((y, c) => Math.abs(y - k[0]!.v[c]!) <= by));

/** Spielt den Film in kleinen Stücken durch; `done` meldet jede fertige Einstellung. */
export function* scanFilm(reels: Reels, id: string, script: Script, reel: Reel, cast: FilmCast, deps: Deps, have: FilmScan, done: (cut: string) => void): Steps {
  const need = new Set(reel.cuts.filter((c) => have.cuts[c.id]?.sig !== cutSig(c)).map((c) => c.id)); if (!need.size) return; const s = new FilmScene(id as FilmId, cast, deps), st = s.st, deck = makeDeck(id as FilmId, cast); deck.script = script; let raw: Raw[] = [], air: Key[] = [], tick = 0, now = -1, frustum: THREE.Frustum | null = null;
  reels.watch.set(st, (c, _key, set, t) => {
    if (!need.has(c.id) || tick % 2 || t <= now) return; now = t; if (!air.length) raw = partsOf(set).figures.map((p, nr) => ({ nr, fig: p.fig!, L: new Local(p.fig!.S), pos: [], yaw: [], rot: Array.from({ length: bodyBones(p.fig!) }, () => []), hip: [], mien: [], seen: 0, far: 0 }));
    air.push({ t: r3(t), v: readAir(st).map((x) => Math.round(x * 1e4) / 1e4) }); frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(st.camera.projectionMatrix, st.camera.matrixWorldInverse));
    for (const f of raw) {
      /* In einer leeren Kulisse stehen nur die Kater */ if (c.bare && !isCat(f.fig.model.key)) continue;
      const { root } = f.fig, on = shown(root, st.scene); root.updateWorldMatrix(true, false); const tall = f.fig.model.height * root.scale.y; if (on && frustum.intersectsSphere(new THREE.Sphere(v.setFromMatrixPosition(root.matrixWorld).add(new THREE.Vector3(0, tall * 0.6, 0)).clone(), tall * 0.4))) f.seen++;
      f.pos.push({ t: r3(t), v: root.position.toArray().map(r3) }); f.yaw.push({ t: r3(t), v: angles(root.quaternion, f.yaw[f.yaw.length - 1]?.v).map(r2) }); if (f.L.S !== f.fig.S) f.L = new Local(f.fig.S); f.L.read(); f.rot.forEach((l, i) => l.push({ t: r3(t), v: angles(f.L.q[i]!, l[l.length - 1]?.v).map(r2) })); { const m = readMien(f.fig); if (m) f.mien.push({ t: r3(t), v: m.map(r3) }); } f.hip.push({ t: r3(t), v: f.L.p[0]!.clone().sub(f.L.rel[0]!).toArray().map(r3) });
    }
  });
  try {
    let n = 0; while (!s.step(6)) { if (++n % 2) yield; } if (s.failed) throw new Error('Der Film ließ sich zum Ablesen nicht aufbauen.'); let at = 0; const starts = script.cuts;
    for (const [i, c] of reel.cuts.entries()) {
      const from = starts[i]?.at ?? at; at = from + c.dur; raw = []; air = []; tick = 0; now = -1; /* Eine Einstellung, die niemand braucht, muss trotzdem laufen, wenn die nächste im selben Schauplatz an ihr hängt */ if (!need.has(c.id) && !reel.cuts.slice(i + 1).some((x) => need.has(x.id) && x.set === c.set)) continue;
      for (let t = 0; t < c.dur - 1e-3; t += STEP) { deck.clock.seek(from + t); s.show(deck, STEP, 1.78); tick++; if (tick % 12 === 0) yield; } if (!need.has(c.id) || air.length < 2) continue;
      const figs: FigScan[] = []; for (const f of raw) if (f.seen > 1) figs.push(yield* reduce(f, c)); have.cuts[c.id] = { sig: cutSig(c), key: c.set, figs, air: yield* reduceAir(air, c) }; done(c.id); yield;
    }
  } finally { reels.watch.delete(st); s.dispose(); }
}
function shown(o: THREE.Object3D, top: THREE.Object3D): boolean { for (let x: THREE.Object3D | null = o; x && x !== top; x = x.parent) if (!x.visible) return false; return true; }

function* reduce(f: Raw, c: CutDoc): Generator<void, FigScan> {
  const { rig } = f.fig.S, names = rig.names, dur = c.dur, walks = f.pos.length > 1 && f.pos.reduce((s, k, i) => s + (i ? Math.hypot(k.v[0]! - f.pos[i - 1]!.v[0]!, k.v[2]! - f.pos[i - 1]!.v[2]!) : 0), 0) / dur > 0.35;
  /* Wer geht, schwingt Beine und Arme im Takt: Das gehört zum Weg und gibt keine eigenen Haltungen. */ const swings = (n: string) => walks && /^(leg|shin|foot|toe|front|back|arm|fore|hand|sh)/.test(n), still = (l: Key[]) => l.map((k, i, a) => { const w = a.slice(Math.max(0, i - 3), i + 4); return { t: k.t, v: k.v.map((_, n) => w.reduce((s, x) => s + x.v[n]!, 0) / w.length) }; });
  const rot = f.rot.flatMap((l, i): Track[] => (swings(names[i]!) ? [] : [{ bone: names[i]!, prop: 'rot', keys: walks ? still(l) : l }])), hip: Track[] = flat(f.hip, 0.02) || walks ? [] : [{ bone: 'hips', prop: 'pos', keys: f.hip }];
  const tracks = yield* poses([...rot, ...hip], dur), way = flat(f.pos, 0.01) ? [{ bone: '', prop: 'pos' as const, keys: [f.pos[0]!] }] : yield* fit([{ bone: '', prop: 'pos', keys: f.pos }], dur, 5, 0.04, Math.max(3, Math.round(2 + dur * 0.7))), turn = flat(f.yaw, 1.5) ? [{ bone: '', prop: 'rot' as const, keys: [f.yaw[0]!] }] : yield* fit([{ bone: '', prop: 'rot', keys: f.yaw }], dur, 4, 0.05, Math.max(3, Math.round(2 + dur * 0.7)));
  return { nr: f.nr, figure: f.fig.model.key.split('|')[0]!, name: '', quad: rig.kind === 'quad', walks, face: faceOf(f.fig), mien: reduceMien(f.mien, dur), pos: way[0]!.keys, rot: turn[0]!.keys, tracks };
}
/** Ab dieser Abweichung sieht man einem Gesicht den Unterschied an */ const MIEN = 0.14;
/** Mienenspiel als wenige Schlüssel. Ein Lidschlag ist keiner: Er läuft von selbst weiter. */
export function reduceMien(l: Key[], dur: number): Key[] {
  if (!l.length) return []; const w = 3, n = l.length, lid = l.map((k) => k.v[0]!), low = lid.map((_, i) => Math.min(...lid.slice(Math.max(0, i - w), i + w + 1))), open = low.map((_, i) => Math.max(...low.slice(Math.max(0, i - w), i + w + 1))), all = l.map((k, i): Key => ({ t: k.t, v: [open[i]!, ...k.v.slice(1)] }));
  const pick = new Set([0]); if (!flat(all, MIEN / 2)) { pick.add(n - 1); while (pick.size < most(dur)) { const keys = [...pick].sort((a, b) => a - b).map((i) => all[i]!); let far = MIEN, at = -1; for (let i = 0; i < n; i++) { if (pick.has(i)) continue; const x = valuesAt(keys, all[i]!.t); for (let c = 0; c < x.length; c++) { const d = Math.abs(x[c]! - all[i]!.v[c]!); if (d > far) { far = d; at = i; } } } if (at < 0) break; pick.add(at); } }
  return [...pick].sort((a, b) => a - b).map((i) => ({ t: all[i]!.t, v: all[i]!.v.map(r3) }));
}
/** Wenige gemeinsame Haltungen: erst zählen, an wie vielen Stellen sich wirklich etwas tut, dann wählt `keyfit` die Zeiten. Was dazwischen anders läuft, steckt weiter im Verlauf des Schauplatzes. */
export function* poses(l: Track[], dur: number): Generator<void, Track[]> {
  if (!l.length || l[0]!.keys.length < 3) return l; const live = l.filter((t) => !flat(t.keys, t.prop === 'rot' ? 5 : 0.02)); if (!live.length) return l.map((t) => ({ ...t, keys: [t.keys[0]!] })); const N = l[0]!.keys.length, row = (i: number): Key => ({ t: l[0]!.keys[i]!.t, v: live.flatMap((t) => t.keys[i]!.v.map((x) => x / (t.prop === 'rot' ? 8 : 0.04))) }), all = Array.from({ length: N }, (_, i) => row(i)), pick = new Set([0, N - 1]), max = most(dur);
  while (pick.size < max) { const keys = [...pick].sort((a, b) => a - b).map((i) => all[i]!); let far = 1, at = -1; for (let i = 0; i < N; i++) { if (pick.has(i)) continue; const x = valuesAt(keys, all[i]!.t); for (let c = 0; c < x.length; c++) { const d = Math.abs(x[c]! - all[i]!.v[c]!); if (d > far) { far = d; at = i; } } } if (at < 0) break; pick.add(at); yield; }
  const got = yield* fitting({ dur, tracks: live }, { fps: FPS, deg: 8, m: 0.04, min: pick.size, max: Math.max(pick.size, 3) }), times = got.poses; return l.map((t) => ({ ...t, keys: times.map((x) => ({ t: r3(x), v: valuesAt(t.keys, x).map(r3) })) }));
}
function* reduceAir(k: Key[], c: CutDoc): Generator<void, AirScan> {
  /* Flackern der Lampen ist kein Schlüssel */ const calm = k.map((x, i, a) => { const w = a.slice(Math.max(0, i - 5), i + 6); return { t: x.t, v: x.v.map((y, n) => (AIR[n]!.id.startsWith('lamp') ? w.reduce((s, z) => s + z.v[n]!, 0) / w.length : y) / AIR[n]!.step) }; }); if (flat(calm, 1)) return [{ t: 0, v: k[Math.floor(k.length / 2)]!.v }]; yield;
  const near = (keys: Key[]) => { let far = 1, at = -1; calm.forEach((x, i) => { for (let n = 0; n < x.v.length; n++) { const d = Math.abs(valueAt(keys, x.t, n) - x.v[n]!); if (d > far) { far = d; at = i; } } }); return at; }, pick = new Set([0, calm.length - 1]), list = () => [...pick].sort((a, b) => a - b).map((i) => calm[i]!); while (pick.size < Math.max(4, most(c.dur) - 1)) { const at = near(list()); if (at < 0 || pick.has(at)) break; pick.add(at); yield; }
  return list().map((x) => ({ t: x.t, v: x.v.map((y, n) => Math.round(y * AIR[n]!.step * 1e4) / 1e4) }));
}
