/**
 * Bessert fertige Figuren- und Stückdateien nach, ohne die Rohvorlage: Farbflecken, falsch angebundene Kleinteile, Überstände. Spiel- und Nahdatei immer zusammen.
 *   node tools/modelle/nachbessern.mjs [name …]            wendet nachbesserungen.mjs an; was schon stimmt, bleibt, wie es ist. Nach jedem neuen Umwandeln einer Figur wieder aufrufen
 *   Danach immer `node tools/modelle/rueckseiten.mjs <name …>`: Das Nachbessern wirft die Innenseiten offener Schalen weg, ohne sie klaffen Löcher
 *   LAGE=1 davor nennt je gezeichnetem Zug, wie weit er über der Haut steht: Mehr als 6 mm sieht man von der Seite
 *   node tools/modelle/nachbessern.mjs --gerade <name …>   dreht nur den Kopf nach `straight`, alles andere bleibt, wie es ist
 *   node tools/modelle/nachbessern.mjs --lider [name …]    schließt nur die Lider fertiger Dateien dicht (`closeLids`) und bindet verwischte Züge neu (`rebindFace`); alles Übrige samt Innenseiten bleibt, `rueckseiten` ist nicht nötig
 *   node tools/modelle/nachbessern.mjs --inseln <name …>   nennt Farbinseln der Spieldatei: Farbe, umgebende Farbe, Fläche, Ort und Knochen
 *   node tools/modelle/nachbessern.mjs --stoff <name …>    nennt je Farbe Fläche, Ausdehnung und Knochen: zum Eintragen von `hang` (haengen.mjs)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Quaternion, ShapeUtils, Triangle, Vector2, Vector3 } from 'three';
import { hang, lining, shedLining } from './behang.mjs';
import { cloths, hang as drape } from './haengen.mjs';
import { FIXES } from './nachbesserungen.mjs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), list = args.includes('--inseln'), onlyTurn = args.includes('--gerade'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
const hex = (c) => c.map((x) => Math.round(Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)) * 255).toString(16).padStart(2, '0')).join('');
const linear = (tone) => [0, 2, 4].map((i) => parseInt(tone.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
const far = (a, b) => Math.hypot(...[0, 2, 4].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

/** Zusammenhängende Dreiecke gleicher Farbe */
function islands(d) {
  const T = d.lists[0], n = T.length / 3, tone = d.looks.map((l) => hex(l.c)), of = (t) => tone[d.look[T[t * 3]]], up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, edges = new Map(), next = [];
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const a = d.place[T[t * 3 + k]], b = d.place[T[t * 3 + ((k + 1) % 3)]], key = a < b ? `${a},${b}` : `${b},${a}`, o = edges.get(key); if (o === undefined) edges.set(key, t); else if (of(o) === of(t)) up[root(t)] = root(o); else next.push([o, t]); }
  const all = new Map(), P = d.position;
  for (let t = 0; t < n; t++) {
    const r = root(t); let g = all.get(r); if (!g) all.set(r, (g = { tone: of(t), tris: [], area: 0, at: [0, 0, 0], round: new Map() })); const [a, b, c] = [0, 1, 2].map((k) => T[t * 3 + k] * 3), u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]), s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    g.tris.push(t); g.area += s; for (let k = 0; k < 3; k++) g.at[k] += ((P[a + k] + P[b + k] + P[c + k]) / 3) * s;
  }
  for (const [a, b] of next) for (const [x, y] of [[a, b], [b, a]]) { const g = all.get(root(x)), o = of(y); g.round.set(o, (g.round.get(o) ?? 0) + 1); }
  for (const g of all.values()) g.at = g.at.map((x) => x / (g.area || 1));
  return [...all.values()];
}
const inBox = (p, b) => !b || b.every(([lo, hi], k) => p[k] >= lo && p[k] <= hi);
/** Hängt der Punkt vor allem an einem dieser Knochen? */
const holds = (d, v, on) => { if (!on) return true; let k = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i] > d.skinWeight[v * 4 + k]) k = i; return on.includes(d.bones[d.skinIndex[v * 4 + k]]); };

/** Farbflecken: Dreiecke der Farbe `from` im Kasten `box` nehmen die Farbe `to` an (höchstens Inseln von `most` m²), mit `dots` auch deren Punktierung oder Schraffur. `drawn`: Töne gezeichneter Züge, sie bleiben. `to` trifft die ähnlichste Farbe der Datei, mit `exact` genau diese. `on`: nur, was an diesen Knochen hängt. `over`: auch gezeichnete Züge. `from: '*'` meint alle Farben außer denen in `keep` */
function recolour(d, { from, to, box, keep = [], most = Infinity, near = 14, dots = false, exact = false, on, over = false }, drawn = new Set()) {
  let done = 0; const place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), looks = d.looks.map((l) => ({ ...l })), T = d.lists.map((l) => Uint32Array.from(l)), tone = looks.map((l) => hex(l.c)), copy = new Map(), P = d.position, froms = [from].flat();
  const next = looks[tone.map((c, i) => [far(c, to), i]).sort((a, b) => a[0] - b[0])[0][1]], target = exact ? { ...next, c: linear(to) } : next, goal = hex(target.c), own = new Map();
  const hit = (c) => (over || !drawn.has(c)) && (from === '*' ? c !== goal && !keep.some((f) => far(c, f) <= near) : (!exact || c !== goal) && froms.some((f) => far(c, f) <= near));
  const twin = (l) => { let i = own.get(l); if (i === undefined) { own.set(l, (i = looks.length)); looks.push({ ...looks[l], c: target.c, metal: target.metal, glow: target.glow, noise: target.noise, tint: target.tint }); for (const k of ['metal', 'glow', 'noise', 'tint']) if (looks[i][k] === undefined) delete looks[i][k]; if (dots) { if (target.stipple) looks[i].stipple = true; else delete looks[i].stipple; } } return i; };
  const small = new Set(); if (most < Infinity) for (const g of islands(d)) if (g.area <= most) for (const t of g.tris) small.add([0, 1, 2].map((k) => d.lists[0][t * 3 + k]).join());
  const spots = small.size ? new Set([...small].flatMap((k) => k.split(',').map((v) => d.place[+v]))) : null;
  for (const l of T) for (let t = 0; t < l.length; t += 3) {
    const v = [l[t], l[t + 1], l[t + 2]], mid = [0, 1, 2].map((k) => (P[v[0] * 3 + k] + P[v[1] * 3 + k] + P[v[2] * 3 + k]) / 3); if (!hit(tone[d.look[v[0]]]) || !inBox(mid, box) || !holds(d, v[0], on)) continue;
    if (spots && !v.every((q) => spots.has(d.place[q]))) continue; done++;
    for (let k = 0; k < 3; k++) { const q = v[k]; let i = copy.get(q); if (i === undefined) { copy.set(q, (i = look.length)); place.push(d.place[q]); position.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); look.push(twin(d.look[q])); } l[t + k] = i; }
  }
  if (!done) return 0; const from4 = [...Array.from({ length: d.n }, (_, i) => i), ...copy.keys()], pick = (a, n) => { const o = new a.constructor(from4.length * n); from4.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: pick(d.shade, 1), thick: pick(d.thick, 1), normal: pick(d.normal, 3), skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), looks, lists: T, n: from4.length });
  return done;
}
/** Punktierung: Flächen des Hauttons `dotted` am Kopf, die beim Überdecken alter Züge ohne `dots` ihre Strichlage behielten, bekommen dieselbe Punktierung wie die Haut ringsum. Sonst stehen Kratzer an Mundwinkeln und Lidern */
function evenOut(d, { dotted: tones, box }) {
  const tone = d.looks.map((l) => hex(l.c)), P = d.position; let done = 0;
  for (const t of [tones].flat()) {
    const uses = new Map(); for (let v = 0; v < d.n; v++) { const l = d.look[v]; if (d.looks[l].stipple && tone[l] === t) uses.set(l, (uses.get(l) ?? 0) + 1); } if (!uses.size) throw new Error(`Keine punktierte Fläche in ${t}`);
    const like = d.looks[[...uses].sort((a, b) => b[1] - a[1])[0][0]], own = new Map(), looks = [...d.looks];
    for (let v = 0; v < d.n; v++) { const l = d.look[v]; if (tone[l] !== t || d.looks[l].stipple || !holds(d, v, ['head', 'jaw']) || !inBox([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], box)) continue; if (!own.has(l)) own.set(l, looks.push({ ...d.looks[l], stipple: true, noise: like.noise }) - 1); d.look[v] = own.get(l); done++; }
    d.looks = looks; tone.push(...[...own.values()].map(() => t));
  }
  return done;
}
/** Kleinteil: Alle Orte im Kasten (wahlweise nur der Farbe `tone` oder nur lose Teile bis `loose` Dreiecke) hängen danach an `to`: { Knochen: Anteil } */
function rebind(d, { box, tone, loose, to }) {
  const names = Object.keys(to); let done = 0; for (const n of names) if (!d.bones.includes(n)) throw new Error(`Knochen ${n} fehlt`);
  const spots = new Set(); if (loose) for (const T of d.lists) for (const t of pieces(d, T, loose, box).flat()) for (let k = 0; k < 3; k++) spots.add(d.place[T[t + k]]);
  if (!loose) for (let v = 0; v < d.n; v++) if (inBox([d.position[v * 3], d.position[v * 3 + 1], d.position[v * 3 + 2]], box) && (!tone || far(hex(d.looks[d.look[v]].c), tone) < 14)) spots.add(d.place[v]);
  for (let v = 0; v < d.n; v++) { if (!spots.has(d.place[v])) continue; for (let k = 0; k < 4; k++) { const id = names[k] ? d.bones.indexOf(names[k]) : 0, w = names[k] ? to[names[k]] : 0; if (Math.abs(d.skinWeight[v * 4 + k] - w) > 0.01 || (w && d.skinIndex[v * 4 + k] !== id)) done++; d.skinIndex[v * 4 + k] = id; d.skinWeight[v * 4 + k] = w; } }
  return done;
}

/** Schädel, Ohren und Geweih sind ein Stück: Vor der Linie `firm` (zwei Punkte [z, y], vom Nacken zur Kehle) hängt alles fest am Kopf, dahinter läuft es über `width` Meter in die Anteile des Halses aus.
 * Tripos Rigging verteilte den Schädel auf Hals und Kopf, dann drehte sich das Geweih gegen das Gesicht. Was kaum am Hals hängt (Rückenlast, Schultern), bleibt. `jaw`: Kieferanteile bleiben, sonst gehören auch sie dem Kopf */
function firmUp(d, { firm: [[z0, y0], [z1, y1]], width = 0.1, jaw = false }) {
  if (d.firm) return 0; d.firm = 1; // ein zweiter Lauf zöge den Übergang weiter in den Hals
  const len = Math.hypot(z1 - z0, y1 - y0), nz = (y0 - y1) / len, ny = (z1 - z0) / len, head = d.bones.indexOf('head'), jawAt = d.bones.indexOf('jaw'), near = new Set(['head', 'jaw', 'neck', 'neck2', 'chest'].map((b) => d.bones.indexOf(b)));
  const quad = d.bones.includes('neck2'), rise = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let done = 0;
  for (let v = 0; v < d.n; v++) {
    const f = rise(-width, 0, (d.position[v * 3 + 2] - z0) * nz + (d.position[v * 3 + 1] - y0) * ny); if (!f) continue;
    const share = new Map(); for (let k = 0; k < 4; k++) { const w = d.skinWeight[v * 4 + k]; if (w > 0) share.set(d.skinIndex[v * 4 + k], (share.get(d.skinIndex[v * 4 + k]) ?? 0) + w); }
    const held = [...share].reduce((sum, [b, w]) => sum + (b === head || b === jawAt || (quad && near.has(b) && d.bones[b] !== 'chest') ? w : 0), 0), g = f * rise(0.2, 0.5, held); if (!g) continue;
    const kept = jaw ? share.get(jawAt) ?? 0 : 0; for (const [b, w] of share) share.set(b, w * (1 - g)); share.set(head, (share.get(head) ?? 0) + g * (1 - kept)); if (kept) share.set(jawAt, share.get(jawAt) + g * kept);
    const best = [...share].filter(([, w]) => w > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((t, [, w]) => t + w, 0); let moved = 0; const old = new Map(); for (let k = 0; k < 4; k++) old.set(d.skinIndex[v * 4 + k], (old.get(d.skinIndex[v * 4 + k]) ?? 0) + d.skinWeight[v * 4 + k]);
    for (const [b, w] of best) moved = Math.max(moved, Math.abs(w / sum - (old.get(b) ?? 0))); if (moved < 0.01) continue;
    done++; for (let k = 0; k < 4; k++) { d.skinIndex[v * 4 + k] = best[k]?.[0] ?? 0; d.skinWeight[v * 4 + k] = best[k] ? best[k][1] / sum : 0; }
  }
  return done;
}

/** Ein Arm wird das Spiegelbild des anderen (`mirror` = die gute Seite): Stand der Unterarm der Vorlage schief zu den Knochen, hing die Hand zum Teil am Unterarm und griff am Stiel vorbei.
 * Netz, Anteile, Farben und Schraffur kommen von der guten Seite; alles jenseits der Schulter bleibt. */
function mirrorArm(d, { mirror: good }) {
  if (d.mirrored) return 0; d.mirrored = good; const bad = good === 'L' ? 'R' : 'L', arm = (s) => new Set(['arm', 'fore', 'hand'].map((b) => d.bones.indexOf(b + s))), mine = arm(good), gone = arm(bad);
  const main = Array.from({ length: d.n }, (_, v) => { let k = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i] > d.skinWeight[v * 4 + k]) k = i; return d.skinIndex[v * 4 + k]; }), all = (T, t, set) => [0, 1, 2].every((k) => set.has(main[T[t + k]]));
  const swap = d.bones.map((b) => { const m = b.replace(/([LR])$/, (s) => (s === 'L' ? 'R' : 'L')), i = d.bones.indexOf(m); return i < 0 ? d.bones.indexOf(b) : i; }), chart = new Map(), look = new Map(), at = new Map(), twin = new Map(), from = [], flip = (a) => [-a[0], a[1], a[2]];
  let next = d.place.reduce((m, q) => Math.max(m, q), 0) + 1; const charts = [...d.charts], looks = [...d.looks], place = Array.from(d.place), position = Array.from(d.position), lookOf = Array.from(d.look);
  const chartOf = (i) => { if (!chart.has(i)) { const c = d.charts[i]; chart.set(i, charts.push({ ...c, o: flip(c.o), x: flip(c.x), y: flip(c.y), z: flip(c.z) }) - 1); } return chart.get(i); };
  const toneOf = (i) => { if (!look.has(i)) look.set(i, looks.push({ ...d.looks[i], chart: chartOf(d.looks[i].chart) }) - 1); return look.get(i); };
  const copy = (v) => { if (!twin.has(v)) { const q = d.place[v]; if (!at.has(q)) at.set(q, next++); twin.set(v, place.push(at.get(q)) - 1); position.push(...flip([0, 1, 2].map((k) => d.position[v * 3 + k]))); lookOf.push(toneOf(d.look[v])); from.push(v); } return twin.get(v); };
  let done = 0; d.lists = d.lists.map((T) => { const out = []; for (let t = 0; t < T.length; t += 3) { if (all(T, t, gone)) { done++; continue; } out.push(T[t], T[t + 1], T[t + 2]); } for (let t = 0; t < T.length; t += 3) if (all(T, t, mine)) out.push(copy(T[t]), copy(T[t + 2]), copy(T[t + 1])); return Uint32Array.from(out); });
  const grow = (a, n, turn = (x) => x) => { const o = new a.constructor((d.n + from.length) * n); o.set(a); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[(d.n + i) * n + k] = turn(a[v * n + k], k); }); return o; };
  if (d.hands?.[good]) d.hands = { ...d.hands, [bad]: d.hands[good] };
  // Auch die Griffmitte der guten Faust gilt gespiegelt
  const { bones, pos } = d.fit, grip = bones.indexOf('wpn' + good); if (grip >= 0) { let i = bones.indexOf('wpn' + bad); if (i < 0) i = bones.push('wpn' + bad) - 1; flip(pos.slice(grip * 3, grip * 3 + 3)).forEach((x, k) => { pos[i * 3 + k] = x; }); }
  Object.assign(d, { charts, looks, shade: grow(d.shade, 1), thick: grow(d.thick, 1), normal: grow(d.normal, 3, (x, k) => (k ? x : -x)), skinIndex: grow(d.skinIndex, 4, (b) => swap[b]), skinWeight: grow(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(lookOf), n: d.n + from.length });
  return done;
}

/** Futter (`tone`) hängt an denselben Knochen wie der Stoff darüber (Farbe `follow`): Jeder Ort übernimmt die Anteile der nächsten Stelle im Außenstoff, sonst stößt das Futter in der Bewegung hindurch. `gap`: so weit liegt es mindestens unter dem Stoff (m) */
function lineUp(d, { follow, tone, box, gap = 0 }, round = 0) {
  const P = d.position, is = (v, c) => far(hex(d.looks[d.look[v]].c), c) < 14, T = d.lists[0], outer = [], at = (v) => new Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
  for (let t = 0; t < T.length; t += 3) { const v = [T[t], T[t + 1], T[t + 2]]; if (is(v[0], follow) && v.some((i) => inBox([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], box))) outer.push([v, new Triangle(...v.map(at))]); }
  const shell = new Set(outer.flatMap(([v]) => v.map((i) => d.place[i]))), next = new Map(), p = new Vector3(), q = new Vector3(), share = new Vector3(), side = new Vector3(), moved = new Map(); let done = 0;
  for (let v = 0; v < d.n; v++) {
    const id = d.place[v]; if (next.has(id) || shell.has(id) || !is(v, tone) || !inBox([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], box)) continue; p.copy(at(v)); let near = Infinity, best = null;
    for (const o of outer) { o[1].closestPointToPoint(p, q); const l = q.distanceToSquared(p); if (l < near) { near = l; best = o; o[1].getBarycoord(q, share); } }
    if (!best) continue; const sum = new Map(); best[1].closestPointToPoint(p, q); best[1].getBarycoord(q, share);
    if (gap) { best[1].getNormal(side); const deep = -p.clone().sub(q).dot(side); if (deep < gap - 0.004) moved.set(id, p.clone().addScaledVector(side, deep - gap)); }
    best[0].forEach((i, k) => { for (let j = 0; j < 4; j++) { const w = d.skinWeight[i * 4 + j] * [share.x, share.y, share.z][k]; if (w > 0) sum.set(d.skinIndex[i * 4 + j], (sum.get(d.skinIndex[i * 4 + j]) ?? 0) + w); } });
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((n, [, w]) => n + w, 0) || 1; next.set(id, top.map(([b, w]) => [b, w / all]));
  }
  for (let v = 0; v < d.n; v++) { const at = moved.get(d.place[v]); if (at) { done++; d.position[v * 3] = at.x; d.position[v * 3 + 1] = at.y; d.position[v * 3 + 2] = at.z; } }
  for (let v = 0; v < d.n; v++) { const to = next.get(d.place[v]); if (!to) continue; const was = new Map(); for (let k = 0; k < 4; k++) if (d.skinWeight[v * 4 + k] > 0) was.set(d.skinIndex[v * 4 + k], d.skinWeight[v * 4 + k]); if (to.reduce((n, [b, w]) => n + Math.abs(w - (was.get(b) ?? 0)), 0) < 0.04) continue; done++; for (let k = 0; k < 4; k++) { d.skinIndex[v * 4 + k] = to[k]?.[0] ?? 0; d.skinWeight[v * 4 + k] = to[k]?.[1] ?? 0; } }
  return done && round < 6 ? done + lineUp(d, { follow, tone, box, gap }, round + 1) : done; // Wer weicht, liegt danach manchmal unter einem anderen Stück Stoff
}

/** Offene Schnittkanten (`fill`, im Kasten `box`): Jeder Rand wird in jeder Netzstufe zu einer Fläche geschlossen, in der Farbe seiner Nachbarn oder in `tone`. `on`: nur die Punkte des Rands an diesen Knochen, wo ein Riss zwei Teile trennt */
function fill(d, { box, tone, most = Infinity, on }) {
  let done = 0; const at = new Map(), place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), from = Array.from({ length: d.n }, (_, i) => i), key = (q, l) => `${q},${l}`;
  for (let v = 0; v < d.n; v++) at.set(key(place[v], look[v]), v);
  const spot = new Map(); for (let v = 0; v < d.n; v++) spot.set(place[v], v);
  const P = (q) => new Vector3().fromArray(position, spot.get(q) * 3), corner = (q, l) => { let v = at.get(key(q, l)); if (v === undefined) { v = place.length; at.set(key(q, l), v); const o = spot.get(q); place.push(q); position.push(...position.slice(o * 3, o * 3 + 3)); look.push(l); from.push(o); } return v; };
  const lists = d.lists.map((list) => {
    const T = Array.from(list), edge = new Map(); for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) edge.set(key(place[T[t + k]], place[T[t + ((k + 1) % 3)]]), look[T[t]]);
    const next = new Map(); for (const [e, l] of edge) { const [a, b] = e.split(',').map(Number); if (a !== b && !edge.has(key(b, a))) { if (!next.has(b)) next.set(b, []); next.get(b).push([a, l]); } }
    for (const start of [...next.keys()]) while (next.get(start)?.length) { // gegen den Umlauf der Nachbarn, damit die neue Fläche nach außen zeigt
      const ring = [], seen = new Map(), beside = new Map(); let q = start;
      const close = (rim) => { // ein Rand, der sich selbst berührt, zerfällt in einfache Ringe
        const loop = on ? rim.filter((r) => holds(d, from[spot.get(r)], on)) : rim; if (loop.length < 3) return; const pts = loop.map(P), mid = pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length), len = pts.reduce((s, p, i) => s + p.distanceTo(pts[(i + 1) % pts.length]), 0); if (len > most || !inBox(mid.toArray(), box)) return;
        const n = new Vector3(); pts.forEach((p, i) => { const r = pts[(i + 1) % pts.length]; n.add(new Vector3().crossVectors(p.clone().sub(mid), r.clone().sub(mid))); }); if (n.length() < 1e-9) n.set(0, 1, 0); n.normalize();
        const u = new Vector3(Math.abs(n.x) > 0.9 ? 0 : 1, Math.abs(n.x) > 0.9 ? 1 : 0, 0).cross(n).normalize(), w = new Vector3().crossVectors(n, u);
        const own = tone === undefined ? -1 : d.looks.map((x, i) => [far(hex(x.c), tone), i]).sort((a, b) => a[0] - b[0])[0][1];
        for (const f of ShapeUtils.triangulateShape(pts.map((p) => new Vector2(p.dot(u), p.dot(w))), [])) { const g = new Vector3().crossVectors(pts[f[1]].clone().sub(pts[f[0]]), pts[f[2]].clone().sub(pts[f[0]])); const c = f.map((i) => beside.get(loop[i]) ?? look[spot.get(loop[i])]), l = own >= 0 ? own : c[1] === c[2] ? c[1] : c[0]; const side = g.dot(n) < 0 ? [f[0], f[2], f[1]] : f; T.push(...side.map((i) => corner(loop[i], l))); done++; }
      };
      for (;;) { if (seen.has(q)) { const i = seen.get(q); close(ring.slice(i)); for (const r of ring.splice(i)) seen.delete(r); } const out = next.get(q); if (!out?.length) break; seen.set(q, ring.length); ring.push(q); const [to, l] = out.pop(); beside.set(q, l); q = to; }
    }
    return Uint32Array.from(T);
  });
  if (!done) return 0; const pick = (a, n) => { const o = new a.constructor(from.length * n); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: pick(d.shade, 1), thick: pick(d.thick, 1), normal: pick(d.normal, 3), skinIndex: pick(d.skinIndex, 4), skinWeight: pick(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), lists, n: from.length });
  return done;
}

/** Mit `on` lässt jede Füllung kleinere Ränder übrig: wiederholen, bis nichts mehr offen ist */
function fillUp(d, f) { let all = 0, n = 0; for (let i = 0; i < (f.on ? 8 : 1) && (n = fill(d, f)); i++) all += n; return all; }
/** Zusammenhängende Teile einer Netzstufe mit höchstens `most` Dreiecken und der Mitte im Kasten: Liste ihrer Dreiecke */
function pieces(d, T, most, box) {
  const up = new Map(), root = (i) => { while (up.has(i)) i = up.get(i); return i; }, parts = new Map();
  for (let t = 0; t < T.length; t += 3) for (let k = 1; k < 3; k++) { const a = root(d.place[T[t]]), b = root(d.place[T[t + k]]); if (a !== b) up.set(a, b); }
  for (let t = 0; t < T.length; t += 3) { const r = root(d.place[T[t]]); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(t); }
  return [...parts.values()].filter((tris) => tris.length <= most && inBox([0, 1, 2].map((k) => tris.reduce((s, t) => s + d.position[T[t] * 3 + k], 0) / tris.length), box));
}
/** Lose Splitter (`drop` = höchste Zahl der Dreiecke), deren Mitte im Kasten liegt, fallen in allen Netzstufen weg */
function drop(d, { drop: most, box }) {
  let done = 0;
  d.lists = d.lists.map((T) => { const gone = new Set(pieces(d, T, most, box).flat()); done += gone.size; return T.filter((_, i) => !gone.has(i - (i % 3))); });
  return done;
}

/** Schwebende Splitter: Teile bis `most` Dreiecke, deren Punkte mindestens `stray` m von jeder anderen Fläche entfernt sind, fallen in allen Netzstufen weg. Füße unter langen Röcken bleiben */
function strays(d, { stray: gap, most = 20 }) {
  let done = 0; const P = d.position, at = (v) => new Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), q = new Vector3(), ids = new Map(), weld = Array.from({ length: d.n }, (_, v) => { const k = [0, 1, 2].map((c) => Math.round(P[v * 3 + c] * 2000)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); });
  d.lists = d.lists.map((T) => {
    const up = new Map(), root = (i) => { while (up.has(i)) i = up.get(i); return i; }, parts = new Map(); for (let t = 0; t < T.length; t += 3) for (let k = 1; k < 3; k++) { const a = root(weld[T[t]]), b = root(weld[T[t + k]]); if (a !== b) up.set(a, b); }
    for (let t = 0; t < T.length; t += 3) { const r = root(weld[T[t]]); if (!parts.has(r)) parts.set(r, []); parts.get(r).push(t); }
    const gone = new Set(), small = [...parts].filter(([, l]) => l.length <= most && !/^(foot|toe|x_)/.test(d.bones?.[d.skinIndex[T[l[0]] * 4]] ?? '')); if (!small.length) return T; const all = [...parts].flatMap(([r, l]) => l.map((t) => [r, new Triangle(at(T[t]), at(T[t + 1]), at(T[t + 2]))]));
    for (const [r, l] of small) { const own = l.flatMap((t) => [T[t], T[t + 1], T[t + 2]]).map(at); if (all.some(([o, tri]) => o !== r && own.some((v) => { tri.closestPointToPoint(v, q); return q.distanceTo(v) < gap; }))) continue; for (const t of l) gone.add(t); }
    done += gone.size; return T.filter((_, i) => !gone.has(i - (i % 3)));
  });
  return done;
}
/** Fernstufe ohne Beine (`footing` = höchste Zahl der Dreiecke): Beim Ausdünnen blieben unter Rock und Mantel nur Reste der Waden, die Figur stand auf nichts. Schienbeine und Füße kommen aus der mittleren Stufe, bei Bedarf vereinfacht. Merker `footed` im Kopf der Datei */
async function footUp(d, { footing: most }) {
  if (d.footed) return 0; d.footed = 1; await MeshoptSimplifier.ready; const low = new Set(d.bones.flatMap((b, i) => (/^(shin|foot|toe)[LR]$/.test(b) ? [i] : []))), main = (v) => { let k = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i] > d.skinWeight[v * 4 + k]) k = i; return d.skinIndex[v * 4 + k]; };
  const count = (T, t) => [0, 1, 2].reduce((n, k) => n + (low.has(main(T[t + k])) ? 1 : 0), 0), part = (T, keep) => { const out = []; for (let t = 0; t < T.length; t += 3) if (keep(count(T, t))) out.push(T[t], T[t + 1], T[t + 2]); return out; };
  let legs = part(d.lists[1], (n) => n >= 2); if (legs.length > most * 3) { const extra = new Float32Array(d.n * 3); for (let v = 0; v < d.n; v++) extra.set(d.looks[d.look[v]].c, v * 3); [legs] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(legs), Float32Array.from(d.position), 3, extra, 3, [0.5, 0.5, 0.5], null, most * 3, 0.2, ['ErrorAbsolute', 'Permissive']); }
  d.lists[2] = Uint32Array.from([...part(d.lists[2], (n) => n < 3), ...legs]); return legs.length / 3;
}
/** Doppelt belegte Flächen im Kasten (`single`: vorn und hinten dieselben drei Orte) behalten nur die Seite, die nach vorn (+z) blickt. Die Kehrseite bekäme sonst eine eigene Tuschehülle, und die liegt schwarz vor der Vorderseite */
function single(d, { box }) {
  const P = d.position; let done = 0;
  d.lists = d.lists.map((T) => {
    const seen = new Map(), key = (t) => [0, 1, 2].map((k) => d.place[T[t + k]]).sort((a, b) => a - b).join(), ahead = (t) => { const [a, b, c] = [0, 1, 2].map((k) => T[t + k] * 3); return (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]) > 0; };
    for (let t = 0; t < T.length; t += 3) if (ahead(t)) seen.set(key(t), t);
    const keep = []; for (let t = 0; t < T.length; t += 3) { const mid = [0, 1, 2].map((k) => (P[T[t] * 3 + k] + P[T[t + 1] * 3 + k] + P[T[t + 2] * 3 + k]) / 3); if (!ahead(t) && inBox(mid, box) && seen.has(key(t))) done++; else keep.push(T[t], T[t + 1], T[t + 2]); }
    return Uint32Array.from(keep);
  });
  return done;
}
/** Reste, die an einem größeren Stück hängen (alter Kinnrand unter einem gezeichneten Kopf): jedes Dreieck, dessen Mitte im Kasten liegt, fällt weg */
/** … `any`: auch Dreiecke, die nur mit einer Ecke in den Kasten ragen, sonst zählt ihre Mitte */
function cutOut(d, { box, any = false }) {
  let done = 0; const P = d.position;
  d.lists = d.lists.map((T) => T.filter((_, i, all) => { const t = i - (i % 3), at = (v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], ends = [at(all[t]), at(all[t + 1]), at(all[t + 2])], gone = any ? ends.some((p) => inBox(p, box)) : inBox([0, 1, 2].map((k) => (ends[0][k] + ends[1][k] + ends[2][k]) / 3), box); if (gone) done++; return !gone; }));
  return done / 3;
}

/** Überstand an einer Hülse um die Hochachse (Beinschutz, Ärmel): Orte im Kasten rücken bis auf den Halbmesser `shorten` heran, mit `on` nur, was an diesen Knochen hängt */
function shorten(d, { shorten: r, box, on }) {
  let done = 0; const P = d.position;
  for (let v = 0; v < d.n; v++) { const i = v * 3, l = Math.hypot(P[i], P[i + 2]); if (l <= r + 0.001 || !inBox([P[i], P[i + 1], P[i + 2]], box) || !holds(d, v, on)) continue; P[i] *= r / l; P[i + 2] *= r / l; done++; }
  return done;
}

/** Aufgezeichnete Züge der Farbe `cling`, die über einer gewölbten Stelle abstehen, legen sich auf die Haut dahinter: 1 mm darüber. `outward` [Mitte, von, bis] in x: Erst ab `bis` ganz, bis `von` bleibt der Zug, wie er ist */
function cling(d, { cling: tone, box, outward }) {
  const P = d.position, T = d.lists[0], own = d.looks.map((l) => hex(l.c) === tone); let done = 0;
  const skin = (x, y) => { let best = -Infinity; for (let t = 0; t < T.length; t += 3) { if (own[d.look[T[t]]]) continue; const [a, b, c] = [0, 1, 2].map((k) => T[t + k] * 3), u = P[b] - P[a], v = P[c] - P[a], p = P[b + 1] - P[a + 1], q = P[c + 1] - P[a + 1], det = u * q - v * p; if (Math.abs(det) < 1e-12) continue; const dx = x - P[a], dy = y - P[a + 1], s = (dx * q - v * dy) / det, r = (u * dy - dx * p) / det; if (s < 0 || r < 0 || s + r > 1) continue; best = Math.max(best, P[a + 2] + s * (P[b + 2] - P[a + 2]) + r * (P[c + 2] - P[a + 2])); } return best; };
  for (let v = 0; v < d.n; v++) { const i = v * 3; if (!own[d.look[v]] || !inBox([P[i], P[i + 1], P[i + 2]], box)) continue; const z = skin(P[i], P[i + 1]); const share = outward ? Math.min(1, Math.max(0, (Math.abs(P[i] - outward[0]) - outward[1]) / (outward[2] - outward[1]))) : 1, most = share ? 0.0075 - 0.0065 * share : Infinity; if (z > -Infinity && P[i + 2] - z > most + 0.0008) { if (process.env.LAGE) console.log(`    ${tone}: ${((P[i + 2] - z) * 1000).toFixed(1)} mm über der Haut bei ${P[i].toFixed(3)} ${P[i + 1].toFixed(3)}`); P[i + 2] = z + most; done++; } }
  return done;
}
/** Glied unter weitem Stoff verschlanken: Orte im Kasten, die an `on` hängen, rücken auf den Anteil `thin` ihres Abstands zur Achse von Gelenk `on[0]` zu `on[1]` heran, zu den Enden des Kastens in y läuft es aus. Merker `thinned` im Kopf der Datei */
function slender(d, { thin, box, on, tone }) {
  const mark = JSON.stringify([on, box]); if (d.thinned?.includes(mark)) return 0; d.thinned = [...(d.thinned ?? []), mark]; const at = (b) => new Vector3().fromArray(d.rest, d.bones.indexOf(b) * 3), A = at(on[0]), B = at(on[1]).sub(A), L = B.lengthSq(), P = d.position, p = new Vector3(); let done = 0; const [lo, hi] = box[1];
  for (let v = 0; v < d.n; v++) { p.fromArray(P, v * 3); if (!inBox([p.x, p.y, p.z], box) || !holds(d, v, on) || (tone && far(hex(d.looks[d.look[v]].c), tone) > 14)) continue; const foot = A.clone().addScaledVector(B, p.clone().sub(A).dot(B) / L), k = Math.min(1, (p.y - lo) / 0.05, (hi - p.y) / 0.05); foot.lerp(p, 1 - (1 - thin) * k).toArray(P, v * 3); done++; }
  return done;
}
/** Stück der Vorlage, das durch gezeichnete Kleidung des Bauplans stößt: Orte im Kasten rücken um `shift` [x, y, z] (m), zum Rand des Kastens läuft es über `fade` aus. Merker `shifted` im Kopf der Datei */
function shiftBy(d, { shift, box, fade = 0.03, on, tone }) {
  const mark = JSON.stringify([shift, box]); if (d.shifted?.includes(mark)) return 0; d.shifted = [...(d.shifted ?? []), mark]; const P = d.position; let done = 0;
  for (let v = 0; v < d.n; v++) { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; if (!inBox(p, box) || !holds(d, v, on) || (tone && far(hex(d.looks[d.look[v]].c), tone) > 14)) continue; const k = Math.min(1, ...box.map(([lo, hi], a) => Math.min(p[a] - lo, hi - p[a]) / fade)); if (k <= 0) continue; for (let a = 0; a < 3; a++) P[v * 3 + a] += shift[a] * k; done++; }
  return done;
}
/** Ansatz eines Flügels aus Einzelteilen: Was im Kasten an `root` hängt, bekommt nach seinem Abstand von der Mitte (|x| von `span[0]` bis `span[1]`) gleitend die Anteile von `root[0]` (Leib) zu `root[1]` (Flügel). Ein Feld für alle Teile: Nichts reißt ab, nichts steht starr heraus */
function joint(d, { root, span: [x0, x1], box }) {
  const [a, b] = root.map((n) => d.bones.indexOf(n)), P = d.position; let done = 0;
  for (let v = 0; v < d.n; v++) { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; if (!inBox(p, box) || !holds(d, v, [...root, 'spine'])) continue; const u = Math.min(1, Math.max(0, (Math.abs(p[0]) - x0) / (x1 - x0))), t = u * u * (3 - 2 * u); if (!t && holds(d, v, [root[0], 'spine'])) continue;
    const was = [0, 1, 2, 3].reduce((n, k) => n + (d.skinIndex[v * 4 + k] === b ? d.skinWeight[v * 4 + k] : 0), 0); if (Math.abs(was - t) < 0.01) continue; done++; [[a, 1 - t], [b, t], [0, 0], [0, 0]].forEach(([i, w], k) => { d.skinIndex[v * 4 + k] = i; d.skinWeight[v * 4 + k] = w; }); }
  return done;
}
/** Knubbel am Rücken: Orte im Kasten rücken in der Tiefe bis `flat` heran */
function flatten(d, { flat, box }) {
  let done = 0; const P = d.position; for (let v = 0; v < d.n; v++) { const i = v * 3; if (P[i + 2] < flat - 0.001 && inBox([P[i], P[i + 1], P[i + 2]], box)) { P[i + 2] = flat; done++; } }
  return done;
}
/** Eingebackene Schatten alter Züge (Mundspalte): Punkte im Kasten werden mindestens so hell wie `clear` (0..255, freie Haut etwa 180) */
function clearUp(d, { clear, box }) {
  let done = 0; const P = d.position; for (let v = 0; v < d.n; v++) if (d.shade[v] < clear && inBox([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], box)) { d.shade[v] = clear; done++; }
  return done;
}
/** Zerknitterte Stelle glätten: Orte im Kasten rücken `ease` Mal zur Mitte ihrer Nachbarn, Knochengewichte ebenso; zum Rand des Kastens läuft es aus. Ein zweiter Lauf ändert nichts mehr (Merker `eased` im Kopf der Datei) */
function ease(d, { ease: rounds, box }) {
  const mark = JSON.stringify(box); if (d.eased?.includes(mark)) return 0; d.eased = [...(d.eased ?? []), mark];
  const at = new Map(), weights = new Map(), next = new Map(), P = d.position, T = d.lists[0];
  for (let v = 0; v < d.n; v++) { const q = d.place[v]; if (at.has(q)) continue; at.set(q, [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]); const w = new Map(); for (let k = 0; k < 4; k++) if (d.skinWeight[v * 4 + k]) w.set(d.skinIndex[v * 4 + k], (w.get(d.skinIndex[v * 4 + k]) ?? 0) + d.skinWeight[v * 4 + k]); weights.set(q, w); }
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = d.place[T[t + k]], b = d.place[T[t + ((k + 1) % 3)]]; for (const [x, y] of [[a, b], [b, a]]) { if (!next.has(x)) next.set(x, new Set()); next.get(x).add(y); } }
  const inner = [...at.keys()].filter((q) => next.has(q) && inBox(at.get(q), box)), pull = new Map(inner.map((q) => { const p = at.get(q); return [q, 0.6 * Math.min(1, ...box.map(([lo, hi], k) => Math.min(p[k] - lo, hi - p[k]) / 0.03))]; }));
  for (let i = 0; i < rounds; i++) {
    const moved = inner.map((q) => { const near = [...next.get(q)], f = pull.get(q), p = at.get(q), w = new Map([...weights.get(q)].map(([b, x]) => [b, x * (1 - f)])); for (const r of near) for (const [b, x] of weights.get(r)) w.set(b, (w.get(b) ?? 0) + (x * f) / near.length); return [q, p.map((x, k) => x * (1 - f) + (near.reduce((s, r) => s + at.get(r)[k], 0) / near.length) * f), w]; });
    for (const [q, p, w] of moved) { at.set(q, p); weights.set(q, w); }
  }
  for (let v = 0; v < d.n; v++) { const q = d.place[v]; if (!pull.has(q)) continue; P.set(at.get(q), v * 3); const top = [...weights.get(q)].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, [, x]) => s + x, 0); for (let k = 0; k < 4; k++) { d.skinIndex[v * 4 + k] = top[k]?.[0] ?? 0; d.skinWeight[v * 4 + k] = (top[k]?.[1] ?? 0) / sum; } }
  return inner.length;
}
/**
 * Knopfauge der Vorlage einebnen: Orte in der Ellipse `level` [x, y, Halbmesser x, y] nehmen die Tiefe an, die der Umring vorgibt, plus eine sanfte Wölbung `dome`. Was mehr als `most` davor liegt (Nase, Braue), bleibt; vom Umring zählt, was höchstens `rim` von seiner Mitte abweicht (Brillenrand).
 * Ein zweiter Lauf ändert nichts mehr (Merker `eased`).
 */
function level(d, { level: [cx, cy, rx, ry], dome = 0.002, most = 0.014, rim = most }) {
  const mark = `level ${[cx, cy, rx, ry].join()}`; if (d.eased?.includes(mark)) return 0; d.eased = [...(d.eased ?? []), mark];
  const P = d.position, T = d.lists[0], front = (x, y) => {
    let best = -Infinity; for (let t = 0; t < T.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => T[t + k] * 3), D = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(D) < 1e-12) continue;
      const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / D, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / D; if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) best = Math.max(best, u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
    }
    return best;
  };
  const all = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).map((a) => [cx + Math.cos(a) * rx * 1.12, cy + Math.sin(a) * ry * 1.12]).map(([x, y]) => [x, y, front(x, y)]).filter((q) => q[2] > -Infinity), mid = all.map((q) => q[2]).sort((a, b) => a - b)[all.length >> 1], ring = all.filter((q) => Math.abs(q[2] - mid) < rim);
  let done = 0;
  for (let v = 0; v < d.n; v++) {
    const [x, y, z] = [0, 1, 2].map((k) => P[v * 3 + k]), rho = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (rho >= 1) continue;
    let sum = 0, part = 0; for (const [a, b, c] of ring) { const w = 1 / (((x - a) / rx) ** 2 + ((y - b) / ry) ** 2); sum += w * c; part += w; } const to = sum / part + dome * (1 - rho); if (z - to > most || to - z > 0.03) continue; P[v * 3 + 2] = to; done++;
  }
  return done;
}
/** Platz für Gesichtszüge: nimmt dem feinsten Netz außerhalb des Kastens `spare` (Kopf) `slim` Dreiecke, zuerst, wo es am ebensten ist. Merker `slimmed` im Kopf der Datei */
async function slim(d, { slim: less, spare }) {
  if (d.slimmed) return 0; await MeshoptSimplifier.ready; const T = d.lists[0], P = d.position, own = [], body = [];
  for (let t = 0; t < T.length; t += 3) { const v = [T[t], T[t + 1], T[t + 2]]; (inBox([0, 1, 2].map((k) => v.reduce((s, q) => s + P[q * 3 + k], 0) / 3), spare) ? own : body).push(...v); }
  const width = 6, extra = new Float32Array(d.n * width); for (let v = 0; v < d.n; v++) { extra.set(d.normal.subarray(v * 3, v * 3 + 3), v * width); extra.set(d.looks[d.look[v]].c, v * width + 3); }
  const [out, error] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(body), P, 3, extra, width, [0.3, 0.3, 0.3, 0.4, 0.4, 0.4], null, body.length - less * 3, 10, ['ErrorAbsolute', 'LockBorder']);
  d.lists[0] = Uint32Array.from([...own, ...out]); d.slimmed = true; const done = (body.length - out.length) / 3; console.log(`    Körper ${body.length / 3} → ${out.length / 3} Dreiecke, Abweichung ${(error * 1000).toFixed(1)} mm`); return done;
}
/** Die Haut selbst ruht: Mimikknochen, die ihr beim Umwandeln zufielen, gehen an den Kopf. Augen und Mund aus `draw` bewegen sich darüber. */
function still(d) { const head = d.bones.indexOf('head'); d.skinIndex.forEach((b, i) => { if (/^x_(lid|gaze|squint|mouth|jaw|teeth|brow)/.test(d.bones[b])) d.skinIndex[i] = head; });
  for (let v = 0; v < d.n; v++) for (let k = 1; k < 4; k++) for (let j = 0; j < k; j++) if (d.skinWeight[v * 4 + k] && d.skinIndex[v * 4 + k] === d.skinIndex[v * 4 + j]) { d.skinWeight[v * 4 + j] += d.skinWeight[v * 4 + k]; d.skinWeight[v * 4 + k] = 0; } // mehrfach genannter Kopf: ein Eintrag genügt
}
/**
 * Gesichtszüge als saubere Flächen: Jede Fläche aus `draw` ({ pts, tone, lift, glow, group }, Vieleck in x/y des Modells) legt sich von vorn auf das Netz der feinsten Stufe, `lift` Meter davor, und hängt am Knochen `bone`.
 * Alle lebendigen Züge einer Figur gehören in ein `draw`: Ein zweites löste die Mimikknochen des ersten wieder.
 * `hug` (0..1): Augen- und Mundwinkel schmiegen sich an die Haut, statt als ebene Scheibe über Schläfe, Nasenwurzel und Wange zu stehen: im Halbprofil am abgewandten Auge zu sehen.
 * `tight` (je Fläche): folgt Punkt für Punkt der Haut statt ihrer geglätteten Rundung, für lange Bänder über die Schläfe (Brauen). Dazu `rows` mit genug Spalten.
 * `flush`: Die Haut weicht auch bei kleinen Buckeln, damit nichts seitlich absteht.
 * Sie kommt in alle Netzstufen (`fine`: nicht in die fernste); was schon gezeichnet ist, bleibt. `rows`: Band aus mehreren Linien statt eines Vielecks. `live`: gleitet bei Mimik über das Gesicht. `bind` nennt je Punkt die Anteile weiterer Knochen, abhängig von der Kopfhöhe des Skeletts.
 */
function draw(d, { draw: shapes, bone = 'head', deep = 0.012, rise = 0.0105, flush = false, hug = 0 }, skeleton) {
  const P = d.position, spans = [0, 1].map((k) => { const all = shapes.flatMap((s) => (s.pts ?? s.rows.flat()).map((p) => p[k])); return [Math.min(...all) - 0.1, Math.max(...all) + 0.1]; });
  /** nur Dreiecke in der Nähe der Züge, der Rest kann keinen Punkt darunter stellen */ const near = d.lists[0].filter((_, i, T) => spans.every(([lo, hi], k) => { const q = [0, 1, 2].map((c) => P[T[i - (i % 3) + c] * 3 + k]); return Math.min(...q) < hi && Math.max(...q) > lo; })); if (!d.bones.includes(bone)) throw new Error(`Knochen ${bone} fehlt`);
  // Dreiecke nach Feldern von 5 mm in x/y; beim Zeichnen ändert sich nur die Tiefe, darum gilt die Einteilung bis zuletzt
  const CELL = 0.005, cells = new Map(), field = (v) => Math.floor(v / CELL);
  for (let t = 0; t < near.length; t += 3) {
    const [x0, x1, y0, y1] = [0, 1].flatMap((k) => { const v = [0, 1, 2].map((c) => P[near[t + c] * 3 + k]); return [field(Math.min(...v) - 1e-5), field(Math.max(...v) + 1e-5)]; });
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = i * 100003 + j, c = cells.get(k); if (c) c.push(t); else cells.set(k, [t]); }
  }
  const frontAt = (x, y) => { // vorderster Punkt des Netzes und die Ecken seines Dreiecks
    let best = -Infinity, at = [];
    for (const t of cells.get(field(x) * 100003 + field(y)) ?? []) {
      const [a, b, c] = [0, 1, 2].map((k) => near[t + k] * 3), D = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(D) < 1e-12) continue;
      const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / D, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / D;
      if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) { const z = u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]; if (z > best) { best = z; at = [[a / 3, u], [b / 3, v], [c / 3, 1 - u - v]]; } }
    }
    return { z: best, at };
  }, front = (x, y, loose) => { const { z } = frontAt(x, y); if (z === -Infinity && !loose) throw new Error(`Kein Netz hinter ${x} ${y}`); return z; };
  /** Lebendige Augen und Lippen sitzen in der Haut: Buckel der Haut, die unter ihnen über die Grundfläche ragen, weichen bis `deep` zurück, statt die Augen vor das Gesicht zu heben */
  const carve = (spots) => {
    const twins = new Map(), sunk = new Map(); d.place.forEach((q, v) => { if (!twins.has(q)) twins.set(q, []); twins.get(q).push(v); });
    for (let round = 0; round < 60; round++) {
      const push = new Map(); for (const [x, y, z] of spots) { const hit = frontAt(x, y), over = hit.z - z; if (over < 0.0001) continue; const sum = hit.at.reduce((s, [, w]) => s + w * w, 0); for (const [v, w] of hit.at) { const q = d.place[v]; push.set(q, Math.max(push.get(q) ?? 0, (over * w) / sum)); } }
      if (!push.size) return; for (const [q, by] of push) { const old = sunk.get(q) ?? 0, now = Math.min(deep, old + by); sunk.set(q, now); for (const v of twins.get(q)) P[v * 3 + 2] -= now - old; }
    }
  };
  /** So weit (m) über der Mitte eines Zugs gehört die Haut nicht mehr zu seinem Grund */ const APART = 0.03;
  // Je Gruppe (Auge, Mund) eine glatte Grundfläche zweiter Ordnung (`plane`: eben), die alle Buckel des Netzes darunter knapp überragt: So schneiden sich die Lagen nicht
  const smooth = (points, plane, inside, steep) => {
    const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, base = (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; return plane ? [1, u, v] : [1, u, v, u * u, u * v, v * v]; }, m = plane ? 3 : 6;
    const grid = []; for (let i = 0; i <= 60; i++) for (let j = 0; j <= 30; j++) { const x = x0 + ((x1 - x0) * i) / 60, y = y0 + ((y1 - y0) * j) / 30; if (!inside || inside(x, y)) grid.push([base(x, y), front(x, y), x, y]); }
    if (inside) { // Nase, Braue oder Schnurrbart, die weit über der Augenhöhle stehen, verdecken den Zug: Er darf sich nicht nach ihnen richten
      const mid = grid.map(([, z]) => z).sort((a, b) => a - b)[grid.length >> 1]; grid.splice(0, grid.length, ...grid.filter(([, z]) => z < mid + APART)); }
    const A = Array.from({ length: m }, (_, r) => Array.from({ length: m + 1 }, (_, c) => grid.reduce((n, [b, z]) => n + b[r] * (c < m ? b[c] : z), 0)));
    for (let i = 0; i < m; i++) { let top = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[top][i])) top = r; [A[i], A[top]] = [A[top], A[i]]; for (let r = 0; r < m; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c]; } }
    const k = A.map((row, i) => row[m] / row[i]); if (steep !== undefined) { k[2] = Math.max(k[2], -steep * ry); k[5] = Math.min(k[5], 0); } const at = (x, y) => base(x, y).reduce((n, b, i) => n + b * k[i], 0); const rise = inside ? Math.min(flush ? 0 : 0.0025, Math.max(0, ...grid.map(([, z, x, y]) => z - at(x, y)))) : 0; /* kleine Buckel überragt die Fläche, nur größere weichen */ if (inside) carve(grid.map(([, , x, y]) => [x, y, at(x, y) + rise - 0.0008])); const up = Math.max(0, ...grid.map(([b, z, x, y]) => (inside ? front(x, y) : z) - b.reduce((n, q, i) => n + q * k[i], 0))); if (process.env.LAGE && inside) console.log(`    steht über der Haut (mm): im Mittel ${((grid.reduce((n, [, z, x, y]) => n + at(x, y) + up - z, 0) / grid.length) * 1000).toFixed(1)}, höchstens ${(Math.max(...grid.map(([, z, x, y]) => at(x, y) + up - z)) * 1000).toFixed(1)}`); const near = (x, a, b) => Math.min(b + 0.1 * (b - a), Math.max(a - 0.1 * (b - a), x)); return (x, y) => at(near(x, x0, x1), near(y, y0, y1)) + up + 0.0004;
  };
  const tones = new Set(d.looks.map((l) => hex(l.c))); shapes = shapes.filter((s) => !tones.has(s.tone)); if (!shapes.length) return 0;
  const place = Array.from(d.place), position = Array.from(d.position), look = Array.from(d.look), looks = d.looks.map((l) => ({ ...l })), lists = d.lists.map((l) => Array.from(l)), added = []; let next = place.reduce((m, q) => Math.max(m, q), 0) + 1;
  const within = (rings) => (x, y) => rings.some((r) => r.reduce((odd, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd; }, false));
  /** Umrisse einer Fläche in Ruhe und, bei Lippen, in jeder Miene: Auch wo die Unterlippe erst beim Sprechen hinkommt, muss die Haut Platz lassen */
  const rings = (s) => {
    const calm = s.pts ?? [...s.rows[0], ...[...s.rows.at(-1)].reverse()]; if (s.sheet !== 'lips') return [calm];
    const [low, high] = [s.rows[0].map((p, i) => [p, weightsOf(s.bind[0](s.us[i]))]), s.rows.at(-1).map((p, i) => [p, weightsOf(s.bind.at(-1)(s.us[i]))])], z = Math.max(...calm.map(([x, y]) => front(x, y)));
    return [calm, ...skeleton.poses.filter((pose) => pose.speaks).map((pose) => [...low, ...high.reverse()].map(([[x, y], w]) => w.reduce((sum, [b, part]) => { const q = pose(d.bones[b], x, y, z); return [sum[0] + part * q[0], sum[1] + part * q[1]]; }, [0, 0])))];
  };
  const outline = (s) => s.pts ?? s.rows.flat();
  const weightsOf = (bind) => { const w = typeof bind === 'function' ? bind(skeleton.head) : bind; return Object.entries(w ?? { [bone]: 1 }).filter(([, x]) => x > 0.004).map(([name, x]) => { let i = d.bones.indexOf(name); if (i < 0) { i = d.bones.push(name) - 1; const h = d.bones.indexOf('head') * 3; d.rest = [...d.rest, ...skeleton.arm(name).map((v, k) => v + d.rest[h + k])]; } return [i, x]; }); };
  /**
   * Lebendige Flächen gleiten über das Gesicht: Jeder Punkt liegt so weit vorn, dass er in keiner Miene unter die Haut taucht, höchstens aber `MOST`: Unter Nase und Bart darf ein Mund verschwinden.
   * Was zusammen gleitet (`sheet`), bekommt je Spalte denselben Zuschlag (`share`: Anteil je Linie), sonst vertauschten sich die Lagen; insgesamt höchstens `rise`, mehr nur, wo die Haut steil steht.
   */
  const MOST = 0.0035, sheets = new Map(), /** so weit tritt die Iris hinter dem Lid vor */ bulge = new Map(), depth = ({ group, sheet, us, share }, k) => { const s = sheets.get(`${group} ${sheet}`), own = us && s.size > 1 ? s.get(k % us.length) ?? 0 : Math.max(...s.values()), iris = sheet === 'lid' ? Math.max(0, ...(sheets.get(`${group} gaze`)?.values() ?? [])) + (bulge.get(group) ?? 0) : 0; return iris * (us ? 1 - 0.8 * hug * rim(us[k % us.length]) : 1) + own * (share?.[Math.floor(k / us.length)] ?? 1); };
  const measure = (shape, nodes, bound, ground) => { // größter Zuschlag je Spalte
    const { group, sheet, us, share, inset = 0 } = shape, key = `${group} ${sheet}`, s = sheets.get(key) ?? sheets.set(key, new Map()).get(key);
    nodes.forEach(([x, y, z, lift], i) => {
      let need = 0, over = 0; for (const pose of skeleton.poses) { let [X, Y, Z] = [0, 0, 0]; for (const [b, w] of bound[i]) { const q = pose(d.bones[b], x, y, z); X += w * q[0]; Y += w * q[1]; Z += w * q[2]; } if (pose.shut) over = Math.max(over, Z - ground(X, Y) - lift); if (Math.hypot(X - x, Y - y) > 1e-5) need = Math.max(need, ground(X, Y) + lift + inset - Z, Math.min(MOST, front(X, Y, true) + lift - Z)); }
      if (sheet === 'gaze') bulge.set(group, Math.max(bulge.get(group) ?? 0, over)); const k = us ? i % us.length : 0, part = share?.[Math.floor(i / us.length)] ?? 1; if (part > 0.05) s.set(k, Math.max(s.get(k) ?? 0, Math.min(need / part, sheet === 'lid' ? Math.max(rise, 5 * MOST) : rise /* wo das Gesicht nach unten vorspringt, muss das Lid weit vor */)));
    });
  };
  if (shapes.some((s) => s.live)) { still(d); skeleton.seat(d); }
  const bases = new Map([...new Set(shapes.map((s) => s.group))].map((g) => { const own = shapes.filter((s) => s.group === g), live = own.some((s) => s.live), all = live ? own.flatMap(rings) : null; return [g, smooth(live ? all.flat() : own.flatMap(outline), own.some((s) => s.plane), live && within(all), own.find((s) => s.steep !== undefined)?.steep)]; })); // `steep`: Unter dem Mund weicht ein vorspringender Bart zurück, sonst tauchte die sprechende Unterlippe hinein
  /** Anteil des Wegs vom Lidspalt zum Winkel: 0 in der Mitte, 1 am Rand */ const rim = (t) => { const k = Math.min(1, Math.max(0, (Math.abs(t) - 0.45) / 0.55)); return k * k * (3 - 2 * k); };
  const grounds = new Map([...bases].map(([g, base]) => { if (shapes.some((s) => s.group === g && s.tight)) return [g, (x, y) => { const skin = Math.max(...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => front(x + i * 0.002, y + j * 0.002, true)))); return skin === -Infinity ? base(x, y) : skin; }]; if (!hug || !/^(eye|mouth)/.test(g)) return [g, base]; const xs = shapes.filter((s) => s.group === g).flatMap(outline).map((p) => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2, half = (Math.max(...xs) - Math.min(...xs)) / 2; return [g, (x, y) => { const z = base(x, y), skin = Math.max(...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => front(x + i * 0.0015, y + j * 0.0015, true)))); return skin === -Infinity ? z : z - hug * rim((x - mid) / half) * Math.max(0, z - skin - 0.0008); }]; }));
  P.forEach((x, i) => { position[i] = x; }); // samt zurückgewichener Haut
  const planned = shapes.map(({ pts, rows, lift, group, bind, us }) => {
    const ground = grounds.get(group);
    if (rows) { // Band aus mehreren Linien von unten nach oben, je mit eigenem Abstand und eigener Bindung
      const n = us.length, faces = [], [[ax, ay], [bx]] = [rows[0][n >> 1], rows[0][(n >> 1) + 1]], turned = (bx - ax) * (rows[1][n >> 1][1] - ay) < 0;
      for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < n; i++) { const p = r * n + i, q = p + n; for (const [i0, i1, i2] of [[p, p + 1, q + 1], [p, q + 1, q]]) faces.push(turned ? [i0, i2, i1] : [i0, i1, i2]); }
      const bound = rows.flatMap((row, k) => row.map((_, i) => weightsOf(bind[k](us[i])))); return { faces, nodes: rows.flatMap((row, k) => row.map(([x, y]) => [x, y, ground(x, y) + lift[k], lift[k]])), bound, ground };
    }
    const flat = pts.map(([x, y]) => new Vector2(x, y)); if (ShapeUtils.area(flat) < 0) flat.reverse();
    let faces = ShapeUtils.triangulateShape(flat, []); const nodes = flat.map((p) => [p.x, p.y]), mid = new Map(), half = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; let i = mid.get(k); if (i === undefined) { mid.set(k, (i = nodes.length)); nodes.push([(nodes[a][0] + nodes[b][0]) / 2, (nodes[a][1] + nodes[b][1]) / 2]); } return i; };
    const long = Math.max(...faces.flatMap((f) => f.map((a, k) => Math.hypot(nodes[a][0] - nodes[f[(k + 1) % 3]][0], nodes[a][1] - nodes[f[(k + 1) % 3]][1])))); // breite Flächen folgen der Rundung
    if (long > 0.012) faces = faces.flatMap(([a, b, c]) => { const x = half(a, b), y = half(b, c), z = half(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
    const held = weightsOf(bind?.()), bound = nodes.map(() => held); return { faces, nodes: nodes.map(([x, y]) => [x, y, ground(x, y) + lift, lift]), bound, ground };
  });
  shapes.forEach((s, i) => { if (s.sheet) measure(s, planned[i].nodes, planned[i].bound, planned[i].ground); });
  if (process.env.LAGE) for (const [k, s] of sheets) console.log(`    ${k}: Zuschlag ${[...s].sort(([a], [b]) => a - b).map(([, v]) => (v * 1000).toFixed(1)).join(' ')} mm${/lid/.test(k) ? `, Iris ${(Math.max(0, ...(sheets.get(k.replace('lid', 'gaze'))?.values() ?? [])) * 1000).toFixed(1)} + ${((bulge.get(k.slice(0, -4)) ?? 0) * 1000).toFixed(1)}` : ''}`);
  shapes.forEach(({ tone, glow, stipple, fine }, i) => {
    const { chart, angle } = d.looks[d.look[near[0]]], id = looks.push({ c: linear(tone), noise: stipple ? 0.05 : 0, chart, angle, ...(stipple ? { stipple } : {}), ...(glow ? { glow } : {}) }) - 1, first = place.length;
    planned[i].nodes.forEach((p, k) => { place.push(next++); position.push(p[0], p[1], p[2] + (shapes[i].sheet ? depth(shapes[i], k) : 0)); look.push(id); added.push(planned[i].bound[k]); });
    lists.forEach((l, step) => { if (!fine || step < 2) for (const f of planned[i].faces) l.push(...f.map((k) => first + k)); });
  });
  const grow = (a, n, fill) => { const o = new a.constructor((d.n + added.length) * n); o.set(a); for (let i = d.n; i < d.n + added.length; i++) fill(o, i * n); return o; };
  Object.assign(d, { shade: grow(d.shade, 1, (o, i) => { o[i] = Math.round(255 / 1.4); }), thick: grow(d.thick, 1, (o, i) => { o[i] = 255; }) /* so dick wie der Kopf: dünne Stellen trägt die Spielansicht dicker auf */, skinIndex: grow(d.skinIndex, 4, (o, i) => added[i / 4 - d.n].forEach(([b], k) => { o[i + k] = b; })), skinWeight: grow(d.skinWeight, 4, (o, i) => added[i / 4 - d.n].forEach(([, w], k) => { o[i + k] = w; })), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), looks, lists: lists.map((l) => Uint32Array.from(l)), n: d.n + added.length });
  return added.length;
}

/**
 * Augen, die beim Vereinfachen schrumpften, zerrissen oder verschwanden: Spielansicht und Fernstufe bekommen die Fläche der Töne `marks` im Kasten `box` aus dem vollen Netz zurück.
 * Der Rest in der gröberen Stufe nimmt die Farbe ringsum an; die zurückgegebene Fläche rückt als Ganzes so weit vor, dass die gröbere Haut sie nirgends verdeckt (höchstens `most`). Merker `marked` im Kopf der Datei
 */
function restore(d, { marks, box, most = 0.03 }) {
  const id = [marks].flat().join(); if (d.marked?.includes(id)) return 0;
  const P = d.position, tone = d.looks.map((l) => hex(l.c)), mine = (T, t) => [marks].flat().includes(tone[d.look[T[t]]]) && inBox([0, 1, 2].map((k) => (P[T[t] * 3 + k] + P[T[t + 1] * 3 + k] + P[T[t + 2] * 3 + k]) / 3), box);
  const full = d.lists[0], own = [], spots = new Set(); for (let t = 0; t < full.length; t += 3) if (mine(full, t)) { own.push([full[t], full[t + 1], full[t + 2]]); for (let k = 0; k < 3; k++) spots.add(d.place[full[t + k]]); }
  if (!own.length) throw new Error(`Kein Zug in ${id}`);
  // Haut: was im vollen Netz am häufigsten an die Züge grenzt
  const round = new Map(); for (let t = 0; t < full.length; t += 3) if (!mine(full, t) && [0, 1, 2].some((k) => spots.has(d.place[full[t + k]]))) round.set(d.look[full[t]], (round.get(d.look[full[t]]) ?? 0) + 1);
  const skin = [...round].sort((a, b) => b[1] - a[1])[0][0], from = [], place = Array.from(d.place), position = Array.from(P), look = Array.from(d.look); let next = place.reduce((m, q) => Math.max(m, q), 0) + 1;
  const copy = (v, q, l, dz = 0) => { place.push(q); position.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2] + dz); look.push(l); from.push(v); return place.length - 1; };
  // Zusammenhängende Züge (linkes und rechtes Auge) rücken je für sich
  const groups = []; for (const f of own) { const q = f.map((v) => d.place[v]), hit = groups.filter((g) => q.some((x) => g.at.has(x))), g = hit[0] ?? { at: new Set(), faces: [] }; if (!hit.length) groups.push(g); for (const o of hit.slice(1)) { o.at.forEach((x) => g.at.add(x)); g.faces.push(...o.faces); groups.splice(groups.indexOf(o), 1); } q.forEach((x) => g.at.add(x)); g.faces.push(f); }
  d.lists = d.lists.map((T, step) => {
    if (!step) return T; const out = [], blank = new Map(), rest = [];
    for (let t = 0; t < T.length; t += 3) { const f = [T[t], T[t + 1], T[t + 2]]; if (mine(T, t)) { for (const v of f) if (!blank.has(v)) blank.set(v, copy(v, place[v], skin)); out.push(...f.map((v) => blank.get(v))); } else out.push(...f); rest.push(f); }
    const front = (x, y) => { let best = -Infinity; for (const [a, b, c] of rest) { const [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap((v) => [P[v * 3], P[v * 3 + 1]]), D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (D < 1e-10) continue; const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / D, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / D, w = 1 - u - v; if (u >= 0 && v >= 0 && w >= 0) best = Math.max(best, u * P[a * 3 + 2] + v * P[b * 3 + 2] + w * P[c * 3 + 2]); } return best; };
    for (const g of groups) {
      const over = []; for (const f of g.faces) for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]]) { const [x, y, z] = [0, 1, 2].map((k) => w.reduce((n, part, c) => n + part * P[f[c] * 3 + k], 0)); over.push(front(x, y) - z); }
      const dz = Math.min(most, Math.max(0, ...over) + 0.0015), twin = new Map(), at = new Map(); // eigene Orte, sonst zöge die gröbere Haut die Kante mit
      const edges = new Map();
      for (const f of g.faces) {
        const own = f.map((v) => { let i = twin.get(v); if (i === undefined) { const q = d.place[v]; if (!at.has(q)) at.set(q, next++); twin.set(v, (i = copy(v, at.get(q), d.look[v], dz))); } return i; }); out.push(...own);
        own.forEach((a, k) => { const b = own[(k + 1) % 3], back = `${place[b]},${place[a]}`; if (edges.get(back)?.length) edges.get(back).pop(); else { const key = `${place[a]},${place[b]}`; edges.set(key, [...(edges.get(key) ?? []), [a, b]]); } });
      }
      // Zerlegte Figuren müssen überall geschlossen sein: Der Rand läuft hinter dem Zug in einem Punkt zusammen
      if (d.cuts) { const v = g.faces[0][0], tip = copy(v, next++, d.look[v]), all = [...twin.values()]; for (let k = 0; k < 3; k++) position[tip * 3 + k] = all.reduce((n, q) => n + position[q * 3 + k], 0) / all.length - (k === 2 ? 0.02 : 0); for (const [a, b] of [...edges.values()].flat()) out.push(b, a, tip); }
    }
    return Uint32Array.from(out);
  });
  const grow = (a, n) => { const o = new a.constructor((d.n + from.length) * n); o.set(a); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[(d.n + i) * n + k] = a[v * n + k]; }); return o; };
  Object.assign(d, { shade: grow(d.shade, 1), thick: grow(d.thick, 1), skinIndex: grow(d.skinIndex, 4), skinWeight: grow(d.skinWeight, 4), place: Uint32Array.from(place), position: Float32Array.from(position), look: Uint16Array.from(look), n: d.n + from.length, marked: [...(d.marked ?? []), id] });
  return own.length;
}

/**
 * Bodenlange Bahnen (`hem` = Namensanfänge der Ketten): Endet die Spitze unter dem Boden, muss sich das letzte Glied immer umlegen, und der Saum klappt mal hierhin, mal dorthin.
 * Die Gelenke rücken entlang der Bahn zusammen, bis die Spitze auf der Höhe `floor` endet. Das Netz bleibt in Ruhe, wie es ist: Es versetzt nur die Drehpunkte.
 */
function seatHem(d, { hem, floor = 0.05 }) {
  let done = 0; const { bones, pos, tips = {} } = d.fit;
  for (const [name, tip] of Object.entries(tips)) {
    if (!hem.some((h) => name.startsWith(h)) || tip[1] >= floor - 1e-4) continue; const own = bones.flatMap((b, i) => (b.startsWith(name) && /^\d+$/.test(b.slice(name.length)) ? [i] : [])), root = pos.slice(own[0] * 3, own[0] * 3 + 3), k = (root[1] - floor) / (root[1] - tip[1]), near = (v, a) => Math.round((root[a] + (v - root[a]) * k) * 1e5) / 1e5;
    for (const i of own.slice(1)) { const at = d.bones.indexOf(bones[i]); for (let a = 0; a < 3; a++) { pos[i * 3 + a] = near(pos[i * 3 + a], a); if (at >= 0) d.rest[at * 3 + a] = pos[i * 3 + a]; } }
    tips[name] = tip.map(near); done++;
  }
  return done;
}

/** Züge, deren Anteile nach dem Zeichnen verwischt wurden (`entspannen` gleicht Nachbarn an): Mund und Augen hängen wieder so an den Mimikknochen, wie gesicht.mjs es vorsieht. Sonst reißt der sprechende Mund auf */
function rebindFace(d, shapes, skeleton) {
  const at = d.bones.indexOf('head') * 3, a = ((d.straight ?? 0) * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), P = d.position, bands = shapes.filter((s) => s.rows && s.sheet !== 'lid'), tone = d.looks.map((l) => hex(l.c)); let done = 0;
  for (let v = 0; v < d.n; v++) {
    const own = bands.filter((s) => s.tone === tone[d.look[v]]); if (!own.length) continue; const lid = d.bones.indexOf('x_lid'); if ([0, 1, 2, 3].some((k) => d.skinIndex[v * 4 + k] === lid && d.skinWeight[v * 4 + k] > 0.02)) continue;
    const x = P[v * 3] - d.rest[at], z = P[v * 3 + 2] - d.rest[at + 2], px = x * c + z * n + d.rest[at], py = P[v * 3 + 1]; let best = [0.0007];
    for (const s of own) s.rows.forEach((row, r) => row.forEach(([X, Y], i) => { const l = Math.hypot(X - px, Y - py); if (l < best[0]) best = [l, s, r, i]; }));
    if (!best[1]) continue; const [, s, r, i] = best, want = Object.entries(s.bind[r](s.us[i])(skeleton.head)).filter(([, w]) => w > 0.004).map(([b, w]) => [d.bones.indexOf(b), w]); if (want.some(([b]) => b < 0)) continue;
    const was = (b) => [0, 1, 2, 3].reduce((t, k) => t + (d.skinIndex[v * 4 + k] === b ? d.skinWeight[v * 4 + k] : 0), 0); if (want.every(([b, w]) => Math.abs(was(b) - w) < 0.02)) continue; done++;
    for (let k = 0; k < 4; k++) { d.skinIndex[v * 4 + k] = want[k]?.[0] ?? 0; d.skinWeight[v * 4 + k] = want[k]?.[1] ?? 0; }
  }
  return done;
}
/**
 * Lider lebendiger Augen in einer fertigen Datei: Ihre Winkel sinken bis unter den Rand des Augenweißes (`seal` in gesicht.mjs) und schmiegen sich an die Haut, statt wie eine Klappe davor zu stehen. Sonst blitzt beim Lidschlag schräg gesehen Weiß hervor.
 * Je Auge so eng, wie Iris und Weiß in jedem Lidschlag dahinter bleiben. Merker `lids` im Kopf der Datei
 */
function closeLids(d, shapes, skeleton) {
  if (d.lids) return null; d.lids = 1; skeleton.seat(d);
  const head = d.bones.indexOf('head'), lid = d.bones.indexOf('x_lid'), gaze = d.bones.indexOf('x_gaze'), at = head * 3, a = ((d.straight ?? 0) * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), P = d.position, notes = [];
  const flat = Array.from({ length: d.n }, (_, v) => { const x = P[v * 3] - d.rest[at], z = P[v * 3 + 2] - d.rest[at + 2]; return [x * c + z * n + d.rest[at], P[v * 3 + 1], z * c - x * n + d.rest[at + 2]]; }), tone = d.looks.map((l) => hex(l.c)), blinks = skeleton.poses.filter((p) => p.shut);
  for (const group of new Set(shapes.map((s) => s.group))) {
    const own = shapes.filter((s) => s.group === group), lids = own.filter((s) => s.sheet === 'lid'), white = own.find((s) => s.part === 'white'), tones = new Set(own.map((s) => s.tone)), box = [0, 1].map((k) => { const all = own.flatMap((s) => s.pts ?? s.rows.flat()).map((p) => p[k]); return [Math.min(...all) - 0.001, Math.max(...all) + 0.001]; });
    const inside = (v) => flat[v][0] >= box[0][0] && flat[v][0] <= box[0][1] && flat[v][1] >= box[1][0] && flat[v][1] <= box[1][1], mine = flat.map((_, v) => tones.has(tone[d.look[v]]) && inside(v)), nodes = white.rows.flat();
    const pale = [], iris = []; mine.forEach((m, v) => { if (!m) return; if (d.skinIndex[v * 4] === gaze) iris.push(v); else if (tone[d.look[v]] === white.tone && nodes.some(([x, y]) => Math.hypot(x - flat[v][0], y - flat[v][1]) < 0.0008)) pale.push(v); });
    // Grund: die Fläche, auf der das Weiß liegt
    const xs = pale.map((v) => flat[v][0]), ys = pale.map((v) => flat[v][1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], half = [(Math.max(...xs) - Math.min(...xs)) / 2, (Math.max(...ys) - Math.min(...ys)) / 2], base = (x, y) => { const p = Math.max(-1.15, Math.min(1.15, (x - mid[0]) / half[0])), q = Math.max(-1.4, Math.min(1.4, (y - mid[1]) / half[1])); return [1, p, q, p * p, p * q, q * q]; };
    const A = Array.from({ length: 6 }, (_, r) => Array.from({ length: 7 }, (_, k) => pale.reduce((s, v) => { const b = base(flat[v][0], flat[v][1]); return s + b[r] * (k < 6 ? b[k] : flat[v][2] - 0.001); }, k === r ? 1e-9 : 0)));
    for (let i = 0; i < 6; i++) { let top = i; for (let r = i + 1; r < 6; r++) if (Math.abs(A[r][i]) > Math.abs(A[top][i])) top = r; [A[i], A[top]] = [A[top], A[i]]; for (let r = 0; r < 6; r++) { if (r === i) continue; const f = A[r][i] / A[i][i]; for (let k = i; k < 7; k++) A[r][k] -= f * A[i][k]; } }
    const k6 = A.map((row, i) => row[6] / row[i]), ground = (x, y) => base(x, y).reduce((s, b, i) => s + b * k6[i], 0);
    // Punkte des Lids: Farbe, Lage und Höhe über dem Grund
    const held = new Map(); mine.forEach((m, v) => {
      if (!m || pale.includes(v) || iris.includes(v) || flat[v][2] - ground(flat[v][0], flat[v][1]) < 0.0022) return; let best = [0.0009];
      for (const s of lids) if (s.tone === tone[d.look[v]]) (s.pts ?? s.rows.flat()).forEach(([x, y], i) => { const l = Math.hypot(x - flat[v][0], y - flat[v][1]); if (l < best[0]) best = [l, s, i]; });
      if (!best[1]) return; const [, s, i] = best, u = s.us ? s.us[i % s.us.length] : (flat[v][0] - mid[0]) / half[0], w = (s.rows ? s.bind[Math.floor(i / s.us.length)](u) : s.bind())(skeleton.head).x_lid; held.set(v, { u, w, was: [0, 1, 2, 3].reduce((t, k) => t + (d.skinIndex[v * 4 + k] === lid ? d.skinWeight[v * 4 + k] : 0), 0), lift: s.rows ? s.lift[Math.floor(i / s.us.length)] : s.lift });
    });
    if (!held.size || !pale.length || !iris.length) throw new Error(`${group}: Lid nicht gefunden`);
    const rim = (u) => { const k = Math.min(1, Math.max(0, (Math.abs(u) - 0.35) / 0.6)); return k * k * (3 - 2 * k); }, T = []; for (let t = 0; t < d.lists[0].length; t += 3) { const f = [0, 1, 2].map((k) => d.lists[0][t + k]); if (f.every((v) => held.has(v))) T.push(f); }
    const posed = (pose, v, z, w) => { const [x, y] = flat[v], p = pose('x_lid', x, y, z), q = pose('head', x, y, z); return [0, 1, 2].map((k) => p[k] * w + q[k] * (1 - w)); };
    const cols = [...new Set([...held.values()].map((h) => Math.round(h.u * 20)))].sort((x, y) => x - y), colOf = (v) => cols.indexOf(Math.round(held.get(v).u * 20));
    /** Abstand des Lids vor Iris und Weiß über alle Lidschläge: `hit(Fehlbetrag, Spalten)` für jede Stelle unter `gap` */
    const least = (z, w, gap = 0, hit) => { const low = [Infinity, Infinity]; for (const pose of blinks) {
      const L = new Map([...held.keys()].map((v) => [v, posed(pose, v, z.get(v), w(v))])), tris = T.map((f) => f.map((v) => L.get(v)));
      [iris, pale].forEach((set, k) => { for (const o of set) {
        const [x, y, deep] = pose(k ? 'head' : 'x_gaze', ...flat[o]); let best = -Infinity, at = -1; tris.forEach(([p, q, r], i) => { const D = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]); if (Math.abs(D) < 1e-12) return; const s = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / D, t = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / D; if (s > -1e-6 && t > -1e-6 && s + t < 1 + 1e-6) { const l = s * p[2] + t * q[2] + (1 - s - t) * r[2]; if (l > best) { best = l; at = i; } } });
        if (at < 0) continue; low[k] = Math.min(low[k], best - deep); if (hit && best - deep < gap) hit(gap - best + deep, T[at].map(colOf));
      } });
    } return low; };
    const old = new Map([...held.keys()].map((v) => [v, flat[v][2]])), before = least(old, (v) => held.get(v).was), GAP = 0.0006; let z = old, after = before, share = 1;
    for (share of [1, 0.5, 0]) {
      const w = (v) => { const h = held.get(v); return h.was + (h.w - h.was) * share; };
      const snug = new Map([...held].map(([v, h]) => { let need = ground(flat[v][0], flat[v][1]) + 0.0012 + h.lift * 0.3; for (const pose of blinks) { const p = posed(pose, v, flat[v][2], w(v)); need = Math.max(need, ground(p[0], p[1]) + 0.0012 + h.lift * 0.3 - (p[2] - flat[v][2])); } return [v, Math.max(0, flat[v][2] - need) * rim(h.u)]; })), raise = cols.map(() => 0), lay = () => new Map([...held.keys()].map((v) => [v, flat[v][2] - Math.max(0, snug.get(v) - raise[colOf(v)])]));
      for (let round = 0; round < 25; round++) { const push = cols.map(() => 0); least(lay(), w, GAP, (over, at) => { for (const i of at) push[i] = Math.max(push[i], over); }); if (!push.some((x) => x > 1e-5)) break; push.forEach((x, i) => { raise[i] += x; }); }
      z = lay(); after = least(z, w); if (after[0] >= Math.min(before[0], 0.0002) - 1e-5) { for (const h of held.values()) h.w = h.was + (h.w - h.was) * share; break; }
    }
    const ends = [...held].filter(([, h]) => Math.abs(h.u) > 0.9), out = (m) => (ends.reduce((t, [v]) => t + m.get(v) - ground(flat[v][0], flat[v][1]), 0) / ends.length) * 1000;
    for (const [v, h] of held) { const dz = z.get(v) - flat[v][2]; P[v * 3] -= n * dz; P[v * 3 + 2] += c * dz; [[0, head, 1 - h.w], [1, lid, h.w], [2, 0, 0], [3, 0, 0]].forEach(([k, b, w]) => { d.skinIndex[v * 4 + k] = b; d.skinWeight[v * 4 + k] = w; }); }
    notes.push(`${group} ${held.size} Punkte${share < 1 ? `, Weg ${share}` : ''}, Winkel ${out(old).toFixed(1)} → ${out(z).toFixed(1)} mm über der Haut, Iris ${(before[0] * 1000).toFixed(1)} → ${(after[0] * 1000).toFixed(1)} mm, Weiß ${(before[1] * 1000).toFixed(1)} → ${(after[1] * 1000).toFixed(1)} mm`);
  }
  return notes.join('; ');
}

/**
 * Zahnreihe und Lippen eines gezeichneten Mundes auf steiler Haut: Die Zähne stehen in denselben Spalten wie die Mundhöhle, `bite` (m) davor, sonst sticht deren Rand beim Lächeln hindurch.
 * Ein einzelner Punkt, der sich auf Bart oder Nase gelegt hat und mehr als `jump` (m) aus seiner Reihe springt, rückt zurück. `corner`: so weit (m) treten die Mundwinkel zusätzlich vor. Merker `bitten` im Kopf der Datei
 */
function biteIn(d, { bite, jump = 0.004, corner = 0 }, shapes) {
  if (d.bitten) return 0; d.bitten = 1; const tone = d.looks.map((l) => hex(l.c)), P = d.position, own = shapes.filter((s) => s.group === 'mouth' && s.rows), [cave, teeth] = own, rows = new Map(); let done = 0;
  const twins = new Map(); d.place.forEach((q, v) => { if (!twins.has(q)) twins.set(q, []); twins.get(q).push(v); }); const put = (v, k, x) => { if (Math.abs(P[v * 3 + k] - x) > 1e-4) done++; for (const w of twins.get(d.place[v])) P[w * 3 + k] = x; };
  for (const s of own) rows.set(s, s.rows.map((row) => row.map(([X, Y]) => { let best = [0.0009, -1]; for (let v = 0; v < d.n; v++) if (tone[d.look[v]] === s.tone) { const l = Math.hypot(P[v * 3] - X, P[v * 3 + 1] - Y); if (l < best[0]) best = [l, v]; } return best[1]; })));
  for (const s of own) if (s !== teeth) for (const row of rows.get(s)) for (let i = 0; i < row.length; i++) { // Reihe von der Mitte nach außen glätten
    const m = row.length >> 1, k = i <= m ? m - i : i, side = i <= m ? 1 : -1, v = row[k], a = row[k + side], b = row[k + 2 * side]; if (k === m || v < 0 || !(a >= 0)) continue; const guess = P[a * 3 + 2] + (b >= 0 && Math.abs(k - m) > 1 ? P[a * 3 + 2] - P[b * 3 + 2] : 0); if (P[v * 3 + 2] - guess > jump) put(v, 2, guess); }
  const [low, high] = rows.get(cave); rows.get(teeth).forEach((row, r) => row.forEach((v, i) => { const a = low[i], b = high[i]; if (v < 0 || a < 0 || b < 0) return; const t = P[b * 3 + 1] - P[a * 3 + 1] < 1e-5 ? r : Math.min(1, Math.max(0, (P[v * 3 + 1] - P[a * 3 + 1]) / (P[b * 3 + 1] - P[a * 3 + 1]))); put(v, 0, P[(r ? b : a) * 3]); put(v, 2, P[a * 3 + 2] * (1 - t) + P[b * 3 + 2] * t + 0.0009 + (bite - 0.0009) * (1 - Math.abs(cave.us[i]) ** 4)); }));
  if (corner) { const seen = new Set(); for (const s of own) for (const row of rows.get(s)) row.forEach((v, i) => { if (v < 0 || seen.has(d.place[v])) return; seen.add(d.place[v]); put(v, 2, P[v * 3 + 2] + corner * Math.abs(s.us[i]) ** 3); }); }
  return done;
}
/**
 * Lässt einen gezeichneten Mund in Bart oder Haut ein, der im Profil davor steht: Seine Mitte rückt um `inset` (m) zurück, zu den Winkeln läuft es aus. Was unter ihm liegt, weicht, auch dort, wohin die Unterlippe beim Sprechen sinkt.
 * Merker `inlaid` im Kopf der Datei
 */
function inlay(d, { inset }) {
  if (d.inlaid) return 0; d.inlaid = inset; const P = d.position, lips = new Set(d.bones.flatMap((b, i) => (/^x_(mouth|jaw|teeth)/.test(b) ? [i] : []))), sheet = [], under = []; let done = 0;
  for (let v = 0; v < d.n; v++) { let on = 0; for (let k = 0; k < 4; k++) if (lips.has(d.skinIndex[v * 4 + k])) on += d.skinWeight[v * 4 + k]; (on > 0.01 ? sheet : under).push(v); } if (!sheet.length) throw new Error('Kein gezeichneter Mund');
  const [x0, x1, y0, y1] = [0, 1].flatMap((k) => { const all = sheet.map((v) => P[v * 3 + k]); return [Math.min(...all), Math.max(...all)]; }), mid = (x0 + x1) / 2, half = (x1 - x0) / 2; for (const v of sheet) { P[v * 3 + 2] -= inset * Math.max(0, 1 - ((P[v * 3] - mid) / half) ** 2); done++; }
  // Tiefe des Munds je Spalte, daran weicht der Grund; am Rand des Felds läuft es über 6 mm aus
  const depth = (x) => { let z = 0, sum = 0; for (const v of sheet) { const w = Math.exp(-(((P[v * 3] - x) / 0.004) ** 2)) + 1e-9; z += w * P[v * 3 + 2]; sum += w; } return z / sum; }, DROP = 0.014, FADE = 0.006;
  for (const v of under) { const [x, y, z] = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], out = Math.max(x0 - x, x - x1, y0 - DROP - y, y - y1 - 0.003, 0); if (out > FADE || z < depth(x) - 0.05) continue; const goal = depth(x) - 0.003, by = (z - goal) * (1 - out / FADE); if (by > 1e-5) { P[v * 3 + 2] = z - by; done++; } }
  return done;
}
/** Rückt die Iris um `by` Meter vor */
function nudge(d, by) { const eye = d.bones.indexOf('x_gaze'); if (by) for (let v = 0; v < d.n; v++) for (let k = 0; k < 4; k++) if (d.skinIndex[v * 4 + k] === eye) d.position[v * 3 + 2] += by * d.skinWeight[v * 4 + k]; }
/**
 * Dreht einen schief modellierten Kopf um die Hochachse durch sein Gelenk gerade: `straight` = Winkel (Grad), um den er zu seiner linken Seite schaut.
 * Alles am Kopf dreht mit (Augen, Mund, Brille, Zöpfe samt ihren Knochen), am Hals weich nach den Gewichten. Das ist immer der letzte Schritt: `straight` im Kopf der Datei merkt sich den Winkel.
 * `iris` (m) rückt danach die Iris etwas vor, wo das Weiß sie im äußersten Seitenblick sonst streifte.
 * Vor einem neuen Nachbessern dreht das Werkzeug zurück. Alle Kästen in nachbesserungen.mjs gelten deshalb weiter für den ungedrehten Kopf.
 */
function straighten(d, degrees, rig) {
  const h = rig.id('head'), under = new Set([h]); rig.names.forEach((_, i) => { if (under.has(rig.parent[i])) under.add(i); }); const names = new Set([...under].map((i) => rig.names[i])), mine = d.bones.map((b) => names.has(b)), at = d.bones.indexOf('head') * 3;
  const a = (degrees * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), [ox, , oz] = d.rest.slice(at, at + 3), turned = (A, i, part, x0 = 0, z0 = 0) => { const x = A[i] - x0, z = A[i + 2] - z0; A[i] += (x * c - z * n - x) * part; A[i + 2] += (x * n + z * c - z) * part; };
  for (let v = 0; v < d.n; v++) { let all = 0, own = 0; for (let k = 0; k < 4; k++) { const w = d.skinWeight[v * 4 + k]; all += w; if (mine[d.skinIndex[v * 4 + k]]) own += w; } if (own) { turned(d.position, v * 3, own / all, ox, oz); if (d.normal.length) turned(d.normal, v * 3, own / all); } }
  d.bones.forEach((_, b) => { if (mine[b]) turned(d.rest, b * 3, 1, ox, oz); });
  const f = d.fit; if (!f?.bones.includes('head')) throw new Error('straight braucht eigene Körpermaße (`fit`)'); const j = f.bones.indexOf('head') * 3, fx = f.pos[j], fz = f.pos[j + 2];
  for (const name of names) if (!f.bones.includes(name)) { f.bones.push(name); f.pos.push(...rig.at(name)); } // ging bisher mit seinem Elternknochen mit, jetzt dreht es sich um ihn
  f.bones.forEach((b, i) => { if (names.has(b)) turned(f.pos, i * 3, 1, fx, fz); }); for (const [chain, tip] of Object.entries(f.tips ?? {})) if (names.has(`${chain}0`)) turned(tip, 0, 1, fx, fz);
}

/** Gleiche Farbflächen und Punkte, die sich danach in nichts unterscheiden, zusammenlegen: kleinere Datei, dasselbe Bild. Harte Kanten sind getrennte Punkte am selben Ort mit eigener Richtung: Sie bleiben getrennt, sonst werden sie rund */
function tidy(d) {
  const first = new Map(), to = d.looks.map((l, i) => { const key = JSON.stringify(Object.entries(l).sort(([a], [b]) => (a < b ? -1 : 1))); if (!first.has(key)) first.set(key, i); return first.get(key); }), seen = new Map(), at = new Uint32Array(d.n);
  for (let v = 0; v < d.n; v++) { d.look[v] = to[d.look[v]]; const key = `${d.place[v]},${d.look[v]},${[0, 1, 2].map((k) => Math.round((d.normal[v * 3 + k] ?? 0) * 50))}`; if (!seen.has(key)) seen.set(key, v); at[v] = seen.get(key); }
  d.lists = d.lists.map((l) => l.map((v) => at[v]));
}

await withTools(async (load) => {
  const { decodeModel, THICK_STEP } = await load('/../../src/render/imported/format.ts'), { encodeModel } = await load('schreiben.ts');
  const read = (path) => decodeModel(new Uint8Array(readFileSync(path)).slice().buffer);
  if (args.includes('--stoff')) { for (const name of names) console.log(`# ${name}\n${cloths(read(`src/render/imported/${existsSync(`src/render/imported/data/${name}.bin`) ? 'data' : 'close'}/${name}.bin`)).filter((l) => +l.split(' ')[1] > 40).join('\n')}`); return; }
  if (list) {
    for (const name of names) { console.log(`# ${name}`); const d = read([`data`, `close`].map((dir) => `src/render/imported/${dir}/${name}.bin`).find(existsSync)); /* Filmfiguren liegen nur in close */ for (const g of islands(d).filter((x) => x.area > 0.0002).sort((a, b) => b.area - a.area).slice(0, 70)) console.log(`${g.tone} in ${[...g.round].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c).join('/')} ${(g.area * 1e4).toFixed(0)} cm² bei ${g.at.map((x) => x.toFixed(2)).join(' ')} ${d.bones[d.skinIndex[d.lists[0][g.tris[0] * 3] * 4]]}`); }
    return;
  }
  const rigs = new Map(), rigOf = async (name) => { if (!rigs.has(name)) { const posen = await load('posen.ts'); await posen.loadFigures(); rigs.set(name, posen.rigOf(name)); } return rigs.get(name); }, /** Gelenke der Ketten aus der Spieldatei, siehe behang.mjs */ joints = new Map();
  /** Kopf des Skeletts, an dem die Datei hängt, und wohin jede Miene einen Punkt schiebt */
  const heads = new Map(), headOf = async (name) => { if (!heads.has(name)) heads.set(name, await makeHead(name)); return heads.get(name); }, makeHead = async (name) => {
    const { posen, setMien } = await (loaded ??= (async () => { const posen = await load('posen.ts'), { setMien } = await load('/../../src/render/figures/parts/fineface.ts'); await posen.loadFigures(); return { posen, setMien }; })()) /* einmal für den ganzen Lauf: Ändert sich nebenher eine Datei, lüde `load` die Figuren leer neu */; const rig = posen.rigOf(name); if (!rig?.has('x_lid')) throw new Error(`${name}: Der Bauplan hat keine Mimikknochen, \`lively\` (parts/character.ts) fehlt`);
    const c = rig.at('head'), rest = rig.names.map((n) => new Vector3(...rig.at(n))), miens = [...[0.25, 0.5, 0.75, 1].flatMap((lids) => [-0.6, 0, 0.6].map((x) => ({ lids, look: [x, 0] }))), ...[-1, -0.5, 0.5, 1].flatMap((x) => [-0.6, 0, 0.6].map((y) => ({ look: [x, y] }))), ...[0, 0.35, 0.7, 1].flatMap((smile) => [0, 0.5, 1].map((talk) => ({ smile, talk, smirk: 0.5 }))), { brows: 1, tilt: 1 }, { brows: -1, tilt: -1 }];
    const poses = miens.map((mien) => { const p = rest.map((v) => v.clone()), q = rest.map(() => new Quaternion()), v = new Vector3(); setMien({ S: { p, q }, rig }, mien); return Object.assign((bone, x, y, z) => { if (!rig.has(bone)) return [x, y, z]; const i = rig.id(bone), o = d0.offset; v.set(x + o[0], y + o[1], z + o[2]).sub(rest[i]).applyQuaternion(q[i]).add(p[i]); return [v.x - o[0], v.y - o[1], v.z - o[2]]; }, { shut: mien.lids > 0.2, speaks: mien.smile > 0 || mien.talk > 0 }); });
    const d0 = { offset: [0, 0, 0] }; return { head: rig.body.head, poses, /** Lage eines Knochens gegen den Kopf */ arm: (bone) => rig.at(bone).map((v, k) => v - c[k]), /** Verschiebung der Datei gegen das Skelett */ seat: (d) => { const h = d.bones.indexOf('head') * 3; d0.offset = c.map((v, k) => v - d.rest[h + k]); } };
  }; let loaded;
  /** Je Angabe ein Werkzeug: Das erste, dessen Feld gesetzt ist, gilt; ohne Treffer wird umgefärbt. Neue Werkzeuge hier als eigene Zeile anfügen. */
  const TOOLS = {
    firm: (d, f) => firmUp(d, f),
    mirror: (d, f) => mirrorArm(d, f),
    follow: (d, f) => lineUp(d, f),
    slim: (d, f, { dir }) => (dir === 'data' ? slim(d, f) : 0),
    ease: (d, f) => ease(d, f),
    level: (d, f) => level(d, f),
    clear: (d, f) => clearUp(d, f),
    bite: (d, f, { name }) => biteIn(d, f, FIXES[name].flatMap((x) => x.draw ?? [])),
    inset: (d, f) => inlay(d, f),
    dotted: (d, f) => evenOut(d, f),
    flat: (d, f) => flatten(d, f),
    cling: (d, f) => cling(d, f),
    thin: (d, f) => slender(d, f),
    root: (d, f) => joint(d, f),
    /* Griffmitte einer Faust (`fit`-Punkt wpnL/wpnR) in Koordinaten der Datei: Lag sie am Handballen, lief der Stiel an der Faust vorbei statt hindurch */ grip: (d, f) => { let done = 0; for (const [side, at] of Object.entries(f.grip)) { const i = d.fit.bones.indexOf('wpn' + side); if (i < 0) throw new Error(`wpn${side} fehlt`); at.forEach((x, k) => { if (Math.abs(d.fit.pos[i * 3 + k] - x) > 1e-5) { d.fit.pos[i * 3 + k] = x; done++; } }); } return done; },
    /* so weit (m) weicht der Stoff Schenkel, Schienbein und Fuß aus: ersetzt `fit.legs` einer fertigen Datei */ berth: (d, f) => { if (JSON.stringify(d.fit.legs) === JSON.stringify(f.berth)) return 0; d.fit = { ...d.fit, legs: f.berth }; return 1; },
    shift: (d, f) => shiftBy(d, f),
    draw: async (d, f, { name }) => draw(d, f, f.draw.some((s) => s.live) ? await headOf(name) : null),
    shorten: (d, f) => shorten(d, f),
    drop: (d, f) => drop(d, f),
    footing: (d, f) => footUp(d, f),
    stray: (d, f) => strays(d, f),
    cut: (d, f) => cutOut(d, f),
    single: (d, f) => single(d, f),
    fill: (d, f) => fillUp(d, f),
    marks: (d, f) => restore(d, f),
    hem: (d, f) => seatHem(d, f),
    shed: (d, f) => shedLining(d, f, { inBox }),
    under: (d, f) => lining(d, f, { inBox, holds }),
    hang: async (d, f, { name }) => { if (!joints.has(name)) joints.set(name, new Map()); return hang(d, f, await rigOf(name), joints.get(name), { hex, far, inBox, holds }); },
    drape: async (d, { drape: hang, ...f }, { name }) => drape(d, { ...f, hang }, await rigOf(name), name),
  };
  const fix = async (d, f, at) => { const use = Object.keys(TOOLS).find((k) => f[k]); return use ? TOOLS[use](d, f, at) : f.to && typeof f.to === 'object' ? rebind(d, f) : recolour(d, f, at.drawn); };
  if (args.includes('--lider')) {
    for (const name of names.length ? names : Object.keys(FIXES)) for (const dir of ['data', 'close']) {
      const shapes = (FIXES[name] ?? []).flatMap((f) => f.draw?.filter((s) => s.live) ?? []), path = `src/render/imported/${dir}/${name}.bin`; if (!shapes.length || !existsSync(path)) continue;
      const d = read(path); d.position = Float64Array.from(d.position); const bound = rebindFace(d, shapes, await headOf(name)), note = [bound && `${bound} Punkte der Züge neu gebunden`, closeLids(d, shapes.filter((s) => /^eye/.test(s.group)), await headOf(name))].filter(Boolean).join('; '); if (!note) { console.log(`${dir}/${name}: nichts zu tun`); continue; }
      const { n: _n, places: _p, origin: _o, step, place, position, normal: _q, look, shade, thick, hatch: _h, skinIndex, skinWeight, lists, lining, ...head } = d, file = encodeModel({ head, step, place, position, look, shade: Float64Array.from(shade, (x) => (x / 255) * 1.4), thick: Float64Array.from(thick, (x) => x * THICK_STEP), skinIndex, skinWeight, near: lists[0], mid: lists[1], far: lists[2], ...(lining ? { lining } : {}) });
      if (dir === 'data' && file.length > 150_000) throw new Error(`${name}: ${file.length} Bytes, mehr als 150 kB`); writeFileSync(path, file); console.log(`${dir}/${name}: ${note}`);
    }
    return;
  }
  for (const name of names.length ? names : Object.keys(FIXES)) for (const dir of ['data', 'close']) {
    const path = `src/render/imported/${dir}/${name}.bin`; if (!existsSync(path)) continue; const d = read(path), notes = []; let sum = 0; const was = d.straight ?? 0, wish = (FIXES[name] ?? []).find((f) => f.straight), want = wish?.straight ?? 0; if (was || want) { d.position = Float64Array.from(d.position); d.normal = Float64Array.from(d.normal); } const skeleton = was || want ? await rigOf(name) : null; if (was) { nudge(d, -(d.iris ?? 0)); straighten(d, -was, skeleton); } if (was !== want) sum++;
    const drawn = new Set((FIXES[name] ?? []).flatMap((f) => f.draw?.map((s) => s.tone) ?? []));
    for (const f of FIXES[name] ?? []) { if (f.straight || onlyTurn) continue; const n = await fix(d, f, { name, dir, drawn }); sum += n; notes.push(n); }
    if (!sum) { console.log(`${dir}/${name}: nichts zu tun`); continue; }
    delete d.straight; delete d.iris; if (want) { straighten(d, want, skeleton); d.straight = want; if (wish.iris) { nudge(d, wish.iris); d.iris = wish.iris; } }
    tidy(d);
    const { n, places, origin, step, place, position, normal, look, shade, thick, hatch, skinIndex, skinWeight, lists, ...head } = d;
    /** Gezeichnete Züge brauchen feine Schritte der Lage; wird die Spieldatei damit zu groß, werden sie gröber */ const write = (step) => encodeModel({ head, ...(step ? { step } : {}), place, position: Float64Array.from(position), look, shade: Float64Array.from(shade, (x) => (x / 255) * 1.4), thick: Float64Array.from(thick, (x) => x * THICK_STEP), skinIndex, skinWeight, near: lists[0], mid: lists[1], far: lists[2] });
    const steps = FIXES[name].some((f) => f.draw) ? [0.0003, 0.0004, 0.0005, 0.0006] : [0]; let file; for (const step of steps) { file = write(step); if (dir !== 'data' || file.length <= 150_000) break; }
    if (dir === 'data' && file.length > 150_000) throw new Error(`${name}: ${file.length} Bytes, mehr als 150 kB`);
    writeFileSync(path, file); console.log(`${dir}/${name}: ${notes.join(', ')} geändert, ${(file.length / 1000).toFixed(1)} kB`);
  }
});
process.exit(0);
